"""File and document verification helpers."""

from __future__ import annotations

import json
from collections.abc import Mapping
from dataclasses import dataclass
from pathlib import Path
from typing import Any, cast

from pydantic import ValidationError

from eri.envelope import EvidenceEnvelope
from eri.trace_envelope import AgentTraceEnvelope


@dataclass(frozen=True)
class VerificationResult:
    valid: bool
    subject_id: str
    reason: str


def _invalid(subject_id: str, reason: str) -> VerificationResult:
    return VerificationResult(valid=False, subject_id=subject_id, reason=reason)


def verify_document(document: Mapping[str, Any]) -> VerificationResult:
    if document.get("payload_type") == "agent.trace":
        try:
            trace = AgentTraceEnvelope.model_validate(dict(document))
        except ValidationError as exc:
            return _invalid(
                str(document.get("trace_id", "")),
                f"invalid trace envelope: {exc.error_count()} validation error(s)",
            )
        valid = trace.verify()
        return VerificationResult(
            valid=valid,
            subject_id=trace.trace_id,
            reason="trace hash mismatch" if not valid else "trace verified",
        )

    try:
        envelope = EvidenceEnvelope.model_validate(dict(document))
    except ValidationError as exc:
        return _invalid(
            str(document.get("envelope_id", "")),
            f"invalid evidence envelope: {exc.error_count()} validation error(s)",
        )
    valid = envelope.verify()
    return VerificationResult(
        valid=valid,
        subject_id=envelope.envelope_id,
        reason="envelope hash mismatch" if not valid else "envelope verified",
    )


def verify_file(path: Path) -> VerificationResult:
    try:
        raw = path.read_text(encoding="utf-8")
    except OSError as exc:
        return _invalid("", f"cannot read file: {exc}")
    except UnicodeDecodeError as exc:
        return _invalid("", f"file is not valid UTF-8: {exc}")

    try:
        document = json.loads(raw)
    except json.JSONDecodeError as exc:
        return _invalid("", f"invalid JSON: {exc.msg}")

    if not isinstance(document, dict):
        return _invalid("", "document must be a JSON object")
    return verify_document(cast(dict[str, Any], document))
