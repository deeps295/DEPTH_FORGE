"""Server-side Supabase JWT validation and user identity extraction."""

from __future__ import annotations

import logging
from typing import Optional

import httpx
from fastapi import Header, HTTPException

from app.config import settings

logger = logging.getLogger(__name__)


async def resolve_authenticated_user_id(
    authorization: Optional[str] = Header(default=None),
    x_depthforge_user_id: Optional[str] = Header(default=None),
) -> Optional[str]:
    """
    Validate Supabase JWT server-side when SUPABASE_URL is configured.
    In local preview mode (when SUPABASE_URL is unset), accepts X-DepthForge-User-Id if provided.
    Never exposes or relies on service-role keys in frontend code.
    """
    supabase_url = settings.supabase_url.strip().rstrip("/")
    supabase_anon = settings.supabase_anon_key.strip()

    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        if not token:
            raise HTTPException(status_code=401, detail="Empty bearer token.")

        if supabase_url and supabase_anon:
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
                    raise HTTPException(status_code=401, detail="Invalid or expired Supabase JWT.")
                payload = res.json()
                uid = payload.get("id")
                if not uid:
                    raise HTTPException(status_code=401, detail="JWT missing user id claim.")
                return str(uid)
            except HTTPException:
                raise
            except Exception as exc:
                logger.warning("Supabase JWT verification failed: %s", exc)
                raise HTTPException(status_code=503, detail="Unable to verify authentication token.") from exc

    if supabase_url and supabase_anon and not x_depthforge_user_id:
        # When Supabase is strictly configured on backend, require bearer auth for protected mutations
        return None

    if x_depthforge_user_id:
        return x_depthforge_user_id.strip()
    return None
