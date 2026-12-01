"""persist generated ESG reports

Revision ID: 0005_reports
Revises: 0004_evidence_chain
Create Date: 2026-12-01

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0005_reports"
down_revision: str | None = "0004_evidence_chain"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "reports",
        sa.Column("report_id", sa.String(length=36), nullable=False),
        sa.Column("canonical_payload", sa.Text(), nullable=False),
        sa.Column("sha256", sa.String(length=64), nullable=False),
        sa.Column("request_snapshot", sa.JSON(), nullable=False),
        sa.Column("response_snapshot", sa.JSON(), nullable=False),
        sa.Column("screening_hash", sa.String(length=64), nullable=False),
        sa.Column("merkle_root", sa.String(length=64), nullable=False),
        sa.Column(
            "anchor_status",
            sa.String(length=16),
            server_default="pending",
            nullable=False,
        ),
        sa.Column("anchor_tx", sa.String(length=128), nullable=True),
        sa.Column("generated_at", sa.String(length=32), nullable=False),
        sa.CheckConstraint(
            "length(sha256) = 64",
            name="ck_reports_sha256_length",
        ),
        sa.CheckConstraint(
            "length(screening_hash) = 64",
            name="ck_reports_screening_hash_length",
        ),
        sa.CheckConstraint(
            "length(merkle_root) = 64",
            name="ck_reports_merkle_root_length",
        ),
        sa.CheckConstraint(
            "anchor_status IN ('pending', 'anchored', 'failed')",
            name="ck_reports_anchor_status",
        ),
        sa.PrimaryKeyConstraint("report_id"),
    )
    op.create_index(
        "ix_reports_generated_at_report_id",
        "reports",
        ["generated_at", "report_id"],
    )


def downgrade() -> None:
    op.drop_index(
        "ix_reports_generated_at_report_id",
        table_name="reports",
    )
    op.drop_table("reports")
