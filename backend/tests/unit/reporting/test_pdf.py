from __future__ import annotations

import hashlib
import io
import re
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import numpy as np
import pytest
from pypdf import PdfReader

from odrm.api.schemas import TeaRequest
from odrm.api.screening import run_screening
from odrm.evidence.service import compute_hashes
from odrm.reporting.content import ReportData, build_report_data
from odrm.reporting.pdf import render_pdf

CONDITIONS: dict[str, Any] = {
    "temperature_c": 800.0,
    "pressure_bar": 10.0,
    "ch4_o2_ratio": 2.0,
    "co2_ch4_ratio": 0.5,
    "h2o_ch4_ratio": 0.2,
    "ghsv_per_h": 5000.0,
    "catalyst": "Ni/Al2O3",
    "catalyst_loading_wt_pct": 10.0,
    "n2_dilution_mol_pct": None,
}

ASSUMPTIONS: dict[str, Any] = {
    "ch4_feed_kmol_per_h": 100.0,
    "natural_gas_price_usd_per_mmbtu": 3.0,
    "syngas_price_usd_per_kmol": 4.0,
    "carbon_credit_price_usd_per_tonne_co2e": 25.0,
    "co2_utilization_fraction": 0.4,
    "capex_usd": 5_000_000.0,
    "opex_pct_of_capex_per_year": 5.0,
    "operating_hours_per_day": 24.0,
    "operating_days_per_year": 330.0,
}

REPORT_ID = "11111111-1111-4111-8111-111111111111"
ANCHOR_TX = "ab" * 32
GENERATED_AT = datetime(2026, 1, 2, 3, 4, 5, tzinfo=UTC)


class StubModel:
    def __init__(self, value: float) -> None:
        self.value = value

    def predict(self, frame: Any) -> np.ndarray:
        return np.array([self.value])


def stub_models() -> dict[str, tuple[Any, dict[str, Any]]]:
    return {
        "ch4_conversion": (StubModel(0.87), {"model_version": "v-ch4"}),
        "syngas_yield_mol_per_mol_ch4": (StubModel(2.5), {"model_version": "v-syngas"}),
    }


def make_report(assumptions: dict[str, Any] | None = None) -> ReportData:
    payload = {
        "conditions": dict(CONDITIONS),
        "assumptions": dict(ASSUMPTIONS if assumptions is None else assumptions),
    }
    request = TeaRequest.model_validate(payload)
    response = run_screening(request, stub_models())
    return build_report_data(
        request,
        response,
        report_id=REPORT_ID,
        generated_at=GENERATED_AT,
        screening_hash=compute_hashes(request, response)[2],
    )


def extract_text(pdf_bytes: bytes) -> str:
    reader = PdfReader(io.BytesIO(pdf_bytes))
    text = " ".join(page.extract_text() or "" for page in reader.pages)
    return re.sub(r"\s+", " ", text)


def test_pdf_has_magic_bytes_and_eof_marker() -> None:
    pdf = render_pdf(make_report())

    assert pdf.startswith(b"%PDF-")
    assert pdf.rstrip().endswith(b"%%EOF")


def test_pdf_is_at_least_two_pages() -> None:
    reader = PdfReader(io.BytesIO(render_pdf(make_report())))

    assert len(reader.pages) >= 2


def test_pdf_contains_report_identity_and_key_numbers() -> None:
    report = make_report()
    text = extract_text(render_pdf(report))

    assert "ODRM-Copilot" in text
    assert "ESG Screening Report" in text
    assert REPORT_ID in text
    assert "2026-01-02T03:04:05Z" in text
    assert report.sha256 in text
    assert "87" in text
    assert "6,037,806" in text


def test_pdf_renders_no_warnings_message() -> None:
    report = make_report()

    assert report.response.warnings == []
    assert "No warnings were generated" in extract_text(render_pdf(report))


def test_pdf_uses_plain_english_labels_and_month_based_break_even() -> None:
    report = make_report()
    text = extract_text(render_pdf(report))

    assert "Methane Captured" in text
    assert "Clean Industrial Fuel Output" in text
    assert "Financial & Climate Feasibility" in text
    assert "Break-Even Time" in text
    assert report.response.financials.payback_years is not None
    expected_months = round(report.response.financials.payback_years * 12)
    assert f"{expected_months} Months" in text
    assert "CH4 conversion" not in text
    assert "Syngas yield" not in text
    assert "Payback period" not in text


def test_pdf_preserves_legal_limitations() -> None:
    text = extract_text(render_pdf(make_report()))

    assert "Not a Bankable Audit" in text
    assert "Not a Verified Carbon Credit" in text
    assert "Cryptographic Fingerprint (Pending On-Chain Anchoring)" in text
    assert "not a blockchain proof" in text
    assert "Blockchain-Anchored Proof" not in text
    assert "Verified on Stellar" not in text


def test_pdf_derives_local_evidence_hash_from_screening_hash() -> None:
    report = make_report()
    expected_leaf = hashlib.sha256(
        b"\x00" + bytes.fromhex(report.screening_hash)
    ).hexdigest()

    text = extract_text(render_pdf(report))

    assert expected_leaf != report.sha256
    assert re.search(rf"Local Evidence Hash\s+{expected_leaf}", text)
    assert "On-Chain Leaf Hash" not in text
    assert "verify_evidence(report_id, screening_hash)" in text


def test_pdf_states_market_prices_are_mock_fixture() -> None:
    text = extract_text(render_pdf(make_report()))

    assert "cached mock fixture for screening purposes" in text
    assert "live external feeds are not integrated" in text


def test_pdf_shows_stellar_expert_link_when_anchor_tx_is_present() -> None:
    text = extract_text(render_pdf(make_report(), anchor_tx=ANCHOR_TX))

    assert "Verified on Stellar" in text
    assert (
        f"https://stellar.expert/explorer/testnet/tx/{ANCHOR_TX}" in text
    )


def test_pdf_states_blockchain_anchored_proof_when_anchor_tx_is_present() -> None:
    report = make_report()
    text = extract_text(render_pdf(report, anchor_tx=ANCHOR_TX))

    assert "Blockchain-Anchored Proof (Stellar Testnet)" in text
    assert "tamper-evident proof of the data at generation time" in text
    assert "not a verified carbon credit" in text
    assert "Local Evidence Hash" not in text
    assert re.search(
        r"On-Chain Leaf Hash \(Stellar Testnet\)\s+"
        + hashlib.sha256(b"\x00" + bytes.fromhex(report.screening_hash)).hexdigest(),
        text,
    )


def test_pdf_renders_negative_cash_flow_warning_and_unavailable_payback() -> None:
    assumptions = dict(ASSUMPTIONS)
    assumptions["syngas_price_usd_per_kmol"] = 0.0
    assumptions["carbon_credit_price_usd_per_tonne_co2e"] = 0.0
    text = extract_text(render_pdf(make_report(assumptions)))

    assert "Annual net profit is negative" in text
    assert "Clean fuel output price is zero" in text
    assert "Environmental revenue price is zero" in text
    assert "Syngas price is zero" not in text
    assert "Carbon-credit price is zero" not in text
    assert "Not available" in text


def test_render_pdf_writes_no_files(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.chdir(tmp_path)

    render_pdf(make_report())

    assert list(tmp_path.rglob("*")) == []
