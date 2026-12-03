'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useDetectionHotspots } from '@/hooks/use-detection';
import { getHotspotDetails } from '@/lib/api';
import type { Hotspot } from '@/lib/types';
import { formatUsdCompact } from '@/lib/format';
import { toMapHotspot, type MapHotspot } from './map-hotspot';

const COPY_FEEDBACK_MS = 2000;

type CopyStatus = 'copied' | 'failed';

interface CopyFeedback {
  id: string;
  status: CopyStatus;
}

interface DetectionPanelProps {
  onRunFeasibility?: () => void;
  onSelectHotspot?: (hotspot: MapHotspot) => void;
}

function formatUtc(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return `${date.toISOString().slice(0, 16).replace('T', ' ')} UTC`;
}

const HotspotMap = dynamic(() => import('./hotspot-map'), {
  ssr: false,
  loading: () => (
    <div className="p-4 text-sm text-gray-500 dark:text-gray-400">
      Loading map...
    </div>
  ),
});

export function DetectionPanel({
  onRunFeasibility,
  onSelectHotspot,
}: DetectionPanelProps) {
  const { data, isLoading, isError, refetch } = useDetectionHotspots();
  const [copyFeedback, setCopyFeedback] = useState<CopyFeedback | null>(null);
  const [selected, setSelected] = useState<MapHotspot | null>(null);
  const feedbackTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hotspots = Array.isArray(data) ? data : [];
  const mapHotspots = hotspots.map(toMapHotspot);

  useEffect(() => {
    return () => {
      if (feedbackTimeout.current !== null) {
        clearTimeout(feedbackTimeout.current);
      }
    };
  }, []);

  const showCopyFeedback = (id: string, status: CopyStatus) => {
    if (feedbackTimeout.current !== null) {
      clearTimeout(feedbackTimeout.current);
    }
    setCopyFeedback({ id, status });
    feedbackTimeout.current = setTimeout(() => {
      setCopyFeedback(null);
      feedbackTimeout.current = null;
    }, COPY_FEEDBACK_MS);
  };

  const handleCopy = async (hotspot: Hotspot) => {
    try {
      await navigator.clipboard.writeText(
        `${hotspot.latitude}, ${hotspot.longitude}`,
      );
      showCopyFeedback(hotspot.id, 'copied');
    } catch {
      showCopyFeedback(hotspot.id, 'failed');
    }
  };

  const copyLabel = (hotspot: Hotspot): string => {
    if (copyFeedback?.id !== hotspot.id) {
      return 'Copy coordinates';
    }
    return copyFeedback.status === 'copied' ? 'Copied' : 'Copy failed';
  };

  const copyAriaLabel = (hotspot: Hotspot): string => {
    if (copyFeedback?.id !== hotspot.id) {
      return `Copy coordinates for ${hotspot.id}`;
    }
    return copyFeedback.status === 'copied'
      ? `Copied coordinates for ${hotspot.id}`
      : `Failed to copy coordinates for ${hotspot.id}`;
  };

  const refreshHotspotFinancials = async (hotspot: MapHotspot) => {
    try {
      const details = await getHotspotDetails(hotspot.id);
      if (
        !details.financials ||
        (details.financials.feed_rate === hotspot.financials.feed_rate &&
          details.financials.capex === hotspot.financials.capex)
      ) {
        return;
      }

      const refined: MapHotspot = {
        ...hotspot,
        financials: details.financials,
      };
      setSelected((current) => (current?.id === hotspot.id ? refined : current));
      onSelectHotspot?.(refined);
    } catch {
      // The locally mirrored validated profile remains in effect.
    }
  };

  const handleSelectHotspot = (hotspot: MapHotspot) => {
    setSelected(hotspot);
    onSelectHotspot?.(hotspot);
    void refreshHotspotFinancials(hotspot);
  };

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Detected Flare Sites
            </h2>
            <span className="rounded-full bg-yellow-100 px-3 py-1 text-xs font-bold text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-500">
              SYNTHETIC DATA
            </span>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Synthetic demonstration data. Not real observations or regulatory measurements.
          </p>
        </div>
      </div>

      {isLoading && (
        <p role="status" className="text-sm text-gray-500 dark:text-gray-400">
          Loading detected flare sites...
        </p>
      )}

      {isError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30"
        >
          <p className="text-sm text-red-700 dark:text-red-300">
            Detected flare sites unavailable.
          </p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-3 rounded-lg bg-red-100 px-4 py-2 text-sm font-medium text-red-800 hover:bg-red-200 dark:bg-red-900 dark:text-red-200 dark:hover:bg-red-800 transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {!isLoading && !isError && hotspots.length === 0 && (
        <p className="text-sm text-gray-500 dark:text-gray-400">
          No detected flare sites returned.
        </p>
      )}

      {!isLoading && !isError && hotspots.length > 0 && (
        <>
          <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
            {hotspots.length} detected flare site{hotspots.length === 1 ? '' : 's'}
          </p>
          <div className="mb-4">
            <HotspotMap hotspots={mapHotspots} onSelect={handleSelectHotspot} />
          </div>

          {selected && (
            <aside
              aria-label="Detected flare site details"
              className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900 dark:bg-emerald-950/20"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                    {selected.statusLabel}
                  </p>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {selected.siteName}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-gray-700 shadow-sm hover:bg-gray-50 dark:bg-zinc-800 dark:text-gray-200 dark:hover:bg-zinc-700"
                >
                  Close details
                </button>
              </div>

              <dl className="mt-4 grid gap-3 sm:grid-cols-3">
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    Estimated flare
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {selected.intensity_ppb.toLocaleString('en-US')} ppb
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    Potential CO2 capture
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {Math.round(selected.estimatedCo2TonnesPerYear).toLocaleString('en-US')} t/yr
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    Estimated revenue
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {formatUsdCompact(selected.estimatedAnnualRevenueUsd)} / year
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={() => {
                  onRunFeasibility?.();
                }}
                className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Run Feasibility Simulation
              </button>

              <details className="mt-4 text-sm text-gray-600 dark:text-gray-300">
                <summary className="cursor-pointer font-medium text-gray-700 dark:text-gray-200">
                  Advanced site details
                </summary>
                <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-gray-500">Site ID</dt>
                    <dd className="font-mono text-xs">{selected.id}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-gray-500">Coordinates</dt>
                    <dd className="font-mono text-xs">
                      {selected.latitude.toFixed(4)}, {selected.longitude.toFixed(4)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-gray-500">Detected</dt>
                    <dd className="text-xs">{formatUtc(selected.detected_at)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-gray-500">Source</dt>
                    <dd className="text-xs">{selected.source}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-gray-500">
                      Estimated net profit
                    </dt>
                    <dd className="text-xs">
                      {formatUsdCompact(selected.estimatedAnnualNetProfitUsd)} / year
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-gray-500">
                      Estimated upfront investment
                    </dt>
                    <dd className="text-xs">
                      {formatUsdCompact(selected.estimatedCapexUsd)}
                    </dd>
                  </div>
                </dl>
              </details>
            </aside>
          )}

          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-zinc-800">
                  <th scope="col" className="px-3 py-2 font-medium text-gray-500 dark:text-gray-400">
                    Detected Flare Site
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium text-gray-500 dark:text-gray-400">
                    Coordinates
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2 font-medium text-gray-500 dark:text-gray-400"
                    title="Atmospheric detection strength (ppb)"
                  >
                    <span className="block">Methane Concentration</span>
                    <span className="block text-xs font-normal text-gray-400 dark:text-gray-500">
                      Atmospheric detection strength (ppb)
                    </span>
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium text-gray-500 dark:text-gray-400">
                    Detected
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium text-gray-500 dark:text-gray-400">
                    Source
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-medium text-gray-500 dark:text-gray-400">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {mapHotspots.map((hotspot) => (
                  <tr
                    key={hotspot.id}
                    className="border-b border-gray-100 last:border-0 dark:border-zinc-800/60"
                  >
                    <td className="px-3 py-3 text-gray-900 dark:text-gray-100">
                      <span className="block font-medium">{hotspot.siteName}</span>
                      <span className="block font-mono text-xs text-gray-500 dark:text-gray-400">
                        {hotspot.id}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-mono text-xs text-gray-900 dark:text-gray-100">
                      {hotspot.latitude.toFixed(4)}, {hotspot.longitude.toFixed(4)}
                    </td>
                    <td className="px-3 py-3 text-gray-900 dark:text-gray-100">
                      {hotspot.intensity_ppb.toLocaleString('en-US')} ppb
                    </td>
                    <td className="px-3 py-3 text-gray-900 dark:text-gray-100">
                      {formatUtc(hotspot.detected_at)}
                    </td>
                    <td className="px-3 py-3 text-gray-900 dark:text-gray-100">
                      {hotspot.source}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void handleCopy(hotspot)}
                        aria-label={copyAriaLabel(hotspot)}
                        className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 dark:hover:bg-emerald-900/50 transition-colors"
                      >
                        {copyLabel(hotspot)}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p aria-live="polite" className="sr-only">
            {copyFeedback?.status === 'copied'
              ? 'Coordinates copied.'
              : copyFeedback?.status === 'failed'
                ? 'Copy failed.'
                : ''}
          </p>
        </>
      )}
    </section>
  );
}
