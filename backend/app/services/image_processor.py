"""Image preprocessing and foreground segmentation for DepthForge."""

from __future__ import annotations

import io
import logging
from pathlib import Path
from typing import Tuple

import cv2
import numpy as np
from PIL import Image, ImageOps

logger = logging.getLogger(__name__)


def _has_meaningful_alpha(rgba: np.ndarray) -> bool:
    """Return True if the image already carries a non-trivial alpha mask."""
    alpha = rgba[:, :, 3]
    transparent_ratio = float(np.mean(alpha < 245))
    opaque_ratio = float(np.mean(alpha > 20))
    return 0.03 < transparent_ratio < 0.97 and opaque_ratio > 0.03


_REMBG_SESSION = None
_REMBG_METHOD_NAME = "rembg_u2net"


def _suppress_enclosed_bg_bleed(rgba: np.ndarray) -> np.ndarray:
    """Clear uncertain semi-transparent pockets (e.g. between chair slats) matching outer background colors."""
    alpha = rgba[:, :, 3]
    bg_mask = alpha < 24
    uncertain = (alpha >= 24) & (alpha < 220)
    if np.sum(bg_mask) < 64 or not np.any(uncertain):
        return rgba

    rgb = rgba[:, :, :3]
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    bg_samples = lab[bg_mask]
    if len(bg_samples) > 1500:
        bg_samples = bg_samples[:: max(1, len(bg_samples) // 1500)]

    try:
        k = min(3, len(bg_samples))
        criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 12, 1.0)
        _, _, centers = cv2.kmeans(bg_samples.astype(np.float32), k, None, criteria, 2, cv2.KMEANS_PP_CENTERS)
        min_dist = np.min(
            np.stack([np.linalg.norm(lab - center, axis=2) for center in centers], axis=0),
            axis=0,
        )
        clear_pockets = uncertain & (min_dist < 18.0)
        if np.any(clear_pockets):
            out = rgba.copy()
            out[:, :, 3] = np.where(clear_pockets, 0, alpha)
            return out
    except Exception:
        pass
    return rgba


def _drop_tiny_islands(binary_mask: np.ndarray, min_rel_area: float = 0.008) -> np.ndarray:
    """Remove isolated speckle noise without filling interior cutout holes (e.g. between chair legs)."""
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats((binary_mask > 0).astype(np.uint8), connectivity=8)
    if num_labels <= 1:
        return binary_mask
    areas = stats[1:, cv2.CC_STAT_AREA]
    max_area = int(areas.max()) if len(areas) > 0 else 0
    threshold_area = max(16, int(max_area * min_rel_area))
    cleaned = np.zeros_like(binary_mask, dtype=np.uint8)
    for label_idx in range(1, num_labels):
        if int(stats[label_idx, cv2.CC_STAT_AREA]) >= threshold_area:
            cleaned[labels == label_idx] = 255
    return cleaned if np.any(cleaned) else binary_mask


def _segment_with_rembg(pil_img: Image.Image) -> Tuple[np.ndarray, str] | None:
    """Attempt neural background removal via rembg (prefers cached IS-Net for crisp furniture/cutouts)."""
    global _REMBG_SESSION, _REMBG_METHOD_NAME
    try:
        from rembg import new_session, remove  # type: ignore

        if _REMBG_SESSION is None:
            rembg_dir = Path.home() / ".rembg" / "models"
            if (rembg_dir / "isnet-general-use" / "isnet-general-use.onnx").exists():
                _REMBG_SESSION = new_session("isnet-general-use")
                _REMBG_METHOD_NAME = "rembg_isnet"
            else:
                _REMBG_SESSION = new_session("u2net")
                _REMBG_METHOD_NAME = "rembg_u2net"

        src_rgb = np.array(pil_img.convert("RGB"))
        buf = io.BytesIO()
        pil_img.convert("RGB").save(buf, format="PNG")
        out_bytes = remove(buf.getvalue(), session=_REMBG_SESSION)
        out_img = Image.open(io.BytesIO(out_bytes)).convert("RGBA")
        rgba_raw = np.array(out_img)
        if rgba_raw.shape[:2] == src_rgb.shape[:2]:
            rgba_raw[:, :, :3] = src_rgb
        rgba = _suppress_enclosed_bg_bleed(rgba_raw)
        fg_binary = (rgba[:, :, 3] > 96).astype(np.uint8) * 255
        if np.mean(fg_binary > 0) > 0.02:
            fg_clean = _drop_tiny_islands(fg_binary, min_rel_area=0.01)
            alpha_refined = np.where(fg_clean > 0, rgba[:, :, 3], 0).astype(np.uint8)
            rgba[:, :, 3] = alpha_refined
            return rgba, _REMBG_METHOD_NAME
    except Exception as exc:  # pragma: no cover - optional runtime dependency
        logger.info("rembg unavailable or offline (%s); using OpenCV segmentation fallback.", exc)
    return None


def _segment_with_opencv(rgb: np.ndarray) -> Tuple[np.ndarray, str]:
    """Segment foreground object using border-color distance, saliency, and GrabCut refinement."""
    h, w = rgb.shape[:2]
    border_width = max(4, min(h, w) // 22)

    # Sample border pixels to estimate background color distribution
    top = rgb[:border_width, :, :].reshape(-1, 3)
    bottom = rgb[h - border_width :, :, :].reshape(-1, 3)
    left = rgb[:, :border_width, :].reshape(-1, 3)
    right = rgb[:, w - border_width :, :].reshape(-1, 3)
    border_pixels = np.concatenate([top, bottom, left, right], axis=0).astype(np.float32)
    bg_median = np.median(border_pixels, axis=0)

    lab_img = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    bg_lab = cv2.cvtColor(np.uint8([[bg_median]]), cv2.COLOR_RGB2LAB).astype(np.float32)[0, 0]
    color_dist = np.linalg.norm(lab_img - bg_lab, axis=2)

    # Adaptive threshold based on border variance
    border_lab = cv2.cvtColor(border_pixels.reshape(1, -1, 3).astype(np.uint8), cv2.COLOR_RGB2LAB).astype(np.float32)[0]
    border_spread = float(np.percentile(np.linalg.norm(border_lab - bg_lab, axis=1), 88))
    chroma_dist = np.linalg.norm(lab_img[:, :, 1:] - bg_lab[1:], axis=2)
    l_diff = bg_lab[0] - lab_img[:, :, 0]
    soft_shadow = (chroma_dist < 6.0) & (l_diff > 0.0) & (l_diff < 34.0) & (color_dist < 34.0)
    thresh = max(14.0, border_spread * 1.35)

    gc_mask = np.full((h, w), cv2.GC_PR_BGD, dtype=np.uint8)
    gc_mask[color_dist > thresh] = cv2.GC_PR_FGD
    gc_mask[color_dist > thresh * 1.85] = cv2.GC_FGD
    gc_mask[soft_shadow] = cv2.GC_PR_BGD

    # Keep outer corners & extreme margins strongly biased toward background
    pad = max(2, min(h, w) // 48)
    gc_mask[:pad, :] = cv2.GC_BGD
    gc_mask[-pad:, :] = cv2.GC_BGD
    gc_mask[:, :pad] = cv2.GC_BGD
    gc_mask[:, -pad:] = cv2.GC_BGD

    bgd_model = np.zeros((1, 65), np.float64)
    fgd_model = np.zeros((1, 65), np.float64)

    try:
        cv2.grabCut(rgb, gc_mask, None, bgd_model, fgd_model, 4, cv2.GC_INIT_WITH_MASK)
        fg_binary = np.where((gc_mask == cv2.GC_FGD) | (gc_mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    except Exception:
        fg_binary = (color_dist > thresh).astype(np.uint8) * 255

    fg_ratio = float(np.mean(fg_binary > 127))
    if fg_ratio < 0.04 or fg_ratio > 0.96:
        # Second pass: centered bounding-rect GrabCut (avoids hard-coded oval cutouts)
        try:
            rect_mask = np.zeros((h, w), dtype=np.uint8)
            rect = (max(2, int(w * 0.08)), max(2, int(h * 0.06)), max(8, int(w * 0.84)), max(8, int(h * 0.88)))
            bgd2 = np.zeros((1, 65), np.float64)
            fgd2 = np.zeros((1, 65), np.float64)
            cv2.grabCut(rgb, rect_mask, rect, bgd2, fgd2, 4, cv2.GC_INIT_WITH_RECT)
            fg_rect = np.where((rect_mask == cv2.GC_FGD) | (rect_mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
            rect_ratio = float(np.mean(fg_rect > 127))
            if 0.04 <= rect_ratio <= 0.94:
                fg_binary = fg_rect
                method = "opencv_grabcut_rect"
            else:
                raise ValueError("Rect GrabCut covered too little/much area")
        except Exception:
            # Saliency contrast threshold fallback (preserves real object edges rather than ovals)
            saliency_u8 = cv2.normalize(color_dist, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8)
            _, fg_binary = cv2.threshold(saliency_u8, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
            method = "opencv_saliency_otsu"
    else:
        method = "opencv_grabcut"

    # Light open removes specks while preserving open interior holes (chair legs, handles)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    fg_binary = cv2.morphologyEx(fg_binary, cv2.MORPH_OPEN, kernel, iterations=1)
    fg_binary = _drop_tiny_islands(fg_binary, min_rel_area=0.01)

    alpha = cv2.GaussianBlur(fg_binary, (3, 3), 0)
    rgba = np.dstack([rgb, alpha])
    return rgba, method


def analyze_image_appearance(rgba: np.ndarray, mask: np.ndarray) -> dict:
    """
    Stage A: Analyze foreground dominant/secondary colors, coverage distribution,
    surface texture detail, and estimated PBR material finish without altering original colors.
    """
    fg_pixels = rgba[:, :, :3][mask]
    if len(fg_pixels) < 16:
        fg_pixels = rgba[:, :, :3].reshape(-1, 3)

    if len(fg_pixels) > 4000:
        step = max(1, len(fg_pixels) // 4000)
        fg_sample = fg_pixels[::step]
    else:
        fg_sample = fg_pixels

    samples = fg_sample.astype(np.float32)
    k = min(5, len(samples))
    color_distribution = []
    if k > 0:
        criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 16, 1.0)
        try:
            _, labels, centers = cv2.kmeans(samples, k, None, criteria, 3, cv2.KMEANS_PP_CENTERS)
            counts = np.bincount(labels.flatten(), minlength=k)
            total = max(int(counts.sum()), 1)
            order = np.argsort(-counts)
            seen = set()
            for rank, idx in enumerate(order):
                r, g, b = [int(np.clip(round(v), 0, 255)) for v in centers[idx]]
                hex_code = f"#{r:02X}{g:02X}{b:02X}"
                if hex_code not in seen:
                    seen.add(hex_code)
                    color_distribution.append(
                        {
                            "hex": hex_code,
                            "ratio": round(float(counts[idx]) / total, 4),
                            "role": "dominant" if rank < 2 else "secondary",
                        }
                    )
        except Exception:
            med = np.median(samples, axis=0)
            r, g, b = [int(np.clip(round(v), 0, 255)) for v in med]
            color_distribution.append({"hex": f"#{r:02X}{g:02X}{b:02X}", "ratio": 1.0, "role": "dominant"})

    # Texture detail & specular cues inside foreground
    rgb = rgba[:, :, :3]
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255.0
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV).astype(np.float32) / 255.0
    lap = cv2.Laplacian(gray, cv2.CV_32F)
    fg_lap = lap[mask] if np.any(mask) else lap.reshape(-1)
    texture_detail = float(np.clip(np.std(fg_lap) * 6.5, 0.0, 1.0))

    fg_sat = float(np.mean(hsv[:, :, 1][mask])) if np.any(mask) else float(np.mean(hsv[:, :, 1]))
    fg_val = hsv[:, :, 2][mask] if np.any(mask) else hsv[:, :, 2].reshape(-1)
    highlight_ratio = float(np.mean(fg_val > 0.85))
    val_contrast = float(np.std(fg_val))

    # Stage E: Reasonable material finish estimation from visible image cues
    if fg_sat < 0.22 and highlight_ratio > 0.14 and val_contrast > 0.16:
        finish = "metallic_specular"
        roughness = 0.26
        metalness = 0.78
    elif texture_detail > 0.36:
        finish = "matte_textured"
        roughness = 0.78
        metalness = 0.04
    elif highlight_ratio > 0.08:
        finish = "satin_plastic"
        roughness = 0.42
        metalness = 0.12
    else:
        finish = "neutral_standard"
        roughness = 0.58
        metalness = 0.08

    return {
        "dominant_colors": [c["hex"] for c in color_distribution],
        "color_distribution": color_distribution,
        "material_estimate": {
            "finish": finish,
            "roughness": roughness,
            "metalness": metalness,
            "texture_detail_score": round(texture_detail, 3),
        },
    }


def build_uv_texture_atlas(rgba: np.ndarray, mask: np.ndarray, output_dir: Path) -> tuple[Image.Image, Path]:
    """
    Create a 1024x512 RGB UV texture atlas:
    - Left 512x512 (u in [0, 0.5]): Exact preserved original foreground with edge-dilated margin (prevents dark halos).
    - Right 512x512 (u in [0.5, 1.0]): Horizontally mirrored & softly shaded rear color inference.
    """
    rgb = rgba[:, :, :3].copy()
    alpha_ch = rgba[:, :, 3]
    # Sample strictly from solid core foreground pixels (>2px inside, high alpha) so border antialiasing
    # or background bleed never propagates black/white rings onto 3D side walls
    if np.any(mask) and np.any(~mask):
        from scipy.ndimage import distance_transform_edt

        eroded_fg = cv2.erode(mask.astype(np.uint8), np.ones((5, 5), np.uint8), iterations=1) > 0
        core_fg = eroded_fg & (alpha_ch >= 210)
        if np.sum(core_fg) < 0.25 * np.sum(mask):
            core_fg = cv2.erode(mask.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=1) > 0
        src_mask = core_fg if np.sum(core_fg) >= 16 else mask
        _, indices = distance_transform_edt(~src_mask, return_indices=True)
        front_rgb = rgb[indices[0], indices[1]]
    else:
        front_rgb = rgb

    # Rear half: horizontally mirrored + subtle ambient darkening (preserves color regions without inventing patterns)
    rear_rgb = np.fliplr(front_rgb).astype(np.float32) * 0.88
    rear_rgb = cv2.GaussianBlur(rear_rgb, (5, 5), 0)
    rear_rgb = np.clip(rear_rgb, 0, 255).astype(np.uint8)

    atlas = np.hstack([front_rgb, rear_rgb])
    atlas_pil = Image.fromarray(atlas, mode="RGB")
    atlas_path = output_dir / "texture_atlas.png"
    atlas_pil.save(atlas_path, format="PNG")
    return atlas_pil, atlas_path


MIN_IMAGE_DIM = 32
MAX_IMAGE_DIM = 8192


def preprocess_image(
    image_bytes: bytes,
    output_dir: Path,
    target_size: int = 512,
    remove_bg: bool = True,
    crop_box: tuple[float, float, float, float] | None = None,
) -> dict:
    """
    Validate dimensions, orient, optionally crop, segment, and normalize an uploaded image onto a square canvas.
    Preserves the untouched original image without overwriting or resizing it before saving original.png.
    """
    output_dir.mkdir(parents=True, exist_ok=True)
    pil_raw = Image.open(io.BytesIO(image_bytes))
    pil_raw.load()
    orig_w, orig_h = pil_raw.size

    if orig_w < MIN_IMAGE_DIM or orig_h < MIN_IMAGE_DIM:
        raise ValueError(
            f"Image dimensions ({orig_w}×{orig_h}) are too small. Minimum size is {MIN_IMAGE_DIM}×{MIN_IMAGE_DIM}px."
        )
    if orig_w > MAX_IMAGE_DIM or orig_h > MAX_IMAGE_DIM:
        raise ValueError(
            f"Image dimensions ({orig_w}×{orig_h}) exceed maximum supported {MAX_IMAGE_DIM}×{MAX_IMAGE_DIM}px."
        )

    # Preserve untouched original image (never overwrite with resized/cropped version)
    original_path = output_dir / "original.png"
    if not original_path.exists():
        pil_raw.convert("RGBA").save(original_path, format="PNG")

    pil_oriented = ImageOps.exif_transpose(pil_raw).convert("RGBA")

    # Constrain working copy for predictable segmentation runtime while leaving original.png untouched
    max_work_dim = 1024
    working_img = pil_oriented
    if max(working_img.size) > max_work_dim:
        working_img = working_img.copy()
        working_img.thumbnail((max_work_dim, max_work_dim), Image.Resampling.LANCZOS)

    if crop_box is not None:
        cx, cy, cw_norm, ch_norm = crop_box
        w_raw, h_raw = working_img.size
        left = max(0, min(w_raw - 2, int(round(cx * w_raw))))
        top = max(0, min(h_raw - 2, int(round(cy * h_raw))))
        right = max(left + 2, min(w_raw, int(round((cx + cw_norm) * w_raw))))
        bottom = max(top + 2, min(h_raw, int(round((cy + ch_norm) * h_raw))))
        working_img = working_img.crop((left, top, right, bottom))

    rgba = np.array(working_img)
    if _has_meaningful_alpha(rgba):
        seg_method = "alpha_channel"
    elif not remove_bg:
        rgba[:, :, 3] = 255
        seg_method = "full_frame"
    else:
        rembg_res = _segment_with_rembg(working_img)
        if rembg_res is not None:
            rgba, seg_method = rembg_res
        else:
            rgba, seg_method = _segment_with_opencv(rgba[:, :, :3])

    alpha = rgba[:, :, 3]
    ys, xs = np.where(alpha > 96)
    if len(xs) == 0 or len(ys) == 0:
        ys, xs = np.where(alpha > 24)
    if len(xs) > 0 and len(ys) > 0:
        x_min, x_max = int(xs.min()), int(xs.max())
        y_min, y_max = int(ys.min()), int(ys.max())
        cropped = rgba[y_min : y_max + 1, x_min : x_max + 1]
    else:
        cropped = rgba

    ch, cw = cropped.shape[:2]
    longest = max(ch, cw, 1)
    inner_target = int(target_size * 0.82)
    scale = inner_target / float(longest)
    new_w = max(1, int(round(cw * scale)))
    new_h = max(1, int(round(ch * scale)))

    # Resize RGB and Alpha separately and paste directly without blending against black (0,0,0) canvas
    resized_rgb = Image.fromarray(cropped[:, :, :3], mode="RGB").resize((new_w, new_h), Image.Resampling.BILINEAR)
    resized_alpha = Image.fromarray(cropped[:, :, 3], mode="L").resize((new_w, new_h), Image.Resampling.BILINEAR)
    resized = resized_rgb.convert("RGBA")
    resized.putalpha(resized_alpha)

    canvas = Image.new("RGBA", (target_size, target_size), (0, 0, 0, 0))
    offset_x = (target_size - new_w) // 2
    offset_y = (target_size - new_h) // 2
    canvas.paste(resized, (offset_x, offset_y))

    preprocessed_path = output_dir / "preprocessed.png"
    canvas.save(preprocessed_path, format="PNG")

    canvas_np = np.array(canvas)
    mask_np = (canvas_np[:, :, 3] > 96).astype(np.uint8) * 255
    if not np.any(mask_np):
        mask_np = (canvas_np[:, :, 3] > 24).astype(np.uint8) * 255
    mask_path = output_dir / "mask.png"
    Image.fromarray(mask_np, mode="L").save(mask_path, format="PNG")

    fg_ratio = float(np.mean(mask_np > 0))
    appearance = analyze_image_appearance(canvas_np, mask_np > 0)
    atlas_pil, atlas_path = build_uv_texture_atlas(canvas_np, mask_np > 0, output_dir)
    return {
        "segmentation_method": seg_method,
        "original_path": original_path,
        "preprocessed_path": preprocessed_path,
        "mask_path": mask_path,
        "atlas_path": atlas_path,
        "atlas_pil": atlas_pil,
        "rgba": canvas_np,
        "mask": mask_np > 0,
        "original_width": orig_w,
        "original_height": orig_h,
        "width": target_size,
        "height": target_size,
        "foreground_ratio": round(fg_ratio, 4),
        "dominant_colors": appearance["dominant_colors"],
        "color_distribution": appearance["color_distribution"],
        "material_estimate": appearance["material_estimate"],
    }
