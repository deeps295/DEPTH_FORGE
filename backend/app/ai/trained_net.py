"""PyTorch DepthForge3DNet single-image-to-3D neural model and singleton weight loader."""

from __future__ import annotations

import json
import logging
import threading
from pathlib import Path
from typing import Any, Dict, Optional, Tuple

import torch
import torch.nn as nn
import torch.nn.functional as F

from app.ai.shape_catalog import CATEGORIES

logger = logging.getLogger(__name__)

DEFAULT_WEIGHTS_PATH = (
    Path(__file__).resolve().parent.parent.parent / "trained_models" / "depthforge_3d_net.pt"
)
DEFAULT_METRICS_PATH = (
    Path(__file__).resolve().parent.parent.parent / "trained_models" / "training_metrics.json"
)

_NET_LOCK = threading.Lock()
_CACHED_NET: Optional["DepthForge3DNet"] = None
_CACHED_META: Optional[Dict[str, Any]] = None
_CACHED_PATH: Optional[Path] = None


class DepthForge3DNet(nn.Module):
    """
    Batch-invariant Multi-Task Single-Image-to-3D CNN (GroupNorm):
      - Input:  (B, 4, 128, 128) foreground-normalized RGB [-1, 1] + Alpha [0, 1]
      - Output:
          * `occ_logits`:   (B, 1, 32, 32, 32) full-3D volumetric occupancy logits
          * `class_logits`: (B, num_classes) object structural family logits
          * `params`:       (B, 8) continuous parametric shape proportions in [-1, 1]
          * `pose`:         (B, 3) normalized camera view (sin(az), cos(az), el/45)
    """

    def __init__(self, num_classes: int = len(CATEGORIES), latent_dim: int = 192) -> None:
        super().__init__()
        self.num_classes = num_classes
        self.latent_dim = latent_dim

        self.encoder = nn.Sequential(
            # 128 -> 64
            nn.Conv2d(4, 32, kernel_size=3, stride=2, padding=1, bias=False),
            nn.GroupNorm(8, 32),
            nn.SiLU(inplace=True),
            # 64 -> 32
            nn.Conv2d(32, 64, kernel_size=3, stride=2, padding=1, bias=False),
            nn.GroupNorm(8, 64),
            nn.SiLU(inplace=True),
            # 32 -> 16
            nn.Conv2d(64, 96, kernel_size=3, stride=2, padding=1, bias=False),
            nn.GroupNorm(8, 96),
            nn.SiLU(inplace=True),
            # 16 -> 8
            nn.Conv2d(96, 128, kernel_size=3, stride=2, padding=1, bias=False),
            nn.GroupNorm(8, 128),
            nn.SiLU(inplace=True),
            # 8 -> 4
            nn.Conv2d(128, 192, kernel_size=3, stride=2, padding=1, bias=False),
            nn.GroupNorm(8, 192),
            nn.SiLU(inplace=True),
        )

        self.proj = nn.Sequential(
            nn.Linear(192 * 2, latent_dim),
            nn.LayerNorm(latent_dim),
            nn.SiLU(inplace=True),
            nn.Dropout(p=0.28),
        )

        self.class_head = nn.Sequential(
            nn.Linear(latent_dim, 128),
            nn.SiLU(inplace=True),
            nn.Dropout(p=0.20),
            nn.Linear(128, num_classes),
        )

        self.param_head = nn.Sequential(
            nn.Linear(latent_dim, 96),
            nn.SiLU(inplace=True),
            nn.Linear(96, 8),
            nn.Tanh(),
        )

        self.pose_head = nn.Sequential(
            nn.Linear(latent_dim, 64),
            nn.SiLU(inplace=True),
            nn.Linear(64, 3),
        )

        # Compact fast 3D volumetric decoder: 64x2^3 -> 32x4 -> 16x8 -> 8x16 -> 1x32^3
        self.vol_seed = nn.Linear(latent_dim, 64 * 2 * 2 * 2)
        self.vol_decoder = nn.Sequential(
            nn.ConvTranspose3d(64, 32, kernel_size=4, stride=2, padding=1, bias=False),
            nn.GroupNorm(8, 32),
            nn.SiLU(inplace=True),
            nn.ConvTranspose3d(32, 16, kernel_size=4, stride=2, padding=1, bias=False),
            nn.GroupNorm(4, 16),
            nn.SiLU(inplace=True),
            nn.ConvTranspose3d(16, 8, kernel_size=4, stride=2, padding=1, bias=False),
            nn.GroupNorm(4, 8),
            nn.SiLU(inplace=True),
            nn.ConvTranspose3d(8, 1, kernel_size=4, stride=2, padding=1),
        )

    def forward(self, x: torch.Tensor) -> Dict[str, torch.Tensor]:
        feat = self.encoder(x)
        avg_pool = F.adaptive_avg_pool2d(feat, 1).flatten(1)
        max_pool = F.adaptive_max_pool2d(feat, 1).flatten(1)
        latent = self.proj(torch.cat([avg_pool, max_pool], dim=1))

        class_logits = self.class_head(latent)
        params = self.param_head(latent)
        pose = self.pose_head(latent)

        vol_base = F.silu(self.vol_seed(latent)).view(-1, 64, 2, 2, 2)
        occ_logits = self.vol_decoder(vol_base)

        return {
            "occ_logits": occ_logits,
            "class_logits": class_logits,
            "params": params,
            "pose": pose,
            "latent": latent,
        }


def inspect_depthforge_net_status(weights_path: Optional[Path] = None) -> Dict[str, Any]:
    """Report checkpoint availability and verified training metrics without loading weights if absent."""
    wpath = weights_path or DEFAULT_WEIGHTS_PATH
    available = wpath.exists() and wpath.stat().st_size > 10_000
    metrics: Dict[str, Any] = {}
    if DEFAULT_METRICS_PATH.exists():
        try:
            metrics = json.loads(DEFAULT_METRICS_PATH.read_text(encoding="utf-8"))
        except Exception:
            metrics = {}

    notes = (
        f"Trained PyTorch DepthForge-3D Net loaded/ready ({wpath.stat().st_size / 1e6:.2f} MB weights"
        + (f", val_acc={metrics.get('best_val_acc', 0):.1%}, val_iou={metrics.get('best_val_iou', 0):.3f}" if metrics else "")
        + ")."
        if available
        else f"Trained checkpoint not found at {wpath}. Run backend/scripts/train_depthforge_model.py."
    )
    return {
        "id": "depthforge_net",
        "name": "DepthForge-3D Net (Trained Neural Model)",
        "available": available,
        "device": "cuda:0" if torch.cuda.is_available() else "cpu",
        "weights_path": str(wpath),
        "loaded_in_memory": _CACHED_NET is not None,
        "metrics": metrics,
        "notes": notes,
    }


def load_depthforge_net(weights_path: Optional[Path] = None) -> Tuple[DepthForge3DNet, Dict[str, Any]]:
    """Load trained DepthForge3DNet checkpoint once per process cleanly."""
    global _CACHED_NET, _CACHED_META, _CACHED_PATH
    wpath = weights_path or DEFAULT_WEIGHTS_PATH
    if not wpath.exists():
        raise RuntimeError(f"Trained model checkpoint missing at {wpath}")

    with _NET_LOCK:
        if _CACHED_NET is not None and _CACHED_PATH == wpath and _CACHED_META is not None:
            return _CACHED_NET, _CACHED_META

        device = torch.device("cuda:0" if torch.cuda.is_available() else "cpu")
        checkpoint = torch.load(wpath, map_location=device, weights_only=False)
        classes = checkpoint.get("categories", list(CATEGORIES))
        model = DepthForge3DNet(
            num_classes=len(classes),
            latent_dim=int(checkpoint.get("latent_dim", 192)),
        )
        model.load_state_dict(checkpoint["state_dict"])
        model.to(device)
        model.eval()

        meta = {
            "categories": list(classes),
            "device": str(device),
            "metrics": checkpoint.get("metrics", {}),
        }
        _CACHED_NET = model
        _CACHED_META = meta
        _CACHED_PATH = wpath
        logger.info("Loaded trained DepthForge3DNet weights from %s onto %s", wpath, device)
        return _CACHED_NET, _CACHED_META
