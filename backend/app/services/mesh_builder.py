"""3D Mesh reconstruction and multi-format export (GLB, OBJ, STL) via Trimesh."""

from __future__ import annotations

from pathlib import Path
from typing import Dict, Optional

import cv2
import numpy as np
import trimesh
from PIL import Image


def validate_cleanup_and_export_mesh(
    mesh: trimesh.Trimesh,
    output_dir: Path,
    normalize_scale: bool = True,
) -> Dict:
    """
    Validate geometry and normals, clean degenerate faces/unreferenced vertices,
    check watertightness and volume honestly, and export GLB (primary), OBJ, and STL.
    """
    output_dir.mkdir(parents=True, exist_ok=True)
    if len(mesh.vertices) == 0 or len(mesh.faces) == 0:
        raise ValueError("Generated mesh has zero vertices or faces.")
    if not np.all(np.isfinite(mesh.vertices)):
        raise ValueError("Generated mesh contains non-finite vertex coordinates.")

    mesh.update_faces(mesh.nondegenerate_faces())
    mesh.update_faces(mesh.unique_faces())
    mesh.remove_unreferenced_vertices()

    if len(mesh.vertices) == 0 or len(mesh.faces) == 0:
        raise ValueError("Mesh became empty after degenerate face cleanup.")

    if normalize_scale:
        bounds = mesh.bounds
        center = (bounds[0] + bounds[1]) * 0.5
        mesh.apply_translation(-center)
        extents = mesh.extents
        max_extent = float(np.max(extents)) if np.max(extents) > 1e-6 else 1.0
        mesh.apply_scale(2.0 / max_extent)

    mesh.fix_normals()
    normals_valid = bool(
        len(mesh.face_normals) == len(mesh.faces)
        and np.all(np.isfinite(mesh.face_normals))
        and np.all(np.isfinite(mesh.vertex_normals))
    )

    is_watertight = bool(mesh.is_watertight)
    is_volume = bool(mesh.is_volume) if is_watertight else False
    manufacturing_ready = bool(is_watertight and is_volume and normals_valid and len(mesh.faces) > 0)

    glb_path = output_dir / "model.glb"
    obj_path = output_dir / "model.obj"
    stl_path = output_dir / "model.stl"

    mesh.export(glb_path, file_type="glb")
    mesh.export(obj_path, file_type="obj")
    mesh.export(stl_path, file_type="stl")

    final_extents = mesh.extents
    return {
        "glb_path": glb_path,
        "obj_path": obj_path,
        "stl_path": stl_path,
        "vertex_count": int(len(mesh.vertices)),
        "face_count": int(len(mesh.faces)),
        "is_watertight": is_watertight,
        "is_volume": is_volume,
        "normals_valid": normals_valid,
        "manufacturing_ready": manufacturing_ready,
        "dimensions": {
            "width": round(float(final_extents[0]), 4),
            "height": round(float(final_extents[1]), 4),
            "depth": round(float(final_extents[2]), 4),
        },
        "file_sizes_bytes": {
            "glb": glb_path.stat().st_size,
            "obj": obj_path.stat().st_size,
            "stl": stl_path.stat().st_size,
        },
    }


def build_3d_mesh_from_depth(
    rgba: np.ndarray,
    mask: np.ndarray,
    depth_map: np.ndarray,
    output_dir: Path,
    grid_resolution: int = 160,
    depth_scale: float = 0.42,
    smooth_iterations: int = 4,
    preserve_colors: bool = True,
    texture_atlas: Optional[Image.Image] = None,
    roughness: float = 0.55,
    metalness: float = 0.1,
) -> Dict:
    """
    Reconstruct a closed, watertight, vertex-colored 3D mesh from a segmented RGBA image
    and normalized depth map, then export GLB, OBJ, and STL files.
    """
    output_dir.mkdir(parents=True, exist_ok=True)
    res = max(48, min(240, int(grid_resolution)))

    # Resample RGBA, mask, and depth to mesh grid resolution
    rgba_grid = cv2.resize(rgba, (res, res), interpolation=cv2.INTER_AREA)
    mask_grid = cv2.resize(mask.astype(np.uint8), (res, res), interpolation=cv2.INTER_NEAREST) > 0
    depth_grid = cv2.resize(depth_map.astype(np.float32), (res, res), interpolation=cv2.INTER_LINEAR)

    # Ensure at least a small centered region if mask ended up empty
    if not np.any(mask_grid):
        c = res // 2
        r = max(4, res // 6)
        yy, xx = np.ogrid[:res, :res]
        mask_grid = (xx - c) ** 2 + (yy - c) ** 2 <= r ** 2
        depth_grid = np.where(mask_grid, 0.5, 0.0).astype(np.float32)

    # Distance from boundary for seamless front-to-back edge tapering
    dist = cv2.distanceTransform(mask_grid.astype(np.uint8) * 255, cv2.DIST_L2, 5).astype(np.float32)
    max_dist = max(float(dist.max()), 1.0)
    edge_taper = np.clip(dist / max(2.2, max_dist * 0.14), 0.0, 1.0)
    edge_taper = np.sqrt(edge_taper)

    # Normalized XY coordinates in [-1, 1] (flip Y so image top is +Y in 3D space)
    xs = np.linspace(-1.0, 1.0, res, dtype=np.float32)
    ys = np.linspace(1.0, -1.0, res, dtype=np.float32)
    grid_x, grid_y = np.meshgrid(xs, ys)

    front_z = depth_grid * depth_scale * edge_taper
    # Symmetric softer back shell so object has believable 3D volume from behind
    back_z = -(0.35 * depth_grid + 0.18 * (dist / max_dist)) * depth_scale * edge_taper

    # Identify active cells where at least 3 corners or quad is inside mask
    quad_mask = (
        mask_grid[:-1, :-1]
        & mask_grid[:-1, 1:]
        & mask_grid[1:, :-1]
        & mask_grid[1:, 1:]
    )
    if not np.any(quad_mask):
        quad_mask = mask_grid[:-1, :-1] | mask_grid[:-1, 1:] | mask_grid[1:, :-1] | mask_grid[1:, 1:]

    # Determine vertices used by active quads
    used_grid = np.zeros((res, res), dtype=bool)
    qy, qx = np.where(quad_mask)
    used_grid[qy, qx] = True
    used_grid[qy, qx + 1] = True
    used_grid[qy + 1, qx] = True
    used_grid[qy + 1, qx + 1] = True

    used_indices = np.argwhere(used_grid)
    n_verts = len(used_indices)

    front_map = np.full((res, res), -1, dtype=np.int32)
    back_map = np.full((res, res), -1, dtype=np.int32)
    for idx, (r, c) in enumerate(used_indices):
        front_map[r, c] = idx
        back_map[r, c] = n_verts + idx

    vx = grid_x[used_indices[:, 0], used_indices[:, 1]]
    vy = grid_y[used_indices[:, 0], used_indices[:, 1]]
    vfz = front_z[used_indices[:, 0], used_indices[:, 1]]
    vbz = back_z[used_indices[:, 0], used_indices[:, 1]]

    # Force boundary vertices onto Z = 0 seam so front and back meet cleanly
    boundary_grid = used_grid & ~(
        np.pad(quad_mask, ((1, 0), (1, 0)), constant_values=False)
        & np.pad(quad_mask, ((1, 0), (0, 1)), constant_values=False)
        & np.pad(quad_mask, ((0, 1), (1, 0)), constant_values=False)
        & np.pad(quad_mask, ((0, 1), (0, 1)), constant_values=False)
    )
    is_boundary = boundary_grid[used_indices[:, 0], used_indices[:, 1]]
    vfz = np.where(is_boundary, 0.0, vfz)
    vbz = np.where(is_boundary, 0.0, vbz)

    front_verts = np.stack([vx, vy, vfz], axis=1)
    back_verts = np.stack([vx, vy, vbz], axis=1)
    vertices = np.vstack([front_verts, back_verts]).astype(np.float64)

    # Compute exact UV coordinates for 1024x512 atlas (left half = front, right half = mirrored rear)
    u_norm = np.clip((vx + 1.0) * 0.5, 0.0, 1.0)
    v_norm = np.clip((vy + 1.0) * 0.5, 0.0, 1.0)
    front_uv = np.stack([u_norm * 0.498 + 0.001, v_norm], axis=1)
    back_uv = np.stack([0.501 + (1.0 - u_norm) * 0.498, v_norm], axis=1)
    uv_coords = np.vstack([front_uv, back_uv]).astype(np.float64)

    # Build front and back triangles with consistent outward winding
    f00 = front_map[qy, qx]
    f01 = front_map[qy, qx + 1]
    f10 = front_map[qy + 1, qx]
    f11 = front_map[qy + 1, qx + 1]

    b00 = back_map[qy, qx]
    b01 = back_map[qy, qx + 1]
    b10 = back_map[qy + 1, qx]
    b11 = back_map[qy + 1, qx + 1]

    # Front faces (+Z normal): (f00, f10, f11) and (f00, f11, f01)
    front_tris_1 = np.stack([f00, f10, f11], axis=1)
    front_tris_2 = np.stack([f00, f11, f01], axis=1)
    # Back faces (-Z normal): reversed winding
    back_tris_1 = np.stack([b00, b11, b10], axis=1)
    back_tris_2 = np.stack([b00, b01, b11], axis=1)

    faces = np.vstack([front_tris_1, front_tris_2, back_tris_1, back_tris_2]).astype(np.int64)

    if preserve_colors and texture_atlas is not None:
        pbr_mat = trimesh.visual.material.PBRMaterial(
            name="DepthForgePreservedMaterial",
            baseColorTexture=texture_atlas,
            roughnessFactor=float(np.clip(roughness, 0.1, 0.95)),
            metallicFactor=float(np.clip(metalness, 0.0, 0.95)),
            doubleSided=True,
        )
        visual = trimesh.visual.TextureVisuals(uv=uv_coords, material=pbr_mat)
        mesh = trimesh.Trimesh(vertices=vertices, faces=faces, visual=visual, process=True)
    elif preserve_colors:
        rgb_sampled = rgba_grid[used_indices[:, 0], used_indices[:, 1], :3]
        alpha_full = np.full((n_verts, 1), 255, dtype=np.uint8)
        front_colors = np.hstack([rgb_sampled, alpha_full])
        back_rgb = np.clip(rgb_sampled.astype(np.float32) * 0.85, 0, 255).astype(np.uint8)
        back_colors = np.hstack([back_rgb, alpha_full])
        vertex_colors = np.vstack([front_colors, back_colors])
        mesh = trimesh.Trimesh(vertices=vertices, faces=faces, vertex_colors=vertex_colors, process=True)
    else:
        vertex_colors = np.tile(np.array([[226, 232, 240, 255]], dtype=np.uint8), (2 * n_verts, 1))
        mesh = trimesh.Trimesh(vertices=vertices, faces=faces, vertex_colors=vertex_colors, process=True)

    # Merge coincident seam vertices while preserving UV coordinates
    mesh.merge_vertices(merge_tex=True, merge_norm=False)
    mesh.update_faces(mesh.nondegenerate_faces())
    mesh.update_faces(mesh.unique_faces())
    mesh.remove_unreferenced_vertices()

    if smooth_iterations > 0 and len(mesh.vertices) > 12:
        try:
            trimesh.smoothing.filter_taubin(mesh, lamb=0.45, nu=-0.42, iterations=smooth_iterations)
        except Exception:
            pass

    return validate_cleanup_and_export_mesh(mesh, output_dir=output_dir, normalize_scale=True)
