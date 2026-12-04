"""Sliding-window in-memory rate limiter for login and expensive API routes."""

from __future__ import annotations

import threading
import time
from collections import defaultdict, deque
from typing import Deque, Dict, Tuple

from fastapi import HTTPException, Request

_LOCK = threading.Lock()
_BUCKETS: Dict[str, Deque[float]] = defaultdict(deque)


def get_client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def check_rate_limit(bucket_key: str, max_requests: int, window_seconds: int) -> Tuple[bool, int]:
    """
    Record an event in bucket_key and return (allowed, retry_after_seconds).
    """
    now = time.time()
    cutoff = now - window_seconds
    with _LOCK:
        dq = _BUCKETS[bucket_key]
        while dq and dq[0] <= cutoff:
            dq.popleft()
        if len(dq) >= max_requests:
            retry_after = max(1, int(dq[0] + window_seconds - now))
            return False, retry_after
        dq.append(now)
        return True, 0


def reset_rate_limit_bucket(bucket_key: str) -> None:
    with _LOCK:
        _BUCKETS.pop(bucket_key, None)


def enforce_rate_limit(request: Request, scope: str, max_requests: int, window_seconds: int) -> None:
    ip = get_client_ip(request)
    allowed, retry_after = check_rate_limit(f"{scope}:{ip}", max_requests, window_seconds)
    if not allowed:
        raise HTTPException(
            status_code=429,
            detail=f"Too many requests. Please wait {retry_after} seconds before trying again.",
            headers={"Retry-After": str(retry_after)},
        )
