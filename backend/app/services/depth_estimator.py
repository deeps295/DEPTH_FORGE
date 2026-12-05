"""Monocular depth estimation for DepthForge (Neural MiDaS/Depth-Anything + Geometric Fallback)."""

from __future__ import annotations

import importlib.util
import logging
from pathlib import Path
from typing import Optional, Tuple

import cv2
import numpy as np
from PIL import Image

logger = logging.getLogger(__name__)

_DEPTH_PIPELINE = None
_DEPTH_PIPELINE_CHECKED = False


def neural_depth_available() -> bool:
    """Return True if PyTorch + Transformers depth pipeline packages are present locally."""
    return (
        importlib.util.find_spec("torch") is not None
        and importlib.util.find_spec("transformers") is not None
    )


def _has_cached_depth_weights(model_id: str) -> bool:
    """Quick filesystem check so we never trigger a slow cold torch/transformers import when weights aren't cached."""
    hub_dir = Path.home() / ".cache" / "huggingface" / "hub"
    slug = "models--" + model_id.replace("/", "--")
    return (hub_dir / slug).exists()


def _get_neural_depth_pipeline():
    """Lazily load cached local HuggingFace depth estimation model without hanging if offline."""
    global _DEPTH_PIPELINE, _DEPTH_PIPELINE_CHECKED
    if _DEPTH_PIPELINE_CHECKED:
        return _DEPTH_PIPELINE
    _DEPTH_PIPELINE_CHECKED = True

    model_candidates = (
        "depth-anything/Depth-Anything-V2-Small-hf",
        "LiheYoung/depth-anything-small-hf",
        "Intel/dpt-hybrid-midas",
    )
    cached_candidates = [m for m in model_candidates if _has_cached_depth_weights(m)]
    if not cached_candidates:
        return None

    try:
        import torch
        from transformers import pipeline

        device = 0 if torch.cuda.is_available() else -1
        for model_id in cached_candidates:
            try:
                _DEPTH_PIPELINE = pipeline(
                    task="depth-estimation",
                    model=model_id,
                    device=device,
                    local_files_only=True,
                )
                logger.info("Loaded cached neural depth model: %s", model_id)
                return _DEPTH_PIPELINE
            except Exception:
                continue
    except Exception as exc:
        logger.info("Neural depth pipeline unavailable (%s).", exc)
    return None


def _estimate_neural_depth(rgba: np.ndarray, mask: np.ndarray) -> Optional[Tuple[np.ndarray, str]]:
    pipe = _get_neural_depth_pipeline()
    if pipe is None:
        return None
    try:
        # Composite transparent exterior onto neutral backdrop so thin legs/slats don't get black halos
        rgb = rgba[:, :, :3].astype(np.float32)
        bg = np.full_like(rgb, 218.0)
        m3 = mask[:, :, None].astype(np.float32)
        composited = np.clip(rgb * m3 + bg * (1.0 - m3), 0, 255).astype(np.uint8)
        pil_rgb = Image.fromarray(composited, mode="RGB")
        result = pipe(pil_rgb)
        depth_pil = result["depth"]
        depth = np.array(depth_pil.resize((rgb.shape[1], rgb.shape[0]), Image.Resampling.BILINEAR)).astype(np.float32)
        return depth, "neural_depth_monocular"
    except Exception as exc:
        logger.warning("Neural depth inference failed (%s); falling back to structural depth.", exc)
        return None


def _estimate_geometric_depth(rgb: np.ndarray, mask: np.ndarray) -> Tuple[np.ndarray, str]:
    """
    Estimate smooth, rigid-plane-preserving structural relief without bright/dark wood striping noise.
    """
    h, w = mask.shape
    mask_u8 = mask.astype(np.uint8) * 255
    mask_f = mask.astype(np.float32)

    # 1. Foreground-relative vertical perspective ramp (lower foreground sits closer to camera)
    ys, _ = np.where(mask)
    if ys.size > 0:
        y_min, y_max = float(ys.min()), float(ys.max())
        span_y = max(y_max - y_min, 1.0)
        row_coords = np.linspace(0.0, float(h - 1), h, dtype=np.float32)[:, None]
        vert_persp = np.clip((row_coords - y_min) / span_y, 0.0, 1.0)
        # Mild curved depth bow around mid-lower subject (e.g. chair seat lip juts slightly closer than floor tips)
        seat_curve = np.sin(np.pi * np.clip(vert_persp * 0.92, 0.0, 1.0)) * 0.16
        persp_profile = np.broadcast_to(vert_persp * 0.84 + seat_curve, (h, w)).copy()
    else:
        persp_profile = np.zeros((h, w), dtype=np.float32)

    # 2. Large-radius edge-preserving luminance shading (suppresses wood grain/stripes so flat bars stay flat)
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255.0
    broad_shading = cv2.bilateralFilter(gray, d=15, sigmaColor=0.22, sigmaSpace=26)

    # 3. Micro bevel at silhouette edges only
    dist = cv2.distanceTransform(mask_u8, cv2.DIST_L2, 5).astype(np.float32)
    tight_bevel = np.clip(dist / 4.0, 0.0, 1.0)
    edge_factor = 0.90 + 0.10 * tight_bevel

    raw_depth = (0.76 * persp_profile + 0.24 * broad_shading) * edge_factor
    # Strong mask-normalized spatial smoothing inside object keeps planar bars rigid and unwrinkled
    num = cv2.GaussianBlur(raw_depth * mask_f, (13, 13), 0)
    den = np.maximum(cv2.GaussianBlur(mask_f, (13, 13), 0), 1e-5)
    raw_depth = (num / den) * mask_f
    return raw_depth, "structural_planar_relief"


def estimate_depth(
    rgba: np.ndarray,
    mask: np.ndarray,
    output_dir: Path,
    prefer_neural: bool = True,
) -> Tuple[np.ndarray, str, Path]:
    """
    Compute normalized [0, 1] foreground depth map and save a visual depth_map.png preview.
    """
    rgb = rgba[:, :, :3]
    depth_result = _estimate_neural_depth(rgba, mask) if prefer_neural else None
    if depth_result is None:
        depth, method = _estimate_geometric_depth(rgb, mask)
    else:
        depth, method = depth_result

    # Mask & normalize inside foreground without bleeding background zeros into borders
    fg_vals = depth[mask]
    if fg_vals.size > 0:
        d_min = float(np.percentile(fg_vals, 2))
        d_max = float(np.percentile(fg_vals, 98))
        span = max(d_max - d_min, 1e-5)
        norm = np.clip((depth - d_min) / span, 0.0, 1.0)
        norm = np.where(mask, 0.16 + 0.84 * norm, 0.0).astype(np.float32)
    else:
        norm = np.zeros_like(depth, dtype=np.float32)

    mask_f = mask.astype(np.float32)
    norm_num = cv2.GaussianBlur(norm * mask_f, (5, 5), 0)
    norm_den = np.maximum(cv2.GaussianBlur(mask_f, (5, 5), 0), 1e-5)
    norm = (norm_num / norm_den) * mask_f

    # Save visual depth preview (Ink Navy background + Coral/Pearl intensity ramp)
    depth_u8 = np.clip(norm * 255.0, 0, 255).astype(np.uint8)
    preview_rgb = np.zeros((norm.shape[0], norm.shape[1], 3), dtype=np.uint8)
    preview_rgb[:, :] = np.array([15, 23, 42], dtype=np.uint8)  # Ink Navy #0F172A
    fg = mask
    if np.any(fg):
        t = norm[fg]
        # Smooth ramp from Ink Navy -> Slate -> Electric Coral -> Pearl White
        r = np.clip(15 + 240 * (t ** 0.75), 0, 255).astype(np.uint8)
        g = np.clip(23 + 120 * (t ** 1.1) + 100 * (t ** 2.4), 0, 255).astype(np.uint8)
        b = np.clip(42 + 110 * (t ** 1.2) + 95 * (t ** 2.2), 0, 255).astype(np.uint8)
        preview_rgb[fg, 0] = r
        preview_rgb[fg, 1] = g
        preview_rgb[fg, 2] = b

    depth_path = output_dir / "depth_map.png"
    Image.fromarray(preview_rgb, mode="RGB").save(depth_path, format="PNG")
    return norm, method, depth_path
