"""Anchor protocol and record model."""

from __future__ import annotations

import hashlib
from typing import Any, Literal, Protocol, runtime_checkable

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field

from eri.canonical import canonical_bytes

ANCHOR_HASH_PREFIX = b"OEE:anchor:v0.1:"
_HEX64 = r"^[0-9a-f]{64}$"


class AnchorRecord(BaseModel):
    """A local record that an envelope digest was anchored."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    anchor_type: Literal["file"] = "file"
    anchor_id: str = Field(min_length=1)
    subject_id: str = Field(min_length=1)
    subject_type: str = Field(min_length=1)
    envelope_sha256: str = Field(pattern=_HEX64)
    anchored_at: AwareDatetime
    location: str = Field(min_length=1)
    record_sha256: str = Field(pattern=_HEX64)

    def compute_record_sha256(self) -> str:
        document = self.model_dump(mode="json", exclude={"record_sha256"})
        return hashlib.sha256(
            ANCHOR_HASH_PREFIX + canonical_bytes(document)
        ).hexdigest()

    def verify(self) -> bool:
        try:
            return self.record_sha256 == self.compute_record_sha256()
        except (TypeError, ValueError):
            return False

    def to_dict(self) -> dict[str, Any]:
        return self.model_dump(mode="json")

    @classmethod
    def from_dict(cls, document: dict[str, Any]) -> AnchorRecord:
        return cls.model_validate(document)


@runtime_checkable
class Anchor(Protocol):
    """Minimal anchor interface for OEE v0.1 backends."""

    def anchor(
        self,
        *,
        subject_id: str,
        subject_type: str,
        envelope_sha256: str,
    ) -> AnchorRecord:
        ...

    def verify(self, record: AnchorRecord) -> bool:
        ...
