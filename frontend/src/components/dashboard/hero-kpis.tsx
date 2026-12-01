'use client';

import { useEffect, useMemo, useState } from 'react';
import { useDetectionHotspots } from '@/hooks/use-detection';
import { formatUsdCompact } from '@/lib/format';
import { sha256Hex } from '@/lib/hash';
import { buildHeroKpis, toMapHotspot } from '@/components/detection/map-hotspot';

export function HeroKpis() {
  const { data, isLoading } = useDetectionHotspots();
  const [fingerprint, setFingerprint] = useState<string | null>(null);

  const mapHotspots = useMemo(
    () => (Array.isArray(data) ? data.map(toMapHotspot) : []),
    [data],
  );
  const kpis = useMemo(() => buildHeroKpis(mapHotspots), [mapHotspots]);

  useEffect(() => {
    let cancelled = false;

    if (!Array.isArray(data)) {
      return;
    }

    const ordered = [...data].sort((left, right) => left.id.localeCompare(right.id));
    sha256Hex(JSON.stringify(ordered)).then((hash) => {
      if (!cancelled) {
        setFingerprint(`${hash.slice(0, 12).toUpperCase()}...`);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [data]);

  if (!Array.isArray(data)) {
    return (
      <section className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-sm">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400">
          Demo Impact Summary
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400">
          {isLoading
            ? 'Calculating impact summary...'
            : 'Impact summary unavailable.'}
        </p>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="hero-kpis-heading"
      className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="hero-kpis-heading"
            className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400"
          >
            Demo Impact Summary
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
            Aggregate screening estimates across detected flare sites.
          </p>
        </div>
      </div>

      <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl bg-slate-50 dark:bg-zinc-800 p-4">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-zinc-400">
            Total CO2
          </dt>
          <dd className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
            {kpis.totalCo2TonnesPerYear.toLocaleString('en-US')} tonnes CO2 / year
          </dd>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-zinc-800 p-4">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-zinc-400">
            Equivalent Cars
          </dt>
          <dd className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
            ≈ {kpis.equivalentCars.toLocaleString('en-US')} cars removed
          </dd>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-zinc-800 p-4">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-zinc-400">
            Annual Net Profit
          </dt>
          <dd className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
            {formatUsdCompact(kpis.annualNetProfitUsd)} / year
          </dd>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-zinc-800 p-4">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-zinc-400">
            Break-Even Time
          </dt>
          <dd className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
            Break-Even: {kpis.breakEvenMonths === null
              ? 'Not available'
              : `${kpis.breakEvenMonths} Months`}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-zinc-800 pt-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-zinc-400">
            Data Fingerprint
          </p>
          <p className="font-mono text-sm text-slate-700 dark:text-zinc-300">
            {fingerprint ?? 'Calculating...'}
          </p>
        </div>
        <p className="max-w-xl text-xs text-slate-500 dark:text-zinc-400">
          SHA-256 integrity check of displayed demo data. Not an audit or
          carbon-credit verification.
        </p>
      </div>
    </section>
  );
}
