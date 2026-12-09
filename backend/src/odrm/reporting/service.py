from __future__ import annotations

from collections.abc import Callable, Sequence
from datetime import datetime

from odrm.api.schemas import TeaRequest, TeaResponse
from odrm.evidence.service import merkle_root as default_merkle_root
from odrm.reporting.content import ReportData, build_report_data
from odrm.reporting.pdf import render_pdf as default_render_pdf
from odrm.reporting.repository import ReportRecord, ReportRepository
from odrm.reporting.workbook import render_workbook


class ReportService:
    def __init__(
        self,
        repository: ReportRepository,
        *,
        merkle_root_builder: Callable[[Sequence[str]], str] = default_merkle_root,
        pdf_renderer: Callable[[ReportData, str | None], bytes] = default_render_pdf,
    ) -> None:
        self._repository = repository
        self._merkle_root = merkle_root_builder
        self._pdf_renderer = pdf_renderer

    def persist(self, report: ReportData, *, screening_hash: str) -> ReportRecord:
        root = self._merkle_root([screening_hash])
        return self._repository.create(
            report_id=report.report_id,
            canonical_payload=report.canonical_payload,
            sha256=report.sha256,
            request_snapshot=report.request.model_dump(mode="json"),
            response_snapshot=report.response.model_dump(mode="json"),
            screening_hash=screening_hash,
            merkle_root=root,
            generated_at=report.generated_at,
        )

    def get(self, report_id: str) -> ReportRecord | None:
        return self._repository.get(report_id)

    def _report_data(self, record: ReportRecord) -> ReportData:
        request = TeaRequest.model_validate(record.request_snapshot)
        response = TeaResponse.model_validate(record.response_snapshot)
        return build_report_data(
            request,
            response,
            report_id=record.report_id,
            generated_at=datetime.fromisoformat(
                record.generated_at.replace("Z", "+00:00")
            ),
            screening_hash=record.screening_hash,
        )

    def render_pdf(self, record: ReportRecord) -> bytes:
        return self._pdf_renderer(self._report_data(record), record.anchor_tx)

    def render_workbook(self, record: ReportRecord) -> bytes:
        return render_workbook(record)
