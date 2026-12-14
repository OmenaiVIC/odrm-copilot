"""A local append-only JSONL file anchor."""

from __future__ import annotations

import json
import uuid
from collections.abc import Callable
from datetime import UTC, datetime
from pathlib import Path

from eri.anchors.base import AnchorRecord
from eri.canonical import canonical_bytes


class FileAnchor:
    """Append anchor records to a local JSONL file.

    This backend provides local durability and tamper evidence only. It does
    not provide a trusted timestamp or an external witness.
    """

    def __init__(
        self,
        path: Path,
        *,
        clock: Callable[[], datetime] | None = None,
        id_factory: Callable[[], str] | None = None,
    ) -> None:
        self._path = path
        self._clock = clock or (lambda: datetime.now(UTC))
        self._id_factory = id_factory or (lambda: uuid.uuid4().hex)

    @property
    def path(self) -> Path:
        return self._path

    def anchor(
        self,
        *,
        subject_id: str,
        subject_type: str,
        envelope_sha256: str,
    ) -> AnchorRecord:
        draft = AnchorRecord(
            anchor_id=self._id_factory(),
            subject_id=subject_id,
            subject_type=subject_type,
            envelope_sha256=envelope_sha256,
            anchored_at=self._clock(),
            location=str(self._path),
            record_sha256="0" * 64,
        )
        record = draft.model_copy(
            update={"record_sha256": draft.compute_record_sha256()}
        )
        self._path.parent.mkdir(parents=True, exist_ok=True)
        line = canonical_bytes(record.to_dict()).decode("utf-8")
        with self._path.open("a", encoding="utf-8", newline="\n") as handle:
            handle.write(line + "\n")
        return record

    def read_all(self) -> list[AnchorRecord]:
        if not self._path.exists():
            return []
        records: list[AnchorRecord] = []
        with self._path.open("r", encoding="utf-8") as handle:
            for line in handle:
                stripped = line.strip()
                if not stripped:
                    continue
                document = json.loads(stripped)
                if not isinstance(document, dict):
                    raise ValueError("Anchor record must be a JSON object.")
                records.append(AnchorRecord.model_validate(document))
        return records

    def verify(self, record: AnchorRecord) -> bool:
        if not record.verify():
            return False
        try:
            records = self.read_all()
        except (OSError, ValueError):
            return False
        return any(
            existing.anchor_id == record.anchor_id
            and existing.record_sha256 == record.record_sha256
            for existing in records
        )
