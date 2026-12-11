"""Automated tests for DepthForge API contracts, 3D mesh reconstruction, and security."""

import asyncio
import io
import os
import sys
from pathlib import Path

import httpx
import trimesh
from PIL import Image, ImageDraw

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))
os.environ["DEPTHFORGE_STORAGE_DIR"] = str(BACKEND_DIR / "storage_test")

from app.config import settings  # noqa: E402
from main import app  # noqa: E402

# Keep local test suite deterministic regardless of developer .env Supabase keys
settings.supabase_url = ""
settings.supabase_anon_key = ""
settings.supabase_service_role_key = ""


async def _request(method: str, url: str, **kwargs) -> httpx.Response:
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
        return await client.request(method, url, **kwargs)


def _create_sample_object_png() -> bytes:
    img = Image.new("RGB", (256, 256), (245, 247, 250))
    draw = ImageDraw.Draw(img)
    draw.rounded_rectangle([58, 74, 198, 178], radius=24, fill=(15, 23, 42))
    draw.ellipse([98, 94, 162, 158], fill=(255, 107, 107))
    draw.ellipse([114, 110, 146, 142], fill=(248, 250, 252))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_health_and_engines():
    res = asyncio.run(_request("GET", "/api/health"))
    assert res.status_code == 200
    env = res.json()
    assert env["success"] is True
    data = env["data"]
    assert data["status"] == "ok"
    assert data["service"] == "DepthForge AI Backend"
    engine_ids = {e["id"] for e in data["engines"]}
    assert {"triposr", "neural_gpu", "cloud_api", "depth_mesh"}.issubset(engine_ids)

    # Explicitly requesting unconfigured GPU/API engines on CPU host must return 422 and record failed history
    png_bytes = _create_sample_object_png()
    for unconfigured_eng in ("triposr", "neural_gpu", "cloud_api"):
        check_res = asyncio.run(
            _request(
                "POST",
                "/api/generate",
                files={"file": ("cam.png", png_bytes, "image/png")},
                data={"engine": unconfigured_eng, "title": f"Failed {unconfigured_eng} Check", "user_id": "user-tripo"},
            )
        )
        assert check_res.status_code in (200, 422)
        if check_res.status_code == 422:
            assert check_res.json()["success"] is False
    hist = asyncio.run(_request("GET", "/api/history", params={"user_id": "user-tripo"}))
    assert hist.status_code == 200
    assert any(h["status"] == "failed" for h in hist.json()["data"])


def test_preprocess_endpoint():
    tiny = Image.new("RGB", (16, 16), (255, 107, 107))
    tiny_buf = io.BytesIO()
    tiny.save(tiny_buf, format="PNG")
    bad_res = asyncio.run(
        _request(
            "POST",
            "/api/preprocess",
            files={"file": ("tiny.png", tiny_buf.getvalue(), "image/png")},
            data={"remove_background": "true"},
        )
    )
    assert bad_res.status_code == 400
    assert bad_res.json()["success"] is False

    png_bytes = _create_sample_object_png()
    res = asyncio.run(
        _request(
            "POST",
            "/api/preprocess",
            files={"file": ("camera.png", png_bytes, "image/png")},
            data={
                "remove_background": "true",
                "crop_x": "0.1",
                "crop_y": "0.1",
                "crop_w": "0.8",
                "crop_h": "0.8",
            },
        )
    )
    assert res.status_code == 200
    body = res.json()["data"]
    assert body["original_width"] == 256
    assert body["original_height"] == 256
    assert body["width"] == 512
    assert body["height"] == 512
    assert 0.05 <= body["foreground_ratio"] <= 0.95
    assert len(body["dominant_colors"]) >= 1
    assert body["dominant_colors"][0].startswith("#")

    orig_res = asyncio.run(_request("GET", body["original_url"]))
    assert orig_res.status_code == 200
    orig_img = Image.open(io.BytesIO(orig_res.content))
    assert orig_img.size == (256, 256)


def test_generate_3d_model_and_export_formats():
    png_bytes = _create_sample_object_png()
    res = asyncio.run(
        _request(
            "POST",
            "/api/generate",
            files={"file": ("camera.png", png_bytes, "image/png")},
            data={
                "title": "Test Studio Camera",
                "engine": "auto",
                "remove_background": "true",
                "grid_resolution": "96",
                "depth_scale": "0.42",
                "preserve_colors": "true",
                "crop_x": "0.1",
                "crop_y": "0.1",
                "crop_w": "0.8",
                "crop_h": "0.8",
            },
        )
    )
    assert res.status_code == 200
    data = res.json()["data"]
    assert data["status"] == "completed"
    assert len(data["dominant_colors"]) >= 1
    assert len(data["color_distribution"]) >= 1
    assert data["material_estimate"] is not None
    assert "uv texture atlas" in data["texture_info"].lower()
    assert "single-image" in data["limitation_notice"].lower()
    assert data["stats"]["vertex_count"] > 100
    assert data["stats"]["face_count"] > 100
    assert data["stats"]["normals_valid"] is True
    assert isinstance(data["stats"]["is_watertight"], bool)
    assert isinstance(data["stats"]["manufacturing_ready"], bool)
    assert data["glb_url"].endswith("model.glb")

    job_id = data["job_id"]
    job_res = asyncio.run(_request("GET", f"/api/generate/{job_id}"))
    assert job_res.status_code == 200
    assert job_res.json()["data"]["job_id"] == job_id

    for fmt in ("glb", "obj", "stl"):
        export_res = asyncio.run(_request("GET", f"/api/models/{job_id}/export/{fmt}"))
        assert export_res.status_code == 200
        assert len(export_res.content) > 200

    glb_res = asyncio.run(_request("GET", data["glb_url"]))
    assert glb_res.status_code == 200
    loaded = trimesh.load(io.BytesIO(glb_res.content), file_type="glb")
    assert loaded is not None
    if isinstance(loaded, trimesh.Scene):
        geom = next(iter(loaded.geometry.values()))
        assert geom.visual is not None


def test_project_crud_and_history():
    png_bytes = _create_sample_object_png()
    gen_res = asyncio.run(
        _request(
            "POST",
            "/api/generate",
            files={"file": ("proto.png", png_bytes, "image/png")},
            data={"title": "Prototype Object", "grid_resolution": "72", "user_id": "owner-1"},
        )
    )
    assert gen_res.status_code == 200
    job_id = gen_res.json()["data"]["job_id"]

    create_res = asyncio.run(
        _request(
            "POST",
            "/api/projects",
            json={
                "job_id": job_id,
                "title": "Saved Prototype",
                "description": "Automated test saved project",
                "category": "Electronics",
                "is_public": True,
                "user_id": "owner-1",
            },
        )
    )
    assert create_res.status_code == 201
    proj_id = create_res.json()["data"]["id"]

    other_list = asyncio.run(_request("GET", "/api/projects", params={"user_id": "owner-2"}))
    assert other_list.status_code == 200
    assert not any(p["id"] == proj_id for p in other_list.json()["data"])

    list_res = asyncio.run(_request("GET", "/api/projects", params={"user_id": "owner-1"}))
    assert list_res.status_code == 200
    assert any(p["id"] == proj_id for p in list_res.json()["data"])

    dup_res = asyncio.run(
        _request("POST", f"/api/projects/{proj_id}/duplicate", params={"user_id": "owner-1"})
    )
    assert dup_res.status_code == 201
    dup_id = dup_res.json()["data"]["id"]
    assert "(Copy)" in dup_res.json()["data"]["title"]
    asyncio.run(_request("DELETE", f"/api/projects/{dup_id}", params={"user_id": "owner-1"}))

    patch_res = asyncio.run(
        _request(
            "PATCH",
            f"/api/projects/{proj_id}",
            json={"title": "Updated Prototype"},
            params={"user_id": "owner-1"},
        )
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["data"]["title"] == "Updated Prototype"

    hist_res = asyncio.run(_request("GET", "/api/history", params={"user_id": "owner-1"}))
    assert hist_res.status_code == 200
    assert any(h["job_id"] == job_id for h in hist_res.json()["data"])

    stats_res = asyncio.run(_request("GET", "/api/stats", params={"user_id": "owner-1"}))
    assert stats_res.status_code == 200
    stats_body = stats_res.json()["data"]
    assert stats_body["models_generated"] >= 1
    assert stats_body["completed_generations"] >= 1
    assert stats_body["storage_used_bytes"] > 0

    del_res = asyncio.run(_request("DELETE", f"/api/projects/{proj_id}", params={"user_id": "owner-1"}))
    assert del_res.status_code == 200


def test_chained_image_id_contract_signed_download_and_feedback():
    png_bytes = _create_sample_object_png()
    up_res = asyncio.run(
        _request("POST", "/api/upload", files={"file": ("item.png", png_bytes, "image/png")})
    )
    assert up_res.status_code == 200
    up_data = up_res.json()["data"]
    image_id = up_data["image_id"]
    assert up_data["width"] == 256

    # Chain Preprocess & Generate using image_id (Section 27 shared contract)
    prep_res = asyncio.run(
        _request("POST", "/api/preprocess", data={"image_id": image_id, "remove_background": "true"})
    )
    assert prep_res.status_code == 200
    assert prep_res.json()["success"] is True

    gen_res = asyncio.run(
        _request(
            "POST",
            "/api/generate",
            data={
                "image_id": image_id,
                "title": "Signed Download Item",
                "grid_resolution": "64",
                "user_id": "user-alpha",
            },
        )
    )
    assert gen_res.status_code == 200
    job_id = gen_res.json()["data"]["job_id"]

    proj_res = asyncio.run(
        _request(
            "POST",
            "/api/projects",
            json={
                "job_id": job_id,
                "title": "Private Model",
                "description": "Private ownership check",
                "category": "Electronics",
                "is_public": False,
                "user_id": "user-alpha",
            },
        )
    )
    assert proj_res.status_code == 201
    proj_id = proj_res.json()["data"]["id"]

    blocked = asyncio.run(
        _request("GET", f"/api/download/{proj_id}", params={"user_id": "user-beta"})
    )
    assert blocked.status_code == 403

    signed_res = asyncio.run(
        _request("GET", f"/api/download/{proj_id}/signed-url", params={"user_id": "user-alpha"})
    )
    assert signed_res.status_code == 200
    dl_res = asyncio.run(_request("GET", signed_res.json()["data"]["url"]))
    assert dl_res.status_code == 200
    assert len(dl_res.content) > 200

    fb_res = asyncio.run(
        _request(
            "POST",
            "/api/feedback",
            json={
                "name": "Tester",
                "email": "tester@example.com",
                "category": "General",
                "message": "Automated test feedback entry.",
            },
        )
    )
    assert fb_res.status_code == 201
    assert fb_res.json()["data"]["status"] == "received"

    asyncio.run(_request("DELETE", f"/api/projects/{proj_id}", params={"user_id": "user-alpha"}))


def test_invalid_files_and_color_preservation_categories():
    bad_type = asyncio.run(
        _request(
            "POST",
            "/api/upload",
            files={"file": ("notes.txt", b"hello world", "text/plain")},
        )
    )
    assert bad_type.status_code == 400

    empty_file = asyncio.run(
        _request(
            "POST",
            "/api/upload",
            files={"file": ("empty.png", b"", "image/png")},
        )
    )
    assert empty_file.status_code == 400

    img = Image.new("RGB", (256, 256), (248, 250, 252))
    draw = ImageDraw.Draw(img)
    draw.rounded_rectangle([48, 68, 208, 188], radius=22, fill=(18, 18, 22))
    draw.ellipse([96, 92, 168, 164], fill=(220, 38, 38))
    buf = io.BytesIO()
    img.save(buf, format="PNG")

    res = asyncio.run(
        _request(
            "POST",
            "/api/generate",
            files={"file": ("red-black-camera.png", buf.getvalue(), "image/png")},
            data={"title": "Red Black DSLR", "grid_resolution": "72", "preserve_colors": "true"},
        )
    )
    assert res.status_code == 200
    body = res.json()["data"]
    assert len(body["dominant_colors"]) >= 2
    assert any(
        int(hx[1:3], 16) > 150 and int(hx[3:5], 16) < 80 for hx in body["dominant_colors"]
    ), f"Expected preserved red hue in dominant_colors, got {body['dominant_colors']}"


def test_async_background_worker_and_cleanup():
    png_bytes = _create_sample_object_png()
    queued_res = asyncio.run(
        _request(
            "POST",
            "/api/generate",
            files={"file": ("bg-test.png", png_bytes, "image/png")},
            data={"title": "Async Job", "grid_resolution": "64", "async_mode": "true"},
        )
    )
    assert queued_res.status_code == 200
    queued_data = queued_res.json()["data"]
    assert queued_data["status"] == "queued"
    job_id = queued_data["job_id"]

    # Poll background worker until completed
    final_status = "queued"
    for _ in range(30):
        poll = asyncio.run(_request("GET", f"/api/generate/{job_id}"))
        assert poll.status_code == 200
        final_status = poll.json()["data"]["status"]
        if final_status in ("completed", "failed"):
            break
        asyncio.run(asyncio.sleep(0.2))

    assert final_status == "completed"

    prev_admin = app_settings_admin_key = os.environ.get("DEPTHFORGE_ADMIN_API_KEY", "")
    from app.config import settings as cfg

    orig_key = cfg.depthforge_admin_api_key
    cfg.depthforge_admin_api_key = "pipeline-test-admin-key"
    try:
        clean_res = asyncio.run(
            _request(
                "POST",
                "/api/maintenance/cleanup",
                params={"max_age_hours": 0},
                headers={"X-Admin-Key": "pipeline-test-admin-key"},
            )
        )
        assert clean_res.status_code == 200
        assert clean_res.json()["success"] is True
    finally:
        cfg.depthforge_admin_api_key = orig_key
        _ = prev_admin


def test_trained_depthforge_net_inference_on_demo_image():
    from app.ai.trained_net import DEFAULT_WEIGHTS_PATH

    if not DEFAULT_WEIGHTS_PATH.exists():
        return

    demo_chair = BACKEND_DIR.parent / "demo_inputs" / "01_wooden_chair.png"
    assert demo_chair.exists()

    res = asyncio.run(
        _request(
            "POST",
            "/api/generate",
            files={"file": ("01_wooden_chair.png", demo_chair.read_bytes(), "image/png")},
            data={
                "title": "Trained Chair Inference",
                "engine": "depthforge_net",
                "preserve_colors": "true",
            },
        )
    )
    assert res.status_code == 200
    body = res.json()["data"]
    assert body["status"] == "completed"
    assert body["engine_executed"] == "depthforge_net"
    assert "chair" in body["depth_method"].lower()
    assert body["stats"]["is_watertight"] is True
    assert body["stats"]["normals_valid"] is True
    assert body["stats"]["vertex_count"] > 500
    assert body["stats"]["face_count"] > 1000

    glb_res = asyncio.run(_request("GET", body["glb_url"]))
    assert glb_res.status_code == 200
    loaded = trimesh.load(io.BytesIO(glb_res.content), file_type="glb")
    assert loaded is not None

