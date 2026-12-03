"""Unit tests for the validated Phase 1 hotspot financial profiles."""

from __future__ import annotations

import pytest

from odrm.core.hotspot_profiles import (
    HOTSPOT_PROFILES,
    get_hotspot_profile,
)

pytestmark = pytest.mark.unit

EXPECTED_PROFILES = {
    "mock-nogiet-001": {"feed_rate": "57.19", "capex": "5500000"},
    "mock-nogiet-002": {"feed_rate": "73.83", "capex": "6500000"},
    "mock-nogiet-003": {"feed_rate": "47.28", "capex": "8500000"},
    "mock-nogiet-004": {"feed_rate": "60.00", "capex": "6000000"},
    "mock-nogiet-005": {"feed_rate": "40.00", "capex": "5000000"},
    "mock-nogiet-006": {"feed_rate": "25.00", "capex": "3500000"},
}

SITE_NAMES = {
    "mock-nogiet-001": "Forcados",
    "mock-nogiet-002": "Bonny",
    "mock-nogiet-003": "Qua Iboe",
    "mock-nogiet-004": "Escravos",
    "mock-nogiet-005": "Brass River",
    "mock-nogiet-006": "Pennington",
}


@pytest.mark.parametrize(("hotspot_id", "expected"), EXPECTED_PROFILES.items())
def test_hotspot_profile_matches_validated_values(
    hotspot_id: str,
    expected: dict[str, str],
) -> None:
    assert get_hotspot_profile(hotspot_id) == expected
    assert HOTSPOT_PROFILES[hotspot_id] == expected


@pytest.mark.parametrize(("hotspot_id", "site_name"), SITE_NAMES.items())
def test_hotspot_profile_is_addressable_by_site_name(
    hotspot_id: str,
    site_name: str,
) -> None:
    assert HOTSPOT_PROFILES[site_name] == EXPECTED_PROFILES[hotspot_id]
    assert get_hotspot_profile(site_name) == EXPECTED_PROFILES[hotspot_id]


def test_hotspot_profile_lookup_is_case_insensitive() -> None:
    assert get_hotspot_profile("forcados") == EXPECTED_PROFILES["mock-nogiet-001"]
    assert get_hotspot_profile("QUA IBOE") == EXPECTED_PROFILES["mock-nogiet-003"]


def test_unknown_hotspot_has_no_profile() -> None:
    assert get_hotspot_profile("unknown-site") is None
