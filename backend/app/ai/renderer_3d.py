"""Fast vectorized per-pixel Z-buffer studio renderer for 3D Trimesh assets."""

from __future__ import annotations

from typing import Optional, Tuple

import cv2
import numpy as np
import trimesh


def render_mesh_multiview(
    mesh: trimesh.Trimesh,
    azimuth_deg: float = 28.0,
    elevation_deg: float = 16.0,
    size: int = 512,
    background_rgb: Optional[Tuple[int, int, int]] = None,
) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    """
    Render a colored Trimesh with a true per-pixel Z-buffer (zero painter-sort tears) into:
      - `rgba_cutout`: (H, W, 4) uint8 transparent studio cutout
      - `rgb_photo`: (H, W, 3) uint8 studio-lit RGB photo with soft ground shadow & backdrop
      - `depth_uint8`: (H, W) uint8 normalized camera-space depth map (foreground > 0)
    """
    az = np.deg2rad(azimuth_deg)
    el = np.deg2rad(elevation_deg)

    ry = np.array(
        [[np.cos(az), 0.0, np.sin(az)], [0.0, 1.0, 0.0], [-np.sin(az), 0.0, np.cos(az)]],
        dtype=np.float32,
    )
    rx = np.array(
        [[1.0, 0.0, 0.0], [0.0, np.cos(el), -np.sin(el)], [0.0, np.sin(el), np.cos(el)]],
        dtype=np.float32,
    )
    rot = rx @ ry

    verts = np.asarray(mesh.vertices, dtype=np.float32) @ rot.T
    faces = np.asarray(mesh.faces, dtype=np.int32)
    tri_v = verts[faces]  # (F, 3, 3)

    e1 = tri_v[:, 1] - tri_v[:, 0]
    e2 = tri_v[:, 2] - tri_v[:, 0]
    normals = np.cross(e1, e2)
    normals /= np.linalg.norm(normals, axis=1, keepdims=True) + 1e-8

    # Backface cull slightly loose so edge silhouettes never drop pixels
    vis = normals[:, 2] > -0.08
    if not np.any(vis):
        vis = np.ones(len(faces), dtype=bool)
    tri_v = tri_v[vis]
    normals = normals[vis]

    if getattr(mesh.visual, "face_colors", None) is not None and len(mesh.visual.face_colors) == len(faces):
        base_cols = np.asarray(mesh.visual.face_colors, dtype=np.float32)[vis, :3]
    else:
        base_cols = np.full((len(tri_v), 3), 210.0, dtype=np.float32)

    key_dir = np.array([0.42, 0.68, 0.60], dtype=np.float32)
    key_dir /= np.linalg.norm(key_dir)
    fill_dir = np.array([-0.55, 0.25, 0.45], dtype=np.float32)
    fill_dir /= np.linalg.norm(fill_dir)

    diff_key = np.clip(normals @ key_dir, 0.0, 1.0)
    diff_fill = np.clip(normals @ fill_dir, 0.0, 1.0)
    shade = np.clip(0.36 + 0.60 * diff_key + 0.22 * diff_fill, 0.28, 1.12)[:, None]
    lit_rgb = np.clip(base_cols * shade, 0, 255).astype(np.uint8)

    cam_dist = 3.25
    focal = size * 1.18
    denom = np.clip(cam_dist - tri_v[:, :, 2], 0.4, 10.0)
    px = (tri_v[:, :, 0] / denom) * focal + (size * 0.5)
    py = (-tri_v[:, :, 1] / denom) * focal + (size * 0.5)
    pz = tri_v[:, :, 2]  # closer camera vertices have LARGER z

    x0 = px[:, 0]
    x1 = px[:, 1]
    x2 = px[:, 2]
    y0 = py[:, 0]
    y1 = py[:, 1]
    y2 = py[:, 2]

    area = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0)
    valid_tri = np.abs(area) > 0.25

    zbuf = np.full((size, size), -1e9, dtype=np.float32)
    rgb_cut = np.zeros((size, size, 3), dtype=np.uint8)
    alpha_buf = np.zeros((size, size), dtype=np.uint8)

    xmin_a = np.maximum(0, np.floor(np.minimum(np.minimum(x0, x1), x2)).astype(np.int32))
    xmax_a = np.minimum(size - 1, np.ceil(np.maximum(np.maximum(x0, x1), x2)).astype(np.int32))
    ymin_a = np.maximum(0, np.floor(np.minimum(np.minimum(y0, y1), y2)).astype(np.int32))
    ymax_a = np.minimum(size - 1, np.ceil(np.maximum(np.maximum(y0, y1), y2)).astype(np.int32))

    # Shared coordinate ramp for fast NumPy bounding-box slicing
    gx_all = np.arange(size, dtype=np.float32) + 0.5
    gy_all = np.arange(size, dtype=np.float32) + 0.5

    for idx in np.flatnonzero(valid_tri):
        bx0, bx1 = int(xmin_a[idx]), int(xmax_a[idx])
        by0, by1 = int(ymin_a[idx]), int(ymax_a[idx])
        if bx1 < bx0 or by1 < by0:
            continue

        xs = gx_all[bx0 : bx1 + 1][None, :]
        ys = gy_all[by0 : by1 + 1][:, None]

        inv_a = 1.0 / area[idx]
        w0 = ((x1[idx] - xs) * (y2[idx] - ys) - (y1[idx] - ys) * (x2[idx] - xs)) * inv_a
        w1 = ((x2[idx] - xs) * (y0[idx] - ys) - (y2[idx] - ys) * (x0[idx] - xs)) * inv_a
        w2 = 1.0 - w0 - w1

        inside = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
        if not np.any(inside):
            continue

        z_interp = w0 * pz[idx, 0] + w1 * pz[idx, 1] + w2 * pz[idx, 2]
        sub_z = zbuf[by0 : by1 + 1, bx0 : bx1 + 1]
        closer = inside & (z_interp > sub_z)
        if np.any(closer):
            sub_z[closer] = z_interp[closer]
            rgb_cut[by0 : by1 + 1, bx0 : bx1 + 1][closer] = lit_rgb[idx]
            alpha_buf[by0 : by1 + 1, bx0 : bx1 + 1][closer] = 255

    # Clean anti-aliased RGBA cutout & normalized uint8 depth buffer
    alpha_smooth = cv2.GaussianBlur(alpha_buf, (3, 3), 0.65)
    rgba_cutout = np.dstack([rgb_cut, alpha_smooth])

    fg_mask = alpha_buf > 0
    depth_uint8 = np.zeros((size, size), dtype=np.uint8)
    if np.any(fg_mask):
        z_fg = zbuf[fg_mask]
        z_min, z_max = float(z_fg.min()), float(z_fg.max())
        z_span = max(1e-4, z_max - z_min)
        depth_uint8[fg_mask] = np.clip((z_fg - z_min) / z_span * 235.0 + 20.0, 20, 255).astype(np.uint8)

    bg_top = np.array(background_rgb if background_rgb else (246, 248, 252), dtype=np.float32)
    bg_bot = np.clip(bg_top - 14.0, 200.0, 255.0)
    y_grad = np.linspace(0.0, 1.0, size, dtype=np.float32)[:, None, None]
    bg = bg_top * (1.0 - y_grad) + bg_bot * y_grad

    ys_fg, xs_fg = np.where(fg_mask)
    if len(ys_fg) > 0:
        cx = float(np.mean(xs_fg))
        by = float(np.max(ys_fg))
        rx_s = max(24.0, float(np.max(xs_fg) - np.min(xs_fg)) * 0.44)
        ry_s = max(10.0, rx_s * 0.22)
        yy, xx = np.ogrid[:size, :size]
        ell = ((xx - cx) / rx_s) ** 2 + ((yy - min(size - 12.0, by + 4.0)) / ry_s) ** 2
        shadow = np.exp(-np.clip(ell, 0.0, 10.0) * 1.4) * 0.16
        bg = np.clip(bg * (1.0 - shadow[:, :, None]), 0.0, 255.0)

    a_f = (alpha_smooth.astype(np.float32) / 255.0)[:, :, None]
    rgb_photo = np.clip(rgb_cut.astype(np.float32) * a_f + bg * (1.0 - a_f), 0, 255).astype(np.uint8)
    return rgba_cutout, rgb_photo, depth_uint8
