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

    assert forcados["request"]["assumptions"]["capex_usd"] == pytest.approx(5_500_000.0)
    assert forcados["response"]["financials"]["annual_net_cash_flow_usd"] == pytest.approx(
        4_234_994.13, abs=1.0
    )
    assert forcados["response"]["financials"]["roi_pct"] == pytest.approx(77.0, abs=0.01)
    assert forcados["response"]["financials"]["payback_years"] == pytest.approx(
        1.2987, abs=0.0001
    )

    assert bonny["request"]["assumptions"]["capex_usd"] == pytest.approx(6_500_000.0)
    assert bonny["response"]["financials"]["payback_years"] == pytest.approx(
        2.1739, abs=0.0001
    )
    assert bonny["response"]["financials"]["roi_pct"] == pytest.approx(46.0, abs=0.01)

    assert qua_iboe["request"]["assumptions"]["capex_usd"] == pytest.approx(8_500_000.0)
    assert qua_iboe["response"]["financials"]["payback_years"] == pytest.approx(
        2.6316, abs=0.0001
    )
    assert qua_iboe["response"]["financials"]["roi_pct"] == pytest.approx(38.0, abs=0.01)

    roi_values = [item["response"]["financials"]["roi_pct"] for item in items]
    assert roi_values == sorted(roi_values, reverse=True)
    assert any(roi < 60.0 for roi in roi_values)


def test_demo_screenings_require_authentication(anonymous_client: TestClient) -> None:
    response = anonymous_client.get("/api/v1/demo/screenings")

    assert response.status_code == 401
