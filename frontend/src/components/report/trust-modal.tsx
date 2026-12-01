'use client';

import { useEffect, useRef, useState } from 'react';
import { sha256Hex } from '@/lib/hash';
import { stellarTxExplorerUrl } from '@/lib/stellar';
import type { PublicReport } from '@/lib/types';

interface TrustModalProps {
  report: PublicReport;
  open: boolean;
  onClose: () => void;
}

type Verification =
  | { status: 'verifying'; computed: null }
  | { status: 'match'; computed: string }
  | { status: 'mismatch'; computed: string }
  | { status: 'error'; computed: null };

type VerificationResult = Verification & {
  payload: string;
  sha256: string;
};

export function TrustModal({ report, open, onClose }: TrustModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [result, setResult] = useState<VerificationResult | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    let cancelled = false;

    sha256Hex(report.canonical_payload)
      .then((computed) => {
        if (cancelled) {
          return;
        }

        setResult({
          payload: report.canonical_payload,
          sha256: report.sha256,
          status:
            computed.toLowerCase() === report.sha256.toLowerCase()
              ? 'match'
              : 'mismatch',
          computed,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setResult({
            payload: report.canonical_payload,
            sha256: report.sha256,
            status: 'error',
            computed: null,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, report.canonical_payload, report.sha256]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    closeButtonRef.current?.focus();
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const verification: Verification =
    result &&
    result.payload === report.canonical_payload &&
    result.sha256 === report.sha256
      ? result
      : { status: 'verifying', computed: null };

  const verificationClass =
    verification.status === 'match'
      ? 'border-green-200 bg-green-50 text-green-800 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300'
      : verification.status === 'mismatch' || verification.status === 'error'
        ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300'
        : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="trust-modal-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 p-5 dark:border-zinc-800">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
              Report integrity
            </p>
            <h2
              id="trust-modal-title"
              className="mt-1 text-xl font-semibold text-slate-900 dark:text-white"
            >
              Trust &amp; Transparency
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">
              Recompute the report digest locally before relying on this
              document.
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close trust and transparency dialog"
            className="rounded-lg border border-slate-300 px-2.5 py-1 text-lg leading-none text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            &times;
          </button>
        </header>

        <div className="space-y-5 p-5">
          <section
            role="status"
            aria-live="polite"
            className={`rounded-xl border p-4 ${verificationClass}`}
          >
            {verification.status === 'verifying' && (
              <p className="text-sm font-medium">Recomputing SHA-256...</p>
            )}
            {verification.status === 'match' && (
              <>
                <p className="text-sm font-semibold">
                  Browser-Verified Hash Match
                </p>
                <p className="mt-1 text-xs">
                  The canonical report payload hashes to the digest recorded by
                  the reporting service.
                </p>
              </>
            )}
            {verification.status === 'mismatch' && (
              <>
                <p className="text-sm font-semibold">Hash Mismatch</p>
                <p className="mt-1 text-xs">
                  The displayed payload does not match the recorded digest. Do
                  not rely on this report until the issuer explains the
                  difference.
                </p>
              </>
            )}
            {verification.status === 'error' && (
              <>
                <p className="text-sm font-semibold">
                  Browser Verification Unavailable
                </p>
                <p className="mt-1 text-xs">
                  This browser could not compute SHA-256. Try a modern browser
                  over HTTPS.
                </p>
              </>
            )}
          </section>

          <dl className="space-y-3 text-sm">
            <div>
              <dt className="font-medium text-slate-500 dark:text-zinc-400">
                Expected SHA-256
              </dt>
              <dd className="mt-1 break-all font-mono text-xs text-slate-800 dark:text-zinc-200">
                {report.sha256}
              </dd>
            </div>
            {verification.computed && (
              <div>
                <dt className="font-medium text-slate-500 dark:text-zinc-400">
                  Computed SHA-256
                </dt>
                <dd className="mt-1 break-all font-mono text-xs text-slate-800 dark:text-zinc-200">
                  {verification.computed}
                </dd>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="font-medium text-slate-500 dark:text-zinc-400">
                  Report ID
                </dt>
                <dd className="mt-1 break-all font-mono text-xs text-slate-800 dark:text-zinc-200">
                  {report.report_id}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500 dark:text-zinc-400">
                  Screening hash
                </dt>
                <dd className="mt-1 break-all font-mono text-xs text-slate-800 dark:text-zinc-200">
                  {report.screening_hash}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500 dark:text-zinc-400">
                  Generated at
                </dt>
                <dd className="mt-1 font-mono text-xs text-slate-800 dark:text-zinc-200">
                  {report.generated_at}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500 dark:text-zinc-400">
                  Stellar anchor
                </dt>
                <dd className="mt-1 text-xs text-slate-800 dark:text-zinc-200">
                  {report.anchor_tx ? (
                    <a
                      href={stellarTxExplorerUrl(report.anchor_tx)}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-blue-700 underline underline-offset-2 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      View transaction on Stellar.expert
                    </a>
                  ) : report.anchor_status === 'failed' ? (
                    'Stellar anchoring failed'
                  ) : (
                    'Stellar anchoring pending'
                  )}
                </dd>
              </div>
            </div>
          </dl>

          <details className="rounded-xl border border-slate-200 p-3 dark:border-zinc-800">
            <summary className="cursor-pointer text-sm font-medium text-slate-700 dark:text-zinc-300">
              View canonical payload
            </summary>
            <pre className="mt-3 max-h-56 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-slate-50 p-3 font-mono text-xs text-slate-700 dark:bg-zinc-950 dark:text-zinc-300">
              {report.canonical_payload}
            </pre>
          </details>

          <p className="text-xs text-slate-500 dark:text-zinc-400">
            This verifies that the report payload matches the SHA-256 digest. It
            is not a bankable audit or a verified carbon credit.
          </p>
        </div>
      </div>
    </div>
  );
}
