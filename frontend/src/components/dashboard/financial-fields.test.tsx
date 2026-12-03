import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { FinancialFields, FinancialState } from './financial-fields';

describe('FinancialFields', () => {
  const defaultState: FinancialState = {
    ch4_feed_kmol_per_h: '57.19',
    natural_gas_price_usd_per_mmbtu: '3.25',
    syngas_price_usd_per_kmol: '4.10',
    carbon_credit_price_usd_per_tonne_co2e: '28.50',
    co2_utilization_fraction: '0.40',
    capex_usd: '5500000',
    opex_pct_of_capex_per_year: '5.0',
    operating_hours_per_day: '24.0',
    operating_days_per_year: '330.0',
  };


  it('renders financial inputs and market price inputs', () => {
    render(<FinancialFields state={defaultState} onChange={vi.fn()} errors={{}} />);

    // State uses strings, but DOM inputs are type="number", so assertions use numbers.
    expect(screen.getByLabelText(/Methane Feed Rate/i)).toHaveValue(57.19);
    expect(screen.getByLabelText(/Upfront Investment/i)).toHaveValue(5500000);
    expect(screen.getByLabelText(/CO2 Capture Target/i)).toHaveValue(0.4);
    expect(screen.getByLabelText(/Natural Gas Price/i)).toHaveValue(3.25);
    expect(screen.getByLabelText(/Clean Fuel Output Price/i)).toHaveValue(4.1);
    expect(screen.getByLabelText(/Environmental Revenue Price/i)).toHaveValue(28.5);
  });

  it('explains methane units and prompts for missing estimates', () => {
    render(<FinancialFields state={defaultState} onChange={vi.fn()} errors={{}} />);

    expect(
      screen.getByText(
        'This is the share of methane in the flare gas (e.g., 0.85 = 85%), NOT the atmospheric ppb shown on the map.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(
        'Enter Flare Volume + Methane Concentration above to see the estimate.',
      ),
    ).toHaveLength(2);
  });

  it('shows read-only estimates from physics inputs', () => {
    render(
      <FinancialFields
        state={{
          ...defaultState,
          flare_volume_nm3_per_h: '1000',
          methane_concentration: '0.5',
          capacity_kmol_per_h: '50',
        }}
        onChange={vi.fn()}
        errors={{}}
      />,
    );

    expect(screen.getByLabelText(/Flare Volume/i)).toHaveValue(1000);
    expect(screen.getByLabelText(/Methane Concentration/i)).toHaveValue(0.5);
    expect(screen.getByLabelText(/Nameplate Capacity/i)).toHaveValue(50);
    expect(screen.getByText(/Engineer's Feed Rate Estimate/i)).toBeInTheDocument();
    expect(screen.getByText('22.31 kmol/h')).toBeInTheDocument();
    expect(screen.getByText('$5,000,000')).toBeInTheDocument();
  });

  it('triggers onChange when editing a market price', () => {
    const onChange = vi.fn();
    render(<FinancialFields state={defaultState} onChange={onChange} errors={{}} />);

    const syngasPrice = screen.getByLabelText(/Clean Fuel Output Price/i);
    fireEvent.change(syngasPrice, { target: { value: '5.00' } });

    expect(onChange).toHaveBeenCalledWith('syngas_price_usd_per_kmol', '5.00');
  });
});
