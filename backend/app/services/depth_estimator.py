"""Monocular depth estimation for DepthForge (Neural MiDaS/Depth-Anything + Geometric Fallback)."""

from __future__ import annotations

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
    """Return True if PyTorch + Transformers depth pipeline is ready in local environment."""
    try:
        import torch  # noqa: F401
        import transformers  # noqa: F401

        return True
    except Exception:
        return False


def _get_neural_depth_pipeline():
    """Lazily load cached local HuggingFace depth estimation model without hanging if offline."""
    global _DEPTH_PIPELINE, _DEPTH_PIPELINE_CHECKED
    if _DEPTH_PIPELINE_CHECKED:
        return _DEPTH_PIPELINE
    _DEPTH_PIPELINE_CHECKED = True

    try:
        import torch
        from transformers import pipeline

        device = 0 if torch.cuda.is_available() else -1
        for model_id in ("LiheYoung/depth-anything-small-hf", "Intel/dpt-hybrid-midas"):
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


def _estimate_neural_depth(rgb: np.ndarray) -> Optional[Tuple[np.ndarray, str]]:
    pipe = _get_neural_depth_pipeline()
    if pipe is None:
        return None
    try:
        pil_rgb = Image.fromarray(rgb, mode="RGB")
        result = pipe(pil_rgb)
        depth_pil = result["depth"]
        depth = np.array(depth_pil.resize((rgb.shape[1], rgb.shape[0]), Image.Resampling.BILINEAR)).astype(np.float32)
        return depth, "neural_depth_monocular"
    except Exception as exc:
        logger.warning("Neural depth inference failed (%s); falling back to geometric shading.", exc)
        return None


def _estimate_geometric_depth(rgb: np.ndarray, mask: np.ndarray) -> Tuple[np.ndarray, str]:
    """
    Estimate smooth object depth using distance-transform volumetric inflation,
    photometric luminance shading, and bilateral edge-preserving smoothing.
    """
    h, w = mask.shape
    mask_u8 = mask.astype(np.uint8) * 255

    # 1. Silhouette distance transform -> natural rounded object thickness
    dist = cv2.distanceTransform(mask_u8, cv2.DIST_L2, 5).astype(np.float32)
    max_dist = float(dist.max()) if dist.max() > 0 else 1.0
    norm_dist = np.clip(dist / max_dist, 0.0, 1.0)
    # Spherical/ellipsoidal profile near edges, smooth plateau inward
    volume_profile = np.sqrt(np.clip(1.0 - (1.0 - norm_dist) ** 2, 0.0, 1.0))

    # 2. Photometric luminance & local relief cues
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255.0
    smooth_gray = cv2.bilateralFilter(gray, d=9, sigmaColor=0.12, sigmaSpace=12)
    detail = gray - cv2.GaussianBlur(gray, (15, 15), 0)

    # 3. Combine volumetric profile + subtle shading relief
    raw_depth = 0.72 * volume_profile + 0.22 * smooth_gray + 0.06 * np.clip(detail + 0.5, 0.0, 1.0)
    raw_depth = cv2.GaussianBlur(raw_depth.astype(np.float32), (7, 7), 0)
    raw_depth = raw_depth * mask.astype(np.float32)
    return raw_depth, "geometric_photometric_relief"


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
    depth_result = _estimate_neural_depth(rgb) if prefer_neural else None
    if depth_result is None:
        depth, method = _estimate_geometric_depth(rgb, mask)
    else:
        depth, method = depth_result

    # Mask & normalize inside foreground
    fg_vals = depth[mask]
    if fg_vals.size > 0:
        d_min = float(np.percentile(fg_vals, 2))
        d_max = float(np.percentile(fg_vals, 98))
        span = max(d_max - d_min, 1e-5)
        norm = np.clip((depth - d_min) / span, 0.0, 1.0)
        # Keep slight baseline thickness across interior so silhouette edges aren't razor-zero
        norm = np.where(mask, 0.12 + 0.88 * norm, 0.0).astype(np.float32)
    else:
        norm = np.zeros_like(depth, dtype=np.float32)

    # Smooth edges within mask
    norm = cv2.GaussianBlur(norm, (5, 5), 0) * mask.astype(np.float32)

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
