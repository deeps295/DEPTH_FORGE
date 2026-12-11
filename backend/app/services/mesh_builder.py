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

    # Resample RGBA, continuous alpha mask, and depth smoothly
    rgba_grid = cv2.resize(rgba, (res, res), interpolation=cv2.INTER_AREA)
    alpha_eff = np.minimum(rgba[:, :, 3].astype(np.float32), mask.astype(np.float32) * 255.0)
    alpha_grid = cv2.resize(alpha_eff, (res, res), interpolation=cv2.INTER_AREA)
    alpha_grid = cv2.GaussianBlur(alpha_grid, (3, 3), 0)
    mask_grid = alpha_grid >= 96.0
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

    # Mask-normalized smooth depth propagation (never dips into background voids at rims)
    mask_f = mask_grid.astype(np.float32)
    depth_num = cv2.GaussianBlur(depth_grid * mask_f, (9, 9), 0)
    depth_den = cv2.GaussianBlur(mask_f, (9, 9), 0)
    valid_d = depth_den > 1e-4
    depth_grid = np.where(valid_d, depth_num / np.maximum(depth_den, 1e-4), float(np.median(depth_grid[mask_grid])))

    # Continuous sub-pixel 2D Signed Distance Field in voxel units (eliminates staircase spikes)
    dist_in = cv2.distanceTransform(mask_grid.astype(np.uint8), cv2.DIST_L2, 5).astype(np.float32)
    dist_out = cv2.distanceTransform((~mask_grid).astype(np.uint8), cv2.DIST_L2, 5).astype(np.float32)
    subpixel_bias = np.clip((alpha_grid - 96.0) / 160.0, -0.45, 0.45)
    sdf_2d = np.where(mask_grid, dist_in - 0.5, -(dist_out - 0.5)) + subpixel_bias
    sdf_2d = cv2.GaussianBlur(sdf_2d, (3, 3), 0.75)

    # Construct smooth 3D rounded-chamfer SDF volume and extract manifold surface via Marching Cubes
    from skimage.measure import marching_cubes  # type: ignore

    xy_step = 2.0 / max(res - 1, 1)
    fg_depths = depth_grid[mask_grid]
    d_min_val = float(fg_depths.min()) if fg_depths.size > 0 else 0.0
    d_max_val = float(fg_depths.max()) if fg_depths.size > 0 else 1.0

    base_thickness = max(0.14, 0.34 * float(depth_scale))
    max_dist_in = max(float(dist_in.max()), 1.0)
    radial_norm = np.sqrt(np.clip(dist_in / max_dist_in, 0.0, 1.0))
    thick_map = base_thickness * (0.62 + 0.85 * radial_norm)

    z_front = depth_grid * float(depth_scale) + 0.18 * base_thickness * radial_norm
    z_back = z_front - thick_map
    z_center = 0.5 * (z_front + z_back)
    half_thick = 0.5 * thick_map

    z_min = float((d_min_val * float(depth_scale)) - (base_thickness * 1.55) - 0.06)
    z_max = float((d_max_val * float(depth_scale)) + (0.20 * base_thickness) + 0.06)
    nz = max(36, min(64, int(round((z_max - z_min) / max(xy_step, 1e-4))) + 6))
    zs = np.linspace(z_min, z_max, nz, dtype=np.float32)
    vz_step = (z_max - z_min) / max(nz - 1, 1)

    # Rounded CAD fillet radius (~1.25 voxels) smoothly rounds front/back rims without staircase edges
    dz_in = (half_thick[:, :, None] - np.abs(zs[None, None, :] - z_center[:, :, None])) / xy_step
    sxy = sdf_2d[:, :, None]
    fillet_r = 1.25
    u_sdf = fillet_r - sxy
    v_sdf = fillet_r - dz_in
    vol = -(
        np.sqrt(np.maximum(u_sdf, 0.0) ** 2 + np.maximum(v_sdf, 0.0) ** 2)
        + np.minimum(np.maximum(u_sdf, v_sdf), 0.0)
        - fillet_r
    )
    vol = np.pad(vol, ((1, 1), (1, 1), (1, 1)), mode="constant", constant_values=-2.5)

    mc_verts, mc_faces, _, _ = marching_cubes(vol, level=0.0, gradient_direction="ascent")
    y_norm = np.clip((mc_verts[:, 0] - 1.0) / max(res - 1, 1), 0.0, 1.0)
    x_norm = np.clip((mc_verts[:, 1] - 1.0) / max(res - 1, 1), 0.0, 1.0)
    vx = -1.0 + 2.0 * x_norm
    vy = 1.0 - 2.0 * y_norm
    vz = z_min + (mc_verts[:, 2] - 1.0) * vz_step

    vertices = np.stack([vx, vy, vz], axis=1).astype(np.float64)
    faces = mc_faces.astype(np.int64)

    # Seamless UV coordinates onto left half [0.001, 0.499] of 1024x512 atlas (edge-padded foreground)
    uv_coords = np.stack([x_norm * 0.498 + 0.001, 1.0 - y_norm], axis=1).astype(np.float64)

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
        sample_r = np.clip(np.round(y_norm * (res - 1)).astype(np.int32), 0, res - 1)
        sample_c = np.clip(np.round(x_norm * (res - 1)).astype(np.int32), 0, res - 1)
        rgb_sampled = rgba_grid[sample_r, sample_c, :3]
        alpha_full = np.full((len(vertices), 1), 255, dtype=np.uint8)
        vertex_colors = np.hstack([rgb_sampled, alpha_full])
        mesh = trimesh.Trimesh(vertices=vertices, faces=faces, vertex_colors=vertex_colors, process=True)
    else:
        vertex_colors = np.tile(np.array([[226, 232, 240, 255]], dtype=np.uint8), (len(vertices), 1))
        mesh = trimesh.Trimesh(vertices=vertices, faces=faces, vertex_colors=vertex_colors, process=True)

    mesh.update_faces(mesh.nondegenerate_faces())
    mesh.update_faces(mesh.unique_faces())
    mesh.remove_unreferenced_vertices()

    if len(mesh.vertices) > 24:
        try:
            passes = max(2, min(4, int(smooth_iterations) + 2))
            trimesh.smoothing.filter_taubin(mesh, lamb=0.38, nu=-0.36, iterations=passes)
        except Exception:
            pass

    return validate_cleanup_and_export_mesh(mesh, output_dir=output_dir, normalize_scale=True)
