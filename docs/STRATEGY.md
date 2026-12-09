# Valoris Strategy

> **Plain-English glossary**
> - **Screening:** a fast first-pass calculation, not a bankable audit.
> - **Standardized report file (canonical payload):** the exact report whose fingerprint is recorded.
> - **Digital fingerprint (SHA-256):** a code that changes if the report changes.
> - **Cryptographic seal (Merkle commitment):** a fingerprint of screening data recorded on a blockchain.
> - **Financial screening engine (techno-economic analysis, TEA):** the cost and return calculator.
> - **Build attestation (SEP-0055):** a signed public record tying published code to a deployed contract file.

## Positioning

**From satellite pixel to a first-pass economic case and an auditable, blockchain-recorded trail — with carbon credits as a long-term direction.**

This is the long-term direction, not a description of the current release. Today,
Valoris takes a detected methane hotspot, produces a first-pass techno-economic
screening, records the screening in a tamper-evident evidence trail, and can record
a screening hash on Stellar Testnet. Valoris does not issue, trade, or retire carbon
credits, and it has not completed a paid external audit.

## Who it serves

- Flare-gas operators and NGFCP permit holders who need a fast first-pass case.
- Regulators and auditors who need to see how a number was produced.
- Researchers and funders who need a reproducible, public benchmark.
- ESG reviewers who need a verifiable record rather than a spreadsheet claim.

## What the product does

1. **Detect.** A plug-in connector (`DetectionSource`) returns hotspot data. The demo
   adapter returns six synthetic Niger Delta fixtures.
2. **Screen.** A fast AI prediction model (surrogate model) predicts methane
   conversion and syngas yield; a deterministic financial screening engine
   (techno-economic analysis, TEA) turns those predictions into a first-pass ROI and
   payback estimate.
3. **Record.** The report service writes a standardized report file (canonical JSON
   payload) and a digital fingerprint (SHA-256), and the evidence layer seals the
   screening hash into a single-leaf cryptographic commitment (Merkle root).
4. **Anchor.** The anchor service can register the screening evidence in an on-chain
   evidence ledger (Soroban Evidence Registry) on Stellar Testnet.
5. **Share.** The public report page, PDF, and regulatory workbook expose the result
   and its audit metadata without requiring a dashboard login.

## Differentiators

### Parametric cost-estimating relationships and the Six-Tenths Rule

Instead of asking an operator for a CAPEX number they may not have, the screening
flow can derive feed rate from flare volume and methane concentration, then estimate
CAPEX from capacity with the Six-Tenths Rule (an engineering cost-estimating rule)
and an optional location factor. This makes a first-pass case possible from
field-level inputs and keeps the calculation inspectable.

In this document, "CER" means a cost-estimating relationship, not a carbon credit
or Certified Emission Reduction.

Audit evidence: `backend/tests/unit/test_tea_parametric.py`,
`frontend/src/lib/parametric.test.ts`, and commit `7c2282b`.

### SEP-0055 build attestation

The Soroban contract release workflow builds the compiled contract file (WASM) with
pinned Rust and Stellar CLI versions and publishes a GitHub build attestation for
release `v1.0.1`. This gives reviewers a public source-to-bytecode trail instead of
asking them to trust a binary. The `v1.0.0` release was the initial attestation and
was superseded by `v1.0.1` after dependency updates.

Audit evidence: `.github/workflows/release.yml`, tag `v1.0.1`, commits `a560f9e`
and `58a4b7e`, attestation hash
`02762a3d845b9192bd47637db72d8a5693ecf5e471c0727ac7aef3830c7b2f91`, and
`docs/STELLAR_INTEGRATION.md`.

### End-to-end audit trail

A screening produces a standardized report file (canonical payload), a report
digital fingerprint (SHA-256), a screening hash, and a single-leaf cryptographic
seal (Merkle commitment). The public report page can recompute the canonical digest
in the browser, the workbook exposes the cryptographic audit fields, and the
evidence API can verify a screening hash against stored evidence. The result is one
traceable path from input to report to on-chain commitment.

Audit evidence: `backend/tests/integration/test_audit_trail.py`,
`backend/tests/unit/test_anchor.py`, `backend/tests/evidence/test_evidence_api.py`,
and `frontend/src/components/report/trust-modal.test.tsx`.

## Limitations

- **Screening-level only.** Valoris is not a bankable audit, an audited financial
  statement, or investment-grade financial advice. The TEA engine excludes taxes,
  debt, equity, inflation, variable OPEX, and project finance.
- **Market data is a cached mock fixture.** Prices carry `is_mock=true` and the
  source `mock-fixture-v1`, with a visible `MOCK DATA` label. They are not a live
  market feed.
- **Testnet only, anchoring disabled by default.** The contract used by current
  source is `CAHKR2NWLYLUQZOQDAIKK5EPLCIAIOHGV5T5UDNILRHGMWNPF5C272PE` on Stellar
  Testnet; anchoring requires `ODRM_SOROBAN_ANCHOR_ENABLED=true`. The `v1.0.1`
  release attests the WASM artifact, while its source tag points to the older
  `CBAR...` deployment; a fresh `v1.0.2` release is planned to close the
  provenance gap. Mainnet is post-audit work.
- **Evidence leaf.** The PDF and workbook `Summary` display
  `SHA-256(0x00 || screening_hash)`, labeled `Local Evidence Hash` before
  anchoring and `On-Chain Leaf Hash (Stellar Testnet)` afterward. This matches the
  contract commitment; the report SHA-256 is a separate payload fingerprint.
  Verify with `verify_evidence(report_id, screening_hash)`.
- **Not a carbon registry.** Valoris does not issue, trade, or retire carbon
  credits. The current evidence trail is not a verified carbon credit.
- **No signed partnerships.** References to NUPRC, NOGIET, or NGFCP describe public
  programs and target use cases. No signed agreement exists at this writing.
- **No paid external audit yet.** Security evidence is internal review plus
  automated scans. A paid external audit is a future milestone.

## Roadmap

| Date | Milestone | Status |
|---|---|---|
| 2026-11-26 | Open benchmark `v1.0-benchmark` released | Done |
| 2026-11-28 | Sprint 12A zero-runway deployment live on Vercel, Render, and Neon | Done |
| 2026-12-01 | Sprint 12B Priorities 1-3 complete: frictionless demo, accessible UI, public Deal Room, and trust modal | Done |
| 2026-12-03 | SEP-0055 release workflow, `v1.0.0` tag, parametric cost-estimating relationships, and anchor wiring | Done; `v1.0.0` superseded by `v1.0.1` |
| 2026-12-04 | Sprint 12 Gates 0-4 complete: security hardening, accessible documentation, final Testnet redeploy, and build attestation `v1.0.1` | Done |
| 2026-12-08 to 2026-12-14 | SCF Build Award submission window per the Sprint 11 plan; year-end 2026 remains the hard target | Planned |
| Post-award Month 1 | Production Testnet anchoring and cryptographic provenance workbook adoption | Planned |
| Post-award Month 2 | Registry hardening and shared proof vectors | Planned |
| Post-award Month 3 | Independent audit and demo (paid external audit) | Planned |
| Post-award Month 4 | Mainnet launch and first ten commitments | Planned |

Post-award months follow the four monthly tranches in
`docs/SCF_MILESTONE_PLAN.md`. Calendar dates will be fixed when an award starts.
The Testnet redeploy and re-attestation (Gate 4) are complete; Mainnet remains
post-audit work.

## How to audit this document

- Product boundaries: `README.md` and `docs/SCF_MILESTONE_PLAN.md`.
- Evidence chain and Testnet position: `docs/STELLAR_INTEGRATION.md`.
- Build attestation workflow: `.github/workflows/release.yml`.
- Security scans and threat model: `.github/workflows/security.yml`,
  `docs/THREAT_MODEL.md`, and `docs/SECURITY.md`.
- Benchmark claims: `docs/BENCHMARK_REPRODUCTION.md` and `benchmark/train_baseline.py`.
- Tests named above are the source of truth for each capability claim.
