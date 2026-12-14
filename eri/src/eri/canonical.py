"""Deterministic JSON encoding for Eri payloads."""

from __future__ import annotations

import json
from typing import Any

VOLATILE_FIELDS = frozenset({"report_id", "generated_at", "timestamp"})


def _strip_volatile(value: Any) -> Any:
    if isinstance(value, dict):
        return {
            key: _strip_volatile(item)
            for key, item in value.items()
            if key not in VOLATILE_FIELDS
        }
    if isinstance(value, list):
        return [_strip_volatile(item) for item in value]
    return value


def canonical_bytes(payload: Any) -> bytes:
    """Encode every field using the canonical JSON profile."""
    return json.dumps(
        payload,
        sort_keys=True,
        separators=(",", ":"),
        ensure_ascii=True,
    ).encode("utf-8")


def canonical_json(payload: Any) -> bytes:
    """Strip volatile fields recursively, then encode canonically."""
    return canonical_bytes(_strip_volatile(payload))
