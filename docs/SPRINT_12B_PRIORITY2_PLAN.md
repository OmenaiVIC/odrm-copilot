# Sprint 12B Priority 2 Plan — Accessible Professionalism

| | |
|---|---|
| Status | Approved for implementation by user directive |
| Date | 2026-11-30 |
| Deliverable | Plain-English dashboard, accessible map, KPI ribbon, prompt chips, and translated PDF labels |
| Baseline | `708ff01` |
| Scope | Sprint 12B Priority 2 only |

## 1. Objective

Make the grant-reviewer demo understandable in ten seconds without weakening the
engineering surface. Plain-English labels come first; the technical term remains
available in the field hint, map drawer, or advanced section.

## 2. In scope

1. **Jargon Translation Matrix** across the simulation form, results panel, demo
   history, market-price panel, map, chat, and PDF.
2. **Map refactor**: `CircleMarker`, correct Esri attribution, colorblind-safe
   status colors, hover tooltip, click-to-open progressive-disclosure drawer, and
   a `Run Feasibility Simulation` call to action.
3. **Hero KPI ribbon**: climate impact, annual net profit and break-even time,
   plus a SHA-256 data fingerprint with an integrity-only disclaimer.
4. **Chat prompt chips**: three clickable prompts above the composer.
5. **Banner update**: retire `Coming Soon: Operational Intelligence`; replace it
   with `Current Capability`.
6. **Compliance & Limitations dropdown**: preserve the three legal disclaimers
   verbatim in the results panel.
7. **PDF translation**: apply the same matrix to report labels and express
   break-even time in months.

## 3. Out of scope

- Backend `Hotspot` model, detection API, or fixture changes.
- Soroban anchoring, trust modal, deal-room link, or Next.js upgrade.
- New economic models or changes to seeded demo economics.
- Auth, demo-session, or persistence changes.

## 4. Decisions

| ID | Decision | Rationale |
|---|---|---|
| P2-D1 | Keep API field names and TypeScript types unchanged. Translate display labels only. | Avoids a backend contract change and keeps audit payloads stable. |
| P2-D2 | Enrich map hotspots in the frontend with deterministic demo profiles in `map-hotspot.ts`. | Backend hotspot payload is fixed at six fields by tests. |
| P2-D3 | Compute KPI totals from the six detected hotspots. | Single, reproducible source for the ribbon. |
| P2-D4 | Label the KPI badge `Data Fingerprint`, with a tooltip stating it is an integrity checksum, not an audit or carbon-credit verification. | Avoids implying that synthetic data is audited. |
| P2-D5 | Convert payback years to whole months at display time only. | Matches the jargon matrix without changing stored or seeded values. |
| P2-D6 | Render the drawer inside `DetectionPanel`; the map remains a presentational component. | Keeps map tests small and the drawer testable without Leaflet. |

## 5. Files to create or modify

### Frontend

- `src/components/detection/map-hotspot.ts` — new display profiles and KPI
  aggregation helpers.
- `src/components/detection/hotspot-map.tsx` — `CircleMarker`, `Tooltip`, status
  colors, Esri attribution, selection callback.
- `src/components/detection/detection-panel.tsx` — enriched hotspots, drawer,
  advanced toggle, CTA, translated headings.
- `src/components/detection/detection-panel.test.tsx` — `CircleMarker` and
  `Tooltip` mocks, drawer and CTA tests.
- `src/components/dashboard/hero-kpis.tsx` — new KPI ribbon.
- `src/components/dashboard/hero-kpis.test.tsx` — aggregation and fingerprint
  tests.
- `src/components/dashboard/dashboard.tsx` — render ribbon, form id, CTA scroll.
- `src/components/dashboard/dashboard.test.tsx` — month-based payback assertions.
- `src/components/dashboard/conditions-fields.tsx` — translated labels and hints.
- `src/components/dashboard/conditions-fields.test.tsx` — updated queries.
- `src/components/dashboard/financial-fields.tsx` — translated labels.
- `src/components/dashboard/financial-fields.test.tsx` — updated queries.
- `src/components/dashboard/results-panel.tsx` — translated metrics, compliance
  dropdown, month-based break-even.
- `src/components/dashboard/results-panel.test.tsx` — updated assertions.
- `src/components/dashboard/demo-history.tsx` — translated card labels and
  month-based break-even.
- `src/components/dashboard/market-price-panel.tsx` — translated price labels.
- `src/components/dashboard/roadmap-banner.tsx` — `Current Capability` heading.
- `src/components/chat/chat-interface.tsx` — prompt chips.
- `src/components/chat/chat-interface.test.tsx` — chip behavior.
- `src/components/ui/field.tsx` — optional `hint` prop.
- `src/lib/format.ts` — new `formatBreakEvenMonths` helper.
- `src/lib/hash.ts` — new browser SHA-256 helper.

### Backend

- `src/odrm/reporting/pdf.py` — translated labels and month-based break-even.
- `tests/unit/reporting/test_pdf.py` — translated-label and month assertions.

## 6. Testing strategy

- Frontend: `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`.
- Backend: `pytest -q`, `ruff check src tests`, `mypy src`.
- New frontend tests cover: map marker count and coordinates, drawer contents,
  CTA callback, KPI totals, fingerprint rendering, prompt chips, translated
  labels, compliance dropdown, and month-based break-even.
- New backend tests cover: translated PDF labels, break-even months, and the
  unchanged legal disclaimer text.

## 7. Audit Readiness impact

| Item | Impact |
|---|---|
| Scope traceability | This plan is limited to Priority 2 and leaves Priority 3 and 4 untouched. |
| Repo hygiene | No new dependencies, no generated files, no local persistence. |
| Integration tests | Existing map tests are extended for the drawer and CTA. |
| Threat model | Unchanged; no new network boundary or secret handling. |
| Dataflow | Unchanged; hotspot enrichment stays in the browser. |
| Cryptographic correctness | The KPI fingerprint uses SHA-256 over displayed data and is explicitly labelled integrity-only. |
| LLM boundary | Unchanged; no prompt or guardrail changes. |
| Personal data | No new personal data is collected or stored. |

## 8. Phase 4 authorization

The user directed implementation to continue on 2026-11-30. This plan records
that directive and limits Phase 4 to the files and tests listed above.
