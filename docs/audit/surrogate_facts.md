# Surrogate and Evidence Audit: Verified Facts

Audit date: 2026-12-07
Repository: `odrm-copilot`
HEAD: `e365a91c5ff769d30a8f552723c209770729f750` (`docs: remove stale HANDOFF.md`)
Scope: read-only inspection of committed source, ignored local artifacts already present in the workspace, and inference-only model evaluation. No training was run in the repository. Dataset regeneration and model evaluation used temporary directories only. No source, test, model, or configuration file was modified.

## Method and evidence rules

- Every factual statement below is supported by a file and line range, a command output, or a commit SHA.
- Generated data and model evaluation were done in `%TEMP%` via the committed Python environment.
- Existing ignored artifacts (`data/odrm_dataset.parquet`, `data/benchmark_10k.parquet`, `data/processed/odrm/v1/_manifest.json`) were read, not regenerated in place.
- External GitHub Release, GitHub attestation, and Stellar Testnet state were not fetched. Claims requiring those sources are marked unverifiable.
- `"NOT FOUND"` means the fact was searched for in the repository and absent; it is not proof that the fact is false.

## Top five verified facts

1. **The 500-row dataset is exactly reproducible from the committed generator.** With seed 7, `scripts/generate_odrm_data.py` produced SHA-256 `98e1a5a0e7e4baf07cccc5bdd3fa65b0af241474ed2e0102ce3e4bf4bcc157b2`, matching `data/odrm_dataset.parquet`, `benchmark/data/odrm_sample_500.parquet`, and the manifest.
2. **The published baseline metrics are exactly reproducible.** `python -m benchmark.train_baseline --data data/benchmark_10k.parquet` regenerated `benchmark/artifacts/metrics.json` byte-for-byte in value: ch4 R2 `0.9779032645687687`, syngas R2 `0.9795476939571206`.
3. **The committed surrogate models were trained on the 10,000-row dataset, not the committed 500-row sample.** Inference-only evaluation on the 10k stratified 80/20 split (`random_state=7`) reproduced both stored test metrics exactly (`delta_r2=0.0`, `delta_rmse=0.0`).
4. **The on-chain contract stores one leaf commitment per report, not a batch Merkle root.** The anchor service passes `record.screening_hash`; the contract computes `SHA-256(0x00 || screening_hash)`. Off-chain evidence batches can contain up to 100 leaves and have a multi-leaf Merkle root, but that root is not anchored.
5. **The evidence API's `verified` flag is only internal-consistency verification.** `EvidenceService.verify` rebuilds the root from the current database leaves and validates the proof against that recomputed root. It does not compare the result to the stored `EvidenceBatch.merkle_root` or query Soroban. The batch CSV export does compare against the stored root, so the API and export do not have equivalent assurance.

## Dataset facts

| Artifact | Rows | SHA-256 | Git status |
|---|---:|---|---|
| `data/odrm_dataset.parquet` | 500 | `98e1a5a0e7e4baf07cccc5bdd3fa65b0af241474ed2e0102ce3e4bf4bcc157b2` | Ignored, not tracked (`.gitignore:30-31`) |
| `benchmark/data/odrm_sample_500.parquet` | 500 | Same hash as above | Tracked at HEAD |
| `data/benchmark_10k.parquet` | 10,000 | `65f9ab45c3641747d980f9641145a2a6665a6e73e432c628f24bb038586b69c5` | Ignored, not tracked |
| `benchmark/data/MANIFEST.json` 10k entry | 10,000 | Same hash as above | Tracked at HEAD |

- `benchmark/data/MANIFEST.json:24` states the 500-row sample is generated with `generate_odrm_frame(n=500, seed=7)` and is **not** the first 500 rows of the 10k dataset, because Latin-hypercube strata depend on `n`.
- 500-row profile: 500 unique `run_id`; all rows `quality_flag=valid`; all rows `source=synthetic`.
- 500-row `carbon_risk_class`: moderate 235, low 173, none 72, high 20.
- 500-row catalyst counts: Ni/Al2O3 196, none 83, Ni-MgO 81, other 55, Rh 49, Pt 36.
- 500-row processed nulls: `n2_dilution_mol_pct` 183, `catalyst_loading_wt_pct` 83.
- 500-row observed ranges: temperature `500.625-999.198`, pressure `1.00136-29.8179`, `ch4_o2_ratio` `1.40058-2.49983`, `co2_ch4_ratio` `0.05277-1.49882`, `h2o_ch4_ratio` `0.001047-0.99961`.
- 500-row outputs: `ch4_conversion` max `0.95`; syngas max `3.6`.
- 10k observed maxima/minima: temperature max `999.98`; `co2_ch4_ratio` min `0.0500`; `n2_dilution_mol_pct` nulls `4011/10000`; `catalyst_loading_wt_pct` nulls `1407` (equal to `none` catalyst count).
- `backend/src/odrm/data/schema.py` bounds: temperature `(500,1000)`, pressure `(1,30)`, `ch4_o2_ratio` `(1.4,2.5)`, `co2_ch4_ratio` `(0,1.5)`, `h2o_ch4_ratio` `(0,1.5)`, GHSV `(1000,100000)`, N2 dilution `(0,50)`, `ch4_conversion` `(0,1)`, syngas `(0,8)`.
- The generator starts `co2_ch4_ratio` near `0.05`, so the schema lower bound `0.0` is not exercised by either sample.

## Dataset determinism

Command shape (run in a temp directory):

```powershell
.\.venv\Scripts\python.exe scripts\generate_odrm_data.py `
  --n 500 --seed 7 `
  --out-dir <temp>\v1 `
  --compat-path <temp>\odrm_dataset.parquet
```

- Output content-addressed file and compatibility copy both hashed to `98e1a5...157b2`.
- The tracked sample, ignored compatibility file, and manifest entry share that hash.
- `docs/BENCHMARK_REPRODUCTION.md:23-29` specifies `--created-at-base 2026-01-01T00:00:00Z`; changing that base changes the hash because `created_at` is part of the record.
- `docs/BENCHMARK_REPRODUCTION.md:34-40` expects validation `{"total": 500, "valid": 500, "invalid": 0, "errors": []}`; the checked sample validated with 500 valid rows.

## Benchmark facts

`benchmark/train_baseline.py` declares:

- `SAMPLE_R2_THRESHOLD = 0.90`
- `FULL_R2_THRESHOLD = 0.95`
- `TEST_SIZE = 0.2`
- `FULL_DATASET_MIN_ROWS = 2000`

`benchmark/artifacts/metrics.json` (reproduced exactly):

| Target | R2 | RMSE |
|---|---:|---:|
| `ch4_conversion` | `0.9779032645687687` | `0.039791509910090686` |
| `syngas_yield_mol_per_mol_ch4` | `0.9795476939571206` | `0.1361049423334774` |

- Split: seed 42, n_train 8000, n_test 2000.
- XGBoost version recorded: `3.2.0`.
- `docs/BENCHMARK_REPRODUCTION.md:55-60` distinguishes the 500-row CI gate (R2 >= 0.90) from the 10k acceptance gate (R2 >= 0.95) and says they must not be compared.

## Committed model facts

| Target | Model version | Train R2 | Test R2 | Test RMSE | Test MAE |
|---|---|---:|---:|---:|---:|
| `ch4_conversion` | `v1-20261104T120949Z` | `0.9987363570027717` | `0.9887250064821613` | `0.028544091445507548` | `0.019066713043947955` |
| `syngas_yield_mol_per_mol_ch4` | `v1-20261104T121024Z` | `0.9985777807543977` | `0.9887733136737432` | `0.10002386146565787` | `0.06785395149819676` |

Both metadata files specify:

- `n_estimators=400`, `max_depth=8`, `learning_rate=0.03`, `subsample=0.7`, `colsample_bytree=1.0`, `min_child_weight=5`.
- 14 features: 8 numeric plus 6 catalyst one-hot features (`backend/src/odrm/ml/features.py`).
- Metadata `git_sha = 08a3be81e2507ae10d7edbdb39a2466be2093f3d`.
- Model files are tracked at HEAD despite `.gitignore:31` because of the `!models/odrm/**/*.joblib` exception.

## Model provenance evaluation

Inference-only evaluation used the stored `.joblib` models and the same preprocessing path.

| Dataset/split | Target | R2 | RMSE | MAE |
|---|---|---:|---:|---:|
| 10k, seed 7, 8000/2000 | `ch4_conversion` | `0.9887250064821613` | `0.028544091445507548` | `0.019066713043947955` |
| 10k, seed 7, 8000/2000 | syngas | `0.9887733136737432` | `0.10002386146565787` | `0.06785395149819676` |
| 500, seed 7, 400/100 | `ch4_conversion` | `0.9879304482073239` | `0.02854754735172152` | `0.01968298506515565` |
| 500, seed 7, 400/100 | syngas | `0.9906732864763756` | `0.09117845718780722` | `0.06301533231016263` |

- The 10k rows reproduce the metadata exactly, including zero delta on both R2 and RMSE.
- The 500-row metrics are close but not exact, so the models were not trained on the committed 500-row sample.
- Full-500 evaluation (no split) also differs: ch4 R2 `0.9892955559317476`, RMSE `0.027988751060909332`; syngas R2 `0.9902551600031345`, RMSE `0.09715434384902165`.
- The model metadata is therefore accurate for the 10k dataset and stale/misleading only if a reviewer assumes the committed sample is the training set.

## Provenance gaps

- The metadata `git_sha` (`08a3be8`) predates the model files. At `08a3be8`, `backend/src/odrm/ml/train.py` used a small search (`n_estimators` 50/100, `max_depth` 3/5, `learning_rate` 0.1/0.2, `n_iter=3`), which cannot produce the stored 400-tree, depth-8, learning-rate-0.03 models.
- Commit `8fef374` ("feat(ml): train ODRM surrogate v1") added the model files and expanded the training grid; the stored hyperparameters match that later grid.
- `git cat-file -e 08a3be8:data/odrm_dataset.parquet` fails: the dataset existed on disk but was not committed at that SHA. `_manifest.json` is not tracked at `08a3be8` or HEAD.
- `data/odrm_dataset.parquet`, `data/benchmark_10k.parquet`, and `data/processed/odrm/v1/_manifest.json` are ignored by `.gitignore:30-31,38`.
- Despite the provenance gap, the dataset hash and model metrics are independently reproducible, so the numeric claims are verifiable even though the exact training commit is not.

## Gate and evaluation facts

- `backend/src/odrm/ml/gates.py` sets `min_r2=0.95` for both targets; `max_rmse=0.03` for ch4 and `0.15` for syngas.
- ch4 passes the RMSE gate narrowly: `0.028544091445507548 < 0.03` (about 4.9% headroom).
- syngas passes with wider headroom: `0.10002386146565787 < 0.15`.
- Both targets are far above the R2 gate: about `0.9887` versus `0.95`.
- Relative to output ranges: ch4 RMSE is about 2.9% of the `[0,1]` range; syngas RMSE is about 1.25% of the `[0,8]` range.
- `backend/src/odrm/ml/dataset.py` filters only `quality_flag != "rejected"`, checks at least two rows per `carbon_risk_class`, and uses a stratified `train_test_split` with `random_state=7`. It does not group by source or run, so related synthetic rows can cross train/test.
- The 500-row `high` class has 20 rows, so its test partition is about 4 rows; 500-row metrics are high-variance.
- At `8fef374`, gate handling changed: earlier code iterated all `GATES` and raised on a missing target; later code iterates only supplied `metrics`, silently skipping a target absent from `GATES`. This weakens enforcement if a caller omits a target.

## Synthetic-data interpretation

- All 500 rows and the generator path are marked `source=synthetic`.
- The generator builds outputs from deterministic algebraic relationships plus noise. High R2 therefore measures how well the surrogate learns the generator, not how well it predicts a real reactor.
- The benchmark and surrogate metrics should be reported as synthetic-generator performance. No real-reactor validation was found in the repository, consistent with `README.md:124` and `README.md:149`.
- `README.md:149` and `README.md:227` say the trained production models remain under commercial terms, but the model `.joblib` files are tracked in this repository under the root MIT `LICENSE`. No separate model license or terms file is tracked (`git ls-files` finds only `LICENSE`). This is a licensing/claim inconsistency unless the repository is not distributed or a separate agreement applies.

## Evidence and anchoring facts

- `backend/src/odrm/reporting/service.py:27` computes each report's `merkle_root` as `merkle_root([screening_hash])`, so a report root is always a single-leaf root. The workbook label "Merkle root (single-leaf commitment)" is accurate for this per-report value.
- `backend/src/odrm/evidence/models.py:12` sets `EVIDENCE_BATCH_MAX_LEAVES=100`; `repository.py:184-185` rebuilds the batch root and leaf count on each insert.
- `backend/src/odrm/evidence/service.py:83-90` defines leaf = `SHA256(0x00 || screening_hash)` and node = `SHA256(0x01 || left || right)`. Odd nodes are promoted unchanged (`service.py:98-99`).
- `backend/src/odrm/evidence/anchor_service.py:32` passes `record.screening_hash`, not the batch root, to the Soroban client.
- `contracts/valoris-evidence/src/lib.rs` and `docs/STELLAR_INTEGRATION.md:20` confirm the contract stores `SHA-256(0x00 || evidence_hash)`. For a 1-leaf batch that equals the batch root; for a multi-leaf batch it does not.
- `backend/src/odrm/evidence/anchor.py:97-100` extracts the transaction hash from CLI stdout. There is no read-back, confirmation check, or on-chain `verify_evidence` call. A report marked `anchored` therefore means the CLI reported a transaction hash, not that the ledger was queried and confirmed.
- `EvidenceBatch.anchor_status` is initialized to `"pending"` (`repository.py:159`) and no code updates it. Batch-level anchoring is not implemented. `backend/tests/evidence/test_merkle_service.py:234-248` is named `test_batch_anchoring_status_transitions` but only asserts that the status is `"pending"`.
- `EvidenceService.verify` (`service.py:189-236`) rebuilds the proof and root from current leaves. It does not compare `record.batch.merkle_root` or `record.batch.leaf_count` to stored values and does not query the contract. If all leaves are modified consistently, the proof still verifies.
- `scripts/export_evidence_for_excel.py:195-238` performs the stronger check described in `docs/REGULATORY_WORKBOOK.md:245-255`: it validates the proof against the stored batch root and stored leaf count. The API does not provide equivalent stored-root assurance.
- The workbook `Summary` obtains its displayed leaf from `record.sha256`, not the screening hash (`backend/src/odrm/reporting/workbook.py:46`), while the anchor registers the screening hash. `docs/REGULATORY_WORKBOOK.md:87-96` documents this display caveat.
- `scripts/export_evidence_for_excel.py:61` still says `"anchor_tx is blank until Stellar anchoring is implemented in D5."`; `docs/REGULATORY_WORKBOOK.md:233-238` correctly calls that note stale and explains that the batch export does not join the report table's transaction hash.

## Release and attestation facts

- Tags exist locally: `v1.0-benchmark`, `v1.0.0`, `v1.0.1`.
- `v1.0.0` points to `58a4b7e` (`ci: simplify release workflow to fix dispatch error`).
- `v1.0.1` points to `5fed8ad` (`feat: complete Sprint 12 ... final testnet redeploy to CBARVWQJ`), dated 2026-12-04 17:45:20 +0100.
- At `v1.0.1`, `CONTRACT_ID` is `CBARVWQJGOUIUAR5MYTSBJARV3VIQF5FPXGTHF73BM5XPOF24IIOSXXH`.
- At HEAD (`e365a91`), `CONTRACT_ID` is `CAHKR2NWLYLUQZOQDAIKK5EPLCIAIOHGV5T5UDNILRHGMWNPF5C272PE`.
- Commit `04f830d` (2026-12-05, after the `v1.0.1` tag) changed the contract ID from `CBAR...` to `CAHK...` and changed the docs from saying `v1.0.0` to saying `v1.0.1`, while retaining the same attestation hash `02762a3d845b9192bd47637db72d8a5693ecf5e471c0727ac7aef3830c7b2f91`.
- `v1.0.1` contains docs that still say the attestation belongs to `v1.0.0` (`git show v1.0.1:docs/SCF_MILESTONE_PLAN.md:65`; `git show v1.0.1:docs/STRATEGY.md` around the `v1.0.0` paragraph).
- Therefore the current README claim that `v1.0.1` "carries a matching build attestation" for `CAHK...` is not supported by the tag contents. The tag predates the contract-ID change and names `CBAR...`.
- The same attestation hash is attributed to `v1.0.0` in the `v1.0.1` tree and to `v1.0.1` at HEAD. A shared hash is possible if the WASM bytes are unchanged, but the contract-ID change and release-label change are not documented as a re-attestation.
- `.github/workflows/release.yml` builds and attests `valoris_evidence.wasm` on tag push and uploads the WASM to a GitHub Release. No WASM or attestation file is committed in the tag tree (`git ls-tree -r v1.0.1` finds only the workflow).
- The attestation hash, GitHub Release asset, and current Testnet contract state cannot be verified offline.

## Toolchain and verification

- Python: `>=3.11,<3.13` (`pyproject.toml`).
- Pins include fastapi `0.162.0`, pandas `3.1.0`, xgboost `3.2.0`, scikit-learn `1.9.1`, ruff `0.17.3`, mypy `2.4.1`, pytest `9.2.0`.
- `pytest -q --no-header`: 723 passed in 37.49s.
- `ruff check backend scripts benchmark`: All checks passed.
- `mypy`: Success, no issues in 80 source files.
- Tests do not validate real Stellar transactions; they use local/stubbed anchoring paths.

## Unverifiable from this repository

- Existence, contents, and attestation of the GitHub Release assets for `v1.0.1` and `v1.0-benchmark`.
- Whether the local tag refs match the remote tags (tags could have been moved).
- Whether `CAHK...` is deployed on Stellar Testnet, and whether any specific transaction hash exists or is confirmed.
- Whether the attestation hash `02762a...` corresponds to the `CAHK...` deployment.
- Any paid external audit or signed partnership.
- Runtime behavior of the deployed Vercel/Render/Neon services.
