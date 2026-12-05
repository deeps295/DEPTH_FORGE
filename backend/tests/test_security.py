"""Security audit tests covering rate limits, admin protection, IDOR isolation, XSS validation, headers, and backups."""

import asyncio
import io
import os
import sys
from pathlib import Path

import httpx
from PIL import Image, ImageDraw

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))
os.environ["DEPTHFORGE_STORAGE_DIR"] = str(BACKEND_DIR / "storage_test")

from app.config import settings  # noqa: E402
from main import app  # noqa: E402

settings.supabase_url = ""
settings.supabase_anon_key = ""
settings.supabase_service_role_key = ""


async def _req(method: str, url: str, **kwargs) -> httpx.Response:
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
        return await client.request(method, url, **kwargs)


def _png_bytes() -> bytes:
    img = Image.new("RGB", (128, 128), (248, 250, 252))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([24, 24, 104, 104], radius=12, fill=(15, 23, 42))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_security_headers_and_hidden_errors():
    res = asyncio.run(_req("GET", "/api/health"))
    assert res.status_code == 200
    assert res.headers.get("x-content-type-options") == "nosniff"
    assert res.headers.get("x-frame-options") == "DENY"
    assert "strict-origin" in res.headers.get("referrer-policy", "")
    assert "default-src" in res.headers.get("content-security-policy", "")

    # Validation error must not leak internal stack traces
    bad = asyncio.run(
        _req(
            "POST",
            "/api/feedback",
            json={"name": "A", "email": "not-an-email", "category": "General", "message": "Hello world"},
        )
    )
    assert bad.status_code == 422
    assert "Traceback" not in bad.text


def test_admin_route_protection_and_daily_backup():
    prev_key = settings.depthforge_admin_api_key
    settings.depthforge_admin_api_key = "super-secret-admin-test-key"
    try:
        # Missing admin key -> 403
        unauth = asyncio.run(_req("POST", "/api/maintenance/cleanup"))
        assert unauth.status_code == 403

        # Wrong admin key -> 403
        wrong = asyncio.run(
            _req("POST", "/api/maintenance/backup", headers={"X-Admin-Key": "wrong-key"})
        )
        assert wrong.status_code == 403

        # Valid admin key -> 200 + creates real zip snapshot
        ok = asyncio.run(
            _req(
                "POST",
                "/api/maintenance/backup",
                headers={"X-Admin-Key": "super-secret-admin-test-key"},
            )
        )
        assert ok.status_code == 200
        backup_name = ok.json()["data"]["backup_file"]
        assert backup_name.endswith(".zip")
        assert (settings.storage_path / "backups" / backup_name).exists()
    finally:
        settings.depthforge_admin_api_key = prev_key


def test_login_rate_limiting():
    email = "bruteforce@example.com"
    asyncio.run(_req("POST", "/api/auth/login-rate-limit", json={"email": email, "action": "reset"}))

    for _ in range(settings.depthforge_login_rate_limit):
        r = asyncio.run(_req("POST", "/api/auth/login-rate-limit", json={"email": email, "action": "failure"}))
        assert r.status_code == 200

    blocked = asyncio.run(
        _req("POST", "/api/auth/login-rate-limit", json={"email": email, "action": "failure"})
    )
    assert blocked.status_code == 429
    assert "Retry-After" in blocked.headers

    asyncio.run(_req("POST", "/api/auth/login-rate-limit", json={"email": email, "action": "reset"}))


def test_strict_user_isolation_and_xss_input_validation():
    # Unauthenticated private route requests must return 401
    assert asyncio.run(_req("GET", "/api/projects")).status_code == 401
    assert asyncio.run(_req("GET", "/api/history")).status_code == 401
    assert asyncio.run(_req("GET", "/api/stats")).status_code == 401

    # User A generates a job
    png = _png_bytes()
    gen = asyncio.run(
        _req(
            "POST",
            "/api/generate",
            files={"file": ("sec.png", png, "image/png")},
            data={"title": "User A Secret", "grid_resolution": "64"},
            headers={"X-DepthForge-User-Id": "sec-user-a"},
        )
    )
    assert gen.status_code == 200
    job_id = gen.json()["data"]["job_id"]

    # User B cannot access User A's job or GLB export
    assert (
        asyncio.run(_req("GET", f"/api/generate/{job_id}", headers={"X-DepthForge-User-Id": "sec-user-b"})).status_code
        == 403
    )
    assert (
        asyncio.run(
            _req("GET", f"/api/models/{job_id}/export/glb", headers={"X-DepthForge-User-Id": "sec-user-b"})
        ).status_code
        == 403
    )

    # Reject script injection in project title
    xss = asyncio.run(
        _req(
            "POST",
            "/api/projects",
            json={"job_id": job_id, "title": "<script>alert(1)</script>"},
            headers={"X-DepthForge-User-Id": "sec-user-a"},
        )
    )
    assert xss.status_code == 422
