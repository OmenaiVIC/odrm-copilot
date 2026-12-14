"""Hash-chained agent trace envelopes."""

from __future__ import annotations

import hashlib
from datetime import datetime
from typing import Any, Final, Literal

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field

from eri.canonical import canonical_bytes
from eri.merkle import merkle_root

OEE_VERSION: Final[Literal["0.1"]] = "0.1"
EVENT_HASH_PREFIX = b"OEE:event:v0.1:"
CHAIN_HASH_PREFIX = b"OEE:chain:v0.1:"
TRACE_HASH_PREFIX = b"OEE:trace:v0.1:"
_HEX64 = r"^[0-9a-f]{64}$"

EventType = Literal["prompt", "tool_call", "decision", "output", "policy_check"]


class TraceEvent(BaseModel):
    """One step in an agent trace."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    sequence: int = Field(ge=0)
    event_type: EventType
    occurred_at: AwareDatetime
    actor: str = Field(min_length=1)
    content: dict[str, Any]
    event_sha256: str = Field(pattern=_HEX64)

    def compute_sha256(self) -> str:
        document = self.model_dump(mode="json", exclude={"event_sha256"})
        return hashlib.sha256(
            EVENT_HASH_PREFIX + canonical_bytes(document)
        ).hexdigest()

    @classmethod
    def build(
        cls,
        *,
        sequence: int,
        event_type: EventType,
        occurred_at: datetime,
        actor: str,
        content: dict[str, Any],
    ) -> TraceEvent:
        draft = cls(
            sequence=sequence,
            event_type=event_type,
            occurred_at=occurred_at,
            actor=actor,
            content=content,
            event_sha256="0" * 64,
        )
        return draft.model_copy(update={"event_sha256": draft.compute_sha256()})


class AgentTraceEnvelope(BaseModel):
    """A trace of agent events with per-event, chain, Merkle, and trace hashes."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    oee_version: Literal["0.1"] = OEE_VERSION
    payload_type: Literal["agent.trace"] = "agent.trace"
    trace_id: str = Field(min_length=1)
    created_at: AwareDatetime
    producer: str = Field(min_length=1)
    events: tuple[TraceEvent, ...] = Field(min_length=1)
    event_chain_hash: str = Field(pattern=_HEX64)
    events_merkle_root: str = Field(pattern=_HEX64)
    trace_sha256: str = Field(pattern=_HEX64)
    previous_trace_sha256: str | None = Field(default=None, pattern=_HEX64)

    def compute_event_chain_hash(self) -> str:
        chain = hashlib.sha256(
            CHAIN_HASH_PREFIX + bytes.fromhex(self.events[0].event_sha256)
        ).digest()
        for event in self.events[1:]:
            chain = hashlib.sha256(
                CHAIN_HASH_PREFIX + chain + bytes.fromhex(event.event_sha256)
            ).digest()
        return chain.hex()

    def compute_events_merkle_root(self) -> str:
        return merkle_root([event.event_sha256 for event in self.events])

    def compute_trace_sha256(self) -> str:
        document = self.model_dump(mode="json", exclude={"trace_sha256"})
        return hashlib.sha256(
            TRACE_HASH_PREFIX + canonical_bytes(document)
        ).hexdigest()

    def verify(self) -> bool:
        try:
            if self.oee_version != OEE_VERSION:
                return False
            if not self.events:
                return False
            if [event.sequence for event in self.events] != list(
                range(len(self.events))
            ):
                return False
            if any(
                event.event_sha256 != event.compute_sha256()
                for event in self.events
            ):
                return False
            if self.event_chain_hash != self.compute_event_chain_hash():
                return False
            if self.events_merkle_root != self.compute_events_merkle_root():
                return False
            return self.trace_sha256 == self.compute_trace_sha256()
        except (TypeError, ValueError, IndexError):
            return False

    def to_canonical_json(self) -> bytes:
        return canonical_bytes(self.model_dump(mode="json"))

    def to_dict(self) -> dict[str, Any]:
        return self.model_dump(mode="json")

    @classmethod
    def from_dict(cls, document: dict[str, Any]) -> AgentTraceEnvelope:
        return cls.model_validate(document)

    @classmethod
    def build(
        cls,
        *,
        trace_id: str,
        created_at: datetime,
        producer: str,
        events: tuple[TraceEvent, ...],
        previous_trace_sha256: str | None = None,
    ) -> AgentTraceEnvelope:
        draft = cls(
            oee_version=OEE_VERSION,
            trace_id=trace_id,
            created_at=created_at,
            producer=producer,
            events=events,
            event_chain_hash="0" * 64,
            events_merkle_root="0" * 64,
            trace_sha256="0" * 64,
            previous_trace_sha256=previous_trace_sha256,
        )
        with_roots = draft.model_copy(
            update={
                "event_chain_hash": draft.compute_event_chain_hash(),
                "events_merkle_root": draft.compute_events_merkle_root(),
            }
        )
        return with_roots.model_copy(
            update={"trace_sha256": with_roots.compute_trace_sha256()}
        )
