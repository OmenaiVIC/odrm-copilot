# Sprint 12B Priority 3 (Phase 5) Report - Cryptographic Trust & Public Deal Room

| | |
|---|---|
| Status | Implementation complete; pending CTO audit |
| Date | 2026-12-01 |
| Baseline | `899cbf5` |
| Plan | `docs/SPRINT_12B_HARDENING_PLAN.md` (Priority 3, items 11-14) |
| Commit | None (implementation intentionally left uncommitted for audit) |
| Scope | Sprint 12B Priority 3 |

## 1. Executive Summary

Priority 3 closes the gap between a generated screening report and a shareable,
independently checkable evidence package. The backend now persists each report,
serves it through public read-only JSON/PDF/workbook endpoints, rate-limits those
endpoints, and wires the D5 Soroban evidence registry through a CLI-backed client.
The frontend adds a public, unauthenticated Deal Room and a Trust & Transparency
modal that recomputes the canonical payload digest in the browser.

The deployed Rust contract was not modified. Layer B is now wired for single-leaf
commitments via `register_evidence`; Layer C (real carbon-market integration)
remains out of scope. All backend and frontend gates pass. Live Testnet anchoring
remains feature-flag gated and was not exercised during verification; the
application path is covered by injected-runner tests.

## 2. What Was Built

### 2.1 Persistence Layer

- Added migration `0005_reports` (revises `0004_evidence_chain`). It creates the
  `reports` table with:
  - `report_id` primary key
  - `canonical_payload`
  - `sha256`
  - `request_snapshot` and `response_snapshot`
  - `screening_hash`
  - `merkle_root`
  - `anchor_status` (`pending`, `anchored`, `failed`) and `anchor_tx`
  - `generated_at`
  - length and status check constraints
  - `ix_reports_generated_at_report_id`
- `POST /api/v1/report` remains authenticated. It persists the report only when a
  screening hash is available and returns `X-Report-Persisted: true|false`.
  Persistence failure does not block the PDF response; the failure is logged and
  the unpersisted report is not advertised as publicly available.
- Added public, unauthenticated read endpoints:
  - `GET /api/v1/report/{report_id}` - `PublicReportResponse`
  - `GET /api/v1/report/{report_id}/pdf` - executive PDF
  - `GET /api/v1/report/{report_id}/workbook` - regulatory workbook
- Invalid UUIDs and unknown IDs return the canonical 404 shape:
  `{"code":"REPORT_NOT_FOUND","message":"Report not found."}`.
- Public report JSON exposes `report_id`, `generated_at`, `schema_version`,
  `sha256`, `screening_hash`, `merkle_root`, `anchor_status`, `anchor_tx`,
  `canonical_payload`, and the request/response snapshots.
- Added a shared public-report limiter, default `30` requests per `60` seconds per
  client IP plus report ID. It is configurable through
  `ODRM_PUBLIC_REPORT_RATE_LIMIT_PER_MINUTE` and
  `ODRM_PUBLIC_REPORT_RATE_LIMIT_WINDOW_SECONDS`, applies to JSON, PDF, and
  workbook reads, and returns HTTP 429 with `RATE_LIMITED` and `Retry-After`.
- PDF and workbook responses include `X-Report-Id`, `X-Report-SHA256`, and
  `X-Report-Anchoring`, plus attachment file names derived from the report ID.
- The regulatory workbook contains `Summary`, `Financials`, `Assumptions`,
  `Cryptographic Audit`, and `Canonical Payload` tabs. The Cryptographic Audit tab
  includes the report SHA-256, screening hash, single-leaf Merkle commitment,
  commitment formula, anchor status, transaction hash, and Stellar Explorer URL.

### 2.2 Anchor Model

- Added a CLI-backed `SorobanAnchorClient` using the deployed Testnet contract:
  - Contract: `CBARVWQJGOUIUAR5MYTSBJARV3VIQF5FPXGTHF73BM5XPOF24IIOSXXH`
  - Network: `testnet`
  - Source identity: `odrm-d5-deployer`
- The client validates the screening hash as 64 lowercase hex characters, invokes:
  `stellar contract invoke --id <contract> --source odrm-d5-deployer --network
  testnet -- register_evidence --detection_id <report_id> --evidence_hash
  <screening_hash>`, and parses the last 64-hex transaction hash from stdout.
- Missing CLI, timeout, process failure, non-zero exit, and missing transaction
  hash produce explicit anchor errors rather than silent success.
- Added `AnchorService` with:
  - disabled-by-default feature flag (`ODRM_SOROBAN_ANCHOR_ENABLED=false`)
  - idempotence for already-anchored reports
  - missing-report no-op
  - failure handling that records `anchor_status="failed"` and `anchor_tx=null`
  - success handling that records `anchor_status="anchored"` and the transaction
    hash
- The commitment remains a single leaf. For a single screening hash:
  `merkle_root = SHA256(0x00 || screening_hash)`. The contract applies the same
  leaf convention to the submitted `screening_hash`.
- `reports.sha256` remains the SHA-256 of the canonical report payload and is the
  digest recomputed by the browser. It is deliberately distinct from the anchor
  leaf input.
- The `store_root` prose in the plan and integration documentation was corrected.
  The deployed ABI has no `store_root` function; the only write path is
  `register_evidence(detection_id, evidence_hash)`. No contract code, deployment,
  or ABI was changed by this sprint.

### 2.3 Execution

- After successful persistence, `POST /report` schedules
  `AnchorService.anchor_report_async` with `asyncio.create_task`. Tasks are tracked
  in `app.state.anchor_tasks` and discarded on completion.
- Anchoring is fail-open: report generation and PDF delivery are not blocked by a
  disabled flag, CLI failure, or network failure. The persisted report reflects
  `pending`, `anchored`, or `failed` afterward.
- The public `/pdf` endpoint renders from the persisted record and passes
  `anchor_tx` into the PDF renderer. Anchored reports therefore receive the green
  `Verified on Stellar` badge and a `stellar.expert` transaction link.
- Important sequencing note: the PDF streamed by the original authenticated
  `POST /report` request is rendered before background anchoring starts, so that
  response is unanchored. The public `/pdf` endpoint is the anchored artifact and
  the authoritative share link.
- The background task is in-process, not a durable external queue. A process exit
  before completion leaves the report `pending`; durable retry is future work.

### 2.4 Frontend

- Added the public route `frontend/src/app/report/[report_id]/page.tsx`. It awaits
  Next.js 16 Promise-based route params and renders `DealRoom`; it is not wrapped
  in `AuthGate`.
- Added `DealRoom`, a read-only public report surface that loads
  `getPublicReport(report_id)` through React Query and shows:
  - report identity and generated timestamp
  - Executive summary KPIs: Return on Investment, Payback, CO2 Captured, Annual
    Net Cash Flow
  - methane conversion, syngas yield, and catalyst
  - commercial snapshot and report integrity hashes
  - anchor status badge and Stellar Explorer link
  - screening notices and the legal disclaimer
  - loading, 404, and retryable error states
- Added the Trust & Transparency modal. It recomputes the canonical payload digest
  with `crypto.subtle.digest` via `sha256Hex`, compares it to the recorded
  SHA-256, and shows:
  - `Browser-Verified Hash Match`
  - `Hash Mismatch`
  - `Browser Verification Unavailable`
- The modal is accessible: dialog semantics, `aria-modal`, labelled title,
  Escape/backdrop/close-button dismissal, focus restoration, body scroll lock,
  expected and computed digests, report/screening IDs, canonical payload details,
  and the Stellar link when anchored.
- Added direct download anchors for `Download Executive PDF` and
  `Download Regulatory Workbook`, using the public endpoint URL helpers.
- Scope guard respected: no duplicate Ecosystem Impact Widget was added. The
  Priority 2 `HeroKpis` remains the sole dashboard-wide aggregate; the Deal Room
  stays report-specific to avoid conflicting CO2 totals.

## 3. Verification Metrics

| Check | Result |
|---|---|
| Backend pytest | 674 passed, 0 failed |
| Frontend Vitest | 15 files, 67 tests, 67 passed, 0 failed |
| Ruff | `All checks passed!` |
| mypy | `Success: no issues found in 79 source files` |
| ESLint (`npm run lint`) | Clean |
| TypeScript (`npm run typecheck`) | Clean |
| Next.js build | Successful; `/report/[report_id]` is dynamic |

No coverage percentage is reported because the repository does not currently
produce a coverage report for these suites.

### 3.1 Raw backend evidence

```text
$ .\.venv\Scripts\python.exe -m pytest -q
674 passed in 27.09s

$ .\.venv\Scripts\python.exe -m ruff check backend/src backend/tests
All checks passed!

$ .\.venv\Scripts\python.exe -m mypy backend/src
Success: no issues found in 79 source files
```

### 3.2 Raw frontend evidence

```text
> frontend@0.1.0 test
> vitest run

Test Files  15 passed (15)
     Tests  67 passed (67)

> frontend@0.1.0 lint
> eslint

> frontend@0.1.0 typecheck
> tsc --noEmit

> frontend@0.1.0 build
> next build

Next.js 16.4.3 (Turbopack)
Compiled successfully in 6.4s
Finished TypeScript
Generating static pages (6/6)

Route (app)
- /
- /_not-found
- /dashboard/admin/whitelist
- /dashboard/whitelist
- /report/[report_id]  (dynamic)
```

### 3.3 Test coverage by surface

- Migration: upgrade, downgrade, columns, check constraints, and index.
- Anchor client: command shape, transaction-hash parsing, invalid hashes, CLI
  failure, timeout, and missing transaction hash.
- Anchor service: disabled flag, success, failure, idempotence, unknown report,
  and async wrapper.
- Public API: persisted report JSON, PDF, anchored PDF link, workbook audit tab,
  invalid/unknown 404s, rate limiting, persistence failure, and exposed headers.
- Frontend: route param handling, no-auth Deal Room render, KPI values, download
  URLs, Trust modal match/mismatch/Escape behavior, and 404 handling.

## 4. Deviations from the Original Plan

| Deviation | Reason |
|---|---|
| The anchor input is `screening_hash`, not `reports.sha256`. | The D2 commitment is a single-leaf Merkle root over the screening hash: `SHA256(0x00 || screening_hash)`. The deployed `register_evidence` function applies the same leaf convention. Anchoring `reports.sha256` would commit the canonical JSON digest instead and would not match the D2 leaf. `reports.sha256` remains the browser-verified report digest. |
| Operating-cost unit wording is `% of initial investment/year` instead of the plan's `% of upfront investment/year`. | Carried from Priority 2. The wording keeps the OPEX unit distinct while preserving the `Upfront Investment` CAPEX label and its accessible-name tests. |
| The selected-site drawer CTA keeps the drawer open. | Carried from Priority 2. `Run Feasibility Simulation` scrolls to `#screening-form` and focuses the temperature input while the selected site remains visible. `Close details` remains the explicit dismissal action. |

No other implementation deviations were introduced by Priority 3.

## 5. Audit Readiness Status

| Area | Status | Evidence / caveat |
|---|---|---|
| Cryptographic correctness | Confirmed at the application layer | The report digest is rebuilt from `canonical_payload` in the browser. The anchor commitment is the single-leaf D2 root, and the contract stores the same leaf convention. Application tests cover hash match, mismatch, anchor-command construction, and failure status. Live Testnet invocation is not claimed. |
| Repo hygiene | Confirmed | Source, tests, migration, and documentation only. No contract change, dependency change, generated PDF/workbook, local database, or secret is included. Changes are intentionally uncommitted for audit. |
| Integration tests | Confirmed | 674 backend tests and 67 frontend tests pass. Public JSON/PDF/workbook, migration, anchor client/service, rate limit, route, Deal Room, and Trust modal surfaces are covered. |
| Layer B wiring | Wired, single-leaf | Persisted report -> background `AnchorService` -> Stellar CLI `register_evidence` -> stored transaction hash -> public PDF/Deal Room link. The feature flag defaults off; no live Testnet anchor was performed in this verification. |
| Layer C (real carbon market) | Out of scope | No Verra/Gold Standard integration, carbon-credit issuance, or market API was added. The report remains a screening estimate, not a verified carbon credit. |
| Public access model | Reviewed | Public endpoints are unauthenticated by design. Access is possession-of-link using UUIDv4 report IDs plus the configured public-report rate limit. No per-user authorization is claimed. |

### 5.1 Audit notes

1. To exercise live anchoring, set `ODRM_SOROBAN_ANCHOR_ENABLED=true`, provide a
   funded `odrm-d5-deployer` source, and run a report through the authenticated
   endpoint. The current tests inject a CLI runner and do not prove live Stellar
   CLI stdout behavior.
2. The authenticated `POST /report` response PDF is intentionally pre-anchor.
   Verify the badge and link through the public `/pdf` endpoint after the report
   reaches `anchored`.
3. Anchoring is an in-process fail-open task. A process restart before task
   completion leaves the report `pending`; a durable retry worker is not part of
   this priority.
4. The existing deployment-scoped threat model remains authoritative. This report
   documents the new public read surface; the threat-model and dataflow documents
   were not expanded in this priority.

## 6. Files Changed

Modified:

- `backend/migrations/env.py`
- `backend/src/odrm/api/rate_limit.py`
- `backend/src/odrm/api/report.py`
- `backend/src/odrm/core/config.py`
- `backend/src/odrm/main.py`
- `backend/src/odrm/reporting/pdf.py`
- `backend/tests/conftest.py`
- `backend/tests/unit/reporting/test_pdf.py`
- `backend/tests/unit/test_report_api.py`
- `docs/SCF_MILESTONE_PLAN.md`
- `docs/SPRINT_11D2_PLAN.md`
- `docs/SPRINT_11_PLAN.md`
- `docs/STELLAR_INTEGRATION.md`
- `frontend/src/lib/api.test.ts`
- `frontend/src/lib/api.ts`
- `frontend/src/lib/types.ts`

New:

- `backend/migrations/versions/0005_reports.py`
- `backend/src/odrm/api/public_report.py`
- `backend/src/odrm/evidence/anchor.py`
- `backend/src/odrm/evidence/anchor_service.py`
- `backend/src/odrm/reporting/models.py`
- `backend/src/odrm/reporting/repository.py`
- `backend/src/odrm/reporting/service.py`
- `backend/src/odrm/reporting/workbook.py`
- `backend/tests/db/test_reports_migration.py`
- `backend/tests/unit/test_anchor.py`
- `backend/tests/unit/test_report_public_api.py`
- `frontend/src/app/report/[report_id]/page.tsx`
- `frontend/src/app/report/[report_id]/page.test.tsx`
- `frontend/src/components/report/deal-room.tsx`
- `frontend/src/components/report/deal-room.test.tsx`
- `frontend/src/components/report/trust-modal.tsx`
- `frontend/src/components/report/trust-modal.test.tsx`
- `frontend/src/lib/stellar.ts`
- `frontend/src/test/fixtures/public-report.ts`
- `docs/SPRINT_12B_PRIORITY3_REPORT.md`

## 7. Stop Point

Per the user directive, implementation, verification, and documentation stop here.
No commit or push has been performed. The next action is CTO audit of the
uncommitted diff and this report.
