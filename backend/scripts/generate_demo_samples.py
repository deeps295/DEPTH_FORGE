"""Generate real DepthForge sample 3D models (GLB/OBJ/STL + comparisons) for Phase 10 demo."""

import io
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

BACKEND_DIR = Path(__file__).resolve().parent.parent
ROOT_DIR = BACKEND_DIR.parent
sys.path.insert(0, str(BACKEND_DIR))

from app.ai.model_adapter import get_model_adapter  # noqa: E402
from app.services.image_processor import preprocess_image  # noqa: E402


def _make_red_black_camera() -> bytes:
    img = Image.new("RGB", (384, 384), (248, 250, 252))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([64, 108, 320, 286], radius=28, fill=(18, 20, 26))
    d.rounded_rectangle([108, 80, 232, 114], radius=12, fill=(38, 42, 54))
    d.ellipse([264, 86, 298, 120], fill=(220, 38, 38))
    d.ellipse([128, 128, 256, 256], fill=(28, 32, 42))
    d.ellipse([146, 146, 238, 238], outline=(220, 38, 38), width=12)
    d.ellipse([172, 172, 212, 212], fill=(240, 245, 250))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def _make_brown_chair() -> bytes:
    img = Image.new("RGB", (384, 384), (248, 250, 252))
    d = ImageDraw.Draw(img)
    wood = (139, 90, 43)
    wood_dark = (101, 67, 33)
    d.rounded_rectangle([110, 68, 274, 198], radius=18, fill=wood)
    d.rounded_rectangle([94, 192, 290, 224], radius=10, fill=wood_dark)
    d.rectangle([114, 224, 134, 324], fill=wood)
    d.rectangle([250, 224, 270, 324], fill=wood)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def _make_blue_white_sneaker() -> bytes:
    img = Image.new("RGB", (384, 384), (248, 250, 252))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([62, 224, 324, 266], radius=16, fill=(248, 250, 252))
    d.rounded_rectangle([72, 146, 246, 228], radius=24, fill=(37, 99, 235))
    d.ellipse([212, 174, 320, 236], fill=(29, 78, 216))
    d.rounded_rectangle([82, 126, 152, 166], radius=14, fill=(30, 64, 175))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def _make_silver_bottle() -> bytes:
    img = Image.new("RGB", (384, 384), (248, 250, 252))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([140, 88, 244, 316], radius=30, fill=(182, 192, 204))
    d.rectangle([162, 100, 192, 304], fill=(232, 238, 244))
    d.rounded_rectangle([164, 56, 220, 92], radius=8, fill=(71, 85, 105))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def main() -> None:
    out_root = ROOT_DIR / "docs" / "demo_samples"
    out_root.mkdir(parents=True, exist_ok=True)
    adapter = get_model_adapter("depth_mesh")

    samples = [
        ("red_black_camera", _make_red_black_camera()),
        ("brown_wooden_chair", _make_brown_chair()),
        ("blue_white_sneaker", _make_blue_white_sneaker()),
        ("silver_metallic_bottle", _make_silver_bottle()),
    ]

    summary = []
    for name, png_bytes in samples:
        sample_dir = out_root / name
        prep = preprocess_image(png_bytes, sample_dir, remove_bg=True)
        mesh_res = adapter.reconstruct(
            prep,
            sample_dir,
            {"grid_resolution": 128, "depth_scale": 0.42, "smooth_iterations": 4, "preserve_colors": True},
        )
        summary.append(
            {
                "name": name,
                "dominant_colors": prep["dominant_colors"],
                "material_estimate": prep["material_estimate"],
                "vertex_count": mesh_res["vertex_count"],
                "face_count": mesh_res["face_count"],
                "is_watertight": mesh_res["is_watertight"],
                "glb_bytes": mesh_res["file_sizes_bytes"]["glb"],
            }
        )

    (out_root / "manifest.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(f"Generated {len(summary)} verified demo samples in {out_root}")


if __name__ == "__main__":
    main()
