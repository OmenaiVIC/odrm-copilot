import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';

import { AuthProvider } from '@/components/auth/auth-provider';
import { Dashboard } from './dashboard';

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: ReactNode }) => (
    <div data-testid="map-container">{children}</div>
  ),
  TileLayer: () => <div data-testid="tile-layer" />,
  CircleMarker: ({
    children,
    center,
    eventHandlers,
  }: {
    children: ReactNode;
    center: [number, number];
    eventHandlers?: { click?: () => void };
  }) => (
    <div
      data-testid="map-marker"
      data-lat={center[0]}
      data-lng={center[1]}
      onClick={() => eventHandlers?.click?.()}
    >
      {children}
    </div>
  ),
  Tooltip: ({ children }: { children: ReactNode }) => (
    <div data-testid="map-tooltip">{children}</div>
  ),
}));

vi.mock('leaflet/dist/leaflet.css', () => ({}));

const HOTSPOT = {
  id: 'mock-nogiet-003',
  latitude: 4.7833,
  longitude: 7.1167,
  intensity_ppb: 1920,
  detected_at: '2026-01-20T06:45:00Z',
  source: 'mock_nogiet',
};

const HOTSPOT_DETAILS = {
  ...HOTSPOT,
  financials: { feed_rate: '47.28', capex: '8500000' },
};

const MARKET_PRICES = {
  natural_gas_price_usd_per_mmbtu: 3.25,
  syngas_price_usd_per_kmol: 4.1,
  carbon_credit_price_usd_per_tonne_co2e: 28.5,
  currency: 'USD',
  source: 'mock-fixture-v1',
  is_mock: true,
  as_of: '2026-11-04T12:00:00Z',
  cached: false,
  cache_ttl_seconds: 86400,
};

function jsonResponse(data: unknown): Response {
  return {
    ok: true,
    status: 200,
    statusText: 'OK',
    json: async () => data,
  } as Response;
}

describe('Dashboard hotspot prefill', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url.includes('/auth/me')) {
          return Promise.resolve(
            jsonResponse({
              id: '1',
              email: 'test@example.com',
              role: 'commercial',
            }),
          );
        }
        if (url.includes('/detection/hotspots/')) {
          return Promise.resolve(jsonResponse(HOTSPOT_DETAILS));
        }
        if (url.includes('/detection/hotspots')) {
          return Promise.resolve(jsonResponse([HOTSPOT]));
        }
        return Promise.resolve(jsonResponse(MARKET_PRICES));
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('pre-fills the financial state from the selected hotspot profile', async () => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <Dashboard />
        </AuthProvider>
      </QueryClientProvider>,
    );

    const markers = await screen.findAllByTestId('map-marker');
    fireEvent.click(markers[0]);

    await waitFor(() => {
      expect(screen.getByLabelText(/Methane Feed Rate/i)).toHaveValue(47.28);
    });
    expect(screen.getByLabelText(/Upfront Investment/i)).toHaveValue(8500000);
  });

  it('warns when physics inputs override a loaded hotspot profile', async () => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <Dashboard />
        </AuthProvider>
      </QueryClientProvider>,
    );

    const markers = await screen.findAllByTestId('map-marker');
    fireEvent.click(markers[0]);

    await waitFor(() => {
      expect(screen.getByLabelText(/Methane Feed Rate/i)).toHaveValue(47.28);
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Flare Volume/i), {
      target: { value: '1000' },
    });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Note: Physics-based estimates will override the loaded site profile.',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Conservative Baseline' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect((screen.getByLabelText(/Flare Volume/i) as HTMLInputElement).value).toBe('');
  });
});
