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
    depth_span = max(0.38, 1.18 * float(depth_scale))
    d_centered = (depth_grid - 0.5) * depth_span

    # True local silhouette radius in world units: keeps thin legs cylindrical while inflating wide bodies cleanly
    raw_radius = dist_in * xy_step * 0.92
    max_body_half = 0.28 + 0.65 * float(depth_scale)
    local_radius = np.clip(raw_radius, 0.042, max_body_half)
    local_radius = np.where(mask_grid, local_radius, 0.042).astype(np.float32)

    # Smooth transition between thin structures (legs, handles) and volumetric bodies (cars, sofas, fruits)
    bulk_w = np.clip((dist_in * xy_step - 0.055) / 0.13, 0.0, 1.0).astype(np.float32) ** 1.15
    rear_anchor = float(np.percentile(d_centered[mask_grid], 18)) if fg_depths.size > 0 else -0.15
    rear_anchor = min(rear_anchor, -0.08 * depth_span)

    z_front = d_centered + local_radius * (0.95 - 0.22 * bulk_w)
    z_back_thin = d_centered - local_radius * 0.95
    z_back_bulk = np.minimum(z_back_thin, rear_anchor - local_radius * 0.65)
    z_back = (1.0 - bulk_w) * z_back_thin + bulk_w * z_back_bulk
    z_back = cv2.GaussianBlur(z_back, (5, 5), 0)

    z_center = 0.5 * (z_front + z_back)
    half_thick = np.maximum(0.036, 0.5 * (z_front - z_back))

    fg_z_min = float(np.min(z_back[mask_grid])) if fg_depths.size > 0 else -0.35
    fg_z_max = float(np.max(z_front[mask_grid])) if fg_depths.size > 0 else 0.35
    z_min = fg_z_min - 0.06
    z_max = fg_z_max + 0.06
    nz = max(48, min(96, int(round((z_max - z_min) / max(xy_step, 1e-4))) + 6))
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
