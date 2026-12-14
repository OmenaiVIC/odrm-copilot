"""End-to-end CLI verification tests."""

from __future__ import annotations

import json
import subprocess
import sys
from datetime import UTC, datetime
from pathlib import Path

from eri.envelope import EvidenceEnvelope
from eri.trace_envelope import AgentTraceEnvelope, TraceEvent


def _run_verify(path: Path) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, "-m", "eri", "verify", str(path)],
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=False,
    )


def _valid_envelope() -> EvidenceEnvelope:
    return EvidenceEnvelope.build(
        envelope_id="env-cli-001",
        payload_type="report.test",
        created_at=datetime(2026, 1, 15, 9, 0, tzinfo=UTC),
        producer="test",
        payload={"value": 1},
    )


def _valid_trace() -> AgentTraceEnvelope:
    event = TraceEvent.build(
        sequence=0,
        event_type="prompt",
        occurred_at=datetime(2026, 2, 1, 10, 0, tzinfo=UTC),
        actor="human.operator",
        content={"text": "hello"},
    )
    return AgentTraceEnvelope.build(
        trace_id="trace-cli-001",
        created_at=datetime(2026, 2, 1, 10, 0, 1, tzinfo=UTC),
        producer="test",
        events=(event,),
    )


def test_cli_verify_valid_envelope_exits_zero(tmp_path: Path) -> None:
    path = tmp_path / "envelope.json"
    path.write_text(json.dumps(_valid_envelope().to_dict()), encoding="utf-8")

    result = _run_verify(path)

    assert result.returncode == 0
    assert "VALID env-cli-001" in result.stdout


def test_cli_verify_valid_trace_exits_zero(tmp_path: Path) -> None:
    path = tmp_path / "trace.json"
    path.write_text(json.dumps(_valid_trace().to_dict()), encoding="utf-8")

    result = _run_verify(path)

    assert result.returncode == 0
    assert "VALID trace-cli-001" in result.stdout


def test_cli_verify_tampered_envelope_exits_one(tmp_path: Path) -> None:
    document = _valid_envelope().to_dict()
    document["payload"] = {"value": 999}
    path = tmp_path / "tampered-envelope.json"
    path.write_text(json.dumps(document), encoding="utf-8")

    result = _run_verify(path)

    assert result.returncode == 1
    assert "INVALID env-cli-001" in result.stdout


def test_cli_verify_tampered_trace_exits_one(tmp_path: Path) -> None:
    document = _valid_trace().to_dict()
    document["events"][0]["content"] = {"text": "tampered"}
    path = tmp_path / "tampered-trace.json"
    path.write_text(json.dumps(document), encoding="utf-8")

    result = _run_verify(path)

    assert result.returncode == 1
    assert "INVALID trace-cli-001" in result.stdout


def test_cli_verify_invalid_json_exits_one(tmp_path: Path) -> None:
    path = tmp_path / "invalid.json"
    path.write_text("{not-json", encoding="utf-8")

    result = _run_verify(path)

    assert result.returncode == 1
    assert "INVALID" in result.stdout


def test_cli_verify_missing_file_exits_one(tmp_path: Path) -> None:
    result = _run_verify(tmp_path / "missing.json")

    assert result.returncode == 1
    assert "INVALID" in result.stdout
