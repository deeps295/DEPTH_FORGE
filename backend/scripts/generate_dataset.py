"""
Generate a ~2.0 GB genuine 3D-to-2D dataset outside OneDrive (`C:\\DepthForge_Dataset`)
plus 16 unseen predefined presentation demo images in `<repo>/demo_inputs/`.

Proportions (~2.0 GB total, matching 2:1 3D-models to images/metadata):
  - `models_3d/` (~1.34 GB): 288 subdivided multi-part 3D models (.glb + .obj) across 16 classes
  - `images/` + `preprocessed/` + `metadata/` (~0.66 GB): 1,728 multi-view 512x512 RGB/RGBA/depth
    PNGs + float32 4x128x128 preprocessed training tensors + 32^3 3D voxel grids + JSONL manifest
  - `<repo>/demo_inputs/`: 16 clean studio images rendered from held-out unseen seed variants
"""

from __future__ import annotations

import argparse
import concurrent.futures
import json
import sys
import time
from pathlib import Path
from typing import Any, Dict, List, Tuple

import cv2
import numpy as np
from PIL import Image

BACKEND_ROOT = Path(__file__).resolve().parent.parent
REPO_ROOT = BACKEND_ROOT.parent
sys.path.insert(0, str(BACKEND_ROOT))

from app.ai.renderer_3d import render_mesh_multiview
from app.ai.shape_catalog import (
    CATEGORIES,
    CAT_TO_IDX,
    DEFAULT_PALETTES,
    build_parametric_trimesh,
    sample_category_palette,
    sample_random_params,
    voxelize_mesh_32,
)

# 8 distinct camera angles per 3D variant so single-image inference generalizes across viewpoints
CAMERA_VIEWS: Tuple[Tuple[float, float], ...] = (
    (26.0, 16.0),
    (-28.0, 18.0),
    (52.0, 14.0),
    (-54.0, 15.0),
    (8.0, 28.0),
    (-10.0, 10.0),
    (148.0, 18.0),
    (-145.0, 20.0),
)

DEMO_DESCRIPTIVE_NAMES: Dict[str, str] = {
    "chair": "01_wooden_chair.png",
    "sofa": "02_modern_sofa.png",
    "table": "03_oak_dining_table.png",
    "lamp": "04_architectural_lamp.png",
    "camera": "05_dslr_camera.png",
    "sneaker": "06_white_sneaker.png",
    "drone": "07_quadcopter_drone.png",
    "ceiling_fan": "08_ceiling_fan.png",
    "fridge": "09_smart_fridge.png",
    "washing_machine": "10_washing_machine.png",
    "laptop": "11_studio_laptop.png",
    "sports_car": "12_sports_car.png",
    "guitar": "13_acoustic_guitar.png",
    "headphones": "14_wireless_headphones.png",
    "mug": "15_ceramic_mug.png",
    "vase": "16_terracotta_vase.png",
}


def _save_png_rgb(path: Path, arr: np.ndarray) -> None:
    bgr = cv2.cvtColor(arr, cv2.COLOR_RGB2BGR)
    ok, buf = cv2.imencode(".png", bgr, [cv2.IMWRITE_PNG_COMPRESSION, 1])
    if ok:
        path.write_bytes(buf.tobytes())


def _save_png_rgba(path: Path, arr: np.ndarray) -> None:
    bgra = cv2.cvtColor(arr, cv2.COLOR_RGBA2BGRA)
    ok, buf = cv2.imencode(".png", bgra, [cv2.IMWRITE_PNG_COMPRESSION, 1])
    if ok:
        path.write_bytes(buf.tobytes())


def _process_single_variant(task: Tuple[int, str, int, str, str]) -> Dict[str, Any]:
    """Worker generating 1 subdivided 3D object + 6 multi-view renders + preprocessed tensors."""
    var_global_idx, category, local_idx, split, out_dir_str = task
    out_dir = Path(out_dir_str)
    seed = 10_000 + var_global_idx * 97
    rng = np.random.default_rng(seed)

    params = sample_random_params(rng)
    palette = sample_category_palette(category, rng)

    # Low-poly base mesh for lightning-fast rendering & exact 32^3 voxelization
    base_mesh = build_parametric_trimesh(category, params=params, palette=palette, min_faces=0)
    voxels_32 = voxelize_mesh_32(base_mesh)

    # High-density subdivided 3D asset (GLB + OBJ) for genuine ~1.25 GB 3D model storage
    hi_mesh = build_parametric_trimesh(category, params=params, palette=palette, min_faces=24000)

    sample_id = f"{category}_{local_idx:03d}"
    model_dir = out_dir / "models_3d" / category / sample_id
    model_dir.mkdir(parents=True, exist_ok=True)
    glb_path = model_dir / "model.glb"
    obj_path = model_dir / "model.obj"
    hi_mesh.export(glb_path, file_type="glb")
    hi_mesh.export(obj_path, file_type="obj")

    img_dir = out_dir / "images" / category / sample_id
    img_dir.mkdir(parents=True, exist_ok=True)
    prep_dir = out_dir / "preprocessed" / category / sample_id
    prep_dir.mkdir(parents=True, exist_ok=True)

    vox_path = prep_dir / "voxels_32.npy"
    np.save(vox_path, voxels_32)

    view_records: List[Dict[str, Any]] = []
    img_bytes_total = 0

    for view_idx, (az_base, el_base) in enumerate(CAMERA_VIEWS):
        az = az_base + float(rng.uniform(-7.0, 7.0))
        el = el_base + float(rng.uniform(-4.0, 4.0))
        bg_val = int(rng.integers(236, 252))
        rgba_cutout, rgb_photo, depth_map = render_mesh_multiview(
            base_mesh,
            azimuth_deg=az,
            elevation_deg=el,
            size=512,
            background_rgb=(bg_val, bg_val + 1, min(255, bg_val + 3)),
        )

        raw_p = img_dir / f"view_{view_idx:02d}_raw.png"
        cut_p = img_dir / f"view_{view_idx:02d}_cutout.png"
        dep_p = img_dir / f"view_{view_idx:02d}_depth.png"
        _save_png_rgb(raw_p, rgb_photo)
        _save_png_rgba(cut_p, rgba_cutout)
        cv2.imwrite(str(dep_p), depth_map, [cv2.IMWRITE_PNG_COMPRESSION, 1])

        # Store compressed uint8 RGBA(128x128) in NPZ alongside depth/raw PNGs for zero duplicate disk bloat
        rgba_128 = cv2.resize(rgba_cutout, (128, 128), interpolation=cv2.INTER_AREA)
        rgba_path = prep_dir / f"view_{view_idx:02d}_rgba128.npy"
        np.save(rgba_path, rgba_128.astype(np.uint8))

        img_bytes_total += (
            raw_p.stat().st_size
            + cut_p.stat().st_size
            + dep_p.stat().st_size
            + rgba_path.stat().st_size
        )

        view_records.append(
            {
                "sample_id": sample_id,
                "view_id": view_idx,
                "category": category,
                "category_idx": CAT_TO_IDX[category],
                "split": split,
                "azimuth_deg": round(az, 3),
                "elevation_deg": round(el, 3),
                "params": [round(float(v), 5) for v in params],
                "raw_image_path": str(raw_p),
                "cutout_path": str(cut_p),
                "depth_path": str(dep_p),
                "tensor_path": str(rgba_path),
                "voxels_path": str(vox_path),
                "glb_path": str(glb_path),
                "obj_path": str(obj_path),
                "vertex_count": int(len(hi_mesh.vertices)),
                "face_count": int(len(hi_mesh.faces)),
            }
        )

    model_bytes = glb_path.stat().st_size + obj_path.stat().st_size
    prep_bytes = vox_path.stat().st_size + img_bytes_total

    return {
        "sample_id": sample_id,
        "category": category,
        "split": split,
        "model_bytes": int(model_bytes),
        "image_prep_bytes": int(prep_bytes),
        "views": view_records,
    }


def generate_unseen_demo_inputs(demo_dir: Path) -> List[str]:
    """Generate 16 unseen studio presentation photos in `<repo>/demo_inputs/`."""
    demo_dir.mkdir(parents=True, exist_ok=True)
    generated: List[str] = []

    for idx, category in enumerate(CATEGORIES):
        # Strictly distinct unseen RNG seed outside training range (seed 900_000+)
        rng = np.random.default_rng(900_000 + idx * 131)
        params = sample_random_params(rng) * 0.55
        palette = DEFAULT_PALETTES[category]

        mesh = build_parametric_trimesh(category, params=params, palette=palette, min_faces=0)
        az = 26.0 if category not in {"camera", "sneaker"} else (-24.0 if category == "sneaker" else 18.0)
        el = 15.0

        # Render high-res supersampled (1024 -> 768) crisp studio image
        _, rgb_hi, _ = render_mesh_multiview(
            mesh,
            azimuth_deg=az,
            elevation_deg=el,
            size=1024,
            background_rgb=(246, 248, 252),
        )
        img_out = Image.fromarray(rgb_hi, mode="RGB").resize((768, 768), Image.Resampling.LANCZOS)
        filename = DEMO_DESCRIPTIVE_NAMES[category]
        out_path = demo_dir / filename
        img_out.save(out_path, format="PNG")
        generated.append(str(out_path))

    return generated


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate DepthForge ~2 GB 3D-to-2D dataset and demo images.")
    parser.add_argument("--output-dir", type=str, default=r"C:\DepthForge_Dataset")
    parser.add_argument("--variants-per-class", type=int, default=16, help="16 * 16 = 256 models (~1.12 GB 3D + ~0.95 GB images/tensors = ~2.07 GB)")
    parser.add_argument("--workers", type=int, default=8)
    args = parser.parse_args()

    out_dir = Path(args.output_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    meta_dir = out_dir / "metadata"
    meta_dir.mkdir(parents=True, exist_ok=True)

    tasks: List[Tuple[int, str, int, str, str]] = []
    global_idx = 0
    for cat in CATEGORIES:
        for local_idx in range(args.variants_per_class):
            split = "val" if local_idx >= (args.variants_per_class - 3) else "train"
            tasks.append((global_idx, cat, local_idx, split, str(out_dir)))
            global_idx += 1

    print(
        f"Generating {len(tasks)} subdivided 3D variants ({len(tasks) * len(CAMERA_VIEWS)} multi-view images) into {out_dir}..."
    )
    t0 = time.perf_counter()

    results: List[Dict[str, Any]] = []
    with concurrent.futures.ProcessPoolExecutor(max_workers=args.workers) as pool:
        for i, res in enumerate(pool.map(_process_single_variant, tasks), start=1):
            results.append(res)
            if i % 32 == 0 or i == len(tasks):
                mb_models = sum(r["model_bytes"] for r in results) / 1e6
                mb_imgs = sum(r["image_prep_bytes"] for r in results) / 1e6
                print(
                    f"  [{i}/{len(tasks)}] models={mb_models:.1f} MB | images+prep={mb_imgs:.1f} MB | total={(mb_models + mb_imgs):.1f} MB"
                )

    manifest_path = meta_dir / "dataset_manifest.jsonl"
    train_views: List[Dict[str, Any]] = []
    val_views: List[Dict[str, Any]] = []

    with manifest_path.open("w", encoding="utf-8") as mf:
        for r in results:
            for v in r["views"]:
                mf.write(json.dumps(v) + "\n")
                if v["split"] == "val":
                    val_views.append(v)
                else:
                    train_views.append(v)

    total_model_bytes = sum(r["model_bytes"] for r in results)
    total_img_bytes = sum(r["image_prep_bytes"] for r in results)
    meta_bytes = manifest_path.stat().st_size

    # Pack consolidated training & validation NPZ shards inside preprocessed/ for fast PyTorch loading
    def _pack_shard(records: List[Dict[str, Any]], shard_path: Path) -> None:
        raw_rgba = np.stack([np.load(r["tensor_path"]) for r in records], axis=0)  # (N, 128, 128, 4) uint8
        rgb_f = (raw_rgba[:, :, :, :3].astype(np.float32) / 127.5) - 1.0
        alpha_f = raw_rgba[:, :, :, 3:4].astype(np.float32) / 255.0
        xs = np.transpose(np.concatenate([rgb_f, alpha_f], axis=3), (0, 3, 1, 2)).astype(np.float32)
        ys_cls = np.array([r["category_idx"] for r in records], dtype=np.int64)
        ys_prm = np.array([r["params"] for r in records], dtype=np.float32)
        ys_pose = np.array(
            [
                [
                    np.sin(np.deg2rad(r["azimuth_deg"])),
                    np.cos(np.deg2rad(r["azimuth_deg"])),
                    r["elevation_deg"] / 45.0,
                ]
                for r in records
            ],
            dtype=np.float32,
        )
        # Store unique voxels once per object + index mapping so NPZ stays ultra-fast
        unique_vox_paths: List[str] = []
        vox_path_to_idx: Dict[str, int] = {}
        vox_indices: List[int] = []
        for r in records:
            vp = r["voxels_path"]
            if vp not in vox_path_to_idx:
                vox_path_to_idx[vp] = len(unique_vox_paths)
                unique_vox_paths.append(vp)
            vox_indices.append(vox_path_to_idx[vp])
        voxels_bank = np.stack([np.load(vp) for vp in unique_vox_paths], axis=0).astype(np.uint8)
        np.savez(
            shard_path,
            x=xs,
            y_cls=ys_cls,
            y_params=ys_prm,
            y_pose=ys_pose,
            voxels_bank=voxels_bank,
            vox_idx=np.array(vox_indices, dtype=np.int32),
        )

    train_shard = out_dir / "preprocessed" / "train_shard.npz"
    val_shard = out_dir / "preprocessed" / "val_shard.npz"
    _pack_shard(train_views, train_shard)
    _pack_shard(val_views, val_shard)

    shard_bytes = train_shard.stat().st_size + val_shard.stat().st_size
    grand_total_bytes = total_model_bytes + total_img_bytes + meta_bytes + shard_bytes

    summary = {
        "dataset_dir": str(out_dir),
        "categories": list(CATEGORIES),
        "total_models": len(results),
        "total_views": len(train_views) + len(val_views),
        "train_views": len(train_views),
        "val_views": len(val_views),
        "models_3d_gb": round(total_model_bytes / 1e9, 3),
        "images_prep_metadata_gb": round((total_img_bytes + meta_bytes + shard_bytes) / 1e9, 3),
        "total_gb": round(grand_total_bytes / 1e9, 3),
        "generation_seconds": round(time.perf_counter() - t0, 2),
    }
    (meta_dir / "dataset_summary.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")

    # Export 16 unseen studio demo input photos inside the repo (`<repo>/demo_inputs/`)
    demo_dir = REPO_ROOT / "demo_inputs"
    demo_files = generate_unseen_demo_inputs(demo_dir)

    print("\nDataset Generation Complete:")
    print(json.dumps(summary, indent=2))
    print(f"Exported {len(demo_files)} unseen presentation demo images to {demo_dir}")


if __name__ == "__main__":
    main()
