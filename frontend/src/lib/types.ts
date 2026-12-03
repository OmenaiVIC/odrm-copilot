export interface MarketPricesResponse {
  natural_gas_price_usd_per_mmbtu: number;
  syngas_price_usd_per_kmol: number;
  carbon_credit_price_usd_per_tonne_co2e: number;
  currency: string;
  source: string;
  is_mock: boolean;
  as_of: string;
  cached: boolean;
  cache_ttl_seconds: number;
}

export interface PredictRequest {
  temperature_c: number;
  pressure_bar: number;
  ch4_o2_ratio: number;
  co2_ch4_ratio: number;
  h2o_ch4_ratio: number;
  ghsv_per_h: number;
  catalyst: string;
  catalyst_loading_wt_pct?: number | null;
  n2_dilution_mol_pct?: number | null;
}

export interface TeaAssumptions {
  ch4_feed_kmol_per_h?: number | null;
  natural_gas_price_usd_per_mmbtu: number;
  syngas_price_usd_per_kmol: number;
  carbon_credit_price_usd_per_tonne_co2e: number;
  co2_utilization_fraction: number;
  capex_usd?: number | null;
  opex_pct_of_capex_per_year?: number;
  operating_hours_per_day?: number;
  operating_days_per_year?: number;
  flare_volume_nm3_per_h?: number | null;
  methane_concentration?: number | null;
  capacity_kmol_per_h?: number | null;
  location_factor?: number | null;
}

export interface TeaRequest {
  conditions: PredictRequest;
  assumptions: TeaAssumptions;
}

export interface TeaFinancials {
  syngas_kmol_per_day: number;
  syngas_nm3_per_day: number;
  syngas_revenue_usd_per_day: number;
  co2_consumed_tonnes_per_day: number;
  carbon_credit_value_usd_per_day: number;
  total_revenue_usd_per_day: number;
  feed_cost_usd_per_day: number;
  opex_usd_per_day: number;
  net_cash_flow_usd_per_day: number;
  annual_net_cash_flow_usd: number;
  roi_pct: number;
  payback_years: number | null;
  currency: string;
}

export interface TeaResponse {
  predictions: {
    ch4_conversion: number;
    syngas_yield_mol_per_mol_ch4: number;
  };
  model_versions: {
    ch4_conversion: string;
    syngas_yield_mol_per_mol_ch4: string;
  };
  financials: TeaFinancials;
  warnings: string[];
}

export type PublicReportAnchorStatus = 'pending' | 'anchored' | 'failed';

export interface PublicReport {
  report_id: string;
  generated_at: string;
  schema_version: 'esg-report/v1';
  sha256: string;
  screening_hash: string;
  merkle_root: string;
  anchor_status: PublicReportAnchorStatus;
  anchor_tx: string | null;
  canonical_payload: string;
  request: TeaRequest;
  response: TeaResponse;
}

export interface DemoScreening {
  id: string;
  label: string;
  location: string;
  request: TeaRequest;
  response: TeaResponse;
}

export type ChatStatus = 'ok' | 'needs_input';

export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface ChatRequest {
  messages: ChatMessage[];
}

export interface ChatErrorDetail {
  code: string;
  message: string;
  request_id?: string;
  field?: string | null;
  value?: number | string | null;
  minimum?: number | null;
  maximum?: number | null;
  missing_fields?: string[];
}

export interface ChatResponse {
  status: ChatStatus;
  reply: string;
  result: TeaResponse | null;
  request_id: string;
}

export interface AuthUser {
  id: string;
  email: string;
  role: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: "bearer";
  expires_in: number;
  user: AuthUser;
}

export type WhitelistStatus = 'pending' | 'approved' | 'rejected';

export interface WhitelistApplication {
  id: string;
  user_id: string;
  user_email: string;
  status: WhitelistStatus;
  reason: string;
  decision_reason: string | null;
  created_at: string;
}

export interface WhitelistApplicationList {
  items: WhitelistApplication[];
  total: number;
}

export interface Hotspot {
  id: string;
  latitude: number;
  longitude: number;
  intensity_ppb: number;
  detected_at: string;
  source: string;
}

export interface HotspotFinancialProfile {
  feed_rate: string;
  capex: string;
}

export interface HotspotDetails extends Hotspot {
  financials: HotspotFinancialProfile;
}
