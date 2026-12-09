from __future__ import annotations

import hashlib
import io
import re
import uuid
from collections.abc import Iterator
from typing import Any

import pytest
from fastapi.testclient import TestClient
from openpyxl import load_workbook
from pypdf import PdfReader

from odrm.core.config import Settings
from odrm.evidence.service import merkle_root
from odrm.main import create_app
from tests.unit.test_report_api import report_payload, stub_models

SHA256_PATTERN = re.compile(r"^[0-9a-f]{64}$")
WORKBOOK_CONTENT_TYPE = (
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
)


@pytest.fixture()
def report_app(test_settings: Settings, auth_repository: Any) -> Any:
    app = create_app(settings=test_settings, user_repository=auth_repository)
    app.state.models = stub_models()
    return app


@pytest.fixture()
def report_client(report_app: Any, auth_headers: dict[str, str]) -> Iterator[TestClient]:
    with TestClient(report_app, headers=auth_headers) as client:
        yield client


@pytest.fixture()
def public_client(report_app: Any) -> Iterator[TestClient]:
    with TestClient(report_app) as client:
        yield client


def _create_report(client: TestClient) -> dict[str, str]:
    response = client.post("/api/v1/report", json=report_payload())
    assert response.status_code == 200
    assert response.headers["x-report-persisted"] == "true"
    return dict(response.headers)


def test_report_is_persisted_and_public_json_is_verifiable(
    report_client: TestClient,
    public_client: TestClient,
) -> None:
    response = _create_report(report_client)
    report_id = response["x-report-id"]

    public = public_client.get(f"/api/v1/report/{report_id}")

    assert public.status_code == 200
    body = public.json()
    assert body["report_id"] == report_id
    assert body["generated_at"] == response["x-report-generated-at"]
    assert body["sha256"] == response["x-report-sha256"]
    assert body["schema_version"] == "esg-report/v1"
    assert body["anchor_status"] == "pending"
    assert body["anchor_tx"] is None
    assert SHA256_PATTERN.fullmatch(body["screening_hash"])
    assert SHA256_PATTERN.fullmatch(body["merkle_root"])
    assert body["merkle_root"] == merkle_root([body["screening_hash"]])
    expected_request = report_payload()
    expected_request["assumptions"].update(
        {
            "flare_volume_nm3_per_h": None,
            "methane_concentration": None,
            "capacity_kmol_per_h": None,
            "location_factor": None,
        }
    )
    assert body["request"] == expected_request
    assert hashlib.sha256(
        body["canonical_payload"].encode("utf-8")
    ).hexdigest() == body["sha256"]


def test_public_pdf_download_works_without_auth(
    report_client: TestClient,
    public_client: TestClient,
) -> None:
    headers = _create_report(report_client)
    report_id = headers["x-report-id"]

    response = public_client.get(f"/api/v1/report/{report_id}/pdf")

    assert response.status_code == 200
    assert response.content.startswith(b"%PDF-")
    assert response.headers["content-type"] == "application/pdf"
    assert report_id in response.headers["content-disposition"]
    assert response.headers["x-report-sha256"] == headers["x-report-sha256"]


def test_public_pdf_includes_stellar_link_for_anchored_report(
    report_app: Any,
    report_client: TestClient,
    public_client: TestClient,
) -> None:
    headers = _create_report(report_client)
    report_id = headers["x-report-id"]
    anchor_tx = "cd" * 32
    report_app.state.report_repository.update_anchor_status(
        report_id,
        status="anchored",
        anchor_tx=anchor_tx,
    )

    response = public_client.get(f"/api/v1/report/{report_id}/pdf")

    assert response.status_code == 200
    reader = PdfReader(io.BytesIO(response.content))
    text = re.sub(
        r"\s+",
        " ",
        " ".join(page.extract_text() or "" for page in reader.pages),
    )
    assert "Verified on Stellar" in text
    assert "Blockchain-Anchored Proof (Stellar Testnet)" in text
    assert "On-Chain Leaf Hash (Stellar Testnet)" in text
    assert f"https://stellar.expert/explorer/testnet/tx/{anchor_tx}" in text


def test_public_workbook_has_cryptographic_audit_tab(
    report_client: TestClient,
    public_client: TestClient,
) -> None:
    headers = _create_report(report_client)
    report_id = headers["x-report-id"]

    response = public_client.get(f"/api/v1/report/{report_id}/workbook")

    assert response.status_code == 200
    assert response.headers["content-type"] == WORKBOOK_CONTENT_TYPE
    assert report_id in response.headers["content-disposition"]

    workbook = load_workbook(io.BytesIO(response.content))
    assert "Cryptographic Audit" in workbook.sheetnames

    sheet = workbook["Cryptographic Audit"]
    values = {
        str(cell.value)
        for row in sheet.iter_rows()
        for cell in row
        if cell.value is not None
    }
    assert report_id in values
    assert headers["x-report-sha256"] in values
    assert "Not anchored" in values


def test_unknown_report_returns_404(public_client: TestClient) -> None:
    response = public_client.get(f"/api/v1/report/{uuid.uuid4()}")

    assert response.status_code == 404
    assert response.json()["detail"]["code"] == "REPORT_NOT_FOUND"


def test_invalid_report_id_returns_404(public_client: TestClient) -> None:
    response = public_client.get("/api/v1/report/not-a-uuid")

    assert response.status_code == 404
    assert response.json()["detail"]["code"] == "REPORT_NOT_FOUND"


def test_persistence_failure_does_not_block_pdf(
    report_app: Any,
    report_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    def explode(*args: Any, **kwargs: Any) -> None:
        raise RuntimeError("database unavailable")

    monkeypatch.setattr(report_app.state.report_service, "persist", explode)

    response = report_client.post("/api/v1/report", json=report_payload())

    assert response.status_code == 200
    assert response.content.startswith(b"%PDF-")
    assert response.headers["x-report-persisted"] == "false"


def test_public_report_limits_repeated_lookups(
    test_settings: Settings,
    auth_repository: Any,
    auth_headers: dict[str, str],
) -> None:
    settings = Settings(
        env="test",
        database_url=test_settings.database_url,
        model_dir=test_settings.model_dir,
        data_dir=test_settings.data_dir,
        cors_origins=test_settings.cors_origins,
        rate_limit_enabled=True,
        public_report_rate_limit_per_minute=1,
        public_report_rate_limit_window_seconds=60,
    )
    app = create_app(settings=settings, user_repository=auth_repository)
    app.state.models = stub_models()

    with TestClient(app, headers=auth_headers) as authenticated:
        report_id = authenticated.post(
            "/api/v1/report", json=report_payload()
        ).headers["x-report-id"]

    with TestClient(app) as public:
        first = public.get(f"/api/v1/report/{report_id}")
        second = public.get(f"/api/v1/report/{report_id}")

    assert first.status_code == 200
    assert second.status_code == 429
    assert second.headers["retry-after"] == "60"


def test_persistence_headers_are_exposed_to_browsers(
    report_client: TestClient,
) -> None:
    response = report_client.post(
        "/api/v1/report",
        json=report_payload(),
        headers={"Origin": "http://localhost:3000"},
    )

    assert response.status_code == 200
    exposed = response.headers["access-control-expose-headers"].lower()
    assert "x-report-persisted" in exposed
