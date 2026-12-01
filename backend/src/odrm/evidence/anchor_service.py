from __future__ import annotations

import asyncio
import logging

from odrm.evidence.anchor import SorobanAnchorClient
from odrm.reporting.repository import ReportRecord, ReportRepository

logger = logging.getLogger(__name__)


class AnchorService:
    def __init__(
        self,
        report_repository: ReportRepository,
        soroban_client: SorobanAnchorClient,
        *,
        enabled: bool = False,
    ) -> None:
        self._report_repository = report_repository
        self._soroban_client = soroban_client
        self._enabled = enabled

    def anchor_report(self, report_id: str) -> ReportRecord | None:
        record = self._report_repository.get(report_id)
        if record is None:
            return None
        if not self._enabled or record.anchor_status == "anchored":
            return record

        try:
            tx_hash = self._soroban_client.anchor(report_id, record.screening_hash)
        except Exception as exc:
            logger.warning(
                "Anchoring failed for report %s: %s",
                report_id,
                type(exc).__name__,
            )
            self._report_repository.update_anchor_status(
                report_id,
                status="failed",
                anchor_tx=None,
            )
            return self._report_repository.get(report_id)

        self._report_repository.update_anchor_status(
            report_id,
            status="anchored",
            anchor_tx=tx_hash,
        )
        return self._report_repository.get(report_id)

    async def anchor_report_async(self, report_id: str) -> ReportRecord | None:
        return await asyncio.to_thread(self.anchor_report, report_id)
