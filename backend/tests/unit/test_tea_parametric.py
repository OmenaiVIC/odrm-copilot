from __future__ import annotations

import math

import pytest

from odrm.domain.tea import (
    DEFAULT_BASE_CAPACITY_KMOL_PER_H,
    DEFAULT_BASE_CAPEX_USD,
    MOLAR_VOLUME_NM3_PER_KMOL,
    TeaInputError,
    estimate_capex_usd,
    estimate_ch4_feed_kmol_per_h,
    resolve_tea_economics,
)


def test_feed_rate_converts_normal_volume_and_methane_fraction() -> None:
    feed = estimate_ch4_feed_kmol_per_h(1000.0, 0.5)

    assert feed == pytest.approx(500.0 / MOLAR_VOLUME_NM3_PER_KMOL)


def test_feed_rate_scales_linearly_with_concentration() -> None:
    low = estimate_ch4_feed_kmol_per_h(1000.0, 0.4)
    high = estimate_ch4_feed_kmol_per_h(1000.0, 0.8)

    assert high == pytest.approx(low * 2.0)


def test_capex_at_reference_capacity_equals_base_capex() -> None:
    capex = estimate_capex_usd(DEFAULT_BASE_CAPACITY_KMOL_PER_H)

    assert capex == pytest.approx(DEFAULT_BASE_CAPEX_USD)


def test_capex_uses_six_tenths_rule_and_location_factor() -> None:
    capex = estimate_capex_usd(100.0, location_factor=1.2)

    assert capex == pytest.approx(DEFAULT_BASE_CAPEX_USD * (2.0**0.6) * 1.2)


@pytest.mark.parametrize(
    ("flare_volume", "concentration"),
    [
        (0.0, 0.5),
        (-1.0, 0.5),
        (1000.0, 0.0),
        (1000.0, 1.1),
        (math.nan, 0.5),
        (1000.0, math.inf),
    ],
)
def test_feed_rate_rejects_invalid_inputs(flare_volume: float, concentration: float) -> None:
    with pytest.raises(TeaInputError):
        estimate_ch4_feed_kmol_per_h(flare_volume, concentration)


@pytest.mark.parametrize(
    ("capacity", "location_factor"),
    [
        (0.0, 1.0),
        (-1.0, 1.0),
        (50.0, 0.0),
        (50.0, 10.1),
        (math.nan, 1.0),
        (50.0, math.inf),
    ],
)
def test_capex_rejects_invalid_inputs(capacity: float, location_factor: float) -> None:
    with pytest.raises(TeaInputError):
        estimate_capex_usd(capacity, location_factor)


def test_resolver_prefers_physics_inputs_over_manual_overrides() -> None:
    feed, capex = resolve_tea_economics(
        ch4_feed_kmol_per_h=100.0,
        capex_usd=9_000_000.0,
        flare_volume_nm3_per_h=1000.0,
        methane_concentration=0.5,
        capacity_kmol_per_h=50.0,
        location_factor=1.0,
    )

    assert feed == pytest.approx(500.0 / MOLAR_VOLUME_NM3_PER_KMOL)
    assert capex == pytest.approx(DEFAULT_BASE_CAPEX_USD)


def test_resolver_falls_back_to_manual_values() -> None:
    feed, capex = resolve_tea_economics(
        ch4_feed_kmol_per_h=100.0,
        capex_usd=5_000_000.0,
    )

    assert feed == 100.0
    assert capex == 5_000_000.0


def test_resolver_supports_mixed_manual_and_physics_sources() -> None:
    feed, capex = resolve_tea_economics(
        ch4_feed_kmol_per_h=100.0,
        capex_usd=None,
        capacity_kmol_per_h=50.0,
    )

    assert feed == 100.0
    assert capex == pytest.approx(DEFAULT_BASE_CAPEX_USD)

    feed, capex = resolve_tea_economics(
        ch4_feed_kmol_per_h=None,
        capex_usd=9_000_000.0,
        flare_volume_nm3_per_h=1000.0,
        methane_concentration=0.5,
    )

    assert feed == pytest.approx(500.0 / MOLAR_VOLUME_NM3_PER_KMOL)
    assert capex == 9_000_000.0


def test_resolver_requires_complete_physics_pair() -> None:
    with pytest.raises(TeaInputError):
        resolve_tea_economics(
            ch4_feed_kmol_per_h=100.0,
            capex_usd=5_000_000.0,
            flare_volume_nm3_per_h=1000.0,
        )


def test_resolver_requires_feed_and_capex_sources() -> None:
    with pytest.raises(TeaInputError):
        resolve_tea_economics(ch4_feed_kmol_per_h=None, capex_usd=5_000_000.0)
    with pytest.raises(TeaInputError):
        resolve_tea_economics(ch4_feed_kmol_per_h=100.0, capex_usd=None)
