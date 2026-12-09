# Integration Test Inventory

## Purpose

This inventory is the audit evidence that integration tests exist and have been
executed. It lists each integration test file, what it covers, and the last
recorded execution result. Sprint 12 added the audit-trail matrix that closes the
documentation-to-code gap.

## How to run the suites

Backend, from the `backend/` directory:

```bash
..\.venv\Scripts\python.exe -m pytest -q
```

Frontend, from the `frontend/` directory:

```bash
npm test -- --run
```

## Last recorded execution

| Suite | Result | Date |
|---|---|---|
| Backend (`pytest -q`) | 723 passed in 28.99s | 2026-12-04 |
| Frontend (`npm test -- --run`) | 18 files, 87 tests passed in 11.39s | 2026-12-04 |

These are full-suite totals, not integration-only counts. The integration
inventory below totals 33 tests.

## Sprint 12 audit-trail matrix

File: `backend/tests/integration/test_audit_trail.py`

| Test | Coverage | Threat-model cross-reference |
|---|---|---|
| `test_hotspot_financial_prefill_matches_validated_profiles` | All six synthetic hotspots return the validated feed-rate and CAPEX profiles. | Data integrity: detection-to-financial prefill. |
| `test_canonical_payload_matches_checked_in_fixture` | The checked-in canonical payload fixture is byte-exact, has no trailing newline, and hashes to the expected SHA-256. | 4.3 Data and privacy: report integrity. |
| `test_public_report_exposes_verifiable_audit_trail` | The public report exposes report ID, schema version, SHA-256, screening hash, single-leaf Merkle root, anchor status, transaction field, canonical payload, request, and response. | 4.3 Data and privacy: evidence rows tampered with. |
| `test_public_pdf_contains_audit_metadata_and_limitations` | The PDF contains the report ID, SHA-256, local evidence leaf label, pending-anchoring notice, and the "Not a Bankable Audit" limitation; it does not claim "Verified on Stellar" or an on-chain proof when unanchored. | 4.4 LLM boundary: model output treated as financial advice. |
| `test_public_workbook_exposes_audit_trail` | The five-sheet workbook `Summary` carries report ID, generation time, schema version, SHA-256, Testnet network, contract ID, screening hash, Merkle root, anchor status, transaction field, and the evidence leaf (`Local Evidence Hash` until anchored). | 4.3 Data and privacy: report contains sensitive assumptions. |
| `test_anchored_report_updates_public_artifacts` | After an anchored status update, the public report, PDF, and workbook expose the transaction hash and Stellar Explorer link. | 4.3 Data and privacy: evidence rows tampered with. |

These tests use an in-memory report repository. They verify application metadata
and rendering, not a live Testnet invocation. The live register/verify smoke test
was performed manually during the D5 deployment and is recorded in
`docs/SPRINT_11[D5]_REPORT.md`.

## D3 deliverable — new integration tests

| File | Test | Coverage |
|---|---|---|
| `backend/tests/integration/test_validate_benchmark.py` | `test_validate_sample_all_valid` | Valid 10-row synthetic sample validates with zero errors and total 10. |
| `backend/tests/integration/test_validate_benchmark.py` | `test_validate_detects_tampered_row` | Tampered temperature value is reported invalid at row index 2. |
| `backend/tests/integration/test_validate_benchmark.py` | `test_validate_missing_file_exits_2` | Missing file raises `ValidationInputError` and CLI exits 2. |
| `backend/tests/integration/test_validate_benchmark.py` | `test_validate_json_output_shape` | JSON output has `total`, `valid`, `invalid`, `errors`; each error has `row` and `error`. |
| `backend/tests/integration/test_validate_benchmark.py` | `test_validate_uses_backend_schema` | Validator module reuses backend `validate_odrm_frame` and `SchemaError`. |
| `backend/tests/integration/test_train_baseline.py` | `test_train_baseline_on_sample_reproducible` | Same seed produces identical R² values across two runs. |
| `backend/tests/integration/test_train_baseline.py` | `test_train_baseline_artifact_saved` | `baseline_model.json` and `metrics.json` are written to the output directory. |
| `backend/tests/integration/test_train_baseline.py` | `test_train_baseline_meets_threshold` | Both R² metrics meet or exceed 0.95 on the 100-row synthetic fixture. |
| `backend/tests/integration/test_train_baseline.py` | `test_train_baseline_artifact_loadable` | Saved native model loads via `xgb.Booster` and predicts shape `(4, 2)`. |
| `backend/tests/integration/test_train_baseline.py` | `test_train_baseline_respects_seed_flag` | Different seeds produce different R² values (difference > 1e-6). |

## Existing integration tests

| File | Tests | Summary |
|---|---|---|
| `backend/tests/integration/test_dataset_artifacts.py` | 9 | Covers dataset generation CLI artifacts, manifest hashes, parquet shape/dtypes, same-seed reuse, different-seed append, validation failure, tampered batch conflict, and I/O exit 4. |
| `backend/tests/integration/test_evidence_export_script.py` | 5 | Covers CSV export, date-range filtering, required columns, and evidence integrity status for valid and tampered rows. |
| `backend/tests/integration/test_market_prices_flow.py` | 1 | Covers market prices feeding unchanged into the TEA flow. |
| `backend/tests/integration/test_tea_flow.py` | 2 | Covers the golden TEA flow result and null payback for an unprofitable flow. |

## Totals

| Group | Tests |
|---|---:|
| Existing integration tests | 17 |
| D3 benchmark and validator tests | 10 |
| Sprint 12 audit-trail tests | 6 |
| **Integration total** | **33** |

Full-suite totals are higher: 723 backend tests and 87 frontend tests.

## Coverage notes and gaps

- Whitelist coverage exists outside this directory:
  `backend/tests/whitelist/test_whitelist_service.py` and
  `backend/tests/db/test_public_good_whitelist_migration.py`. No
  whitelist-specific test file exists under `backend/tests/integration/`.
- The audit-trail tests do not call Stellar Testnet. Live chain behavior is
  covered by the manual D5 smoke test and the backend anchor-command tests.
- A paid external audit is still pending. This inventory is evidence of internal
  test coverage, not an audit opinion.
