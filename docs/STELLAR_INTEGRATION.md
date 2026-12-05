# Stellar Integration and Build Attestation (SEP-0055)

This document explains how Valoris records screening evidence on Stellar, which
contract is live, how the deployed contract file is tied back to public source
code, and what the record does not prove.

> **Plain-English glossary**
> - **On-chain evidence ledger (Soroban Evidence Registry):** the smart contract that stores one fingerprint per screening.
> - **Compiled contract file (WASM):** the binary that runs on Stellar.
> - **Build attestation (SEP-0055):** a signed public record that published source produced the deployed binary.
> - **Digital fingerprint (SHA-256):** a 64-character code that changes if the data changes.
> - **Stellar's testing network (Testnet):** a public practice network, not Mainnet.

## 1. What the contract does

The `valoris-evidence` contract is an append-only, administrator-authorized
registry for methane-flare screening evidence. Each record is keyed by a
`detection_id` (the report ID) and stores:

- a 32-byte commitment equal to `SHA-256(0x00 || evidence_hash)`;
- the registration timestamp; and
- the registration ledger number.

The contract interface has four entry points:

| Function | Purpose | Authorization |
|---|---|---|
| `__constructor(admin)` | Stores the administrator address at deployment. | Runs once at deploy. |
| `register_evidence(detection_id, evidence_hash)` | Stores one commitment for a detection ID. Rejects duplicate IDs, non-32-byte hashes, and detection IDs outside 1-64 characters. | Administrator only. |
| `verify_evidence(detection_id, expected_hash)` | Recomputes the commitment from `expected_hash` and compares it with the stored value. Returns `false` for unknown or malformed input instead of failing. | Permissionless. |
| `leaf_commitment(evidence_hash)` | Returns the commitment for a 32-byte hash without storing it. | Permissionless. |

Registration emits an `EvidenceRegistered` event containing the detection ID and
commitment. The current implementation supports single-leaf commitments only;
grouped (multi-leaf) proofs are future work.

The backend anchor client calls `register_evidence` with the report ID and the
screening hash. The contract stores the leaf commitment, not the raw screening
hash, and `verify_evidence` recomputes the leaf from the supplied hash before
comparing.

## 2. Live Testnet deployment

| Field | Value |
|---|---|
| Network | Stellar Testnet |
| Contract ID | `CAHKR2NWLYLUQZOQDAIKK5EPLCIAIOHGV5T5UDNILRHGMWNPF5C272PE` |
| Current release | `v1.0.1` |
| Build attestation (SHA-256 of the optimized WASM) | `02762a3d845b9192bd47637db72d8a5693ecf5e471c0727ac7aef3830c7b2f91` |

Recorded on the Stellar testing network under contract
`CAHKR2NWLYLUQZOQDAIKK5EPLCIAIOHGV5T5UDNILRHGMWNPF5C272PE`; a matching build
attestation is published with release `v1.0.1`.

Release `v1.0.0` was the initial SEP-0055 attestation and was superseded by
`v1.0.1` after dependency updates. The attestation hash identifies a release
provenance record; it is not an on-chain transaction hash.

This is a Testnet record. It is not a Mainnet deployment, a paid security audit,
a verified carbon credit, or a legal attestation.

## 3. SEP-0055 build and release pipeline

SEP-0055 is the Stellar standard for contract source verification: it lets a
reviewer rebuild a deployed contract from public source and compare the result.

Two GitHub Actions workflows implement the process:

- **`.github/workflows/contracts.yml`** runs when the `contracts/` directory
  changes, on pull requests, and on manual dispatch. It pins Rust 1.92.0 and
  targets `wasm32v1-none`, installs Stellar CLI 30.0.1, and runs `cargo fmt`,
  `cargo clippy --all-features`, `cargo test`, and `stellar contract build`.
- **`.github/workflows/release.yml`** runs on `v*` tags and manual dispatch. It
  builds the optimized contract file with
  `--meta source_repo=github:<repository>`, generates a GitHub build attestation
  with `actions/attest-build-provenance`, creates a GitHub Release, and uploads
  the optimized WASM as a release asset.

The pinned toolchain matters: it keeps the build reproducible instead of
depending on whatever compiler happens to be installed.

### How a reviewer verifies the record

1. Download `valoris_evidence.wasm` from the `v1.0.1` GitHub Release.
2. Compute its SHA-256 digest and compare it with
   `02762a3d845b9192bd47637db72d8a5693ecf5e471c0727ac7aef3830c7b2f91`:

   ```bash
   sha256sum valoris_evidence.wasm
   ```

3. Verify the GitHub build attestation:

   ```bash
   gh attestation verify valoris_evidence.wasm --repo <owner>/<repository>
   ```

4. Check out the release tag, rebuild with the pinned toolchain, and compare the
   resulting digest with the release asset.

## 4. How to verify a screening on-chain

The backend anchor client runs the equivalent of:

```bash
stellar contract invoke \
  --id CAHKR2NWLYLUQZOQDAIKK5EPLCIAIOHGV5T5UDNILRHGMWNPF5C272PE \
  --source <admin-identity> \
  --network testnet \
  -- register_evidence \
  --detection_id <report-id> \
  --evidence_hash <screening-hash>
```

Anyone can verify a stored screening:

```bash
stellar contract invoke \
  --id CAHKR2NWLYLUQZOQDAIKK5EPLCIAIOHGV5T5UDNILRHGMWNPF5C272PE \
  --source <any-funded-testnet-identity> \
  --network testnet \
  -- verify_evidence \
  --detection_id <report-id> \
  --expected_hash <screening-hash>
```

A `true` result means the stored commitment equals
`SHA-256(0x00 || screening-hash)`. The backend exposes the same check through
`/api/v1/evidence/verify/{screening_hash}`.

## 5. Current limits and audit position

- **Testnet only.** Testnet can be reset and carries no real-value guarantee.
  Mainnet deployment is post-audit work.
- **Single-leaf commitments.** The contract stores one commitment per screening.
  Grouped multi-leaf proofs are not implemented.
- **Administrator-authorized writes.** Only the configured administrator can
  register evidence. Key management is an operational responsibility; the
  contract does not provide multisig or rotation logic.
- **No paid external audit.** The current security evidence is internal review
  plus automated scans (`bandit`, `pip-audit`, `npm audit`, `cargo audit`). A
  build attestation proves provenance, not security.
- **Displayed leaf caveat.** The PDF and workbook `Summary` derive the displayed
  "On-Chain Leaf Hash" from the report SHA-256, while the anchor service registers
  the screening hash. For on-chain verification, use the screening hash, not the
  displayed leaf. This is a known display limitation.
- **Not a carbon credit.** The record proves that a specific screening hash was
  registered. It does not verify emissions reductions, issue credits, or
  guarantee project performance.

## 6. SAC integration and migration path

The Evidence Registry does not issue carbon credits. If SCF-funded work adds
credit issuance, the plan is to represent credits as Stellar Assets through the
Stellar Asset Contract (SAC), Stellar's standard token contract. The evidence
registry would remain the provenance layer: a credit would reference the
screening commitment rather than replace it. No SAC deployment, credit issuance,
or trading exists today.

Migration from Testnet to Mainnet is planned only after a paid external audit:

1. Freeze the audited contract interface and record the audit commit.
2. Build and attest the Mainnet WASM with the same SEP-0055 workflow; publish a
   new release tag and contract ID.
3. Configure a production administrator identity with documented key management
   and least-privilege access.
4. Rehearse register/verify on Testnet, then deploy to Mainnet and anchor a
   canary commitment.
5. Keep Testnet records as pre-award evidence; do not imply they migrate
   on-chain. Historical commitments can be re-registered on Mainnet only with a
   documented mapping and user consent.

Mainnet deployment is out of scope until the audit closes.

## 7. How to audit this document

- Contract source and unit tests: `contracts/valoris-evidence/src/lib.rs`,
  `contracts/valoris-evidence/src/test.rs`.
- Build and release workflows: `.github/workflows/contracts.yml`,
  `.github/workflows/release.yml`.
- Backend anchor command: `backend/src/odrm/evidence/anchor.py`.
- End-to-end anchor behavior and public artifacts:
  `backend/tests/integration/test_audit_trail.py`.
- Evidence verification API: `backend/tests/evidence/test_evidence_api.py`.
- Pre-award gate status and attestation record: `docs/SCF_MILESTONE_PLAN.md`.
