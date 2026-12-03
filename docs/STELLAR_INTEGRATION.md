# Stellar Integration & SEP-0055 Compliance

This document outlines the integration of the Valoris Copilot with the Stellar Soroban network, specifically focusing on the `valoris-evidence` smart contract and its compliance with SEP-0055 (Contract Source Verification).

## 1. Architecture Overview
The `valoris-evidence` contract provides an append-only, permissioned registry for methane flare detection evidence. It uses a Merkle-tree-based commitment scheme to anchor backend screening results on-chain, ensuring data immutability and auditability.

## 2. CI/CD & SEP-0055 Compliance
To ensure the deployed contract matches the published source code, we adhere strictly to the SEP-0055 standard.

### Pipeline Configuration
- **Workflow File:** `.github/workflows/contracts.yml`
- **Trigger:** Runs on pushes to `main` affecting the `contracts/` directory, pull requests, and manual dispatch.
- **Permissions:** The workflow is granted `id-token: write`, `contents: write`, and `attestations: write` to support GitHub's artifact attestation and release generation.

### Build Process
1. **Toolchain Pinning:** The build uses **Rust 1.92.0** targeting `wasm32v1-none`. This specific version is pinned to satisfy Soroban SDK 30.0.0 requirements while avoiding known WASM compilation bugs in adjacent Rust releases.
2. **CLI Installation:** The official `stellar/stellar-cli@v30.0.1` GitHub Action is used to install the CLI, ensuring the build environment exactly matches the SDF's recommended tooling.
3. **Verification Steps:** Every build automatically runs `cargo fmt`, `cargo clippy --all-features`, `cargo test`, and `stellar contract build`.

## 3. Interim Audit Position
Currently, the contract is deployed to the Stellar Testnet. The CI pipeline guarantees that the WASM binary produced by the pipeline is bit-for-bit reproducible from the source code in the `main` branch. 

For the upcoming Mainnet deployment, the pipeline will be extended to automatically generate a GitHub Release containing the optimized WASM binary and its corresponding cryptographic attestation, fulfilling the final requirements of SEP-0055 for public source verification.