from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict

from odrm.api.schemas import PredictRequest, TeaAssumptions, TeaRequest, TeaResponse
from odrm.api.screening import build_tea_response
from odrm.auth.dependencies import get_current_user

_MODEL_VERSIONS = {
    "ch4_conversion": "v1-20261104T120949Z",
    "syngas_yield_mol_per_mol_ch4": "v1-20261104T121024Z",
}

_GOLDEN_ASSUMPTIONS: dict[str, Any] = {
    "ch4_feed_kmol_per_h": 100.0,
    "natural_gas_price_usd_per_mmbtu": 3.25,
    "syngas_price_usd_per_kmol": 4.10,
    "carbon_credit_price_usd_per_tonne_co2e": 28.50,
    "co2_utilization_fraction": 0.40,
    "capex_usd": 5_000_000.0,
    "opex_pct_of_capex_per_year": 5.0,
    "operating_hours_per_day": 24.0,
    "operating_days_per_year": 330.0,
}

_CONSERVATIVE_ASSUMPTIONS: dict[str, Any] = {
    **_GOLDEN_ASSUMPTIONS,
    "syngas_price_usd_per_kmol": 2.80,
    "capex_usd": 8_000_000.0,
    "opex_pct_of_capex_per_year": 7.5,
}

_FORCADOS_ASSUMPTIONS: dict[str, Any] = {
    **_GOLDEN_ASSUMPTIONS,
    "ch4_feed_kmol_per_h": 57.19,
    "capex_usd": 5_500_000.0,
}

_BONNY_ASSUMPTIONS: dict[str, Any] = {
    **_CONSERVATIVE_ASSUMPTIONS,
    "ch4_feed_kmol_per_h": 73.825,
    "capex_usd": 6_500_000.0,
}

_QUA_IBOE_ASSUMPTIONS: dict[str, Any] = {
    **_GOLDEN_ASSUMPTIONS,
    "ch4_feed_kmol_per_h": 47.281,
    "capex_usd": 8_500_000.0,
}


class DemoScreening(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    label: str
    location: str
    request: TeaRequest
    response: TeaResponse


def _build_screening(
    screening_id: str,
    label: str,
    location: str,
    conditions: dict[str, Any],
    assumptions: dict[str, Any],
    predictions: dict[str, float],
) -> DemoScreening:
    request = TeaRequest(
        conditions=PredictRequest(**conditions),
        assumptions=TeaAssumptions(**assumptions),
    )
    response = build_tea_response(request, predictions, _MODEL_VERSIONS)
    return DemoScreening(
        id=screening_id,
        label=label,
        location=location,
        request=request,
        response=response,
    )


DEMO_SCREENINGS: tuple[DemoScreening, ...] = (
    _build_screening(
        screening_id="forcados-terminal-delta",
        label="Forcados terminal flare cluster",
        location="Delta State",
        conditions={
            "temperature_c": 800.0,
            "pressure_bar": 10.0,
            "ch4_o2_ratio": 2.0,
            "co2_ch4_ratio": 0.5,
            "h2o_ch4_ratio": 0.2,
            "ghsv_per_h": 5000.0,
            "catalyst": "Ni/Al2O3",
            "catalyst_loading_wt_pct": 10.0,
            "n2_dilution_mol_pct": None,
        },
        assumptions=_FORCADOS_ASSUMPTIONS,
        predictions={
            "ch4_conversion": 0.8896689414978027,
            "syngas_yield_mol_per_mol_ch4": 2.970041036605835,
        },
    ),
    _build_screening(
        screening_id="bonny-gas-plant-rivers",
        label="Bonny gas plant flow station",
        location="Rivers State",
        conditions={
            "temperature_c": 780.0,
            "pressure_bar": 8.0,
            "ch4_o2_ratio": 1.9,
            "co2_ch4_ratio": 0.6,
            "h2o_ch4_ratio": 0.25,
            "ghsv_per_h": 4200.0,
            "catalyst": "Ni-MgO",
            "catalyst_loading_wt_pct": 8.0,
            "n2_dilution_mol_pct": 2.0,
        },
        assumptions=_BONNY_ASSUMPTIONS,
        predictions={
            "ch4_conversion": 0.9358344078063965,
            "syngas_yield_mol_per_mol_ch4": 2.8991122245788574,
        },
    ),
    _build_screening(
        screening_id="qua-iboe-offshore-akwa-ibom",
        label="Qua Iboe offshore platform",
        location="Akwa Ibom State",
        conditions={
            "temperature_c": 820.0,
            "pressure_bar": 12.0,
            "ch4_o2_ratio": 2.2,
            "co2_ch4_ratio": 0.4,
            "h2o_ch4_ratio": 0.15,
            "ghsv_per_h": 6000.0,
            "catalyst": "Rh",
            "catalyst_loading_wt_pct": 5.0,
            "n2_dilution_mol_pct": None,
        },
        assumptions=_QUA_IBOE_ASSUMPTIONS,
        predictions={
            "ch4_conversion": 0.8828096389770508,
            "syngas_yield_mol_per_mol_ch4": 2.9343693256378174,
        },
    ),
)

router = APIRouter(
    prefix="/demo",
    tags=["demo"],
    dependencies=[Depends(get_current_user)],
)


@router.get("/screenings", response_model=list[DemoScreening])
def list_demo_screenings() -> list[DemoScreening]:
    return list(DEMO_SCREENINGS)
