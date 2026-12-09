# Hashing and Evidence Review

Audit date: 2026-12-07
HEAD: `e365a91c5ff769d30a8f552723c209770729f750`
Scope: canonicalization, hashing, Merkle construction, on-chain commitment, verification paths, and release provenance. Read-only review; no source changes.

Severity below is relative to the project's tamper-evidence and audit-trail claims. It is not a formal security rating.

## 1. Summary

The cryptographic primitives are sound:

- SHA-256 is used throughout.
- Merkle leaves and internal nodes are domain-separated with `0x00` and `0x01`.
- The Soroban contract's leaf and node functions are byte-identical to the backend functions.
- Canonical JSON is deterministic within the Python implementation.
- The 500-row benchmark and 10k baseline metrics are independently reproducible.

The trust path is weaker than the wording around it:

1. The evidence API's `verified` flag checks a proof against a **recomputed** root, not the stored batch root, and never checks Soroban.
2. A report is marked `anchored` when the Stellar CLI prints a transaction hash; the application does not read the transaction or call `verify_evidence`.
3. Multi-leaf batch roots are off-chain only. The on-chain contract stores one leaf commitment per report.
4. `EvidenceBatch.anchor_status` is always `pending`; batch-level anchoring is not implemented.
5. The `v1.0.1` tag does not contain the `CAHK...` contract ID that current docs attribute to it, and the `v1.0.1` tree still calls the reused attestation hash a `v1.0.0` artifact.

The system can support external, on-chain verification of a **single report's screening hash**. It does not, by itself, provide the same assurance for multi-leaf batches, and its own API does not perform the on-chain check.

## 2. Two hash paths

There are two distinct trails, and they should not be conflated.

### 2.1 Report path

`backend/src/odrm/evidence/service.py:67-80`:

```text
canonical(request)  = UTF-8(json.dumps(strip_volatile(request), sort_keys=True,
                                      separators=(",", ":"), ensure_ascii=True))
canonical(response) = same canonicalization of response
input_hash          = SHA-256(canonical(request))
output_hash         = SHA-256(canonical(response))
screening_hash      = SHA-256(raw_bytes(input_hash) || raw_bytes(output_hash))
```

`RAW` matters: `bytes.fromhex(input_hash) + bytes.fromhex(output_hash)` is used, not the hex text.

`backend/src/odrm/reporting/service.py:27` then computes:

```text
report_merkle_root = merkle_root([screening_hash])
```

Because there is one input hash and one output hash, the report root is a single leaf:

```text
leaf = SHA-256(0x00 || raw_bytes(screening_hash))
```

### 2.2 Evidence batch path

`backend/src/odrm/evidence/repository.py:154-185` appends a `ScreeningEvidence` row to the current batch, then rebuilds:

```text
batch.merkle_root = merkle_root([leaf.screening_hash for leaf in batch])
batch.leaf_count  = number of leaves
```

`backend/src/odrm/evidence/models.py:12` caps a batch at 100 leaves. The multi-leaf tree is built by `backend/src/odrm/evidence/service.py:103-159`.

### 2.3 On-chain path

`backend/src/odrm/evidence/anchor_service.py:32`:

```text
SorobanAnchorClient.anchor(report_id, record.screening_hash)
```

The contract (`contracts/valoris-evidence/src/lib.rs:49-57,114-142`) stores:

```text
EvidenceRecord {
  commitment: SHA-256(0x00 || raw_bytes(evidence_hash)),
  registered_at: ledger timestamp,
  registered_ledger: ledger sequence,
}
```

Identity key: `detection_id` (the report ID).

The contract never receives a batch root and never receives the other leaves in a batch.

## 3. Construction details

### 3.1 Canonicalization

`backend/src/odrm/evidence/service.py:45-64`:

- Recursively drops keys named `report_id`, `generated_at`, and `timestamp`.
- Sorts object keys.
- Uses compact separators.
- Forces ASCII escaping.
- Encodes UTF-8.

Within Python this is deterministic. The frontend does not re-canonicalize JSON; it hashes the server-supplied `canonical_payload` string directly (`frontend/src/components/report/trust-modal.tsx:36-66`), so Python/JavaScript float formatting differences do not affect the browser digest check.

### 3.2 Screening hash

`SHA-256(raw32(input_hash) || raw32(output_hash))` is unambiguous because both operands are fixed 32-byte values. A separator is not required. There is no explicit type tag distinguishing "input" from "output", but the fixed lengths and the two-hash construction remove concatenation ambiguity.

### 3.3 Merkle tree

`backend/src/odrm/evidence/service.py:83-100`:

```text
leaf(h)   = SHA-256(0x00 || raw32(h))
parent(l) = SHA-256(0x01 || raw32(l) || raw32(r))
```

- Domain separation prevents a leaf from being interpreted as an internal node.
- Odd nodes are promoted unchanged. This is a standard construction and is not itself a vulnerability; verification uses the same width progression.
- `merkle_proof` and `verify_merkle_proof` are in `service.py:103-159`.
- Proof verification checks the supplied leaf count and consumes the expected path length.

### 3.4 On-chain leaf

The backend leaf function and contract leaf function match:

- Backend: `LEAF_PREFIX + bytes.fromhex(screening_hash)` (`service.py:83-86`).
- Contract: `0x00 || hash.to_array()` (`lib.rs:49-57`).
- Contract tests and docs assert this equivalence (`contracts/valoris-evidence/src/lib.rs:11-15`; `docs/STELLAR_INTEGRATION.md:20`).

This is a genuine strength: a reviewer can recompute the commitment independently.

## 4. Verification paths

### 4.1 API verification (weaker)

`backend/src/odrm/evidence/service.py:189-236`:

1. Load the record by screening hash.
2. Load all current leaves in its batch.
3. Locate the screening hash in that current list.
4. Build a proof from the current list.
5. Recompute the root from the current list.
6. Verify the proof against the **recomputed** root.
7. Return `merkle_root=root` and `verified=...`.

It does **not**:

- Compare the recomputed root to `record.batch.merkle_root`.
- Compare the recomputed leaf count to `record.batch.leaf_count`.
- Check `record.batch.anchor_status`.
- Query the Soroban contract.
- Call `verify_evidence`.
- Check the stored report's `anchor_tx`.

Consequence: if the database leaves are modified consistently, the proof still verifies. If one leaf is changed, the root changes and the proof can still verify against the new root. The API proves internal consistency of the current rows, not agreement with a previously stored commitment.

The response includes the recomputed root, so an external caller could compare it to a separately obtained stored root. The endpoint itself does not do so.

### 4.2 Export verification (stronger, but still DB-rooted)

`scripts/export_evidence_for_excel.py:195-238` and `docs/REGULATORY_WORKBOOK.md:245-255` describe a stronger check:

- screening hash is present at the reported leaf index;
- proof recomputes to the **stored** batch Merkle root;
- stored leaf count equals the actual number of leaves;
- every leaf belongs to the batch.

This detects partial database tampering where leaves and stored root disagree. It does not detect a full database rewrite in which both leaves and `EvidenceBatch.merkle_root` are changed together, because the batch root is stored in the same database and is not anchored on-chain.

### 4.3 On-chain verification (external, report-level)

The contract exposes permissionless `verify_evidence(detection_id, expected_hash)` (`lib.rs:153-172`):

- Fetches the record by `detection_id`.
- Recomputes `leaf_hash(expected_hash)`.
- Returns whether it equals the stored commitment.
- Returns `false` for malformed input or unknown ID.
- Extends the persistent entry's TTL on access.

This is the strongest available check, but the application does not call it. A reviewer can call it independently with the report ID and screening hash.

## 5. Findings

### H-01: API `verified` does not anchor to the stored root or the chain

Severity: High
Evidence: `backend/src/odrm/evidence/service.py:200-221`; `backend/src/odrm/api/evidence.py:55-63`

The API recomputes the root from current leaves and verifies the proof against that value. It never compares to `record.batch.merkle_root`, `record.batch.leaf_count`, or the on-chain commitment. The response field `verified=true` therefore means "the proof is internally consistent with the rows I just read", not "the rows agree with the stored batch root" and not "the screening hash is anchored on Stellar".

This is the most important gap because the API is presented as evidence verification.

Recommended fix:

- Recompute the root and compare it to `record.batch.merkle_root`.
- Compare `len(leaves)` to `record.batch.leaf_count`.
- Return a distinct field such as `stored_root_match`, and reserve `verified` for a check that includes the stored root.
- Optionally include `anchor_tx` and contract ID, and add an explicit on-chain check or a documented external-check step.

Test to add: mutate one leaf in the database and assert the API returns `verified=false`; mutate all leaves and the stored root together and assert the API flags the absence of an on-chain check.

### H-02: `anchored` means "CLI printed a hash", not "confirmed on-chain"

Severity: High
Evidence: `backend/src/odrm/evidence/anchor.py:97-100`; `anchor_service.py:46-50`

The client runs `stellar contract invoke`, then extracts a 64-hex transaction hash from stdout. It does not:

- query the transaction status;
- query the ledger entry;
- call `verify_evidence`;
- confirm that the transaction succeeded rather than failed;
- confirm that the contract invocation returned success.

`anchor_report` then writes `anchor_status="anchored"` and the extracted hash. A CLI that prints a hash for a failed or subsequently rejected transaction would still produce `anchored`.

Recommended fix:

- After submission, query the transaction and ledger entry.
- Call `verify_evidence(report_id, screening_hash)` and require `true`.
- Record `registered_at` and `registered_ledger` from the contract, not only the tx hash.
- Distinguish `submitted`, `confirmed`, and `verified` states.

### H-03: Batch Merkle roots are not anchored

Severity: High for batch-level claims; lower for report-level claims
Evidence: `anchor_service.py:32`; `lib.rs:114-142`; `models.py:12`; `repository.py:184-185`

The app anchors the per-report screening hash, not the batch root. Batches can contain up to 100 leaves and have a multi-leaf root, but that root exists only in the database. A compromised database can rewrite all leaves and the stored root together; export verification would still pass if the root is rewritten consistently. Only the single report's on-chain leaf remains as an external anchor.

Recommended fix:

- Either anchor the batch root on-chain (new contract entry point and proof format), or
- Explicitly scope all batch claims to "off-chain consistency check, not externally anchored", and
- In the batch UI and workbook, show the per-report on-chain transaction rather than implying the batch root is anchored.

### H-04: Release v1.0.1 does not match the contract ID and attestation attributed to it

Severity: High for provenance claims
Evidence: `git show -s v1.0.1`; `git show v1.0.1:backend/src/odrm/evidence/anchor.py`; `git show 04f830d -- backend/src/odrm/evidence/anchor.py docs/SCF_MILESTONE_PLAN.md`; `README.md:26`; `docs/SCF_MILESTONE_PLAN.md:62,67-68,76`

- `v1.0.1` = `5fed8ad`, dated 2026-12-04 17:45:20 +0100.
- At `v1.0.1`, `CONTRACT_ID = CBARVWQJGOUIUAR5MYTSBJARV3VIQF5FPXGTHF73BM5XPOF24IIOSXXH`.
- HEAD uses `CAHK...`.
- Commit `04f830d` (2026-12-05, after the tag) changed `CBAR...` to `CAHK...` and changed docs from `v1.0.0` to `v1.0.1`, while keeping the same attestation hash `02762a...`.
- The `v1.0.1` tree still says the attestation belongs to `v1.0.0` (`git show v1.0.1:docs/SCF_MILESTONE_PLAN.md`, line 65).

Current README claims `v1.0.1` carries the matching attestation for `CAHK...`. The tag contents do not support that. A shared attestation hash across two releases is possible only if the WASM bytes are identical, but the contract ID changed after the tag and no re-attestation is recorded.

Recommended fix:

- Re-tag the `CAHK...` deployment and run the release workflow for that source.
- Record the new attestation hash and the exact tag/commit.
- Never reuse a release label or hash without a new provenance record.
- State the contract ID in the release notes and verify it against the built WASM metadata.

### H-05: `EvidenceBatch.anchor_status` never leaves `pending`

Severity: Medium
Evidence: `backend/src/odrm/evidence/repository.py:159`; no update path in `evidence/`; `backend/tests/evidence/test_merkle_service.py:234-248`

Every batch is created with `"pending"`. The batch export therefore always shows `pending`, even after per-report anchoring. `docs/REGULATORY_WORKBOOK.md` lists richer statuses, but no code writes them. The test named `test_batch_anchoring_status_transitions` only asserts `"pending"`.

Recommended fix:

- Implement batch-level status transitions, or
- Remove the unused status values and label the column "not tracked", and
- Rename the test to what it actually asserts.

### H-06: Contract records can be archived if not accessed within the TTL window

Severity: Medium
Evidence: `contracts/valoris-evidence/src/lib.rs:19-22,138-142,165-169`

The contract sets:

- persistent TTL threshold `518_400` ledgers;
- persistent TTL extension `3_110_400` ledgers.

At roughly 5-second ledgers, those are about 30 days and 180 days respectively. `register_evidence` extends the entry to 180 days, and `verify_evidence` extends it again when called. A record that is not verified before it falls below the threshold can be archived; a later `verify_evidence` would not find an active entry and returns `false` (it does not restore archived state).

This means "verify at any time" is not guaranteed without periodic access or archival restoration. The repository does not document a restoration procedure.

Recommended fix:

- Document the TTL/archival behavior and the restore command.
- Add a keeper or a documented periodic verification that extends TTLs.
- Or use a storage strategy with a longer/permanent TTL if the claim is long-term auditability.

### H-07: No schema/version/domain tag in the canonical hash

Severity: Medium
Evidence: `backend/src/odrm/evidence/service.py:45-80`

The canonical bytes contain only the stripped request/response JSON. There is no `schema_version`, application domain, or purpose tag. If the same JSON object is hashed in another context, it produces the same `input_hash`/`output_hash`/`screening_hash`. Within this application the two-hash structure is stable, but cross-protocol reuse is not domain-separated.

Recommended fix:

- Prefix a domain string and schema version before hashing, e.g. `SHA-256("odrm/evidence/v1" || 0x00 || canonical_json)`.
- Version the hash construction and record the version with each proof.
- Keep backward verification for old records.

### H-08: Volatile-field stripping is name-based and recursive

Severity: Low to Medium
Evidence: `backend/src/odrm/evidence/service.py:19,45-54`

Any key named `report_id`, `generated_at`, or `timestamp` is removed at any depth, including inside lists and nested objects. This is intentional for volatile metadata, but it silently discards same-named business fields. It also means two payloads that differ only in such fields hash identically.

Recommended fix:

- Strip only at known top-level schema locations.
- Or namespace volatile fields (e.g., `_meta.generated_at`) and document the rule.
- Add a test proving a legitimate nested `timestamp` field is either preserved or explicitly documented as excluded.

### H-09: Single admin with no rotation or revocation path

Severity: Medium
Evidence: `contracts/valoris-evidence/src/lib.rs:26-29,107-112,114-121`

The constructor stores one admin. `register_evidence` requires that admin's authorization. There is no function to rotate or revoke the admin. Records are append-only; existing records cannot be altered or deleted.

If the admin key is lost, new evidence cannot be registered. If it is compromised, an attacker can register new fake detection IDs (though cannot alter existing records). This is a governance risk, not a hash-construction flaw.

Recommended fix:

- Add an admin-rotation function with appropriate authorization.
- Or document the key-management and recovery model.
- Consider a multi-signature admin for production.

### H-10: Duplicate screening hashes resolve to the first occurrence

Severity: Low
Evidence: `backend/src/odrm/evidence/service.py:203-207`

If the same request/response pair is recorded twice in a batch, the same screening hash appears at multiple indices. `verify` selects the first occurrence. The proof is valid for that occurrence, and the commitment is the same, so this is not a correctness break for the hash. It can confuse index-based audit references.

Recommended fix:

- Document that duplicates are permitted and that the first index is reported.
- Or enforce uniqueness per batch if index-level traceability is required.

### H-11: Workbook displayed leaf is not the anchored value

Severity: Low (documented)
Evidence: `backend/src/odrm/reporting/workbook.py:46`; `docs/REGULATORY_WORKBOOK.md:87-96`

The Summary page label "On-Chain Leaf Hash" is computed from `record.sha256`, while the anchor registers `record.screening_hash`. The docs disclose this and tell reviewers to use the screening hash. This is a known display inconsistency, not an incorrect on-chain record.

Recommended fix:

- Compute the displayed leaf from `record.screening_hash`, or
- Rename the field to "report digest leaf (not anchored)" and show the true commitment separately.

Status: resolved. The workbook and PDF now derive the leaf from
`record.screening_hash` with `SHA-256(0x00 || screening_hash)` and label it
`Local Evidence Hash` or `On-Chain Leaf Hash (Stellar Testnet)` based on anchor
status. This entry is retained as the historical audit finding.

### H-12: Stale batch-export note

Severity: Low
Evidence: `scripts/export_evidence_for_excel.py:61`; `docs/REGULATORY_WORKBOOK.md:233-238`

The script says anchor transactions are blank "until Stellar anchoring is implemented in D5", but per-report anchoring is implemented. The docs correctly call the note stale. The code should be updated or the note removed.

## 6. What is actually proven

| Claim | What the code proves | What it does not prove |
|---|---|---|
| Report integrity | The canonical report payload hashes to the recorded SHA-256 (browser check). | That the report matches a reactor or that the screening hash is on-chain. |
| Screening hash | `SHA-256(input_hash || output_hash)` is deterministic. | That the input/output were truthful or complete. |
| Per-report Merkle root | A single leaf commitment can be recomputed from the screening hash. | That the report's `merkle_root` field is itself anchored if it differs from the leaf. It does not differ for a report. |
| Batch Merkle root | The current database leaves are internally consistent with a recomputed root. | That the stored root or leaves are externally anchored. |
| API `verified=true` | Proof is valid against the current leaves. | Agreement with the stored root or the chain. |
| Export `Verified` | Proof, stored root, leaf count, and batch membership agree. | Resistance to a full database rewrite that changes the stored root too. |
| `anchor_status=anchored` | The CLI printed a transaction hash. | Transaction success, ledger inclusion, or contract state. |
| Contract `verify_evidence` | A given 32-byte hash maps to the stored commitment for a detection ID. | That the detection ID/report content is meaningful or that the input data was valid. |
| Build attestation | The workflow builds and attests a WASM artifact. | That the attestation matches the currently deployed `CAHK...` contract or the `v1.0.1` tag. |

## 7. Recommended priority order

1. Make API verification compare to the stored batch root and leaf count, and expose a separate on-chain check.
2. Confirm anchoring by reading the transaction and calling `verify_evidence`; do not mark `anchored` on CLI output alone.
3. Resolve the `v1.0.1`/`CAHK...`/attestation mismatch with a new tag and a fresh attestation.
4. Either anchor batch roots or scope batch claims explicitly to off-chain consistency.
5. Implement or remove `EvidenceBatch.anchor_status` transitions.
6. Document TTL/archival and add restoration or periodic extension.
7. Add a domain/schema version to the hash construction.
8. Restrict volatile-field stripping to known metadata fields.
9. Add admin rotation or document key management.
10. Fix the workbook displayed leaf and the stale export note.

## 8. Verification commands used

- `pytest -q --no-header`: 723 passed.
- `ruff check backend scripts benchmark`: clean.
- `mypy`: clean across 80 source files.
- `git show -s v1.0.1`, `git show v1.0.1:backend/src/odrm/evidence/anchor.py`: tag/contract inspection.
- `git show 04f830d -- backend/src/odrm/evidence/anchor.py`: contract-ID change after the tag.
- Dataset regeneration and model evaluation: temporary directories only; no repository writes.
- External GitHub Release, attestation, and Stellar Testnet checks were not performed.
