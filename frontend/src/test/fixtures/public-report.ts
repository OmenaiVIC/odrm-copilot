import type { PublicReport } from '@/lib/types';

export const PUBLIC_REPORT: PublicReport = {
  report_id: '11111111-1111-4111-8111-111111111111',
  generated_at: '2026-12-01T10:15:00Z',
  schema_version: 'esg-report/v1',
  sha256: 'a'.repeat(64),
  screening_hash: 'b'.repeat(64),
  merkle_root: 'c'.repeat(64),
  anchor_status: 'anchored',
  anchor_tx: 'd'.repeat(64),
  canonical_payload: '{"schema_version":"esg-report/v1","report_id":"fixture"}',
  request: {
    conditions: {
      temperature_c: 750,
      pressure_bar: 1,
      ch4_o2_ratio: 2,
      co2_ch4_ratio: 1,
      h2o_ch4_ratio: 0.5,
      ghsv_per_h: 12000,
      catalyst: 'Ni/Al2O3',
    },
    assumptions: {
      ch4_feed_kmol_per_h: 100,
      natural_gas_price_usd_per_mmbtu: 3.25,
      syngas_price_usd_per_kmol: 450,
      carbon_credit_price_usd_per_tonne_co2e: 25,
      co2_utilization_fraction: 0.9,
      capex_usd: 1800000,
    },
  },
  response: {
    predictions: {
      ch4_conversion: 0.92,
      syngas_yield_mol_per_mol_ch4: 1.84,
    },
    model_versions: {
      ch4_conversion: 'ch4-conversion-v1',
      syngas_yield_mol_per_mol_ch4: 'syngas-yield-v1',
    },
    financials: {
      syngas_kmol_per_day: 4416,
      syngas_nm3_per_day: 99000,
      syngas_revenue_usd_per_day: 1987200,
      co2_consumed_tonnes_per_day: 10,
      carbon_credit_value_usd_per_day: 250,
      total_revenue_usd_per_day: 1987450,
      feed_cost_usd_per_day: 1200000,
      opex_usd_per_day: 3000,
      net_cash_flow_usd_per_day: 784450,
      annual_net_cash_flow_usd: 286324250,
      roi_pct: 42.5,
      payback_years: 1.5,
      currency: 'USD',
    },
    warnings: [],
  },
};
