"""Singleton model loader and capability inspector for TripoSR (VAST-AI-Research/TripoSR)."""

from __future__ import annotations

import logging
import threading
from typing import Any, Dict, Optional, Tuple

logger = logging.getLogger(__name__)

_MODEL_LOCK = threading.Lock()
_CACHED_MODEL: Any = None
_CACHED_DEVICE: Optional[str] = None
_CACHED_MODEL_ID: Optional[str] = None


def inspect_triposr_environment() -> Dict[str, Any]:
    """
    Inspect Python/PyTorch/CUDA and TripoSR (`tsr`) availability without loading weights.
    """
    has_torch = False
    has_cuda = False
    has_tsr = False
    has_xatlas = False
    torch_version = None

    try:
        import torch

        has_torch = True
        torch_version = getattr(torch, "__version__", None)
        has_cuda = bool(torch.cuda.is_available())
    except Exception:
        pass

    try:
        import tsr  # type: ignore  # noqa: F401

        has_tsr = True
    except Exception:
        pass

    try:
        import xatlas  # type: ignore  # noqa: F401

        has_xatlas = True
    except Exception:
        pass

    available = has_torch and has_tsr
    if available and has_cuda:
        device = "cuda:0"
        notes = f"TripoSR ready on CUDA GPU (PyTorch {torch_version})."
    elif available:
        device = "cpu"
        notes = f"TripoSR installed on CPU (PyTorch {torch_version}); ~6GB GPU VRAM recommended for fast inference."
    elif not has_torch:
        device = "unavailable"
        notes = (
            "PyTorch and TripoSR (`tsr`) are not installed on this CPU-only host. "
            "See docs/CLOUD_GPU_TRIPOSR_SETUP.md for GPU deployment."
        )
    else:
        device = "unavailable"
        notes = (
            "TripoSR (`tsr`) package is not installed. "
            "See docs/CLOUD_GPU_TRIPOSR_SETUP.md for installation instructions."
        )

    return {
        "id": "triposr",
        "name": "TripoSR Neural Reconstruction",
        "available": available,
        "device": device,
        "has_cuda": has_cuda,
        "has_xatlas": has_xatlas,
        "torch_version": torch_version,
        "loaded_in_memory": _CACHED_MODEL is not None,
        "notes": notes,
    }


def load_triposr_model(
    model_id: str = "stabilityai/TripoSR",
    chunk_size: int = 8192,
    preferred_device: str = "auto",
) -> Tuple[Any, str]:
    """
    Load TripoSR (`TSR.from_pretrained`) once per process and cache it for reuse across requests.
    """
    global _CACHED_MODEL, _CACHED_DEVICE, _CACHED_MODEL_ID

    status = inspect_triposr_environment()
    if not status["available"]:
        raise RuntimeError(status["notes"])

    with _MODEL_LOCK:
        if _CACHED_MODEL is not None and _CACHED_MODEL_ID == model_id and _CACHED_DEVICE is not None:
            return _CACHED_MODEL, _CACHED_DEVICE

        import torch
        from tsr.system import TSR  # type: ignore

        if preferred_device == "auto":
            device = "cuda:0" if torch.cuda.is_available() else "cpu"
        elif preferred_device.startswith("cuda") and not torch.cuda.is_available():
            logger.warning("Requested %s but CUDA is unavailable; falling back to cpu.", preferred_device)
            device = "cpu"
        else:
            device = preferred_device

        logger.info("Loading TripoSR model '%s' onto device '%s'...", model_id, device)
        model = TSR.from_pretrained(
            model_id,
            config_name="config.yaml",
            weight_name="model.ckpt",
        )
        model.renderer.set_chunk_size(chunk_size)
        model.to(device)

        _CACHED_MODEL = model
        _CACHED_DEVICE = device
        _CACHED_MODEL_ID = model_id
        return _CACHED_MODEL, _CACHED_DEVICE
