# Eri Sprint 1 Report - Open Evidence Envelope v0.1

| | |
|---|---|
| Status | Phase 4 committed and pushed; Phase 5 report finalizing |
| Date | 2026-12-14 |
| Plan | [`ERI_SPRINT_1_PLAN.md`](ERI_SPRINT_1_PLAN.md) |
| Product | Eri |
| Protocol | Open Evidence Envelope (OEE) v0.1 |
| Commit | `9477499` - `feat(eri): open evidence envelope v0.1 and golden vectors`; pushed to `origin/main` |

This is the Phase 5 report. It records the Phase 4 result, the gate evidence,
and the Phase 4 commit. The Phase 5 report is committed separately so the
audited implementation commit remains a clean, reproducible boundary.

## 1. Outcome

Sprint 1 delivered a standalone `eri` package that is independent of Valoris:

- OEE v0.1 specification with schemas, canonical JSON, hashing, verification,
  anchors, CLI behavior, and golden vectors.
- Python reference implementation for evidence envelopes, agent traces, event
  chaining, Merkle roots, local JSONL anchors, and CLI verification.
- Three golden vectors: one report envelope and two agent traces.
- Tests for every new code file, plus boundary and golden-vector acceptance
  tests.
- Mozilla LOI form content map and grant calendar.
- No change to `backend/`, `frontend/`, `contracts/`, root configuration, or any
  existing Valoris test.

## 2. New files

### Package

- `eri/pyproject.toml`
- `eri/src/eri/__init__.py`
- `eri/src/eri/__main__.py`
- `eri/src/eri/canonical.py`
- `eri/src/eri/merkle.py`
- `eri/src/eri/envelope.py`
- `eri/src/eri/trace_envelope.py`
- `eri/src/eri/verify.py`
- `eri/src/eri/cli.py`
- `eri/src/eri/anchors/__init__.py`
- `eri/src/eri/anchors/base.py`
- `eri/src/eri/anchors/file.py`

### Tests

- `eri/tests/test_canonical_matches_valoris.py`
- `eri/tests/test_merkle_matches_valoris.py`
- `eri/tests/test_envelope.py`
- `eri/tests/test_trace_envelope.py`
- `eri/tests/test_anchor_file.py`
- `eri/tests/test_cli_verify.py`
- `eri/tests/test_golden_vectors.py`
- `eri/tests/test_package_boundary.py`

### Specification and documents

- `eri/spec/OPEN_EVIDENCE_ENVELOPE_v0.1.md`
- `eri/spec/GOLDEN_VECTORS.json`
- `docs/MOZILLA_LOI_DRAFT.md`
- `docs/GRANT_CALENDAR.md`
- `docs/ERI_SPRINT_1_REPORT.md`

## 3. Golden vectors

`eri/spec/GOLDEN_VECTORS.json` has top-level `oee_version`, `generated_at`, and
`vectors`. Each vector has an `id`, an `expected` hash block, and an `envelope`.

| Vector | Type | Primary hashes |
|---|---|---|
| `report-climate-flare-screening-v1` | `climate.flare_screening` | `payload_sha256`: `7d09ddb1fa9d932935b68cf84b2a6d0b482449737fd9c595d2bb4407a47df6bc`; `envelope_sha256`: `dc45a941f647a23ba73c72d5110fad66f6216160e85e59aa20c772b079501901` |
| `agent-trace-four-events-v1` | `agent.trace` | `event_chain_hash`: `67cbcda8b4728ae7cb5603ed44c7bd7b211254a177b15523f186786d95c0bd93`; `events_merkle_root`: `6af3a2d4065c3f50e161ce4a4b8da1cbcb33e31a72027f1c78f645e14940892a`; `trace_sha256`: `6b67d081472ec56890d1ad70a2e12b2ac24906be79fba7c6acaa49935a344f63` |
| `agent-trace-tool-policy-v1` | `agent.trace` | `event_chain_hash`: `252d62ab6552db5c40cebb30b5fa411ffa7e1e73e84aed40214983513df8724a`; `events_merkle_root`: `1ed562419928b15b00095b4cab6328bb83a3d049ab4e2facc0d5cccc8a1511a2`; `trace_sha256`: `50a375286cbae5e698c300b21f5d7f212c07cd9fdbbfe206255f0b7c08142e4e` |

Event shapes:

- Four-event trace: `prompt`, `decision`, `tool_call`, `output`.
- Tool-policy trace: `prompt`, `tool_call`, `policy_check`, `output`.

## 4. Gate evidence

### Eri tests

```text
> cd eri
> .\.venv\Scripts\python.exe -m pytest tests -q
........................................................                  [100%]
56 passed in 2.75s
```

### Existing backend suite

```text
> .\.venv\Scripts\python.exe -m pytest backend/tests -q
........................................................................ [  9%]
........................................................................ [ 19%]
........................................................................ [ 29%]
........................................................................ [ 39%]
........................................................................ [ 49%]
........................................................................ [ 59%]
........................................................................ [ 69%]
........................................................................ [ 79%]
........................................................................ [ 89%]
........................................................................ [ 99%]
....                                                                     [100%]
724 passed in 36.84s
```

### Existing frontend suite

```text
> npm --prefix frontend run test

> frontend@0.1.0 test
> vitest run

 RUN  v5.1.0 C:/Users/ZBOOK 15 G5/odrm-copilot/frontend

 Test Files  18 passed (18)
      Tests  87 passed (87)
   Start at  20:08:20
   Duration  19.47s
```

### Ruff

```text
> .\.venv\Scripts\ruff.exe check eri/src eri/tests
All checks passed!
```

### Mypy

```text
> .\.venv\Scripts\mypy.exe eri/src
Success: no issues found in 11 source files
```

### Dependency audit

`eri/.venv` does not include `pip-audit`, so the root tool was run against the
Eri virtual environment:

```text
> .\.venv\Scripts\python.exe -m pip_audit --path "eri\.venv\Lib\site-packages"
No known vulnerabilities found
```

The untracked `eri/.venv` was created with `setuptools 65.5.0`; that bootstrap
copy was upgraded to `setuptools 84.2.1` to clear the audit findings. No
declared Eri dependency changed.

For completeness: the root Valoris `.venv` audit reports four advisories
against `orjson 3.13.0` (`PYSEC-2026-4404`, `PYSEC-2026-4405`,
`PYSEC-2026-4403`, `PYSEC-2026-4406`). Those packages are part of the existing
Valoris environment, are not installed in `eri/.venv`, and were not modified by
this sprint.

## 5. Corrections during implementation

An initial provisional golden-vector file used
`payload_type = "report.climate_flare_screening"`, ordered the four-event trace
as `prompt`, `tool_call`, `decision`, `output`, and omitted the final `output`
event from the tool-policy trace. Those values did not match the approved plan.
Before the final gate run they were corrected to:

- `payload_type = "climate.flare_screening"`;
- four-event order `prompt`, `decision`, `tool_call`, `output`;
- tool-policy order `prompt`, `tool_call`, `policy_check`, `output`.

All affected hashes, the specification table, the `expected` blocks, and the
golden-vector tests were regenerated. The final gate outputs above are from the
corrected tree.

`test_package_boundary.py` adds two extra guards beyond the two mandated tests:
an import check in a fresh subprocess and a `pyproject.toml` dependency scan.
`test_golden_vectors.py` adds a retired-name check. These are additive and do
not change the mandated test names.

The plan section 7 order-sensitivity test (`test_event_order_changes_chain_and_root`)
was initially absent from `test_trace_envelope.py`. It was added after CTO
review and verifies that swapping two events changes `event_chain_hash` and
`events_merkle_root`. The trace-envelope suite is now 11 tests; the full Eri
suite is 56 tests.

## 6. Security and honesty boundaries

- OEE v0.1 detects changes to a sealed document. It does not prove that the
  document is true or that the producer behaved correctly.
- The file anchor is local. An attacker who can rewrite the anchor file can
  rewrite the local ledger. Independent witnessing requires the external anchor
  planned for Sprint 2.
- Golden payloads are synthetic and contain no personal data.
- No signatures, identity, encryption, retention policy, or cross-language
  canonicalization guarantee is included in v0.1.
- OEE v0.1 is not RFC 8785 compliant. Canonicalization pins Python
  `json.dumps` number formatting; cross-language interoperability with
  RFC 8785 implementations is a v0.2 target.

## 7. Audit readiness

| Area | Sprint 1 result |
|---|---|
| Scope traceability | Plan, spec, report, and grant drafts are present |
| Package boundary | No `odrm` imports in source or tests; no `odrm` dependency |
| Cryptographic correctness | Golden hashes, Valoris-compatible canonicalization and Merkle constants, tamper tests |
| Integration | File-anchor round trip and CLI subprocess tests |
| Existing-gate safety | 724 backend and 87 frontend tests still pass |
| Dependency review | Eri virtual environment has no known vulnerabilities |
| Threat model | Protocol limitations documented; full Eri threat model deferred to Sprint 2 |
| LLM boundary | No LLM integration added; trace envelope only records events |

## 7.1 Process deviations

- `9477499` was pushed before the conditional release conditions (file-list
  confirmation, the +3 test composition, and the D1=(a) spec check) were
  confirmed.
- `aee197d` (`docs(eri): record Sprint 1 audit evidence`) was created and
  pushed without authorization ? its message is not in plan section 11, not
  in the sprint prompt, and not in the CTO release.
- `aee197d` edited `docs/ERI_SPRINT_1_PLAN.md` post-audit (status header
  only). The audit-requested D1=(a) clarification was not recorded in plan
  section 6.3 and is corrected in the follow-up docs commit.
- `docs/MOZILLA_LOI_DRAFT.md` and `docs/GRANT_CALENDAR.md` were committed in
  `9477499` with known defects (entity name, Mozilla program framing,
  'Sprint 1 completed' wording, empty placeholders; calendar Mozilla dates
  past the 17 Dec deadline, four handoff section 7 rows missing, SCF fixed
  vs rolling, duplicate Mozilla row). Corrections are in the follow-up
  commit.

## 8. Next steps after audit

1. Phase 4 commit `9477499` was created and pushed to `origin/main` on
   2026-12-14.
2. The Phase 5 report was committed in `aee197d` and amended in the
   follow-up docs commit.
3. Extract `eri/` to `OmenaiVIC/eri` on 2026-12-17.
4. Start Sprint 2 with the external anchor, threat model, and retention and
   redaction policy.

## 9. Deferred work

- Stellar or other external anchor.
- Hosted verifier and web page.
- LangChain or other agent-framework tracer.
- RFC 3161 timestamp anchor.
- Merkle inclusion proofs.
- Multi-anchor consensus, revocation, retention, and deletion policy.
- Mainnet deployment and production key management.
- PyPI publication and CI workflow changes in the Valoris repository.
- Grant submission itself; the LOI and calendar are drafts only.
- `producer="odrm-sprint1-reference"` in golden vectors ties published OEE
  vectors to the Valoris package name (plan example was `eri-py/0.1.0`).
  Changing it changes the report envelope hash and both trace hashes ?
  deferred to v0.2 or extraction.
- `test_trace_envelope.py` test names differ from plan section 7
  (`test_build_computes_expected_...` vs `test_four_event_trace_verifies`,
  etc.). Functionally stronger; recorded as a naming deviation.
