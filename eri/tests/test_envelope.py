"""Tests for EvidenceEnvelope integrity and validation."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

import pytest
from pydantic import ValidationError

from eri.canonical import canonical_bytes
from eri.envelope import EvidenceEnvelope

PAYLOAD: dict[str, Any] = {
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

PAYLOAD_SHA256 = "7d09ddb1fa9d932935b68cf84b2a6d0b482449737fd9c595d2bb4407a47df6bc"
ENVELOPE_SHA256 = "074b95bf9a057c2e96a3a7241d90d0b4106ef73240067ab6063eca16434cb49d"


def make_envelope() -> EvidenceEnvelope:
    return EvidenceEnvelope.build(
        envelope_id="env-climate-flare-screening-001",
        payload_type="report.climate_flare_screening",
        created_at=datetime(2026, 1, 15, 9, 0, tzinfo=UTC),
        producer="odrm-sprint1-reference",
        payload=PAYLOAD,
        previous_envelope_sha256=None,
    )


def test_build_computes_expected_hashes() -> None:
    envelope = make_envelope()

    assert envelope.payload_sha256 == PAYLOAD_SHA256
    assert envelope.envelope_sha256 == ENVELOPE_SHA256
    assert envelope.verify() is True


def test_unknown_field_is_rejected() -> None:
    document = make_envelope().to_dict()
    document["unexpected"] = True

    with pytest.raises(ValidationError):
        EvidenceEnvelope.model_validate(document)


def test_tampered_payload_fails_verification() -> None:
    envelope = make_envelope()
    tampered = envelope.model_copy(
        update={"payload": {**envelope.payload, "warnings": ["tampered"]}}
    )

    assert tampered.verify() is False


def test_tampered_payload_hash_fails_verification() -> None:
    tampered = make_envelope().model_copy(update={"payload_sha256": "0" * 64})

    assert tampered.verify() is False


def test_tampered_envelope_hash_fails_verification() -> None:
    tampered = make_envelope().model_copy(update={"envelope_sha256": "0" * 64})

    assert tampered.verify() is False


def test_tampered_previous_hash_fails_verification() -> None:
    tampered = make_envelope().model_copy(
        update={"previous_envelope_sha256": "f" * 64}
    )

    assert tampered.verify() is False


def test_round_trip_through_dict_preserves_hashes() -> None:
    envelope = make_envelope()
    restored = EvidenceEnvelope.from_dict(envelope.to_dict())

    assert restored == envelope
    assert restored.verify() is True


def test_canonical_json_matches_dict_encoding() -> None:
    envelope = make_envelope()

    assert envelope.to_canonical_json() == canonical_bytes(envelope.to_dict())


def test_naive_timestamp_is_rejected() -> None:
    with pytest.raises(ValidationError):
        EvidenceEnvelope.build(
            envelope_id="env-naive",
            payload_type="report.test",
            created_at=datetime(2026, 1, 15, 9, 0),
            producer="test",
            payload={"value": 1},
        )
