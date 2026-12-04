"""Pluggable Image-to-3D model adapter interface so engines can be swapped cleanly."""

from __future__ import annotations

from abc import ABC, abstractmethod
from pathlib import Path
from typing import Any, Dict, List

from app.ai.inference import run_triposr_inference
from app.ai.model_loader import inspect_triposr_environment
from app.services.depth_estimator import estimate_depth, neural_depth_available
from app.services.mesh_builder import build_3d_mesh_from_depth


class ImageTo3DModelAdapter(ABC):
    engine_id: str
    display_name: str

    @abstractmethod
    def status(self) -> Dict[str, Any]:
        """Return runtime availability, device, and descriptive notes."""

    @abstractmethod
    def reconstruct(
        self,
        prep: Dict[str, Any],
        output_dir: Path,
        options: Dict[str, Any],
    ) -> Dict[str, Any]:
        """Execute 3D reconstruction and return standardized geometry + appearance metadata."""


class TripoSRModelAdapter(ImageTo3DModelAdapter):
    engine_id = "triposr"
    display_name = "TripoSR Neural Reconstruction"

    def status(self) -> Dict[str, Any]:
        return inspect_triposr_environment()

    def reconstruct(
        self,
        prep: Dict[str, Any],
        output_dir: Path,
        options: Dict[str, Any],
    ) -> Dict[str, Any]:
        model_id = str(options.get("model_id", "stabilityai/TripoSR"))
        mc_resolution = int(options.get("mc_resolution", 256))
        bake_uv = bool(options.get("bake_texture", False))

        res = run_triposr_inference(
            preprocessed_path=prep["preprocessed_path"],
            output_dir=output_dir,
            model_id=model_id,
            mc_resolution=mc_resolution,
            bake_uv_texture=bake_uv,
        )
        # Generate depth preview image alongside TripoSR output for stage inspection UI
        _, _, _ = estimate_depth(prep["rgba"], prep["mask"], output_dir, prefer_neural=False)
        res["engine_executed"] = "triposr"
        res["depth_method"] = "triposr_implicit_triplane"
        res["texture_info"] = res["appearance_mode"]
        return res


class DepthToMeshAdapter(ImageTo3DModelAdapter):
    engine_id = "depth_mesh"
    display_name = "DepthForge Depth-to-Mesh Engine"

    def status(self) -> Dict[str, Any]:
        has_neural = neural_depth_available()
        return {
            "id": self.engine_id,
            "name": self.display_name,
            "available": True,
            "device": "cpu",
            "notes": (
                "Active CPU-compatible 3D reconstruction using foreground segmentation, "
                + ("neural monocular depth (if cached) + " if has_neural else "")
                + "photometric volumetric depth estimation, and UV-textured PBR Trimesh export."
            ),
        }

    def reconstruct(
        self,
        prep: Dict[str, Any],
        output_dir: Path,
        options: Dict[str, Any],
    ) -> Dict[str, Any]:
        depth_map, depth_method, _ = estimate_depth(prep["rgba"], prep["mask"], output_dir)
        mat_est = prep["material_estimate"]
        preserve_colors = bool(options.get("preserve_colors", True))

        mesh_res = build_3d_mesh_from_depth(
            rgba=prep["rgba"],
            mask=prep["mask"],
            depth_map=depth_map,
            output_dir=output_dir,
            grid_resolution=int(options.get("grid_resolution", 160)),
            depth_scale=float(options.get("depth_scale", 0.42)),
            smooth_iterations=int(options.get("smooth_iterations", 4)),
            preserve_colors=preserve_colors,
            texture_atlas=prep["atlas_pil"],
            roughness=mat_est["roughness"],
            metalness=mat_est["metalness"],
        )
        engine_executed = "neural_depth_mesh" if "neural" in depth_method else "depth_mesh"
        texture_info = (
            f"1024×512 UV texture atlas + PBR ({mat_est['finish']}, roughness={mat_est['roughness']}, metalness={mat_est['metalness']})"
            if preserve_colors
            else "Monochrome clay geometry (color preservation disabled)"
        )
        mesh_res["engine_executed"] = engine_executed
        mesh_res["depth_method"] = depth_method
        mesh_res["texture_info"] = texture_info
        return mesh_res


_ADAPTERS: Dict[str, ImageTo3DModelAdapter] = {
    "triposr": TripoSRModelAdapter(),
    "depth_mesh": DepthToMeshAdapter(),
}


def list_model_adapters() -> List[Dict[str, Any]]:
    return [adapter.status() for adapter in _ADAPTERS.values()]


def get_model_adapter(engine_id: str) -> ImageTo3DModelAdapter:
    return _ADAPTERS.get(engine_id, _ADAPTERS["depth_mesh"])
