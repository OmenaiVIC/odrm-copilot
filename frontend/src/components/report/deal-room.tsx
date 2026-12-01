'use client';

import { useCallback, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ApiError,
  getPublicReport,
  getPublicReportPdfUrl,
  getPublicReportWorkbookUrl,
} from '@/lib/api';
import { formatBreakEvenMonths, formatUsdCompact } from '@/lib/format';
import { stellarTxExplorerUrl } from '@/lib/stellar';
import { TrustModal } from './trust-modal';

interface DealRoomProps {
  reportId: string;
}

export function DealRoom({ reportId }: DealRoomProps) {
  const [trustOpen, setTrustOpen] = useState(false);
  const closeTrust = useCallback(() => setTrustOpen(false), []);
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['public-report', reportId],
    queryFn: () => getPublicReport(reportId),
  });

  if (isPending) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-zinc-950">
        <p role="status" className="text-sm text-slate-600 dark:text-zinc-400">
          Loading public report...
        </p>
      </main>
    );
  }

  if (isError || !data) {
    const notFound = error instanceof ApiError && error.status === 404;

    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-zinc-950">
        <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
            Valoris Deal Room
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">
            {notFound ? 'Report not found' : 'Report unavailable'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400">
            {notFound
              ? 'The link may be expired or incorrect. Check the report ID with the issuer.'
              : 'The public report could not be loaded. Please try again.'}
          </p>
          {!notFound && (
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-5 rounded-xl border border-blue-600 px-5 py-2.5 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-blue-500 dark:text-blue-400 dark:hover:bg-blue-950/40"
            >
              Try again
            </button>
          )}
        </section>
      </main>
    );
  }

  const { financials } = data.response;
  const roi = financials.roi_pct.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const co2 = financials.co2_consumed_tonnes_per_day.toLocaleString('en-US', {
    maximumFractionDigits: 2,
  });
  const anchorBadge =
    data.anchor_status === 'anchored' && data.anchor_tx
      ? 'Anchored on Stellar testnet'
      : data.anchor_status === 'failed'
        ? 'Stellar anchoring failed'
        : 'Stellar anchoring pending';

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      <header className="border-b border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-6 sm:flex-row sm:items-start sm:justify-between sm:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-700 dark:text-blue-400">
              Valoris Public Deal Room
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Flare-Gas Valorization Report
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-zinc-400">
              Read-only executive screening. No login is required to review or
              download this report.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left dark:border-zinc-700 dark:bg-zinc-800">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-zinc-400">
              Integrity status
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-zinc-200">
              {anchorBadge}
            </p>
            {data.anchor_tx && (
              <a
                href={stellarTxExplorerUrl(data.anchor_tx)}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-block text-xs font-medium text-blue-700 underline underline-offset-2 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
              >
                View anchor transaction
              </a>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-6 px-5 py-8 sm:px-8">
        <section
          aria-labelledby="deal-room-kpis"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2
                id="deal-room-kpis"
                className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400"
              >
                Executive summary
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                Generated {data.generated_at} · Report ID {data.report_id}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTrustOpen(true)}
              className="rounded-xl border border-blue-600 px-4 py-2 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-blue-500 dark:text-blue-400 dark:hover:bg-blue-950/40"
            >
              Verify SHA-256
            </button>
          </div>

          <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-4 dark:bg-zinc-800">
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-zinc-400">
                Return on Investment
              </dt>
              <dd className="mt-1 text-2xl font-semibold">{`${roi}%`}</dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 dark:bg-zinc-800">
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-zinc-400">
                Payback
              </dt>
              <dd className="mt-1 text-2xl font-semibold">
                {formatBreakEvenMonths(financials.payback_years)}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 dark:bg-zinc-800">
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-zinc-400">
                CO2 Captured
              </dt>
              <dd className="mt-1 text-2xl font-semibold">
                {`${co2} tonnes CO2e / day`}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 dark:bg-zinc-800">
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-zinc-400">
                Annual Net Cash Flow
              </dt>
              <dd className="mt-1 text-2xl font-semibold">
                {`${formatUsdCompact(financials.annual_net_cash_flow_usd)} / year`}
              </dd>
            </div>
          </dl>

          <div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 text-sm dark:border-zinc-800 sm:grid-cols-3">
            <p>
              <span className="font-medium text-slate-500 dark:text-zinc-400">
                Methane conversion:
              </span>{' '}
              {(data.response.predictions.ch4_conversion * 100).toFixed(1)}%
            </p>
            <p>
              <span className="font-medium text-slate-500 dark:text-zinc-400">
                Syngas yield:
              </span>{' '}
              {data.response.predictions.syngas_yield_mol_per_mol_ch4.toFixed(2)}{' '}
              mol/mol CH4
            </p>
            <p>
              <span className="font-medium text-slate-500 dark:text-zinc-400">
                Catalyst:
              </span>{' '}
              {data.request.conditions.catalyst}
            </p>
          </div>

          {data.response.warnings.length > 0 && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              <p className="font-semibold">Screening notices</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {data.response.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400">
              Commercial snapshot
            </h2>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-4 dark:bg-zinc-800">
                <dt className="text-xs text-slate-500 dark:text-zinc-400">
                  Revenue
                </dt>
                <dd className="mt-1 font-semibold">
                  {`${formatUsdCompact(financials.total_revenue_usd_per_day)} / day`}
                </dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-4 dark:bg-zinc-800">
                <dt className="text-xs text-slate-500 dark:text-zinc-400">
                  Net cash flow
                </dt>
                <dd className="mt-1 font-semibold">
                  {`${formatUsdCompact(financials.net_cash_flow_usd_per_day)} / day`}
                </dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-4 dark:bg-zinc-800">
                <dt className="text-xs text-slate-500 dark:text-zinc-400">
                  Syngas output
                </dt>
                <dd className="mt-1 font-semibold">
                  {`${financials.syngas_nm3_per_day.toLocaleString('en-US')} Nm3 / day`}
                </dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-4 dark:bg-zinc-800">
                <dt className="text-xs text-slate-500 dark:text-zinc-400">
                  Carbon credit value
                </dt>
                <dd className="mt-1 font-semibold">
                  {`${formatUsdCompact(financials.carbon_credit_value_usd_per_day)} / day`}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400">
              Report integrity
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                  Canonical SHA-256
                </dt>
                <dd className="mt-1 break-all font-mono text-xs">
                  {data.sha256}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                  Screening hash
                </dt>
                <dd className="mt-1 break-all font-mono text-xs">
                  {data.screening_hash}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                  Stellar anchor
                </dt>
                <dd className="mt-1 break-all font-mono text-xs">
                  {data.anchor_tx ?? 'Not anchored'}
                </dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => setTrustOpen(true)}
              className="mt-4 w-full rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              Verify report integrity
            </button>
          </section>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400">
            Download the evidence package
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">
            The PDF and workbook are generated from the same canonical report
            payload shown above.
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <a
              href={getPublicReportPdfUrl(data.report_id)}
              className="rounded-xl bg-blue-700 px-5 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              Download Executive PDF
            </a>
            <a
              href={getPublicReportWorkbookUrl(data.report_id)}
              className="rounded-xl border border-slate-300 px-5 py-3 text-center text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              Download Regulatory Workbook
            </a>
          </div>
        </section>

        <p className="text-xs text-slate-500 dark:text-zinc-400">
          This Deal Room presents a screening estimate, not an investment
          recommendation, bankable audit, or verified carbon credit. Review the
          stated assumptions with the issuer before relying on the result.
        </p>
      </div>

      {trustOpen && (
        <TrustModal report={data} open onClose={closeTrust} />
      )}
    </main>
  );
}
