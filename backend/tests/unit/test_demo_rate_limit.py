from __future__ import annotations

import pytest

from odrm.core.rate_limit import DemoRateLimiter


class FakeClock:
    def __init__(self, now: float = 1_000.0) -> None:
        self.now = now

    def __call__(self) -> float:
        return self.now


def test_allows_requests_up_to_the_limit() -> None:
    clock = FakeClock()
    limiter = DemoRateLimiter(limit=2, window_seconds=60, clock=clock)

    assert limiter.check("203.0.113.10") is None
    assert limiter.check("203.0.113.10") is None


def test_rejects_request_over_the_limit_with_retry_after() -> None:
    clock = FakeClock()
    limiter = DemoRateLimiter(limit=2, window_seconds=60, clock=clock)
    limiter.check("203.0.113.10")
    limiter.check("203.0.113.10")

    retry_after = limiter.check("203.0.113.10")

    assert retry_after == pytest.approx(60.0)


def test_retry_after_counts_down_within_the_window() -> None:
    clock = FakeClock()
    limiter = DemoRateLimiter(limit=1, window_seconds=60, clock=clock)
    limiter.check("203.0.113.10")

    clock.now += 15.0

    assert limiter.check("203.0.113.10") == pytest.approx(45.0)


def test_window_resets_after_it_elapses() -> None:
    clock = FakeClock()
    limiter = DemoRateLimiter(limit=1, window_seconds=60, clock=clock)
    limiter.check("203.0.113.10")

    clock.now += 60.0

    assert limiter.check("203.0.113.10") is None


def test_limits_are_tracked_per_key() -> None:
    clock = FakeClock()
    limiter = DemoRateLimiter(limit=1, window_seconds=60, clock=clock)
    assert limiter.check("203.0.113.10") is None
    assert limiter.check("203.0.113.11") is None
    assert limiter.check("203.0.113.10") is not None
