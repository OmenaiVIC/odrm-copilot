from __future__ import annotations

from typing import Any, Literal
from uuid import uuid4

from sqlalchemy import JSON, CheckConstraint, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from odrm.auth.models import Base

REPORT_ANCHOR_STATUSES: frozenset[str] = frozenset(
    {"pending", "anchored", "failed"}
)
ReportAnchorStatus = Literal["pending", "anchored", "failed"]


class Report(Base):
    __tablename__ = "reports"
    __table_args__ = (
        CheckConstraint(
            "length(sha256) = 64",
            name="ck_reports_sha256_length",
        ),
        CheckConstraint(
            "length(screening_hash) = 64",
            name="ck_reports_screening_hash_length",
        ),
        CheckConstraint(
            "length(merkle_root) = 64",
            name="ck_reports_merkle_root_length",
        ),
        CheckConstraint(
            "anchor_status IN ('pending', 'anchored', 'failed')",
            name="ck_reports_anchor_status",
        ),
        Index("ix_reports_generated_at_report_id", "generated_at", "report_id"),
    )

    report_id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid4()),
    )
    canonical_payload: Mapped[str] = mapped_column(Text, nullable=False)
    sha256: Mapped[str] = mapped_column(String(64), nullable=False)
    request_snapshot: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False)
    response_snapshot: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False)
    screening_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    merkle_root: Mapped[str] = mapped_column(String(64), nullable=False)
    anchor_status: Mapped[str] = mapped_column(
        String(16),
        default="pending",
        server_default="pending",
        nullable=False,
    )
    anchor_tx: Mapped[str | None] = mapped_column(String(128), nullable=True)
    generated_at: Mapped[str] = mapped_column(String(32), nullable=False)

    def __repr__(self) -> str:
        return (
            f"Report(report_id={self.report_id!r}, "
            f"anchor_status={self.anchor_status!r})"
        )
