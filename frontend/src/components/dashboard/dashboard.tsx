'use client';

import { useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useMarketPrices } from '@/hooks/use-market-prices';
import { postTea } from '@/lib/api';
import { DetectionPanel } from '@/components/detection/detection-panel';
import type { MapHotspot } from '@/components/detection/map-hotspot';
import { ConditionsFields, ConditionsState } from './conditions-fields';
import { DemoHistory } from './demo-history';
import { FinancialFields, FinancialState } from './financial-fields';
import { HeroKpis } from './hero-kpis';
import { MarketPricePanel } from './market-price-panel';
import { ResultsPanel } from './results-panel';
import { RoadmapBanner } from './roadmap-banner';
import { validateNumber, BOUNDS } from '@/lib/validation';
import { DemoScreening, TeaRequest } from '@/lib/types';
import { useAuth } from '@/components/auth/auth-provider';

const DEFAULT_CONDITIONS: ConditionsState = {
  temperature_c: '800',
  pressure_bar: '10',
  ch4_o2_ratio: '2.0',
  co2_ch4_ratio: '0.5',
  h2o_ch4_ratio: '0.2',
  ghsv_per_h: '5000',
  catalyst: 'Ni/Al2O3',
  catalyst_loading_wt_pct: '10',
  n2_dilution_mol_pct: '',
};

const DEFAULT_FINANCIALS: FinancialState = {
  ch4_feed_kmol_per_h: '57.19',
  natural_gas_price_usd_per_mmbtu: '3.25',
  syngas_price_usd_per_kmol: '4.10',
  carbon_credit_price_usd_per_tonne_co2e: '28.50',
  co2_utilization_fraction: '0.40',
  capex_usd: '5500000',
  opex_pct_of_capex_per_year: '5.0',
  operating_hours_per_day: '24.0',
  operating_days_per_year: '330.0',
  flare_volume_nm3_per_h: '',
  methane_concentration: '',
  capacity_kmol_per_h: '',
  location_factor: '',
};

const PHYSICS_FIELDS = [
  'flare_volume_nm3_per_h',
  'methane_concentration',
  'capacity_kmol_per_h',
  'location_factor',
] as const;
const OPTIONAL_FINANCIAL_FIELDS = [
  'opex_pct_of_capex_per_year',
  'operating_hours_per_day',
  'operating_days_per_year',
] as const;

const numberText = (value: number | null | undefined) =>
  value === null || value === undefined ? '' : String(value);

function toConditionsState(conditions: TeaRequest['conditions']): ConditionsState {
  return {
    temperature_c: String(conditions.temperature_c),
    pressure_bar: String(conditions.pressure_bar),
    ch4_o2_ratio: String(conditions.ch4_o2_ratio),
    co2_ch4_ratio: String(conditions.co2_ch4_ratio),
    h2o_ch4_ratio: String(conditions.h2o_ch4_ratio),
    ghsv_per_h: String(conditions.ghsv_per_h),
    catalyst: conditions.catalyst,
    catalyst_loading_wt_pct: numberText(conditions.catalyst_loading_wt_pct),
    n2_dilution_mol_pct: numberText(conditions.n2_dilution_mol_pct),
  };
}

function toFinancialState(assumptions: TeaRequest['assumptions']): FinancialState {
  return {
    ch4_feed_kmol_per_h: numberText(assumptions.ch4_feed_kmol_per_h),
    natural_gas_price_usd_per_mmbtu: String(assumptions.natural_gas_price_usd_per_mmbtu),
    syngas_price_usd_per_kmol: String(assumptions.syngas_price_usd_per_kmol),
    carbon_credit_price_usd_per_tonne_co2e: String(
      assumptions.carbon_credit_price_usd_per_tonne_co2e,
    ),
    co2_utilization_fraction: String(assumptions.co2_utilization_fraction),
    capex_usd: numberText(assumptions.capex_usd),
    opex_pct_of_capex_per_year: numberText(assumptions.opex_pct_of_capex_per_year),
    operating_hours_per_day: numberText(assumptions.operating_hours_per_day),
    operating_days_per_year: numberText(assumptions.operating_days_per_year),
    flare_volume_nm3_per_h: numberText(assumptions.flare_volume_nm3_per_h),
    methane_concentration: numberText(assumptions.methane_concentration),
    capacity_kmol_per_h: numberText(assumptions.capacity_kmol_per_h),
    location_factor: numberText(assumptions.location_factor),
  };
}

export function Dashboard() {
  const { user, logout } = useAuth();
  const screeningFormRef = useRef<HTMLFormElement>(null);

  const [conditions, setConditions] = useState<ConditionsState>(DEFAULT_CONDITIONS);
  const [financials, setFinancials] = useState<FinancialState>(DEFAULT_FINANCIALS);
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [hasEditedPrices, setHasEditedPrices] = useState(false);
  const [demoSelection, setDemoSelection] = useState<DemoScreening | null>(null);
  const [hotspotProfileLoaded, setHotspotProfileLoaded] = useState(false);

  const marketQuery = useMarketPrices();
  
  const teaMutation = useMutation({
    mutationFn: postTea,
  });

  const [prevMarketData, setPrevMarketData] = useState(marketQuery.data);

  // Adjust state during render when market data changes
  if (marketQuery.data !== prevMarketData) {
    setPrevMarketData(marketQuery.data);
    if (!hasEditedPrices && marketQuery.data) {
      setFinancials((prev) => ({
        ...prev,
        natural_gas_price_usd_per_mmbtu: marketQuery.data.natural_gas_price_usd_per_mmbtu.toString(),
        syngas_price_usd_per_kmol: marketQuery.data.syngas_price_usd_per_kmol.toString(),
        carbon_credit_price_usd_per_tonne_co2e: marketQuery.data.carbon_credit_price_usd_per_tonne_co2e.toString(),
      }));
    }
  }

  const handleConditionChange = (field: keyof ConditionsState, value: string) => {
    setConditions((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const handleFinancialChange = (field: keyof FinancialState, value: string) => {
    setFinancials((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
    
    if (['natural_gas_price_usd_per_mmbtu', 'syngas_price_usd_per_kmol', 'carbon_credit_price_usd_per_tonne_co2e'].includes(field)) {
      setHasEditedPrices(true);
    }
  };

  const handleUseMarketValues = () => {
    if (marketQuery.data) {
      setFinancials((prev) => ({
        ...prev,
        natural_gas_price_usd_per_mmbtu: marketQuery.data.natural_gas_price_usd_per_mmbtu.toString(),
        syngas_price_usd_per_kmol: marketQuery.data.syngas_price_usd_per_kmol.toString(),
        carbon_credit_price_usd_per_tonne_co2e: marketQuery.data.carbon_credit_price_usd_per_tonne_co2e.toString(),
      }));
      setHasEditedPrices(false);
    }
  };

  const handleUseConservativeBaseline = () => {
    setFinancials((prev) => ({
      ...prev,
      ch4_feed_kmol_per_h: '73.825',
      natural_gas_price_usd_per_mmbtu: '3.25',
      syngas_price_usd_per_kmol: '2.80',
      carbon_credit_price_usd_per_tonne_co2e: '28.50',
      co2_utilization_fraction: '0.40',
      capex_usd: '6500000',
      opex_pct_of_capex_per_year: '7.5',
      operating_hours_per_day: '24.0',
      operating_days_per_year: '330.0',
      flare_volume_nm3_per_h: '',
      methane_concentration: '',
      capacity_kmol_per_h: '',
      location_factor: '',
    }));
    setErrors({});
    setHasEditedPrices(true);
    setDemoSelection(null);
    setHotspotProfileLoaded(false);
  };

  const handleSelectDemoScreening = (screening: DemoScreening) => {
    const demoFinancials = toFinancialState(screening.request.assumptions);
    setConditions(toConditionsState(screening.request.conditions));
    setFinancials({
      ...demoFinancials,
      flare_volume_nm3_per_h: '',
      methane_concentration: '',
      capacity_kmol_per_h: '',
      location_factor: '',
    });
    setErrors({});
    setHasEditedPrices(true);
    setDemoSelection(screening);
    setHotspotProfileLoaded(false);
    teaMutation.reset();
  };

  const handleSelectHotspot = (hotspot: MapHotspot) => {
    setConditions({ ...DEFAULT_CONDITIONS });
    setFinancials((prev) => ({
      ...prev,
      ch4_feed_kmol_per_h: hotspot.financials.feed_rate,
      capex_usd: hotspot.financials.capex,
      flare_volume_nm3_per_h: '',
      methane_concentration: '',
      capacity_kmol_per_h: '',
      location_factor: '',
    }));
    setErrors({});
    setHotspotProfileLoaded(true);
  };

  const hasPhysicsInput = PHYSICS_FIELDS.some(
    (field) => (financials[field] ?? '').trim() !== '',
  );
  const showOverrideWarning = hotspotProfileLoaded && hasPhysicsInput;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    // Validate Conditions
    const condParsed: Record<string, number | string | null> = {};
    for (const [key, val] of Object.entries(conditions)) {
      if (key === 'catalyst') {
        condParsed[key] = val;
        continue;
      }
      const isOptional = key === 'catalyst_loading_wt_pct' || key === 'n2_dilution_mol_pct';
      const { parsed, error } = validateNumber(val, key as keyof typeof BOUNDS, isOptional);
      if (error) newErrors[key] = error;
      if (parsed !== null) condParsed[key] = parsed;
      if (parsed === null && !isOptional) condParsed[key] = null;
    }

    // Validate Financials
    const filled = (field: keyof FinancialState) => (financials[field] ?? '').trim() !== '';
    const hasFlareVolume = filled('flare_volume_nm3_per_h');
    const hasMethaneConcentration = filled('methane_concentration');
    const hasCapacity = filled('capacity_kmol_per_h');
    const hasFeedEstimate = hasFlareVolume && hasMethaneConcentration;

    if (hasFlareVolume !== hasMethaneConcentration) {
      newErrors[hasFlareVolume ? 'methane_concentration' : 'flare_volume_nm3_per_h'] =
        'Provide both flare volume and methane concentration';
    }
    if (!hasFeedEstimate && !filled('ch4_feed_kmol_per_h')) {
      newErrors.ch4_feed_kmol_per_h =
        'Provide a methane feed rate or both flare volume and methane concentration';
    }
    if (!hasCapacity && !filled('capex_usd')) {
      newErrors.capex_usd = 'Provide an upfront investment or a nameplate capacity';
    }

    const finParsed: Record<string, number> = {};
    for (const [key, val] of Object.entries(financials)) {
      const isOptional =
        (OPTIONAL_FINANCIAL_FIELDS as readonly string[]).includes(key) ||
        (PHYSICS_FIELDS as readonly string[]).includes(key) ||
        (key === 'ch4_feed_kmol_per_h' && hasFeedEstimate) ||
        (key === 'capex_usd' && hasCapacity);
      const { parsed, error } = validateNumber(val, key as keyof typeof BOUNDS, isOptional);
      if (error) newErrors[key] = error;
      if (parsed !== null) finParsed[key] = parsed;
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const payload: TeaRequest = {
      conditions: condParsed as unknown as TeaRequest['conditions'],
      assumptions: finParsed as unknown as TeaRequest['assumptions'],
    };

    setDemoSelection(null);
    teaMutation.mutate(payload);
  };

  const resultData = demoSelection?.response ?? teaMutation.data;
  const resultRequest = demoSelection?.request ?? teaMutation.variables;

  const handleRunFeasibility = () => {
    screeningFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
      document.getElementById('temperature_c')?.focus();
    }, 0);
  };

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-8 flex flex-col gap-8">
      
      {/* Brand & User Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between border-b border-gray-200 pb-4 dark:border-zinc-800 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-2">
            <span className="bg-gradient-to-r from-emerald-600 to-teal-400 bg-clip-text text-transparent">
              VALORIS
            </span>
            <span className="text-gray-300 dark:text-zinc-700 font-light text-2xl">|</span>
            <span className="text-gray-900 dark:text-white font-light tracking-widest text-xl uppercase mt-1">
              ODRM Copilot
            </span>
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Flare-gas valorization screening</p>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-gray-600 dark:text-gray-300">{user?.email}</span>
          <button
            onClick={logout}
            className="rounded-lg bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-200 dark:bg-zinc-800 dark:text-gray-300 dark:hover:bg-zinc-700 transition-colors"
          >
            Sign Out
          </button>
        </div>
      </header>

      <DetectionPanel
        onRunFeasibility={handleRunFeasibility}
        onSelectHotspot={handleSelectHotspot}
      />

      <HeroKpis />

      <DemoHistory
        enabled={user?.role === 'demo_reviewer'}
        onSelect={handleSelectDemoScreening}
      />

      <form
        id="screening-form"
        ref={screeningFormRef}
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start"
      >
        
        {/* LEFT COLUMN: Inputs */}
        <div className="flex flex-col gap-8">
          <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">1. Reactor Conditions</h2>
            <ConditionsFields state={conditions} onChange={handleConditionChange} errors={errors} />
          </section>

          <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">2. Financial Assumptions</h2>
              <button
                type="button"
                onClick={handleUseConservativeBaseline}
                title="Applies conservative assumptions: 73.83 kmol/h feed, $6.5M investment, 7.5% operating costs, $2.80 clean fuel pricing."
                className="rounded-lg border border-emerald-600 px-3 py-1.5 text-sm font-medium text-emerald-700 hover:bg-emerald-50 dark:border-emerald-500 dark:text-emerald-400 dark:hover:bg-emerald-950/30 transition-colors"
              >
                Conservative Baseline
              </button>
            </div>

            {showOverrideWarning && (
              <div
                role="alert"
                className="rounded-lg border border-yellow-300 bg-yellow-50 px-4 py-3 text-sm text-yellow-800 dark:border-yellow-900/60 dark:bg-yellow-950/30 dark:text-yellow-200"
              >
                Note: Physics-based estimates will override the loaded site profile.
              </div>
            )}

            <MarketPricePanel 
              data={marketQuery.data} 
              isLoading={marketQuery.isLoading} 
              isError={marketQuery.isError} 
              onRefresh={() => marketQuery.refetch()}
              onUseMarketValues={handleUseMarketValues}
            />

            <FinancialFields state={financials} onChange={handleFinancialChange} errors={errors} />
          </section>

          <button
            type="submit"
            disabled={teaMutation.isPending}
            className="w-full rounded-xl bg-emerald-600 px-6 py-3 font-semibold text-white shadow-sm hover:bg-emerald-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:opacity-50 transition-colors"
          >
            {teaMutation.isPending ? 'Running Screening...' : 'Run Screening'}
          </button>
        </div>

        {/* RIGHT COLUMN: Results */}
        <div className="sticky top-8">
          <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">3. Screening Result</h2>
          <ResultsPanel 
            data={resultData} 
            isLoading={teaMutation.isPending} 
            isError={teaMutation.isError} 
            request={resultRequest}
          />
          {teaMutation.isError && (
            <div className="mt-4 rounded-lg bg-red-50 p-4 text-sm text-red-800 dark:bg-red-900/30 dark:text-red-400">
              Failed to calculate: {teaMutation.error instanceof Error ? teaMutation.error.message : 'Check backend connection.'}
            </div>
          )}
        </div>
      </form>

      <div className="mt-8">
        <RoadmapBanner />
      </div>
    </div>
  );
}