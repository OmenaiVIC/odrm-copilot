# Eri Sprint 1 Plan - Open Evidence Envelope v0.1

| | |
|---|---|
| Status | Approved - Phase 4 committed and pushed; Phase 5 report finalizing |
| Date | 2026-12-14 |
| Baseline | `0151452` (working tree clean) |
| Product | Eri |
| Protocol | Open Evidence Envelope (OEE) v0.1 |
| Phase 4 authorization | Authorized 2026-12-14 |
| Phase 5 authorization | Report recorded after Phase 4 audit |

The CTO approved this plan and authorized Phase 4 on 2026-12-14. Implementation
is complete, the Phase 4 gate evidence is recorded in
`ERI_SPRINT_1_REPORT.md`, and the audited implementation was committed as
`9477499` and pushed to `origin/main`. This document remains the Phase 2
deliverable; later status changes are audit notes, not changes to the approved
scope.

---

## 1. Goal

Ship the first standalone Eri package: a versioned Open Evidence Envelope v0.1
specification, a Python reference implementation that canonicalizes payloads,
computes Valoris-compatible Merkle roots, wraps reports and agent traces in
tamper-evident envelopes, records local file anchors, and verifies envelopes
from the command line. The sprint also ships three golden vectors, a full
test suite, and the first grant-facing documents (Mozilla LOI form content map
and grant calendar). Eri lives under `eri/` and imports nothing from `odrm`; the
Valoris flagship is not modified.

## 2. Scope traceability

### 2.1 In scope

1. A standalone `eri` Python package with no dependency on `odrm`.
2. OEE v0.1 specification with plain-English verification steps.
3. Three golden vectors: one `climate.flare_screening` report envelope and two
   `agent.trace` envelopes (one four-event trace; one trace containing a tool
   call and a policy check).
4. Canonicalization byte-identical to the Valoris evidence service for the
   golden payload.
5. Merkle roots byte-identical to the Valoris evidence service for one, two,
   three, and four leaves.
6. `EvidenceEnvelope` with `extra="forbid"`.
7. `AgentTraceEnvelope` with events, `event_chain_hash`,
   `events_merkle_root`, and a `verify()` that returns `False` on tampered
   payload hashes.
8. `Anchor` Protocol and `AnchorRecord` Pydantic model.
9. JSONL file anchor with a tested write/read round trip.
10. `python -m eri verify <envelope.json>` returning exit 0 for a valid
    envelope and exit 1 for a tampered or malformed one.
11. A test for every new code file; all new tests pass; the existing 724
    backend tests and 87 frontend tests still pass.
12. `ruff` and `mypy` clean on `eri/src` and `eri/tests`.
13. `docs/ERI_SPRINT_1_PLAN.md`, `docs/MOZILLA_LOI_DRAFT.md`,
    `docs/GRANT_CALENDAR.md`, and `docs/ERI_SPRINT_1_REPORT.md`.

### 2.2 Boundary

- Only `eri/**` and `docs/ERI_*`, `docs/MOZILLA_LOI_DRAFT.md`, and
  `docs/GRANT_CALENDAR.md` are created.
- `backend/`, `frontend/`, `contracts/`, root `README.md`, root
  `pyproject.toml`, root `.gitignore`, root `requirements.txt`, and every
  existing Valoris test are untouched.
- No `stellar` anchor, verifier web page, LangChain tracer, or RFC 3161 anchor
  is built in this sprint.
- No deploy, contract redeploy, or tag is performed.

## 3. Deliverables

| # | Deliverable | Acceptance evidence |
|---|---|---|
| 1 | Standalone package | `test_package_boundary.py` scans every `eri` source and test file for `odrm` imports; `eri/.venv` has no `odrm` installed |
| 2 | OEE v0.1 spec | `eri/spec/OPEN_EVIDENCE_ENVELOPE_v0.1.md` with schema, canonicalization, hashing, verification steps, and three vectors |
| 3 | Golden vectors | `eri/spec/GOLDEN_VECTORS.json` with one report envelope and two agent traces |
| 4 | Canonicalization compatibility | Exact-byte assertion against constants captured from `odrm.evidence.service` on the golden payload |
| 5 | Merkle compatibility | Exact-root assertions for 1, 2, 3, and 4 leaves against constants captured from `odrm.evidence.service` |
| 6 | Report envelope | `EvidenceEnvelope` Pydantic model, `extra="forbid"`, deterministic payload and envelope hashes |
| 7 | Agent trace envelope | `AgentTraceEnvelope` and `TraceEvent`, event hash, chain hash, Merkle root, trace hash, `verify()` |
| 8 | Anchor contract | `Anchor` runtime-checkable Protocol and `AnchorRecord` Pydantic model |
| 9 | File anchor | `FileAnchor` appends and reads JSONL records; round-trip test |
| 10 | CLI verifier | `python -m eri verify <path>` exit 0/1; subprocess tests |
| 11 | Test coverage | New test suite plus unchanged 724 backend and 87 frontend tests |
| 12 | Lint and types | `ruff check eri/src eri/tests`; `mypy eri/src` |
| 13 | Grant documents | Plan, Mozilla LOI form content map, grant calendar, sprint report |

## 4. Files to create

### 4.1 Package and build

- `eri/pyproject.toml`
- `eri/src/eri/__init__.py`
- `eri/src/eri/__main__.py`

### 4.2 Core modules

- `eri/src/eri/canonical.py`
- `eri/src/eri/merkle.py`
- `eri/src/eri/envelope.py`
- `eri/src/eri/trace_envelope.py`
- `eri/src/eri/verify.py`
- `eri/src/eri/cli.py`

### 4.3 Anchors

- `eri/src/eri/anchors/__init__.py`
- `eri/src/eri/anchors/base.py`
- `eri/src/eri/anchors/file.py`

### 4.4 Tests

- `eri/tests/test_canonical_matches_valoris.py`
- `eri/tests/test_merkle_matches_valoris.py`
- `eri/tests/test_envelope.py`
- `eri/tests/test_trace_envelope.py`
- `eri/tests/test_anchor_file.py`
- `eri/tests/test_cli_verify.py`
- `eri/tests/test_golden_vectors.py`
- `eri/tests/test_package_boundary.py`

`test_package_boundary.py` is an additional acceptance-criterion-1 guard; the
seven mandated test files remain exactly as named in the sprint prompt.

### 4.5 Specification

- `eri/spec/OPEN_EVIDENCE_ENVELOPE_v0.1.md`
- `eri/spec/GOLDEN_VECTORS.json`

### 4.6 Documentation

- `docs/ERI_SPRINT_1_PLAN.md` (this document, Phase 2)
- `docs/MOZILLA_LOI_DRAFT.md` (created before the Phase 4 commit)
- `docs/GRANT_CALENDAR.md` (created before the Phase 4 commit)
- `docs/ERI_SPRINT_1_REPORT.md` (Phase 5, committed after the sprint audit)

### 4.7 Local-only, untracked

- `eri/.venv/` (ignored by the existing root `.gitignore` pattern `.venv/`)
- `eri/.pytest_cache/`, `eri/.ruff_cache/`, `eri/.mypy_cache/`, and
  `eri/**/__pycache__/` (ignored by existing root patterns)

## 5. Files to modify

None outside `docs/` and `eri/`.

- No Valoris source, test, configuration, or root documentation file is
  modified.
- No root `pyproject.toml` change is needed. `eri/pyproject.toml` is a new,
  self-contained package configuration that also becomes the repository root
  configuration after the subtree extraction.
- No root `.gitignore` change is needed. Existing patterns already ignore
  `.venv/`, caches, and bytecode at any depth.

## 6. Technical design summary

### 6.1 Canonicalization

`canonical.py` exposes two functions:

- `canonical_json(payload: Any) -> bytes` - Valoris-compatible behavior. It
  recursively removes the field names `report_id`, `generated_at`, and
  `timestamp`, then serializes with `json.dumps(..., sort_keys=True,
  separators=(",", ":"), ensure_ascii=True)` and UTF-8 encoding. This is the
  exact algorithm used by `odrm.evidence.service._canonical_json`.
- `canonical_bytes(payload: Any) -> bytes` - integrity mode. It applies the
  same serialization settings but does not remove any field. Eri's own
  envelopes, events, traces, and anchor records use this function so that all
  fields, including timestamps, are covered by their hashes.

The compatibility split is deliberate. Valoris deliberately excludes volatile
report identifiers and timestamps from its screening hash; Eri must reproduce
that behavior for cross-verification. Eri's new integrity objects must not
inherit that exclusion, so they call `canonical_bytes`.

Canonicalization pins the Python 3.11/3.12 `json.dumps` number formatting for
OEE v0.1. Cross-language canonicalization is future work and is stated as a
limitation in the spec.

### 6.2 Merkle tree

`merkle.py` reproduces the Valoris construction:

- Leaf node: `SHA-256(0x00 || bytes.fromhex(leaf_hash))`.
- Parent node: `SHA-256(0x01 || left || right)`.
- An odd node is promoted unchanged to the next level.
- A one-leaf tree returns the leaf node.
- An empty input raises `ValueError`.
- Roots are lowercase 64-character hex strings.

`merkle_root(hashes: Sequence[str]) -> str` accepts already-computed 32-byte
hashes. The tests compare exact roots for 1, 2, 3, and 4 leaves against
constants captured from `odrm.evidence.service.merkle_root`.

### 6.3 `EvidenceEnvelope`

A frozen Pydantic v2 model with `extra="forbid"`:

| Field | Type | Meaning |
|---|---|---|
| `oee_version` | `Literal["0.1"]` | Protocol version |
| `envelope_id` | `str` | Stable envelope identifier |
| `payload_type` | `str` | Payload family, e.g. `climate.flare_screening` |
| `created_at` | `AwareDatetime` | RFC 3339 timestamp with timezone |
| `producer` | `str` | Producing implementation, e.g. `eri-py/0.1.0` |
| `payload` | `dict[str, Any]` | Domain payload |
| `payload_sha256` | 64-char hex | `SHA-256(canonical_bytes(payload))` |
| `previous_envelope_sha256` | hex or `None` | Optional chain link |
| `envelope_sha256` | 64-char hex | `SHA-256("OEE:envelope:v0.1:" || canonical_bytes(envelope without envelope_sha256))` |

Methods:

- `compute_payload_sha256() -> str`
- `compute_envelope_sha256() -> str`
- `verify() -> bool` - checks version, payload hash, and envelope hash; returns
  `False` on any mismatch rather than raising.
- `to_canonical_json() -> bytes` and `from_dict()` / `to_dict()` helpers.

The payload hash has no domain prefix. It is computed over the full payload.
Direct comparison with a Valoris report digest requires running
`canonical_json` on the payload first. The golden vector payload is
volatile-field-free, so `canonical_json(payload) == canonical_bytes(payload)`
for that vector. The envelope hash is domain-separated.

### 6.4 `AgentTraceEnvelope`

`TraceEvent` is a frozen Pydantic model with `extra="forbid"`:

| Field | Type | Meaning |
|---|---|---|
| `sequence` | `int >= 0` | Position in the trace |
| `event_type` | `Literal["prompt", "tool_call", "decision", "output", "policy_check"]` | Event kind |
| `occurred_at` | `AwareDatetime` | Event time |
| `actor` | `str` | Agent, tool, or policy actor |
| `content` | `dict[str, Any]` | Event-specific body |
| `event_sha256` | 64-char hex | `SHA-256("OEE:event:v0.1:" || canonical_bytes(event without event_sha256))` |

`AgentTraceEnvelope` is a frozen Pydantic model with `extra="forbid"`:

| Field | Type | Meaning |
|---|---|---|
| `oee_version` | `Literal["0.1"]` | Protocol version |
| `payload_type` | `Literal["agent.trace"]` | Fixed payload family |
| `trace_id` | `str` | Stable trace identifier |
| `created_at` | `AwareDatetime` | Trace creation time |
| `producer` | `str` | Producing implementation |
| `events` | non-empty tuple of `TraceEvent` | Ordered events |
| `event_chain_hash` | 64-char hex | Sequential event chain |
| `events_merkle_root` | 64-char hex | Merkle root over event hashes |
| `trace_sha256` | 64-char hex | `SHA-256("OEE:trace:v0.1:" || canonical_bytes(trace without trace_sha256))` |
| `previous_trace_sha256` | hex or `None` | Optional chain link |

Chain formula:

- `h_0 = SHA-256("OEE:chain:v0.1:" || bytes.fromhex(event_sha256_0))`
- `h_i = SHA-256("OEE:chain:v0.1:" || h_{i-1} || bytes.fromhex(event_sha256_i))`
- `event_chain_hash = h_{n-1}.hex()`

The events Merkle root is `merkle_root([event_sha256_0, ...])`.

`verify() -> bool` checks:

1. At least one event.
2. Sequences are exactly `0..n-1` in order.
3. Every recomputed event hash matches.
4. The recomputed chain hash matches.
5. The recomputed Merkle root matches.
6. The recomputed trace hash matches.

Any mismatch returns `False`. The method never raises on a hash mismatch.

### 6.5 Anchors

`anchors/base.py` defines:

- `AnchorRecord`, a frozen Pydantic model with `extra="forbid"`:
  `anchor_type` (`Literal["file"]`), `anchor_id`, `subject_id`,
  `subject_type`, `envelope_sha256`, `anchored_at`, `location`, and
  `record_sha256`.
- `Anchor`, a `runtime_checkable` Protocol with
  `anchor(subject_id, subject_type, envelope_sha256) -> AnchorRecord` and
  `verify(record: AnchorRecord) -> bool`.
- `AnchorRecord.compute_record_sha256()` using
  `SHA-256("OEE:anchor:v0.1:" || canonical_bytes(record without record_sha256))`.

`anchors/file.py` defines `FileAnchor`:

- Constructor takes a `Path`, an optional clock, and an optional ID factory.
- `anchor()` builds a record, computes `record_sha256`, and appends one
  canonical JSON object per line to the JSONL file.
- `read_all()` reads and validates every non-empty line.
- `verify(record)` checks the record hash and that the same record is present
  in the file.
- Missing parent directories are created; an empty or absent file reads as an
  empty list.

The file anchor is explicitly local and not an independent witness. An
attacker who can rewrite the file can rewrite the whole local ledger. The
spec states that real tamper-evidence requires the envelope hash to be held or
anchored outside the producer's control; the Stellar anchor is Sprint 2 work.

### 6.6 Verification and CLI

`verify.py` exposes:

- `VerificationResult` (frozen dataclass: `valid`, `subject_id`, `reason`).
- `verify_document(document: Mapping[str, Any]) -> VerificationResult` -
  dispatches on `payload_type == "agent.trace"` to `AgentTraceEnvelope`,
  otherwise to `EvidenceEnvelope`, and calls `verify()`.
- `verify_file(path: Path) -> VerificationResult` - reads UTF-8 JSON and maps
  `OSError`, `UnicodeDecodeError`, `json.JSONDecodeError`, and Pydantic
  `ValidationError` to an invalid result with a stable reason string.

`cli.py` implements:

```
python -m eri verify <envelope.json>
```

- Exit 0 and print `VALID <subject_id>` when verification succeeds.
- Exit 1 and print `INVALID <subject_id>: <reason>` for tampered, malformed,
  missing, or unreadable input.
- Exit 2 for argparse usage errors only.
- No network, wallet, or external service is used.

`__main__.py` delegates to `cli.main()`.

### 6.7 Golden vectors

`GOLDEN_VECTORS.json` has a top-level `oee_version`, a `generated_at` label,
and a `vectors` array:

1. `report-climate-flare-screening-v1` - an `EvidenceEnvelope` with
   `payload_type = "climate.flare_screening"` and a compact synthetic
   screening payload (site, conversion, yield, ROI, payback, CAPEX,
   assumptions, warnings).
2. `agent-trace-four-events-v1` - an `AgentTraceEnvelope` with exactly four
   events: prompt, decision, tool call, output.
3. `agent-trace-tool-policy-v1` - an `AgentTraceEnvelope` with four events:
   prompt, tool call, policy check, output.

Each vector carries `expected` hashes:

- Report: `payload_sha256`, `envelope_sha256`.
- Traces: per-event `event_sha256` values, `event_chain_hash`,
  `events_merkle_root`, `trace_sha256`.

All payloads are synthetic and contain no personal data. The test suite treats
the JSON as the source of truth: the code must reproduce every expected hash,
and the spec must list every vector ID and its primary hashes.

### 6.8 Package configuration

`eri/pyproject.toml` uses a `src` layout:

- Project name `eri`, version `0.1.0`, Python `>=3.11`.
- Runtime dependency: `pydantic>=2.8`.
- Dev extras: `pytest>=8.2`, `ruff>=0.5`, `mypy>=1.10`.
- Pytest: `testpaths = ["tests"]`, `pythonpath = ["src"]`, strict markers.
- Ruff: line length 100, target Python 3.11, same rule families as the root
  configuration.
- Mypy: strict, files `src/eri`, `mypy_path = "src"`.

The package is installed editable into `eri/.venv` for the sprint. The venv is
untracked and is not part of the deliverable.

## 7. TDD test plan

Tests are written first in the order below, observed failing for the intended
reason, then implemented until green.

| Order | Test file | Test names | What each proves |
|---|---|---|---|
| 1 | `test_canonical_matches_valoris.py` | `test_golden_report_payload_matches_valoris_bytes` | Exact canonical bytes and SHA-256 for the golden report payload equal constants captured from the Valoris evidence service |
| 1 | | `test_volatile_fields_are_removed_recursively` | `canonical_json` removes `report_id`, `generated_at`, and `timestamp` at every nesting level, matching Valoris |
| 1 | | `test_integrity_mode_preserves_all_fields` | `canonical_bytes` changes when a volatile-named field changes, so Eri integrity objects cover timestamps |
| 1 | | `test_ascii_escaping_and_key_order_are_stable` | Non-ASCII text is escaped, keys are sorted, separators are compact, and output is UTF-8 |
| 2 | `test_merkle_matches_valoris.py` | `test_roots_match_valoris_for_one_to_four_leaves` | Exact roots for 1, 2, 3, and 4 leaves equal constants captured from Valoris |
| 2 | | `test_three_leaf_tree_promotes_odd_node` | The odd-node promotion rule is the Valoris rule |
| 2 | | `test_empty_batch_raises` | Empty input is rejected with `ValueError` |
| 2 | | `test_leaf_order_changes_root` | The root commits to order |
| 3 | `test_envelope.py` | `test_extra_fields_are_forbidden` | `extra="forbid"` rejects unknown fields |
| 3 | | `test_hashes_are_deterministic` | Payload and envelope hashes are stable across repeated builds and round trips |
| 3 | | `test_verify_detects_tampered_payload` | Changing payload content without updating hashes returns `False` |
| 3 | | `test_verify_detects_tampered_metadata` | Changing `created_at`, `producer`, or `payload_type` returns `False` |
| 3 | | `test_canonical_json_round_trip` | A serialized envelope reloads and verifies |
| 4 | `test_trace_envelope.py` | `test_four_event_trace_verifies` | The four-event vector verifies |
| 4 | | `test_tool_call_and_policy_trace_verifies` | The tool-call plus policy-check vector verifies |
| 4 | | `test_tampered_event_payload_fails` | Changing event content without updating hashes returns `False` |
| 4 | | `test_tampered_event_hash_fails` | Changing an event hash returns `False` |
| 4 | | `test_tampered_chain_or_merkle_root_fails` | Changing the chain hash or Merkle root returns `False` |
| 4 | | `test_non_contiguous_sequences_fail` | Sequence gaps or reordering return `False` |
| 4 | | `test_event_order_changes_chain_and_root` | The chain and root commit to event order |
| 5 | `test_anchor_file.py` | `test_anchor_record_round_trip` | A record written to JSONL reads back with identical fields |
| 5 | | `test_jsonl_append_and_read_all` | Multiple anchors append without overwriting and preserve order |
| 5 | | `test_tampered_record_fails_verify` | A modified record fails `FileAnchor.verify` |
| 5 | | `test_empty_or_absent_file_reads_empty` | An empty or missing file is a valid empty ledger |
| 5 | | `test_file_anchor_satisfies_protocol` | `FileAnchor` satisfies the runtime-checkable `Anchor` Protocol |
| 6 | `test_cli_verify.py` | `test_cli_returns_zero_for_valid_report` | `python -m eri verify` exits 0 for a valid report envelope |
| 6 | | `test_cli_returns_one_for_tampered_report` | The CLI exits 1 when report payload content is tampered |
| 6 | | `test_cli_returns_zero_for_valid_trace` | The CLI accepts a valid agent trace |
| 6 | | `test_cli_returns_one_for_tampered_trace` | The CLI rejects a tampered agent trace |
| 6 | | `test_cli_returns_one_for_missing_file` | Missing input is a clean exit 1, not a traceback |
| 6 | | `test_cli_returns_one_for_malformed_json` | Malformed JSON is a clean exit 1 |
| 7 | `test_golden_vectors.py` | `test_three_vectors_have_expected_kinds` | Exactly one report and two traces are present |
| 7 | | `test_trace_shapes_match_the_spec` | One trace has four events; one contains a tool call and a policy check |
| 7 | | `test_expected_hashes_match_code` | The code reproduces every hash recorded in the JSON |
| 7 | | `test_all_vectors_verify` | All three vectors pass `verify()` |
| 7 | | `test_tampered_vectors_fail` | A one-field tamper in each vector fails verification |
| 7 | | `test_spec_lists_vectors_and_hashes` | The spec names every vector ID and its primary hashes |
| 8 | `test_package_boundary.py` | `test_no_odrm_imports_in_sources` | No source file imports `odrm` |
| 8 | | `test_no_odrm_imports_in_tests` | No test file imports `odrm` |

### 7.1 Valoris comparison constants

The comparison tests must remain runnable after `eri/` is extracted into its
own repository, so they do not import `odrm`. During Phase 4, the exact
canonical bytes, digest, and Merkle roots are captured once from the Valoris
implementation with a throwaway command and embedded as constants. The test
names and the spec record the provenance. This proves byte identity without
creating a permanent dependency on the Valoris tree.

### 7.2 Existing-gate regression

Before and after implementation:

- `python -m pytest backend/tests -q` must remain at 724 passing tests.
- `npm --prefix frontend run test` must remain at 87 passing tests.
- No existing test file is edited.

## 8. Execution commands and evidence

Phase 4 runs, in order:

```powershell
cd eri
.\.venv\Scripts\python.exe -m pytest tests -q
cd ..
.\.venv\Scripts\python.exe -m pytest backend/tests -q
npm --prefix frontend run test
.\.venv\Scripts\ruff.exe check eri/src eri/tests
.\.venv\Scripts\mypy.exe eri/src
```

Raw output of each command is pasted in the Phase 4 response before the
commit. The workflow's dependency-review gate is also satisfied by running
`pip-audit` against `eri/.venv` (or documenting that the tool is unavailable
and that all declared dependencies already exist in the Valoris lockstep
environment).

## 9. Audit Readiness Impact

| # | Item | Impact of this sprint | Status after Sprint 1 | Evidence or deferral |
|---|---|---|---|---|
| 1 | Scope traceability | Defines Eri's first product boundary, protocol version, and extraction plan | Compliant | This plan and the OEE spec |
| 2 | Repo hygiene | Adds an isolated package tree, package metadata, and no dead Valoris code | Partial | Eri-specific README, LICENSE, CONTRIBUTING, and CODE_OF_CONDUCT are created in `OmenaiVIC/eri` after the 2026-12-17 extraction; they are not carried from Valoris |
| 3 | Integration tests | File-anchor and CLI subprocess tests cross process and filesystem boundaries | Compliant | Raw pytest output in Phase 4 |
| 4 | Threat model | Adds protocol-level security considerations and limitations | Partial | Full Eri threat model deferred to Sprint 2; OEE spec documents tamper assumptions |
| 5 | Dataflow diagram | Describes payload to envelope to anchor to verifier flow in prose | Partial | Standalone Eri dataflow diagram deferred to Sprint 2 |
| 6 | Cryptographic correctness | Domain-separated hashes, Valoris-compatible Merkle roots, golden vectors, and tamper fixtures | Compliant for OEE v0.1 | New tests and spec |
| 7 | LLM boundary integrity | No LLM integration is added; the trace envelope only records events | N/A this sprint | LangChain tracer and prompt-boundary work deferred to Sprint 3 |
| 8 | Personal data handling | Golden vectors are synthetic and contain no personal data | Partial | Trace redaction and retention policy deferred to Sprint 2 |
| 9 | Tooling scan | New dependencies are existing Valoris ecosystem packages | Partial (bonus) | `pip-audit` output attached if the tool is available; otherwise documented deferral |
| 10 | Remediation plan | No known findings at plan time | N/A (bonus) | Revisit after `pip-audit` |
| 11 | Dependency review | Declares only `pydantic` at runtime and `pytest`/`ruff`/`mypy` for development | Compliant | Dependency list and audit output |

## 10. Post-sprint extraction

On Thursday 17 December 2026 the `eri/` folder is extracted into its own
repository, `OmenaiVIC/eri`, with:

```powershell
git subtree split -P eri -b eri-main
```

Until that date the folder is intentionally co-located inside the Valoris
repository for infrastructure reasons: the shared `.venv`, the existing
pytest/ruff/mypy tooling, and the 724-test backend baseline. The sprint keeps
every change inside `eri/` or `docs/` so the split is mechanical and does not
carry Valoris history or files into the new repository.

After extraction:

- `eri/pyproject.toml` becomes the repository-root package configuration.
- `eri/src/eri/` remains the package source layout.
- `eri/tests/` remains the test root.
- `eri/spec/` remains the spec root.
- The Eri repository owns its README, LICENSE, CONTRIBUTING, and
  CODE_OF_CONDUCT from that point forward; these are new files in
  `OmenaiVIC/eri`, not carried from Valoris.

## 11. Commit

Phase 4 commits exactly:

```powershell
git add eri/ docs/ERI_SPRINT_1_PLAN.md docs/MOZILLA_LOI_DRAFT.md docs/GRANT_CALENDAR.md
git commit -m "feat(eri): open evidence envelope v0.1 and golden vectors"
git push origin main
```

The Phase 5 report is committed separately after the sprint audit, because it
must record the resulting commit hash and pushed state.

## 12. Out of scope

- Stellar or any on-chain anchor.
- A verifier web page or hosted verification service.
- A LangChain tracer or automatic agent instrumentation.
- An RFC 3161 timestamp anchor.
- Any change to `backend/`, `frontend/`, `contracts/`, or root Valoris files.
- Any change to an existing Valoris test.
- Mainnet deployment, key management, or a production signing service.
- Cross-language canonicalization guarantees beyond the Python reference.
- Merkle proof generation and inclusion-proof APIs (the root is sufficient for
  OEE v0.1; proofs are future work).
- Multi-anchor consensus, revocation, retention, and deletion policy.
- Grant submission itself; Sprint 1 produces drafts only.
- PyPI publication and CI workflow changes in the Valoris repository.

## 13. Decisions requiring CTO approval

| ID | Decision | Rationale | Alternative |
|---|---|---|---|
| D1 | Split canonicalization into Valoris-compatible `canonical_json` and full-coverage `canonical_bytes` | Preserves byte compatibility while ensuring Eri envelopes cover timestamps | One stripping function only (weakens Eri integrity) |
| D2 | Use explicit `OEE:*:v0.1:` domain prefixes for envelope, event, chain, trace, and anchor hashes; no prefix for the payload digest | Domain separation and direct comparability with Valoris report digests | Prefix every hash (breaks direct report comparison) |
| D3 | Define the event chain as a sequential SHA-256 chain over event hashes, plus a separate Merkle root | Gives order-sensitive and order-insensitive commitments | Merkle root only (does not commit to order) |
| D4 | Make the file anchor local-only and document that it is not an independent witness | Honest scope for Sprint 1; external anchoring is Sprint 2 | Claim local tamper-evidence that the file cannot provide |
| D5 | Add `eri/pyproject.toml` and an untracked `eri/.venv` | Keeps the package self-contained and extraction-ready without touching root config | Reuse root configuration (couples Eri to Valoris) |
| D6 | Use synthetic, personal-data-free golden vectors | Safe to publish and stable across environments | Use real agent traces (privacy and reproducibility risk) |
| D7 | Embed Valoris-derived comparison constants in tests instead of importing `odrm` | Satisfies the no-`odrm` rule and survives extraction | Import `odrm` in tests (forbidden and brittle) |

## 14. Phase 4 authorization checklist

The CTO should approve or amend:

- [ ] D1: Canonicalization compatibility split.
- [ ] D2: Hash domain-separation prefixes.
- [ ] D3: Event chain formula.
- [ ] D4: Local-only file anchor scope.
- [ ] D5: `eri/pyproject.toml` and untracked `eri/.venv`.
- [ ] D6: Synthetic golden-vector payloads.
- [ ] D7: Embedded Valoris comparison constants.
- [ ] The exact file list in Section 4.
- [ ] The exact test order in Section 7.
- [ ] The out-of-scope list in Section 12.

After approval, the Phase 4 authorization phrase is:

```
AUTHORIZED: Eri Sprint 1 implementation phase
```
