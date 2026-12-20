# Phase 1A–1J — ML foundation audit

All five local engines are implemented and available through My Projects. This is an implementation/integration assessment; outstanding device and real-data acceptance remains open. Phase 2 has not started. Current clustering details: [implementation](phase-01j-clustering.md), [manual testing](phase-01j-testing-guide.md). Historical phase reports/evidence remain available and retain their original scope.

## Operational configurations

| Engine | Operational configurations | Training and output |
| --- | --- | --- |
| Image classification | Frozen MobileNet V2 embeddings + trainable Dense head | Actual TF.js head fitting; class scores; image/webcam capability |
| Tabular classification | Multinomial Logistic Regression, CART, seeded Random Forest | Frozen train-only numeric/category transform; class prediction/scores |
| Regression | Linear QR, Ridge QR, Random Forest Regressor | Numerical targets; frozen transform; numerical predictions and regression metrics |
| Text classification | Sparse TF-IDF + Multinomial Naive Bayes or Logistic Regression | Frozen train-only vocabulary/IDF, Unicode preprocessing; class prediction/scores |
| Clustering | Seeded K-Means with K-Means++ or random distinct initialization and best-of-starts | No target; exploratory or held-out validation; ID/name and distances to immutable centers |

These are ten catalog learning configurations across five engines. Hyperparameters expose actual implementations rather than neural controls applied universally. QR does not have epochs; K-Means iterations/starts are not classification training. Names/IDs for clusters are interpretations within one model. No DBSCAN, hierarchical clustering, PCA, AutoML, time-series or deep clustering was added.

## Shared architecture and persistence

Phase 1A established local image feature extraction; B added reproducible preparation, C head training, D evaluation/inference, E persistence/archive/benchmarks, F typed compositional contracts/lifecycle/registry/serialization dispatch, F.1 persistent projects, G tabular classification, H regression, I NLP and J clustering.

React workspaces call typed engine adapters; core contracts do not import React, TensorFlow or concrete engines. Task-specific raw/prepared/fitting/evaluation/prediction types prevent test/target leakage. Frozen schema/order/preprocessing and exact source/split identity travel with experiments and artifacts. Held-out data stays outside fit contracts; clustering validation used for K selection is explicitly not a reserved final test. Shared operation locking, cancellation/cleanup, leased runtime ownership and the global three-model budget apply across engines.

IndexedDB schema 7 adds clustering workspace/experiment stores while preserving additive schemas 1–6 and legacy image data. Source Blobs, snapshots, configurations, histories, metrics/profiles and model associations survive reload. Metadata listing does not load models; restore is explicit. Duplication uses new editable identities, preserves independent source state and avoids fabricating run history. Unlink/deleting a project retains shared standalone artifacts. Transactions, revision CAS and autosave states distinguish committed, pending and failed changes; model-save failure retains completed runtime parameters for retry and blocks unsafe switching.

Persistence is per browser profile/origin, unencrypted and subject to quota/eviction. Model ZIPs are portable models, not portable project backups. Private/incognito sessions and clearing browser data can remove projects. Regular browser close/reopen must still be checked on the intended profile/device.

## Model portability and compatibility

Legacy image archives/records retain their original path; generic envelope v2 artifacts use exact registered task/engine/algorithm/runtime/format handlers. Shared bounded ZIP extraction and SHA-256 integrity checks precede engine validation/allocation. Imported scripts are not evaluated by model import; trusted standalone code is regenerated on re-export. A checksum is not authentication.

Standalone examples reconstruct each frozen inference pipeline. Classification comparisons use tolerances appropriate to their runtimes, regression uses numerical absolute+relative tolerance, and clustering requires the same saved model's ID plus per-distance `1e-9 + 1e-10*abs(reference)`. No retraining is needed. Model parameters, vocabularies, category sets, centroids, statistics and aggregate metrics can reveal training information even when original records are excluded. Explicit clustered-CSV export contains raw observations and is a separate action with formula protection.

## Acceptance matrix

| Engine | Implementation and native checks | Automated browser/portability | Public/reference evidence | Pending manual acceptance |
| --- | --- | --- | --- | --- |
| Image | Existing preparation/training/evaluation/ownership/export tests retained | Actual browser extraction, CPU fallback, training, evaluation, persistence, legacy migration, project switching and standalone | Earlier reports distinguish synthetic canvas images from real photographs | Real TrashNet workflow, physical camera, representative 500-image workload, regular close/reopen and target-device memory/latency |
| Tabular | Analytical preprocessing/classifier tests, grouping/leakage, deterministic forest, archive/failure tests | Iris/mixed synthetic workflow, restore/import, compiled UI and benchmark modes | Bundled Iris is a small public numeric reference; synthetic mixed/customer data is not Bank Marketing | Real Bank Marketing/mixed-data quality, missing/unknown categories on intended datasets and device |
| Regression | Independent linear/ridge/forest and metric references, train-only transforms, limits and archive tests | Linear/correlated/nonlinear fixtures, persistence, standalone, compiled UI and benchmark modes | Existing UCI housing and Energy Efficiency evidence; Energy Efficiency is simulated reference data | Representative real deployment data, chronological protocol where applicable and intended-device validation |
| Text | Sparse math/normalization/vocabulary/leakage/unknown-token/portability checks | Controlled spam/sentiment/multiclass, both algorithms, reload, cancellation/failures, compiled UI and benchmarks | Existing SMS and sentiment public results; default SMS logistic result needs improvement | Derja/French/Arabic/code-switching coverage and manual language/data assessment; default optimization review |
| Clustering | 27 new analytical/seeded/empty-cluster/silhouette/protocol/Worker/archive/persistence/CSV tests | Four scenarios, both protocols, K1–4, profiles/names/raw download, reload/import/standalone, quota/cancel and five-engine isolation | Iris excludes species; synthetic separated/overlapping blobs and fictional customers are clearly labeled | Representative real unlabeled customer data, interpretation/bias review, regular close/reopen and intended-device validation |

The previous 140 native tests passed sequentially before J, and all 167 passed in the final native run. Compiler checks also reject cross-task handles/configurations/output and supervised fields entering clustering. See [verification record](phase1j-verification.json). Strict TypeScript, ESLint and production build are checked separately. Existing bundle-size advisory remains a performance debt rather than a compilation failure.

Browser coverage includes every existing mode: default extraction, UI CPU fallback, training, evaluation, persistence, image dataset benchmark, startup, architecture, projects, tabular/workload/compiled, regression/workload/compiled and NLP/workload/compiled; clustering adds workflow, workload and compiled modes. The [compatibility record](phase1j-compatibility-results.json) records actual exits. A mode is accepted only when its recorded exit is zero; do not infer a pass from inclusion in this list. Browser runs use isolated test profiles. Network checks allow initial public model weights, reject non-read/payload requests and verify no external requests during private-data evaluation/inference.

## Measured evidence

Current clustering [benchmarks](phase1j-benchmarks.json) cover 150–10,000 rows, 2–20 dimensions, K=3/5/6 and 2–5 starts, plus held-out and K1–4 exploration. They record parse/exploration/preprocessing, initialization/all-start fit, real convergence, full analysis/metric timings, 100 warm predictions, restore/serialization/ZIP and approximate main-thread heap. The [J report](phase-01j-clustering.md) contains a compact measurement table. Worker heap/peak process memory is not measured; zero timer values mean sub-resolution work. These are synthetic local headless measurements, not target-device certification.

Iris clustering yielded inertia 141.154178 and exact silhouette 0.462149, sizes 50/56/44, with all four numeric features standardized and species excluded. Synthetic separated/overlapping silhouettes were 0.983246/0.665551. These support meaningful seeded behavior, not a universal quality threshold or species classifier. Saved-model round trips/standalone recorded zero distance differences in four browser scenarios and eight benchmark cases.

Earlier actual measurements remain separately linked: [image benchmark](phase1e-dataset-benchmark.json), [startup](phase1e-startup-benchmark.json), [tabular](phase1g-benchmarks.json), [regression](phase1h-benchmarks.json), [regression public](phase1h-public-results.json), [NLP](phase1i-benchmarks.json), [NLP public](phase1i-public-results.json). These belong to earlier environments/runs and are not silently relabeled as new J measurements. Current regression mode results establish compatibility and may update temporary harness evidence independently of these historical records.

## Limitations, privacy and technical debt

- Default SMS TF-IDF logistic regression at 200 iterations equaled the majority baseline in the existing public validation. Controlled fixtures passing does not resolve that public-data weakness. Preserve the result and review convergence/defaults before quality acceptance.
- Browser-local storage and offline inference do not imply encrypted storage, authenticated model files, anonymized aggregates or guaranteed retention. Initial image backbone download contacts public hosts. Data remains local in the checked training/evaluation flows; cloud/auth/security policy is separate work.
- Numerical engines are intentionally bounded. K-Means prefers compact Euclidean groups, is scale/outlier-sensitive and may reach a local minimum. One-hot categories change distance geometry; names are not verified traits. Sampled silhouette has sampling error, may omit groups and is labeled undefined when infeasible.
- Workers improve responsiveness but duplicate some source/preparation state and their peak heap is not instrumented. CSV exploration quality previews still require main-thread work. Limits protect eligibility, not a guarantee that every maximum-size combination is accepted: work/dimension bounds can reject it.
- Workspace/transport/UI patterns are repeated across engines. Consolidate only where ownership and task-specific typing remain clear; avoid a universal optional-data bag. The current diagnostics UI needs accessibility/usability polish and chunk splitting before professional deployment.
- Artifact validators are defensive structural/resource checks, not a sandbox for arbitrary files or a cryptographic trust chain. Extend fuzz/corruption coverage as formats evolve. Imported models without their original source cannot produce faithful raw-row analyses.
- A clustering K comparison before the first training run is session-only; comparisons associated with a matching experiment persist. The existing autosave failure assertion is sensitive to heavy competing CPU activity; baseline suites are run sequentially. Improve deterministic scheduler/test synchronization rather than weakening the required failure behavior.
- Further evaluate legacy restored preprocessing/evaluation paths, migration fixtures and browser/storage behavior as formats evolve. Retaining compatibility tests is essential; this audit is not a guarantee for every historical user-created file.

## Readiness decision

The local five-engine ML implementation is ready for review and controlled testing against the evidence above. It is not declared production-ready, nor are the pending manual/data-quality tasks accepted. Complete the target-device, real-data, language and regular close/reopen checks; resolve NLP defaults and backup/retention expectations; then explicitly decide the scope of Phase 2. Authentication, cloud synchronization, paid infrastructure, deployment and final professional UX remain future proposals and were not started here.
