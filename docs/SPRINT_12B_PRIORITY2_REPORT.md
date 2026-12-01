# Sprint 12B Priority 2 Report - Accessible Professionalism

| | |
|---|---|
| Status | Implementation complete; pending CTO audit |
| Date | 2026-12-01 |
| Baseline | `708ff01` |
| Plan | `docs/SPRINT_12B_PRIORITY2_PLAN.md` |
| Commit | None (implementation intentionally left uncommitted for audit) |
| Scope | Sprint 12B Priority 2 only |

## 1. Executive Summary

The grant-reviewer dashboard now leads with plain-English impact and financial
signals. The map uses accessible status markers and a click-to-open detail
drawer, the dashboard shows a KPI ribbon with an integrity-only fingerprint, the
simulation form and results use the approved jargon translation matrix, the PDF
uses the same language, and the chat exposes three suggested prompts.

The backend `Hotspot` model, detection API, fixtures, seeded economics, auth, and
persistence were not changed. Hotspot enrichment is browser-only and all API
field names remain stable.

## 2. What Was Built

### 2.1 Accessible map and site drawer

- Replaced Leaflet `Marker`/`Popup` with `CircleMarker`/`Tooltip`.
- Added status labels and colorblind-safe colors:
  - `Active Uncaptured Flare` - `#b45309`
  - `Priority Uncaptured Flare` - `#b91c1c`
  - `High-Viability Simulated Site` - `#0f766e`
  - `Under Review` - `#4b5563`
- Added correct Esri attribution:
  `Tiles (c) Esri - Source: Esri, Maxar, Earthstar Geographics`
  (the rendered string uses the Esri attribution format required by the plan).
- Added six deterministic site profiles for `mock-nogiet-001` through `006`.
- Added a detail drawer with site name, status, estimated flare, potential CO2
  capture, estimated revenue, and an advanced section containing ID, coordinates,
  detected timestamp, source, estimated net profit, and estimated upfront
  investment.
- Added `Close details` and `Run Feasibility Simulation` actions. The CTA scrolls
  to `#screening-form` and focuses the temperature input. It does not close the
  drawer, so the selected site remains in context while the form is edited.

### 2.2 Hero KPI ribbon

- Added `HeroKpis` between the detection panel and demo history.
- Aggregates the six detected sites: `86,800 tonnes CO2 / year`, `~18,870 cars
  removed`, `$8.4M / year` net profit, and `Break-Even: 54 Months`.
- Shows a SHA-256 `Data Fingerprint` of the displayed hotspot payload, first 12
  uppercase hex characters followed by `...`.
- Disclaimer: `SHA-256 integrity check of displayed demo data. Not an audit or
  carbon-credit verification.`

### 2.3 Plain-English translation

- Conditions:
  - `Gas Mix Balance (Methane : Oxygen)`, hint `Methane-to-oxygen ratio`
  - `CO2-to-Methane Ratio`
  - `Steam-to-Methane Ratio`
  - `Gas Flow Rate`, hint `Gas hourly space velocity`
  - `Inert Gas Impurity`, hint `Nitrogen dilution`
- Financial assumptions:
  - `Methane Feed Rate`
  - `Upfront Investment`
  - `CO2 Capture Target`
  - `Natural Gas Price`
  - `Clean Fuel Output Price`
  - `Environmental Revenue Price`
  - `Operating Costs`
- Results:
  - `AI Simulation Engine`
  - `Methane Captured`
  - `Clean Industrial Fuel Output`
  - `Financial & Climate Feasibility`
  - `Annual Net Profit`
  - `Return on Investment`
  - `Break-Even Time`
  - `Clean Fuel Production`
  - `Operating Costs`
  - `Net Profit`
  - `Simulation Engine Provenance`
- Demo history uses `Return on Investment` and `Break-Even Time` in months.
- Market panel uses `Natural Gas Price`, `Clean Fuel Output`, and
  `Environmental Revenue`.
- Dashboard tooltip for the conservative baseline now reads:
  `Applies $8M upfront investment, 7.5% operating costs, and $2.80 clean fuel
  output pricing at default conditions.`
- `formatBreakEvenMonths` converts years to rounded months and returns
  `Not available` for null, NaN, or non-finite input.
- Field hints are rendered outside the label and connected with
  `aria-describedby`. The `Catalyst *` label remains unchanged.

### 2.4 Compliance and report

- Added a `Compliance & Limitations` disclosure before the report download.
- Preserved the three legal limitations verbatim:
  - `Not a Bankable Audit: A bank will require an independent engineering firm to verify these numbers before funding your project.`
  - `Not a Verified Carbon Credit: This calculates your potential carbon savings, but it cannot be sold on international carbon markets without a multi-year, independent verification audit.`
  - `Not a Blockchain Proof: This is a digital fingerprint of this specific document, not a blockchain-anchored smart contract.`
- Applied the translation matrix to the PDF labels and changed break-even to
  months.
- Translated PDF warning copy for environmental revenue, clean fuel output, and
  negative net profit.
- Replaced `surrogate models` user-facing wording with `AI simulation engine
  (pinned models)` while preserving the exact legal notice.

### 2.5 Banner and chat

- Roadmap heading is `Current Capability`.
- Body: `The screening workflow is live today. The operational-intelligence
  features below are in development for the NUPRC Pilot phase.`
- Added three prompt chips above the composer:
  - `Maximize profit at this site`
  - `What if upfront investment rises to $7M?`
  - `Explain this report for an ESG investor`
- Chips prefill the message and focus the textarea; they do not auto-submit.

## 3. Test Coverage and Pass Rates

All commands were run from the repository root unless noted.

| Check | Result |
|---|---|
| Frontend Vitest | 12 files, 54 tests, 54 passed, 0 failed (100%) |
| Backend pytest | 646 passed, 0 failed (100%) |
| ESLint (`npm run lint`) | Passed |
| TypeScript (`npm run typecheck`) | Passed |
| Next.js build | Passed |
| Ruff | `All checks passed!` |
| mypy | `Success: no issues found in 66 source files` |

No coverage percentage is reported because the repository does not currently
produce a coverage report for these suites; pass rates above are the executed
test results.

### 3.1 Raw frontend evidence

```text
> frontend@0.1.0 lint
> eslint

> frontend@0.1.0 test
> vitest run

Test Files  12 passed (12)
     Tests  54 passed (54)

> frontend@0.1.0 typecheck
> tsc --noEmit

> frontend@0.1.0 build
> next build

Next.js 16.4.3 (Turbopack)
Compiled successfully
Finished TypeScript
Generating static pages (6/6)

Route (app)
- /
- /_not-found
- /dashboard/admin/whitelist
- /dashboard/whitelist
```

### 3.2 Raw backend evidence

```text
$ .\.venv\Scripts\python.exe -m pytest -q
646 passed in 43.74s

$ .\.venv\Scripts\python.exe -m ruff check backend/src backend/tests
All checks passed!

$ .\.venv\Scripts\python.exe -m mypy backend/src
Success: no issues found in 66 source files
```

### 3.3 Test coverage by surface

- Map and drawer: marker count/coordinates/colors, tooltip content, drawer
  fields, advanced details, CTA callback, and close behavior.
- KPI ribbon: aggregation totals, fingerprint value, and unavailable/loading
  states.
- Translation: conditions, financial assumptions, results, market prices, demo
  history, PDF labels, and warning copy.
- Compliance: the three legal limitations remain present verbatim.
- Chat: prompt chip labels, prefill behavior, focus behavior, and no auto-submit.
- Formatting: month conversion and finite-value fallback.

## 4. Deviations from the Original Plan

| Deviation | Reason |
|---|---|
| Operating-cost unit is `% of initial investment/year` instead of the plan's `% of upfront investment/year`. | `getByLabelText(/Upfront Investment/i)` matched both the CAPEX field and the OPEX field because the accessible name included the unit. The wording keeps the distinction plain while preserving the CAPEX label. |
| The drawer CTA leaves the drawer open. | Keeps the selected site visible while the page scrolls to the form. `Close details` remains the explicit dismissal action. |
| `backend/src/odrm/reporting/content.py` warning copy was translated, in addition to the plan's `pdf.py` and `test_pdf.py` changes. | The PDF renders warning messages from this module. Translating only the table labels would have left jargon in the same report. |
| The conservative-baseline tooltip was translated and the KPI ribbon received dark-mode classes during final audit. | Both are presentation-only changes needed to meet the plain-English and dashboard-consistency objective. |
| `formatBreakEvenMonths` now rejects non-finite values and has an Infinity regression test. | Prevents `Infinity Months` from reaching the UI. |

No backend `Hotspot` model, detection API, fixture, seeded economics, auth, or
persistence changes were made.

## 5. Known Issues and Technical Debt

1. Unknown hotspot IDs fall back to a heuristic synthetic profile scaled from
   `intensity_ppb`. The current demo uses only known mock IDs. Before production
   or external financial claims, unknown/real hotspots must receive real
   economics or be displayed without invented financials.
2. The `HeroKpis` fingerprint is not synchronously cleared when data becomes
   non-array. The section is hidden in that state, so this is not user-visible;
   clearing it synchronously triggered the `react-hooks/set-state-in-effect`
   lint rule.
3. The PDF says `% of upfront investment / year` while the UI says
   `% of initial investment/year`. Both are plain English but the wording is not
   identical.
4. Leaflet is mocked in jsdom tests. The production build validates the import
   and SSR path, but there is no browser-level map rendering test.
5. The report has no line-coverage metric; verification relies on the executed
   frontend and backend suites listed above.

## 6. Audit Readiness Status

### Mandatory items

| # | Item | Status | Evidence / rationale |
|---|---|---|---|
| 1 | Scope traceability | Compliant | Plan limits work to Priority 2, baseline `708ff01`; no API/model/fixture changes. |
| 2 | Repo hygiene | Compliant | Source and tests only; no new dependencies, generated files, or local persistence. Changes remain uncommitted pending audit. |
| 3 | Integration tests | Compliant | 54 frontend tests and 646 backend tests executed; raw output in Section 3. |
| 4 | Threat model | N/A | No auth, network boundary, secret handling, or external-contract change. Existing threat model is unchanged. |
| 5 | Dataflow diagram | N/A | Enrichment stays in the browser; no new data flow or trust boundary. |
| 6 | Cryptographic correctness | Compliant | Existing evidence-chain tests pass. The new SHA-256 fingerprint is an integrity display only and is explicitly disclaimed; it is not presented as an evidence proof. |
| 7 | LLM boundary integrity | N/A | No prompt, guardrail, model, or LLM request-path change. Prompt chips only prefill user input. |
| 8 | Personal data handling | N/A | No new personal data, auth, retention, or persistence behavior. |

### Bonus items

| # | Item | Status | Evidence / rationale |
|---|---|---|---|
| 9 | Tooling scan | N/A | No dependency changes; no new CVE surface was introduced. |
| 10 | Remediation plan | N/A | No new findings from this scope. |
| 11 | Dependency review | N/A | `package.json` and `pyproject.toml` were not changed. |

No mandatory item is deferred.

## 7. Files Changed

Modified:

- `backend/src/odrm/reporting/content.py`
- `backend/src/odrm/reporting/pdf.py`
- `backend/tests/unit/reporting/test_pdf.py`
- `frontend/src/components/chat/chat-interface.tsx`
- `frontend/src/components/chat/chat-interface.test.tsx`
- `frontend/src/components/dashboard/conditions-fields.tsx`
- `frontend/src/components/dashboard/conditions-fields.test.tsx`
- `frontend/src/components/dashboard/dashboard.tsx`
- `frontend/src/components/dashboard/dashboard.test.tsx`
- `frontend/src/components/dashboard/demo-history.tsx`
- `frontend/src/components/dashboard/financial-fields.tsx`
- `frontend/src/components/dashboard/financial-fields.test.tsx`
- `frontend/src/components/dashboard/market-price-panel.tsx`
- `frontend/src/components/dashboard/market-price-panel.test.tsx`
- `frontend/src/components/dashboard/results-panel.tsx`
- `frontend/src/components/dashboard/results-panel.test.tsx`
- `frontend/src/components/dashboard/roadmap-banner.tsx`
- `frontend/src/components/detection/detection-panel.tsx`
- `frontend/src/components/detection/detection-panel.test.tsx`
- `frontend/src/components/detection/hotspot-map.tsx`
- `frontend/src/components/ui/field.tsx`

New:

- `docs/SPRINT_12B_PRIORITY2_PLAN.md`
- `docs/SPRINT_12B_PRIORITY2_REPORT.md`
- `frontend/src/components/dashboard/hero-kpis.tsx`
- `frontend/src/components/dashboard/hero-kpis.test.tsx`
- `frontend/src/components/detection/map-hotspot.ts`
- `frontend/src/lib/format.ts`
- `frontend/src/lib/format.test.ts`
- `frontend/src/lib/hash.ts`

## 8. Stop Point

Per the user directive, implementation and verification stop here. No commit or
push has been performed. The next action is CTO audit of the uncommitted diff and
this report.
