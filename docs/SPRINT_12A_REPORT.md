\# Sprint 12A Report: Zero Runway Deployment



\*\*Date:\*\* 2026-11-28

\*\*Status:\*\* COMPLETE

\*\*Commit:\*\* `bb5a2d5` (Deployment Config) + \[Pending Report Commit]

\*\*Public URL:\*\* https://odrm-copilot.vercel.app

\*\*API URL:\*\* https://valoris-api-dzaz.onrender.com



\## 1. Executive Summary

Objective A (Zero Runway Deployment) is complete. The Valoris stack is now live on a persistent, always-on public URL with zero monthly infrastructure cost. The deployment utilizes Vercel (Frontend), Render (Backend/Docker), and Neon (Postgres). All success criteria (12A-1 through 12A-12) have been verified.



\## 2. Success Criteria Verification



\### 12A-1: Frontend Live

\- \*\*Status:\*\* ✅ VERIFIED

\- \*\*Evidence:\*\* `https://odrm-copilot.vercel.app` loads over HTTPS.



\### 12A-2 \& 12A-3: Backend Health \& Migrations

\- \*\*Status:\*\* ✅ VERIFIED

\- \*\*Evidence:\*\* `GET /health` returns `{"status":"ok","env":"production"}`.

\- \*\*Evidence:\*\* Alembic migrations `0001` through `0004` applied successfully to Neon Postgres.



\### 12A-4: Cross-Site Auth \& CORS

\- \*\*Status:\*\* ✅ VERIFIED

\- \*\*Evidence:\*\* Login from Vercel origin sets `odrm\_access\_token` with `HttpOnly`, `Secure`, `SameSite=None`.

\- \*\*Evidence:\*\* `curl` preflight confirms `Access-Control-Allow-Origin: https://odrm-copilot.vercel.app`.



\### 12A-5: Model Predictions

\- \*\*Status:\*\* ✅ VERIFIED

\- \*\*Evidence:\*\* Authenticated `POST /api/v1/predict` returns:

&#x20; - \*\*CH4 Conversion:\*\* 88.97% (Model: `v1-20261104T120949Z`)

&#x20; - \*\*Syngas Yield:\*\* 2.970 mol/mol CH4 (Model: `v1-20261104T121024Z`)



\### 12A-6: TEA \& Evidence Recording

\- \*\*Status:\*\* ✅ VERIFIED

\- \*\*Evidence:\*\* Authenticated TEA run returns financials (ROI 148.75%, Payback 0.67 years).

\- \*\*Evidence:\*\* Generates downloadable ESG PDF (Report ID: `e8cb795d-336c-4001-b8a7-01b69d3af1c8`).

\- \*\*Evidence:\*\* PDF contains SHA-256 integrity digest: `4a394efa9c1221ae859033e3ca156c907c3498d807bd8a954da4fcbcfd31e3ca`.



\### 12A-9: Secrets Hygiene

\- \*\*Status:\*\* ✅ VERIFIED

\- \*\*Evidence:\*\* No secrets committed to Git. All cloud secrets managed via platform dashboards.



\## 3. Deployment Artifacts

The following configuration files were committed in `bb5a2d5`:

\- `render.yaml` (Render Blueprint)

\- `frontend/vercel.json` (Vercel Config)

\- `backend/Dockerfile` (Updated with model copy and PORT override)

\- `root .dockerignore`

\- `docs/DEPLOYMENT.md`, `docs/THREAT\_MODEL.md`, `docs/DATAFLOW.md`, `docs/SECURITY.md`



\## 4. Deferred to Hardening Sprint

\- \*\*Report Anchoring:\*\* The ESG PDF currently states "Not a Blockchain Proof". The wiring to embed the Soroban tx hash into the PDF generation step is deferred.

\- \*\*UI Banner:\*\* The "Coming Soon" banner will be updated to reflect current capabilities (NOGIET-ready schema, process surrogates) in the Hardening Sprint.



\## 5. Audit Readiness Impact

The deployment satisfies SDF Repo Hygiene and Security criteria:

\- Environment-driven configuration (no hardcoded secrets).

\- Deployment-scoped threat model and dataflow documentation created.

\- Reproducible build via Docker and Blueprint.

