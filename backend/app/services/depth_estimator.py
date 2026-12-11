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
_ONNX_DEPTH_SESSION = None
_ONNX_DEPTH_CHECKED = False
_ONNX_DEPTH_PATH = Path.home() / ".depthforge" / "models" / "depth_anything_v2_vits.onnx"


def neural_depth_available() -> bool:
    """Return True if fast ONNX Depth-Anything-V2 or PyTorch Transformers depth pipeline is available."""
    if _ONNX_DEPTH_PATH.exists() and importlib.util.find_spec("onnxruntime") is not None:
        return True
    return (
        importlib.util.find_spec("torch") is not None
        and importlib.util.find_spec("transformers") is not None
    )


def _get_onnx_depth_session():
    """Lazily load cached local Depth-Anything-V2-ViT-Small ONNX session (fast CPU inference)."""
    global _ONNX_DEPTH_SESSION, _ONNX_DEPTH_CHECKED
    if _ONNX_DEPTH_CHECKED:
        return _ONNX_DEPTH_SESSION
    _ONNX_DEPTH_CHECKED = True

    if not _ONNX_DEPTH_PATH.exists():
        return None
    try:
        import onnxruntime as ort  # type: ignore

        _ONNX_DEPTH_SESSION = ort.InferenceSession(
            str(_ONNX_DEPTH_PATH),
            providers=["CPUExecutionProvider"],
        )
        logger.info("Loaded Depth-Anything-V2-ViT-Small ONNX model: %s", _ONNX_DEPTH_PATH)
        return _ONNX_DEPTH_SESSION
    except Exception as exc:
        logger.info("ONNX depth session unavailable (%s).", exc)
    return None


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
    # Composite transparent exterior onto neutral backdrop so thin legs/slats don't get black halos
    rgb = rgba[:, :, :3].astype(np.float32)
    h, w = rgb.shape[:2]
    bg = np.array([218.0, 222.0, 228.0], dtype=np.float32)
    m3 = mask[:, :, None].astype(np.float32)
    composited = np.clip(rgb * m3 + bg * (1.0 - m3), 0, 255).astype(np.uint8)

    onnx_sess = _get_onnx_depth_session()
    if onnx_sess is not None:
        try:
            resized = cv2.resize(composited, (518, 518), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255.0
            mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
            std = np.array([0.229, 0.224, 0.225], dtype=np.float32)
            norm_img = (resized - mean) / std
            inp = np.transpose(norm_img, (2, 0, 1))[None, :, :, :].astype(np.float32)
            input_name = onnx_sess.get_inputs()[0].name
            raw_out = onnx_sess.run(None, {input_name: inp})[0]
            depth_map = np.squeeze(raw_out).astype(np.float32)
            depth = cv2.resize(depth_map, (w, h), interpolation=cv2.INTER_LINEAR).astype(np.float32)
            return depth, "neural_depth_anything_v2_onnx"
        except Exception as exc:
            logger.warning("ONNX neural depth inference failed (%s); checking fallback.", exc)

    pipe = _get_neural_depth_pipeline()
    if pipe is None:
        return None
    try:
        pil_rgb = Image.fromarray(composited, mode="RGB")
        result = pipe(pil_rgb)
        depth_pil = result["depth"]
        depth = np.array(depth_pil.resize((w, h), Image.Resampling.BILINEAR)).astype(np.float32)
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

    # Erode slightly to ignore boundary/gap bleed before normalizing foreground depth
    mask_u8 = mask.astype(np.uint8)
    interior = cv2.erode(mask_u8, np.ones((3, 3), np.uint8), iterations=1) > 0
    sample_mask = interior if np.sum(interior) >= 0.25 * np.sum(mask) else mask

    fg_vals = depth[sample_mask]
    if fg_vals.size > 0:
        d_min = float(np.percentile(fg_vals, 3))
        d_max = float(np.percentile(fg_vals, 97))
        span = max(d_max - d_min, 1e-5)
        norm = np.clip((depth - d_min) / span, 0.0, 1.0)
        norm = np.where(sample_mask, 0.18 + 0.82 * norm, 0.0).astype(np.float32)
    else:
        norm = np.zeros_like(depth, dtype=np.float32)

    # Propagate clean interior depth smoothly across rims and strip small gap ripples across slats/surfaces
    sample_f = sample_mask.astype(np.float32)
    mask_f = mask.astype(np.float32)
    prop_num = cv2.GaussianBlur(norm * sample_f, (15, 15), 0)
    prop_den = np.maximum(cv2.GaussianBlur(sample_f, (15, 15), 0), 1e-5)
    norm_clean = (prop_num / prop_den) * mask_f

    smooth_num = cv2.GaussianBlur(norm_clean * mask_f, (21, 21), 0)
    smooth_den = np.maximum(cv2.GaussianBlur(mask_f, (21, 21), 0), 1e-5)
    norm = (smooth_num / smooth_den) * mask_f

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
