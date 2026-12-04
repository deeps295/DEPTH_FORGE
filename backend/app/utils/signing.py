"""HMAC-SHA256 signed URL token helpers for secure timed 3D file delivery."""

from __future__ import annotations

import hashlib
import hmac
import secrets
import time

from app.config import settings

# Never hardcode a predictable signing secret; generate a fresh ephemeral secret if unset.
_EPHEMERAL_SECRET = secrets.token_bytes(32)


def _get_signing_key() -> bytes:
    configured = settings.depthforge_signing_secret.strip()
    if configured:
        return configured.encode("utf-8")
    if settings.is_production:
        raise RuntimeError("DEPTHFORGE_SIGNING_SECRET must be set in production.")
    return _EPHEMERAL_SECRET


def create_signed_download_params(resource_id: str, fmt: str = "glb", ttl_seconds: int = 900) -> dict:
    expires = int(time.time()) + ttl_seconds
    payload = f"{resource_id}:{fmt}:{expires}".encode("utf-8")
    sig = hmac.new(_get_signing_key(), payload, hashlib.sha256).hexdigest()
    return {"expires": expires, "sig": sig}


def verify_signed_download_params(resource_id: str, fmt: str, expires: int, sig: str) -> bool:
    if int(time.time()) > int(expires):
        return False
    payload = f"{resource_id}:{fmt}:{expires}".encode("utf-8")
    expected = hmac.new(_get_signing_key(), payload, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, sig)
