import type { Hotspot, HotspotFinancialProfile } from '@/lib/types';

export type MapHotspotStatus =
  | 'active'
  | 'active-critical'
  | 'high-viability'
  | 'under-review';

export interface MapHotspotProfile {
  siteName: string;
  status: MapHotspotStatus;
  estimatedAnnualRevenueUsd: number;
  estimatedAnnualNetProfitUsd: number;
  estimatedCapexUsd: number;
  estimatedCo2TonnesPerYear: number;
}

export interface MapHotspot extends Hotspot {
  statusLabel: string;
  color: string;
  siteName: string;
  estimatedAnnualRevenueUsd: number;
  estimatedAnnualNetProfitUsd: number;
  estimatedCapexUsd: number;
  estimatedCo2TonnesPerYear: number;
  financials: HotspotFinancialProfile;
}

export interface HeroKpiTotals {
  totalCo2TonnesPerYear: number;
  equivalentCars: number;
  annualNetProfitUsd: number;
  breakEvenMonths: number | null;
}

export const STATUS_LABELS: Record<MapHotspotStatus, string> = {
  active: 'Active Uncaptured Flare',
  'active-critical': 'Priority Uncaptured Flare',
  'high-viability': 'High-Viability Simulated Site',
  'under-review': 'Under Review',
};

export const STATUS_COLORS: Record<MapHotspotStatus, string> = {
  active: '#b45309',
  'active-critical': '#b91c1c',
  'high-viability': '#0f766e',
  'under-review': '#4b5563',
};

const PROFILES: Record<string, MapHotspotProfile> = {
  '001': {
    siteName: 'Forcados Terminal',
    status: 'active',
    estimatedAnnualRevenueUsd: 4_800_000,
    estimatedAnnualNetProfitUsd: 1_900_000,
    estimatedCapexUsd: 5_500_000,
    estimatedCo2TonnesPerYear: 18_500,
  },
  '002': {
    siteName: 'Bonny Gas Plant',
    status: 'high-viability',
    estimatedAnnualRevenueUsd: 3_100_000,
    estimatedAnnualNetProfitUsd: 1_200_000,
    estimatedCapexUsd: 6_500_000,
    estimatedCo2TonnesPerYear: 12_400,
  },
  '003': {
    siteName: 'Qua Iboe Platform',
    status: 'under-review',
    estimatedAnnualRevenueUsd: 2_200_000,
    estimatedAnnualNetProfitUsd: 800_000,
    estimatedCapexUsd: 8_500_000,
    estimatedCo2TonnesPerYear: 9_800,
  },
  '004': {
    siteName: 'Escravos Terminal',
    status: 'active-critical',
    estimatedAnnualRevenueUsd: 5_600_000,
    estimatedAnnualNetProfitUsd: 2_400_000,
    estimatedCapexUsd: 7_000_000,
    estimatedCo2TonnesPerYear: 24_200,
  },
  '005': {
    siteName: 'Brass River',
    status: 'high-viability',
    estimatedAnnualRevenueUsd: 3_800_000,
    estimatedAnnualNetProfitUsd: 1_500_000,
    estimatedCapexUsd: 6_000_000,
    estimatedCo2TonnesPerYear: 14_600,
  },
  '006': {
    siteName: 'Pennington',
    status: 'under-review',
    estimatedAnnualRevenueUsd: 1_900_000,
    estimatedAnnualNetProfitUsd: 600_000,
    estimatedCapexUsd: 4_500_000,
    estimatedCo2TonnesPerYear: 7_300,
  },
};

// Validated Phase 1 profiles mirrored from
// backend/src/odrm/core/hotspot_profiles.py so the form can be pre-filled
// immediately, with the hotspot detail endpoint as the server source of truth.
const FINANCIAL_PROFILES: Record<string, HotspotFinancialProfile> = {
  '001': { feed_rate: '57.19', capex: '5500000' },
  '002': { feed_rate: '73.83', capex: '6500000' },
  '003': { feed_rate: '47.28', capex: '8500000' },
  '004': { feed_rate: '60.00', capex: '6000000' },
  '005': { feed_rate: '40.00', capex: '5000000' },
  '006': { feed_rate: '25.00', capex: '3500000' },
};

const DEFAULT_FINANCIAL_PROFILE: HotspotFinancialProfile = {
  feed_rate: '57.19',
  capex: '5500000',
};

const CAR_CO2_TONNES_PER_YEAR = 4.6;

function siteSuffix(id: string): string {
  return id.split('-').pop() ?? id;
}

function fallbackProfile(hotspot: Hotspot): MapHotspotProfile {
  const scale = hotspot.intensity_ppb / 2450;
  return {
    siteName: `Detected Flare Site ${siteSuffix(hotspot.id) || hotspot.id}`,
    status: 'under-review',
    estimatedAnnualRevenueUsd: 1_500_000 * scale,
    estimatedAnnualNetProfitUsd: 600_000 * scale,
    estimatedCapexUsd: 5_000_000 * scale,
    estimatedCo2TonnesPerYear: 8_000 * scale,
  };
}

export function toMapHotspot(hotspot: Hotspot): MapHotspot {
  const suffix = siteSuffix(hotspot.id);
  const profile = PROFILES[suffix] ?? fallbackProfile(hotspot);
  return {
    ...hotspot,
    ...profile,
    financials: FINANCIAL_PROFILES[suffix] ?? DEFAULT_FINANCIAL_PROFILE,
    statusLabel: STATUS_LABELS[profile.status],
    color: STATUS_COLORS[profile.status],
  };
}

export function buildHeroKpis(hotspots: MapHotspot[]): HeroKpiTotals {
  const totals = hotspots.reduce(
    (accumulator, hotspot) => ({
      totalCo2TonnesPerYear:
        accumulator.totalCo2TonnesPerYear + hotspot.estimatedCo2TonnesPerYear,
      annualNetProfitUsd:
        accumulator.annualNetProfitUsd + hotspot.estimatedAnnualNetProfitUsd,
      estimatedCapexUsd:
        accumulator.estimatedCapexUsd + hotspot.estimatedCapexUsd,
    }),
    {
      totalCo2TonnesPerYear: 0,
      annualNetProfitUsd: 0,
      estimatedCapexUsd: 0,
    },
  );

  return {
    totalCo2TonnesPerYear: totals.totalCo2TonnesPerYear,
    equivalentCars: Math.round(totals.totalCo2TonnesPerYear / CAR_CO2_TONNES_PER_YEAR),
    annualNetProfitUsd: totals.annualNetProfitUsd,
    breakEvenMonths:
      totals.annualNetProfitUsd > 0
        ? Math.round((totals.estimatedCapexUsd / totals.annualNetProfitUsd) * 12)
        : null,
  };
}
