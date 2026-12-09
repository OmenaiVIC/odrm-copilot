from __future__ import annotations

import asyncio
import logging
from datetime import UTC, datetime
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import Response
from starlette.concurrency import run_in_threadpool

from odrm.api.schemas import TeaRequest
from odrm.api.screening import run_screening
from odrm.auth.dependencies import get_current_user
from odrm.domain.tea import TeaCalculationError, TeaInputError
from odrm.evidence.service import compute_hashes
from odrm.reporting.content import ReportData, build_report_data
from odrm.reporting.pdf import render_pdf
from odrm.services.prediction import (
    ModelUnavailableError,
    PredictionError,
)

logger = logging.getLogger(__name__)

router = APIRouter(dependencies=[Depends(get_current_user)])

EXPOSED_HEADERS = (
    "Content-Disposition",
    "X-Report-Id",
    "X-Report-SHA256",
    "X-Report-Generated-At",
    "X-Report-Persisted",
    "X-Report-Anchoring",
    "X-Evidence-Status",
)


def _generate_report(
    request: TeaRequest,
    req: Request,
) -> tuple[bytes, ReportData, bool, str]:
    report_id = str(uuid4())
    try:
        screening = run_screening(request, req.app.state.models)
    except ModelUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except PredictionError as exc:
        raise HTTPException(status_code=500, detail="Model prediction failed.") from exc
    except TeaInputError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except TeaCalculationError as exc:
        raise HTTPException(status_code=500, detail="TEA calculation failed.") from exc

    evidence_status = "failed"
    screening_hash: str | None = None
    try:
        recorded = req.app.state.evidence_service.record_screening(
            request, screening
        )
        screening_hash = recorded.screening_hash
        evidence_status = "recorded"
    except Exception:
        logger.warning("Evidence recording failed; returning report without evidence.")
        try:
            _, _, screening_hash = compute_hashes(request, screening)
        except Exception:
            screening_hash = None

    if screening_hash is None:
        _, _, screening_hash = compute_hashes(request, screening)

    generated_at = datetime.now(UTC).replace(microsecond=0)
    try:
        report_data = build_report_data(
            request,
            screening,
            report_id=report_id,
            generated_at=generated_at,
            screening_hash=screening_hash,
        )
        pdf_bytes = render_pdf(report_data)
    except Exception as exc:
        logger.exception("Report generation failed report_id=%s", report_id)
        raise HTTPException(status_code=500, detail="Report generation failed.") from exc

    persisted = False
    if screening_hash is not None:
        try:
            req.app.state.report_service.persist(
                report_data,
                screening_hash=screening_hash,
            )
            persisted = True
        except Exception:
            logger.exception("Report persistence failed report_id=%s", report_id)

    return pdf_bytes, report_data, persisted, evidence_status


@router.post(
    "/report",
    responses={
        200: {
            "content": {"application/pdf": {}},
            "description": "ESG screening report PDF with integrity headers.",
        }
    },
)
async def report(request: TeaRequest, req: Request) -> Response:
    pdf_bytes, report_data, persisted, evidence_status = await run_in_threadpool(
        _generate_report, request, req
    )

    if persisted:
        anchor_task = asyncio.create_task(
            req.app.state.anchor_service.anchor_report_async(report_data.report_id)
        )
        req.app.state.anchor_tasks.add(anchor_task)
        anchor_task.add_done_callback(req.app.state.anchor_tasks.discard)

    headers = {
        "Content-Disposition": (
            f'attachment; filename="odrm-esg-report-{report_data.report_id}.pdf"'
        ),
        "X-Report-Id": report_data.report_id,
        "X-Report-SHA256": report_data.sha256,
        "X-Report-Generated-At": report_data.generated_at,
        "X-Report-Persisted": "true" if persisted else "false",
        "X-Report-Anchoring": "pending",
        "X-Evidence-Status": evidence_status,
    }
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers=headers,
    )
