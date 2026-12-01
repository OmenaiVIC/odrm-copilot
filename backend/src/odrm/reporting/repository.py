from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Protocol

from sqlalchemy.orm import Session, sessionmaker

from odrm.reporting.models import Report, ReportAnchorStatus


@dataclass(frozen=True)
class ReportRecord:
    report_id: str
    canonical_payload: str
    sha256: str
    request_snapshot: dict[str, Any]
    response_snapshot: dict[str, Any]
    screening_hash: str
    merkle_root: str
    anchor_status: ReportAnchorStatus
    anchor_tx: str | None
    generated_at: str


class ReportRepository(Protocol):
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
    ) -> ReportRecord: ...

    def get(self, report_id: str) -> ReportRecord | None: ...

    def update_anchor_status(
        self,
        report_id: str,
        *,
        status: ReportAnchorStatus,
        anchor_tx: str | None = None,
    ) -> None: ...


def _record(model: Report) -> ReportRecord:
    return ReportRecord(
        report_id=model.report_id,
        canonical_payload=model.canonical_payload,
        sha256=model.sha256,
        request_snapshot=dict(model.request_snapshot),
        response_snapshot=dict(model.response_snapshot),
        screening_hash=model.screening_hash,
        merkle_root=model.merkle_root,
        anchor_status=model.anchor_status,  # type: ignore[arg-type]
        anchor_tx=model.anchor_tx,
        generated_at=model.generated_at,
    )


class SqlAlchemyReportRepository:
    def __init__(self, session_factory: sessionmaker[Session]) -> None:
        self._session_factory = session_factory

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
        with self._session_factory() as session:
            model = Report(
                report_id=report_id,
                canonical_payload=canonical_payload,
                sha256=sha256,
                request_snapshot=request_snapshot,
                response_snapshot=response_snapshot,
                screening_hash=screening_hash,
                merkle_root=merkle_root,
                anchor_status="pending",
                anchor_tx=None,
                generated_at=generated_at,
            )
            session.add(model)
            session.commit()
            return _record(model)

    def get(self, report_id: str) -> ReportRecord | None:
        with self._session_factory() as session:
            model = session.get(Report, report_id)
            return _record(model) if model is not None else None

    def update_anchor_status(
        self,
        report_id: str,
        *,
        status: ReportAnchorStatus,
        anchor_tx: str | None = None,
    ) -> None:
        with self._session_factory() as session:
            model = session.get(Report, report_id)
            if model is None:
                return
            model.anchor_status = status
            model.anchor_tx = anchor_tx
            session.commit()
