from __future__ import annotations

from typing import Any, Literal, cast
from uuid import UUID

from fastapi import APIRouter, HTTPException, Request, status
from fastapi.responses import Response
from pydantic import BaseModel

from odrm.api.rate_limit import enforce_public_report_rate_limit
from odrm.reporting.repository import ReportRecord
from odrm.reporting.service import ReportService

router = APIRouter(prefix="/report", tags=["report-public"])

REPORT_NOT_FOUND = {
    "code": "REPORT_NOT_FOUND",
    "message": "Report not found.",
}


class PublicReportResponse(BaseModel):
    report_id: str
    generated_at: str
    schema_version: Literal["esg-report/v1"]
    sha256: str
    screening_hash: str
    merkle_root: str
    anchor_status: Literal["pending", "anchored", "failed"]
    anchor_tx: str | None
    canonical_payload: str
    request: dict[str, Any]
    response: dict[str, Any]


def _not_found() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=REPORT_NOT_FOUND,
    )


def _record(request: Request, report_id: str) -> ReportRecord:
    enforce_public_report_rate_limit(request, report_id)
    try:
        UUID(report_id)
    except ValueError as exc:
        raise _not_found() from exc
    service = cast(ReportService, request.app.state.report_service)
    record = service.get(report_id)
    if record is None:
        raise _not_found()
    return record


@router.get("/{report_id}", response_model=PublicReportResponse)
def get_public_report(report_id: str, request: Request) -> PublicReportResponse:
    record = _record(request, report_id)
    return PublicReportResponse(
        report_id=record.report_id,
        generated_at=record.generated_at,
        schema_version="esg-report/v1",
        sha256=record.sha256,
        screening_hash=record.screening_hash,
        merkle_root=record.merkle_root,
        anchor_status=record.anchor_status,
        anchor_tx=record.anchor_tx,
        canonical_payload=record.canonical_payload,
        request=record.request_snapshot,
        response=record.response_snapshot,
    )


@router.get("/{report_id}/pdf")
def get_public_report_pdf(report_id: str, request: Request) -> Response:
    record = _record(request, report_id)
    try:
        pdf_bytes = request.app.state.report_service.render_pdf(record)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={"code": "REPORT_RENDER_FAILED", "message": "PDF rendering failed."},
        ) from exc
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": (
                f'attachment; filename="odrm-esg-report-{record.report_id}.pdf"'
            ),
            "X-Report-Id": record.report_id,
            "X-Report-SHA256": record.sha256,
            "X-Report-Anchoring": record.anchor_status,
        },
    )


@router.get("/{report_id}/workbook")
def get_public_report_workbook(report_id: str, request: Request) -> Response:
    record = _record(request, report_id)
    try:
        workbook = request.app.state.report_service.render_workbook(record)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={
                "code": "REPORT_RENDER_FAILED",
                "message": "Workbook rendering failed.",
            },
        ) from exc
    return Response(
        content=workbook,
        media_type=(
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        ),
        headers={
            "Content-Disposition": (
                f'attachment; filename="odrm-esg-workbook-{record.report_id}.xlsx"'
            ),
            "X-Report-Id": record.report_id,
            "X-Report-SHA256": record.sha256,
            "X-Report-Anchoring": record.anchor_status,
        },
    )
