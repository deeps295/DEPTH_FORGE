"""Parametric 16-category 3D Trimesh generator and 32^3 volumetric voxelizer."""

from __future__ import annotations

from typing import Dict, List, Optional, Sequence, Tuple

import numpy as np
import trimesh
from scipy.ndimage import binary_closing, binary_fill_holes

CATEGORIES: Tuple[str, ...] = (
    "chair",
    "sofa",
    "table",
    "lamp",
    "camera",
    "sneaker",
    "drone",
    "ceiling_fan",
    "fridge",
    "washing_machine",
    "laptop",
    "sports_car",
    "guitar",
    "headphones",
    "mug",
    "vase",
)

CAT_TO_IDX: Dict[str, int] = {name: i for i, name in enumerate(CATEGORIES)}

# Sensible real-world default RGBA studio palettes per class (primary, secondary, accent, dark)
DEFAULT_PALETTES: Dict[str, Tuple[Tuple[int, int, int], Tuple[int, int, int], Tuple[int, int, int]]] = {
    "chair": ((156, 102, 56), (234, 226, 211), (110, 68, 34)),
    "sofa": ((94, 123, 109), (234, 226, 211), (138, 92, 52)),
    "table": ((165, 114, 68), (92, 60, 34), (48, 52, 60)),
    "lamp": ((42, 46, 54), (198, 156, 78), (252, 235, 184)),
    "camera": ((28, 31, 38), (192, 200, 212), (18, 42, 74)),
    "sneaker": ((244, 246, 250), (186, 152, 107), (168, 178, 192)),
    "drone": ((40, 44, 54), (112, 122, 138), (204, 212, 224)),
    "ceiling_fan": ((194, 152, 76), (154, 98, 52), (248, 236, 198)),
    "fridge": ((176, 184, 194), (218, 224, 232), (38, 44, 56)),
    "washing_machine": ((240, 244, 248), (206, 214, 224), (24, 38, 58)),
    "laptop": ((196, 204, 214), (34, 38, 46), (22, 28, 38)),
    "sports_car": ((188, 36, 42), (32, 36, 44), (198, 206, 216)),
    "guitar": ((198, 146, 86), (120, 68, 34), (36, 32, 30)),
    "headphones": ((32, 36, 44), (190, 198, 210), (74, 80, 92)),
    "mug": ((94, 128, 112), (238, 232, 220), (184, 116, 72)),
    "vase": ((186, 98, 62), (228, 216, 196), (48, 112, 76)),
}


def _colored_mesh(mesh: trimesh.Trimesh, rgb: Tuple[int, int, int]) -> trimesh.Trimesh:
    rgba = np.array([rgb[0], rgb[1], rgb[2], 255], dtype=np.uint8)
    face_colors = np.tile(rgba, (len(mesh.faces), 1))
    mesh.visual = trimesh.visual.ColorVisuals(mesh=mesh, face_colors=face_colors)
    return mesh


def _box(extents: Sequence[float], pos: Sequence[float], rgb: Tuple[int, int, int], rot: Optional[Sequence[float]] = None) -> trimesh.Trimesh:
    m = trimesh.creation.box(extents=extents)
    if rot is not None:
        rx, ry, rz = rot
        if abs(rx) > 1e-6:
            m.apply_transform(trimesh.transformations.rotation_matrix(rx, [1, 0, 0]))
        if abs(ry) > 1e-6:
            m.apply_transform(trimesh.transformations.rotation_matrix(ry, [0, 1, 0]))
        if abs(rz) > 1e-6:
            m.apply_transform(trimesh.transformations.rotation_matrix(rz, [0, 0, 1]))
    m.apply_translation(pos)
    return _colored_mesh(m, rgb)


def _cyl(r: float, h: float, pos: Sequence[float], rgb: Tuple[int, int, int], rot: Optional[Sequence[float]] = None, sections: int = 20) -> trimesh.Trimesh:
    # trimesh cylinder defaults along Z; align along Y first to match Three.js intuitively
    m = trimesh.creation.cylinder(radius=max(0.01, float(r)), height=max(0.01, float(h)), sections=sections)
    m.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2.0, [1, 0, 0]))
    if rot is not None:
        rx, ry, rz = rot
        if abs(rx) > 1e-6:
            m.apply_transform(trimesh.transformations.rotation_matrix(rx, [1, 0, 0]))
        if abs(ry) > 1e-6:
            m.apply_transform(trimesh.transformations.rotation_matrix(ry, [0, 1, 0]))
        if abs(rz) > 1e-6:
            m.apply_transform(trimesh.transformations.rotation_matrix(rz, [0, 0, 1]))
    m.apply_translation(pos)
    return _colored_mesh(m, rgb)


def _sph(r: float, pos: Sequence[float], rgb: Tuple[int, int, int], scale: Optional[Sequence[float]] = None, sub: int = 2) -> trimesh.Trimesh:
    m = trimesh.creation.icosphere(subdivisions=sub, radius=max(0.01, float(r)))
    if scale is not None:
        mat = np.eye(4)
        mat[0, 0], mat[1, 1], mat[2, 2] = scale
        m.apply_transform(mat)
    m.apply_translation(pos)
    return _colored_mesh(m, rgb)


def _cone(r: float, h: float, pos: Sequence[float], rgb: Tuple[int, int, int], rot: Optional[Sequence[float]] = None, sections: int = 20) -> trimesh.Trimesh:
    m = trimesh.creation.cone(radius=max(0.01, float(r)), height=max(0.01, float(h)), sections=sections)
    m.apply_transform(trimesh.transformations.rotation_matrix(-np.pi / 2.0, [1, 0, 0]))
    m.apply_translation([0, -h * 0.25, 0])
    if rot is not None:
        rx, ry, rz = rot
        if abs(rx) > 1e-6:
            m.apply_transform(trimesh.transformations.rotation_matrix(rx, [1, 0, 0]))
        if abs(ry) > 1e-6:
            m.apply_transform(trimesh.transformations.rotation_matrix(ry, [0, 1, 0]))
        if abs(rz) > 1e-6:
            m.apply_transform(trimesh.transformations.rotation_matrix(rz, [0, 0, 1]))
    m.apply_translation(pos)
    return _colored_mesh(m, rgb)


def _torus(major_r: float, minor_r: float, pos: Sequence[float], rgb: Tuple[int, int, int], rot: Optional[Sequence[float]] = None) -> trimesh.Trimesh:
    m = trimesh.creation.torus(major_radius=max(0.02, float(major_r)), minor_radius=max(0.008, float(minor_r)), major_sections=28, minor_sections=12)
    if rot is not None:
        rx, ry, rz = rot
        if abs(rx) > 1e-6:
            m.apply_transform(trimesh.transformations.rotation_matrix(rx, [1, 0, 0]))
        if abs(ry) > 1e-6:
            m.apply_transform(trimesh.transformations.rotation_matrix(ry, [0, 1, 0]))
        if abs(rz) > 1e-6:
            m.apply_transform(trimesh.transformations.rotation_matrix(rz, [0, 0, 1]))
    m.apply_translation(pos)
    return _colored_mesh(m, rgb)


def _extrude_beveled_profile(
    pts_2d: Sequence[Tuple[float, float]],
    depth: float,
    bevel: float,
    rgb: Tuple[int, int, int],
    scale_x: float = 1.0,
    scale_y: float = 1.0,
) -> trimesh.Trimesh:
    """
    Construct a closed, manifold, smoothly beveled 3D extruded mesh from a 2D closed silhouette
    around its interior centroid (requires no shapely dependency).
    """
    pts = np.asarray(pts_2d, dtype=np.float64)
    pts[:, 0] *= scale_x
    pts[:, 1] *= scale_y
    n = len(pts)
    cx, cy = float(np.mean(pts[:, 0])), float(np.mean(pts[:, 1]))
    center_2d = np.array([cx, cy], dtype=np.float64)

    # Shrink cap points slightly inward to form chamfered 3D edges
    dirs = pts - center_2d[None, :]
    norms = np.linalg.norm(dirs, axis=1, keepdims=True) + 1e-8
    inset = np.minimum(bevel, norms * 0.45)
    cap_pts = pts - (dirs / norms) * inset

    hz = depth * 0.5
    bz = hz + bevel * 0.85

    # Vertex rings: [0..n-1]=back outer, [n..2n-1]=front outer, [2n..3n-1]=back cap, [3n..4n-1]=front cap,
    # 4n=back center, 4n+1=front center
    verts: List[List[float]] = []
    for p2 in pts:
        verts.append([float(p2[0]), float(p2[1]), -hz])
    for p2 in pts:
        verts.append([float(p2[0]), float(p2[1]), hz])
    for p2 in cap_pts:
        verts.append([float(p2[0]), float(p2[1]), -bz])
    for p2 in cap_pts:
        verts.append([float(p2[0]), float(p2[1]), bz])
    verts.append([cx, cy, -bz])
    verts.append([cx, cy, bz])

    back_c = 4 * n
    front_c = 4 * n + 1
    faces: List[List[int]] = []

    for i in range(n):
        j = (i + 1) % n
        # Outer wall quad
        faces.append([i, n + i, n + j])
        faces.append([i, n + j, j])
        # Front chamfer quad
        faces.append([n + i, 3 * n + i, 3 * n + j])
        faces.append([n + i, 3 * n + j, n + j])
        # Back chamfer quad
        faces.append([2 * n + i, i, j])
        faces.append([2 * n + i, j, 2 * n + j])
        # Front & back fan caps
        faces.append([front_c, 3 * n + i, 3 * n + j])
        faces.append([back_c, 2 * n + j, 2 * n + i])

    m = trimesh.Trimesh(vertices=np.array(verts, dtype=np.float64), faces=np.array(faces, dtype=np.int64), process=True)
    m.fix_normals()
    return _colored_mesh(m, rgb)


def sample_random_params(rng: np.random.Generator) -> np.ndarray:
    """Return an 8-dim normalized geometry variation vector in [-1, 1]."""
    return rng.uniform(-1.0, 1.0, size=(8,)).astype(np.float32)


def sample_category_palette(category: str, rng: np.random.Generator) -> Tuple[Tuple[int, int, int], Tuple[int, int, int], Tuple[int, int, int]]:
    """Sample realistic color variations per category without invalid cartoon tints."""
    base = DEFAULT_PALETTES[category]
    out = []
    for rgb in base:
        jitter = rng.integers(-22, 23, size=3)
        c = np.clip(np.array(rgb, dtype=np.int32) + jitter, 14, 248)
        out.append((int(c[0]), int(c[1]), int(c[2])))
    # Occasionally vary primary wood/fabric/paint hue slightly for diversity
    if category in {"sofa", "mug", "sports_car", "vase"} and rng.random() < 0.45:
        swatches = [
            (78, 108, 148),
            (142, 68, 58),
            (72, 118, 92),
            (182, 132, 64),
            (92, 88, 110),
        ]
        out[0] = swatches[int(rng.integers(0, len(swatches)))]
    return (out[0], out[1], out[2])


def build_parametric_trimesh(
    category: str,
    params: Optional[Sequence[float]] = None,
    palette: Optional[Tuple[Tuple[int, int, int], Tuple[int, int, int], Tuple[int, int, int]]] = None,
    min_faces: int = 0,
) -> trimesh.Trimesh:
    """
    Build a centered, normalized (max extent = 1.92) colored 3D mesh for any of the 16 classes.
    Optional `min_faces` subdivides the mesh cleanly for high-resolution 3D dataset storage.
    """
    p = np.zeros(8, dtype=np.float32)
    if params is not None:
        arr = np.asarray(params, dtype=np.float32).flatten()
        n = min(len(arr), 8)
        p[:n] = np.clip(arr[:n], -1.0, 1.0)

    c1, c2, c3 = palette or DEFAULT_PALETTES[category]
    parts: List[trimesh.Trimesh] = []

    if category == "chair":
        sw = 1.15 + p[0] * 0.18
        sd = 1.08 + p[1] * 0.16
        bh = 0.96 + p[2] * 0.22
        lh = 0.88 + p[3] * 0.14
        parts.append(_box([sw, 0.11, sd], [0, 0, 0], c1))
        parts.append(_box([sw * 0.88, 0.08, sd * 0.88], [0, 0.09, 0.03], c2))
        for x in (-sw * 0.43, sw * 0.43):
            parts.append(_cyl(0.04, bh, [x, bh * 0.5, -sd * 0.44], c1, [-0.1, 0, 0]))
            for z in (-sd * 0.4, sd * 0.4):
                parts.append(_cyl(0.038, lh, [x, -lh * 0.5, z], c1))
            parts.append(_cyl(0.022, sd * 0.8, [x, -lh * 0.52, 0], c3, [np.pi / 2, 0, 0]))
        parts.append(_box([sw * 0.94, 0.15, 0.08], [0, bh - 0.06, -sd * 0.48], c1, [-0.1, 0, 0]))
        for x in np.linspace(-sw * 0.26, sw * 0.26, 4):
            parts.append(_cyl(0.02, bh * 0.86, [float(x), bh * 0.46, -sd * 0.44], c1, [-0.1, 0, 0]))
        if p[4] > 0.1:
            for x in (-sw * 0.46, sw * 0.46):
                parts.append(_box([0.07, 0.06, sd * 0.72], [x, 0.34, -0.04], c1))
                parts.append(_cyl(0.03, 0.32, [x, 0.18, sd * 0.26], c1))

    elif category == "sofa":
        w = 2.0 + p[0] * 0.32
        d = 0.92 + p[1] * 0.16
        bh = 0.62 + p[2] * 0.14
        aw = 0.22 + p[3] * 0.05
        parts.append(_box([w, 0.28, d], [0, -0.18, 0], c1))
        parts.append(_box([w, bh, 0.2], [0, bh * 0.28, -d * 0.4], c1))
        for x in (-w * 0.5 + aw * 0.45, w * 0.5 - aw * 0.45):
            parts.append(_box([aw, 0.46, d], [x, 0.02, 0], c1))
            for z in (-d * 0.36, d * 0.36):
                parts.append(_cyl(0.04, 0.22, [x, -0.4, z], c3))
        cushions = 3 if p[4] >= -0.2 else 2
        inner_w = (w - 2 * aw - 0.06) / cushions
        for i in range(cushions):
            cx = -0.5 * (w - 2 * aw) + inner_w * (i + 0.5)
            parts.append(_box([inner_w * 0.94, 0.14, d * 0.74], [cx, 0.0, 0.08], c2))
            parts.append(_box([inner_w * 0.92, bh * 0.62, 0.16], [cx, 0.24, -d * 0.2], c1, [-0.14, 0, 0]))

    elif category == "table":
        w = 1.9 + p[0] * 0.35
        d = 1.08 + p[1] * 0.22
        lh = 0.88 + p[2] * 0.15
        if p[3] > 0.35:
            # Round pedestal dining/coffee table
            r = 0.82 + p[0] * 0.15
            parts.append(_cyl(r, 0.08, [0, 0.32, 0], c1, sections=32))
            parts.append(_cyl(r * 0.14, lh, [0, 0.32 - lh * 0.5, 0], c2))
            parts.append(_cyl(r * 0.5, 0.07, [0, 0.32 - lh, 0], c3, sections=28))
        else:
            parts.append(_box([w, 0.09, d], [0, 0.32, 0], c1))
            parts.append(_box([w * 0.88, 0.09, d * 0.82], [0, 0.24, 0], c2))
            for x in (-w * 0.42, w * 0.42):
                for z in (-d * 0.38, d * 0.38):
                    parts.append(_cyl(0.044, lh, [x, 0.3 - lh * 0.5, z], c1))

    elif category == "lamp":
        h = 1.32 + p[0] * 0.25
        sr = 0.44 + p[1] * 0.12
        parts.append(_cyl(0.46 + p[2] * 0.08, 0.1, [0, -0.78, 0], c2, sections=28))
        parts.append(_cyl(0.04, h, [-0.18, -0.06, 0], c2, [0, 0, -0.18]))
        parts.append(_cone(sr, 0.48 + p[3] * 0.1, [0.18, h * 0.38, 0], c1, [0, 0, 0.36], sections=28))
        parts.append(_sph(0.12, [0.24, h * 0.22, 0], c3))

    elif category == "camera":
        bw = 1.56 + p[0] * 0.2
        bh = 0.96 + p[1] * 0.14
        ll = 0.48 + p[2] * 0.18
        lr = 0.42 + p[3] * 0.07
        parts.append(_box([bw, bh, 0.54], [0, -0.02, -0.04], c1))
        parts.append(_box([bw * 0.96, 0.12, 0.5], [0, bh * 0.5 + 0.04, -0.04], c2))
        parts.append(_box([0.68, 0.24, 0.44], [0.02, bh * 0.5 + 0.18, -0.04], c1))
        parts.append(_box([0.28, bh * 0.9, 0.28], [-bw * 0.42, -0.02, 0.2], c1))
        parts.append(_cyl(0.11, 0.08, [bw * 0.32, bh * 0.5 + 0.12, 0.02], c2))
        parts.append(_cyl(lr + 0.03, 0.08, [0.06, -0.02, 0.26], c2, [np.pi / 2, 0, 0], sections=28))
        parts.append(_cyl(lr, ll, [0.06, -0.02, 0.28 + ll * 0.5], c1, [np.pi / 2, 0, 0], sections=28))
        parts.append(_sph(lr * 0.74, [0.06, -0.02, 0.31 + ll], c3, [1, 1, 0.28]))

    elif category == "sneaker":
        sx = 1.0 + p[0] * 0.1
        sy = 1.0 + p[1] * 0.08
        # Sculpted gum rubber outsole, cushioned white EVA midsole, and organic contoured upper
        parts.append(
            _extrude_beveled_profile(
                [(-0.96, -0.44), (0.68, -0.44), (1.06, -0.32), (1.02, -0.25), (-0.98, -0.32)],
                depth=0.52,
                bevel=0.055,
                rgb=c2,
                scale_x=sx,
                scale_y=sy,
            )
        )
        parts.append(
            _extrude_beveled_profile(
                [(-0.98, -0.32), (1.02, -0.25), (1.02, -0.15), (0.52, -0.17), (-0.56, -0.10), (-0.96, -0.08)],
                depth=0.49,
                bevel=0.075,
                rgb=c1,
                scale_x=sx,
                scale_y=sy,
            )
        )
        parts.append(
            _extrude_beveled_profile(
                [
                    (-0.92, -0.10),
                    (0.96, -0.17),
                    (1.02, -0.05),
                    (0.84, 0.04),
                    (0.44, 0.12),
                    (-0.04, 0.36),
                    (-0.22, 0.39),
                    (-0.56, 0.25),
                    (-0.88, 0.40),
                    (-0.98, 0.14),
                ],
                depth=0.38,
                bevel=0.11,
                rgb=c1,
                scale_x=sx,
                scale_y=sy,
            )
        )
        # Open collar rim + dark recessed sock liner + angled tongue + laces
        parts.append(_torus(0.20 * sx, 0.06, [-0.56 * sx, 0.34 * sy, 0], c1, [np.pi / 2, 0, 0]))
        parts.append(_cyl(0.15 * sx, 0.08, [-0.56 * sx, 0.34 * sy, 0], c3, sections=20))
        parts.append(_box([0.14, 0.32, 0.24], [-0.14 * sx, 0.33 * sy, 0], c1, [0, 0, 0.52]))
        for lx in (-0.02, 0.12, 0.26):
            parts.append(_box([0.045, 0.036, 0.32], [lx * sx, (0.28 - lx * 0.44) * sy, 0], c3))

    elif category == "drone":
        arm_span = 0.78 + p[0] * 0.16
        prop_r = 0.38 + p[1] * 0.08
        parts.append(_box([0.7, 0.2, 1.02], [0, 0, 0], c1))
        parts.append(_box([0.5, 0.09, 0.78], [0, 0.13, -0.04], c2))
        parts.append(_sph(0.14, [0, -0.16, 0.34], c1))
        for ax, az, rot in (
            (arm_span, arm_span, -np.pi / 4),
            (-arm_span, arm_span, np.pi / 4),
            (arm_span, -arm_span, np.pi / 4),
            (-arm_span, -arm_span, -np.pi / 4),
        ):
            parts.append(_box([arm_span * 1.4, 0.06, 0.09], [ax * 0.5, 0.02, az * 0.5], c2, [0, rot, 0]))
            parts.append(_cyl(0.1, 0.1, [ax, 0.07, az], c3))
            parts.append(_box([prop_r * 2.0, 0.015, 0.06], [ax, 0.14, az], c1, [0, rot, 0]))
            parts.append(_torus(prop_r, 0.02, [ax, 0.1, az], c2, [np.pi / 2, 0, 0]))

    elif category == "ceiling_fan":
        blades = 5 if p[0] >= 0 else 4
        bl = 0.88 + p[1] * 0.2
        parts.append(_cyl(0.11, 0.14, [0, 0.62, 0], c1))
        parts.append(_cyl(0.04, 0.42, [0, 0.38, 0], c1))
        parts.append(_cyl(0.3, 0.22, [0, 0.12, 0], c1, sections=28))
        parts.append(_sph(0.15, [0, -0.02, 0], c3, [1, 0.65, 1]))
        for i in range(blades):
            a = (i * 2.0 * np.pi) / blades
            parts.append(_box([bl, 0.024, 0.22], [np.cos(a) * bl * 0.65, 0.12, np.sin(a) * bl * 0.65], c2, [0.14, -a, 0]))

    elif category == "fridge":
        fw = 1.06 + p[0] * 0.18
        fh = 1.82 + p[1] * 0.2
        fd = 0.84 + p[2] * 0.12
        parts.append(_box([fw, fh, fd], [0, 0, -0.04], c1))
        parts.append(_box([fw * 0.47, fh * 0.58, 0.07], [-fw * 0.25, fh * 0.18, fd * 0.5], c2))
        parts.append(_box([fw * 0.47, fh * 0.58, 0.07], [fw * 0.25, fh * 0.18, fd * 0.5], c2))
        parts.append(_box([fw * 0.96, fh * 0.3, 0.07], [0, -fh * 0.31, fd * 0.5], c1))
        parts.append(_cyl(0.022, fh * 0.36, [-0.07, fh * 0.2, fd * 0.58], c2))
        parts.append(_cyl(0.022, fh * 0.36, [0.07, fh * 0.2, fd * 0.58], c2))
        parts.append(_cyl(0.022, fw * 0.6, [0, -fh * 0.21, fd * 0.58], c2, [0, 0, np.pi / 2]))
        parts.append(_box([0.2, 0.3, 0.04], [-fw * 0.27, fh * 0.2, fd * 0.55], c3))

    elif category == "washing_machine":
        w = 1.12 + p[0] * 0.15
        h = 1.42 + p[1] * 0.14
        d = 0.92 + p[2] * 0.12
        dr = 0.38 + p[3] * 0.06
        parts.append(_box([w, h, d], [0, 0, 0], c1))
        parts.append(_box([w * 0.96, h * 0.16, 0.04], [0, h * 0.4, d * 0.51], c1))
        parts.append(_cyl(0.06, 0.06, [0.05, h * 0.4, d * 0.54], c2, [np.pi / 2, 0, 0]))
        parts.append(_box([0.24, 0.09, 0.05], [w * 0.3, h * 0.4, d * 0.54], c3))
        parts.append(_cyl(dr, 0.09, [0, -0.06, d * 0.51], c2, [np.pi / 2, 0, 0], sections=28))
        parts.append(_cyl(dr * 0.74, 0.11, [0, -0.06, d * 0.52], c3, [np.pi / 2, 0, 0], sections=28))

    elif category == "laptop":
        lw = 1.5 + p[0] * 0.24
        ld = 1.0 + p[1] * 0.14
        tilt = 0.24 + p[2] * 0.14
        parts.append(_box([lw, 0.05, ld], [0, -0.32, 0.15], c1))
        parts.append(_box([lw * 0.86, 0.02, ld * 0.5], [0, -0.29, 0.05], c2))
        parts.append(_box([lw * 0.28, 0.02, ld * 0.25], [0, -0.29, 0.48], c2))
        parts.append(_box([lw, ld * 0.94, 0.04], [0, 0.14, -0.46], c1, [-tilt, 0, 0]))
        parts.append(_box([lw * 0.92, ld * 0.84, 0.02], [0, 0.14, -0.43], c3, [-tilt, 0, 0]))

    elif category == "sports_car":
        cl = 1.0 + p[0] * 0.12
        cw = 0.86 + p[1] * 0.1
        parts.append(
            _extrude_beveled_profile(
                [(-1.02, -0.22), (1.04, -0.22), (1.02, -0.02), (0.44, 0.12), (0.04, 0.36), (-0.42, 0.34), (-0.98, 0.12)],
                depth=cw,
                bevel=0.055,
                rgb=c1,
                scale_x=cl,
            )
        )
        parts.append(_box([0.74 * cl, 0.2, cw * 0.78], [-0.14 * cl, 0.2, 0], c2))
        parts.append(_box([0.16, 0.04, cw * 0.96], [-0.92 * cl, 0.24, 0], c2))
        wr = 0.21 + p[2] * 0.03
        for x in (-0.64 * cl, 0.64 * cl):
            for z in (-cw * 0.54, cw * 0.54):
                parts.append(_cyl(wr, 0.14, [x, -0.22, z], c2, [np.pi / 2, 0, 0]))
                parts.append(_cyl(wr * 0.58, 0.16, [x, -0.22, z], c3, [np.pi / 2, 0, 0]))

    elif category == "guitar":
        bw = 0.96 + p[0] * 0.14
        nl = 0.96 + p[1] * 0.14
        parts.append(_cyl(bw * 0.54, 0.18, [0, -0.48, 0], c1, [np.pi / 2, 0, 0], sections=28))
        parts.append(_cyl(bw * 0.4, 0.18, [0, -0.02, 0], c1, [np.pi / 2, 0, 0], sections=28))
        parts.append(_cyl(0.15, 0.21, [0, -0.18, 0], c3, [np.pi / 2, 0, 0]))
        parts.append(_box([0.12, nl, 0.06], [0, 0.36 + nl * 0.36, 0.05], c2))
        parts.append(_box([0.2, 0.28, 0.06], [0, 0.48 + nl * 0.72, 0.04], c3))

    elif category == "headphones":
        hr = 0.52 + p[0] * 0.08
        er = 0.25 + p[1] * 0.05
        parts.append(_cyl(hr, 0.12, [0, 0.22, 0], c1, [np.pi / 2, 0, 0], sections=24))
        # Hollow cutaway top bridge replaced by arched band
        parts.pop()
        for a in np.linspace(-np.pi * 0.48, np.pi * 0.48, 12):
            parts.append(_box([0.18, 0.08, 0.14], [np.sin(a) * hr, 0.1 + np.cos(a) * hr, 0], c1, [0, 0, -a]))
        for s in (-1.0, 1.0):
            parts.append(_cyl(0.025, 0.24, [s * hr, -0.02, 0], c2, [0, 0, s * 0.12]))
            parts.append(_cyl(er, 0.14, [s * hr, -0.26, 0], c1, [0, 0, np.pi / 2], sections=24))
            parts.append(_torus(er * 0.85, 0.065, [s * (hr - 0.07), -0.26, 0], c3, [0, np.pi / 2, 0]))

    elif category == "mug":
        mr = 0.38 + p[0] * 0.07
        mh = 0.88 + p[1] * 0.18
        parts.append(_cyl(mr, mh, [-0.08, 0, 0], c1, sections=28))
        parts.append(_cyl(mr * 0.82, 0.04, [-0.08, mh * 0.49, 0], c2, sections=24))
        parts.append(_torus(mh * 0.28, 0.048, [mr - 0.08, 0.02, 0], c2, [0, 0, -np.pi / 2]))

    else:  # vase
        vr = 0.46 + p[0] * 0.1
        vh = 1.32 + p[1] * 0.22
        nr = 0.2 + p[2] * 0.05
        parts.append(_sph(vr, [0, -vh * 0.14, 0], c1, [1.0, 1.15, 1.0]))
        parts.append(_cyl(nr, vh * 0.45, [0, vh * 0.24, 0], c1, sections=24))
        parts.append(_torus(nr * 1.15, 0.045, [0, vh * 0.46, 0], c2, [np.pi / 2, 0, 0]))
        parts.append(_cyl(vr * 0.72, 0.08, [0, -vh * 0.56, 0], c2, sections=24))
        if p[3] > 0:
            parts.append(_cyl(0.024, 0.55, [0.04, vh * 0.65, 0], c3, [0, 0, -0.12]))

    combined = trimesh.util.concatenate(parts) if len(parts) > 1 else parts[0]

    # Center at origin & uniformly normalize bounding span to 1.92
    bounds = combined.bounds
    center = (bounds[0] + bounds[1]) * 0.5
    extents = bounds[1] - bounds[0]
    max_ext = float(np.max(extents)) if np.max(extents) > 1e-6 else 1.0
    combined.apply_translation(-center)
    combined.apply_scale(1.92 / max_ext)

    # Subdivide smoothly when building high-density 3D dataset archive
    while min_faces > 0 and len(combined.faces) < min_faces:
        face_cols = None
        if getattr(combined.visual, "face_colors", None) is not None:
            face_cols = np.asarray(combined.visual.face_colors, dtype=np.uint8)
        sub_m = combined.subdivide()
        if face_cols is not None and len(sub_m.faces) == len(face_cols) * 4:
            rep_cols = np.repeat(face_cols, 4, axis=0)
            sub_m.visual = trimesh.visual.ColorVisuals(mesh=sub_m, face_colors=rep_cols)
        combined = sub_m

    return combined


def voxelize_mesh_32(mesh: trimesh.Trimesh) -> np.ndarray:
    """
    Sample surface points into a centered (32, 32, 32) float32 occupancy grid in [0, 1],
    closing micro-gaps and filling solid interiors so back/top/bottom volumes are true 3D.
    """
    pts, _ = trimesh.sample.sample_surface(mesh, 16000)
    grid = np.zeros((32, 32, 32), dtype=bool)
    # Mesh sits within [-0.96, +0.96]^3 -> map to [1, 30] cleanly
    coords = np.clip(np.round((pts / 1.04 + 1.0) * 15.5).astype(np.int32), 0, 31)
    grid[coords[:, 0], coords[:, 1], coords[:, 2]] = True
    closed = binary_closing(grid, iterations=1)
    filled = binary_fill_holes(closed)
    return filled.astype(np.float32)
