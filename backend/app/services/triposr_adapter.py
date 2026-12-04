"""Backwards-compatible wrapper delegating to app.ai.model_loader and app.ai.inference."""

from __future__ import annotations

from pathlib import Path
from typing import Dict

from app.ai.inference import run_triposr_inference
from app.ai.model_loader import inspect_triposr_environment


def check_triposr_status() -> Dict:
    return inspect_triposr_environment()


def run_triposr_reconstruction(preprocessed_path: Path, output_dir: Path, model_id: str) -> Dict:
    return run_triposr_inference(
        preprocessed_path=preprocessed_path,
        output_dir=output_dir,
        model_id=model_id,
    )
