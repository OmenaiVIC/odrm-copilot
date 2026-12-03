export const MOLAR_VOLUME_NM3_PER_KMOL = 22.414;
export const BASE_CAPEX_USD = 5_000_000;
export const BASE_CAPACITY_KMOL_PER_H = 50;
export const CAPEX_SCALING_EXPONENT = 0.6;
export const DEFAULT_LOCATION_FACTOR = 1;

export function estimateFeedRate(
  flareVolumeNm3PerH: number,
  methaneConcentration: number,
): number {
  return (flareVolumeNm3PerH * methaneConcentration) / MOLAR_VOLUME_NM3_PER_KMOL;
}

export function estimateCapexUsd(
  capacityKmolPerH: number,
  locationFactor: number = DEFAULT_LOCATION_FACTOR,
): number {
  return (
    BASE_CAPEX_USD *
    (capacityKmolPerH / BASE_CAPACITY_KMOL_PER_H) ** CAPEX_SCALING_EXPONENT *
    locationFactor
  );
}

export function optionalNumber(value: string | undefined): number | null {
  if (value === undefined || value.trim() === '') {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}
