from __future__ import annotations

from collections.abc import Mapping
from types import MappingProxyType
from typing import Final

DEFAULT_OPERATING_HOURS_PER_DAY: Final = 24.0
DEFAULT_OPERATING_DAYS_PER_YEAR: Final = 330.0
DEFAULT_OPEX_PCT_OF_CAPEX_PER_YEAR: Final = 5.0
DEFAULT_CO2_UTILIZATION_FRACTION: Final = 0.4
DEFAULT_BASE_CAPEX_USD: Final = 5_000_000.0
DEFAULT_BASE_CAPACITY_KMOL_PER_H: Final = 50.0
DEFAULT_CAPEX_SCALING_EXPONENT: Final = 0.6
DEFAULT_LOCATION_FACTOR: Final = 1.0

ENGINEERING_DEFAULT_PROVENANCE: Final[Mapping[str, str]] = MappingProxyType(
    {
        "DEFAULT_OPERATING_HOURS_PER_DAY": (
            "Screening assumption: continuous steady-state operation; caller-overridable."
        ),
        "DEFAULT_OPERATING_DAYS_PER_YEAR": (
            "Screening assumption: conservative 90.4 % availability; caller-overridable."
        ),
        "DEFAULT_OPEX_PCT_OF_CAPEX_PER_YEAR": (
            "Screening assumption: lumps maintenance, labour, overhead and consumables "
            "into one annual charge; caller-overridable."
        ),
        "DEFAULT_CO2_UTILIZATION_FRACTION": (
            "Screening default: 40 % of produced CO2 is assumed utilized for credit "
            "value; caller-overridable."
        ),
        "DEFAULT_BASE_CAPEX_USD": (
            "Reference installed cost for a 50 kmol/h methane-feed plant, used by the "
            "Six-Tenths Rule screening estimate; caller-overridable."
        ),
        "DEFAULT_BASE_CAPACITY_KMOL_PER_H": (
            "Reference nameplate capacity paired with DEFAULT_BASE_CAPEX_USD; "
            "caller-overridable."
        ),
        "DEFAULT_CAPEX_SCALING_EXPONENT": (
            "Six-Tenths Rule exponent for capacity scaling of screening-level CAPEX; "
            "caller-overridable."
        ),
        "DEFAULT_LOCATION_FACTOR": (
            "Neutral location multiplier for the CAPEX estimate; callers may supply a "
            "regional adjustment."
        ),
    }
)
