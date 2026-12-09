from __future__ import annotations

import io
from typing import Any

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.worksheet import Worksheet

from odrm.reporting.content import CURRENCY, SCHEMA_VERSION
from odrm.reporting.pdf import _get_blockchain_anchor
from odrm.reporting.repository import ReportRecord

_HEADER_FILL = PatternFill("solid", fgColor="0F2A43")
_HEADER_FONT = Font(color="FFFFFF", bold=True)
_SECTION_FONT = Font(color="0F2A43", bold=True, size=13)


def _header(sheet: Worksheet, row: int, values: list[str]) -> None:
    for column, value in enumerate(values, start=1):
        cell = sheet.cell(row=row, column=column, value=value)
        cell.fill = _HEADER_FILL
        cell.font = _HEADER_FONT
        cell.alignment = Alignment(vertical="center")


def _title(sheet: Worksheet, row: int, value: str) -> None:
    cell = sheet.cell(row=row, column=1, value=value)
    cell.font = _SECTION_FONT


def _column_widths(sheet: Worksheet, widths: list[int]) -> None:
    for index, width in enumerate(widths, start=1):
        sheet.column_dimensions[get_column_letter(index)].width = width


def _anchor_explorer_url(tx_hash: str | None) -> str:
    if not tx_hash:
        return "Not anchored"
    return f"https://stellar.expert/explorer/testnet/tx/{tx_hash}"


def _summary_sheet(sheet: Worksheet, record: ReportRecord) -> None:
    _title(sheet, 1, "ODRM ESG Screening Report")
    anchor = _get_blockchain_anchor(record.screening_hash)
    leaf_label = (
        "On-Chain Leaf Hash (Stellar Testnet)"
        if record.anchor_tx
        else "Local Evidence Hash"
    )
    rows: list[tuple[str, Any]] = [
        ("Report ID", record.report_id),
        ("Generated at (UTC)", record.generated_at),
        ("Schema version", SCHEMA_VERSION),
        ("Currency", CURRENCY),
        ("SHA-256 integrity digest", record.sha256),
        ("Blockchain Network", anchor["network"]),
        ("Contract ID", anchor["contract_id"]),
        (leaf_label, anchor["onchain_leaf"]),
        ("Screening hash", record.screening_hash),
        ("Merkle root (single-leaf commitment)", record.merkle_root),
        ("Anchor status", record.anchor_status),
        ("Stellar transaction hash", record.anchor_tx or "Not anchored"),
    ]
    for offset, (label, value) in enumerate(rows, start=3):
        sheet.cell(row=offset, column=1, value=label).font = Font(bold=True)
        sheet.cell(row=offset, column=2, value=value)

    predictions = record.response_snapshot.get("predictions", {})
    financials = record.response_snapshot.get("financials", {})
    _title(sheet, 17, "Screening KPIs")
    metrics: list[tuple[str, Any]] = [
        ("CH4 conversion", predictions.get("ch4_conversion")),
        (
            "Syngas yield (mol/mol CH4)",
            predictions.get("syngas_yield_mol_per_mol_ch4"),
        ),
        ("Annual net cash flow (USD)", financials.get("annual_net_cash_flow_usd")),
        ("ROI (%)", financials.get("roi_pct")),
        ("Payback (years)", financials.get("payback_years")),
    ]
    for offset, (label, value) in enumerate(metrics, start=18):
        sheet.cell(row=offset, column=1, value=label).font = Font(bold=True)
        sheet.cell(row=offset, column=2, value=value)

    _column_widths(sheet, [38, 72])


def _financial_sheet(sheet: Worksheet, record: ReportRecord) -> None:
    _title(sheet, 1, "Financial Model")
    financials = record.response_snapshot.get("financials", {})
    _header(sheet, 3, ["Metric", "Value"])
    for row, (key, value) in enumerate(financials.items(), start=4):
        sheet.cell(row=row, column=1, value=key)
        sheet.cell(row=row, column=2, value=value)
    _column_widths(sheet, [40, 28])


def _assumptions_sheet(sheet: Worksheet, record: ReportRecord) -> None:
    _title(sheet, 1, "Request Assumptions")
    request = record.request_snapshot
    row = 3
    for section in ("conditions", "assumptions"):
        _header(sheet, row, [section.replace("_", " ").title(), "Value"])
        row += 1
        for key, value in request.get(section, {}).items():
            sheet.cell(row=row, column=1, value=key)
            sheet.cell(row=row, column=2, value=value)
            row += 1
        row += 1
    _column_widths(sheet, [40, 28])


def _audit_sheet(sheet: Worksheet, record: ReportRecord) -> None:
    _title(sheet, 1, "Cryptographic Audit")
    _header(sheet, 3, ["Field", "Value"])
    rows: list[tuple[str, Any]] = [
        ("Report ID", record.report_id),
        ("SHA-256", record.sha256),
        ("Screening hash", record.screening_hash),
        ("Merkle root (single-leaf commitment)", record.merkle_root),
        ("Commitment formula", "SHA256(0x00 || screening_hash)"),
        ("Anchor status", record.anchor_status),
        ("Stellar transaction hash", record.anchor_tx or "Not anchored"),
        ("Stellar Explorer", _anchor_explorer_url(record.anchor_tx)),
    ]
    for row, (label, value) in enumerate(rows, start=4):
        sheet.cell(row=row, column=1, value=label).font = Font(bold=True)
        sheet.cell(row=row, column=2, value=value)
    sheet.cell(
        row=14,
        column=1,
        value=(
            "The SHA-256 value is the digest of the canonical JSON payload. "
            "The Merkle root is the single-leaf commitment submitted to the "
            "Soroban evidence contract."
        ),
    )
    sheet.merge_cells(start_row=14, start_column=1, end_row=14, end_column=2)
    sheet.cell(row=14, column=1).alignment = Alignment(wrap_text=True, vertical="top")
    _column_widths(sheet, [40, 80])


def _payload_sheet(sheet: Worksheet, record: ReportRecord) -> None:
    _title(sheet, 1, "Canonical Payload")
    sheet.cell(row=3, column=1, value=record.canonical_payload)
    sheet.cell(row=3, column=1).alignment = Alignment(wrap_text=True, vertical="top")
    sheet.column_dimensions["A"].width = 160


def render_workbook(record: ReportRecord) -> bytes:
    workbook = Workbook()
    summary = workbook.active
    summary.title = "Summary"
    _summary_sheet(summary, record)
    _financial_sheet(workbook.create_sheet("Financials"), record)
    _assumptions_sheet(workbook.create_sheet("Assumptions"), record)
    _audit_sheet(workbook.create_sheet("Cryptographic Audit"), record)
    _payload_sheet(workbook.create_sheet("Canonical Payload"), record)

    buffer = io.BytesIO()
    workbook.save(buffer)
    return buffer.getvalue()


__all__ = ["render_workbook"]
