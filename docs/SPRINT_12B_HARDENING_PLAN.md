\# Sprint 12B Plan — Unified Grant-Readiness \& Hardening



| | |

|---|---|

| Status | Draft - awaiting CTO Phase 2 approval |

| Date | 2026-11-29 |

| Deliverable | Frictionless grant-reviewer demo, accessible UI, and Layer B cryptographic wiring. |

| Baseline | `12298d5` (Post-Sprint 12A) |

| Phase 4 authorization phrase on record | Pending |



No implementation code, test code, or config file is performed until the CTO approves this plan and authorizes Phase 4. This document is the Phase 2 deliverable only.



\---



\## 1. Scope and traceability



\### 1.1 Objective

Transform Valoris from a "technically verified prototype" into a "persuasively demonstrable product" for the SCF, AI4D, and UNDP grant applications. This requires eliminating reviewer friction (UX), translating deep-tech jargon into "Accessible Professionalism," and wiring the on-chain Soroban anchoring (Layer B) directly into the PDF generation.



\### 1.2 In scope (Prioritized Execution Order)



\*\*Priority 1: The Frictionless Demo (UX \& Defaults)\*\*

1\. Implement `?demo=true` URL parameter and a "Launch Live Demo" button on the landing page. Auto-authenticate a short-lived, sandboxed JWT session (`role: demo\_reviewer`).

2\. Pre-seed 3 completed screenings in the demo session so the history tab is populated.

3\. Ship "Golden Run" defaults: Change `co2\_utilization\_fraction` default to 0.40 (40%) so the first simulation shows positive ESG impact.

4\. Add "Conservative Baseline" preset: Add a realistic preset (18-24 month payback, 35-55% ROI) to counter "too good to be true" skepticism.

5\. Mitigate Render cold starts: Implement a lightweight external cron ping (GitHub Actions every 10 mins hitting `/health`) and add a graceful "Waking physics engine..." loading state if a request exceeds 2 seconds.

6\. \*\*Mandatory Co-Advisor Guardrail 1 (IP rate-limiting):\*\* Demo-role sessions (`role: demo\_reviewer`) must be IP-rate-limited on `/predict` and `/chat` to protect the Gemini API key and the Render worker.

7\. \*\*Mandatory Co-Advisor Guardrail 3 (Stateless-disk rule):\*\* Zero state (generated PDFs, SQLite files) may be written to Render's local disk. Stream PDFs in memory; persist all audit logs to Neon Postgres.



\*\*Priority 2: Accessible Professionalism (UI, Map, Jargon)\*\*

6\. Apply the Jargon Translation Matrix (see Section 2.1) across all UI labels, map tooltips, and PDF headers.

7\. Map Refactor: 

&#x20;  - Swap `Marker` → `CircleMarker` properly in-editor.

&#x20;  - Fix Esri attribution text (currently incorrectly says "OpenStreetMap contributors").

&#x20;  - Implement colorblind-safe status pins (Amber/Red for active, Teal/Green for simulated).

&#x20;  - Implement progressive disclosure drawer on marker click (plain-English impact first, engineering data in "Advanced" toggle).

8\. Chat UX: Add 3 clickable prompt chips above the chat input (e.g., \*"Maximize profit at this site"\*).

9\. UI Banner Update: Retire "Coming Soon: Operational Intelligence". Replace with "Current Capability".

10\. Disclaimer Placement: Tuck the legal disclaimers ("Not a Bankable Audit", etc.) into a "Compliance \& Limitations" dropdown.



\*\*Priority 3: Cryptographic Trust \& Multi-Party Utility (Layer B \& Features)\*\*

11\. PDF-to-Soroban Wiring: Submit the D2 Merkle Tree hash to the D5 Soroban contract's `store\_root` function. Embed a clickable link to Stellar.expert showing the transaction hash in the PDF.

12\. Trust \& Transparency Modal: Implement live client-side hashing (`crypto.subtle.digest`) in the browser to show a "Browser-Verified Hash Match" checkmark.

13\. Ecosystem Impact Widget: Add a dashboard widget aggregating mock data: \*"If these 6 detected sites were captured, Valoris would help prevent 12,000 tonnes of CO2e per year."\*

14\. Shareable Deal Room Link: Implement `/report/{report\_id}`. Opens a clean, public, non-editable executive summary of any screening report.



\*\*Priority 4: Technical Debt, Testing \& CI/CD (Legacy)\*\*

15\. Next.js Upgrade: Bump Next.js 16.4.3 → 16.4.6 (gated Phase 4).

16\. Env-Driven Config Cleanup: Drive `cors\_origins` from env only; revert hardcoded `config.py` default edit. Make `database\_url` absolute/consistent between CLI and app.

17\. D4 Map Integration Test: Add a real map integration test (currently mocks MapContainer).

18\. SEP-0055 On-Chain Verification: Upgrade `stellar-cli` to a version supporting the `verify` subcommand.

19\. Rust CI/CD Pipeline: Implement `.github/workflows/contracts.yml` (fmt, clippy, test, build, audit).



\### 1.3 Out of scope

\- Real carbon market integration (Verra/Gold Standard APIs).

\- Full threat-model expansion beyond the deployment boundary.

\- Model retraining or new model versions.



\---



\## 2. Verified facts and deployment gotchas



\### 2.1 The Jargon Translation Matrix (Mandatory)

Every technical term on the left must appear on the right in the user-facing surface. The technical term can remain in a tooltip or "advanced view" toggle.



| Current Technical Term (UI / Map / PDF) | Target "Accessible Professional" Surface Text |

|---|---|

| `NOGIET hotspot` (Map marker) | \*\*Detected Flare Site\*\* |

| `Syngas yield` | \*\*Clean Industrial Fuel Output\*\* |

| `CO2 utilization fraction` | \*\*CO2 Capture Target\*\* |

| `TEA (Techno-Economic Analysis)` | \*\*Financial \& Climate Feasibility\*\* |

| `CH4 conversion` | \*\*Methane Captured (%)\*\* |

| `Surrogate models` | \*\*AI Simulation Engine\*\* |

| `Carbon Credit Price` | \*\*Environmental Revenue\*\* |

| `Payback period (0.67 years)` | \*\*Break-Even Time (8 Months)\*\* |

| `GHSV / Ratios` | \*\*Gas Flow Rate / Gas Mix Balance\*\* |

| `N2 dilution` | \*\*Inert Gas Impurity (%)\*\* |

| `OPEX / CAPEX` | \*\*Operating Costs / Upfront Investment\*\* |



\### 2.2 The "10-Second Rule" Dashboard Layout

For the `?demo=true` route, the dashboard layout must be inverted to prioritize impact over inputs:

1\. \*\*Top (Hero KPIs):\*\* Three cards showing \*\*Climate Impact\*\* (Tons CO2 Captured), \*\*Financial Return\*\* (Annual Profit \& Break-Even Time), and \*\*Audit Status\*\* (Verified Data Fingerprint).

2\. \*\*Middle (The Map):\*\* The map with "Detected Flare Site" markers. Tooltips show plain-English impact first; engineering data is hidden in an "Advanced" toggle.

3\. \*\*Bottom (Inputs):\*\* The simulation form and detailed financial breakdown (collapsible).



\### 2.3 Render Cold-Start Latency

The Render free tier spins down after 15 minutes of inactivity. The first API call will hang for 30-60 seconds. This breaks the "10-Second Rule." We must implement a cron ping and a graceful UI loading state.



\---



\## 3. Decisions requiring CTO approval



| ID | Decision | Rationale | Alternative |

|---|---|---|---|

| D1 | Use `?demo=true` URL parameter + "Launch Live Demo" button on the main URL. | Eliminates friction. One single link for all grant applications. | Separate `/demo` route (creates link fragmentation). |

| D2 | Auto-authenticate a sandboxed JWT session (`role: demo\_reviewer`). | Prevents reviewers from needing to copy-paste passwords. | Manual login (high friction, low conversion). |

| D3 | Implement external cron ping (GitHub Actions) for Render cold-start mitigation. | Keeps the container warm during grant review windows. | Upgrade to Render paid tier (violates zero-runway constraint). |

| D4 | Change default `co2\_utilization\_fraction` to 0.40 (40%). | Ensures the first simulation shows positive ESG impact (fixes the $0.00 carbon credit bug). | Keep 0.00% default (reviewers assume the product is broken). |

| D5 | Add "Conservative Baseline" preset (18-24 month payback). | Counters "too good to be true" skepticism from energy investors. | Only show optimal 8-month payback (looks unrealistic). |

| D6 | Tuck legal disclaimers into a "Compliance \& Limitations" dropdown. | Avoids visual contradiction with the hero KPIs while maintaining legal safety. | Keep disclaimers in the hero section (clutters UI). |



\---



\## 4. Files to create or modify



\### 4.1 Frontend Routing \& Auth (Priority 1)

\- `frontend/src/app/page.tsx`: Add "Launch Live Demo" button.

\- `frontend/src/lib/api.ts`: Handle `?demo=true` parameter and auto-authenticate.

\- `backend/src/odrm/auth/router.py`: Add endpoint to generate short-lived `demo\_reviewer` JWT.



\### 4.2 Dashboard Layout \& Defaults (Priority 1 \& 2)

\- `frontend/src/components/dashboard/hero-kpis.tsx`: Create new top ribbon (Climate Impact, Financial Return, Audit Status).

\- `frontend/src/components/dashboard/simulation-form.tsx`: Update defaults to 40% CO2 capture. Add "Conservative Baseline" preset button.

\- `frontend/src/components/dashboard/loading-state.tsx`: Create "Waking physics engine..." skeleton loader.



\### 4.3 Map Refactor (Priority 2)

\- `frontend/src/components/detection/hotspot-map.tsx`: Swap `Marker` → `CircleMarker`. Fix Esri attribution. Implement colorblind-safe pins.

\- `frontend/src/components/detection/map-tooltip.tsx`: Implement progressive disclosure drawer. Apply Jargon Matrix.



\### 4.4 Chat UX (Priority 2)

\- `frontend/src/components/chat/chat-input.tsx`: Add 3 clickable prompt chips above the input bar.



\### 4.5 PDF \& Soroban Wiring (Priority 3)

\- `backend/src/odrm/tea/service.py`: After generating the PDF hash, call the D5 Soroban contract `store\_root` function.

\- `backend/src/odrm/tea/pdf\_generator.py`: Embed the Stellar.expert transaction link in the PDF footer.

\- `frontend/src/components/report/trust-modal.tsx`: Implement `crypto.subtle.digest` for live client-side hash verification.



\### 4.6 Legacy Technical Debt (Priority 4)

\- `frontend/package.json`: Bump Next.js to 16.4.6.

\- `backend/src/odrm/core/config.py`: Revert hardcoded CORS default. Fix DB path consistency.

\- `backend/tests/integration/test\_map.py`: Add real map integration test.

\- `.github/workflows/contracts.yml`: Create Rust CI/CD pipeline.



\---



\## 5. Testing strategy



\### 5.1 Existing gates

\- Backend: `pytest -q`, `ruff check`, `mypy`.

\- Frontend: `npm ci`, `lint`, `typecheck`, `test`, `build`.



\### 5.2 New deployment-specific checks

| Check | Method | Pass condition |

|---|---|---|

| Demo auto-auth | Visit `https://odrm-copilot.vercel.app?demo=true` | Lands directly on dashboard without login prompt. |

| Golden Run defaults | Load simulation form | `CO2 Capture Target` is pre-filled at 40%. |

| Cold-start mitigation | Wait 15 mins, hit `/demo` | Shows "Waking physics engine..." then loads (no 502/timeout). |

| Jargon translation | Inspect UI labels | No raw "NOGIET hotspot" or "Syngas yield" visible. |

| Soroban wiring | Run TEA, download PDF | PDF contains clickable Stellar.expert link. |



\---



\## 6. Audit Readiness Impact



\### 6.1 Mandatory items

| # | Item | Impact | Status after this sprint |

|---|---|---|---|

| 1 | Scope traceability | This plan defines the unified grant-readiness boundary. | Compliant. |

| 2 | Repo hygiene | Resolves legacy env-driven config debt. | Compliant. |

| 3 | Integration tests | Adds real map integration test (D4). | Compliant. |

| 4 | Threat model | Existing deployment-scoped threat model remains valid. | Compliant. |

| 5 | Dataflow diagram | Existing dataflow diagram remains valid. | Compliant. |

| 6 | Cryptographic correctness | Wires Layer B (Soroban anchoring) to PDF generation. | Compliant. |

| 7 | LLM boundary integrity | Existing guardrails remain. | Compliant. |

| 8 | Personal data handling | Demo session is sandboxed and ephemeral. | Compliant. |



\---



\## 7. Phase 4 authorization checklist



The CTO should approve or amend:



\- \[ ] D1: Use `?demo=true` URL parameter + "Launch Live Demo" button.

\- \[ ] D2: Auto-authenticate a sandboxed JWT session (`role: demo\_reviewer`).

\- \[ ] D3: Implement external cron ping for Render cold-start mitigation.

\- \[ ] D4: Change default `co2\_utilization\_fraction` to 0.40 (40%).

\- \[ ] D5: Add "Conservative Baseline" preset.

\- \[ ] D6: Tuck legal disclaimers into a "Compliance \& Limitations" dropdown.

\- \[ ] Exact Jargon Translation Matrix (Section 2.1).

\- \[ ] Exact Priority 1-4 execution order.



After approval, the Phase 4 authorization phrase is:

AUTHORIZED: Sprint 12B hardening implementation phase



