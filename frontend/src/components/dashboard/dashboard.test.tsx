import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Dashboard } from './dashboard';
import { AuthProvider } from '@/components/auth/auth-provider';

global.fetch = vi.fn();

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

const renderWithProviders = (ui: React.ReactElement) => {
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <AuthProvider>{ui}</AuthProvider>
    </QueryClientProvider>,
  );
};

const mockAuth = () => {
  vi.mocked(fetch).mockImplementation((input: RequestInfo | URL) => {
    const url = typeof input === 'string' ? input : input.toString();
    if (url.includes('/auth/me')) {
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({
          id: '1',
          email: 'test@example.com',
          role: 'commercial',
        }),
      } as Response);
    }
    return Promise.resolve({
      ok: true,
      status: 200,
      json: async () => ({
        natural_gas_price_usd_per_mmbtu: 3.25,
        syngas_price_usd_per_kmol: 4.1,
        carbon_credit_price_usd_per_tonne_co2e: 28.5,
        currency: 'USD',
        source: 'mock-fixture-v1',
        is_mock: true,
        as_of: '2026-11-04T12:00:00Z',
        cached: false,
        cache_ttl_seconds: 86400,
      }),
    } as Response);
  });
};

describe('Dashboard', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockAuth();
  });

  it('renders all main sections', async () => {
    renderWithProviders(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText('1. Reactor Conditions')).toBeInTheDocument();
    });
    expect(screen.getByText('2. Financial Assumptions')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Run Screening/i })).toBeInTheDocument();
    expect(screen.getByText(/Enter plant conditions/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('MOCK DATA')).toBeInTheDocument();
    });
  });

  it('defaults CO2 utilization to 0.40', async () => {
    renderWithProviders(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText('1. Reactor Conditions')).toBeInTheDocument();
    });

    expect(screen.getByLabelText(/CO2 Utilization/i)).toHaveValue(0.4);
  });

  it('applies the Conservative Baseline preset', async () => {
    renderWithProviders(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText('1. Reactor Conditions')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Conservative Baseline' }));

    expect(screen.getByLabelText(/^CAPEX/i)).toHaveValue(8000000);
    expect(screen.getByLabelText(/^Syngas/i)).toHaveValue(2.8);
    expect(screen.getByLabelText(/^OPEX/i)).toHaveValue(7.5);
  });

  it('loads a seeded demo screening into the form and results', async () => {
    const demoScreening = {
      id: 'forcados',
      label: 'Forcados terminal flare cluster',
      location: 'Delta State',
      request: {
        conditions: {
          temperature_c: 800,
          pressure_bar: 10,
          ch4_o2_ratio: 2,
          co2_ch4_ratio: 0.5,
          h2o_ch4_ratio: 0.2,
          ghsv_per_h: 5000,
          catalyst: 'Ni/Al2O3',
          catalyst_loading_wt_pct: 10,
          n2_dilution_mol_pct: null,
        },
        assumptions: {
          ch4_feed_kmol_per_h: 100,
          natural_gas_price_usd_per_mmbtu: 3.25,
          syngas_price_usd_per_kmol: 4.1,
          carbon_credit_price_usd_per_tonne_co2e: 28.5,
          co2_utilization_fraction: 0.4,
          capex_usd: 5000000,
          opex_pct_of_capex_per_year: 5,
          operating_hours_per_day: 24,
          operating_days_per_year: 330,
        },
      },
      response: {
        predictions: { ch4_conversion: 0.9, syngas_yield_mol_per_mol_ch4: 2.5 },
        model_versions: {
          ch4_conversion: 'v1-123',
          syngas_yield_mol_per_mol_ch4: 'v1-456',
        },
        financials: {
          syngas_kmol_per_day: 100,
          syngas_nm3_per_day: 100,
          syngas_revenue_usd_per_day: 100,
          co2_consumed_tonnes_per_day: 10,
          carbon_credit_value_usd_per_day: 100,
          total_revenue_usd_per_day: 200,
          feed_cost_usd_per_day: 50,
          opex_usd_per_day: 10,
          net_cash_flow_usd_per_day: 140,
          annual_net_cash_flow_usd: 46200,
          roi_pct: 50,
          payback_years: 1.5,
          currency: 'USD',
        },
        warnings: [],
      },
    };

    vi.mocked(fetch).mockImplementation((input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/auth/me')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            id: '1',
            email: 'demo@example.com',
            role: 'demo_reviewer',
          }),
        } as Response);
      }
      if (url.includes('/demo/screenings')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => [demoScreening],
        } as Response);
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({
          natural_gas_price_usd_per_mmbtu: 3.25,
          syngas_price_usd_per_kmol: 4.1,
          carbon_credit_price_usd_per_tonne_co2e: 28.5,
          currency: 'USD',
          source: 'mock-fixture-v1',
          is_mock: true,
          as_of: '2026-11-04T12:00:00Z',
          cached: false,
          cache_ttl_seconds: 86400,
        }),
      } as Response);
    });

    renderWithProviders(<Dashboard />);

    expect(await screen.findByText('Forcados terminal flare cluster')).toBeInTheDocument();
    expect(screen.getByText('Demo Screening History')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Load Forcados terminal flare cluster' }),
    );

    expect(await screen.findByText('90.00%')).toBeInTheDocument();
    expect(screen.getAllByText('1.50 years')).toHaveLength(2);
  });

  it('submits the form and renders results', async () => {
    renderWithProviders(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText('1. Reactor Conditions')).toBeInTheDocument();
    });

    // Override the fetch mock to add the /tea response
    vi.mocked(fetch).mockImplementation((input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/auth/me')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            id: '1',
            email: 'test@example.com',
            role: 'commercial',
          }),
        } as Response);
      }
      if (url.includes('/tea')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            predictions: { ch4_conversion: 0.85, syngas_yield_mol_per_mol_ch4: 2.41 },
            model_versions: { ch4_conversion: 'v1', syngas_yield_mol_per_mol_ch4: 'v1' },
            financials: {
              syngas_kmol_per_day: 100,
              syngas_nm3_per_day: 100,
              syngas_revenue_usd_per_day: 100,
              co2_consumed_tonnes_per_day: 10,
              carbon_credit_value_usd_per_day: 100,
              total_revenue_usd_per_day: 200,
              feed_cost_usd_per_day: 50,
              opex_usd_per_day: 10,
              net_cash_flow_usd_per_day: 140,
              annual_net_cash_flow_usd: 46200,
              roi_pct: 15,
              payback_years: 2.0,
              currency: 'USD',
            },
            warnings: ['carbon_credit_not_included'],
          }),
        } as Response);
      }
      // market-prices
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({
          natural_gas_price_usd_per_mmbtu: 3.25,
          syngas_price_usd_per_kmol: 4.1,
          carbon_credit_price_usd_per_tonne_co2e: 28.5,
          currency: 'USD',
          source: 'mock-fixture-v1',
          is_mock: true,
          as_of: '2026-11-04T12:00:00Z',
          cached: false,
          cache_ttl_seconds: 86400,
        }),
      } as Response);
    });

    fireEvent.click(screen.getByRole('button', { name: /Run Screening/i }));

    await waitFor(() => {
      expect(screen.getByText('85.00%')).toBeInTheDocument();
      expect(screen.getByText('15.00%')).toBeInTheDocument();
    });
  });
});
