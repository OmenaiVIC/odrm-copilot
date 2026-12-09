# Valoris

**Decision support and audit evidence for flare-gas valorization.**

Internal engineering codename: **ODRM-Copilot**.

Valoris helps operators, regulators, researchers, and funders move from a methane hotspot to a first-pass techno-economic case and a tamper-evident record of how that case was produced. It is a screening tool and evidence layer, not a reactor design package or a carbon-credit registry.

> **Plain-English glossary**
> - **Screening:** a fast first-pass calculation, not a detailed engineering design or a bankable audit.
> - **Standardized report file (canonical payload):** the exact machine-readable report whose fingerprint is recorded.
> - **Digital fingerprint (SHA-256):** a 64-character code that changes if the report changes.
> - **Cryptographic seal (Merkle commitment):** a fingerprint of the screening data recorded on a blockchain.
> - **Financial screening engine (techno-economic analysis, TEA):** the deterministic cost and return calculator.
> - **Stellar's testing network (Testnet):** a public practice network, not Mainnet and not a real-value guarantee.

## What Valoris is / is NOT

### What it is

- **A fast screening environment.** It combines a fast AI prediction model (surrogate model) for Oxy-Dry Reforming of Methane (ODRM) with a deterministic financial screening engine (techno-economic analysis, TEA).
- **A transparent financial first pass.** It shows the assumptions, warnings, and formulas behind each result so an engineer or reviewer can challenge them.
- **A cryptographic evidence trail.** It creates a standardized report file (canonical payload), a digital fingerprint (SHA-256), and a single-leaf cryptographic seal (Merkle commitment) that can be recorded on Stellar's testing network (Testnet).
- **A public-good benchmark.** The synthetic data generator, schema validator, and baseline benchmark are MIT-licensed and reproducible.
- **A plug-in detection layer.** It accepts schema-compliant hotspot data from any plug-in connector (`DetectionSource`); NOGIET-style detection is one example, not a required integration.
- **A current Testnet record.** The live Testnet contract is `CAHKR2NWLYLUQZOQDAIKK5EPLCIAIOHGV5T5UDNILRHGMWNPF5C272PE`. Its deployed WASM SHA-256 is `02762a3d845b9192bd47637db72d8a5693ecf5e471c0727ac7aef3830c7b2f91`, which matches the SEP-0055 build attestation attached to the GitHub `v1.0.0` and `v1.0.1` release assets. That attestation binds the WASM artifact, not this deployment address: the `v1.0.1` source tag still points at the older `CBARVWQJGOUIUAR5MYTSBJARV3VIQF5FPXGTHF73BM5XPOF24IIOSXXH` deployment (WASM SHA-256 `f8e537ec25ca5f724708f8e20b6aa6ff0a722ec764650561138af851208d93e7`), while current `main` targets `CAHK...`. A fresh `v1.0.2` release from the Tranche 1 commit is planned to close this provenance gap.

### What it is NOT

- **Not a replacement for Aspen HYSYS or detailed process design.** The prediction model is for screening, not final equipment sizing, safety engineering, or detailed reactor design.
- **Not investment-grade financial advice.** The TEA engine excludes taxes, financing, inflation, and variable OPEX. It is a first-pass screen, not a bankable feasibility study.
- **Not a carbon registry or carbon-credit issuer.** Valoris does not issue, trade, or retire carbon credits. The current evidence trail is not a verified carbon credit.
- **Not a live satellite or NOGIET feed.** The map currently uses six synthetic fixtures. A real-data adapter requires a formal data agreement.
- **Not a live market-data service.** Market prices come from a cached mock fixture for screening purposes. Live external feeds are not integrated.
- **Not a signed NUPRC, NOGIET, or NGFCP partnership.** References to those programs describe public programs and target use cases. Valoris has no signed agreement with NUPRC, NOGIET, or any NGFCP permit holder at this writing.
- **Not a production Mainnet system.** Stellar anchoring targets Testnet and is disabled by default. Mainnet deployment is post-audit work.

## How it fits together

1. **Detect.** A plug-in connector (`DetectionSource`) returns hotspot data. The demo adapter returns six synthetic Niger Delta fixtures.
2. **Screen.** The fast AI prediction model (surrogate model) predicts methane conversion and syngas yield. The deterministic financial screening engine (TEA) turns those predictions into a first-pass ROI and payback estimate.
3. **Record.** The report service writes a standardized report file (canonical JSON payload) and a digital fingerprint (SHA-256). The evidence layer seals the screening hash into a single-leaf cryptographic commitment (Merkle root).
4. **Anchor.** When `ODRM_SOROBAN_ANCHOR_ENABLED=true`, the anchor service registers the screening evidence in an on-chain evidence ledger (Soroban Evidence Registry) on Stellar Testnet. Anchoring is disabled by default, so current reports retain the local commitment and show a pending state.
5. **Share.** The public report page, PDF, and regulatory workbook expose the result and its audit metadata without requiring an authenticated dashboard session.

## 1. Detection map

The dashboard shows six synthetic `mock-nogiet-*` hotspots in the Niger Delta. The map is a working integration surface for any schema-compliant plug-in connector (`DetectionSource`): selecting a hotspot loads a validated financial profile so a reviewer can run a screening without manually entering every assumption.

**Limitation:** This is demo data, not a live satellite or NOGIET feed. A real-data adapter requires a formal data agreement.

**How to audit this**

- Backend detection API and fixture coverage: `backend/tests/detection/test_detection_api.py`
- Mock adapter behavior: `backend/tests/detection/test_mock_nogiet_adapter.py`
- Frontend hotspot list, map rendering, and prefill behavior: `frontend/src/components/detection/detection-panel.test.tsx`, `frontend/src/components/detection/map-hotspot.test.ts`, `frontend/src/components/dashboard/dashboard-hotspot-prefill.test.tsx`
- Fixture source: `backend/src/odrm/core/hotspot_profiles.py`

## 2. Screening and techno-economic analysis

The screening flow accepts either a direct feed rate and CAPEX or physics-based inputs such as flare volume, methane concentration, and capacity; physics-based inputs take precedence over manual overrides. The fast AI prediction model (surrogate model) predicts methane conversion and syngas yield per mole of methane fed, and the deterministic financial screening engine (TEA) turns those predictions into annual revenue, carbon-credit value when a CO2 utilization fraction is supplied, annual net cash flow, ROI, payback, and parametric CAPEX using the Six-Tenths Rule (an engineering cost-estimating rule) with an optional location factor. When carbon-credit value is omitted the response carries a `carbon_credit_not_included` warning, and negative cash flow returns `null` payback. The open benchmark uses a 0.90 goodness-of-fit (R²) smoke-test gate on the 500-row CI sample and a 0.95 R² acceptance gate on the 10,000-row dataset; the reproduction guide is the source of truth.

Market prices are a cached mock fixture (`is_mock=true`, source `mock-fixture-v1`) with a visible `MOCK DATA` label. They are not a live feed.

**Limitation:** Screening-level only. The engine does not model taxes, debt, equity, inflation, variable OPEX, or project finance, so it is not a bankable audit or investment-grade financial advice.

**How to audit this**

- End-to-end screening flow: `backend/tests/integration/test_tea_flow.py`
- Parametric CAPEX and feed derivations: `backend/tests/unit/test_tea_parametric.py`, `frontend/src/lib/parametric.test.ts`
- Report content and warning behavior: `backend/tests/unit/reporting/test_content.py`
- Market-data mock behavior: `backend/tests/unit/test_market_data_service.py`, `backend/tests/unit/test_market_prices_api.py`
- Benchmark thresholds and reproduction: `docs/BENCHMARK_REPRODUCTION.md`, `benchmark/train_baseline.py`

## 3. ESG report

Every screening report is built from a standardized report file (canonical payload) and a digital fingerprint (SHA-256). The PDF includes the assumptions, results, warnings, legal limitations, and the audit metadata needed to inspect the record. When an anchor transaction is present, the PDF and public report can show the Stellar Testnet transaction link; otherwise they show the pending or failed state rather than claiming verification. The public report page also includes a browser-side trust check: the browser recomputes the digital fingerprint (SHA-256) of the standardized report file and compares it with the published fingerprint.

**Limitation:** The browser check proves the displayed payload matches the fingerprint. It is not an independent audit or on-chain proof, and the report is not a bankable audit, an audited financial statement, or a verified carbon credit.

**How to audit this**

- PDF content and disclaimers: `backend/tests/unit/reporting/test_pdf.py`
- Public report, PDF, and workbook endpoints: `backend/tests/unit/test_report_public_api.py`
- Full audit-trail flow and canonical fixture: `backend/tests/integration/test_audit_trail.py`
- Browser hash verification: `frontend/src/components/report/trust-modal.test.tsx`, `frontend/src/components/report/deal-room.test.tsx`
- Canonical payload fixture: `backend/tests/fixtures/audit_trail_canonical_payload.json`

## 4. Regulatory workbook

The per-report regulatory workbook is a cryptographic provenance tool, not a financial dashboard. Its `Summary`, `Financials`, `Assumptions`, `Cryptographic Audit`, and `Canonical Payload` sheets expose the report SHA-256 digest, the screening hash, the single-leaf Merkle commitment, the anchor status and transaction when present, and a Stellar Explorer link when an anchor transaction exists. It requires a persisted report row; an orphaned or manually edited workbook is outside the supported audit flow. A separate batch-export workbook, described in `docs/REGULATORY_WORKBOOK.md`, covers row-level evidence exports.

**Limitation:** The bulk evidence export does not store operator, site, financial, or CO2 data in the evidence schema; the per-report workbook shows the report's financial snapshot. The `Summary` sheet displays `Local Evidence Hash` until an anchor transaction exists and `On-Chain Leaf Hash (Stellar Testnet)` afterward. Both are derived as `SHA-256(0x00 || screening_hash)`, which is the contract's leaf formula. The report SHA-256 digest is a separate fingerprint of the canonical payload and is not the on-chain commitment.

**How to audit this**

- Workbook audit fields and anchor status: `backend/tests/integration/test_audit_trail.py`
- Workbook export script: `backend/tests/integration/test_evidence_export_script.py`
- Workbook limitations and generation commands: `docs/REGULATORY_WORKBOOK.md`
- Workbook implementation: `backend/src/odrm/reporting/workbook.py`

## 5. Verify on-chain

The evidence layer is designed to record a screening hash on Stellar Testnet through a single-leaf on-chain evidence ledger (Soroban Evidence Registry); grouped proofs are future work. A screening is persisted with a screening hash and Merkle root, and when anchoring is enabled the anchor service registers `SHA-256(0x00 || screening_hash)` as the leaf. The public report exposes the anchor status and transaction, a reviewer can inspect the contract call in Stellar Expert, and the evidence API can verify a screening hash against stored evidence. Current deployments have anchoring disabled, so they display a local fingerprint and do not claim an on-chain record.

**Limitation:** This is Testnet-only. The live contract is `CAHKR2NWLYLUQZOQDAIKK5EPLCIAIOHGV5T5UDNILRHGMWNPF5C272PE`, and the deployed WASM SHA-256 is `02762a3d845b9192bd47637db72d8a5693ecf5e471c0727ac7aef3830c7b2f91`; this hash matches the SEP-0055 attestation for the `v1.0.0` and `v1.0.1` release assets. As noted above, `v1.0.1` source provenance still points to the older `CBAR...` deployment, so SEP-0055 attests the artifact and not the current deployment address. The PDF and workbook `Summary` derive the displayed leaf from the screening hash with the contract's `SHA-256(0x00 || screening_hash)` formula; review the anchor transaction on Stellar Expert and verify with `verify_evidence(report_id, screening_hash)`. The record is tamper-evident, not a verified carbon credit, a legal attestation, or a guarantee of project performance.

**How to audit this**

- Anchor command and status transitions: `backend/tests/unit/test_anchor.py`
- Evidence verification API: `backend/tests/evidence/test_evidence_api.py`
- End-to-end anchoring and public report: `backend/tests/integration/test_audit_trail.py`
- Contract interface, Testnet deployment, and build attestation: `docs/STELLAR_INTEGRATION.md`

## Status and boundaries

| Area | Current state | What is not claimed |
|---|---|---|
| Detection | Six synthetic hotspot fixtures and a pluggable adapter interface | No live satellite or NOGIET feed |
| Screening | Surrogate predictions plus deterministic TEA | No reactor design or investment-grade finance |
| Market data | Cached mock fixture with a visible `MOCK DATA` label | No live external price feed |
| Report | Canonical payload, SHA-256 digest, PDF, public report | No bankable audit or verified carbon credit |
| Workbook | Five-sheet provenance workbook with audit metadata | No separate financial or emissions ledger |
| Anchoring | Single-leaf commitment on Stellar Testnet; contract `CAHKR2NWLYLUQZOQDAIKK5EPLCIAIOHGV5T5UDNILRHGMWNPF5C272PE`; attested WASM `02762a3d845b9192bd47637db72d8a5693ecf5e471c0727ac7aef3830c7b2f91` (`v1.0.1` artifact attestation only; `v1.0.1` source targets prior `CBAR...` deployment) | No Mainnet deployment, grouped proof system, or paid external audit |
| Partnerships | Public-good whitelist and target-user research | No signed NUPRC, NOGIET, or NGFCP agreement |
| Agent | Bounded conversation history passed by the browser | No server-side long-term memory or autonomous multi-agent system |

## Architecture at a glance

- **Frontend:** Next.js 16.4.6, React 19.3.0, Tailwind v4, TanStack Query, Leaflet/react-leaflet.
- **Backend:** FastAPI, Pydantic v2, SQLAlchemy 2.x, Alembic, JWT authentication, rate limiting.
- **Data:** PostgreSQL in production; SQLite locally; Parquet for the open benchmark.
- **ML:** XGBoost prediction models (surrogate models) with physics-bounded input validation.
- **Evidence:** Standardized JSON report file (canonical JSON), digital fingerprint (SHA-256), cryptographic seal (Merkle root), PostgreSQL report records, and an on-chain evidence ledger (Soroban Evidence Registry) on Stellar Testnet.
- **Agent:** LangChain orchestrator with bounded conversation history passed from the browser. The server does not keep a long-term memory store.
- **API surface:** `/api/v1/predict`, `/api/v1/tea`, `/api/v1/chat`, `/api/v1/report`, `/api/v1/detection/hotspots`, `/api/v1/evidence/verify/{screening_hash}`, and public `/api/v1/report/{report_id}` plus `/pdf` and `/workbook`.

## Open benchmark

The benchmark is an MIT-licensed, reproducible artifact for ODRM screening research.

- Reproduction guide: `docs/BENCHMARK_REPRODUCTION.md`
- Release: `v1.0-benchmark`
- Sample data: `benchmark/data/odrm_sample_500.parquet`
- Full dataset: `odrm_benchmark_10k.parquet` GitHub Release asset
- Validator CLI: `scripts/validate_benchmark.py`
- Baseline trainer: `benchmark/train_baseline.py`

The benchmark and validation tools are a public good. The proprietary SaaS dashboard, live market data integrations, and future production-trained models are subject to commercial terms. See `LICENSE`.

## Developer setup

### Prerequisites

- Python 3.11 or 3.12. Python 3.13+ is outside the supported range.
- Node.js and npm for the frontend.
- Optional: Docker Desktop for the containerized stack.

### Local backend

From the repository root:

```powershell
.\.venv\Scripts\python.exe -m pip install -e ".[dev]"
.\.venv\Scripts\python.exe scripts\generate_odrm_data.py --n 10000 --seed 7
.\.venv\Scripts\python.exe -m pytest backend/tests -q
.\.venv\Scripts\python.exe -m uvicorn odrm.main:app --port 8000
```

The API is then available at `http://localhost:8000`. Interactive docs are at `http://localhost:8000/docs`.

### Local frontend

In a second terminal:

```powershell
cd frontend
npm install
npm test
npm run dev
```

The dashboard is then available at `http://localhost:3000`. Append `?demo=true` to use the sandboxed demo path.

### Docker

```powershell
copy .env.docker.example .env.docker
docker compose --env-file .env.docker up --build -d
docker compose --env-file .env.docker exec api python -m odrm.cli create-user --email admin@example.com
```

Then open `http://localhost:3000` and sign in with the account you created.

### Optional AI provider

The chat assistant is optional. Configure one provider in your environment file:

```text
# Local Ollama
ODRM_LLM_PROVIDER=ollama
ODRM_LLM_MODEL=qwen-odrm
ODRM_LLM_BASE_URL=http://localhost:11434/v1

# Or Gemini
ODRM_LLM_PROVIDER=gemini
ODRM_LLM_MODEL=gemini-2.5-flash
ODRM_LLM_API_KEY=your_api_key_here
```

The deployment runbook is `docs/DEPLOYMENT.md`.

## Documentation map

- `docs/REGULATORY_WORKBOOK.md` — per-report and batch-export workbook scope, limitations, and commands.
- `docs/STELLAR_INTEGRATION.md` — contract interface, Testnet deployment, and build attestation.
- `docs/BENCHMARK_REPRODUCTION.md` — benchmark data, thresholds, and reproduction steps.
- `docs/SCF_MILESTONE_PLAN.md` — proposed SCF Build Award milestones and tranches.
- `docs/STRATEGY.md` — product strategy, differentiators, and boundaries.
- `docs/THREAT_MODEL.md` — security threats and mitigations.
- `docs/DATAFLOW.md` — trust boundaries and data flows.

## License

The core codebase, benchmark dataset, and validation tools are open-source under the MIT License (co-authored by Victor Omenai and Agbu Simon Wunukahobe). The proprietary SaaS dashboard, live market data integrations, and future production-trained models are subject to commercial terms.

See [`LICENSE`](LICENSE) for the full MIT text.
