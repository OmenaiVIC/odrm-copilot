from __future__ import annotations

import hashlib
import io
import re
from collections.abc import Iterator
from dataclasses import replace
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient
from openpyxl import load_workbook
from pypdf import PdfReader

from odrm.evidence.service import compute_hashes, merkle_root
from odrm.main import create_app
from odrm.reporting.repository import ReportAnchorStatus, ReportRecord
from tests.unit.reporting.test_content import make_report

pytestmark = pytest.mark.integration

FIXTURE_PATH = (
    Path(__file__).resolve().parents[1]
    / "fixtures"
    / "audit_trail_canonical_payload.json"
)
EXPECTED_FIXTURE_SHA256 = (
    "fd41ea8e5689372eb20a918117df452b37d669d0914d878dce0761f53fe92819"
)
STELLAR_CONTRACT_ID = "CAHKR2NWLYLUQZOQDAIKK5EPLCIAIOHGV5T5UDNILRHGMWNPF5C272PE"
HOTSPOT_PROFILES: dict[str, dict[str, str]] = {
    "mock-nogiet-001": {"feed_rate": "57.19", "capex": "5500000"},
    "mock-nogiet-002": {"feed_rate": "73.83", "capex": "6500000"},
    "mock-nogiet-003": {"feed_rate": "47.28", "capex": "8500000"},
    "mock-nogiet-004": {"feed_rate": "60.00", "capex": "6000000"},
    "mock-nogiet-005": {"feed_rate": "40.00", "capex": "5000000"},
    "mock-nogiet-006": {"feed_rate": "25.00", "capex": "3500000"},
}


class InMemoryReportRepository:
    def __init__(self) -> None:
        self.records: dict[str, ReportRecord] = {}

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
        record = ReportRecord(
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
        self.records[report_id] = record
        return record

    def get(self, report_id: str) -> ReportRecord | None:
        return self.records.get(report_id)

    def update_anchor_status(
        self,
        report_id: str,
        *,
        status: ReportAnchorStatus,
        anchor_tx: str | None = None,
    ) -> None:
        record = self.records[report_id]
        self.records[report_id] = replace(
            record,
            anchor_status=status,
            anchor_tx=anchor_tx,
        )


@pytest.fixture()
def audit_repository() -> InMemoryReportRepository:
    return InMemoryReportRepository()


@pytest.fixture()
def audit_app(
    test_settings: Any,
    auth_repository: Any,
    audit_repository: InMemoryReportRepository,
) -> Any:
    return create_app(
        settings=test_settings,
        user_repository=auth_repository,
        report_repository=audit_repository,
    )


@pytest.fixture()
def audit_client(audit_app: Any) -> Iterator[TestClient]:
    with TestClient(audit_app) as client:
        yield client


def _auth_headers(app: Any, test_user: Any) -> dict[str, str]:
    token = app.state.token_service.issue_access_token(
        user_id=test_user.id,
        email=test_user.email,
        role=test_user.role,
    )
    return {"Authorization": f"Bearer {token}"}


def _persist_report(app: Any) -> tuple[Any, ReportRecord]:
    report = make_report()
    *_, screening_hash = compute_hashes(report.request, report.response)
    record = app.state.report_service.persist(
        report,
        screening_hash=screening_hash,
    )
    return report, record


def _pdf_text(content: bytes) -> str:
    reader = PdfReader(io.BytesIO(content))
    text = " ".join(page.extract_text() or "" for page in reader.pages)
    return re.sub(r"\s+", " ", text)


def _summary_values(content: bytes) -> dict[str, Any]:
    workbook = load_workbook(io.BytesIO(content), read_only=True, data_only=True)
    summary = workbook["Summary"]
    return {
        str(summary.cell(row=row, column=1).value): summary.cell(
            row=row,
            column=2,
        ).value
        for row in range(3, 16)
    }


def test_hotspot_financial_prefill_matches_validated_profiles(
    audit_app: Any,
    test_user: Any,
) -> None:
    with TestClient(audit_app, headers=_auth_headers(audit_app, test_user)) as client:
        for hotspot_id, expected in HOTSPOT_PROFILES.items():
            response = client.get(f"/api/v1/detection/hotspots/{hotspot_id}")

            assert response.status_code == 200, response.text
            assert response.json()["financials"] == expected


def test_canonical_payload_matches_checked_in_fixture() -> None:
    report = make_report()
    fixture_bytes = FIXTURE_PATH.read_bytes()

    assert fixture_bytes == report.canonical_payload.encode("utf-8")
    assert not fixture_bytes.endswith(b"\n")
    assert hashlib.sha256(fixture_bytes).hexdigest() == report.sha256
    assert report.sha256 == EXPECTED_FIXTURE_SHA256


def test_public_report_exposes_verifiable_audit_trail(
    audit_app: Any,
    audit_client: TestClient,
) -> None:
    report, record = _persist_report(audit_app)

    response = audit_client.get(f"/api/v1/report/{report.report_id}")

    assert response.status_code == 200
    body = response.json()
    assert body["report_id"] == report.report_id
    assert body["generated_at"] == report.generated_at
    assert body["schema_version"] == "esg-report/v1"
    assert body["sha256"] == report.sha256
    assert body["screening_hash"] == record.screening_hash
    assert body["merkle_root"] == record.merkle_root
    assert body["merkle_root"] == merkle_root([record.screening_hash])
    assert body["anchor_status"] == "pending"
    assert body["anchor_tx"] is None
    assert body["canonical_payload"] == FIXTURE_PATH.read_text(encoding="utf-8")
    assert body["request"] == report.request.model_dump(mode="json")
    assert body["response"] == report.response.model_dump(mode="json")


def test_public_pdf_contains_audit_metadata_and_limitations(
    audit_app: Any,
    audit_client: TestClient,
) -> None:
    report, _ = _persist_report(audit_app)

    response = audit_client.get(f"/api/v1/report/{report.report_id}/pdf")

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert response.content.startswith(b"%PDF-")
    text = _pdf_text(response.content)
    assert report.report_id in text
    assert report.sha256 in text
    assert "Local Evidence Hash" in text
    assert "Cryptographic Fingerprint (Pending On-Chain Anchoring)" in text
    assert "not a blockchain proof" in text
    assert "Not a Bankable Audit" in text
    assert "Blockchain-Anchored Proof" not in text
    assert "On-Chain Leaf Hash" not in text
    assert "Verified on Stellar" not in text


def test_public_workbook_exposes_audit_trail(
    audit_app: Any,
    audit_client: TestClient,
) -> None:
    report, record = _persist_report(audit_app)

    response = audit_client.get(f"/api/v1/report/{report.report_id}/workbook")

    assert response.status_code == 200
    values = _summary_values(response.content)
    assert values["Report ID"] == report.report_id
    assert values["Generated at (UTC)"] == report.generated_at
    assert values["Schema version"] == "esg-report/v1"
    assert values["SHA-256 integrity digest"] == report.sha256
    assert values["Blockchain Network"] == "testnet"
    assert values["Contract ID"] == STELLAR_CONTRACT_ID
    assert values["Screening hash"] == record.screening_hash
    assert values["Merkle root (single-leaf commitment)"] == record.merkle_root
    assert values["Anchor status"] == "pending"
    assert values["Stellar transaction hash"] == "Not anchored"
    expected_leaf = hashlib.sha256(
        b"\x00" + bytes.fromhex(record.screening_hash)
    ).hexdigest()
    assert values["Local Evidence Hash"] == expected_leaf
    assert "On-Chain Leaf Hash (Stellar Testnet)" not in values
    assert "Anchored At" not in values


def test_anchored_report_updates_public_artifacts(
    audit_app: Any,
    audit_client: TestClient,
    audit_repository: InMemoryReportRepository,
) -> None:
    report, _ = _persist_report(audit_app)
    anchor_tx = "cd" * 32
    audit_repository.update_anchor_status(
        report.report_id,
        status="anchored",
        anchor_tx=anchor_tx,
    )

    public = audit_client.get(f"/api/v1/report/{report.report_id}")
    assert public.status_code == 200
    assert public.json()["anchor_status"] == "anchored"
    assert public.json()["anchor_tx"] == anchor_tx

    pdf = audit_client.get(f"/api/v1/report/{report.report_id}/pdf")
    assert pdf.status_code == 200
    pdf_text = _pdf_text(pdf.content)
    assert "Verified on Stellar" in pdf_text
    assert "Blockchain-Anchored Proof (Stellar Testnet)" in pdf_text
    assert "On-Chain Leaf Hash (Stellar Testnet)" in pdf_text
    assert f"https://stellar.expert/explorer/testnet/tx/{anchor_tx}" in pdf_text

    workbook = audit_client.get(f"/api/v1/report/{report.report_id}/workbook")
    assert workbook.status_code == 200
    values = _summary_values(workbook.content)
    assert values["Anchor status"] == "anchored"
    assert values["Stellar transaction hash"] == anchor_tx
    assert re.fullmatch(
        r"[0-9a-f]{64}",
        str(values["On-Chain Leaf Hash (Stellar Testnet)"]),
    )
