import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { ResultsPanel } from './results-panel';
import { TeaRequest, TeaResponse } from '@/lib/types';

vi.mock('./report-download', () => ({
  ReportDownload: ({ request }: { request: TeaRequest }) => (
    <div data-testid="report-download">{request.conditions.catalyst}</div>
  ),
}));

describe('ResultsPanel', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const mockData: TeaResponse = {
    predictions: { ch4_conversion: 0.85, syngas_yield_mol_per_mol_ch4: 2.41 },
    model_versions: { ch4_conversion: 'v1-123', syngas_yield_mol_per_mol_ch4: 'v1-456' },
    financials: {
      syngas_kmol_per_day: 5000,
      syngas_nm3_per_day: 100000,
      syngas_revenue_usd_per_day: 20000,
      co2_consumed_tonnes_per_day: 10,
      carbon_credit_value_usd_per_day: 250,
      total_revenue_usd_per_day: 20250,
      feed_cost_usd_per_day: 5000,
      opex_usd_per_day: 750,
      net_cash_flow_usd_per_day: 14500,
      annual_net_cash_flow_usd: 4785000,
      roi_pct: 95.7,
      payback_years: 1.04,
      currency: 'USD',
    },
    warnings: ['negative_annual_cash_flow'],
  };

  it('renders empty state when no data', () => {
    render(<ResultsPanel isLoading={false} isError={false} />);
    expect(screen.getByText(/Enter plant conditions/i)).toBeInTheDocument();
  });

  it('shows the waking message when a screening takes more than two seconds', () => {
    vi.useFakeTimers();
    render(<ResultsPanel isLoading={true} isError={false} />);

    expect(screen.getByText('Running screening...')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.getByText('Waking physics engine...')).toBeInTheDocument();
  });

  it('renders predictions and financials correctly', () => {
    render(<ResultsPanel data={mockData} isLoading={false} isError={false} />);
    
    expect(screen.getByText('Methane Captured')).toBeInTheDocument();
    expect(screen.getByText('Clean Industrial Fuel Output')).toBeInTheDocument();
    expect(screen.getByText('Financial & Climate Feasibility')).toBeInTheDocument();

    // Predictions
    expect(screen.getByText('85.00%')).toBeInTheDocument();
    expect(screen.getByText('2.410')).toBeInTheDocument();
    
    // Financial KPIs
    expect(screen.getByText('$4,785,000')).toBeInTheDocument();
    expect(screen.getByText('Annual Net Profit')).toBeInTheDocument();
    expect(screen.getByText('95.70%')).toBeInTheDocument();
    expect(screen.getByText('Break-Even Time')).toBeInTheDocument();
    expect(screen.getByText('12 Months')).toBeInTheDocument();
    
    // Warnings
    expect(
      screen.getByText(/Annual net profit is negative/i),
    ).toBeInTheDocument();
  });

  it('exposes the legal limitations in a compliance disclosure', () => {
    render(<ResultsPanel data={mockData} isLoading={false} isError={false} />);

    fireEvent.click(screen.getByText('Compliance & Limitations'));

    expect(
      screen.getByText(/A bank will require an independent engineering firm/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/cannot be sold on international carbon markets/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/tamper-evident record of the data at generation time/i),
    ).toBeInTheDocument();
  });

  it('renders the report download only when both data and request exist', () => {
    const request = {
      conditions: { catalyst: 'Ni/Al2O3' },
      assumptions: {},
    } as unknown as TeaRequest;

    const { rerender } = render(
      <ResultsPanel data={mockData} request={request} isLoading={false} isError={false} />
    );
    expect(screen.getByTestId('report-download')).toHaveTextContent('Ni/Al2O3');

    rerender(<ResultsPanel data={mockData} isLoading={false} isError={false} />);
    expect(screen.queryByTestId('report-download')).not.toBeInTheDocument();

    rerender(<ResultsPanel request={request} isLoading={false} isError={false} />);
    expect(screen.getByText(/Enter plant conditions/i)).toBeInTheDocument();
    expect(screen.queryByTestId('report-download')).not.toBeInTheDocument();
  });

  it('renders unavailable payback correctly', () => {
    const unprofitableData = {
      ...mockData,
      financials: { ...mockData.financials, payback_years: null },
    };
    render(<ResultsPanel data={unprofitableData} isLoading={false} isError={false} />);
    
    expect(screen.getByText('Not available')).toBeInTheDocument();
  });
});