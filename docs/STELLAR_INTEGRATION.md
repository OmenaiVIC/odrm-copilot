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
| Contract ID used by current source | `CAHKR2NWLYLUQZOQDAIKK5EPLCIAIOHGV5T5UDNILRHGMWNPF5C272PE` |
| Deployed WASM SHA-256 | `02762a3d845b9192bd47637db72d8a5693ecf5e471c0727ac7aef3830c7b2f91` |
| Attested release asset | `v1.0.1` (`valoris_evidence.wasm`, SHA-256 `02762a3d...b2f91`) |
| `v1.0.1` source deployment | `CBARVWQJGOUIUAR5MYTSBJARV3VIQF5FPXGTHF73BM5XPOF24IIOSXXH` (WASM SHA-256 `f8e537ec25ca5f724708f8e20b6aa6ff0a722ec764650561138af851208d93e7`) |

The current source targets `CAHK...`, whose deployed WASM matches the attested
`v1.0.0`/`v1.0.1` release artifact. Release `v1.0.0` was the initial SEP-0055
attestation and was superseded by `v1.0.1` after dependency updates. The
attestation hash identifies a release provenance record; it is not an on-chain
transaction hash.

### Known provenance gap

SEP-0055 binds a GitHub Release artifact to the source revision that produced
it; it does not bind that artifact to a deployed contract address. At this
writing the `v1.0.1` source tag deploys `CBAR...` (WASM `f8e5...`), while current
`main` and the backend anchor client use `CAHK...` (WASM `02762...`, matching the
attested release asset). `CAHK...` has no release tag that points to it, and
`CBAR...` stores no `source_repo` metadata. A reviewer can therefore attest the
WASM artifact but cannot yet trace the current deployment address to a tagged
source revision through SEP-0055 alone.

The remediation is a fresh `v1.0.2` release built from the Tranche 1 commit,
with `--meta source_repo=github:OmenaiVIC/odrm-copilot`, followed by a deployment
whose `source_repo` and WASM hash match that release. Until then, treat the
attestation as artifact provenance, not deployment provenance.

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
   resulting digest with the release asset. This confirms that the tag produced
   the artifact; it does not link that tag to the current `CAHK...` deployment.

## 4. How to verify a screening on-chain

Anchoring is disabled by default (`ODRM_SOROBAN_ANCHOR_ENABLED=false`), so
current reports are not registered on Stellar and display a local commitment.
The commands below show the behavior once an operator enables anchoring.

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
- **Displayed leaf.** The PDF and workbook show `Local Evidence Hash` before an
  anchor transaction exists and `On-Chain Leaf Hash (Stellar Testnet)` afterward.
  Both equal `SHA-256(0x00 || screening_hash)`, the contract's leaf formula, and
  match what `register_evidence` stores. The report SHA-256 digest is a separate
  payload fingerprint and is not the commitment. Verify with
  `verify_evidence(report_id, screening_hash)`, not with the displayed leaf.
- **No current on-chain records.** Because anchoring is disabled by default, a
  default deployment makes no new registrations. Historical Testnet records may
  exist from earlier runs and should be checked individually in Stellar Expert.
- **Artifact, not deployment, provenance.** The `v1.0.1` SEP-0055 attestation
  covers the WASM artifact; its source tag points to `CBAR...`, not the current
  `CAHK...` deployment. See the provenance-gap section above.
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

## 7. Anchoring enablement roadmap

Enabling anchoring is an operational change, not a code flag alone. The intended
sequence is:

1. **Ship the CLI.** Install a pinned `stellar` CLI in the backend runtime image;
   the current `backend/Dockerfile` has no `stellar` binary, so invocations fail
   with `FileNotFoundError` today.
2. **Provision the admin identity.** Provide the `odrm-d5-deployer` (or a
   successor) secret key through Render secrets or a secret file. The identity
   must be the contract administrator and hold enough Testnet XLM for fees.
3. **Confirm authorization.** Verify that the funded identity is the admin stored
   on `CAHK...`; the previous investigation could not read that storage with the
   installed CLI, so this is a required pre-enablement check.
4. **Enable in a controlled environment.** Set `ODRM_SOROBAN_ANCHOR_ENABLED=true`
   for a staging or canary deployment, generate one report, and confirm the
   anchor transaction, contract event, PDF link, and workbook leaf.
5. **Rehearse failure paths.** Confirm timeout, duplicate, and CLI-error handling
   leaves the report in `pending`/`failed` rather than claiming an anchor.
6. **Tranche 1 rollout.** Enable for the Tranche 1 cohort only after the fresh
   `v1.0.2` release and matching deployment close the provenance gap. Mainnet
   remains post-audit work.
7. **No retroactive claims.** Do not present existing local fingerprints as
   on-chain proofs and do not imply prior Testnet records migrate on-chain.
   Historical commitments can be re-registered only with a documented mapping
   and user consent.

## 8. How to audit this document

- Contract source and unit tests: `contracts/valoris-evidence/src/lib.rs`,
  `contracts/valoris-evidence/src/test.rs`.
- Build and release workflows: `.github/workflows/contracts.yml`,
  `.github/workflows/release.yml`.
- Backend anchor command: `backend/src/odrm/evidence/anchor.py`.
- End-to-end anchor behavior and public artifacts:
  `backend/tests/integration/test_audit_trail.py`.
- Evidence verification API: `backend/tests/evidence/test_evidence_api.py`.
- Pre-award gate status and attestation record: `docs/SCF_MILESTONE_PLAN.md`.
