"""The OEE v0.1 evidence envelope."""

from __future__ import annotations

import hashlib
from datetime import datetime
from typing import Any, Final, Literal

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field

from eri.canonical import canonical_bytes

OEE_VERSION: Final[Literal["0.1"]] = "0.1"
ENVELOPE_HASH_PREFIX = b"OEE:envelope:v0.1:"
_HEX64 = r"^[0-9a-f]{64}$"


class EvidenceEnvelope(BaseModel):
    """A self-contained, hash-sealed record of an evidence payload."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    oee_version: Literal["0.1"] = OEE_VERSION
    envelope_id: str = Field(min_length=1)
    payload_type: str = Field(min_length=1)
    created_at: AwareDatetime
    producer: str = Field(min_length=1)
    payload: dict[str, Any]
    payload_sha256: str = Field(pattern=_HEX64)
    previous_envelope_sha256: str | None = Field(default=None, pattern=_HEX64)
    envelope_sha256: str = Field(pattern=_HEX64)

    def compute_payload_sha256(self) -> str:
        return hashlib.sha256(canonical_bytes(self.payload)).hexdigest()

    def compute_envelope_sha256(self) -> str:
        document = self.model_dump(mode="json", exclude={"envelope_sha256"})
        return hashlib.sha256(
            ENVELOPE_HASH_PREFIX + canonical_bytes(document)
        ).hexdigest()

    def verify(self) -> bool:
        try:
            if self.oee_version != OEE_VERSION:
                return False
            if self.payload_sha256 != self.compute_payload_sha256():
                return False
            return self.envelope_sha256 == self.compute_envelope_sha256()
        except (TypeError, ValueError):
            return False

    def to_canonical_json(self) -> bytes:
        return canonical_bytes(self.model_dump(mode="json"))

    def to_dict(self) -> dict[str, Any]:
        return self.model_dump(mode="json")

    @classmethod
    def from_dict(cls, document: dict[str, Any]) -> EvidenceEnvelope:
        return cls.model_validate(document)

    @classmethod
    def build(
        cls,
        *,
        envelope_id: str,
        payload_type: str,
        created_at: datetime,
        producer: str,
        payload: dict[str, Any],
        previous_envelope_sha256: str | None = None,
    ) -> EvidenceEnvelope:
        payload_sha256 = hashlib.sha256(canonical_bytes(payload)).hexdigest()
        draft = cls(
            oee_version=OEE_VERSION,
            envelope_id=envelope_id,
            payload_type=payload_type,
            created_at=created_at,
            producer=producer,
            payload=payload,
            payload_sha256=payload_sha256,
            previous_envelope_sha256=previous_envelope_sha256,
            envelope_sha256="0" * 64,
        )
        return draft.model_copy(
            update={"envelope_sha256": draft.compute_envelope_sha256()}
        )
