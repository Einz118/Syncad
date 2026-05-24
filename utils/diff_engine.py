from __future__ import annotations

import hashlib
from pathlib import Path
from typing import Any

import numpy as np
import pyvista as pv
import trimesh
from scipy.spatial import cKDTree


ALLOWED_EXTENSIONS = {".stl", ".step", ".obj", ".iges"}
MAX_FACES = 100_000
DIFF_SAMPLE_POINTS = 200_000
DEFAULT_TOLERANCE_RATIO = 0.002


def extension_allowed(filename: str) -> bool:
    return Path(filename).suffix.lower() in ALLOWED_EXTENSIONS


def load_any_mesh(path: Path) -> trimesh.Trimesh:
    loaded = trimesh.load(path, force="mesh")
    if isinstance(loaded, trimesh.Scene):
        meshes = [geometry for geometry in loaded.geometry.values() if isinstance(geometry, trimesh.Trimesh)]
        if not meshes:
            raise ValueError("No mesh geometry found in file.")
        loaded = trimesh.util.concatenate(meshes)
    if not isinstance(loaded, trimesh.Trimesh) or loaded.is_empty:
        raise ValueError("Could not load a valid mesh.")
    loaded.remove_unreferenced_vertices()
    return loaded


def decimate_mesh(mesh: trimesh.Trimesh, max_faces: int = MAX_FACES) -> trimesh.Trimesh:
    if len(mesh.faces) <= max_faces:
        return mesh

    simplified = None
    try:
        simplified = mesh.simplify_quadric_decimation(face_count=max_faces)
    except TypeError:
        try:
            simplified = mesh.simplify_quadric_decimation(max_faces)
        except Exception:
            simplified = None
    except Exception:
        simplified = None

    if isinstance(simplified, trimesh.Trimesh) and not simplified.is_empty:
        simplified.remove_unreferenced_vertices()
        return simplified

    rng = np.random.default_rng(42)
    face_indices = np.sort(rng.choice(len(mesh.faces), size=max_faces, replace=False))
    fallback = mesh.submesh([face_indices], append=True, repair=False)
    fallback.remove_unreferenced_vertices()
    return fallback


def convert_to_stl(file_path: Path, original_ext: str, stl_path: Path) -> dict[str, Any]:
    if original_ext.lower() not in ALLOWED_EXTENSIONS:
        raise ValueError("Unsupported file type. Use .stl, .step, .obj, or .iges.")

    mesh = decimate_mesh(load_any_mesh(file_path))
    stl_path.parent.mkdir(parents=True, exist_ok=True)
    mesh.export(stl_path, file_type="stl")
    return {
        "mesh": mesh,
        "stl_path": stl_path,
        "faces": int(len(mesh.faces)),
        "vertices": int(len(mesh.vertices)),
    }


def create_demo_meshes() -> tuple[trimesh.Trimesh, trimesh.Trimesh]:
    def translated(mesh: trimesh.Trimesh, offset: tuple[float, float, float]) -> trimesh.Trimesh:
        copy = mesh.copy()
        copy.apply_translation(offset)
        return copy

    core = trimesh.creation.box(extents=(3.2, 1.6, 0.42))
    rear_block = translated(trimesh.creation.box(extents=(1.15, 1.95, 0.56)), (-1.0, 0, 0.32))
    arm_left = translated(trimesh.creation.box(extents=(0.55, 2.45, 0.34)), (0.72, -0.82, 0.16))
    arm_right = translated(trimesh.creation.box(extents=(0.55, 2.45, 0.34)), (0.72, 0.82, 0.16))
    turret = translated(trimesh.creation.cylinder(radius=0.58, height=0.74, sections=48), (0.92, 0, 0.58))
    nose = translated(trimesh.creation.cylinder(radius=0.34, height=1.22, sections=48), (1.72, 0, 0.22))
    nose.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, (0, 1, 0)))
    fin_left = translated(trimesh.creation.box(extents=(0.95, 0.24, 0.66)), (-0.38, -1.12, 0.25))
    fin_right = translated(trimesh.creation.box(extents=(0.95, 0.24, 0.66)), (-0.38, 1.12, 0.25))

    baseline = trimesh.util.concatenate([core, rear_block, arm_left, arm_right, turret, nose, fin_left, fin_right])

    shield = translated(trimesh.creation.icosphere(subdivisions=2, radius=0.78), (1.02, 0, 0.72))
    shield.apply_scale((1.28, 1.0, 0.58))
    brace_left = translated(trimesh.creation.box(extents=(1.12, 0.32, 0.42)), (0.6, -1.12, 0.52))
    brace_right = translated(trimesh.creation.box(extents=(1.12, 0.32, 0.42)), (0.6, 1.12, 0.52))
    revised = trimesh.util.concatenate(
        [core, rear_block, arm_left, arm_right, turret, nose, shield, brace_left, brace_right]
    )
    return baseline, revised


def trimesh_to_pyvista(mesh: trimesh.Trimesh) -> pv.PolyData:
    faces = np.hstack([np.full((len(mesh.faces), 1), 3), mesh.faces]).astype(np.int64).ravel()
    return pv.PolyData(mesh.vertices, faces)


def generate_thumbnail(stl_path: Path, thumb_path: Path) -> Path:
    thumb_path.parent.mkdir(parents=True, exist_ok=True)
    mesh = load_any_mesh(stl_path)
    try:
        pv.OFF_SCREEN = True
        plotter = pv.Plotter(off_screen=True, window_size=(512, 512))
        plotter.set_background("#101010")
        plotter.add_mesh(trimesh_to_pyvista(mesh), color="#c9d1d9", smooth_shading=True)
        plotter.view_isometric()
        plotter.camera.zoom(1.25)
        plotter.show(screenshot=str(thumb_path), auto_close=True)
    except Exception:
        from PIL import Image, ImageDraw

        image = Image.new("RGB", (512, 512), "#101010")
        draw = ImageDraw.Draw(image)
        draw.rounded_rectangle((96, 132, 416, 380), radius=18, outline="#00ff88", width=4)
        draw.text((154, 242), "CAD preview", fill="#f2f2f2")
        image.save(thumb_path)
    return thumb_path


def center_mesh(mesh: trimesh.Trimesh) -> trimesh.Trimesh:
    aligned = mesh.copy()
    aligned.apply_translation(-aligned.centroid)
    return aligned


def default_tolerance(mesh_a: trimesh.Trimesh, mesh_b: trimesh.Trimesh) -> float:
    bounds = np.vstack([mesh_a.bounds, mesh_b.bounds])
    diagonal = float(np.linalg.norm(bounds.max(axis=0) - bounds.min(axis=0)))
    return max(diagonal * DEFAULT_TOLERANCE_RATIO, np.finfo(float).eps)


def color_mesh(mesh: trimesh.Trimesh | None, hex_color: str) -> trimesh.Trimesh | None:
    if mesh is None or mesh.is_empty or len(mesh.faces) == 0:
        return None
    colored = mesh.copy()
    rgb = tuple(int(hex_color[i : i + 2], 16) for i in (1, 3, 5))
    colored.visual.vertex_colors = np.tile([*rgb, 255], (len(colored.vertices), 1))
    return colored


def write_ply(mesh: trimesh.Trimesh | None, path: Path, hex_color: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if mesh is None or mesh.is_empty or len(mesh.faces) == 0:
        empty = trimesh.Trimesh(vertices=np.zeros((0, 3)), faces=np.zeros((0, 3), dtype=np.int64))
        empty.export(path, file_type="ply")
        return
    colored = color_mesh(mesh, hex_color)
    assert colored is not None
    colored.export(path, file_type="ply")


def repair_for_boolean(mesh: trimesh.Trimesh) -> trimesh.Trimesh:
    repaired = mesh.copy()
    if hasattr(repaired, "remove_duplicate_faces"):
        repaired.remove_duplicate_faces()
    else:
        repaired.update_faces(repaired.unique_faces())
    if hasattr(repaired, "remove_degenerate_faces"):
        repaired.remove_degenerate_faces()
    else:
        repaired.update_faces(repaired.nondegenerate_faces())
    repaired.remove_unreferenced_vertices()
    trimesh.repair.fix_normals(repaired)
    return repaired


def nonempty_mesh(mesh: trimesh.Trimesh | None) -> bool:
    return bool(mesh is not None and isinstance(mesh, trimesh.Trimesh) and not mesh.is_empty and len(mesh.faces) > 0)


def try_boolean_diff(old_mesh: trimesh.Trimesh, new_mesh: trimesh.Trimesh) -> tuple[trimesh.Trimesh | None, trimesh.Trimesh | None, trimesh.Trimesh | None]:
    old_repaired = repair_for_boolean(old_mesh)
    new_repaired = repair_for_boolean(new_mesh)
    if not old_repaired.is_watertight or not new_repaired.is_watertight:
        raise ValueError("one or both meshes are not watertight")

    removed = trimesh.boolean.difference([old_repaired, new_repaired])
    added = trimesh.boolean.difference([new_repaired, old_repaired])
    unchanged = trimesh.boolean.intersection([old_repaired, new_repaired])
    if not any(nonempty_mesh(mesh) for mesh in (unchanged, added, removed)):
        raise ValueError("boolean engine returned empty results")
    return unchanged, added, removed


def sample_tree(mesh: trimesh.Trimesh, sample_points: int = DIFF_SAMPLE_POINTS) -> cKDTree:
    count = max(sample_points, len(mesh.vertices))
    points, _ = trimesh.sample.sample_surface(mesh, count)
    return cKDTree(np.vstack([mesh.vertices, points]))


def submesh(mesh: trimesh.Trimesh, face_indices: np.ndarray) -> trimesh.Trimesh | None:
    if len(face_indices) == 0:
        return None
    result = mesh.submesh([face_indices], append=True, repair=False)
    if isinstance(result, trimesh.Trimesh) and not result.is_empty:
        result.remove_unreferenced_vertices()
        return result
    return None


def fallback_diff(old_mesh: trimesh.Trimesh, new_mesh: trimesh.Trimesh) -> tuple[trimesh.Trimesh | None, trimesh.Trimesh | None, trimesh.Trimesh | None]:
    tolerance = default_tolerance(old_mesh, new_mesh)
    old_tree = sample_tree(old_mesh)
    new_tree = sample_tree(new_mesh)
    old_distances, _ = new_tree.query(old_mesh.triangles_center, workers=-1)
    new_distances, _ = old_tree.query(new_mesh.triangles_center, workers=-1)

    unchanged = submesh(old_mesh, np.flatnonzero(old_distances <= tolerance))
    removed = submesh(old_mesh, np.flatnonzero(old_distances > tolerance))
    added = submesh(new_mesh, np.flatnonzero(new_distances > tolerance))
    return unchanged, added, removed


def diff_cache_key(id1: str, id2: str) -> str:
    return hashlib.sha256(f"{id1}:{id2}".encode("utf-8")).hexdigest()[:24]


def align_and_diff(stl_path1: Path, stl_path2: Path, output_dir: Path, output_prefix: str) -> dict[str, Any]:
    old_mesh = center_mesh(load_any_mesh(stl_path1))
    new_mesh = center_mesh(load_any_mesh(stl_path2))

    method = "boolean"
    warning = None
    try:
        unchanged, added, removed = try_boolean_diff(old_mesh, new_mesh)
    except Exception as exc:
        method = "distance"
        warning = f"Boolean diff failed; used distance fallback. {exc}"
        unchanged, added, removed = fallback_diff(old_mesh, new_mesh)

    paths = {
        "unchanged": output_dir / f"{output_prefix}_unchanged.ply",
        "added": output_dir / f"{output_prefix}_added.ply",
        "removed": output_dir / f"{output_prefix}_removed.ply",
    }
    write_ply(unchanged, paths["unchanged"], "#808080")
    write_ply(added, paths["added"], "#00ff88")
    write_ply(removed, paths["removed"], "#ff4444")

    metrics = {
        "added_volume": round(float(abs(added.volume)) if nonempty_mesh(added) else 0.0, 2),
        "removed_volume": round(float(abs(removed.volume)) if nonempty_mesh(removed) else 0.0, 2),
        "unchanged_ratio": round(
            min(float(len(unchanged.faces) / max(len(old_mesh.faces), 1)), 1.0) if nonempty_mesh(unchanged) else 0.0,
            2,
        ),
    }
    confidence = "high" if method == "boolean" else "approximate"
    return {"method": method, "warning": warning, "confidence": confidence, "paths": paths, "metrics": metrics}
