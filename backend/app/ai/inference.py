"""TripoSR inference execution aligned with VAST-AI-Research/TripoSR/run.py."""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Any, Dict

import numpy as np
from PIL import Image

from app.ai.model_loader import inspect_triposr_environment, load_triposr_model
from app.services.mesh_builder import validate_cleanup_and_export_mesh

logger = logging.getLogger(__name__)


def _prepare_triposr_input(preprocessed_rgba_path: Path) -> Image.Image:
    """
    Composite foreground RGBA onto neutral 50% grey (0.5, 0.5, 0.5) as expected by TripoSR run.py.
    """
    rgba = np.array(Image.open(preprocessed_rgba_path).convert("RGBA")).astype(np.float32) / 255.0
    rgb_grey = rgba[:, :, :3] * rgba[:, :, 3:4] + (1.0 - rgba[:, :, 3:4]) * 0.5
    return Image.fromarray((np.clip(rgb_grey, 0.0, 1.0) * 255.0).astype(np.uint8), mode="RGB")


def run_triposr_inference(
    preprocessed_path: Path,
    output_dir: Path,
    model_id: str = "stabilityai/TripoSR",
    mc_resolution: int = 256,
    bake_uv_texture: bool = False,
    texture_resolution: int = 1024,
) -> Dict[str, Any]:
    """
    Execute real TripoSR inference and save GLB, OBJ, STL, and optional baked texture.png.
    Raises RuntimeError on missing dependencies or inference failure.
    """
    env = inspect_triposr_environment()
    if not env["available"]:
        raise RuntimeError(env["notes"])

    import torch
    import trimesh

    output_dir.mkdir(parents=True, exist_ok=True)
    model, device = load_triposr_model(model_id=model_id)
    input_image = _prepare_triposr_input(preprocessed_path)

    triposr_input_path = output_dir / "triposr_input.png"
    input_image.save(triposr_input_path, format="PNG")

    try:
        with torch.no_grad():
            scene_codes = model([input_image], device=device)

        use_baked_texture = bool(bake_uv_texture and env["has_xatlas"])
        meshes = model.extract_mesh(
            scene_codes,
            has_vertex_color=not use_baked_texture,
            resolution=mc_resolution,
        )
        mesh = meshes[0]
    except Exception as exc:
        logger.exception("TripoSR inference failed: %s", exc)
        raise RuntimeError(f"TripoSR inference failed: {exc}") from exc

    glb_path = output_dir / "model.glb"
    obj_path = output_dir / "model.obj"
    stl_path = output_dir / "model.stl"
    texture_path = None
    appearance_mode = "TripoSR marching-cubes vertex colors"

    if use_baked_texture:
        try:
            import xatlas  # type: ignore
            from tsr.bake_texture import bake_texture  # type: ignore

            bake_out = bake_texture(mesh, model, scene_codes[0], texture_resolution)
            tex_img = Image.fromarray((bake_out["colors"] * 255.0).astype(np.uint8)).transpose(
                Image.FLIP_TOP_BOTTOM
            )
            texture_path = output_dir / "texture.png"
            tex_img.save(texture_path, format="PNG")

            xatlas.export(
                str(obj_path),
                mesh.vertices[bake_out["vmapping"]],
                bake_out["indices"],
                bake_out["uvs"],
                mesh.vertex_normals[bake_out["vmapping"]],
            )
            pbr_mat = trimesh.visual.material.PBRMaterial(
                name="TripoSRBakedMaterial",
                baseColorTexture=tex_img,
                doubleSided=True,
            )
            baked_mesh = trimesh.Trimesh(
                vertices=mesh.vertices[bake_out["vmapping"]],
                faces=bake_out["indices"],
                visual=trimesh.visual.TextureVisuals(uv=bake_out["uvs"], material=pbr_mat),
                process=False,
            )
            baked_mesh.export(glb_path, file_type="glb")
            baked_mesh.export(stl_path, file_type="stl")
            mesh = baked_mesh
            appearance_mode = f"TripoSR baked UV texture ({texture_resolution}px)"
        except Exception as exc:
            logger.warning("Texture baking failed (%s); falling back to vertex-colored export.", exc)
            mesh.export(glb_path, file_type="glb")
            mesh.export(obj_path, file_type="obj")
            mesh.export(stl_path, file_type="stl")
    else:
        mesh.export(glb_path, file_type="glb")
        mesh.export(obj_path, file_type="obj")
        mesh.export(stl_path, file_type="stl")

    # Preserve original AI geometry scale while testing watertightness, volume, and normals honestly
    normals_valid = bool(
        len(mesh.face_normals) == len(mesh.faces)
        and np.all(np.isfinite(mesh.face_normals))
        and np.all(np.isfinite(mesh.vertex_normals))
    )
    is_watertight = bool(mesh.is_watertight)
    is_volume = bool(mesh.is_volume) if is_watertight else False
    manufacturing_ready = bool(is_watertight and is_volume and normals_valid and len(mesh.faces) > 0)

    extents = mesh.extents
    return {
        "glb_path": glb_path,
        "obj_path": obj_path,
        "stl_path": stl_path,
        "texture_path": texture_path,
        "appearance_mode": appearance_mode,
        "device": device,
        "vertex_count": int(len(mesh.vertices)),
        "face_count": int(len(mesh.faces)),
        "is_watertight": is_watertight,
        "is_volume": is_volume,
        "normals_valid": normals_valid,
        "manufacturing_ready": manufacturing_ready,
        "dimensions": {
            "width": round(float(extents[0]), 4),
            "height": round(float(extents[1]), 4),
            "depth": round(float(extents[2]), 4),
        },
        "file_sizes_bytes": {
            "glb": glb_path.stat().st_size,
            "obj": obj_path.stat().st_size,
            "stl": stl_path.stat().st_size,
        },
    }
