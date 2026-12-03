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

  it('defaults CO2 capture target to 0.40', async () => {
    renderWithProviders(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText('1. Reactor Conditions')).toBeInTheDocument();
    });

    expect(screen.getByLabelText(/CO2 Capture Target/i)).toHaveValue(0.4);
  });

  it('applies the Conservative Baseline preset and verifies new defaults', async () => {
    renderWithProviders(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText('1. Reactor Conditions')).toBeInTheDocument();
    });

    // 1. Verify the new realistic defaults (Forcados profile) are loaded on mount
    expect(screen.getByLabelText(/Methane Feed Rate/i)).toHaveValue(57.19);
    expect(screen.getByLabelText(/Upfront Investment/i)).toHaveValue(5500000);

    // 2. Apply Conservative Baseline (Bonny profile)
    fireEvent.click(screen.getByRole('button', { name: 'Conservative Baseline' }));

    // 3. Verify the preset overrides the defaults correctly
    expect(screen.getByLabelText(/Methane Feed Rate/i)).toHaveValue(73.825);
    expect(screen.getByLabelText(/Upfront Investment/i)).toHaveValue(6500000);
    expect(screen.getByLabelText(/Clean Fuel Output Price/i)).toHaveValue(2.8);
    expect(screen.getByLabelText(/Operating Costs/i)).toHaveValue(7.5);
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
          flare_volume_nm3_per_h: 1000,
          methane_concentration: 0.5,
          capacity_kmol_per_h: 50,
          location_factor: 1.1,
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
    expect(screen.getAllByText('50.00%')).toHaveLength(2);
    expect(screen.getAllByText('18 Months')).toHaveLength(2);
    expect((screen.getByLabelText(/Flare Volume/i) as HTMLInputElement).value).toBe('');
    expect((screen.getByLabelText(/Methane Concentration/i) as HTMLInputElement).value).toBe('');
    expect((screen.getByLabelText(/Nameplate Capacity/i) as HTMLInputElement).value).toBe('');
    expect((screen.getByLabelText(/Location Factor/i) as HTMLInputElement).value).toBe('');
  });

  it('renders a realistic ROI spread across the seeded demo cards', async () => {
    const baseConditions = {
      temperature_c: 800,
      pressure_bar: 10,
      ch4_o2_ratio: 2,
      co2_ch4_ratio: 0.5,
      h2o_ch4_ratio: 0.2,
      ghsv_per_h: 5000,
      catalyst: 'Ni/Al2O3',
      catalyst_loading_wt_pct: 10,
      n2_dilution_mol_pct: null,
    };
    const baseAssumptions = {
      ch4_feed_kmol_per_h: 100,
      natural_gas_price_usd_per_mmbtu: 3.25,
      syngas_price_usd_per_kmol: 4.1,
      carbon_credit_price_usd_per_tonne_co2e: 28.5,
      co2_utilization_fraction: 0.4,
      capex_usd: 5000000,
      opex_pct_of_capex_per_year: 5,
      operating_hours_per_day: 24,
      operating_days_per_year: 330,
    };
    const baseFinancials = {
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
      currency: 'USD',
    };
    const baseResponse = {
      predictions: { ch4_conversion: 0.89, syngas_yield_mol_per_mol_ch4: 2.97 },
      model_versions: { ch4_conversion: 'v1', syngas_yield_mol_per_mol_ch4: 'v1' },
      warnings: [],
    };
    const demoScreenings = [
      {
        id: 'forcados-terminal-delta',
        label: 'Forcados terminal flare cluster',
        location: 'Delta State',
        request: {
          conditions: baseConditions,
          assumptions: {
            ...baseAssumptions,
            ch4_feed_kmol_per_h: 57.19,
            capex_usd: 5500000,
          },
        },
        response: {
          ...baseResponse,
          financials: { ...baseFinancials, roi_pct: 77.0, payback_years: 1.2987 },
        },
      },
      {
        id: 'bonny-gas-plant-rivers',
        label: 'Bonny gas plant flow station',
        location: 'Rivers State',
        request: {
          conditions: baseConditions,
          assumptions: {
            ...baseAssumptions,
            ch4_feed_kmol_per_h: 73.825,
            syngas_price_usd_per_kmol: 2.8,
            capex_usd: 6500000,
            opex_pct_of_capex_per_year: 7.5,
          },
        },
        response: {
          ...baseResponse,
          financials: { ...baseFinancials, roi_pct: 46.0, payback_years: 2.1739 },
        },
      },
      {
        id: 'qua-iboe-offshore-akwa-ibom',
        label: 'Qua Iboe offshore platform',
        location: 'Akwa Ibom State',
        request: {
          conditions: baseConditions,
          assumptions: {
            ...baseAssumptions,
            ch4_feed_kmol_per_h: 47.281,
            capex_usd: 8500000,
          },
        },
        response: {
          ...baseResponse,
          financials: { ...baseFinancials, roi_pct: 38.0, payback_years: 2.6316 },
        },
      },
    ];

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
          json: async () => demoScreenings,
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

    const cards = await screen.findAllByRole('article');
    expect(cards).toHaveLength(3);
    expect(screen.getByText('Demo Screening History')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Demo dataset modeled on public satellite flare detections; figures are screening estimates, not bankable.',
      ),
    ).toBeInTheDocument();

    const roiPcts = cards.map((card) =>
      Number.parseFloat(card.querySelectorAll('dd')[0]?.textContent ?? ''),
    );
    const paybacks = cards.map((card) =>
      Number.parseFloat(card.querySelectorAll('dd')[1]?.textContent ?? ''),
    );

    expect(roiPcts).toEqual([77, 46, 38]);
    expect(roiPcts.every((value) => value > 100)).toBe(false);
    expect(roiPcts.some((value) => value < 60)).toBe(true);
    expect(paybacks).toEqual([16, 26, 32]);
    expect(paybacks.some((value) => value > 18)).toBe(true);

    fireEvent.click(
      screen.getByRole('button', { name: 'Load Qua Iboe offshore platform' }),
    );

    expect(await screen.findAllByText('38.00%')).toHaveLength(2);
    expect(screen.getAllByText('32 Months')).toHaveLength(2);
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

  it('submits physics-based inputs without manual feed or capex', async () => {
    renderWithProviders(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText('1. Reactor Conditions')).toBeInTheDocument();
    });

    vi.mocked(fetch).mockImplementation((input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/auth/me')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({ id: '1', email: 'test@example.com', role: 'commercial' }),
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
            warnings: [],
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

    fireEvent.change(screen.getByLabelText(/Methane Feed Rate/i), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText(/Upfront Investment/i), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText(/Flare Volume/i), { target: { value: '1000' } });
    fireEvent.change(screen.getByLabelText(/Methane Concentration/i), {
      target: { value: '0.5' },
    });
    fireEvent.change(screen.getByLabelText(/Nameplate Capacity/i), { target: { value: '50' } });

    fireEvent.click(screen.getByRole('button', { name: /Run Screening/i }));

    await waitFor(() => {
      expect(screen.getByText('85.00%')).toBeInTheDocument();
    });

    const teaCall = vi
      .mocked(fetch)
      .mock.calls.find(([input]) => String(input).includes('/tea'));
    expect(teaCall).toBeDefined();
    const body = JSON.parse(String(teaCall?.[1]?.body)) as {
      assumptions: Record<string, unknown>;
    };
    expect(body.assumptions).toMatchObject({
      flare_volume_nm3_per_h: 1000,
      methane_concentration: 0.5,
      capacity_kmol_per_h: 50,
    });
    expect(body.assumptions).not.toHaveProperty('ch4_feed_kmol_per_h');
    expect(body.assumptions).not.toHaveProperty('capex_usd');
  });

  it('default form produces realistic ROI and payback on first run', async () => {
    renderWithProviders(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText('1. Reactor Conditions')).toBeInTheDocument();
    });

    // Override fetch to mock the /tea response while letting other calls through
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
            predictions: { ch4_conversion: 0.89, syngas_yield_mol_per_mol_ch4: 2.97 },
            model_versions: { ch4_conversion: 'v1', syngas_yield_mol_per_mol_ch4: 'v1' },
            financials: {
              roi_pct: 77.0,
              payback_years: 1.3,
              annual_net_cash_flow_usd: 4235000,
              co2_consumed_tonnes_per_day: 10,
              syngas_kmol_per_day: 100,
              syngas_nm3_per_day: 100,
              syngas_revenue_usd_per_day: 100,
              carbon_credit_value_usd_per_day: 100,
              total_revenue_usd_per_day: 200,
              feed_cost_usd_per_day: 50,
              opex_usd_per_day: 10,
              net_cash_flow_usd_per_day: 140,
              currency: 'USD',
            },
            warnings: [],
          }),
        } as Response);
      }
      // market-prices fallback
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

    // Verify defaults are set to Forcados profile before running
    expect(screen.getByLabelText(/Methane Feed Rate/i)).toHaveValue(57.19);
    expect(screen.getByLabelText(/Upfront Investment/i)).toHaveValue(5500000);

    // Click "Run Screening"
    const runButton = screen.getByRole('button', { name: /run screening/i });
    fireEvent.click(runButton);

    // Assert realistic results appear (ROI < 100%, Payback > 12 months)
    // 1.3 years rounds to 16 Months in the UI
    await waitFor(() => {
      expect(screen.getByText(/77\.00%/i)).toBeInTheDocument();
      expect(screen.getByText(/16 Months/i)).toBeInTheDocument();
    });
  });
});
