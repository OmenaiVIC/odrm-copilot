# ODRM-Copilot (Valoris) — Master Project Handoff
**Last updated:** 2026-12-01 (Post-Sprint 12B Priorities 1-3 + Form Default Realism Closure)
**Current HEAD:** `7004b38` — fix: calibrate default form to validated Forcados profile (77% ROI / 1.3yr)
**Working tree:** Clean, pushed to origin/main
**Phase:** Sprint 12B Priorities 1-3 + realism fix COMPLETE. Next: Priority 4 (Legacy Debt & CI/CD).

---

## 1. Project Identity & Mission
**Product Name:** Valoris (Internal Codename: ODRM-Copilot)
**Mission:** B2B SaaS using AI surrogate models to optimize Oxy-Dry Reforming of Methane (ODRM) for flare gas valorization. Democratizes advanced chemical simulation and financial modeling for mid-sized operators in the Global South.
**Dual-layer model:** Open-source foundation (MIT) + proprietary commercial application (ML models, TEA engine, SaaS dashboard).
**Repository:** https://github.com/OmenaiVIC/odrm-copilot (public)
**Tech Stack:** Python 3.11, FastAPI, Pydantic v2, SQLAlchemy 2.x, Alembic, XGBoost, scikit-learn, LangChain, PostgreSQL (Neon), Next.js 16.4.3 (App Router, Tailwind v4, React 19), TanStack Query v5, Vitest, openpyxl 3.1.x, leaflet 1.9.x, react-leaflet 5.x, Rust/Soroban SDK 30.0.0.

---

## 2. Strategic Context: Multi-Funder Portfolio & 14-Day Plan
Sequenced, non-dilutive-first funding strategy. Engineering roadmap is aligned to each funder's "Minimum Viable Feature Set."

**Tier 1 (Non-Dilutive):** 1) SCF Build Award (up to $150K XLM) — needs cryptographic Soroban anchoring + public verification (P3, DONE). 2) AI4D RICH Hub (up to $200K, rolling EOI) / UNDP timbuktoo — needs realistic ROI presets + plain-English KPIs + open benchmark (DONE).
**Tier 2:** 3) 1752VC Accelerate (Dec 8, lightweight outreach only) — needs frictionless demo + SaaS unit-economics narrative.
**Tier 3:** 4) Rally SEA (Dec 5) — DEFER to Summer 2027 (Florida in-person + Theory of Change conflict).

**14-Day Plan:** Days 1-4 finish P3 (DONE); Days 5-7 send `?demo=true` to 5-10 NGFCP permit holders + 1752VC outreach; Days 8-14 submit SCF + AI4D/UNDP.

**Critical narrative rule (from Co-Advisor review):** every default a reviewer sees on first click must be *credible*, not fantasy. This is why the Form Default Realism Closure (Ghost 5 below) was a hard gate before applications.

---

## 3. The CTO Audit Protocol (CRITICAL)
User = product owner. AI = Lead Systems Architect. 5 phases:
1. **Phase 1** Constitution & Skill Loading — no code; load `.opencode/skills/*/SKILL.md`, restate criteria, STOP.
2. **Phase 2** Plan-First — write `docs/SPRINT_X[Y]_PLAN.md`, STOP for approval.
3. **Phase 3** Review Gate — show file contents in chat, no disk writes.
4. **Phase 4** TDD Implementation — test-first; fail→paste, implement→pass→paste, lint, typecheck, commit, push; STOP for audit.
5. **Phase 5** Report — draft `docs/SPRINT_X[Y]_REPORT.md`, commit.

**No Trust Without Evidence:** never accept a success claim; require raw terminal output (`pytest`, `ruff`, `mypy`, `git status`, `git log`, `npm test`, `npm run build`).

---

## 4. Sprint Execution Summary (Proof of Work)

### Sprint 11 — COMPLETE
D2 Merkle-Tree ESG Audit Trail; D2a Cryptographic Provenance Workbook; D3 Open Benchmark (v1.0-benchmark); D4 Detection Dashboard & Map (Leaflet/Esri); D5 Soroban Evidence Registry (Testnet `CAHKR2NWLYLUQZOQDAIKK5EPLCIAIOHGV5T5UDNILRHGMWNPF5C272PE`, WASM `02762a3d...`; release `v1.0.1`).

### Sprint 12A: Zero Runway Deployment — COMPLETE
Vercel `https://odrm-copilot.vercel.app` | Render `https://valoris-api-dzaz.onrender.com` | Neon Postgres. Cross-site auth, model predictions, TEA PDF all working in production.

### Sprint 12B Priority 1: Frictionless Demo — COMPLETE (pushed `708ff01`)
`?demo=true` + Launch Live Demo button; sandboxed JWT (`demo_reviewer`) with **bearer-token fallback** for incognito/Safari; Golden Run default CO2 capture 40%; Conservative Baseline preset; cold-start "Waking physics engine..." + keep-warm cron; CAPEX-driven ROI spread (Forcados 77%/1.3yr/$5.5M, Bonny 46%/2.17yr/$6.5M, Qua Iboe 38%/2.63yr/$8.5M); regression test locking the spread.

### Sprint 12B Priority 2: Accessible Professionalism — COMPLETE (pushed `899cbf5`)
Jargon Translation Matrix across UI + PDF; map refactor (CircleMarker, colorblind pins, Esri attribution, progressive-disclosure drawer + Run Feasibility CTA); Hero KPI ribbon (86,800 t CO2/yr, ≈18,870 cars, $8.4M/yr, Break-Even 54 mo, SHA-256 fingerprint); 3 chat prompt chips; compliance dropdown; "Current Capability" banner.

### Sprint 12B Priority 3: Cryptographic Trust & Multi-Party Utility — COMPLETE (pushed `d5b1642`)
- **Persistence:** migration `0005_reports` (`reports` table: report_id, canonical_payload, sha256, screening_hash, merkle_root, anchor_status[pending/anchored/failed], anchor_tx, generated_at); public unauthenticated `GET /report/{id}` + `/pdf` + `/workbook` with rate limiting; Regulatory Workbook with "Cryptographic Audit" tab; fail-open persistence (`X-Report-Persisted`).
- **Anchor Model:** CLI-backed `SorobanAnchorClient` wiring `screening_hash` to existing `register_evidence` (single-leaf commitment `SHA256(0x00||hash)`); **no contract redeploy**; all `store_root` prose corrected to "single-leaf commitment via register_evidence".
- **Execution:** async fail-open anchoring after persistence (`ODRM_SOROBAN_ANCHOR_ENABLED` gate, default off); PDF "Verified on Stellar" badge + `stellar.expert` link when anchored.
- **Frontend:** public `/report/[report_id]` Deal Room (read-only "Carfax" page, no AuthGate); Trust & Transparency Modal (browser `crypto.subtle.digest` recompute → "Browser-Verified Hash Match"); direct PDF/Workbook downloads. Scope guard honored (no duplicate impact widget).
- Report: `docs/SPRINT_12B_PRIORITY3_REPORT.md`.

### Form Default Realism Closure — COMPLETE (pushed `7004b38`)
Default interactive form was still producing 152.72% ROI / 8 mo on first click (100 kmol/h + $5M). Re-calibrated `DEFAULT_FINANCIALS` to the validated Forcados profile (57.19 kmol/h + $5.5M → ~77% / ~16 mo); Conservative Baseline now explicitly sets 73.825 kmol/h + $6.5M (~46% / ~26 mo); added Vitest regression asserting default-form ROI<100% AND payback>12 mo. 68 frontend tests green.

---

## 5. Active State & Local Environment
**OS:** Windows / PowerShell (ZBOOK 15 G5). **DB:** SQLite local (`backend/odrm.db`), Neon for prod parity. **Alembic head:** `0005_reports`.
**Tests:** 723 backend, 87 frontend. **MCPs:** stellar-docs, stellar-raven.
**Live URLs:** frontend `https://odrm-copilot.vercel.app` | backend `https://valoris-api-dzaz.onrender.com` | contract `CAHKR2NWLYLUQZOQDAIKK5EPLCIAIOHGV5T5UDNILRHGMWNPF5C272PE` (testnet).

**Bring-up (3 commands):**
```powershell
# T1: cd backend; $env:ODRM_CORS_ORIGINS="http://localhost:3000,http://localhost:3001,http://localhost:3002"; python -m uvicorn src.odrm.main:app --reload --host 0.0.0.0 --port 8001
# T2: cd frontend; npm run dev
# T3: http://localhost:3001  -> login or ?demo=true  (Run Screening must show ~77% / ~16 mo, NOT 152%)

## 6. Session Log: Ghosts Killed
**Ghost 1 Incognito auth:** third-party cookie blocking → in-memory bearer fallback for demo only (never localStorage).
**Ghost 2 Texas geography:** financials copied verbatim → re-seeded Niger Delta (Forcados/Bonny/Qua Iboe).
**Ghost 3 Fantasy ROI (cards):** sub-year paybacks → CAPEX-driven spread + regression test.
**Ghost 4 Label collision:** OPEX unit "% of upfront investment" matched CAPEX → "% of initial investment/year".
**Ghost 5 Fantasy ROI (form defaults):** default form 152%/8mo → calibrated to Forcados 77%/16mo + regression test.

## 7. Pending & Deferred
### A. Priority 4: Legacy Debt & CI/CD (IMMEDIATE NEXT)
**Next.js 16.4.3 → 16.4.6** (build/test/typecheck evidence).
**Env-driven config:** cors_origins from env only (revert hardcoded config.py default); make database_url absolute/consistent CLI↔app.
**D4 real map integration test** (currently mocks MapContainer/TileLayer).
**SEP-0055:** resolved — reviewer rebuild steps and the matching build attestation are documented in `docs/STELLAR_INTEGRATION.md`.
**Rust CI/CD:** .github/workflows/contracts.yml (fmt, clippy, test, build, audit).

### B. Sprint 12C: Consolidated Audit & Readiness (BEFORE applications)
Threat model (STRIDE); dataflow diagram; tooling scans (bandit, pip-audit, npm audit, cargo audit, gitleaks, semgrep); remediation plan; one-page audit-readiness index; add .opencode/skills/security-auditor/SKILL.md; wire .github/workflows/security.yml.
### C. Applications (only after 12C): SCF → AI4D/UNDP → 1752VC outreach → (Rally SEA deferred).

##8. Instructions for the Incoming AI
Execute Priority 4 per the 5-phase protocol. Phase 1: load skills, verify HEAD=7004b38 clean, restate the 5 Priority-4 criteria, STOP. Do not modify/redeploy the Rust contract. Do not touch the calibrated form defaults or the realism regression test.

## 9. The Story in One Paragraph
Sprint 11 built the cryptographic + detection foundation; 12A deployed it to a zero-cost public URL; 12B Priorities 1-3 removed reviewer friction, enforced accessible professionalism, and wired single-leaf Soroban trust with a public Deal Room; the realism closure made the default form show credible economics on first click. Valoris is now a fundable, audit-ready product. Next is Priority 4 (legacy debt + CI/CD), then Sprint 12C (full audit-readiness), then applications.
End of Handoff.