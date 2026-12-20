# Phase 1H — Regression Engine implementation report

Implementation date: 2026-12-15. Regression is operational with Linear Regression, Ridge and Random Forest Regressor. NLP and Clustering remain unavailable. Phase 1I has not started. See the [testing guide](phase-01h-testing-guide.md) for exact user actions and [pre-implementation plan](phase-01h-plan.md).

## 1. Initial architecture audit

Reviewed the supplied Phase 1H request, Cahier des charges V2.0, Phase 1F/F.1/G reports, engine contracts/catalog, Worker, CSV/preparation, persistence, ZIP dispatcher, shared operation lock and runtime ownership. Baseline was 95 passing automated tests. The project had Image and Tabular Classification, additive database v4, three-model shared runtime capacity and envelope v2 with task-specific payloads. The working tree already contained earlier phases; those changes were preserved.

## 2. Reused Phase 1G components

Reused the bounded CSV parser and schema profiler, canonical grouping, deterministic random source, project metadata, autosave/revision conflicts, artifact repository, ZIP bounds/checksums, registry, operation controller and capacity leases. Extracted common feature fitting/transformation/validation, connected-row grouping, Worker transport, standalone feature transform, CSV import/explorer/input form and structured project repository/session. Classification wraps those helpers while preserving its label schema and serialization format. No second CSV storage system was added.

## 3. Technology and dependency decisions

Pure TypeScript/Float64 algorithms; no new package or paid/backend dependency. TensorFlow.js remains image-only. QR avoids solving normal equations or explicitly inverting XᵀX, which squares conditioning problems. Householder QR with column pivoting is implemented locally and checked against independently derived coefficients. Ridge uses an augmented design, not a second optimizer. Regression CART shares feature/Worker infrastructure but has numerical leaf means and squared-error splits, not classification Gini/probability code. This avoids a package's transitive bundle/runtime constraints; it also means the local numerical implementation and its bounded scope require continuing review. No claim of LAPACK/SVD equivalence or statistical certification is made.

## 4. Completed milestones

Plan/audit → shared extraction and Linear implementation → analytical/persistent native tests → Linear browser import/fit/evaluate/reload/ZIP/standalone proof → Ridge and regression CART/forest → analytical and nonlinear tests → all-three browser proof → public references, benchmarks and recovery checks. Linear was validated end-to-end before the other algorithms became available.

## 5. New and modified files

New engine: `src/ml/engines/regression/{types,preparation,metrics,linear,forest,execution,training.worker,artifact,standalone,engine}.ts`. New project adapters: `src/projects/regressionRepository.ts`, `regressionWorkspace.ts`; shared adapters: `structuredRepository.ts`, `structuredWorkspace.ts`. Shared ML helpers: `src/ml/tabular/{features,validation,rows,worker,standalone}.ts`. New UI: `src/features/regression/{RegressionStudio,RegressionPlots}.tsx`, shared components under `src/features/structured/`. Modified classifier preparation/execution/standalone, tabular project adapters/UI, central workspace/project routing, database schema, catalog/registry/App/MyProjects/type selector. Tests/scripts: `regression.test.mjs`, `regression-fixtures.mjs`, `browser-regression-*.mjs`, common browser harness, existing schema/availability expectations, npm and ESLint configuration. Documentation and public CSV fixtures complete this phase. Earlier uncommitted phase files are not claimed as new H work.

## 6. Regression engine architecture

`RegressionDataset` → `PreparedRegressionDataset`/snapshot → narrow `RegressionFitInput` → discriminated learned model → numerical metrics/prediction/artifact. Public output is `{value, unit, warnings, durationMs}`. Task-specific engine methods retain concrete types; no universal optional-label model was introduced. Registry and artifact dispatch use `datalab-regression` / `typescript-regression`, version 1.0.0.

## 7. Numerical target handling

Targets must parse as finite numbers with the declared CSV decimal convention. Missing/invalid targets require explicit exclusion, never imputation. Zero, negatives, large finite values, constant targets and target units are supported. Continuous targets have descriptive statistics, histogram and outlier flags. Outliers are reviewed, not silently deleted. Features cannot include the target. Different targets for equal features are legitimate variability, grouped across partitions rather than treated as conflicting class labels.

## 8. CSV and preparation

CSV cap: 10,000,000 bytes, 10,000 rows, 50 raw columns; encoded cap 256 and category cap 100 per feature. Exact duplicate removal, explicit exclusions, missing-target exclusion, grouping, seed and ratios are persisted. At least six eligible observations and three independent groups are required. Group-connected observations remain indivisible. Random/group splitting does not stratify continuous targets. This is not chronological forecasting; IDs, time and alternate outcomes should be excluded when inappropriate.

## 9. Preprocessing and leakage prevention

Imputation, feature scaling (standard/min-max/none), categorical/boolean encoding, unknown buckets and optional target standardization fit on training rows only. Validation/test/inference reuse immutable fitted state and order. Target transformation stores train mean/min/max, center/scale and snapshot identity; constant scale becomes one. Outputs and metrics invert to original units. Worker messages contain copied training/validation matrices and frozen schemas only; reserved test/raw CSV getters are checked never to be read. Exact assignments and transformations restore without refitting.

## 10. Linear Regression

Multiple features and intercept are supported. The design is solved by column-pivoted Householder QR using Float64. The exact synthetic `5 + 2*x1 - 3*x2` test recovers raw coefficients 2, −3 and intercept 5 within 1e-10 and predicts 12 at (2, −1). Browser test RMSE was about 3.5e-15, versus mean-baseline RMSE 14.21945. Those are deterministic mathematical fixtures, not real-world accuracy claims.

## 11. Numerical solver behavior

Rank tolerance defaults to 1e-10, allowed 1e-14 through 0.01. Rank-deficient designs set dependent pivot coefficients to zero and declare a basic least-squares solution; no unique/minimum-norm claim is made. Correlated-feature predictions are verified. Ordinary least squares rejects fewer training rows than parameters; positive Ridge can regularize an underdetermined design. Designs are limited to 32 MiB and n·p² ≤120 million work units. Overflow/nonfinite results fail explicitly. No-intercept mode compensates target centering; feature preprocessing still defines the coordinates. Coefficient plots are original-target units per encoded/preprocessed feature, not causal or necessarily raw-coordinate effects.

## 12. Ridge Regression

Solves QR on the feature design augmented with √alpha times the identity for feature coefficients. The intercept is unpenalized. Alpha ranges 0–1e8, default 1; alpha zero has ordinary least-squares semantics and eligibility. Analytical x=[−1,1], y=[5,9], alpha=2 yields coefficient 1 and intercept 7; larger alpha shrinks the coefficient while preserving intercept. No epoch, learning-rate or fake loss-curve controls are exposed.

## 13. Regression tree

Numerical CART finds squared-error reduction using sorted features and centered prefix sums. Leaves predict numerical means. The independent four-row example splits x=0,1,2,3 at 1.5, root mean 5, leaf predictions 0/10. Constant targets terminate cleanly. Threshold/tie behavior is deterministic. The tree is an internal forest component, not an additional public algorithm.

## 14. Random Forest Regressor

Seeded bootstrap samples, random feature subsets per split and arithmetic averaging of tree predictions. Default 20 trees/depth 6; tested deterministic same-seed and changed-seed behavior. Limits: 50 trees, depth 12, 30,000 nodes across a forest, plus 80 million estimated split-work units. Numerical leaf means generally cannot extrapolate beyond training target extrema. No calibrated prediction intervals or class confidence are claimed. Nonlinear synthetic test with 20 trees/depth 8/all features: RMSE 2.8595 versus baseline 27.8447, R² 0.98943. This differs from the mixed-feature default benchmark and is reported separately.

## 15. Configuration

Discriminated configuration exposes only implemented parameters: Linear intercept/rank tolerance; Ridge those plus alpha; forest trees/depth/minimum split/minimum leaf/sqrt-or-all features/seed. Unsupported fields and bounds fail validation. Preparation settings are separate from model configuration. Snapshot changes invalidate current preparation; old experiments retain their frozen protocol.

## 16. Worker and cancellation

Literal Vite module Worker factories bundle each engine correctly. Shared transport owns/terminates Workers on success, error, abort and message-build/post failure, rejects stale tokens and transfers only copied train/validation buffers. QR reports columns; forest reports actual trees. Browser Worker termination interrupts fitting; local fallback checks cancellation boundaries. Prior models survive cancellation. A shared operation lock and generation checks prevent stale cross-project results. Training time includes fitting and validation; Worker startup is outside that internal timer.

## 17. Metric correctness

MAE=mean(|y−ŷ|), MSE=mean((y−ŷ)²), RMSE=√MSE, R²=1−SSE/SST, residual/bias=y−ŷ. Tests use independent arithmetic including negative R²; R² is null with a warning for constant/insufficient support, not forced to zero or one. Constant means use stable centered summation. Empty/nonfinite/overflow metrics fail. No metric is relabeled as classification accuracy.

## 18. Baseline comparison

The only fitted baseline is the training target mean, reused unchanged on validation and test. It does not average test values. Models show side-by-side numerical metrics in original units. A mixed nonlinear synthetic fixture legitimately gives poor linear RMSE/R²; this is retained in evidence instead of forcing an accuracy threshold for all algorithms/datasets.

## 19. Actual versus predicted

Bounded SVG scatter (maximum 400 displayed points), identity line and numerical axes. Full aggregate metrics use every test row. Chart sampling is display-only; it does not change the evaluated dataset. No unsupported universal two-dimensional regression line is drawn for multivariate models.

## 20. Residual analysis

Residual-vs-prediction scatter with zero line, signed and absolute-error histograms, bias, error-row sorting (absolute/over/under) and target-range filtering. Heuristics discuss weak/failed baseline improvement, a validation-to-test error gap as possible overfitting/distribution shift, large errors, small support and bias; patterns do not establish causality or calibrated uncertainty. Local experiment history retains error rows, while exported model evaluation contains only aggregates and residual histograms.

## 21. Model comparison

History shows algorithm/configuration/version, snapshot, validation and explicit test results, train time, artifact bytes, inference and solver/tree resource metadata. Different snapshots/targets/units/protocols warn against direct comparison. Model choice belongs on validation. Repeated test use is cached for the model and marked exploratory for additional models on consulted data. This is conservative dataset-level tracking, not nested cross-validation.

## 22. Playground

Uses the selected model's frozen schema, not current editable features. Handles missing numerical values and unknown categories according to persisted policy, displays warnings, predicts full-precision numbers with separate readable rendering and unit metadata. No target input, class label, probability, arbitrary clamp or automatic preprocessing refit.

## 23. Project persistence

Database v5 adds regressionWorkspaces and regressionExperiments only; existing image/tabular stores and legacy model bytes remain. Original CSV/parsed data reuse tabularSources under project IDs. Projects persist target/unit, preprocessing, exact partitions, configuration, versions, evaluations, model links and saved weights. Model loading is explicit/lazy. Duplication copies editable data independently with new source identity and no experimental history; deleting a project preserves standalone saved artifacts. Commits are atomic with revision conflicts, common budgets and quota rollback. Unsaved successful model weights block destructive workspace switching until retry/discard. Histories retain solver/tree summaries, not redundant forest/weight arrays. Browser-origin storage is not a project backup or cross-device synchronization.

## 24. Serialization

Envelope 2.0.0, regression JSON format 1.0.0, numerical input/output/target schemas and target transformation. Validates versions, algorithm/runtime, fitted dimensions, finite coefficients, target scale, provenance and bounded tree shape/count/depth before allocation. Stores only learned model/schema/aggregate history and trusted example code. Raw CSV/private filenames/raw error rows are excluded; learned parameters/category vocabularies can still be sensitive. Image and tabular payload formats stay 1.0.0.

## 25. ZIP and standalone

Shared checksum/manifest/size/path/entry validation and serializer dispatch. Imported scripts are inert; re-export generates trusted literal feature/numerical inference code, avoiding minifier helper-name dependencies. Standalone runs via HTTP with feature JSON and persisted model only; no React, TensorFlow.js or CSV. ZIP import allocates a compatible model on explicit restore, and foreign/broken archives fail before runtime allocation. A ZIP is model portability, not editable project backup.

## 26. Numerical equivalence

Acceptance tolerance is `abs(candidate−reference) ≤1e-8 + 1e-10*abs(reference)`, with units exactly equal. All-three browser workflows across exact linear, correlated and mixed nonlinear fixtures measured zero absolute and relative prediction differences for standalone exports; reload/ZIP checks also measured zero without retraining. See [browser evidence](phase1h-browser-results.json). Twelve benchmark runs likewise measured zero restore/ZIP differences. This is same-engine numerical equivalence, not a claim that coefficients uniquely match another solver on singular designs.

## 27. Benchmarks and public data

Browser: Windows local headless Chromium/software graphics; actual module Workers, four selected mixed features, deterministic nonlinear synthetic data. One run per configuration, not a controlled physical-device speed guarantee. Timing excludes Worker startup from the reported internal training timer; warm inference includes feature preprocessing/target inversion, 100 samples, timer resolution can produce zero. Heap readings are approximate process data, not isolated model allocations. Full parse/profile/preparation/evaluation/inference/serialization/restore/ZIP/bytes/statistics/heartbeats are in [benchmark evidence](phase1h-benchmarks.json).

| Rows | Linear fit+validation ms | Ridge ms | Forest ms | Forest test RMSE | Mean baseline RMSE |
| --- | ---: | ---: | ---: | ---: | ---: |
| 150 | 13.0 | 14.7 | 61.5 | 15.910 | 27.717 |
| 1,000 | 35.5 | 36.3 | 248.7 | 15.909 | 28.720 |
| 5,000 | 92.7 | 105.9 | 1,263.9 | 16.760 | 29.885 |
| 10,000 | 131.4 | 153.3 | 2,482.7 | 14.817 | 30.156 |

Real/public reference validation ran native JavaScript/Node 24, seed 42, grouped 70/15/15 random split, default configurations. Housing is observational; Energy Efficiency is simulation data. No temporal validation claim. These are test results after a fixed protocol, not an accuracy ranking guaranteed on future data. Features and full validation/test/baseline metrics are in [reference evidence](phase1h-public-results.json).

| Public reference | Rows | Linear RMSE / R² | Ridge RMSE / R² | Forest RMSE / R² | Mean RMSE |
| --- | ---: | ---: | ---: | ---: | ---: |
| UCI Real Estate Valuation | 414 | 6.639 / .620 | 6.653 / .618 | 4.829 / .799 | 10.913 |
| UCI Energy Efficiency, heating | 768 | 2.909 / .921 | 2.911 / .921 | 1.501 / .979 | 10.364 |

Housing excludes row ID/date; heating excludes cooling outcome. Both datasets are CC BY 4.0; see [attribution and conversion](../scripts/fixtures/REGRESSION-DATASETS.md) and primary [housing](https://archive.ics.uci.edu/dataset/477/real+estate+valuation) / [energy](https://archive.ics.uci.edu/dataset/242/energy+efficiency) sources.

## 28. New automated tests

`npm.cmd run test:regression`: 20 tests, zero failures. Covers complete persistent Linear workflow, finite/constant/large/negative targets, exact coefficients, singular designs, grouped seeded splitting, train-only transformations, independently calculated metrics, no-intercept semantics, analytical Ridge/CART, seeded nonlinear forest, public reference performance, serialization/standalone, malformed models, v4-to-v5 byte-preserving migration, near-collinear QR, narrow Worker messages/cancellation/error cleanup, independent project duplication/revision conflict and frozen inference unknown/missing behavior. Real browser and production checks supplement native tests. TypeScript checks the engine contracts; no regression runtime dependency is added to core.

## 29. Previous 95-test baseline

Retained and passed: core 13, projects 10, dataset/training/evaluation/inference/persistence/export/benchmark 50, tabular 22 =95. Existing assertions changed only where additive schema version/engine availability legitimately changed; mathematical, ownership, archive and legacy-byte assertions remain. With the 20 new regression tests, total is 115. Strict TypeScript production build and ESLint pass. The separate real MobileNet CPU smoke also passes: five finite 1,280-dimensional embeddings with stable 108 tensors. The existing large-bundle advisory remains because the application includes the image TensorFlow runtime; it is not a failed build.

## 30. Browser integration

Real Chromium tested regression UI import/selection/preparation, actual Worker training, baseline/test metrics, four SVG plots, numerical Playground, persisted reload/lazy restore, all-three ZIP/standalone inference and bounded benchmarks. Recovery checks cover operation interruption, failed saves/quota rollback and preservation. Existing tabular browser mode also verifies classification plus image/tabular isolation, Worker cancellation, failed model saves, quotas and archive rejection after the shared extraction. Architecture mode exercises legacy image artifacts, shared ownership/capacity and standalone equivalence. Evidence records separate synthetic/public/runtime contexts; no physical-camera claim follows from headless runs. Compiled production UI exported a real downloaded ZIP without source imports and standalone prediction matched exactly. The existing UI/CPU browser mode verified blocked-download retry plus JPG/PNG/WebP embeddings with stable tensor count. Seven browser modes passed in total. Final command outcomes and remaining manual checks are recorded in [verification](phase1h-verification.json).

## 31. Exact Windows commands

See the complete [PowerShell command list](phase-01h-testing-guide.md). Use `npm.cmd run dev -- --host 127.0.0.1`, `npm.cmd run test:regression`, all previous native suites, `npm.cmd run lint`, `npm.cmd run build`; then sequential `npm.cmd run test:browser -- --regression`, `--regression-benchmark`, `--tabular`, `--architecture`, `--projects`. Compiled acceptance: `npm.cmd run preview -- --host 127.0.0.1 --port 5174 --strictPort` in one terminal and `npm.cmd run test:browser -- --regression-production` in another. Chrome/Edge is required for optional browser checks. No deployment was performed.

## 32. Manual dataset instructions

The [guide](phase-01h-testing-guide.md) gives exact housing/energy import, feature exclusions, numerical units, preparation/training/evaluation/plots, identical-input reload/ZIP/standalone checks and three-task isolation. The included public fixtures allow reproduction without converting a spreadsheet. Custom CSVs must declare decimal/delimiter policy and target units, remove leakage-prone columns deliberately and review domain suitability. Missing targets require explicit exclusion, never silent invented labels/values.

## 33. Limitations and pending acceptance

No SVD/minimum-norm solver, feature selection, calibrated intervals, time-aware regression protocol, nonlinear basis expansion, AutoML or background cloud service. QR/forest enforce conservative combined work budgets even if raw CSV caps fit. Forest is basic browser CART averaging; categorical one-hot splits may be less sample-efficient than specialized estimators. SVG displays are bounded; profiling/preparation run on the main thread within CSV caps. Browser storage can be evicted. Timing/memory on the user's physical target device, regular close/reopen, large/high-cardinality real data and human residual interpretation remain manual. Earlier real Bank Marketing, physical webcam/real TrashNet/500-image acceptance also remains open. Public-data license/provenance for user uploads is the user's responsibility; included references have explicit attribution.

## 34. Readiness for Phase 1I

Reusable fitted-feature infrastructure, typed numerical outputs, shared structured persistence, Worker lifecycle and format dispatch are implemented and tested. The regression phase is ready for user review against the manual guide; production/physical acceptance limitations remain explicit. NLP and Clustering remain disabled, and no Phase 1I implementation was started. Any next phase needs its own target/protocol, vocabulary/preprocessing, algorithm and acceptance plan.
