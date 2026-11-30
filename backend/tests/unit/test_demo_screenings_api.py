from __future__ import annotations

import pytest
from fastapi.testclient import TestClient


def test_demo_screenings_returns_three_seeded_reports(client: TestClient) -> None:
    response = client.get("/api/v1/demo/screenings")

    assert response.status_code == 200
    items = response.json()
    assert len(items) == 3
    assert [item["location"] for item in items] == [
        "Delta State",
        "Rivers State",
        "Akwa Ibom State",
    ]
    assert len({item["id"] for item in items}) == 3
    for item in items:
        assert item["label"]
        assert item["response"]["warnings"] == []
        assert item["response"]["financials"]["payback_years"] > 0
        assert item["request"]["assumptions"]["co2_utilization_fraction"] == 0.4


def test_demo_screenings_match_calibrated_economics(client: TestClient) -> None:
    items = client.get("/api/v1/demo/screenings").json()
    forcados, bonny, qua_iboe = items

    assert forcados["response"]["financials"]["annual_net_cash_flow_usd"] == pytest.approx(
        7_635_983.8, abs=1.0
    )
    assert forcados["response"]["financials"]["roi_pct"] == pytest.approx(152.72, abs=0.01)
    assert forcados["response"]["financials"]["payback_years"] == pytest.approx(
        0.6548, abs=0.0001
    )

    assert bonny["response"]["financials"]["payback_years"] == pytest.approx(
        1.9462, abs=0.01
    )
    assert bonny["response"]["financials"]["roi_pct"] == pytest.approx(51.38, abs=0.1)

    assert qua_iboe["response"]["financials"]["payback_years"] == pytest.approx(
        0.6684, abs=0.01
    )
    assert qua_iboe["response"]["financials"]["roi_pct"] == pytest.approx(149.61, abs=0.1)


def test_demo_screenings_require_authentication(anonymous_client: TestClient) -> None:
    response = anonymous_client.get("/api/v1/demo/screenings")

    assert response.status_code == 401
