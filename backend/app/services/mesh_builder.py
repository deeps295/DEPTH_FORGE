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

    # Resample RGBA, continuous alpha mask, and depth cleanly (anti-aliased area downsampling preserves thin struts)
    rgba_grid = cv2.resize(rgba, (res, res), interpolation=cv2.INTER_AREA)
    alpha_eff = np.minimum(rgba[:, :, 3].astype(np.float32), mask.astype(np.float32) * 255.0)
    alpha_grid = cv2.resize(alpha_eff, (res, res), interpolation=cv2.INTER_AREA)
    alpha_grid = cv2.GaussianBlur(alpha_grid, (3, 3), 0)
    mask_grid = alpha_grid >= 88.0
    if not np.any(mask_grid):
        mask_grid = alpha_grid >= 32.0
    depth_grid = cv2.resize(depth_map.astype(np.float32), (res, res), interpolation=cv2.INTER_LINEAR)

    # Ensure at least a small centered region if mask ended up empty
    if not np.any(mask_grid):
        c = res // 2
        r = max(4, res // 6)
        yy, xx = np.ogrid[:res, :res]
        mask_grid = (xx - c) ** 2 + (yy - c) ** 2 <= r ** 2
        depth_grid = np.where(mask_grid, 0.5, 0.0).astype(np.float32)

    # Edge-preserving depth propagation to 4th-corner rim vertices so boundaries never drop to 0
    mask_f = mask_grid.astype(np.float32)
    depth_num = cv2.GaussianBlur(depth_grid * mask_f, (5, 5), 0)
    depth_den = cv2.GaussianBlur(mask_f, (5, 5), 0)
    valid_d = depth_den > 1e-4
    depth_grid = np.where(valid_d, depth_num / np.maximum(depth_den, 1e-4), depth_grid)
    depth_grid = np.where(mask_grid, depth_grid, cv2.GaussianBlur(depth_grid, (3, 3), 0))

    # Subtle 1-cell border bevel only (no balloon inflation)
    dist = cv2.distanceTransform(mask_grid.astype(np.uint8) * 255, cv2.DIST_L2, 5).astype(np.float32)
    edge_bevel = np.clip(dist / 2.2, 0.0, 1.0)

    # Normalized XY coordinates in [-1, 1] (flip Y so image top is +Y in 3D space)
    xs = np.linspace(-1.0, 1.0, res, dtype=np.float32)
    ys = np.linspace(1.0, -1.0, res, dtype=np.float32)
    grid_x, grid_y = np.meshgrid(xs, ys)

    # Rigid-plane-friendly sculpted shell with crisp structural thickness
    front_z = depth_grid * depth_scale * (0.94 + 0.06 * edge_bevel)
    base_thickness = max(0.08, 0.28 * float(depth_scale))
    thickness = base_thickness * (0.86 + 0.14 * edge_bevel)
    back_z = front_z - thickness

    # Include any quad with >= 3 foreground corners so thin slats/legs never snap into detached fragments
    corners_sum = (
        mask_grid[:-1, :-1].astype(np.int32)
        + mask_grid[:-1, 1:].astype(np.int32)
        + mask_grid[1:, :-1].astype(np.int32)
        + mask_grid[1:, 1:].astype(np.int32)
    )
    quad_mask = corners_sum >= 3
    if not np.any(quad_mask):
        quad_mask = corners_sum >= 1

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

    vx = grid_x[used_indices[:, 0], used_indices[:, 1]].copy()
    vy = grid_y[used_indices[:, 0], used_indices[:, 1]].copy()
    vfz = front_z[used_indices[:, 0], used_indices[:, 1]]
    vbz = back_z[used_indices[:, 0], used_indices[:, 1]]

    # Gentle tangential 2D contour corner beveling (straight edges move 0 px; staircase corners bevel cleanly)
    interior_quads = (
        np.pad(quad_mask, ((1, 0), (1, 0)), constant_values=False)
        & np.pad(quad_mask, ((1, 0), (0, 1)), constant_values=False)
        & np.pad(quad_mask, ((0, 1), (1, 0)), constant_values=False)
        & np.pad(quad_mask, ((0, 1), (0, 1)), constant_values=False)
    )
    boundary_grid = used_grid & (~interior_quads)
    bx_grid = grid_x.copy()
    by_grid = grid_y.copy()
    step_xy = 2.0 / max(res - 1, 1)
    for _ in range(max(1, min(2, smooth_iterations))):
        next_bx = bx_grid.copy()
        next_by = by_grid.copy()
        for r, c in np.argwhere(boundary_grid):
            nbr_x = []
            nbr_y = []
            for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                nr, nc = r + dr, c + dc
                if 0 <= nr < res and 0 <= nc < res and boundary_grid[nr, nc]:
                    nbr_x.append(bx_grid[nr, nc])
                    nbr_y.append(by_grid[nr, nc])
            if len(nbr_x) == 2:
                mx = 0.5 * (nbr_x[0] + nbr_x[1])
                my = 0.5 * (nbr_y[0] + nbr_y[1])
                dx = float(np.clip((mx - bx_grid[r, c]) * 0.42, -0.45 * step_xy, 0.45 * step_xy))
                dy = float(np.clip((my - by_grid[r, c]) * 0.42, -0.45 * step_xy, 0.45 * step_xy))
                next_bx[r, c] = bx_grid[r, c] + dx
                next_by[r, c] = by_grid[r, c] + dy
        bx_grid = next_bx
        by_grid = next_by
    vx = bx_grid[used_indices[:, 0], used_indices[:, 1]]
    vy = by_grid[used_indices[:, 0], used_indices[:, 1]]

    front_verts = np.stack([vx, vy, vfz], axis=1)
    back_verts = np.stack([vx, vy, vbz], axis=1)
    vertices = np.vstack([front_verts, back_verts]).astype(np.float64)

    # Map both front, side walls, and rear seamlessly onto left half [0.001, 0.499] of 1024x512 atlas
    # so side-wall quads never interpolate across the center atlas seam while preserving watertight topology.
    u_norm = np.clip((vx + 1.0) * 0.5, 0.0, 1.0)
    v_norm = np.clip((vy + 1.0) * 0.5, 0.0, 1.0)
    shared_uv = np.stack([u_norm * 0.498 + 0.001, v_norm], axis=1)
    uv_coords = np.vstack([shared_uv, shared_uv]).astype(np.float64)

    # Build front and back triangles with consistent outward winding
    f00 = front_map[qy, qx]
    f01 = front_map[qy, qx + 1]
    f10 = front_map[qy + 1, qx]
    f11 = front_map[qy + 1, qx + 1]

    b00 = back_map[qy, qx]
    b01 = back_map[qy, qx + 1]
    b10 = back_map[qy + 1, qx]
    b11 = back_map[qy + 1, qx + 1]

    # Front faces (+Z normal) and Back faces (-Z normal)
    face_blocks = [
        np.stack([f00, f10, f11], axis=1),
        np.stack([f00, f11, f01], axis=1),
        np.stack([b00, b11, b10], axis=1),
        np.stack([b00, b01, b11], axis=1),
    ]

    # Extrude manifold textured side walls along every outer perimeter & interior cutout edge
    top_edges = quad_mask.copy()
    top_edges[1:, :] &= ~quad_mask[:-1, :]
    tr, tc = np.where(top_edges)
    if tr.size > 0:
        ftL, ftR = front_map[tr, tc], front_map[tr, tc + 1]
        btL, btR = back_map[tr, tc], back_map[tr, tc + 1]
        face_blocks.append(np.stack([ftL, ftR, btR], axis=1))
        face_blocks.append(np.stack([ftL, btR, btL], axis=1))

    bot_edges = quad_mask.copy()
    bot_edges[:-1, :] &= ~quad_mask[1:, :]
    br, bc = np.where(bot_edges)
    if br.size > 0:
        fbL, fbR = front_map[br + 1, bc], front_map[br + 1, bc + 1]
        bbL, bbR = back_map[br + 1, bc], back_map[br + 1, bc + 1]
        face_blocks.append(np.stack([fbL, bbR, fbR], axis=1))
        face_blocks.append(np.stack([fbL, bbL, bbR], axis=1))

    left_edges = quad_mask.copy()
    left_edges[:, 1:] &= ~quad_mask[:, :-1]
    lr, lc = np.where(left_edges)
    if lr.size > 0:
        flT, flB = front_map[lr, lc], front_map[lr + 1, lc]
        blT, blB = back_map[lr, lc], back_map[lr + 1, lc]
        face_blocks.append(np.stack([flT, blT, blB], axis=1))
        face_blocks.append(np.stack([flT, blB, flB], axis=1))

    right_edges = quad_mask.copy()
    right_edges[:, :-1] &= ~quad_mask[:, 1:]
    rr, rc = np.where(right_edges)
    if rr.size > 0:
        frT, frB = front_map[rr, rc + 1], front_map[rr + 1, rc + 1]
        brT, brB = back_map[rr, rc + 1], back_map[rr + 1, rc + 1]
        face_blocks.append(np.stack([frT, frB, brB], axis=1))
        face_blocks.append(np.stack([frT, brB, brT], axis=1))

    faces = np.vstack(face_blocks).astype(np.int64)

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

    # Note: Keep straight structural edges crisp without Taubin thin-strut shrinking/waving
    return validate_cleanup_and_export_mesh(mesh, output_dir=output_dir, normalize_scale=True)
