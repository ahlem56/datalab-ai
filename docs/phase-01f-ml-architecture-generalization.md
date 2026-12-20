# Phase 1F — Generalization of the ML architecture

15 December 2026. The user's Phase 1F request defines this increment. Product reference: `C:\Users\Ahlem\Downloads\DataLab_AI_Cahier_des_charges_V2_FR.docx`, version 2.0, read directly from its Word XML. Document instructions were treated as product reference; the explicit request controls implementation scope. No future algorithm, authentication, cloud service or final product UI is implemented here.

## 1. Updated vision

DataLab AI is a local-first studio for Image Classification, Tabular Classification, Regression, Text Classification and Clustering. Image classification is the only operational engine. V2 replaces the old image-only product vision and moves the other four tasks into the future V1 roadmap, while keeping forecasting and advanced modalities outside this increment. The specification lists additional candidate algorithms subject to PoC; catalog entries are proposals, not availability claims. Its historical statement that a Phase 1E report was unavailable is superseded by the actual repository implementation and tests, not interpreted as an instruction to remove that work.

## 2. Architectural audit

Reviewed all Phase 1A–1E technical documents, final report, repository/services/types, browser harness, ownership, persistence/archive code and Git status. Baseline remains `8352d1a`; earlier phases were uncommitted and were preserved. No AGENTS.md was found in the workspace/checked parent paths. No reset, remote publication or dependency upgrade was performed.

| Category | Existing components | Decision |
| --- | --- | --- |
| Already reusable | Operation coordinator, SHA-256, seeded randomness, canonical JSON, bounded ZIP mechanics | Reuse; promote generic serialization/safety where necessary |
| Reusable through adapters | Registry ownership, run history, saved heads, classifier/evaluator/predictor, benchmarking | Keep image-facing APIs and compose shared infrastructure underneath |
| Limited generalization | Dataset metadata, fitting input, classification metrics, progress, model ownership, environment recording | Narrow fitting data, make resource/runtime contracts optional and task-specific |
| Image-specific | Files/previews, MobileNet/RGB, embedding cache, Standard head, Adam/checkpoints, webcam, old artifact schema | Keep in the image engine; do not impose these contracts on other tasks |

## 3. Previous limitations

The old registry directly owned LayersModel objects and called their `dispose()`. Training configuration required epochs/batches/LR, metrics assumed class scores/loss and 2–5 image classes, preprocessing meant MobileNet, model manifests meant TF.js weights/backbone, and benchmark environments always named TF.js/MobileNet. Dataset source objects wrapped the reserved test partition even though the trainer deliberately never read it. None of those assumptions is a universal engine contract.

## 4. Migration strategy

Establish regressions; capture an actual pre-refactor record/ZIP; add core contracts and catalogs; extract ownership and serialization/container mechanics; wrap existing services; route the UI through the registered adapter; test non-TF fixtures and old data; then run complete regressions. Proven ML algorithms and preprocessing were not replaced. Image-specific implementation files remain in their original locations where moving them adds no benefit.

## 5. Shared domain model

`core/types/domain.ts` separates task, modality, paradigm, runtime and project identity. `MLProject` is a contract, not full project persistence. Dataset snapshot/version/reproducibility, model handle, training configuration/run, task-specific evaluation/prediction and benchmark types have dedicated modules. Discriminated unions distinguish numerical results and cluster assignments from classification, and strict compiler checks reject incompatible combinations. A trained handle refers to engine-owned state; it does not expose a universal neural-network object.

## 6. Engine contracts

`core/contracts/engine.ts` defines small dataset, training, evaluation, prediction, serialization and model-lifetime contracts. `MLEngine` composes applicable operations; evaluation/prediction/serialization are optional capabilities, and runtime implementations retain concrete generic signatures. `serialize/restore` are the consistent serializer operation names. Generic fitting receives a training view, not the entire prepared dataset. Core code imports neither React nor TensorFlow.js and has no runtime dependency on an engine implementation.

## 7. Engine Registry

`core/registry/EngineRegistry.ts` stores typed task-to-engine bindings, validates task/algorithm combinations and operational methods, rejects duplicate task/engine identities and exposes discovery/capabilities/algorithms. Typed `get()` preserves the exact implementation signatures; dynamic `require()` rejects unavailable tasks. `engines/registry.ts` registers only the image engine and exports the selected image workflow. Planned engines appear in discovery metadata and cannot be invoked.

## 8. Algorithm catalog

`algorithms/catalog.ts` describes MobileNet V2 + Dense, logistic regression, decision tree, random forest, linear/ridge regression, random forest regressor, TF-IDF + Naive Bayes/logistic regression and K-Means. Only the image algorithm has implementation version/status. Other versions remain unknown/null and runtimes unselected. Candidate defaults/limits are descriptive hypotheses. Descriptors separate input requirements, paradigm, metrics, output family, persistence/runtime requirements and resource limitations.

## 9. Capabilities

Capabilities identify labels, validation/test partitions, epochs, batches, checkpoints, cancellation mode, progress kinds, class scores, numerical values, clusters, images, webcam, feature importance, serialization and standalone export. Unsupported capability checks produce stable errors. Image webcam/session entry points use capability guards. The temporary selector reads registry/catalog data; no separate availability flags or fake future workflows exist.

## 10. Dataset abstractions

`core/types/datasets.ts` contains common references, snapshots, partition references, metadata and preparation contracts. Dataset schemas discriminate categorical and numerical targets, text labels, image classes and unlabeled clustering. Future engine `contracts.ts` files hold rows/columns, text/vocabulary and vector-specific types; they contain no parser or algorithm. Image samples/matrices remain specialized. Dataset version for the existing image pipeline uses its frozen preparation timestamp, preserving snapshot IDs rather than inventing persistent dataset versioning.

## 11. Preprocessing contracts

`FixedPreprocessor` represents fixed transforms such as native MobileNet preprocessing. `FittedPreprocessor` receives only training/fit data and returns explicit immutable state with preprocessing identity/version and fitted-on partition/snapshot. Validation, test and inference transform with that frozen state. Future parameters can contain imputation statistics, encoders, vocabulary/IDF and scaling; no such algorithms are implemented. Model envelopes carry fitted state and validate that it refers to this model's train/fit snapshot. Compatibility compares both ID and version.

## 12. Leakage prevention and splitting

The image adapter creates a **projection**: train and validation matrices plus metadata only. There is no test property, raw File or preview in that fitting input. Membership/hash/group/class metadata still supports quality/leakage audits; reserved numerical targets/features are not exposed. Original evaluation ownership is attached after successful fitting, separately from the fitter. Existing legacy callers remain accepted and still never read test numerical data. Browser/native tests retain throwing test getters.

Random, stratified, grouped, chronological and unlabeled fit/holdout protocols have explicit contracts. Generic contracts impose no 70/15/15 policy or mandatory target. A temporal-order guard rejects random splitting when chronological ordering is required; forecasting is not implemented. The existing deterministic image splitter and group/hash safeguards remain unchanged. Any future scaler/encoder/vocabulary must fit on train only, never silently refit at inference or on validation/test.

## 13. Training lifecycle

`OperationController` provides validating/preparing/training/finalizing/completed and failure/cancellation states, typed epoch/iteration/tree/stage/indeterminate progress, timing, AbortSignal and LIFO cleanup. Cooperative cancellation checks safe boundaries. Deferred cancellation waits for native work to settle, then discards its result; cancellation-unavailable engines do not pretend to stop. Cleanup runs on success and failure. The image adapter bridges the actual existing callbacks/cancellation, without fabricating epochs or replacing its TensorFlow fit loop.

## 14. Hyperparameters

Reusable metadata covers integers, finite numbers, booleans, enum choices, defaults, bounds and explanations. A typed schema helper checks configuration keys. Real algorithms keep their own strongly typed configuration and validation. The image's epochs 15/batch 16/LR 0.001/seed 17 defaults, 5–30 epoch bounds, Standard hidden 128/dropout 0.2 and valid learning-rate range are unchanged. No visual form builder or future fitting configuration is operational.

## 15. Experiment tracking

`ExperimentStore` stores bounded immutable task/engine/algorithm/run IDs, snapshot/preprocessing/configuration/runtime, actual metric history, status/dates/duration, evaluation/model references, failures and optional resource measurements. The adapter projects existing image runs using their original IDs and actual epochs; it creates no extra fictitious training run. Repeated evaluation attaches IDs. After reload, saved history remains historical metadata and is not misrepresented as a new session experiment.

## 16. Model Registry

`RuntimeModelRegistry<M,A,C>` owns arbitrary engine runtime values through an injected disposer. The image `training/ModelRegistry.ts` is a compatibility facade. Selection, stable IDs, idempotent lease release, active-use rejection, explicit disposal and capacity are shared. Production engines must share `loadedModelCapacity` (three models total); tests can inject isolated budgets. Disposal failure retains ownership/capacity. The store's disposal callback is synchronous; engines must await any asynchronous shutdown before final removal. JSON models and worker termination can use synchronous cleanup without TF.js methods. Persistent records are never eagerly loaded.

## 17. Evaluation

Core classification contracts/math are independent of image previews and can use hard labels without inventing probability scores or loss. The image wrapper retains its 2–5 class policy and mandatory real categorical loss. Regression and clustering have typed metric schemas (including undefined R²/silhouette), but no new metric calculations. Generic evaluation metadata carries model/snapshot, timestamps, count, duration, definitions and warnings. Image gallery/error recommendations remain specialized. Accuracy, R² and silhouette are not interchangeable quality rankings.

## 18. Inference

Task-specific input/output types support image file/frame, feature row, text or vectors; class scores are optional. Numerical values and cluster/distances are separate outputs. Image inference/session/webcam behavior delegates to the original services, exact frozen mapping and RGB/MobileNet contract. Thresholds/camera are not generic requirements. In-memory image handles validate engine/algorithm/runtime/preprocessing identities before use.

## 19. Persistence and migration

Database name remains **`datalab-ai-models`**. Dexie schema 2 adds `engineArtifacts` (headers/manifests) and `engineFiles` (compound record/path key). Original schema-1 `models` and `weights` stores/indexes/records are unchanged; Dexie's native versions are 10→20. No upgrade transform overwrites old data. The generic repository stores arbitrary bounded engine files atomically and verifies readback; old and new stores share the 25-copy/100 MiB safety budget. Headers list separately from file loading. Failure preserves original records.

The image UI still writes compatible Phase 1E records and exports format 1.0.0. Shared artifacts use envelope **2.0.0** with explicit task/engine/algorithm/runtime/serialization versions, preprocessing, input/output schemas, metadata, provenance, requirements and file hashes. `SerializerRegistry` dispatches exact task/engine/algorithm/format/version combinations; unknown manifests fail before invoking an engine restorer. The image serializer validates its old payload with existing schema/SHA checks before TF allocation, and preserves original provenance when a deserialized head is saved again.

## 20. Export/import

`archiveContainer.ts` is the shared bounded ZIP/CRC/path/range layer extracted from Phase 1E. Legacy image validation keeps its exact required file allowlist. `modelArchive.ts` supports versioned generic manifests and engine-defined files; hashes cover manifest/files without circular self-checks. Compressed≤16 MiB, expanded≤24 MiB, ≤16 entries, JSON/text≤2 MiB/file, binary≤8 MiB/file; traversal, duplicates, symlinks, unsafe ranges, unsupported ZIP variants, corrupt hashes and dishonest expansion still reject. All archive input is inert data: never `eval`, dynamic-import or execute its scripts. Engines regenerate trusted standalone examples on export. The new image envelope's plain-JS example loads its header/binary through `tf.io.fromMemory`; the legacy example/model.json route remains functional.

## 21. Benchmarking

`MeasurementLedger<E>` is framework-independent and takes an environment supplier. Existing image benchmark JSON remains format 1.0.0 and retains TF/MobileNet fields through the image supplier. Shared benchmark/resource contracts accept arbitrary runtime identity, operation durations, artifact bytes and optional named resources; tensors are not mandatory. Existing image-specific cold/warm/cache/stage/latency methods remain available through the adapter. Software-rendered synthetic numbers do not establish reference-device or TrashNet acceptance.

## 22. Image adapter integration

`ImageClassificationEngine` exposes dataset validation/split/preparation, narrowed fitting, actual evaluation/prediction, model lifetime, fixed preprocessing, runtime/backbone initialization, sessions/webcam, serialization, legacy persistence/import/export/equivalence and benchmarks. Existing diagnostic controls call the registered `imageWorkflow` for actual operations, while retaining specialized subscriptions/displays. The dataset adapter recognizes only a verified caller-owned operation lease when reusing the UI's import/preparation lock; otherwise it acquires its own lock. No tested ML model architecture, normalization, class mapping or checkpoint rule was replaced.

## 23. Backward compatibility

`scripts/fixtures/phase1e-record.json` and `phase1e-head.zip` were captured before refactoring from an actual trained head and evaluation. They use synthetic three-dimensional numerical embeddings, not real photos. Native and real-browser tests open an actual schema-1 database, upgrade in place, restore the original record/archive, preserve weights/mapping/history and verify predictions. The browser uses the same app origin/name across reload. Failed corrupted-record restore leaves original stored bytes intact. New-image raw-pixel round trips additionally exercise actual MobileNet and both standalone formats.

## 24. Resource management

The shared three-model budget and leases protect loaded heads. Fitting inputs/checkpoints/optimizer remain temporary; registry owns completed weights. Sources/evaluation references intentionally remain session-owned where needed. Imported/restored heads do not acquire a substitute current test set. Camera stop/navigation/model-switch behavior, stale-output rejection, image URLs and tensor cleanup remain the original implementations. Test fixtures with plain objects also verify ownership without framework methods. No worker/backend switch or automatic model eviction is added.

## 25. Automated verification

Pre-change baseline: 50 native tests, five actual pretrained CPU smoke invocations, lint/build and full browser persistence/standalone/camera passed. New `test:core` runs strict compile-time contract checks and architecture tests covering discovery/duplicates/unavailable tasks, metadata/configuration, plain models, shared capacity/leases, cancellation/cleanup, fitted-state/split guards, framework-free JSON persistence/archive/dispatch, additive migration/legacy fixtures and image integration. A dependency-graph test checks new core/engine modules for runtime cycles/framework leakage. See the implementation report for final counts and commands.

## 26. Browser verification

`--architecture` seeds a genuine old native-version-10 record before app startup, verifies the additive upgrade to 20, old archive and generic serializer, opens the five-task selector, runs actual 90-image preparation/training/evaluation, saves/reloads/restores/imports, tests image equivalence, synthetic webcam/navigation cleanup and both standalone examples. Planned tasks remain unavailable. Only synthetic test reference data uses sessionStorage across reload; the product does not persist those references. Network audit covers destinations/payloads/private-phase external requests. Full results are in [browser evidence](phase1f-browser-results.json) and summarized separately from historical measurements.

## 27. Limits and pending manual acceptance

Only images operate. CSV parsing, actual tabular/regression/NLP/K-Means engines, new regression/clustering metric calculations, full project/dataset persistence, workers, professional UI, cloud/auth and deployment are absent by design. Original pending real-photo serialization, physical webcam, repeated target-device latency and 500-image stress acceptance remain pending. Browser storage can be evicted; hashes do not authenticate files; large bundle warning remains. Numerical fixture compatibility and synthetic image tests do not prove real-photo generalization. The user's 379-image/265–57–57, ~27.47 s preparation/~24.04 s training, ~94.74% accuracy/~92.7% macro F1 and save/export success remain user-reported observations, not newly reproduced benchmarks.

## 28. Phase 1G integration

Follow [the engine development guide](ml-engine-development-guide.md). Implement bounded CSV import/schema/target selection first, then deterministic partitions, training-only fitted preprocessing, one stable local logistic classifier and baseline, task-specific evaluation/playground, serializer/restore/archive equivalence and resource/cancellation tests. Audit a tree/forest library only if adding that variant later; do not choose a dependency prematurely. Register operational metadata only after the full adapter passes. Phase 1G has not started automatically.
