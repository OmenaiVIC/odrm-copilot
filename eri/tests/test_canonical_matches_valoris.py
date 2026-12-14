"""Byte-compatibility checks for canonical JSON against Valoris constants."""

from __future__ import annotations

import hashlib
import json
from typing import Any

import pytest

from eri.canonical import canonical_bytes, canonical_json

GOLDEN_REPORT: dict[str, Any] = {
    "schema_version": "climate.flare_screening/v1",
    "site": {"site_id": "NG-DELTA-001", "latitude": 5.324, "longitude": 6.441},
    "screening": {
        "ch4_conversion": 0.87,
        "syngas_yield_mol_per_mol_ch4": 2.5,
        "roi_pct": 120.76,
        "payback_years": 0.8281,
    },
    "assumptions": {"capex_usd": 5000000.0, "operating_days_per_year": 330.0},
    "warnings": [],
}

EXPECTED_CANONICAL = (
    b'{"assumptions":{"capex_usd":5000000.0,"operating_days_per_year":330.0},'
    b'"schema_version":"climate.flare_screening/v1",'
    b'"screening":{"ch4_conversion":0.87,"payback_years":0.8281,'
    b'"roi_pct":120.76,"syngas_yield_mol_per_mol_ch4":2.5},'
    b'"site":{"latitude":5.324,"longitude":6.441,"site_id":"NG-DELTA-001"},'
    b'"warnings":[]}'
)

EXPECTED_SHA256 = "7d09ddb1fa9d932935b68cf84b2a6d0b482449737fd9c595d2bb4407a47df6bc"


def test_canonical_bytes_match_valoris_golden_report() -> None:
    assert canonical_bytes(GOLDEN_REPORT) == EXPECTED_CANONICAL
    assert hashlib.sha256(canonical_bytes(GOLDEN_REPORT)).hexdigest() == EXPECTED_SHA256


def test_canonical_json_strips_volatile_fields_recursively() -> None:
    payload = {
        "report_id": "drop-me",
        "generated_at": "2026-01-02T03:04:05Z",
        "timestamp": "drop-me-too",
        "keep": {
            "report_id": "drop-nested",
            "value": 1,
            "timestamp": "drop-nested-too",
        },
        "list": [{"generated_at": "drop-in-list", "value": 2}],
    }

    assert canonical_json(payload) == (
        b'{"keep":{"value":1},"list":[{"value":2}]}'
    )


def test_canonical_json_is_sorted_compact_and_ascii() -> None:
    payload = {"b": 2, "a": 1, "nested": {"d": 4, "c": 3}}

    assert canonical_bytes(payload) == b'{"a":1,"b":2,"nested":{"c":3,"d":4}}'
    assert canonical_json(payload) == b'{"a":1,"b":2,"nested":{"c":3,"d":4}}'


def test_canonical_bytes_preserves_volatile_fields() -> None:
    payload = {"report_id": "r-1", "value": 1}

    assert canonical_bytes(payload) == b'{"report_id":"r-1","value":1}'
    assert canonical_json(payload) == b'{"value":1}'


def test_canonical_rejects_values_json_cannot_encode() -> None:
    with pytest.raises(TypeError):
        json.dumps({"value": {1, 2, 3}})

    with pytest.raises(TypeError):
        canonical_bytes({"value": {1, 2, 3}})
