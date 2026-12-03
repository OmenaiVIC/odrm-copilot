import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { DetectionPanel } from './detection-panel';
import type { MapHotspot } from './map-hotspot';

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: ReactNode }) => (
    <div data-testid="map-container">{children}</div>
  ),
  TileLayer: () => <div data-testid="tile-layer" />,
  CircleMarker: ({
    children,
    center,
    eventHandlers,
    pathOptions,
  }: {
    children: ReactNode;
    center: [number, number];
    eventHandlers?: { click?: () => void };
    pathOptions?: { color?: string };
  }) => (
    <div
      data-testid="map-marker"
      data-lat={center[0]}
      data-lng={center[1]}
      data-color={pathOptions?.color}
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
    id: 'mock-nogiet-005',
    latitude: 4.8167,
    longitude: 7.0333,
    intensity_ppb: 2280.0,
    detected_at: '2026-02-10T11:20:00Z',
    source: 'mock_nogiet',
  },
];

function renderPanel(
  onRunFeasibility?: () => void,
  onSelectHotspot?: (hotspot: MapHotspot) => void,
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <DetectionPanel
        onRunFeasibility={onRunFeasibility}
        onSelectHotspot={onSelectHotspot}
      />
    </QueryClientProvider>,
  );
}

describe('DetectionPanel', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        statusText: 'OK',
        json: async () => HOTSPOTS,
      }),
    );
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('renders hotspot rows from the detection endpoint', async () => {
    renderPanel();

    expect((await screen.findAllByText('mock-nogiet-001')).length).toBeGreaterThan(0);
    expect((await screen.findAllByText('mock-nogiet-005')).length).toBeGreaterThan(0);
    expect(screen.getByText('SYNTHETIC DATA')).toBeInTheDocument();
    expect(screen.getByText('4.8156, 7.0498')).toBeInTheDocument();
    expect(screen.getByText('2,450 ppb')).toBeInTheDocument();
    expect(screen.getByText('2026-01-05 09:30 UTC')).toBeInTheDocument();
    expect(screen.getAllByText('mock_nogiet')).toHaveLength(2);
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/detection/hotspots'),
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('copies coordinates and shows confirmation', async () => {
    renderPanel();

    const button = await screen.findByRole('button', {
      name: 'Copy coordinates for mock-nogiet-001',
    });
    fireEvent.click(button);

    await waitFor(() =>
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        '4.8156, 7.0498',
      ),
    );
    expect(await screen.findByText('Copied')).toBeInTheDocument();
  });

  it('renders the map when hotspots are loaded', async () => {
    renderPanel();

    await screen.findAllByText('mock-nogiet-001');
    await waitFor(() =>
      expect(screen.getByTestId('map-container')).toBeInTheDocument(),
    );
    expect(
      screen.getByText('Atmospheric detection strength (ppb)'),
    ).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Map legend' })).toBeInTheDocument();
    expect(screen.getByText('High-viability site')).toBeInTheDocument();
    expect(screen.getByText('Active flare')).toBeInTheDocument();
    expect(screen.getByText('Priority flare')).toBeInTheDocument();
    expect(screen.getByText('Under review / unknown')).toBeInTheDocument();
  });

  it('renders one marker per hotspot at the correct coordinates', async () => {
    renderPanel();

    await screen.findAllByText('mock-nogiet-001');
    const markers = await waitFor(() => screen.getAllByTestId('map-marker'));
    expect(markers).toHaveLength(2);
    expect(markers[0]).toHaveAttribute('data-lat', '4.8156');
    expect(markers[0]).toHaveAttribute('data-lng', '7.0498');
    expect(markers[0]).toHaveAttribute('data-color', '#b45309');
    expect(markers[1]).toHaveAttribute('data-lat', '4.8167');
    expect(markers[1]).toHaveAttribute('data-lng', '7.0333');
    expect(markers[1]).toHaveAttribute('data-color', '#0f766e');
  });

  it('notifies the dashboard with the validated financial profile on selection', async () => {
    const onSelectHotspot = vi.fn();
    renderPanel(undefined, onSelectHotspot);

    await screen.findAllByText('mock-nogiet-001');
    fireEvent.click(screen.getAllByTestId('map-marker')[0]);

    expect(onSelectHotspot).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'mock-nogiet-001',
        financials: { feed_rate: '57.19', capex: '5500000' },
      }),
    );
  });

  it('opens a plain-English site drawer and triggers the feasibility CTA', async () => {
    const onRunFeasibility = vi.fn();
    renderPanel(onRunFeasibility);

    await screen.findAllByText('mock-nogiet-001');
    fireEvent.click(screen.getAllByTestId('map-marker')[0]);

    expect(
      await screen.findByRole('heading', { name: 'Forcados Terminal' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Estimated flare')).toBeInTheDocument();
    expect(screen.getByText('Potential CO2 capture')).toBeInTheDocument();
    expect(screen.getByText('Estimated revenue')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Run Feasibility Simulation' }),
    );
    expect(onRunFeasibility).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Close details' }));
    expect(
      screen.queryByRole('heading', { name: 'Forcados Terminal' }),
    ).not.toBeInTheDocument();
  });
});
