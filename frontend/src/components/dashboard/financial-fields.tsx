import { Field } from '@/components/ui/field';
import {
  DEFAULT_LOCATION_FACTOR,
  estimateCapexUsd,
  estimateFeedRate,
  optionalNumber,
} from '@/lib/parametric';

export interface FinancialState {
  ch4_feed_kmol_per_h: string;
  natural_gas_price_usd_per_mmbtu: string;
  syngas_price_usd_per_kmol: string;
  carbon_credit_price_usd_per_tonne_co2e: string;
  co2_utilization_fraction: string;
  capex_usd: string;
  opex_pct_of_capex_per_year: string;
  operating_hours_per_day: string;
  operating_days_per_year: string;
  flare_volume_nm3_per_h?: string;
  methane_concentration?: string;
  capacity_kmol_per_h?: string;
  location_factor?: string;
}

function formatUsd(value: number): string {
  return `$${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}

interface FinancialFieldsProps {
  state: FinancialState;
  onChange: (field: keyof FinancialState, value: string) => void;
  errors: Partial<Record<keyof FinancialState, string>>;
}

const EMPTY_ESTIMATE_MESSAGE =
  'Enter Flare Volume + Methane Concentration above to see the estimate.';

export function FinancialFields({ state, onChange, errors }: FinancialFieldsProps) {
  const flareVolume = optionalNumber(state.flare_volume_nm3_per_h);
  const methaneConcentration = optionalNumber(state.methane_concentration);
  const capacity = optionalNumber(state.capacity_kmol_per_h);
  const locationFactor = optionalNumber(state.location_factor) ?? DEFAULT_LOCATION_FACTOR;
  const feedEstimate =
    flareVolume !== null && methaneConcentration !== null
      ? estimateFeedRate(flareVolume, methaneConcentration)
      : null;
  const capexEstimate = capacity !== null ? estimateCapexUsd(capacity, locationFactor) : null;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h4 className="text-sm font-semibold mb-1 text-gray-700 dark:text-gray-300">
          Physics-Based Estimate (Optional)
        </h4>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
          Provide flare flow and methane concentration to derive feed rate, and nameplate
          capacity to estimate upfront investment. These override the manual entries below.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field
            label="Flare Volume"
            unit="Nm3/h"
            id="flare_volume_nm3_per_h"
            value={state.flare_volume_nm3_per_h ?? ''}
            onChange={(e) => onChange('flare_volume_nm3_per_h', e.target.value)}
            error={errors.flare_volume_nm3_per_h}
            required={false}
          />
          <Field
            label="Methane Concentration"
            unit="fraction (0-1)"
            id="methane_concentration"
            value={state.methane_concentration ?? ''}
            onChange={(e) => onChange('methane_concentration', e.target.value)}
            error={errors.methane_concentration}
            required={false}
            hint="This is the share of methane in the flare gas (e.g., 0.85 = 85%), NOT the atmospheric ppb shown on the map."
          />
          <Field
            label="Nameplate Capacity"
            unit="kmol/h"
            id="capacity_kmol_per_h"
            value={state.capacity_kmol_per_h ?? ''}
            onChange={(e) => onChange('capacity_kmol_per_h', e.target.value)}
            error={errors.capacity_kmol_per_h}
            required={false}
          />
          <Field
            label="Location Factor"
            unit="multiplier"
            id="location_factor"
            value={state.location_factor ?? ''}
            onChange={(e) => onChange('location_factor', e.target.value)}
            error={errors.location_factor}
            required={false}
            placeholder="1.0"
          />
        </div>
        <div
          className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 rounded-lg bg-gray-50 p-3 dark:bg-zinc-800/60"
          aria-live="polite"
        >
          <div className="flex flex-col">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Engineer&apos;s Feed Rate Estimate
            </span>
            <span className="text-sm font-semibold text-gray-900 dark:text-white">
              {feedEstimate === null
                ? EMPTY_ESTIMATE_MESSAGE
                : `${feedEstimate.toFixed(2)} kmol/h`}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Engineer&apos;s CAPEX Estimate
            </span>
            <span className="text-sm font-semibold text-gray-900 dark:text-white">
              {capexEstimate === null ? EMPTY_ESTIMATE_MESSAGE : formatUsd(capexEstimate)}
            </span>
          </div>
        </div>
      </div>

      <div className="border-t border-gray-200 pt-4 dark:border-zinc-800">
        <h4 className="text-sm font-semibold mb-1 text-gray-700 dark:text-gray-300">
          Expert Override (Optional)
        </h4>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
          Leave blank when using the physics-based estimate above.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field
            label="Methane Feed Rate"
            unit="kmol/h"
            id="ch4_feed_kmol_per_h"
            value={state.ch4_feed_kmol_per_h ?? ''}
            onChange={(e) => onChange('ch4_feed_kmol_per_h', e.target.value)}
            error={errors.ch4_feed_kmol_per_h}
            required={false}
          />
          <Field
            label="Upfront Investment"
            unit="USD"
            id="capex_usd"
            value={state.capex_usd ?? ''}
            onChange={(e) => onChange('capex_usd', e.target.value)}
            error={errors.capex_usd}
            required={false}
          />
          <Field
            label="CO2 Capture Target"
            unit="fraction (0-1)"
            id="co2_utilization_fraction"
            value={state.co2_utilization_fraction}
            onChange={(e) => onChange('co2_utilization_fraction', e.target.value)}
            error={errors.co2_utilization_fraction}
          />
        </div>
      </div>

      <div className="border-t border-gray-200 pt-4 dark:border-zinc-800">
        <h4 className="text-sm font-semibold mb-4 text-gray-700 dark:text-gray-300">Market Prices (Editable)</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Field
            label="Natural Gas Price"
            unit="USD/MMBtu"
            id="natural_gas_price_usd_per_mmbtu"
            value={state.natural_gas_price_usd_per_mmbtu}
            onChange={(e) => onChange('natural_gas_price_usd_per_mmbtu', e.target.value)}
            error={errors.natural_gas_price_usd_per_mmbtu}
          />
          <Field
            label="Clean Fuel Output Price"
            unit="USD/kmol"
            id="syngas_price_usd_per_kmol"
            value={state.syngas_price_usd_per_kmol}
            onChange={(e) => onChange('syngas_price_usd_per_kmol', e.target.value)}
            error={errors.syngas_price_usd_per_kmol}
          />
          <Field
            label="Environmental Revenue Price"
            unit="USD/tCO2e"
            id="carbon_credit_price_usd_per_tonne_co2e"
            value={state.carbon_credit_price_usd_per_tonne_co2e}
            onChange={(e) => onChange('carbon_credit_price_usd_per_tonne_co2e', e.target.value)}
            error={errors.carbon_credit_price_usd_per_tonne_co2e}
          />
        </div>
      </div>

      <details className="group border-t border-gray-200 pt-4 dark:border-zinc-800">
        <summary className="cursor-pointer text-sm font-semibold text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400">
          Advanced Assumptions
        </summary>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <Field
            label="Operating Costs"
            unit="% of initial investment/year"
            id="opex_pct_of_capex_per_year"
            value={state.opex_pct_of_capex_per_year}
            onChange={(e) => onChange('opex_pct_of_capex_per_year', e.target.value)}
            error={errors.opex_pct_of_capex_per_year}
            required={false}
          />
          <Field
            label="Operating Hours"
            unit="h/day"
            id="operating_hours_per_day"
            value={state.operating_hours_per_day}
            onChange={(e) => onChange('operating_hours_per_day', e.target.value)}
            error={errors.operating_hours_per_day}
            required={false}
          />
          <Field
            label="Operating Days"
            unit="days/year"
            id="operating_days_per_year"
            value={state.operating_days_per_year}
            onChange={(e) => onChange('operating_days_per_year', e.target.value)}
            error={errors.operating_days_per_year}
            required={false}
          />
        </div>
      </details>
    </div>
  );
}