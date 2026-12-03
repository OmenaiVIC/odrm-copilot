"""Validated financial profiles for the demonstration flare hotspots.

Values are stored as strings because they pre-fill the dashboard's financial
input fields. Parametric cost estimating relationships (CERs) are deferred to
Phase 2; this module only carries the validated Phase 1 constants.
"""

from __future__ import annotations

from typing import TypedDict


class HotspotFinancialProfile(TypedDict):
    """Financial inputs used to pre-fill a screening for a hotspot."""

    feed_rate: str
    capex: str


_FINANCIAL_PROFILES: dict[str, HotspotFinancialProfile] = {
    "mock-nogiet-001": {"feed_rate": "57.19", "capex": "5500000"},
    "mock-nogiet-002": {"feed_rate": "73.83", "capex": "6500000"},
    "mock-nogiet-003": {"feed_rate": "47.28", "capex": "8500000"},
    "mock-nogiet-004": {"feed_rate": "60.00", "capex": "6000000"},
    "mock-nogiet-005": {"feed_rate": "40.00", "capex": "5000000"},
    "mock-nogiet-006": {"feed_rate": "25.00", "capex": "3500000"},
}

_HOTSPOT_ALIASES: dict[str, tuple[str, ...]] = {
    "mock-nogiet-001": ("001", "Forcados", "Forcados Terminal"),
    "mock-nogiet-002": ("002", "Bonny", "Bonny Gas Plant"),
    "mock-nogiet-003": ("003", "Qua Iboe", "Qua Iboe Platform"),
    "mock-nogiet-004": ("004", "Escravos", "Escravos Terminal"),
    "mock-nogiet-005": ("005", "Brass River"),
    "mock-nogiet-006": ("006", "Pennington"),
}

HOTSPOT_PROFILES: dict[str, HotspotFinancialProfile] = {
    **{
        alias: _FINANCIAL_PROFILES[hotspot_id]
        for hotspot_id, aliases in _HOTSPOT_ALIASES.items()
        for alias in aliases
    },
    **_FINANCIAL_PROFILES,
}

# Explicit alias for callers that prefer the longer descriptive name.
HOTSPOT_FINANCIAL_PROFILES = HOTSPOT_PROFILES


def get_hotspot_profile(identifier: str) -> HotspotFinancialProfile | None:
    """Return the validated profile for a hotspot ID, suffix, or site name."""
    profile = HOTSPOT_PROFILES.get(identifier)
    if profile is not None:
        return profile

    normalized = identifier.strip().casefold()
    for key, candidate in HOTSPOT_PROFILES.items():
        if key.strip().casefold() == normalized:
            return candidate
    return None
