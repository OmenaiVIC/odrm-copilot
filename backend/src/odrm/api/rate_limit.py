from __future__ import annotations

import math

from fastapi import HTTPException, Request, status

from odrm.auth.models import User
from odrm.core.rate_limit import DemoRateLimiter


def client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        first = forwarded.split(",", 1)[0].strip()
        if first:
            return first
    if request.client is not None and request.client.host:
        return request.client.host
    return "unknown"


def enforce_public_report_rate_limit(request: Request, report_id: str) -> None:
    settings = request.app.state.settings
    if not settings.rate_limit_enabled:
        return

    limiter: DemoRateLimiter | None = getattr(
        request.app.state, "public_report_rate_limiter", None
    )
    if limiter is None:
        return

    retry_after = limiter.check(f"{client_ip(request)}:{report_id}")
    if retry_after is None:
        return

    raise HTTPException(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        detail={
            "code": "RATE_LIMITED",
            "message": "Report download rate limit exceeded. Try again shortly.",
        },
        headers={"Retry-After": str(max(1, math.ceil(retry_after)))},
    )


def enforce_demo_rate_limit(request: Request, user: User) -> None:
    settings = request.app.state.settings
    if not settings.rate_limit_enabled or user.role != "demo_reviewer":
        return

    limiter: DemoRateLimiter | None = getattr(
        request.app.state, "demo_rate_limiter", None
    )
    if limiter is None:
        return

    retry_after = limiter.check(client_ip(request))
    if retry_after is None:
        return

    raise HTTPException(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        detail={
            "code": "RATE_LIMITED",
            "message": "Demo rate limit exceeded. Try again shortly.",
        },
        headers={"Retry-After": str(max(1, math.ceil(retry_after)))},
    )
