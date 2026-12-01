from __future__ import annotations

from collections.abc import Iterator
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect
from sqlalchemy.engine import Engine

from odrm.core.config import get_settings

pytestmark = pytest.mark.integration

MIGRATIONS_DIR = Path(__file__).resolve().parents[2] / "migrations"
REVISION_0004 = "0004_evidence_chain"
REVISION_0005 = "0005_reports"


@pytest.fixture()
def migration_database(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> Iterator[tuple[Config, Engine]]:
    database_url = f"sqlite:///{tmp_path / 'migration.db'}"
    monkeypatch.setenv("ODRM_DATABASE_URL", database_url)
    get_settings.cache_clear()

    config = Config()
    config.set_main_option("script_location", str(MIGRATIONS_DIR))
    config.set_main_option("sqlalchemy.url", database_url)

    engine = create_engine(database_url)
    try:
        yield config, engine
    finally:
        engine.dispose()
        get_settings.cache_clear()


def test_reports_migration_upgrade_and_downgrade(
    migration_database: tuple[Config, Engine],
) -> None:
    config, engine = migration_database
    command.upgrade(config, REVISION_0004)
    command.upgrade(config, REVISION_0005)

    inspector = inspect(engine)
    tables = set(inspector.get_table_names())
    assert "reports" in tables

    columns = {
        column["name"]: column for column in inspector.get_columns("reports")
    }
    for name in (
        "report_id",
        "canonical_payload",
        "sha256",
        "request_snapshot",
        "response_snapshot",
        "screening_hash",
        "merkle_root",
        "anchor_status",
        "generated_at",
    ):
        assert columns[name]["nullable"] is False
    assert columns["anchor_tx"]["nullable"] is True

    checks = {
        check["name"] for check in inspector.get_check_constraints("reports")
    }
    assert {
        "ck_reports_sha256_length",
        "ck_reports_screening_hash_length",
        "ck_reports_merkle_root_length",
        "ck_reports_anchor_status",
    } <= checks

    indexes = {
        index["name"] for index in inspector.get_indexes("reports")
    }
    assert "ix_reports_generated_at_report_id" in indexes

    command.downgrade(config, REVISION_0004)

    downgraded = inspect(engine)
    remaining = set(downgraded.get_table_names())
    assert "reports" not in remaining
    assert "evidence_batches" in remaining
    assert "users" in remaining
