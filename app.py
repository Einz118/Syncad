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

from utils.diff_engine import (
    align_and_diff,
    convert_to_stl,
    create_demo_meshes,
    diff_cache_key,
    extension_allowed,
    generate_thumbnail,
)


BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
UPLOAD_DIR = DATA_DIR / "uploads"
REVISION_DIR = DATA_DIR / "revisions"
REVISIONS_FILE = DATA_DIR / "revisions.json"
ARTIFACT_DIR = DATA_DIR / "artifacts"
WORKSPACE_FILE = DATA_DIR / "workspace.json"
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
app.config["MAX_CONTENT_LENGTH"] = int(os.getenv("MAX_UPLOAD_MB", "50")) * 1024 * 1024
executor = ThreadPoolExecutor(max_workers=2)
diff_cache: dict[str, dict[str, Any]] = {}
PREVIEW_MODE = os.getenv("PREVIEW_MODE", "false").lower() == "true"
DEMO_REVISIONS = (
    {
        "id": "demo-orbital-frame-v1",
        "filename": "orbital_frame_v1.stl",
        "tag": "Orbital frame — baseline",
        "created_at": "2026-05-14T08:00:00+00:00",
    },
    {
        "id": "demo-orbital-frame-v2",
        "filename": "orbital_frame_v2.stl",
        "tag": "Orbital frame — shield upgrade",
        "created_at": "2026-05-14T08:12:00+00:00",
    },
)


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def json_error(message: str, status: int = 400, code: str | None = None):
    response = jsonify({"ok": False, "error": message, "code": code or "request_failed"})
    response.status_code = status
    return response


@app.after_request
def allow_frontend_bridge(response):
    response.headers["Access-Control-Allow-Origin"] = os.getenv("FRONTEND_ORIGIN", "http://127.0.0.1:3000")
    response.headers["Access-Control-Allow-Headers"] = "Content-Type, X-User-Id"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, PATCH, OPTIONS"
    return response


def preview_locked():
    if PREVIEW_MODE:
        return json_error("This preview is read-only.", 403)
    return None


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
    for directory in (DATA_DIR, UPLOAD_DIR, REVISION_DIR, ARTIFACT_DIR, THUMB_DIR, DIFF_DIR):
        directory.mkdir(parents=True, exist_ok=True)
    migrate_legacy_data()
    if not REVISIONS_FILE.exists():
        save_revisions([])
    seed_demo_revisions()
    seed_demo_workspace()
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


def load_workspace() -> dict[str, Any]:
    try:
        return json.loads(WORKSPACE_FILE.read_text(encoding="utf-8"))
    except (FileNotFoundError, json.JSONDecodeError):
        return {"repositories": [], "users": DEMO_USERS}


def save_workspace(workspace: dict[str, Any]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    temp_path = WORKSPACE_FILE.with_suffix(".json.tmp")
    temp_path.write_text(json.dumps(workspace, indent=2), encoding="utf-8")
    temp_path.replace(WORKSPACE_FILE)


DEMO_USERS = [
    {"id": "u-owner", "name": "Linh Tran", "role": "owner"},
    {"id": "u-member", "name": "Maya Chen", "role": "member"},
    {"id": "u-reviewer", "name": "Alex Romero", "role": "reviewer"},
]


def artifact_type(filename: str) -> str:
    suffix = Path(filename).suffix.lower()
    if suffix in {".stl", ".step", ".obj", ".iges", ".sldprt"}:
        return "mechanical"
    if suffix in {".pcbdoc", ".schdoc", ".gbr", ".ger", ".drl"}:
        return "electrical"
    if suffix in {".c", ".cpp", ".h", ".hpp", ".ino", ".py"}:
        return "firmware"
    if suffix in {".md", ".pdf", ".txt", ".docx"}:
        return "document"
    return "other"


def repo_by_id(workspace: dict[str, Any], repo_id: str) -> dict[str, Any] | None:
    return next((repo for repo in workspace["repositories"] if repo["id"] == repo_id), None)


def branch_by_name(repo: dict[str, Any], branch_name: str) -> dict[str, Any] | None:
    return next((branch for branch in repo["branches"] if branch["name"] == branch_name), None)


def commit_by_id(repo: dict[str, Any], commit_id: str) -> dict[str, Any] | None:
    return next((commit for commit in repo["commits"] if commit["id"] == commit_id), None)


def pull_request_by_id(repo: dict[str, Any], pr_id: str) -> dict[str, Any] | None:
    return next((pull_request for pull_request in repo["pull_requests"] if pull_request["id"] == pr_id), None)


def commit_at_or_before(repo: dict[str, Any], branch_name: str, timestamp: str) -> dict[str, Any] | None:
    candidates = [
        commit
        for commit in repo["commits"]
        if commit["branch"] == branch_name and commit["created_at"] <= timestamp
    ]
    return max(candidates, key=lambda commit: commit["created_at"], default=None)


def acting_user(workspace: dict[str, Any]) -> dict[str, Any]:
    requested_id = request.headers.get("X-User-Id")
    if not requested_id:
        return {"id": "anonymous", "name": "Preview visitor", "role": "viewer"}
    return next((user for user in workspace["users"] if user["id"] == requested_id), {"id": "anonymous", "name": "Preview visitor", "role": "viewer"})


def require_role(workspace: dict[str, Any], allowed_roles: set[str]):
    user = acting_user(workspace)
    if user["role"] not in allowed_roles:
        return None, json_error("You do not have permission for this action.", 403)
    return user, None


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


def seed_demo_revisions() -> None:
    try:
        existing = load_revisions()
        existing_by_id = {revision.get("id"): revision for revision in existing}
        meshes = create_demo_meshes()
        revisions: list[dict[str, Any]] = list(existing)
        for metadata, mesh in zip(DEMO_REVISIONS, meshes):
            revision_id = metadata["id"]
            if revision_id in existing_by_id:
                continue
            source_path = UPLOAD_DIR / metadata["filename"]
            stl_path = REVISION_DIR / f"{revision_id}.stl"
            thumb_path = THUMB_DIR / f"{revision_id}.png"

            if not source_path.exists():
                mesh.export(source_path, file_type="stl")
            if not stl_path.exists():
                mesh.export(stl_path, file_type="stl")
            if not thumb_path.exists():
                generate_thumbnail(stl_path, thumb_path)

            revisions.append(
                {
                    **metadata,
                    "faces": int(len(mesh.faces)),
                    "vertices": int(len(mesh.vertices)),
                    "source_path": relative_path(source_path),
                    "stl_path": relative_path(stl_path),
                    "thumbnail_url": asset_url(thumb_path),
                    "is_demo": True,
                }
            )
        save_revisions(revisions)
    except Exception:
        if not load_revisions():
            save_revisions([])


def seed_demo_workspace() -> None:
    if WORKSPACE_FILE.exists() and load_workspace()["repositories"]:
        normalize_workspace()
        return

    firmware_path = ARTIFACT_DIR / "motor_controller.cpp"
    pcb_path = ARTIFACT_DIR / "power_board.PcbDoc"
    notes_path = ARTIFACT_DIR / "release_notes.md"
    if not firmware_path.exists():
        firmware_path.write_text("// motor current limit raised for shield upgrade\n", encoding="utf-8")
    if not pcb_path.exists():
        pcb_path.write_text("Altium binary placeholder for demo metadata\n", encoding="utf-8")
    if not notes_path.exists():
        notes_path.write_text("# Shield upgrade\n- widened bracket\n- updated harness route\n", encoding="utf-8")

    repo_id = "repo-orbital-labs"
    github_connector = {
        "github_repo_url": "https://github.com/orbital-labs/servo-firmware",
        "github_project_url": "https://github.com/orgs/orbital-labs/projects/7",
        "sync_status": "linked",
        "latest_software_commit": {
            "sha": "8f4c2a1",
            "message": "firmware: raise current limit for shield upgrade",
            "author": "firmware-team",
            "created_at": "2026-05-14T08:10:00+00:00",
            "url": "https://github.com/orbital-labs/servo-firmware/commit/8f4c2a1",
        },
        "cross_team_reviewers": [
            {"name": "Alex Romero", "discipline": "mechanical", "status": "changes_requested"},
            {"name": "Nora Patel", "discipline": "firmware", "status": "watching"},
            {"name": "Maya Chen", "discipline": "electrical", "status": "approved"},
        ],
    }
    main_commit = {
        "id": "c-main-001",
        "message": "Initial mechatronic baseline",
        "author_id": "u-owner",
        "created_at": "2026-05-14T08:00:00+00:00",
        "branch": "main",
        "artifacts": [
            {
                "id": "a-frame-v1",
                "path": "mechanical/orbital_frame_v1.stl",
                "filename": "orbital_frame_v1.stl",
                "type": "mechanical",
                "revision_id": "demo-orbital-frame-v1",
            },
            {
                "id": "a-fw-v1",
                "path": "firmware/motor_controller.cpp",
                "filename": "motor_controller.cpp",
                "type": "firmware",
                "storage_path": relative_path(firmware_path),
            },
        ],
    }
    feature_commit = {
        "id": "c-feature-002",
        "message": "Add shielded frame update and electrical package",
        "author_id": "u-member",
        "created_at": "2026-05-14T08:12:00+00:00",
        "branch": "shield-upgrade",
        "artifacts": [
            {
                "id": "a-frame-v2",
                "path": "mechanical/orbital_frame_v2.stl",
                "filename": "orbital_frame_v2.stl",
                "type": "mechanical",
                "revision_id": "demo-orbital-frame-v2",
            },
            {
                "id": "a-pcb-v1",
                "path": "electrical/power_board.PcbDoc",
                "filename": "power_board.PcbDoc",
                "type": "electrical",
                "storage_path": relative_path(pcb_path),
            },
            {
                "id": "a-notes-v1",
                "path": "docs/release_notes.md",
                "filename": "release_notes.md",
                "type": "document",
                "storage_path": relative_path(notes_path),
            },
        ],
    }
    workspace = {
        "users": DEMO_USERS,
        "repositories": [
            {
                "id": repo_id,
                "slug": "servo-arm-v2",
                "name": "servo-arm-v2",
                "owner": "orbital-labs",
                "description": "Cross-disciplinary control board for the servo arm shield upgrade.",
                "visibility": "private",
                "created_at": "2026-05-14T07:50:00+00:00",
                "github_connector": github_connector,
                "branches": [
                    {"name": "main", "head_commit_id": "c-main-001"},
                    {"name": "shield-upgrade", "head_commit_id": "c-feature-002"},
                ],
                "commits": [main_commit, feature_commit],
                "pull_requests": [
                    {
                        "id": "pr-shield-upgrade",
                        "number": 7,
                        "title": "Review shielded frame clearance",
                        "source_branch": "shield-upgrade",
                        "target_branch": "main",
                        "source_commit_id": "c-feature-002",
                        "target_commit_id": "c-main-001",
                        "github_pr_url": "https://github.com/orbital-labs/servo-firmware/pull/42",
                        "sync_status": "linked",
                        "author_id": "u-member",
                        "status": "open",
                        "review_state": "changes_requested",
                        "created_at": "2026-05-14T08:14:00+00:00",
                        "annotations": [],
                        "comments": [
                            {
                                "id": "comment-1",
                                "author_id": "u-reviewer",
                                "body": "Please confirm harness clearance near the widened shield before merge.",
                                "created_at": "2026-05-14T08:20:00+00:00",
                            }
                        ],
                    }
                ],
            }
        ],
    }
    save_workspace(workspace)


def default_github_connector(repo: dict[str, Any]) -> dict[str, Any]:
    owner = repo.get("owner", "workspace")
    name = repo.get("name", "hardware-project")
    return {
        "github_repo_url": f"https://github.com/{owner}/servo-firmware",
        "github_project_url": f"https://github.com/orgs/{owner}/projects/7",
        "sync_status": "linked",
        "latest_software_commit": {
            "sha": "8f4c2a1",
            "message": "firmware: raise current limit for shield upgrade",
            "author": "firmware-team",
            "created_at": "2026-05-14T08:10:00+00:00",
            "url": f"https://github.com/{owner}/servo-firmware/commit/8f4c2a1",
        },
        "cross_team_reviewers": [
            {"name": "Alex Romero", "discipline": "mechanical", "status": "changes_requested"},
            {"name": "Nora Patel", "discipline": "firmware", "status": "watching"},
            {"name": "Maya Chen", "discipline": "electrical", "status": "approved"},
        ],
    }


def normalize_workspace() -> None:
    workspace = load_workspace()
    changed = False
    workspace.setdefault("users", DEMO_USERS)
    for repo in workspace.get("repositories", []):
        if "github_connector" not in repo:
            repo["github_connector"] = default_github_connector(repo)
            changed = True
        connector = repo["github_connector"]
        connector.setdefault("sync_status", "linked")
        connector.setdefault("cross_team_reviewers", default_github_connector(repo)["cross_team_reviewers"])
        connector.setdefault("latest_software_commit", default_github_connector(repo)["latest_software_commit"])
        for pull_request in repo.get("pull_requests", []):
            if "github_pr_url" not in pull_request:
                pull_request["github_pr_url"] = connector["github_repo_url"].rstrip("/") + "/pull/42"
                changed = True
            if "sync_status" not in pull_request:
                pull_request["sync_status"] = connector.get("sync_status", "linked")
                changed = True
            pull_request.setdefault("annotations", [])
    if changed:
        save_workspace(workspace)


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
        "confidence": result["confidence"],
        "warning": result["warning"],
        "urls": urls,
        "model_urls": {
            "old": f"/api/revisions/{id1}/model",
            "new": f"/api/revisions/{id2}/model",
        },
        "metrics": result["metrics"],
    }
    diff_cache[key] = payload
    return payload


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/demo")
def demo():
    return render_template("demo.html")


@app.route("/repositories")
def repositories_page():
    return render_template("repositories.html")


@app.route("/repositories/<slug>")
def repository_page(slug: str):
    return render_template("repository.html", slug=slug)


@app.route("/favicon.ico")
def favicon():
    favicon_path = ASSET_DIR / "favicon.ico"
    if favicon_path.exists():
        return send_file(favicon_path, mimetype="image/x-icon")
    return "", 204


@app.get("/api/health")
def health():
    return jsonify(
        {
            "ok": True,
            "preview_mode": PREVIEW_MODE,
            "demo_reset_available": not PREVIEW_MODE,
            "frontend_origin": os.getenv("FRONTEND_ORIGIN", "http://127.0.0.1:3000"),
        }
    )


@app.post("/api/demo/reset")
def reset_demo():
    locked = preview_locked()
    if locked:
        return locked
    if WORKSPACE_FILE.exists():
        WORKSPACE_FILE.unlink()
    diff_cache.clear()
    seed_demo_workspace()
    return jsonify({"ok": True, "workspace": load_workspace()})


@app.errorhandler(404)
def not_found(_error):
    return json_error("Not found.", 404)


@app.errorhandler(500)
def internal_error(error):
    app.logger.exception("Unhandled error: %s", error)
    return json_error("Internal server error.", 500)


@app.errorhandler(413)
def too_large(_error):
    return json_error("Upload exceeds the configured size limit.", 413)


@app.post("/api/upload")
def upload():
    locked = preview_locked()
    if locked:
        return locked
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
        app.logger.warning("CAD processing failed: %s", exc)
        return json_error("Failed to process CAD file.", 422)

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


@app.get("/api/revisions/<revision_id>/model")
def revision_model(revision_id: str):
    revision = get_revision(revision_id)
    if not revision:
        return json_error("Revision not found.", 404, "revision_not_found")
    candidate = (BASE_DIR / revision["stl_path"]).resolve()
    if not candidate.exists() or not candidate.is_file():
        return json_error("Revision model file was not found.", 404, "revision_model_not_found")
    return send_file(candidate, mimetype="model/stl")


@app.get("/api/repositories")
def repositories():
    workspace = load_workspace()
    payload = []
    for repo in workspace["repositories"]:
        payload.append(
            {
                "id": repo["id"],
                "slug": repo["slug"],
                "name": repo["name"],
                "owner": repo["owner"],
                "description": repo["description"],
                "visibility": repo["visibility"],
                "github_connector": repo.get("github_connector", default_github_connector(repo)),
                "open_pull_requests": sum(pr["status"] == "open" for pr in repo["pull_requests"]),
                "latest_commit": repo["commits"][-1] if repo["commits"] else None,
                "latest_pull_request": repo["pull_requests"][-1] if repo["pull_requests"] else None,
            }
        )
    return jsonify(payload)


@app.post("/api/repositories")
def create_repository():
    locked = preview_locked()
    if locked:
        return locked
    payload = request.get_json(silent=True) or {}
    name = str(payload.get("name", "")).strip()
    owner = str(payload.get("owner", "workspace")).strip() or "workspace"
    if not name:
        return json_error("Repository name is required.", 400)
    workspace = load_workspace()
    _user, error = require_role(workspace, {"owner"})
    if error:
        return error
    slug = secure_filename(name).lower().replace("_", "-")
    if any(repo["slug"] == slug for repo in workspace["repositories"]):
        return json_error("Repository already exists.", 409)
    repo = {
        "id": uuid.uuid4().hex,
        "slug": slug,
        "name": name,
        "owner": owner,
        "description": str(payload.get("description", "")).strip(),
        "visibility": payload.get("visibility", "private"),
        "created_at": utc_now(),
        "github_connector": {
            "github_repo_url": str(payload.get("github_repo_url", "")).strip(),
            "github_project_url": str(payload.get("github_project_url", "")).strip(),
            "sync_status": "unlinked",
            "latest_software_commit": None,
            "cross_team_reviewers": [],
        },
        "branches": [{"name": "main", "head_commit_id": None}],
        "commits": [],
        "pull_requests": [],
    }
    workspace["repositories"].append(repo)
    save_workspace(workspace)
    return jsonify(repo), 201


@app.get("/api/repositories/<repo_id>")
def repository_detail(repo_id: str):
    workspace = load_workspace()
    repo = repo_by_id(workspace, repo_id)
    if not repo:
        return json_error("Repository not found.", 404)
    return jsonify({"repository": repo, "users": workspace["users"]})


@app.patch("/api/repositories/<repo_id>/github-link")
def update_github_link(repo_id: str):
    locked = preview_locked()
    if locked:
        return locked
    payload = request.get_json(silent=True) or {}
    workspace = load_workspace()
    _user, error = require_role(workspace, {"owner", "member"})
    if error:
        return error
    repo = repo_by_id(workspace, repo_id)
    if not repo:
        return json_error("Repository not found.", 404, "repository_not_found")
    connector = repo.setdefault("github_connector", default_github_connector(repo))
    github_repo_url = str(payload.get("github_repo_url", connector.get("github_repo_url", ""))).strip()
    github_project_url = str(payload.get("github_project_url", connector.get("github_project_url", ""))).strip()
    if github_repo_url and not github_repo_url.startswith(("https://github.com/", "http://github.com/")):
        return json_error("GitHub repository URL must point to github.com.", 400, "invalid_github_url")
    connector["github_repo_url"] = github_repo_url
    connector["github_project_url"] = github_project_url
    connector["sync_status"] = "linked" if github_repo_url else "unlinked"
    save_workspace(workspace)
    return jsonify(connector)


@app.get("/api/repositories/<repo_id>/tree")
def repository_tree(repo_id: str):
    workspace = load_workspace()
    repo = repo_by_id(workspace, repo_id)
    if not repo:
        return json_error("Repository not found.", 404, "repository_not_found")
    branch_name = request.args.get("branch", "main")
    branch = branch_by_name(repo, branch_name)
    if not branch:
        return json_error(f"Branch '{branch_name}' was not found.", 404, "branch_not_found")
    head = commit_by_id(repo, branch["head_commit_id"]) if branch["head_commit_id"] else None
    return jsonify(head["artifacts"] if head else [])


@app.post("/api/repositories/<repo_id>/branches")
def create_branch(repo_id: str):
    locked = preview_locked()
    if locked:
        return locked
    payload = request.get_json(silent=True) or {}
    name = str(payload.get("name", "")).strip()
    source = str(payload.get("source", "main")).strip() or "main"
    workspace = load_workspace()
    _user, error = require_role(workspace, {"owner", "member"})
    if error:
        return error
    repo = repo_by_id(workspace, repo_id)
    if not repo:
        return json_error("Repository not found.", 404)
    if not name:
        return json_error("Branch name is required.", 400)
    if branch_by_name(repo, name):
        return json_error("Branch already exists.", 409)
    source_branch = branch_by_name(repo, source)
    if not source_branch:
        return json_error("Source branch not found.", 404)
    repo["branches"].append({"name": name, "head_commit_id": source_branch["head_commit_id"]})
    save_workspace(workspace)
    return jsonify(repo["branches"][-1]), 201


@app.post("/api/repositories/<repo_id>/commits")
def create_commit(repo_id: str):
    locked = preview_locked()
    if locked:
        return locked
    workspace = load_workspace()
    _user, error = require_role(workspace, {"owner", "member"})
    if error:
        return error
    repo = repo_by_id(workspace, repo_id)
    if not repo:
        return json_error("Repository not found.", 404)

    branch_name = request.form.get("branch", "main").strip() or "main"
    message = request.form.get("message", "").strip()
    author_id = request.form.get("author_id", "u-member").strip() or "u-member"
    files = request.files.getlist("files")
    branch = branch_by_name(repo, branch_name)
    if not branch:
        return json_error("Branch not found.", 404)
    if not message:
        return json_error("Commit message is required.", 400)
    if not files:
        return json_error("Upload at least one file.", 400)

    artifacts = []
    for upload_file in files:
        original_name = secure_filename(upload_file.filename or "")
        if not original_name:
            continue
        artifact_id = uuid.uuid4().hex
        artifact_path = ARTIFACT_DIR / f"{artifact_id}_{original_name}"
        upload_file.save(artifact_path)
        kind = artifact_type(original_name)
        item = {
            "id": artifact_id,
            "path": request.form.get(f"path:{original_name}", original_name),
            "filename": original_name,
            "type": kind,
            "storage_path": relative_path(artifact_path),
        }
        if kind == "mechanical" and extension_allowed(original_name):
            revision_id = uuid.uuid4().hex
            stl_path = REVISION_DIR / f"{revision_id}.stl"
            thumb_path = THUMB_DIR / f"{revision_id}.png"
            converted = convert_to_stl(artifact_path, Path(original_name).suffix, stl_path)
            generate_thumbnail(stl_path, thumb_path)
            revision = {
                "id": revision_id,
                "filename": original_name,
                "tag": message,
                "created_at": utc_now(),
                "faces": converted["faces"],
                "vertices": converted["vertices"],
                "source_path": relative_path(artifact_path),
                "stl_path": relative_path(stl_path),
                "thumbnail_url": asset_url(thumb_path),
            }
            revisions = load_revisions()
            revisions.append(revision)
            save_revisions(revisions)
            item["revision_id"] = revision_id
        artifacts.append(item)

    if not artifacts:
        return json_error("No valid files were uploaded.", 400)
    commit = {
        "id": uuid.uuid4().hex,
        "message": message,
        "author_id": author_id,
        "created_at": utc_now(),
        "branch": branch_name,
        "artifacts": artifacts,
    }
    repo["commits"].append(commit)
    branch["head_commit_id"] = commit["id"]
    save_workspace(workspace)
    return jsonify(commit), 201


@app.post("/api/repositories/<repo_id>/pull-requests")
def create_pull_request(repo_id: str):
    locked = preview_locked()
    if locked:
        return locked
    payload = request.get_json(silent=True) or {}
    workspace = load_workspace()
    _user, error = require_role(workspace, {"owner", "member"})
    if error:
        return error
    repo = repo_by_id(workspace, repo_id)
    if not repo:
        return json_error("Repository not found.", 404)
    source = payload.get("source_branch")
    target = payload.get("target_branch", "main")
    if not branch_by_name(repo, source or "") or not branch_by_name(repo, target):
        return json_error("Both source and target branches must exist.", 404, "branch_not_found")
    source_commit = commit_by_id(repo, branch_by_name(repo, source)["head_commit_id"])
    target_commit = commit_by_id(repo, branch_by_name(repo, target)["head_commit_id"])
    source_mechanical = next(
        (artifact for artifact in (source_commit or {}).get("artifacts", []) if artifact.get("revision_id")),
        None,
    )
    target_mechanical = next(
        (artifact for artifact in (target_commit or {}).get("artifacts", []) if artifact.get("revision_id")),
        None,
    )
    if not source_mechanical or not target_mechanical:
        return json_error(
            "CAD review requires mechanical revisions on both source and target branches.",
            409,
            "missing_mechanical_revision",
        )
    pull_request = {
        "id": uuid.uuid4().hex,
        "number": len(repo["pull_requests"]) + 1,
        "title": str(payload.get("title", "")).strip() or f"Merge {source} into {target}",
        "source_branch": source,
        "target_branch": target,
        "source_commit_id": branch_by_name(repo, source)["head_commit_id"],
        "target_commit_id": branch_by_name(repo, target)["head_commit_id"],
        "github_pr_url": repo.get("github_connector", {}).get("github_repo_url", "").rstrip("/") + "/pull/new",
        "sync_status": repo.get("github_connector", {}).get("sync_status", "unlinked"),
        "author_id": payload.get("author_id", "u-member"),
        "status": "open",
        "review_state": "pending",
        "created_at": utc_now(),
        "annotations": [],
        "comments": [],
    }
    repo["pull_requests"].append(pull_request)
    save_workspace(workspace)
    return jsonify(pull_request), 201


@app.get("/api/repositories/<repo_id>/pull-requests/<pr_id>")
def pull_request_detail(repo_id: str, pr_id: str):
    workspace = load_workspace()
    repo = repo_by_id(workspace, repo_id)
    if not repo:
        return json_error("Repository not found.", 404)
    pull_request = pull_request_by_id(repo, pr_id)
    if not pull_request:
        return json_error("Pull request not found.", 404)
    pull_request.setdefault("annotations", [])
    source_branch = branch_by_name(repo, pull_request["source_branch"])
    target_branch = branch_by_name(repo, pull_request["target_branch"])
    source_commit_id = pull_request.get("source_commit_id")
    target_commit_id = pull_request.get("target_commit_id")
    source_commit = commit_by_id(repo, source_commit_id) if source_commit_id else commit_at_or_before(
        repo, pull_request["source_branch"], pull_request["created_at"]
    )
    target_commit = commit_by_id(repo, target_commit_id) if target_commit_id else commit_at_or_before(
        repo, pull_request["target_branch"], pull_request["created_at"]
    )
    if source_commit is None and source_branch:
        source_commit = commit_by_id(repo, source_branch["head_commit_id"])
    if target_commit is None and target_branch:
        target_commit = commit_by_id(repo, target_branch["head_commit_id"])
    return jsonify(
        {
            "pull_request": pull_request,
            "source_commit": source_commit,
            "target_commit": target_commit,
            "users": workspace["users"],
        }
    )


@app.post("/api/repositories/<repo_id>/pull-requests/<pr_id>/review")
def review_pull_request(repo_id: str, pr_id: str):
    locked = preview_locked()
    if locked:
        return locked
    payload = request.get_json(silent=True) or {}
    state = payload.get("state")
    if state not in {"approved", "changes_requested"}:
        return json_error("Review state must be approved or changes_requested.", 400)
    workspace = load_workspace()
    _user, error = require_role(workspace, {"owner", "reviewer"})
    if error:
        return error
    repo = repo_by_id(workspace, repo_id)
    pull_request = pull_request_by_id(repo, pr_id) if repo else None
    if not pull_request:
        return json_error("Pull request not found.", 404)
    pull_request["review_state"] = state
    save_workspace(workspace)
    return jsonify(pull_request)


@app.post("/api/repositories/<repo_id>/pull-requests/<pr_id>/comments")
def comment_on_pull_request(repo_id: str, pr_id: str):
    locked = preview_locked()
    if locked:
        return locked
    payload = request.get_json(silent=True) or {}
    body = str(payload.get("body", "")).strip()
    if not body:
        return json_error("Comment body is required.", 400)
    workspace = load_workspace()
    repo = repo_by_id(workspace, repo_id)
    pull_request = pull_request_by_id(repo, pr_id) if repo else None
    if not pull_request:
        return json_error("Pull request not found.", 404)
    comment = {
        "id": uuid.uuid4().hex,
        "author_id": payload.get("author_id", "u-reviewer"),
        "body": body,
        "created_at": utc_now(),
    }
    pull_request["comments"].append(comment)
    save_workspace(workspace)
    return jsonify(comment), 201


@app.post("/api/repositories/<repo_id>/pull-requests/<pr_id>/annotations")
def create_pull_request_annotation(repo_id: str, pr_id: str):
    locked = preview_locked()
    if locked:
        return locked
    payload = request.get_json(silent=True) or {}
    position = payload.get("position")
    if (
        not isinstance(position, list)
        or len(position) != 3
        or not all(isinstance(value, (int, float)) for value in position)
    ):
        return json_error("Annotation position must contain three numeric values.", 400)
    workspace = load_workspace()
    repo = repo_by_id(workspace, repo_id)
    pull_request = pull_request_by_id(repo, pr_id) if repo else None
    if not pull_request:
        return json_error("Pull request not found.", 404)
    annotations = pull_request.setdefault("annotations", [])
    annotation = {
        "id": uuid.uuid4().hex,
        "index": len(annotations) + 1,
        "position": position,
        "body": "",
        "created_at": utc_now(),
    }
    annotations.append(annotation)
    save_workspace(workspace)
    return jsonify(annotation), 201


@app.patch("/api/repositories/<repo_id>/pull-requests/<pr_id>/annotations/<annotation_id>")
def update_pull_request_annotation(repo_id: str, pr_id: str, annotation_id: str):
    locked = preview_locked()
    if locked:
        return locked
    payload = request.get_json(silent=True) or {}
    body = str(payload.get("body", ""))
    workspace = load_workspace()
    repo = repo_by_id(workspace, repo_id)
    pull_request = pull_request_by_id(repo, pr_id) if repo else None
    if not pull_request:
        return json_error("Pull request not found.", 404)
    annotation = next(
        (item for item in pull_request.setdefault("annotations", []) if item["id"] == annotation_id),
        None,
    )
    if not annotation:
        return json_error("Annotation not found.", 404)
    annotation["body"] = body
    save_workspace(workspace)
    return jsonify(annotation)


@app.post("/api/repositories/<repo_id>/pull-requests/<pr_id>/merge")
def merge_pull_request(repo_id: str, pr_id: str):
    locked = preview_locked()
    if locked:
        return locked
    workspace = load_workspace()
    _user, error = require_role(workspace, {"owner"})
    if error:
        return error
    repo = repo_by_id(workspace, repo_id)
    pull_request = pull_request_by_id(repo, pr_id) if repo else None
    if not pull_request:
        return json_error("Pull request not found.", 404)
    if pull_request["review_state"] != "approved":
        return json_error("Pull request must be approved before merge.", 409)
    source_branch = branch_by_name(repo, pull_request["source_branch"])
    target_branch = branch_by_name(repo, pull_request["target_branch"])
    target_branch["head_commit_id"] = source_branch["head_commit_id"]
    pull_request["status"] = "merged"
    save_workspace(workspace)
    return jsonify(pull_request)


@app.post("/api/compare")
def compare():
    payload = request.get_json(silent=True) or {}
    id1 = payload.get("id1")
    id2 = payload.get("id2")
    if not id1 or not id2:
        return json_error("JSON body must include id1 and id2.", 400, "missing_revision_ids")
    if id1 == id2:
        return json_error("Choose two different revisions.", 400, "same_revision")

    try:
        future = executor.submit(compute_diff, id1, id2)
        return jsonify(future.result())
    except ValueError as exc:
        app.logger.warning("Compare failed: %s", exc)
        return json_error(str(exc), 404, "revision_not_found")
    except Exception as exc:
        app.logger.warning("Compare failed: %s", exc)
        return json_error("Compare failed while generating CAD overlays.", 422, "compare_failed")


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
