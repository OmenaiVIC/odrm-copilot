from __future__ import annotations

import pytest
from fastapi.testclient import TestClient


def test_demo_screenings_returns_three_seeded_reports(client: TestClient) -> None:
    response = client.get("/api/v1/demo/screenings")

    assert response.status_code == 200
    items = response.json()
    assert len(items) == 3
    assert [item["location"] for item in items] == [
        "Permian Basin, TX",
        "Eagle Ford, TX",
        "Bakken, ND",
    ]
    assert len({item["id"] for item in items}) == 3
    for item in items:
        assert item["label"]
        assert item["response"]["warnings"] == []
        assert item["response"]["financials"]["payback_years"] > 0
        assert item["request"]["assumptions"]["co2_utilization_fraction"] == 0.4


def test_demo_screenings_match_calibrated_economics(client: TestClient) -> None:
    items = client.get("/api/v1/demo/screenings").json()
    permian, eagle_ford, bakken = items

    assert permian["response"]["financials"]["annual_net_cash_flow_usd"] == pytest.approx(
        7_635_983.8, abs=1.0
    )
    assert permian["response"]["financials"]["roi_pct"] == pytest.approx(152.72, abs=0.01)
    assert permian["response"]["financials"]["payback_years"] == pytest.approx(
        0.6548, abs=0.0001
    )

    assert eagle_ford["response"]["financials"]["payback_years"] == pytest.approx(
        1.9462, abs=0.01
    )
    assert eagle_ford["response"]["financials"]["roi_pct"] == pytest.approx(51.38, abs=0.1)

    assert bakken["response"]["financials"]["payback_years"] == pytest.approx(
        0.6684, abs=0.01
    )
    assert bakken["response"]["financials"]["roi_pct"] == pytest.approx(149.61, abs=0.1)


def test_demo_screenings_require_authentication(anonymous_client: TestClient) -> None:
    response = anonymous_client.get("/api/v1/demo/screenings")

    assert response.status_code == 401
