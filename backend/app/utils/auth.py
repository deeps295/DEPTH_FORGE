"""Server-side Supabase JWT validation, user isolation, and admin route protection."""

from __future__ import annotations

import hmac
import logging
from typing import Optional

import httpx
from fastapi import Header, HTTPException, Query

from app.config import settings

logger = logging.getLogger(__name__)


async def resolve_authenticated_user_id(
    authorization: Optional[str] = Header(default=None),
    x_depthforge_user_id: Optional[str] = Header(default=None),
    user_id: Optional[str] = Query(default=None),
) -> Optional[str]:
    """
    Validate Supabase JWT server-side when SUPABASE_URL + SUPABASE_ANON_KEY are configured.
    In production or when Supabase is enabled, unsigned headers/query user_ids are ignored.
    """
    supabase_url = settings.supabase_url.strip().rstrip("/")
    supabase_anon = settings.supabase_anon_key.strip()
    supabase_active = bool(supabase_url and supabase_anon)

    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        if not token:
            raise HTTPException(status_code=401, detail="Empty bearer token.")

        if supabase_active:
            try:
                async with httpx.AsyncClient(timeout=8.0) as client:
                    res = await client.get(
                        f"{supabase_url}/auth/v1/user",
                        headers={
                            "Authorization": f"Bearer {token}",
                            "apikey": supabase_anon,
                        },
                    )
                if res.status_code != 200:
                    raise HTTPException(status_code=401, detail="Invalid or expired authentication token.")
                payload = res.json()
                uid = payload.get("id")
                if not uid:
                    raise HTTPException(status_code=401, detail="Authentication token missing user claim.")
                return str(uid)
            except HTTPException:
                raise
            except Exception as exc:
                logger.warning("Supabase JWT verification failed: %s", exc)
                raise HTTPException(status_code=503, detail="Authentication verification unavailable.") from exc

    if supabase_active or settings.is_production:
        return None

    # Local preview mode only (non-production & Supabase unconfigured)
    candidate = x_depthforge_user_id or user_id
    return candidate.strip() if candidate and candidate.strip() else None


def require_user_id(resolved_user_id: Optional[str]) -> str:
    """Enforce that a user identity is present before reading or mutating private data."""
    if not resolved_user_id:
        raise HTTPException(status_code=401, detail="Authentication required to access this resource.")
    return resolved_user_id


def require_admin_access(
    x_admin_key: Optional[str] = Header(default=None),
) -> None:
    """Protect administrative maintenance and backup routes."""
    expected_key = settings.depthforge_admin_api_key.strip()
    if not expected_key:
        raise HTTPException(
            status_code=403,
            detail="Administrative API key is not configured on this server.",
        )
    if not x_admin_key or not hmac.compare_digest(x_admin_key.strip(), expected_key):
        raise HTTPException(status_code=403, detail="Invalid administrative credentials.")
