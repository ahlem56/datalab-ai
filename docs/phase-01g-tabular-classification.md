# Phase 1G — Tabular Classification Engine

Implementation and 32-point report, 15 December 2026. The explicit Phase 1G request controls this increment. V2 is product reference, not authorization to implement the remaining engines, cloud or deployment. Historical phase documents retain their original results.

## 1. Initial architecture audit

Read the actual `DataLab_AI_Cahier_des_charges_V2_FR.docx`, Phase 1F/F.1 reports, engine guide, contracts, registries, lifecycle, classification metrics, archive validators and project persistence. Git contains prior uncommitted B–F.1 work; it was preserved. Baseline: **73/73 native tests pass** before changes. Reusable infrastructure: typed Engine Registry, Algorithm Catalog, shared three-model capacity, framework-free ownership/leases, OperationController, operation lock, classification metrics, Autosave, Dexie, common artifacts and bounded ZIP handling. The previous workspace/dataset/history records were image-specific. No image Files or neural epochs were repurposed as CSV rows or classical iterations.

The written pre-change plan is [phase-01g-plan.md](phase-01g-plan.md).

## 2. Technology and dependency decisions

No new package was installed or upgraded. Existing pinned TF.js, MobileNet, Dexie and fflate versions remain; classical algorithms have no TF.js dependency. Engine, solver, preprocessing and tabular serialization versions are **1.0.0**.

| Candidate | Audit / decision |
| --- | --- |
| [Papa Parse](https://github.com/mholt/PapaParse) | MIT, browser/Worker/streaming parser, active upstream; mature alternative. Not installed: the bounded strict importer needs a deliberately small supported grammar and explicit failure semantics. Internal parser carries its own correctness obligations; not claimed equivalent to every Papa option. |
| [ml.js Logistic Regression](https://github.com/mljs/logistic-regression) | MIT classical JS candidate. Not installed: a small stable multinomial solver gives explicit probability semantics, operation limits, deterministic initialization and the same portable JSON structure. No claim that an internal solver has third-party library maturity. |
| Tree/forest libraries | V2 candidates were optional after PoC. Internal bounded CART plus bootstrap/random-subspace composition avoids a second serialization/runtime dependency and provides exact cancellation/resource semantics. Independent Gini/reference tests, seeded tests and browser portability checks are required. |
| Numerical processing | Typed Float64 matrices, Int32 targets; train-only imputation/encoding/scaling. No general-purpose matrix dependency. |
| Background computation | Browser module Worker for actual fitting; owned train/validation buffer copies transferred. CSV exploration/preparation remain bounded main-thread operations, measured separately. |

Security: no remote dataset requests, executable model deserialization or archive-script execution. No new dependency supply-chain/bundle cost. The production training Worker is about **9.31 kB** in this build. Parser/solver maintenance belongs to this repository; limits and tests are not a blanket security certification.

## 3. Implementation milestones completed

G.1 CSV/exploration and G.2 split/preprocessing passed first. G.3 Logistic Regression then passed analytical gradients, binary/multiclass learning, full browser CSV → Worker → evaluation → project reload → ZIP → standalone prediction before tree implementation started. G.4 added independently tested CART/forest and registered them only after their tests passed. G.5–G.7 add comparisons, structured Playground, persistent projects, failures, benchmarks and production export acceptance. No partially implemented algorithm is listed as operational.

## 4. New and modified files

New engine files under `src/ml/engines/tabular-classification/`: `types.ts`, `csv.ts`, `preparation.ts`, `preprocessingValidation.ts`, `solver.ts`, `trees.ts`, `execution.ts`, `training.worker.ts`, `evaluation.ts`, `artifact.ts`, `standalone.ts`, `engine.ts`.

New project adapters: `src/projects/tabularRepository.ts`, `tabularWorkspace.ts`; UI: `src/features/tabular/TabularStudio.tsx`. Modified: application routing, My Projects, central workspace/repository task dispatch, IndexedDB schema, engine registration/catalog and diagnostic project text. New tests/fixtures: `scripts/tabular.test.mjs`, `tabular-fixtures.mjs`, four tabular browser workflow modules, Iris/mixed CSVs and attribution. Browser harness, npm scripts, ESLint browser globals and migration/status assertions updated. Documentation includes this report, manual guide, plan, evidence, README, roadmap and engine guide. Earlier working tree edits were not committed, reset or published.

## 5. Final engine architecture

The existing typed registry now maps Image and Tabular Classification to concrete engines; Regression, Text Classification and Clustering remain unavailable. The tabular engine composes real dataset/training/evaluation/prediction/serialization/disposal operations, with iterations/trees/stages, scores, persistence and standalone export. Camera/image input, neural epochs/batches/checkpoints and unsupported feature importance are false. The Algorithm Catalog advertises each of the three implemented classifiers separately.

Raw CSV/parsed rows, editable preparation configuration, immutable snapshots, prepared partitions, narrow fitting input, runtime model and serialized artifact have separate contracts. `TabularFitInput` contains train and validation, never reserved test data. Only the outer evaluator owns test access. The React interface orchestrates services rather than implementing ML.

## 6. Supported CSV formats and limitations

UTF-8 with optional BOM; comma, semicolon or tab; explicit delimiter/decimal overrides; quoted fields, escaped quotes, embedded line breaks, Windows/Unix endings, text, numbers and empty cells. A character-state parser replaces naive splitting. Ambiguous auto-detection requires an explicit choice. Duplicate/empty headers, inconsistent field counts, unterminated quotes, binary/null data, unsupported encoding, missing numerical-looking headers and size/count limits fail before replacing a committed source. General CSV semantics cannot prove that an arbitrary textual first record really is a header; the supported contract requires headers.

Decimal parsing is explicit, without thousands separators or dynamic date conversion. Input limits: **10,000,000 bytes**, **10,000 data rows**, **50 raw columns**. Empty physical records are ignored. Non-UTF-8 files must be resaved as UTF-8.

## 7. Dataset exploration capabilities

Filename, row/column counts, 25-row paginated preview, inferred numerical/categorical/boolean/unsupported types, missing/unique counts, exact duplicates, numerical min/max/mean/median, bounded top categorical distributions and warnings. Identifiers/dates/free text are flagged rather than selected automatically. Explicit type overrides remain editable. No full-dataset DOM rendering or claim of universal semantic leakage detection.

## 8. Feature and target selection

One categorical target, one or more distinct selected features, target excluded from inputs. Numerical/ambiguous target codes require explicit categorical confirmation. Target labels are trimmed, lexically ordered and frozen; 2–20 classes. At least three independent groups/class are needed to cover train/validation/test; this does not guarantee adequate data. Unsupported feature types, invalid indices, target/group misuse and infeasible class coverage produce errors. Constant/high-cardinality/identifier/post-outcome features and imbalance are reported for human review.

## 9. Cleaning and preprocessing implementation

Original CSV and parsed rows are preserved. Configuration explicitly controls exact-duplicate removal, missing-target exclusion, row-index exclusion, selected/excluded columns, type overrides and grouping. Affected counts and errors are shown. Resetting row cleaning restores original observations; excluded columns can be selected again. Contradictory labels for identical selected feature rows block preparation; there is no automatic label resolution.

Numerical missing values use training mean or median. Standard scaling uses population standard deviation of imputed training values; min-max uses training extrema; constant scales become 1. Scaling can be none, particularly for trees. Categorical missing values have a dedicated empty category; stable train-only one-hot vocabularies reserve a distinct unknown slot. Unknown categories either warn/use that slot or reject. Fitted state stores ordered schema, imputation/scale/extrema, categories, encoded order, decimal convention, unknown policy, target labels and training snapshot identity.

## 10. Data leakage protections

Cleaning precedes deterministic seeded stratification. Exact duplicates, canonical identical feature rows and explicit entity groups form connected components; no such group crosses partitions. Desired ratios are 70/15/15, seed 42. Whole groups and class coverage take priority over exact rounding; infeasible assignments fail explicitly. Actual row-index assignments persist; restore never silently regenerates them.

Fit preprocessing on train only, then transform validation/test/new rows unchanged. Snapshot restoration verifies version, dataset hash/identity, configuration signature, fitted schema/labels, partition coverage, row identity, class coverage and group/duplicate separation. It does not refit preprocessing. Evaluation requires the model's matching frozen fitted state. Editable changes invalidate the current prepared state without rewriting historical mappings. Test consultations persist by dataset identity: subsequent model evaluations are conservatively marked exploratory even if preprocessing/splits changed.

## 11. Logistic Regression implementation

Multinomial linear softmax, including binary K=2; full-batch gradient descent minimizes mean cross-entropy plus `lambda/2 * ||W||²`, excluding intercepts from L2. Subtract maximum logit before exponentiation. Zero initialization makes repeated fits deterministic; the seed does not fabricate randomness here. Real iteration/objective history is recorded, convergence uses absolute objective change, nonfinite states fail. There are no artificial neural epochs or best-checkpoint claims. Scores are normalized softmax model probabilities and are explicitly uncalibrated.

The first-step analytical test independently expects weights `[-0.05, 0.05]`, zero intercepts and loss `log(2)` on a two-row binary fixture.

## 12. Decision Tree implementation

CART with exact sorted numerical thresholds and weighted Gini reduction; one-hot encoded categorical features. Bounds on depth, split size and both child sizes prevent uncontrolled growth. Gain ties use ascending feature/threshold order. Pure/unsplittable nodes become leaves. Actual nodes/leaves/depth/duration are recorded. No fictitious loss curve or unsupported importance scores. A four-row analytical fixture independently requires feature 0, threshold 1.5 and pure two-observation children.

## 13. Random Forest implementation

Seeded bootstrap sampling with replacement for each CART tree and random feature subspaces at splits (`sqrt` or all). Prediction averages leaf class-frequency distributions across trees. These are estimated uncalibrated class scores, not a claim of calibrated confidence or simple tree vote fractions. Real completed-tree progress is reported. Same seed/config/data reproduce the same structure; different seeds change the tested forest. Maximum 50 trees, depth 12 and 30,000 aggregate nodes; combined work budgets apply. Forest is not asserted to always outperform other classifiers.

## 14. Algorithm hyperparameters

| Algorithm | Defaults / validated bounds |
| --- | --- |
| Logistic | LR 0.1 (0.00001–1); iterations 500 (1–2,000); L2 0.001 (0–100); tolerance 1e-7 (0–0.1); deterministic zero initialization |
| CART | Depth 6 (1–12); min split 2 (2–1,000); min leaf 1 (1–1,000); Gini, deterministic ties |
| Forest | 20 trees (1–50), CART bounds, sqrt/all features per split, seed 42 (0–2,147,483,646) |
| Preparation | 70/15/15, seed 42, median, standard scaling, explicit unknown bucket by default |

Shared guards: at most 100 learned categories/feature, 256 encoded dimensions and 32 MiB per numerical matrix. Logistic work budget: rows × dimensions × classes × iterations ≤ 500 million. Tree work budget: rows × dimensions × depth × trees ≤ 80 million. These conservative combined guards can refuse a configuration that fits individual limits. Limits are centralized in `types.ts`/solver checks, not a guarantee for every hardware/configuration combination.

## 15. Worker and cancellation behavior

Training uses a module Worker. Only owned copies of train/validation arrays are transferred; source/project/test buffers remain intact. Messages carry an operation token; the coordinator/generation guards reject stale results. Completion/error/abort terminates the Worker and releases listeners and the shared operation lock. Browser cancellation terminates fitting promptly; native fallback yields at iteration/node/tree boundaries. Import/preparation are bounded operations that finish before project switching; they do not claim immediate Worker cancellation.

The browser recovery scenario observes actual Worker termination, retains an earlier model, injects an automatic-save failure, blocks switching while successful weights are unsaved, and explicitly retries saving them. No partial cancelled model enters the runtime registry.

## 16. Training and experiment lifecycle

Reuse OperationController, mlOperations, shared model leases/capacity and framework-free shared experiment tracking. Each project independently retains run ID, project, immutable snapshot/fitted state, algorithm/configuration, actual duration/history, validation, model/save references, statistics and later evaluations. The shared tracking facade receives actual task/algorithm/version/provenance/status; detailed tabular history remains in its typed store. History is capped at 30 runs/project; duplicate editable data to start another bounded history rather than silently evicting experiments.

Successful runs automatically save via ArtifactRepository and create a project link. Failure retains real metadata and available runtime weights with an explicit error/retry. Interrupted training reopens as failed history, not resumable epochs.

## 17. Evaluation results

Use shared accuracy, per-class precision/recall/F1/support, macro precision/recall/F1, weighted F1, confusion and optional probability log loss. Balanced accuracy equals macro recall. Zero-support/undefined-denominator conventions are explicit warnings from the common metric implementation. Small supports/imbalance need caution. Evaluate original reserved test rows with frozen parameters; do not refit, tune or select automatically on test. Error rows show selected inputs, actual/predicted classes and scores, with correctness/actual/predicted filters and a bounded display.

## 18. Majority-class baseline comparison

Majority class comes strictly from training labels, then is evaluated on the same held-out rows. Independent tests alter training frequencies and check the analytical baseline. Recommendations discuss insufficient support, imbalance, low minority recall, train/validation gaps and weak baseline-relative performance as hypotheses, not proven causal explanations.

## 19. Multiclass and binary acceptance results

Reference settings: seed 42, LR 0.1, 700 logistic iterations, L2 0.001, tolerance 1e-7; trees depth 6, min split 2, min leaf 1; browser forest 20 trees, sqrt features. Iris has 102/24/24 rows; synthetic mixed has 104/24/22. Each algorithm uses the same prepared snapshot per dataset.

| Dataset | Algorithm | Validation accuracy | Test accuracy | Test majority baseline |
| --- | --- | --- | --- | --- |
| UCI Iris, 150 real public records | Logistic | 91.67% | 100% (24/24) | 33.33% |
| UCI Iris | CART | 87.50% | 100% (24/24), exploratory | 33.33% |
| UCI Iris | Forest, 20 trees | 87.50% | 95.83% (23/24), exploratory | 33.33% |
| Authored synthetic mixed, 150 rows | Logistic | 87.50% | 86.36% (19/22) | 59.09% |
| Authored synthetic mixed | CART | 100% | 95.45% (21/22), exploratory | 59.09% |
| Authored synthetic mixed | Forest, 20 trees | 100% | 95.45% (21/22), exploratory | 59.09% |

The native forest reference uses 15 trees (not the browser's 20): Iris test 95.83%, macro F1 95.82%, baseline 33.33%, 165 nodes/90 leaves/depth 6. Do not interchange these configurations. The synthetic mixed fixture is not a real customer benchmark. Iris source/license/known errata and mixed provenance: [fixture attribution](../scripts/fixtures/TABULAR-DATASETS.md). UCI Bank Marketing is a licensed manual reference, not a claimed reproduced acceptance run.

## 20. Prediction Playground

Forms come from the selected model's frozen schema, not the current editable project. Numerical fields support frozen imputation, categorical/boolean selects show learned choices and missing/unknown behavior. Target and unexpected fields are refused. Predictions include class, all scores, latency, identity and range/unknown warnings. Exact ties choose the first frozen class. Imported models predict without CSV; their history is not silently attached as a new local test evaluation. Comparisons show configurations, snapshot identity, validation/test metrics, timing and size; different snapshot signatures trigger a warning.

## 21. Project persistence

Additive Dexie schema **4** adds only `tabularSources` (`id`, unique projectId), `tabularWorkspaces` (`id`, projectId), `tabularExperiments` (`id`, projectId). Original image/model/engine stores and schema declarations remain. Shared project headers/model links/application last-active pointer are reused. A native test creates an actual v3 image project, upgrades it and restores its original Blob bytes, class and capture group unchanged.

One original CSV Blob and parsed source per project; no raw-data copies per experiment. Workspace stores configuration, current snapshot/fitted state, training settings, tab, interruption marker and consultation ledger. Historical snapshots contain row references/fit/config, not redundant raw matrices. Matrices reconstruct deterministically from the matching source and frozen fitted state. Replacing/removing a source can make old test reconstruction unavailable while preserving old metrics/models.

Central workspace dispatch handles both tasks. Switching flushes saves, stops camera/operations, terminates training and clears loaded heads under the shared three-model limit. Tabular generation/project IDs reject stale imports/restores. Renaming, duplication and deletion use the common dashboard. Duplicates get independent source identity/editable configuration and no model/run/prepared state; deletion is transactional and retains standalone/shared weights. Revision conflicts never force overwrite. Autosave uses the existing serialized/debounced writer and truthful success timestamps. Dataset accounting includes original CSV plus parsed JSON bytes; browser quota can be smaller than application limits. Clearing image feature caches does not erase CSV or tabular models.

## 22. Model persistence

Common envelope **2.0.0**, engine-specific format `datalab-tabular-json` **1.0.0**, runtime `typescript-classifiers` **1.0.0**. Save coefficients/intercepts or bounded trees, fitted parameters, schemas, labels, config, real history, provenance and available aggregate evaluation. Validate versions, algorithm/runtime/preprocessing identity, file set/hash, dimensions, finite values, class mappings, tree depth/counts/structure and child class-count consistency before registry allocation. Unknown/raw model fields are refused. Imported scripts are never deserialized or executed. Imported copies are identified separately from originating local runs.

## 23. Export/import and standalone inference

Reuse common bounded archive extraction and SHA-256 checks. Files: manifest/checksums, model.json, preprocessing.json, input-schema.json, labels.json, training-history.json, evaluation.json, Model Card, README and example HTML/JS. Default export excludes raw CSV, private filenames and error rows; vocabularies and learned artifacts may still disclose sensitive information. ZIPs back up models, not full projects.

Every export regenerates trusted standalone source. Its source is a literal, not helper `toString()` fragments whose imported names could break under production minification. Independent tests compare missing/unknown inputs across all three algorithms. A separate **compiled production UI** test imports Iris, prepares/trains/predicts, clicks actual Export ZIP, serves that archive without DataLab/source modules and compares prediction scores. No source-import shortcut is used for that test.

## 24. Prediction equivalence results

Browser original → IndexedDB restore → ZIP import: maximum score difference **0**, frozen labels/predicted class equal, no retraining. All exported CART/forest examples on Iris and mixed data also have difference **0**. Production UI export/standalone difference **0**. Tolerance remains 0.001. These are fixture-specific checks, not a universal claim about every imported dataset/backend. Exact outputs are in the accompanying evidence files.

## 25. Benchmark results

Headless Chrome 158 on Windows, local TypeScript Worker; four selected features, 11 encoded dimensions, deterministic conflict-free mixed generator. LR 100 iterations; tree depth 6; forest 10 trees/depth 6; same preprocessing/split. Approximate observed times from the isolated browser run:

| Rows | Parse ms | Prepare ms | LR train ms | CART train ms | Forest train ms |
| --- | --- | --- | --- | --- | --- |
| 150 | 7.5 | 23.9 | 31.2 | 6.8 | 17.4 |
| 1,000 | 8.2 | 23.9 | 109.0 | 14.6 | 39.1 |
| 5,000 | 31.5 | 103.0 | 382.8 | 71.9 | 254.5 |
| 10,000 | 82.3 | 282.8 | 538.5 | 68.0 | 298.0 |

Benchmark inference timers isolate prediction on already transformed vectors; the Playground/UI benchmark includes transformation. Training time is Worker fitting plus validation, excluding Worker startup. Comparison inference uses actual prediction time, not evaluation/metric overhead. Benchmark evidence also records analysis, evaluation, single/repeated inference, serialization/restore/export/import, artifact/ZIP sizes, matrices, actual tree statistics, approximate browser heap and UI heartbeats while Workers train. Every benchmark portability difference is zero. Individual warm predictions can quantize to 0 under browser timer resolution; this means below timer resolution, not zero computation. Parsing/preparation briefly block the main thread (about 283 ms at this measured maximum); offloading them is a possible optimization, not a shipped claim. Four-feature tests do not certify the 50-column/256-dimension worst case or a physical reference device. Earlier failed concurrent browser runs were rerun in isolation; failed outputs are not success evidence.

## 26. Automated test results

**22 new tabular tests pass**, covering strict CSV/limits/types, explicit cleaning/conflicts, seeded grouping, train-only imputation/vocabulary, unknowns, analytical logistic gradient, binary/multiclass learning, deterministic CART/forest, cancellation, original-source persistence/CAS/quota, duplication/model links, malicious model shapes, baselines, v3 image-project migration self-contained portable inference prototype-named CSV fields and Worker transport exclusion/cleanup. No assertion treats finite predictions alone as proof of learning. Total native regression result: **95 passing tests**, including the previous 73.

## 27. Image engine regression results

All previous project/core/dataset/training/evaluation/inference/persistence/export/benchmark tests pass, with strict core type checks. Database expectations advance 3→4 (native Dexie 30→40); availability expectations advance one→two engines and one→four implemented algorithms. Legacy binary/prediction assertions remain intact. Actual ML CPU smoke: five finite 1×1280 embeddings, stable **108 tensors**. Existing image browser architecture covers training/evaluation, old record/ZIP migration, reload and legacy/common-envelope standalone prediction; saved bytes/provenance remain compatible. CPU/UI, project and extraction browser modes are also rerun. TrashNet physical acceptance is not inferred from these synthetic tests.

## 28. Browser integration results

Real UI Iris/mixed CSV import, feature/target selection, train-only preparation, all three Worker algorithms, actual evaluation/comparison, Playground, lazy restoration, ZIP and standalone checks pass. Recovery checks include repeated image/tabular switching with an actual canvas PNG, independent duplication/deletion with shared-model retention, malformed CSV preservation, unknown categories, cancelled Worker termination, failed automatic model save and explicit retry, switch blocking for unsaved weights, quota rollback and invalid archive rejection before allocation. Production build export is independently tested through DOM events/downloaded ZIP.

Network audits separate explicit public dependency loading from private-data operations, and require zero non-read requests, zero payload/image-URL requests and zero external requests during private phases. These checks are not physical webcam or cross-device/cloud acceptance.

## 29. Exact Windows PowerShell commands

See [the testing guide](phase-01g-testing-guide.md#windows-regression-commands) for every native and browser command. Production verification additionally uses two terminals:

```powershell
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 5174
# In another terminal, from this repository:
npm.cmd run test:browser -- --tabular-production
```

Run browser modes sequentially. `DATALAB_BROWSER` selects another installed Chrome/Edge; `DATALAB_URL` overrides the appropriate dev/preview origin. Lint, strict application/core TypeScript and production build pass; the existing large TensorFlow bundle warning remains.

## 30. Manual testing instructions

[Beginner guide](phase-01g-testing-guide.md): included licensed Iris and synthetic mixed fixtures, public Bank Marketing download, exact columns/hyperparameters, cleaning, unknowns, train/test interpretation, save/close/reopen, standalone serving, isolation and failures. Use one profile/origin and record browser, configuration, snapshot, timings, class scores and baseline when collecting manual evidence.

## 31. Remaining limitations and risks

Pending: ordinary full-browser close/reopen on the user's actual profile/device, physical CPU/RAM acceptance, real Bank Marketing/Titanic workflow, worst-case wide/high-cardinality datasets and independent final unseen datasets after exploratory comparisons. Existing real TrashNet, physical webcam and 500-image checks stay pending. UCI Iris is the reproduced public real dataset; mixed acceptance/benchmarks are explicitly synthetic. Internal algorithms need ongoing maintenance; no exhaustive parser/security/math certification is claimed.

No full project ZIP backup, encryption, auth, cloud sync, collaborative merging, chronological splitter, batch inference, automatic hyperparameter search, calibrated probabilities, feature importance, exact training resume, production deployment or final UI is implemented. Current random/group protocol is unsuitable for temporal forecasting; exclude time leakage or choose another future protocol. Storage is origin/profile bound and can be evicted. Historical metrics survive source removal, but evaluation cannot invent the original rows.

## 32. Readiness assessment for Phase 1H

The second engine is operational with three separately tested classifiers, persistent local workflows and portable models. Shared tabular import/preprocessing/Worker utilities are reusable for a future authorized Regression Engine. Complete the remaining target-device/manual checks and review this evidence before deciding on that phase. Regression, NLP and Clustering remain unimplemented; **Phase 1H has not started**.

## Preserved verification evidence

- [Tabular browser lifecycle, evaluations, recovery and standalone equivalence](phase1g-browser-results.json).
- [Browser benchmarks at 150/1,000/5,000/10,000 rows](phase1g-benchmarks.json).
- [Compiled production UI and standalone ZIP](phase1g-production-results.json).
- [Image legacy/model/ZIP compatibility rerun](phase1g-image-compatibility-results.json).
- [Existing image project persistence rerun](phase1g-image-project-results.json).
- [Suite counts, build status and network audits](phase1g-verification.json).
