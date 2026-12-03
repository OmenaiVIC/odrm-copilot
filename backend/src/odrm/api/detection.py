from __future__ import annotations

from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, ConfigDict

from odrm.auth.dependencies import get_current_user
from odrm.core.hotspot_profiles import get_hotspot_profile
from odrm.detection.base import DetectionSource, Hotspot

router = APIRouter(dependencies=[Depends(get_current_user)])


class HotspotFinancialProfileResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    feed_rate: str
    capex: str


class HotspotDetail(Hotspot):
    financials: HotspotFinancialProfileResponse


def _hotspot_not_found(hotspot_id: str) -> HTTPException:
    return HTTPException(
        status_code=404,
        detail={
            "code": "HOTSPOT_NOT_FOUND",
            "message": f"Hotspot {hotspot_id!r} was not found.",
        },
    )


def _parse_bbox(raw: str) -> tuple[float, float, float, float]:
    parts = raw.split(",")
    if len(parts) != 4:
        raise ValueError(
            "bbox must contain exactly four comma-separated values: "
            "min_latitude,min_longitude,max_latitude,max_longitude"
        )
    try:
        min_latitude, min_longitude, max_latitude, max_longitude = (
            float(part) for part in parts
        )
    except ValueError as exc:
        raise ValueError("bbox values must be numbers") from exc
    return (min_latitude, min_longitude, max_latitude, max_longitude)


@router.get("/detection/hotspots", response_model=list[Hotspot])
async def list_detection_hotspots(
    req: Request,
    bbox: Annotated[
        str | None,
        Query(
            description=(
                "Bounding box as "
                "min_latitude,min_longitude,max_latitude,max_longitude"
            )
        ),
    ] = None,
    since: Annotated[
        datetime | None,
        Query(description="Only return hotspots detected at or after this time."),
    ] = None,
) -> list[Hotspot]:
    source: DetectionSource = req.app.state.detection_source
    try:
        parsed_bbox = _parse_bbox(bbox) if bbox is not None else None
        return await source.fetch_hotspots(bbox=parsed_bbox, since=since)
    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail={
                "code": "INVALID_DETECTION_QUERY",
                "message": str(exc),
            },
        ) from exc


@router.get("/detection/hotspots/{hotspot_id}", response_model=HotspotDetail)
async def get_detection_hotspot(hotspot_id: str, req: Request) -> HotspotDetail:
    source: DetectionSource = req.app.state.detection_source
    hotspots = await source.fetch_hotspots()
    hotspot = next((item for item in hotspots if item.id == hotspot_id), None)
    if hotspot is None:
        raise _hotspot_not_found(hotspot_id)

    profile = get_hotspot_profile(hotspot.id)
    if profile is None:
        raise _hotspot_not_found(hotspot_id)

    return HotspotDetail(
        **hotspot.model_dump(),
        financials=HotspotFinancialProfileResponse(**profile),
    )
