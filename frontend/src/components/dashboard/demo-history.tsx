'use client';

import { useQuery } from '@tanstack/react-query';
import { getDemoScreenings } from '@/lib/api';
import type { DemoScreening } from '@/lib/types';

interface DemoHistoryProps {
  enabled: boolean;
  onSelect: (screening: DemoScreening) => void;
}

export function DemoHistory({ enabled, onSelect }: DemoHistoryProps) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['demo-screenings'],
    queryFn: getDemoScreenings,
    enabled,
  });

  if (!enabled) {
    return null;
  }

  return (
    <section
      aria-labelledby="demo-history-heading"
      className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="mb-4">
        <h2 id="demo-history-heading" className="text-lg font-semibold text-gray-900 dark:text-white">
          Demo Screening History
        </h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Three completed screenings are preloaded for this demo session.
        </p>
      </div>

      {isLoading && <p className="text-sm text-gray-500" role="status">Loading demo screenings...</p>}

      {isError && (
        <p className="text-sm text-red-600 dark:text-red-400">
          Demo screening history is unavailable right now.
        </p>
      )}

      {data && data.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {data.map((screening) => {
            const { financials } = screening.response;
            return (
              <article
                key={screening.id}
                className="flex flex-col gap-3 rounded-lg border border-gray-100 p-4 dark:border-zinc-800"
              >
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">{screening.label}</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{screening.location}</p>
                </div>
                <dl className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <dt className="text-xs text-gray-500">ROI</dt>
                    <dd className="font-semibold text-green-600">{financials.roi_pct.toFixed(2)}%</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-gray-500">Payback</dt>
                    <dd className="font-semibold text-gray-900 dark:text-white">
                      {financials.payback_years !== null
                        ? `${financials.payback_years.toFixed(2)} years`
                        : 'Not available'}
                    </dd>
                  </div>
                </dl>
                <button
                  type="button"
                  onClick={() => onSelect(screening)}
                  className="mt-auto rounded-lg bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-200 dark:bg-zinc-800 dark:text-gray-300 dark:hover:bg-zinc-700 transition-colors"
                >
                  Load {screening.label}
                </button>
              </article>
            );
          })}
        </div>
      )}

      <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
        Demo dataset modeled on public satellite flare detections; figures are screening estimates,
        not bankable.
      </p>
    </section>
  );
}
