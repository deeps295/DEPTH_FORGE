"""HMAC-SHA256 signed URL token helpers for secure timed 3D file delivery."""

from __future__ import annotations

import hashlib
import hmac
import os
import time

_SIGNING_SECRET = os.environ.get("DEPTHFORGE_SIGNING_SECRET", "depthforge-local-dev-signing-key").encode("utf-8")


def create_signed_download_params(resource_id: str, fmt: str = "glb", ttl_seconds: int = 900) -> dict:
    expires = int(time.time()) + ttl_seconds
    payload = f"{resource_id}:{fmt}:{expires}".encode("utf-8")
    sig = hmac.new(_SIGNING_SECRET, payload, hashlib.sha256).hexdigest()
    return {"expires": expires, "sig": sig}


def verify_signed_download_params(resource_id: str, fmt: str, expires: int, sig: str) -> bool:
    if int(time.time()) > int(expires):
        return False
    payload = f"{resource_id}:{fmt}:{expires}".encode("utf-8")
    expected = hmac.new(_SIGNING_SECRET, payload, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, sig)
