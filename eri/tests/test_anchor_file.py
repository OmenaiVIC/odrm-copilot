"""Tests for anchor records and the JSONL file anchor."""

from __future__ import annotations

import json
from datetime import UTC, datetime
from pathlib import Path

import pytest
from pydantic import ValidationError

from eri.anchors.base import Anchor, AnchorRecord
from eri.anchors.file import FileAnchor
from eri.canonical import canonical_bytes

ENVELOPE_SHA256 = "074b95bf9a057c2e96a3a7241d90d0b4106ef73240067ab6063eca16434cb49d"
RECORD_SHA256 = "e4116b38526088e448b8749d0eabdabdd7fac7ba34c663100dc77b0cde665dcb"


def make_record() -> AnchorRecord:
    draft = AnchorRecord(
        anchor_id="anchor-climate-flare-screening-001",
        subject_id="env-climate-flare-screening-001",
        subject_type="evidence",
        envelope_sha256=ENVELOPE_SHA256,
        anchored_at=datetime(2026, 1, 15, 9, 5, tzinfo=UTC),
        location="anchors/evidence.jsonl",
        record_sha256="0" * 64,
    )
    return draft.model_copy(
        update={"record_sha256": draft.compute_record_sha256()}
    )


def test_anchor_record_hash_matches_expected() -> None:
    record = make_record()

    assert record.record_sha256 == RECORD_SHA256
    assert record.verify() is True


def test_anchor_record_rejects_unknown_field() -> None:
    document = make_record().to_dict()
    document["unexpected"] = True

    with pytest.raises(ValidationError):
        AnchorRecord.model_validate(document)


def test_anchor_record_round_trip() -> None:
    record = make_record()

    assert AnchorRecord.from_dict(record.to_dict()) == record


def test_file_anchor_appends_and_reads_canonical_jsonl(tmp_path: Path) -> None:
    path = tmp_path / "anchors" / "evidence.jsonl"
    anchor = FileAnchor(
        path,
        clock=lambda: datetime(2026, 1, 15, 9, 5, tzinfo=UTC),
        id_factory=lambda: "anchor-climate-flare-screening-001",
    )

    record = anchor.anchor(
        subject_id="env-climate-flare-screening-001",
        subject_type="evidence",
        envelope_sha256=ENVELOPE_SHA256,
    )

    assert record.verify() is True
    assert anchor.verify(record) is True
    assert anchor.read_all() == [record]
    assert path.read_bytes() == canonical_bytes(record.to_dict()) + b"\n"
    assert isinstance(anchor, Anchor)


def test_file_anchor_appends_multiple_records(tmp_path: Path) -> None:
    path = tmp_path / "evidence.jsonl"
    ids = iter(["anchor-1", "anchor-2"])
    anchor = FileAnchor(path, id_factory=lambda: next(ids))

    first = anchor.anchor(
        subject_id="subject-1",
        subject_type="evidence",
        envelope_sha256=ENVELOPE_SHA256,
    )
    second = anchor.anchor(
        subject_id="subject-2",
        subject_type="evidence",
        envelope_sha256=ENVELOPE_SHA256,
    )

    assert anchor.read_all() == [first, second]
    assert len(path.read_text(encoding="utf-8").splitlines()) == 2


def test_file_anchor_missing_file_is_empty(tmp_path: Path) -> None:
    anchor = FileAnchor(tmp_path / "missing.jsonl")
    record = make_record()

    assert anchor.read_all() == []
    assert anchor.verify(record) is False


def test_file_anchor_rejects_tampered_record(tmp_path: Path) -> None:
    anchor = FileAnchor(tmp_path / "evidence.jsonl")
    record = anchor.anchor(
        subject_id="env-climate-flare-screening-001",
        subject_type="evidence",
        envelope_sha256=ENVELOPE_SHA256,
    )
    tampered = record.model_copy(update={"envelope_sha256": "0" * 64})

    assert anchor.verify(tampered) is False


def test_file_anchor_returns_false_for_invalid_jsonl(tmp_path: Path) -> None:
    path = tmp_path / "evidence.jsonl"
    path.write_text("not-json\n", encoding="utf-8")
    anchor = FileAnchor(path)

    assert anchor.verify(make_record()) is False
    with pytest.raises(json.JSONDecodeError):
        anchor.read_all()
