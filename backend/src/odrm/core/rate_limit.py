from __future__ import annotations

import threading
import time
from collections.abc import Callable
from dataclasses import dataclass


@dataclass
class _Window:
    start: float
    count: int


class DemoRateLimiter:
    """Thread-safe fixed-window rate limiter for demo sessions."""

    def __init__(
        self,
        *,
        limit: int,
        window_seconds: float,
        clock: Callable[[], float] | None = None,
    ) -> None:
        if limit < 1:
            raise ValueError("limit must be at least 1")
        if window_seconds <= 0:
            raise ValueError("window_seconds must be positive")

        self._limit = limit
        self._window_seconds = float(window_seconds)
        self._clock = clock or time.monotonic
        self._windows: dict[str, _Window] = {}
        self._lock = threading.Lock()

    def check(self, key: str) -> float | None:
        """Record a request, returning retry-after seconds when over the limit."""
        now = self._clock()
        with self._lock:
            window = self._windows.get(key)
            if window is None or now - window.start >= self._window_seconds:
                self._windows[key] = _Window(start=now, count=1)
                self._prune(now)
                return None
            if window.count >= self._limit:
                return max(0.0, self._window_seconds - (now - window.start))
            window.count += 1
            return None

    def _prune(self, now: float) -> None:
        if len(self._windows) < 1_024:
            return
        stale = [
            key
            for key, window in self._windows.items()
            if now - window.start >= self._window_seconds
        ]
        for key in stale:
            del self._windows[key]
