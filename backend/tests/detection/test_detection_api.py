"""Integration tests for the detection hotspots API route."""

from __future__ import annotations

from typing import Any

import pytest

pytestmark = pytest.mark.integration

HOTSPOTS_PATH = "/api/v1/detection/hotspots"
EXPECTED_IDS = [f"mock-nogiet-{index:03d}" for index in range(1, 7)]
EXPECTED_FIELDS = {
    "id",
    "latitude",
    "longitude",
    "intensity_ppb",
    "detected_at",
    "source",
}
EXPECTED_FINANCIALS = {
    "mock-nogiet-001": {"feed_rate": "57.19", "capex": "5500000"},
    "mock-nogiet-002": {"feed_rate": "73.83", "capex": "6500000"},
    "mock-nogiet-003": {"feed_rate": "47.28", "capex": "8500000"},
    "mock-nogiet-004": {"feed_rate": "60.00", "capex": "6000000"},
    "mock-nogiet-005": {"feed_rate": "40.00", "capex": "5000000"},
    "mock-nogiet-006": {"feed_rate": "25.00", "capex": "3500000"},
}


def test_detection_endpoint_requires_auth(anonymous_client: Any) -> None:
    response = anonymous_client.get(HOTSPOTS_PATH)
    assert response.status_code == 401
    assert response.json()["detail"]["code"] == "UNAUTHORIZED"


def test_detection_endpoint_returns_all_fixtures(client: Any) -> None:
    response = client.get(HOTSPOTS_PATH)
    assert response.status_code == 200
    payload = response.json()
    assert isinstance(payload, list)
    assert [hotspot["id"] for hotspot in payload] == EXPECTED_IDS
    assert all(set(hotspot) == EXPECTED_FIELDS for hotspot in payload)
    assert all(hotspot["source"] == "mock_nogiet" for hotspot in payload)


def test_detection_endpoint_filters_by_bbox(client: Any) -> None:
    response = client.get(
        HOTSPOTS_PATH,
        params={"bbox": "4.80,7.00,4.83,7.06"},
    )
    assert response.status_code == 200
    assert [hotspot["id"] for hotspot in response.json()] == [
        "mock-nogiet-001",
        "mock-nogiet-005",
    ]


def test_detection_endpoint_filters_by_since(client: Any) -> None:
    response = client.get(
        HOTSPOTS_PATH,
        params={"since": "2026-02-01T00:00:00Z"},
    )
    assert response.status_code == 200
    assert [hotspot["id"] for hotspot in response.json()] == [
        "mock-nogiet-004",
        "mock-nogiet-005",
        "mock-nogiet-006",
    ]


@pytest.mark.parametrize(
    "bbox",
    [
        "4.80,7.00,4.83",
        "91.0,7.00,92.0,7.06",
        "4.80,7.00,nan,7.06",
    ],
)
def test_detection_endpoint_rejects_invalid_bbox(
    client: Any,
    bbox: str,
) -> None:
    response = client.get(HOTSPOTS_PATH, params={"bbox": bbox})
    assert response.status_code == 422
    assert response.json()["detail"]["code"] == "INVALID_DETECTION_QUERY"


def test_detection_endpoint_rejects_naive_since(client: Any) -> None:
    response = client.get(
        HOTSPOTS_PATH,
        params={"since": "2026-02-01T00:00:00"},
    )
    assert response.status_code == 422
    assert response.json()["detail"]["code"] == "INVALID_DETECTION_QUERY"


def test_detection_detail_returns_validated_financials(client: Any) -> None:
    response = client.get(f"{HOTSPOTS_PATH}/mock-nogiet-003")
    assert response.status_code == 200
    payload = response.json()
    assert payload["id"] == "mock-nogiet-003"
    assert payload["source"] == "mock_nogiet"
    assert set(payload) == EXPECTED_FIELDS | {"financials"}
    assert payload["financials"] == EXPECTED_FINANCIALS["mock-nogiet-003"]


def test_detection_detail_requires_auth(anonymous_client: Any) -> None:
    response = anonymous_client.get(f"{HOTSPOTS_PATH}/mock-nogiet-001")
    assert response.status_code == 401


def test_detection_detail_returns_404_for_unknown_hotspot(client: Any) -> None:
    response = client.get(f"{HOTSPOTS_PATH}/does-not-exist")
    assert response.status_code == 404
    assert response.json()["detail"]["code"] == "HOTSPOT_NOT_FOUND"
