# Valoris Master Roadmap and Commercial Strategy

> **Plain-English glossary**
> - **Fast AI prediction model (surrogate model):** a model trained to approximate slower physics simulations.
> - **Financial screening engine (techno-economic analysis, TEA):** the cost and return calculator.
> - **Cryptographic commitment chain (Merkle audit trail):** a chain of fingerprints that makes tampering detectable.
> - **On-chain evidence ledger (Soroban):** the Stellar smart contract that stores a screening fingerprint.
> - **Real-world asset tokenization (RWA):** turning a verified claim into a tradeable digital token. This is future work.

## Part 1: Architecture Blueprint

**Product name:** Valoris (internal engineering codename: ODRM-Copilot / Syngas Shovel)

**Core value proposition:** a B2B SaaS platform that uses a fast AI prediction
model (surrogate model) and agentic workflows to predict, optimize, and financially
screen Oxy-Dry Reforming of Methane (ODRM). Valoris is designed as a
regulator-agnostic "action layer" that sits on top of any public methane-detection
source, turning satellite-detected emissions into first-pass business cases.
NOGIET-style (Nigerian Oil and Gas Industry Emission Tracker) tracking is one
example upstream source, not a required integration.

### 1. Tech stack

- **Frontend:** Next.js (React), Tailwind CSS, TanStack Query, React-Markdown.
- **Backend API:** FastAPI (Python).
- **Data layer:** PostgreSQL, Parquet.
- **Machine learning:** XGBoost.
- **Agentic layer:** LangChain, `langchain-google-genai`.
- **Evidence chain:** a single-leaf cryptographic commitment chain for
  tamper-evident ESG reports; on-chain anchoring on Stellar Testnet.

### 2. System flow

1. **Detection.** A public satellite system surfaces a methane hotspot at Site A.
   Valoris accepts any `DetectionSource` that returns schema-compliant hotspot
   data; the NOGIET-style adapter is one example.
2. **User input.** An operator (or an accredited researcher, NGO, or regulator in
   the public-good tier) opens Valoris and enters the site's conditions.
3. **Agent orchestrator.** Parses intent and validates physics bounds.
4. **Surrogate model.** Runs inference quickly (design target: milliseconds) to
   predict methane conversion and syngas yield.
5. **TEA engine.** Calculates a first-pass ROI and payback based on the configured
   gas and carbon prices. Prices are currently cached mock fixtures, not a live
   feed.
6. **Output.** A dashboard with operating parameters, risk warnings, and an ESG
   report documenting the first-pass economic case for the detected emission.

## Part 2: Governance and Commercial Model

**Blue Ocean strategy (shovels and picks):** we sell the "picks" (software
optimization) to the "miners" (plant operators). We do not own the physical
reactors; we own the intelligence that makes them profitable.

### The 3-phase commercial strategy

Valoris is not a standalone SaaS. It is a regulatory-alignment strategy designed
for national-scale use cases.

**Public-good tier (whitelist):** Valoris operates a self-service whitelist that
grants free access to the dashboard and ESG export for **(a) NGFCP PAFG permit
holders who prove their permit, (b) accredited university researchers, (c) NGOs,
and (d) regulators.** No bilateral agreement is required. The whitelist is the
mechanism by which Valoris serves the public good without claiming a regulator
partnership.

**Status note:** Valoris has no signed agreement with NUPRC, NOGIET, or any NGFCP
(Nigerian Gas Flare Commercialisation Programme) operator at this writing.
References to NUPRC, NOGIET, and the 28 NGFCP PAFG (Permits to Access Flare Gas)
holders describe public programs and target use cases.

- **Phase 1: Pilot integration mandate (current).**
  - *Target use case:* NGFCP permit holders and a compliance dashboard aligned
    with NOGIET's mission.
  - *Offer:* train the model on real-world historical data and provide a
    regulatory dashboard to track compliance.
  - *Revenue:* a pilot mandate grant (non-dilutive funding).
  - *Purpose:* prove technical feasibility on real-world "dirty gas" and establish
    Valoris as a candidate standard.
- **Phase 2: National integration (post-pilot).**
  - *Target use case:* national rollout aligned with NOGIET and the 28 PAFG
    holders issued under NGFCP.
  - *Offer:* designed for integration with a NOGIET-style platform; onboarding of
    NGFCP operators at scale.
  - *Revenue:* potential annual government licensing fee plus B2B SaaS
    subscriptions from operators.
  - *Purpose:* ecosystem fit. Valoris is positioned as a candidate "regulatory
    command center" if and when a regulator elects national rollout.
- **Phase 3: Operational intelligence and cryptographic ESG (future).**
  - *Target:* international ESG investors and Global South operators.
  - *Offer:* predictive maintenance and tamper-evident carbon-credit records,
    with real-world-asset (RWA) tokenization on Stellar/Soroban as research-stage
    work.
  - *Revenue:* premium SaaS tier plus transaction fees on verified credits, if
    and when that market activity is implemented.
  - *Purpose:* global expansion and deeper liquidity for African carbon credits.

Phase 3 is not implemented. Valoris does not currently issue, verify, or trade
carbon credits or tokens.

### Risk register (probability-impact)

| Risk ID | Risk description | Prob | Impact | Score | Mitigation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **R-001** | Data scarcity (no real simulator data) | 3 | 4 | 12 | Use the Kahobe thesis dataset to bootstrap, then retrain during the Phase 1 pilot. |
| **R-002** | Agent hallucination | 2 | 5 | 10 | Hard-coded physics guardrails. The LLM cannot pass data to the ML model unless it fits a strict schema. |
| **R-003** | User trust (engineers do not trust AI) | 4 | 3 | 12 | Show the evidence chain and use strict schemas to prove the math is auditable. |
| **R-004** | Claim drift between docs and code | 3 | 4 | 12 | Every capability claim must point to a test, workflow, tag, or source file; stale claims are treated as defects. |
| **R-005** | Testnet reset or contract drift | 3 | 3 | 9 | Pin the contract ID and build attestation in docs; reverify the release before external review. |

## Part 3: Sprint Execution Roadmap

### Sprints 1-8 (Complete)

Data engineering, ML surrogate, TEA engine, UI/market data/evidence chain, agentic
orchestrator, ESG export, beta launch and hardening, and multi-turn memory. The
chat endpoint accepts a `messages[]` array and trims context to prevent token
overflow. See `docs/SPRINT_*_REPORT.md` for each sprint.

### Sprint 9 (Deferred): Predictive Maintenance

The original Sprint 9 bundled the detection-adapter foundation, a
predictive-maintenance UI, and security hardening. Those pieces were split:

- the `DetectionSource` interface and mock NOGIET-style adapter shipped in
  Sprint 10;
- security hardening shipped in Sprint 12; and
- the predictive-maintenance UI remains future work. The dashboard currently
  shows a roadmap banner, not a working maintenance panel.

Real-data ingestion remains blocked on a formal data agreement.

### Sprint 10 (Complete): Public-Good Dashboard and Verifiable ESG Export

- Whitelist application, vetting, and provisioning flow, with backend endpoints
  and a frontend form.
- Single-leaf cryptographic evidence chain: each screening produces a screening
  hash and commitment; a verifier endpoint checks it.
- Open benchmark publication: dataset, validator, and baseline XGBoost model
  under the MIT license, released as `v1.0-benchmark`.
- Detection adapter wired into the dashboard, with synthetic hotspots clearly
  labeled.

Evidence: `docs/SPRINT_10D_REPORT.md`,
`docs/SPRINT_11D2A_REPORT.md`, `docs/SPRINT_11D3_REPORT.md`,
`docs/SPRINT_11D4_REPORT.md`.

### Sprint 11 (Complete, re-scoped): Public-Good Intelligence Layer

- Cryptographic provenance workbook and CSV export for the evidence chain.
- Open benchmark publication and reproduction guide.
- Detection hotspots API and dashboard wiring.
- Soroban Evidence Registry prototype deployed to Stellar Testnet, with
  cross-language hash parity and on-chain register/verify smoke tests.

The original educational-layer items (tutorials, workshop deck, feedback capture)
were not delivered in this sprint and remain roadmap items.

Evidence: `docs/SPRINT_11D2A_REPORT.md`, `docs/SPRINT_11D3_REPORT.md`,
`docs/SPRINT_11D4_REPORT.md`, `docs/SPRINT_11[D5]_REPORT.md`.

### Sprint 12 (Complete): Security and Audit Readiness

Sprint 12 closed the external-release gate through five stages:

- **Gate 0:** UX polish (units, overrides, legends, preset fixes).
- **Gate 1:** removed the market-data contradiction between PDF and UI.
- **Gate 2:** security hardening, a STRIDE skill, six-scanner CI, and the
  audit-trail test matrix.
- **Gate 3:** accessible documentation rewrite for reviewers.
- **Gate 4:** final Testnet redeploy and build attestation `v1.0.1`.

Supporting evidence includes `docs/THREAT_MODEL.md`, `docs/DATAFLOW.md`,
`docs/SECURITY.md`, and `docs/INTEGRATION_TESTS.md`. The external release gate is
closed: `v1.0.1` is published.

### Remaining roadmap

| Item | Status | Notes |
|---|---|---|
| Predictive-maintenance UI | Planned | Roadmap banner only today; no working panel. |
| Educational tutorials and workshop materials | Planned | No `docs/tutorials/` content yet. |
| Feedback capture pipeline | Planned | Not implemented. |
| Paid external security audit | Planned | Required before Mainnet. |
| Mainnet deployment | Planned | Post-audit work. |
| RWA tokenization and credit issuance | Research-stage | Not implemented; no credits or tokens are issued. |

## Part 4: Dual Funding Strategy and Public Good

Valoris operates a dual-layer architecture that appeals to both non-profit
public-good funders and commercial venture accelerators.

- **Public goods grants.** We pursue non-dilutive grants to fund the open-source
  benchmark, the 10,000-scenario dataset, educational materials, and community
  workshops. These are permanent public goods for the Global South, ensuring that
  local researchers and regulators always have free access to the fundamental
  physics tools.
- **Commercial accelerators.** We pursue commercial funding (SAFE notes, equity)
  to fund the proprietary SaaS engine, the tokenization roadmap
  (Stellar/Soroban), and a prospective national regulator's pilot. These are the
  revenue engines intended to sustain the company and scale globally.
- **The synergy.** The open-source foundation acts as a freemium acquisition
  funnel. Researchers who learn on the free MIT tool can graduate to the
  proprietary SaaS when they enter the workforce. The commercial engine then
  funds continued maintenance of the public good.

## How to audit this document

- Sprint reports: `docs/SPRINT_*_REPORT.md`.
- Current deployment and evidence status: `README.md`,
  `docs/STELLAR_INTEGRATION.md`.
- Funding milestones: `docs/SCF_MILESTONE_PLAN.md`.
- Security evidence: `docs/THREAT_MODEL.md`, `docs/DATAFLOW.md`,
  `docs/SECURITY.md`, `.github/workflows/security.yml`.
- Test inventory: `docs/INTEGRATION_TESTS.md`.
