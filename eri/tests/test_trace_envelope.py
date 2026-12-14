"""Tests for AgentTraceEnvelope event hashing, chaining, and verification."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

import pytest
from pydantic import ValidationError

from eri.trace_envelope import AgentTraceEnvelope, TraceEvent

EVENT_HASHES = [
    "7fc9bc8f9d2f297c7debb234b52dfdfd4bfab8a733b79f3f24ffe98f86b90571",
    "f086df032264d44b0e88b823dd401920acdb82eae9d6209ce12f649cfb1ebf3f",
    "291d38d5892e3800535ece86c72caa46dec28838952dc5d88946ff36d5a5bf01",
    "cb4b65dae3c9b149a25f83900009feab8cbfe73c8160f22c9d1a04821865370c",
]
CHAIN_HASH = "8e04fd68b10dd86f5e9442ff51b7a491f430a9b82b2b8cc7ff119a621cc4fdf0"
MERKLE_ROOT = "84bf5c62b9942b42c9978958b84a3c6e5f4f80d3c7b2f405f93be42566b85916"
TRACE_SHA256 = "240aa5becf040e7f2b52981dfba81fda07cc70572a3df043aca99267a5c5575b"


def make_events() -> tuple[TraceEvent, ...]:
    return (
        TraceEvent.build(
            sequence=0,
            event_type="prompt",
            occurred_at=datetime(2026, 2, 1, 10, 0, tzinfo=UTC),
            actor="human.operator",
            content={"text": "Screen the flare site for methane conversion."},
        ),
        TraceEvent.build(
            sequence=1,
            event_type="tool_call",
            occurred_at=datetime(2026, 2, 1, 10, 0, 5, tzinfo=UTC),
            actor="agent.odrm",
            content={
                "tool": "flare_screening",
                "input": {"site_id": "NG-DELTA-001"},
            },
        ),
        TraceEvent.build(
            sequence=2,
            event_type="decision",
            occurred_at=datetime(2026, 2, 1, 10, 0, 6, tzinfo=UTC),
            actor="agent.odrm",
            content={"decision": "accept", "reason": "conversion above threshold"},
        ),
        TraceEvent.build(
            sequence=3,
            event_type="output",
            occurred_at=datetime(2026, 2, 1, 10, 0, 7, tzinfo=UTC),
            actor="agent.odrm",
            content={"report_id": "demo-report", "status": "complete"},
        ),
    )


def make_trace() -> AgentTraceEnvelope:
    return AgentTraceEnvelope.build(
        trace_id="trace-climate-flare-screening-001",
        created_at=datetime(2026, 2, 1, 10, 0, 8, tzinfo=UTC),
        producer="odrm-sprint1-reference",
        events=make_events(),
    )


def test_build_computes_expected_event_hashes_chain_merkle_and_trace_hash() -> None:
    trace = make_trace()

    assert [event.event_sha256 for event in trace.events] == EVENT_HASHES
    assert trace.event_chain_hash == CHAIN_HASH
    assert trace.events_merkle_root == MERKLE_ROOT
    assert trace.trace_sha256 == TRACE_SHA256
    assert trace.verify() is True


def test_empty_events_are_rejected() -> None:
    with pytest.raises(ValidationError):
        AgentTraceEnvelope.build(
            trace_id="trace-empty",
            created_at=datetime(2026, 2, 1, 10, 0, 8, tzinfo=UTC),
            producer="test",
            events=(),
        )


def test_non_contiguous_sequences_fail_verification() -> None:
    events = make_events()
    replaced = (
        events[0],
        events[1].model_copy(update={"sequence": 2}),
        events[2],
        events[3],
    )
    trace = AgentTraceEnvelope.build(
        trace_id="trace-bad-sequence",
        created_at=datetime(2026, 2, 1, 10, 0, 8, tzinfo=UTC),
        producer="test",
        events=replaced,
    )

    assert trace.verify() is False


def test_tampered_event_content_fails_verification() -> None:
    trace = make_trace()
    events = list(trace.events)
    events[1] = events[1].model_copy(
        update={"content": {"tool": "other_tool", "input": {}}}
    )
    tampered = trace.model_copy(update={"events": tuple(events)})

    assert tampered.verify() is False


def test_tampered_event_hash_fails_verification() -> None:
    trace = make_trace()
    events = list(trace.events)
    events[0] = events[0].model_copy(update={"event_sha256": "not-hex"})

    assert trace.model_copy(update={"events": tuple(events)}).verify() is False


def test_tampered_chain_hash_fails_verification() -> None:
    assert make_trace().model_copy(update={"event_chain_hash": "0" * 64}).verify() is False


def test_tampered_merkle_root_fails_verification() -> None:
    assert make_trace().model_copy(update={"events_merkle_root": "0" * 64}).verify() is False


def test_tampered_trace_hash_fails_verification() -> None:
    assert make_trace().model_copy(update={"trace_sha256": "0" * 64}).verify() is False


def test_unknown_field_is_rejected() -> None:
    document: dict[str, Any] = make_trace().to_dict()
    document["unexpected"] = True

    with pytest.raises(ValidationError):
        AgentTraceEnvelope.model_validate(document)


def test_round_trip_through_dict_preserves_hashes() -> None:
    trace = make_trace()
    restored = AgentTraceEnvelope.from_dict(trace.to_dict())

    assert restored == trace
    assert restored.verify() is True

def test_event_order_changes_chain_and_root() -> None:
    trace = make_trace()
    events = list(trace.events)
    events[1], events[2] = events[2], events[1]
    swapped = trace.model_copy(update={"events": tuple(events)})

    assert swapped.compute_event_chain_hash() != trace.event_chain_hash
    assert swapped.compute_events_merkle_root() != trace.events_merkle_root
