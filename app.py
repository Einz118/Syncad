from __future__ import annotations

import json
import os
import shutil
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from flask import Flask, jsonify, render_template, request, send_file
from werkzeug.utils import secure_filename

from utils.diff_engine import align_and_diff, convert_to_stl, diff_cache_key, extension_allowed, generate_thumbnail


BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
UPLOAD_DIR = DATA_DIR / "uploads"
REVISION_DIR = DATA_DIR / "revisions"
REVISIONS_FILE = DATA_DIR / "revisions.json"
STATIC_DIR = BASE_DIR / "static"
ASSET_DIR = STATIC_DIR / "assets"
THUMB_DIR = ASSET_DIR / "thumbs"
DIFF_DIR = ASSET_DIR / "diff"

LEGACY_REVISIONS_FILE = BASE_DIR / "revisions.json"
LEGACY_UPLOAD_DIR = BASE_DIR / "uploads"
LEGACY_REVISION_DIR = BASE_DIR / "revisions"
LEGACY_THUMB_DIR = STATIC_DIR / "thumbs"
LEGACY_DIFF_DIR = STATIC_DIR / "diff"

app = Flask(__name__, static_folder=str(STATIC_DIR), template_folder=str(BASE_DIR / "templates"))
executor = ThreadPoolExecutor(max_workers=2)
diff_cache: dict[str, dict[str, Any]] = {}


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def json_error(message: str, status: int = 400):
    response = jsonify({"error": message})
    response.status_code = status
    return response


def copy_tree_contents(source: Path, target: Path) -> None:
    if not source.exists():
        return
    target.mkdir(parents=True, exist_ok=True)
    for item in source.iterdir():
        destination = target / item.name
        if item.is_dir():
            copy_tree_contents(item, destination)
        elif not destination.exists():
            shutil.copy2(item, destination)


def migrate_legacy_data() -> None:
    should_migrate_json = not REVISIONS_FILE.exists()
    if REVISIONS_FILE.exists():
        should_migrate_json = load_revisions() == [] and LEGACY_REVISIONS_FILE.exists()

    if should_migrate_json and LEGACY_REVISIONS_FILE.exists():
        data = json.loads(LEGACY_REVISIONS_FILE.read_text(encoding="utf-8"))
        for revision in data:
            if "source_path" in revision:
                revision["source_path"] = revision["source_path"].replace("uploads/", "data/uploads/", 1)
            if "stl_path" in revision:
                revision["stl_path"] = revision["stl_path"].replace("revisions/", "data/revisions/", 1)
            if "thumbnail_url" in revision:
                revision["thumbnail_url"] = revision["thumbnail_url"].replace("/static/thumbs/", "/static/assets/thumbs/")
        save_revisions(data)

    copy_tree_contents(LEGACY_UPLOAD_DIR, UPLOAD_DIR)
    copy_tree_contents(LEGACY_REVISION_DIR, REVISION_DIR)
    copy_tree_contents(LEGACY_THUMB_DIR, THUMB_DIR)
    copy_tree_contents(LEGACY_DIFF_DIR, DIFF_DIR)


def ensure_storage() -> None:
    for directory in (DATA_DIR, UPLOAD_DIR, REVISION_DIR, THUMB_DIR, DIFF_DIR):
        directory.mkdir(parents=True, exist_ok=True)
    migrate_legacy_data()
    if not REVISIONS_FILE.exists():
        save_revisions([])
    ensure_favicon()


def load_revisions() -> list[dict[str, Any]]:
    try:
        return json.loads(REVISIONS_FILE.read_text(encoding="utf-8"))
    except (FileNotFoundError, json.JSONDecodeError):
        return []


def save_revisions(revisions: list[dict[str, Any]]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    temp_path = REVISIONS_FILE.with_suffix(".json.tmp")
    temp_path.write_text(json.dumps(revisions, indent=2), encoding="utf-8")
    temp_path.replace(REVISIONS_FILE)


def get_revision(revision_id: str) -> dict[str, Any] | None:
    return next((revision for revision in load_revisions() if revision["id"] == revision_id), None)


def relative_path(path: Path) -> str:
    return str(path.relative_to(BASE_DIR)).replace("\\", "/")


def asset_url(path: Path) -> str:
    return f"/static/{str(path.relative_to(STATIC_DIR)).replace('\\', '/')}"


def ensure_favicon() -> None:
    favicon_path = ASSET_DIR / "favicon.ico"
    if favicon_path.exists():
        return
    try:
        from PIL import Image

        ASSET_DIR.mkdir(parents=True, exist_ok=True)
        image = Image.new("RGB", (32, 32), "#00ff88")
        image.save(favicon_path, format="ICO")
    except Exception:
        pass


def compute_diff(id1: str, id2: str) -> dict[str, Any]:
    key = diff_cache_key(id1, id2)
    if key in diff_cache:
        return diff_cache[key]

    rev1 = get_revision(id1)
    rev2 = get_revision(id2)
    if not rev1 or not rev2:
        raise ValueError("One or both revisions were not found.")

    result = align_and_diff(BASE_DIR / rev1["stl_path"], BASE_DIR / rev2["stl_path"], DIFF_DIR, key)
    urls = {name: asset_url(path) for name, path in result["paths"].items()}
    payload = {
        "id1": id1,
        "id2": id2,
        "method": result["method"],
        "warning": result["warning"],
        "urls": urls,
    }
    diff_cache[key] = payload
    return payload


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/demo")
def demo():
    return render_template("demo.html")


@app.route("/favicon.ico")
def favicon():
    favicon_path = ASSET_DIR / "favicon.ico"
    if favicon_path.exists():
        return send_file(favicon_path, mimetype="image/x-icon")
    return "", 204


@app.errorhandler(404)
def not_found(_error):
    return json_error("Not found.", 404)


@app.errorhandler(500)
def internal_error(error):
    return json_error(str(error), 500)


@app.post("/api/upload")
def upload():
    upload_file = request.files.get("file")
    tag = request.form.get("tag", "").strip()
    if upload_file is None or not upload_file.filename:
        return json_error("Missing multipart file field 'file'.", 400)
    if not extension_allowed(upload_file.filename):
        return json_error("Unsupported file type. Use .stl, .step, .obj, or .iges.", 400)

    revision_id = uuid.uuid4().hex
    original_name = secure_filename(upload_file.filename)
    source_path = UPLOAD_DIR / f"{revision_id}_{original_name}"
    stl_path = REVISION_DIR / f"{revision_id}.stl"
    thumb_path = THUMB_DIR / f"{revision_id}.png"
    upload_file.save(source_path)

    try:
        converted = convert_to_stl(source_path, Path(original_name).suffix, stl_path)
        generate_thumbnail(converted["stl_path"], thumb_path)
    except Exception as exc:
        return json_error(f"Failed to process CAD file: {exc}", 422)

    revision = {
        "id": revision_id,
        "filename": original_name,
        "tag": tag or "untagged",
        "created_at": utc_now(),
        "faces": converted["faces"],
        "vertices": converted["vertices"],
        "source_path": relative_path(source_path),
        "stl_path": relative_path(stl_path),
        "thumbnail_url": asset_url(thumb_path),
    }
    revisions = load_revisions()
    revisions.append(revision)
    save_revisions(revisions)
    return jsonify(revision), 201


@app.get("/api/revisions")
def revisions():
    data = sorted(load_revisions(), key=lambda item: item["created_at"], reverse=True)
    return jsonify(data)


@app.post("/api/compare")
def compare():
    payload = request.get_json(silent=True) or {}
    id1 = payload.get("id1")
    id2 = payload.get("id2")
    if not id1 or not id2:
        return json_error("JSON body must include id1 and id2.", 400)
    if id1 == id2:
        return json_error("Choose two different revisions.", 400)

    try:
        future = executor.submit(compute_diff, id1, id2)
        return jsonify(future.result())
    except Exception as exc:
        return json_error(f"Compare failed: {exc}", 422)


@app.get("/api/download")
def download():
    requested = request.args.get("path", "")
    if not requested:
        return json_error("Missing path.", 400)

    candidate = (BASE_DIR / requested.lstrip("/")).resolve()
    allowed_roots = [THUMB_DIR.resolve(), DIFF_DIR.resolve()]
    if not any(candidate == root or root in candidate.parents for root in allowed_roots):
        return json_error("Download path is not allowed.", 403)
    if not candidate.exists() or not candidate.is_file():
        return json_error("File not found.", 404)
    return send_file(candidate, as_attachment=True)


ensure_storage()


if __name__ == "__main__":
    port = int(os.getenv("PORT", "5000"))
    app.run(host="0.0.0.0", port=port)
