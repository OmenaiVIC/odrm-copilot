import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HeroKpis } from './hero-kpis';

const { sha256Hex } = vi.hoisted(() => ({ sha256Hex: vi.fn() }));

vi.mock('@/lib/hash', () => ({ sha256Hex }));

const HOTSPOTS = [
  {
    id: 'mock-nogiet-001',
    latitude: 4.8156,
    longitude: 7.0498,
    intensity_ppb: 2450.0,
    detected_at: '2026-01-05T09:30:00Z',
    source: 'mock_nogiet',
  },
  {
    id: 'mock-nogiet-002',
    latitude: 4.74,
    longitude: 7.0833,
    intensity_ppb: 3120.0,
    detected_at: '2026-01-12T14:15:00Z',
    source: 'mock_nogiet',
  },
  {
    id: 'mock-nogiet-003',
    latitude: 4.7833,
    longitude: 7.1167,
    intensity_ppb: 1920.0,
    detected_at: '2026-01-20T06:45:00Z',
    source: 'mock_nogiet',
  },
  {
    id: 'mock-nogiet-004',
    latitude: 4.7167,
    longitude: 7.15,
    intensity_ppb: 4600.0,
    detected_at: '2026-02-02T18:00:00Z',
    source: 'mock_nogiet',
  },
  {
    id: 'mock-nogiet-005',
    latitude: 4.8167,
    longitude: 7.0333,
    intensity_ppb: 2280.0,
    detected_at: '2026-02-10T11:20:00Z',
    source: 'mock_nogiet',
  },
  {
    id: 'mock-nogiet-006',
    latitude: 4.6667,
    longitude: 7.2,
    intensity_ppb: 1600.0,
    detected_at: '2026-02-18T07:05:00Z',
    source: 'mock_nogiet',
  },
];

function renderKpis() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <HeroKpis />
    </QueryClientProvider>,
  );
}

describe('HeroKpis', () => {
  beforeEach(() => {
    sha256Hex.mockResolvedValue('abcdef1234567890');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        statusText: 'OK',
        json: async () => HOTSPOTS,
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('renders aggregate impact and the demo data fingerprint', async () => {
    renderKpis();

    expect(
      await screen.findByText('86,800 tonnes CO2 / year'),
    ).toBeInTheDocument();
    expect(screen.getByText('≈ 18,870 cars removed')).toBeInTheDocument();
    expect(screen.getByText('$8.4M / year')).toBeInTheDocument();
    expect(screen.getByText('Break-Even: 54 Months')).toBeInTheDocument();
    expect(await screen.findByText('ABCDEF123456...')).toBeInTheDocument();
    expect(screen.getByText('Data Fingerprint')).toBeInTheDocument();
    expect(
      screen.getByText(/not an audit or carbon-credit verification/i),
    ).toBeInTheDocument();
  });

  it('renders an unavailable state when detection data is not an array', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        statusText: 'OK',
        json: async () => ({ natural_gas: 3.25 }),
      }),
    );

    renderKpis();

    expect(
      await screen.findByText(/impact summary unavailable/i),
    ).toBeInTheDocument();
    expect(sha256Hex).not.toHaveBeenCalled();
  });
});
