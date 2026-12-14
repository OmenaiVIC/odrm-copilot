"""Validate the published OEE v0.1 golden vectors."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import pytest

from eri.envelope import EvidenceEnvelope
from eri.trace_envelope import AgentTraceEnvelope
from eri.verify import verify_document

ERI_ROOT = Path(__file__).resolve().parents[1]
VECTORS_PATH = ERI_ROOT / "spec" / "GOLDEN_VECTORS.json"
SPEC_PATH = ERI_ROOT / "spec" / "OPEN_EVIDENCE_ENVELOPE_v0.1.md"

REPORT_ID = "report-climate-flare-screening-v1"
TRACE_FOUR_ID = "agent-trace-four-events-v1"
TRACE_POLICY_ID = "agent-trace-tool-policy-v1"
EXPECTED_IDS = {REPORT_ID, TRACE_FOUR_ID, TRACE_POLICY_ID}

RETIRED_NAMES = ("ProofLayer", "Talea", "Tabellion", "Chapupu")


@pytest.fixture(scope="module")
def document() -> dict[str, Any]:
    return json.loads(VECTORS_PATH.read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def vector_items(document: dict[str, Any]) -> dict[str, dict[str, Any]]:
    return {item["id"]: item for item in document["vectors"]}


@pytest.fixture(scope="module")
def vectors(vector_items: dict[str, dict[str, Any]]) -> dict[str, dict[str, Any]]:
    return {vector_id: item["envelope"] for vector_id, item in vector_items.items()}


@pytest.fixture(scope="module")
def expected(vector_items: dict[str, dict[str, Any]]) -> dict[str, dict[str, Any]]:
    return {vector_id: item["expected"] for vector_id, item in vector_items.items()}


def test_three_vectors_have_expected_kinds(
    document: dict[str, Any],
    vector_items: dict[str, dict[str, Any]],
    vectors: dict[str, dict[str, Any]],
) -> None:
    assert document["oee_version"] == "0.1"
    assert isinstance(document["generated_at"], str)
    assert document["generated_at"]
    assert len(document["vectors"]) == 3
    assert set(vector_items) == EXPECTED_IDS

    reports = [
        envelope
        for envelope in vectors.values()
        if envelope["payload_type"] == "climate.flare_screening"
    ]
    traces = [
        envelope
        for envelope in vectors.values()
        if envelope["payload_type"] == "agent.trace"
    ]
    assert len(reports) == 1
    assert len(traces) == 2

    for vector_id, item in vector_items.items():
        assert item["expected"], vector_id
        assert item["envelope"]["oee_version"] == "0.1"


def test_trace_shapes_match_the_spec(vectors: dict[str, dict[str, Any]]) -> None:
    four_events = AgentTraceEnvelope.model_validate(vectors[TRACE_FOUR_ID])
    tool_policy = AgentTraceEnvelope.model_validate(vectors[TRACE_POLICY_ID])

    assert [event.event_type for event in four_events.events] == [
        "prompt",
        "decision",
        "tool_call",
        "output",
    ]
    assert [event.event_type for event in tool_policy.events] == [
        "prompt",
        "tool_call",
        "policy_check",
        "output",
    ]


def test_expected_hashes_match_code(
    vectors: dict[str, dict[str, Any]], expected: dict[str, dict[str, Any]]
) -> None:
    report = EvidenceEnvelope.model_validate(vectors[REPORT_ID])
    report_expected = expected[REPORT_ID]
    assert report_expected["payload_sha256"] == report.compute_payload_sha256()
    assert report_expected["envelope_sha256"] == report.compute_envelope_sha256()
    assert report.payload_sha256 == report_expected["payload_sha256"]
    assert report.envelope_sha256 == report_expected["envelope_sha256"]

    for vector_id in (TRACE_FOUR_ID, TRACE_POLICY_ID):
        trace = AgentTraceEnvelope.model_validate(vectors[vector_id])
        trace_expected = expected[vector_id]
        assert trace_expected["event_sha256"] == [
            event.compute_sha256() for event in trace.events
        ]
        assert [event.event_sha256 for event in trace.events] == trace_expected["event_sha256"]
        assert trace_expected["event_chain_hash"] == trace.compute_event_chain_hash()
        assert trace_expected["events_merkle_root"] == trace.compute_events_merkle_root()
        assert trace_expected["trace_sha256"] == trace.compute_trace_sha256()
        assert trace.event_chain_hash == trace_expected["event_chain_hash"]
        assert trace.events_merkle_root == trace_expected["events_merkle_root"]
        assert trace.trace_sha256 == trace_expected["trace_sha256"]


def test_all_vectors_verify(vectors: dict[str, dict[str, Any]]) -> None:
    for vector_id, envelope in vectors.items():
        result = verify_document(envelope)

        assert result.valid is True, f"{vector_id}: {result.reason}"
        subject_id = envelope.get("envelope_id", envelope.get("trace_id"))
        assert result.subject_id == subject_id


def test_tampered_vectors_fail(vectors: dict[str, dict[str, Any]]) -> None:
    report = EvidenceEnvelope.model_validate(vectors[REPORT_ID])
    tampered_report = report.model_copy(
        update={"payload": {**report.payload, "warnings": ["tampered"]}}
    )
    assert tampered_report.verify() is False

    trace = AgentTraceEnvelope.model_validate(vectors[TRACE_FOUR_ID])
    events = list(trace.events)
    events[1] = events[1].model_copy(update={"content": {"decision": "reject"}})
    tampered_trace = trace.model_copy(update={"events": tuple(events)})
    assert tampered_trace.verify() is False

    policy_trace = AgentTraceEnvelope.model_validate(vectors[TRACE_POLICY_ID])
    policy_events = list(policy_trace.events)
    policy_events[2] = policy_events[2].model_copy(
        update={
            "content": {
                "policy": "tool.allowlist",
                "result": "deny",
                "tool": "flare_screening",
            }
        }
    )
    tampered_policy_trace = policy_trace.model_copy(
        update={"events": tuple(policy_events)}
    )
    assert tampered_policy_trace.verify() is False


def test_spec_lists_vectors_and_hashes(
    vectors: dict[str, dict[str, Any]], expected: dict[str, dict[str, Any]]
) -> None:
    spec = SPEC_PATH.read_text(encoding="utf-8")

    for vector_id, envelope in vectors.items():
        assert vector_id in spec
        if envelope["payload_type"] == "agent.trace":
            for field in ("event_chain_hash", "events_merkle_root", "trace_sha256"):
                assert expected[vector_id][field] in spec
        else:
            for field in ("payload_sha256", "envelope_sha256"):
                assert expected[vector_id][field] in spec


def test_vectors_do_not_use_retired_names() -> None:
    vector_text = VECTORS_PATH.read_text(encoding="utf-8")

    for name in RETIRED_NAMES:
        assert name not in vector_text
