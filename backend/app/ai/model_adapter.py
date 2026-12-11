"""Pluggable Image-to-3D model adapter interface so engines can be swapped cleanly."""

from __future__ import annotations

import base64
import io
import time
from abc import ABC, abstractmethod
from pathlib import Path
from typing import Any, Dict, List
from urllib.parse import urlparse

import httpx
import numpy as np
import trimesh

from app.ai.inference import run_triposr_inference
from app.ai.model_loader import inspect_triposr_environment
from app.ai.trained_inference import run_trained_depthforge_inference
from app.ai.trained_net import inspect_depthforge_net_status
from app.config import settings
from app.services.depth_estimator import estimate_depth, neural_depth_available
from app.services.mesh_builder import build_3d_mesh_from_depth


def _export_remote_glb_result(
    glb_bytes: bytes,
    output_dir: Path,
    prep: Dict[str, Any],
    engine_executed: str,
    depth_method: str,
    texture_info: str,
) -> Dict[str, Any]:
    """Load, validate, center-normalize, and export GLB/OBJ/STL from a neural 3D model output."""
    output_dir.mkdir(parents=True, exist_ok=True)
    loaded = trimesh.load(io.BytesIO(glb_bytes), file_type="glb")
    if isinstance(loaded, trimesh.Scene):
        geoms = [g for g in loaded.geometry.values() if isinstance(g, trimesh.Trimesh) and len(g.faces) > 0]
        if not geoms:
            raise ValueError("Remote neural 3D model returned an empty scene.")
        combined = trimesh.util.concatenate(geoms) if len(geoms) > 1 else geoms[0].copy()
        bounds = loaded.bounds
        center = (bounds[0] + bounds[1]) * 0.5
        extents = bounds[1] - bounds[0]
        max_extent = float(np.max(extents)) if np.max(extents) > 1e-6 else 1.0
        scale = 2.0 / max_extent
        loaded.apply_translation(-center)
        loaded.apply_scale(scale)
        combined.apply_translation(-center)
        combined.apply_scale(scale)
        glb_path = output_dir / "model.glb"
        loaded.export(glb_path, file_type="glb")
    elif isinstance(loaded, trimesh.Trimesh):
        combined = loaded
        bounds = combined.bounds
        center = (bounds[0] + bounds[1]) * 0.5
        max_extent = float(np.max(combined.extents)) if np.max(combined.extents) > 1e-6 else 1.0
        combined.apply_translation(-center)
        combined.apply_scale(2.0 / max_extent)
        combined.fix_normals()
        glb_path = output_dir / "model.glb"
        combined.export(glb_path, file_type="glb")
    else:
        raise ValueError("Unsupported 3D asset payload returned by remote engine.")

    obj_path = output_dir / "model.obj"
    stl_path = output_dir / "model.stl"
    combined.export(obj_path, file_type="obj")
    combined.export(stl_path, file_type="stl")

    # Generate visual depth reference preview alongside full-3D model
    _, _, _ = estimate_depth(prep["rgba"], prep["mask"], output_dir, prefer_neural=False)
    is_wt = bool(combined.is_watertight)
    final_ext = combined.extents
    normals_ok = bool(
        len(combined.face_normals) == len(combined.faces) and np.all(np.isfinite(combined.face_normals))
    )
    return {
        "glb_path": glb_path,
        "obj_path": obj_path,
        "stl_path": stl_path,
        "vertex_count": int(len(combined.vertices)),
        "face_count": int(len(combined.faces)),
        "is_watertight": is_wt,
        "is_volume": bool(combined.is_volume) if is_wt else False,
        "normals_valid": normals_ok,
        "manufacturing_ready": bool(is_wt and combined.is_volume and normals_ok),
        "dimensions": {
            "width": round(float(final_ext[0]), 4),
            "height": round(float(final_ext[1]), 4),
            "depth": round(float(final_ext[2]), 4),
        },
        "file_sizes_bytes": {
            "glb": glb_path.stat().st_size,
            "obj": obj_path.stat().st_size,
            "stl": stl_path.stat().st_size,
        },
        "engine_executed": engine_executed,
        "depth_method": depth_method,
        "texture_info": texture_info,
    }


def _fetch_remote_glb(endpoint_url: str, image_path: Path, api_key: str = "") -> bytes:
    """Send preprocessed RGBA cutout to a GPU inference server and retrieve binary GLB output."""
    headers: Dict[str, str] = {}
    if api_key.strip():
        headers["Authorization"] = f"Bearer {api_key.strip()}"

    with httpx.Client(timeout=180.0, follow_redirects=True) as client:
        with open(image_path, "rb") as fh:
            resp = client.post(
                endpoint_url.strip(),
                headers=headers,
                files={"file": (image_path.name, fh, "image/png")},
            )
        resp.raise_for_status()
        ctype = resp.headers.get("content-type", "").lower()
        if "application/json" in ctype:
            payload = resp.json()
            data = payload.get("data") if isinstance(payload.get("data"), dict) else payload
            glb_url = data.get("glb_url") or data.get("model_url") or data.get("url")
            if not glb_url or not isinstance(glb_url, str):
                raise ValueError("Remote GPU server did not return a GLB download URL.")
            if glb_url.startswith("/"):
                parsed = urlparse(endpoint_url.strip())
                glb_url = f"{parsed.scheme}://{parsed.netloc}{glb_url}"
            dl = client.get(glb_url, headers=headers)
            dl.raise_for_status()
            return dl.content
        if len(resp.content) < 64:
            raise ValueError("Remote GPU server returned an empty model payload.")
        return resp.content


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
        env = inspect_triposr_environment()
        remote_url = settings.triposr_remote_url.strip()
        if not env["available"] and remote_url:
            return {
                **env,
                "available": True,
                "device": "remote_gpu",
                "notes": "TripoSR connected via configured remote GPU inference server.",
            }
        return env

    def reconstruct(
        self,
        prep: Dict[str, Any],
        output_dir: Path,
        options: Dict[str, Any],
    ) -> Dict[str, Any]:
        env = inspect_triposr_environment()
        remote_url = settings.triposr_remote_url.strip()
        if not env["available"] and remote_url:
            glb_bytes = _fetch_remote_glb(
                remote_url,
                prep["preprocessed_path"],
                settings.triposr_remote_api_key,
            )
            return _export_remote_glb_result(
                glb_bytes=glb_bytes,
                output_dir=output_dir,
                prep=prep,
                engine_executed="triposr_remote_gpu",
                depth_method="triposr_implicit_triplane",
                texture_info="Full 360° TripoSR neural mesh + PBR export",
            )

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
        _, _, _ = estimate_depth(prep["rgba"], prep["mask"], output_dir, prefer_neural=False)
        res["engine_executed"] = "triposr"
        res["depth_method"] = "triposr_implicit_triplane"
        res["texture_info"] = res["appearance_mode"]
        return res


class RemoteNeuralGPUAdapter(ImageTo3DModelAdapter):
    engine_id = "neural_gpu"
    display_name = "Neural 3D GPU (TRELLIS / Hunyuan3D-2)"

    def status(self) -> Dict[str, Any]:
        url = settings.cloud_gpu_3d_url.strip()
        available = bool(url)
        return {
            "id": self.engine_id,
            "name": self.display_name,
            "available": available,
            "device": "remote_gpu" if available else "unavailable",
            "notes": (
                "Connected to remote TRELLIS / Hunyuan3D-2 GPU inference server."
                if available
                else "Set CLOUD_GPU_3D_URL in backend/.env to run TRELLIS or Hunyuan3D-2 on a cloud GPU."
            ),
        }

    def reconstruct(
        self,
        prep: Dict[str, Any],
        output_dir: Path,
        options: Dict[str, Any],
    ) -> Dict[str, Any]:
        url = settings.cloud_gpu_3d_url.strip()
        if not url:
            raise RuntimeError("CLOUD_GPU_3D_URL is not configured.")
        glb_bytes = _fetch_remote_glb(url, prep["preprocessed_path"], settings.cloud_gpu_api_key)
        return _export_remote_glb_result(
            glb_bytes=glb_bytes,
            output_dir=output_dir,
            prep=prep,
            engine_executed="neural_gpu_remote",
            depth_method="neural_3d_diffusion_slat",
            texture_info="Full 360° high-resolution UV texture + PBR material",
        )


class Cloud3DAPIAdapter(ImageTo3DModelAdapter):
    engine_id = "cloud_api"
    display_name = "Cloud 3D API (Tripo / Meshy / fal)"

    def status(self) -> Dict[str, Any]:
        provider = settings.cloud_3d_api_provider.strip().lower()
        has_key = bool(settings.cloud_3d_api_key.strip())
        valid_provider = provider in {"tripo", "meshy", "fal"}
        available = has_key and valid_provider
        return {
            "id": self.engine_id,
            "name": self.display_name,
            "available": available,
            "device": provider if available else "unavailable",
            "notes": (
                f"Connected to {provider.upper()} hosted Cloud 3D generation API."
                if available
                else "Set CLOUD_3D_API_PROVIDER (tripo | meshy | fal) and CLOUD_3D_API_KEY in backend/.env."
            ),
        }

    def reconstruct(
        self,
        prep: Dict[str, Any],
        output_dir: Path,
        options: Dict[str, Any],
    ) -> Dict[str, Any]:
        provider = settings.cloud_3d_api_provider.strip().lower()
        api_key = settings.cloud_3d_api_key.strip()
        if not api_key or provider not in {"tripo", "meshy", "fal"}:
            raise RuntimeError("Cloud 3D API provider or key is not configured.")

        img_path: Path = prep["preprocessed_path"]
        img_bytes = img_path.read_bytes()
        data_uri = "data:image/png;base64," + base64.b64encode(img_bytes).decode("ascii")

        with httpx.Client(timeout=180.0, follow_redirects=True) as client:
            if provider == "fal":
                model_slug = settings.cloud_3d_api_model.strip() or "fal-ai/trellis"
                res = client.post(
                    f"https://fal.run/{model_slug}",
                    headers={"Authorization": f"Key {api_key}", "Content-Type": "application/json"},
                    json={"image_url": data_uri},
                )
                res.raise_for_status()
                body = res.json()
                mesh_obj = body.get("model_mesh") or body.get("mesh") or {}
                glb_url = mesh_obj.get("url") if isinstance(mesh_obj, dict) else body.get("glb_url")
                if not glb_url:
                    raise ValueError("Cloud 3D API did not return a GLB mesh URL.")
                glb_bytes = client.get(glb_url).content
            elif provider == "tripo":
                headers = {"Authorization": f"Bearer {api_key}"}
                up = client.post(
                    "https://api.tripo3d.ai/v2/openapi/upload",
                    headers=headers,
                    files={"file": (img_path.name, img_bytes, "image/png")},
                )
                up.raise_for_status()
                image_token = up.json()["data"]["image_token"]
                task_res = client.post(
                    "https://api.tripo3d.ai/v2/openapi/task",
                    headers={**headers, "Content-Type": "application/json"},
                    json={"type": "image_to_model", "file": {"type": "png", "file_token": image_token}},
                )
                task_res.raise_for_status()
                task_id = task_res.json()["data"]["task_id"]
                glb_url = ""
                for _ in range(60):
                    poll = client.get(f"https://api.tripo3d.ai/v2/openapi/task/{task_id}", headers=headers)
                    poll.raise_for_status()
                    tdata = poll.json()["data"]
                    if tdata.get("status") == "success":
                        out = tdata.get("output") or {}
                        glb_url = out.get("pbr_model") or out.get("model") or out.get("base_model") or ""
                        break
                    if tdata.get("status") in {"failed", "cancelled"}:
                        raise RuntimeError("Tripo Cloud API generation task failed.")
                    time.sleep(2.0)
                if not glb_url:
                    raise TimeoutError("Tripo Cloud API timed out waiting for 3D generation.")
                glb_bytes = client.get(glb_url).content
            else:  # meshy
                headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
                task_res = client.post(
                    "https://api.meshy.ai/openapi/v1/image-to-3d",
                    headers=headers,
                    json={"image_url": data_uri, "enable_pbr": True},
                )
                task_res.raise_for_status()
                task_id = task_res.json()["result"]
                glb_url = ""
                for _ in range(60):
                    poll = client.get(f"https://api.meshy.ai/openapi/v1/image-to-3d/{task_id}", headers=headers)
                    poll.raise_for_status()
                    pdata = poll.json()
                    if pdata.get("status") == "SUCCEEDED":
                        glb_url = (pdata.get("model_urls") or {}).get("glb", "")
                        break
                    if pdata.get("status") in {"FAILED", "EXPIRED"}:
                        raise RuntimeError("Meshy Cloud API generation task failed.")
                    time.sleep(2.5)
                if not glb_url:
                    raise TimeoutError("Meshy Cloud API timed out waiting for 3D generation.")
                glb_bytes = client.get(glb_url).content

        return _export_remote_glb_result(
            glb_bytes=glb_bytes,
            output_dir=output_dir,
            prep=prep,
            engine_executed=f"cloud_api_{provider}",
            depth_method=f"cloud_3d_{provider}",
            texture_info="Full 360° Cloud PBR textured GLB mesh",
        )


class TrainedDepthForgeAdapter(ImageTo3DModelAdapter):
    engine_id = "depthforge_net"
    display_name = "DepthForge-3D Net (Trained Neural Model)"

    def status(self) -> Dict[str, Any]:
        return inspect_depthforge_net_status()

    def reconstruct(
        self,
        prep: Dict[str, Any],
        output_dir: Path,
        options: Dict[str, Any],
    ) -> Dict[str, Any]:
        return run_trained_depthforge_inference(prep=prep, output_dir=output_dir, options=options)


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
    "neural_gpu": RemoteNeuralGPUAdapter(),
    "cloud_api": Cloud3DAPIAdapter(),
    "depthforge_net": TrainedDepthForgeAdapter(),
    "depth_mesh": DepthToMeshAdapter(),
}


def list_model_adapters() -> List[Dict[str, Any]]:
    return [adapter.status() for adapter in _ADAPTERS.values()]


def get_model_adapter(engine_id: str) -> ImageTo3DModelAdapter:
    return _ADAPTERS.get(engine_id, _ADAPTERS["depth_mesh"])
