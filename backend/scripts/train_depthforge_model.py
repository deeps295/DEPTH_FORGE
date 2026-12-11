"""Train PyTorch DepthForge3DNet on the preprocessed ~2 GB DepthForge 3D-to-2D dataset."""

from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from torch.utils.data import DataLoader, Dataset

BACKEND_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_ROOT))

from app.ai.shape_catalog import CATEGORIES
from app.ai.trained_net import DEFAULT_METRICS_PATH, DEFAULT_WEIGHTS_PATH, DepthForge3DNet


def _tight_crop_center_batch(x_np: np.ndarray) -> torch.Tensor:
    """
    Standardize every (N, 4, 128, 128) sample around its foreground bounding box with 1.24x margin,
    matching _prepare_rgba_tensor() at inference time 1:1.
    """
    n = x_np.shape[0]
    out = np.zeros_like(x_np, dtype=np.float32)
    t = torch.from_numpy(x_np.astype(np.float32))
    for i in range(n):
        alpha = x_np[i, 3]
        ys, xs = np.where(alpha > 0.15)
        if len(ys) < 16:
            out[i] = x_np[i]
            continue
        y0, y1 = int(ys.min()), int(ys.max()) + 1
        x0, x1 = int(xs.min()), int(xs.max()) + 1
        side = max(16, int(max(y1 - y0, x1 - x0) * 1.24))
        cy, cx = (y0 + y1) // 2, (x0 + x1) // 2
        half = side // 2
        sy0, sy1 = max(0, cy - half), min(128, cy + half)
        sx0, sx1 = max(0, cx - half), min(128, cx + half)
        patch = t[i : i + 1, :, sy0:sy1, sx0:sx1]
        ph, pw = patch.shape[2], patch.shape[3]
        sq = max(ph, pw)
        sq_patch = torch.zeros((1, 4, sq, sq), dtype=torch.float32)
        oy, ox = (sq - ph) // 2, (sq - pw) // 2
        sq_patch[:, :, oy : oy + ph, ox : ox + pw] = patch
        resized = F.interpolate(sq_patch, size=(128, 128), mode="bilinear", align_corners=False)[0]
        fg = (resized[3:4] > 0.05).float()
        resized[:3] = resized[:3] * fg
        out[i] = resized.numpy()
    return torch.from_numpy(out)


class Shard3DDataset(Dataset):
    """Memory-backed multi-task dataset reading RGBA tensors paired with 32^3 voxels & metadata."""

    def __init__(self, npz_path: Path, augment: bool = False) -> None:
        data = np.load(npz_path)
        self.x = _tight_crop_center_batch(data["x"].astype(np.float32))
        self.y_cls = torch.from_numpy(data["y_cls"].astype(np.int64))
        self.y_params = torch.from_numpy(data["y_params"].astype(np.float32))
        self.y_pose = torch.from_numpy(data["y_pose"].astype(np.float32))
        self.voxels_bank = data["voxels_bank"]
        self.vox_idx = data["vox_idx"]
        self.augment = augment

    def __len__(self) -> int:
        return len(self.y_cls)

    def __getitem__(self, index: int) -> Tuple[torch.Tensor, torch.Tensor, torch.Tensor, torch.Tensor, torch.Tensor]:
        img = self.x[index].clone()
        pose = self.y_pose[index].clone()

        if self.augment:
            # 1. Horizontal mirror (50%): mirrors shape silhouette & flips azimuth sin(az) cleanly
            if np.random.random() < 0.5:
                img = torch.flip(img, dims=[2])
                pose[0] = -pose[0]

            # 2. Color-invariance augmentation: per-channel gain + occasional monochrome/permute so
            #    the network learns pure 3D shape silhouette & shading rather than RGB shortcuts
            ch_gain = torch.from_numpy(np.random.uniform(0.68, 1.32, size=(3, 1, 1)).astype(np.float32))
            ch_bias = torch.from_numpy(np.random.uniform(-0.10, 0.10, size=(3, 1, 1)).astype(np.float32))
            rgb = img[:3] * ch_gain + ch_bias
            r_aug = float(np.random.random())
            if r_aug < 0.15:
                gray = rgb.mean(dim=0, keepdim=True).repeat(3, 1, 1)
                rgb = gray
            elif r_aug < 0.30:
                rgb = rgb[torch.randperm(3)]

            # 3. Mild random zoom (0.88..1.12) & translation jitter inside 128x128 frame
            scale_j = float(np.random.uniform(0.88, 1.12))
            base = torch.cat([rgb, img[3:4]], dim=0).unsqueeze(0)
            if abs(scale_j - 1.0) > 0.03:
                ns = max(96, min(160, int(round(128 * scale_j))))
                scaled = F.interpolate(base, size=(ns, ns), mode="bilinear", align_corners=False)
                canvas = torch.zeros((1, 4, 128, 128), dtype=torch.float32)
                if ns < 128:
                    off = (128 - ns) // 2
                    canvas[:, :, off : off + ns, off : off + ns] = scaled
                else:
                    off = (ns - 128) // 2
                    canvas = scaled[:, :, off : off + 128, off : off + 128]
                base = canvas

            dx = int(np.random.randint(-5, 6))
            dy = int(np.random.randint(-5, 6))
            img = base[0]
            if dx != 0 or dy != 0:
                img = torch.roll(img, shifts=(dy, dx), dims=(1, 2))
                if dy > 0:
                    img[:, :dy, :] = 0.0
                elif dy < 0:
                    img[:, dy:, :] = 0.0
                if dx > 0:
                    img[:, :, :dx] = 0.0
                elif dx < 0:
                    img[:, :, dx:] = 0.0

            mask = (img[3:4] > 0.05).float()
            img[:3] = torch.clamp(img[:3] * mask, -1.0, 1.0)

        vox = torch.from_numpy(self.voxels_bank[int(self.vox_idx[index])].astype(np.float32)).unsqueeze(0)
        return img, vox, self.y_cls[index], self.y_params[index], pose


def soft_dice_loss(probs: torch.Tensor, target: torch.Tensor, eps: float = 1e-6) -> torch.Tensor:
    inter = (probs * target).sum(dim=(1, 2, 3, 4))
    denom = probs.sum(dim=(1, 2, 3, 4)) + target.sum(dim=(1, 2, 3, 4)) + eps
    return (1.0 - (2.0 * inter + eps) / denom).mean()


def batch_voxel_iou(logits: torch.Tensor, target: torch.Tensor, thresh: float = 0.45) -> Tuple[float, float]:
    with torch.no_grad():
        pred = (torch.sigmoid(logits) >= thresh).float()
        inter = (pred * target).sum(dim=(1, 2, 3, 4))
        union = ((pred + target) > 0.5).float().sum(dim=(1, 2, 3, 4)).clamp(min=1.0)
        dice_den = (pred.sum(dim=(1, 2, 3, 4)) + target.sum(dim=(1, 2, 3, 4))).clamp(min=1.0)
        iou = (inter / union).mean().item()
        dice = (2.0 * inter / dice_den).mean().item()
        return iou, dice


def main() -> None:
    parser = argparse.ArgumentParser(description="Train DepthForge3DNet PyTorch model.")
    parser.add_argument("--dataset-dir", type=str, default=r"C:\DepthForge_Dataset")
    parser.add_argument("--epochs", type=int, default=16)
    parser.add_argument("--batch-size", type=int, default=32)
    parser.add_argument("--lr", type=float, default=1.6e-3)
    args = parser.parse_args()

    dataset_dir = Path(args.dataset_dir)
    train_npz = dataset_dir / "preprocessed" / "train_shard.npz"
    val_npz = dataset_dir / "preprocessed" / "val_shard.npz"
    if not train_npz.exists() or not val_npz.exists():
        raise FileNotFoundError(f"Preprocessed dataset shards missing in {dataset_dir / 'preprocessed'}")

    device = torch.device("cuda:0" if torch.cuda.is_available() else "cpu")
    print(f"Training DepthForge3DNet (GroupNorm) on {device} (threads={torch.get_num_threads()})...", flush=True)

    train_ds = Shard3DDataset(train_npz, augment=True)
    val_ds = Shard3DDataset(val_npz, augment=False)
    train_loader = DataLoader(train_ds, batch_size=args.batch_size, shuffle=True, drop_last=False)
    val_loader = DataLoader(val_ds, batch_size=args.batch_size, shuffle=False, drop_last=False)

    model = DepthForge3DNet(num_classes=len(CATEGORIES), latent_dim=192).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=5e-4)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=args.epochs)
    ce_loss = nn.CrossEntropyLoss(label_smoothing=0.04)
    bce_loss = nn.BCEWithLogitsLoss()

    best_score = -1.0
    best_val_acc = 0.0
    best_val_iou = 0.0
    best_val_dice = 0.0
    best_state = None
    history: List[Dict[str, float]] = []
    t_start = time.perf_counter()

    for epoch in range(1, args.epochs + 1):
        model.train()
        tr_loss = 0.0
        tr_correct = 0
        tr_total = 0

        for x_b, vox_b, cls_b, prm_b, pose_b in train_loader:
            x_b = x_b.to(device)
            vox_b = vox_b.to(device)
            cls_b = cls_b.to(device)
            prm_b = prm_b.to(device)
            pose_b = pose_b.to(device)

            optimizer.zero_grad(set_to_none=True)
            out = model(x_b)
            occ_prob = torch.sigmoid(out["occ_logits"])

            l_cls = ce_loss(out["class_logits"], cls_b)
            l_vol = 0.65 * bce_loss(out["occ_logits"], vox_b) + 0.85 * soft_dice_loss(occ_prob, vox_b)
            l_prm = F.smooth_l1_loss(out["params"], prm_b)
            l_pose = F.smooth_l1_loss(out["pose"], pose_b)

            loss = l_cls + l_vol + 0.35 * l_prm + 0.35 * l_pose
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=3.0)
            optimizer.step()

            tr_loss += float(loss.item()) * len(cls_b)
            tr_correct += int((out["class_logits"].argmax(dim=1) == cls_b).sum().item())
            tr_total += len(cls_b)

        scheduler.step()

        model.eval()
        val_loss = 0.0
        val_correct = 0
        val_total = 0
        iou_sum = 0.0
        dice_sum = 0.0
        n_batches = 0

        with torch.no_grad():
            for x_b, vox_b, cls_b, prm_b, pose_b in val_loader:
                x_b = x_b.to(device)
                vox_b = vox_b.to(device)
                cls_b = cls_b.to(device)
                prm_b = prm_b.to(device)
                pose_b = pose_b.to(device)

                out = model(x_b)
                occ_prob = torch.sigmoid(out["occ_logits"])
                l_cls = ce_loss(out["class_logits"], cls_b)
                l_vol = 0.65 * bce_loss(out["occ_logits"], vox_b) + 0.85 * soft_dice_loss(occ_prob, vox_b)
                l_prm = F.smooth_l1_loss(out["params"], prm_b)
                l_pose = F.smooth_l1_loss(out["pose"], pose_b)
                loss = l_cls + l_vol + 0.35 * l_prm + 0.35 * l_pose

                iou, dice = batch_voxel_iou(out["occ_logits"], vox_b)
                val_loss += float(loss.item()) * len(cls_b)
                val_correct += int((out["class_logits"].argmax(dim=1) == cls_b).sum().item())
                val_total += len(cls_b)
                iou_sum += iou
                dice_sum += dice
                n_batches += 1

        tr_acc = tr_correct / max(1, tr_total)
        val_acc = val_correct / max(1, val_total)
        val_iou = iou_sum / max(1, n_batches)
        val_dice = dice_sum / max(1, n_batches)
        score = val_acc * 0.60 + val_iou * 0.40

        history.append(
            {
                "epoch": epoch,
                "train_loss": round(tr_loss / max(1, tr_total), 4),
                "train_acc": round(tr_acc, 4),
                "val_loss": round(val_loss / max(1, val_total), 4),
                "val_acc": round(val_acc, 4),
                "val_iou": round(val_iou, 4),
                "val_dice": round(val_dice, 4),
            }
        )

        if score > best_score:
            best_score = score
            best_val_acc = val_acc
            best_val_iou = val_iou
            best_val_dice = val_dice
            best_state = {k: v.cpu() for k, v in model.state_dict().items()}

        print(
            f"Epoch {epoch:02d}/{args.epochs:02d} | train_loss={history[-1]['train_loss']:.4f} acc={tr_acc:.1%} "
            f"| val_loss={history[-1]['val_loss']:.4f} val_acc={val_acc:.1%} val_iou={val_iou:.3f} val_dice={val_dice:.3f}",
            flush=True,
        )

    elapsed = time.perf_counter() - t_start
    DEFAULT_WEIGHTS_PATH.parent.mkdir(parents=True, exist_ok=True)
    metrics_payload = {
        "architecture": "DepthForge3DNet (GroupNorm + Multi-Task 3D)",
        "categories": list(CATEGORIES),
        "train_samples": len(train_ds),
        "val_samples": len(val_ds),
        "epochs": args.epochs,
        "device": str(device),
        "best_val_acc": round(best_val_acc, 4),
        "best_val_iou": round(best_val_iou, 4),
        "best_val_dice": round(best_val_dice, 4),
        "training_seconds": round(elapsed, 2),
        "history": history,
    }

    torch.save(
        {
            "state_dict": best_state or {k: v.cpu() for k, v in model.state_dict().items()},
            "categories": list(CATEGORIES),
            "latent_dim": 192,
            "metrics": metrics_payload,
        },
        DEFAULT_WEIGHTS_PATH,
    )
    DEFAULT_METRICS_PATH.write_text(json.dumps(metrics_payload, indent=2), encoding="utf-8")
    print(
        f"\nTraining complete in {elapsed:.1f}s -> saved weights ({DEFAULT_WEIGHTS_PATH.stat().st_size / 1e6:.2f} MB) "
        f"| best_val_acc={best_val_acc:.1%}, best_val_iou={best_val_iou:.3f}",
        flush=True,
    )


if __name__ == "__main__":
    main()
