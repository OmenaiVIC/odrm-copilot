from __future__ import annotations

import asyncio
import hashlib
from dataclasses import replace
from typing import Any

import pytest

from odrm.core.config import Settings
from odrm.evidence.anchor import (
    CONTRACT_ID,
    DEFAULT_NETWORK,
    DEFAULT_SOURCE,
    AnchorCommandError,
    AnchorResultError,
    CommandResult,
    SorobanAnchorClient,
)
from odrm.evidence.anchor_service import AnchorService
from odrm.reporting.models import ReportAnchorStatus
from odrm.reporting.repository import ReportRecord

REPORT_ID = "5df3d2f1-6a4a-4f8b-9d2b-3c1e8f0a7b6c"
SCREENING_HASH = hashlib.sha256(b"odrm-screening").hexdigest()
TX_HASH = "ab" * 32
EXPECTED_COMMAND = [
    "stellar",
    "contract",
    "invoke",
    "--id",
    CONTRACT_ID,
    "--source",
    DEFAULT_SOURCE,
    "--network",
    DEFAULT_NETWORK,
    "--",
    "register_evidence",
    "--detection_id",
    REPORT_ID,
    "--evidence_hash",
    SCREENING_HASH,
]


def _record(
    *,
    anchor_status: ReportAnchorStatus = "pending",
    anchor_tx: str | None = None,
) -> ReportRecord:
    return ReportRecord(
        report_id=REPORT_ID,
        canonical_payload='{"report_id":"' + REPORT_ID + '"}',
        sha256=hashlib.sha256(b"payload").hexdigest(),
        request_snapshot={"conditions": {}, "assumptions": {}},
        response_snapshot={"predictions": {}, "financials": {}},
        screening_hash=SCREENING_HASH,
        merkle_root=hashlib.sha256(b"\x00" + bytes.fromhex(SCREENING_HASH)).hexdigest(),
        anchor_status=anchor_status,
        anchor_tx=anchor_tx,
        generated_at="2026-12-01T00:00:00Z",
    )


class FakeReportRepository:
    def __init__(self, record: ReportRecord) -> None:
        self.record = record
        self.updates: list[tuple[str, ReportAnchorStatus, str | None]] = []

    def create(
        self,
        *,
        report_id: str,
        canonical_payload: str,
        sha256: str,
        request_snapshot: dict[str, Any],
        response_snapshot: dict[str, Any],
        screening_hash: str,
        merkle_root: str,
        generated_at: str,
    ) -> ReportRecord:
        raise NotImplementedError

    def get(self, report_id: str) -> ReportRecord | None:
        if report_id != self.record.report_id:
            return None
        return self.record

    def update_anchor_status(
        self,
        report_id: str,
        *,
        status: ReportAnchorStatus,
        anchor_tx: str | None = None,
    ) -> None:
        self.updates.append((report_id, status, anchor_tx))
        if report_id == self.record.report_id:
            self.record = replace(
                self.record,
                anchor_status=status,
                anchor_tx=anchor_tx,
            )


class RecordingRunner:
    def __init__(self, result: CommandResult) -> None:
        self.result = result
        self.commands: list[list[str]] = []

    def __call__(self, command: list[str]) -> CommandResult:
        self.commands.append(list(command))
        return self.result


class RaisingRunner:
    def __init__(self, error: Exception) -> None:
        self.error = error
        self.commands: list[list[str]] = []

    def __call__(self, command: list[str]) -> CommandResult:
        self.commands.append(list(command))
        raise self.error


def test_anchor_is_disabled_by_default() -> None:
    assert Settings(env="test").soroban_anchor_enabled is False


def test_client_calls_register_evidence_with_the_screening_hash() -> None:
    runner = RecordingRunner(CommandResult(returncode=0, stdout=TX_HASH, stderr=""))
    client = SorobanAnchorClient(runner=runner)

    tx_hash = client.anchor(REPORT_ID, SCREENING_HASH)

    assert tx_hash == TX_HASH
    assert runner.commands == [EXPECTED_COMMAND]


def test_client_parses_tx_hash_from_surrounding_output() -> None:
    runner = RecordingRunner(
        CommandResult(
            returncode=0,
            stdout=f"submitted transaction {TX_HASH}\n",
            stderr="",
        )
    )
    client = SorobanAnchorClient(runner=runner)

    assert client.anchor(REPORT_ID, SCREENING_HASH) == TX_HASH


def test_client_rejects_missing_tx_hash_output() -> None:
    runner = RecordingRunner(CommandResult(returncode=0, stdout="ok", stderr=""))
    client = SorobanAnchorClient(runner=runner)

    with pytest.raises(AnchorResultError):
        client.anchor(REPORT_ID, SCREENING_HASH)


def test_client_rejects_non_hex_screening_hash_before_invoking_cli() -> None:
    runner = RecordingRunner(CommandResult(returncode=0, stdout=TX_HASH, stderr=""))
    client = SorobanAnchorClient(runner=runner)

    with pytest.raises(ValueError):
        client.anchor(REPORT_ID, "not-a-hash")

    assert runner.commands == []


def test_client_wraps_missing_stellar_cli() -> None:
    runner = RaisingRunner(FileNotFoundError("stellar"))
    client = SorobanAnchorClient(runner=runner)

    with pytest.raises(AnchorCommandError, match="Stellar CLI"):
        client.anchor(REPORT_ID, SCREENING_HASH)


def test_client_wraps_non_zero_exit() -> None:
    runner = RecordingRunner(
        CommandResult(
            returncode=1,
            stdout="",
            stderr="error: network unreachable",
        )
    )
    client = SorobanAnchorClient(runner=runner)

    with pytest.raises(AnchorCommandError, match="network unreachable"):
        client.anchor(REPORT_ID, SCREENING_HASH)


def test_service_marks_report_anchored_on_success() -> None:
    repository = FakeReportRepository(_record())
    runner = RecordingRunner(CommandResult(returncode=0, stdout=TX_HASH, stderr=""))
    service = AnchorService(
        repository,
        SorobanAnchorClient(runner=runner),
        enabled=True,
    )

    result = service.anchor_report(REPORT_ID)

    assert result is not None
    assert result.anchor_status == "anchored"
    assert result.anchor_tx == TX_HASH
    assert repository.updates == [(REPORT_ID, "anchored", TX_HASH)]


def test_service_async_wrapper_marks_report_anchored() -> None:
    repository = FakeReportRepository(_record())
    service = AnchorService(
        repository,
        SorobanAnchorClient(
            runner=RecordingRunner(CommandResult(returncode=0, stdout=TX_HASH, stderr=""))
        ),
        enabled=True,
    )

    result = asyncio.run(service.anchor_report_async(REPORT_ID))

    assert result is not None
    assert result.anchor_status == "anchored"
    assert result.anchor_tx == TX_HASH


def test_service_marks_report_failed_when_cli_is_missing() -> None:
    repository = FakeReportRepository(_record())
    service = AnchorService(
        repository,
        SorobanAnchorClient(runner=RaisingRunner(FileNotFoundError("stellar"))),
        enabled=True,
    )

    result = service.anchor_report(REPORT_ID)

    assert result is not None
    assert result.anchor_status == "failed"
    assert result.anchor_tx is None
    assert repository.updates == [(REPORT_ID, "failed", None)]


def test_service_marks_report_failed_on_network_error() -> None:
    repository = FakeReportRepository(_record())
    service = AnchorService(
        repository,
        SorobanAnchorClient(
            runner=RecordingRunner(
                CommandResult(
                    returncode=1,
                    stdout="",
                    stderr="error: connection refused",
                )
            )
        ),
        enabled=True,
    )

    result = service.anchor_report(REPORT_ID)

    assert result is not None
    assert result.anchor_status == "failed"
    assert repository.updates == [(REPORT_ID, "failed", None)]


def test_disabled_service_leaves_report_pending_without_invoking_cli() -> None:
    repository = FakeReportRepository(_record())
    runner = RecordingRunner(CommandResult(returncode=0, stdout=TX_HASH, stderr=""))
    service = AnchorService(
        repository,
        SorobanAnchorClient(runner=runner),
        enabled=False,
    )

    result = service.anchor_report(REPORT_ID)

    assert result is not None
    assert result.anchor_status == "pending"
    assert result.anchor_tx is None
    assert runner.commands == []
    assert repository.updates == []


def test_service_skips_already_anchored_reports() -> None:
    repository = FakeReportRepository(_record(anchor_status="anchored", anchor_tx=TX_HASH))
    runner = RecordingRunner(CommandResult(returncode=0, stdout=TX_HASH, stderr=""))
    service = AnchorService(
        repository,
        SorobanAnchorClient(runner=runner),
        enabled=True,
    )

    result = service.anchor_report(REPORT_ID)

    assert result is not None
    assert result.anchor_status == "anchored"
    assert runner.commands == []
    assert repository.updates == []


def test_service_returns_none_for_unknown_report() -> None:
    repository = FakeReportRepository(_record())
    service = AnchorService(
        repository,
        SorobanAnchorClient(
            runner=RecordingRunner(CommandResult(returncode=0, stdout=TX_HASH, stderr=""))
        ),
        enabled=True,
    )

    assert service.anchor_report("00000000-0000-0000-0000-000000000000") is None
