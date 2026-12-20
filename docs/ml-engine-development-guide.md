# Developing a DataLab ML engine

Phase 1F provides the architecture. Phase 1G adds tabular classification with Logistic Regression, CART and Random Forest. Phase 1H adds operational numerical regression with Linear/Ridge QR and a regression forest. Phase 1I adds sparse TF-IDF Naive Bayes/logistic text classification. Phase 1J adds seeded K-Means with no target labels, fit-all/held-out validation protocols and portable nearest-centroid assignment. All five adapters are integration references. See the [foundation audit](phase-01-final-ml-foundation-report.md).

## Module boundaries

```text
React diagnostics
  -> engines/registry.ts (typed discovery and availability)
  -> engine adapter (capabilities and task-specific operations)
  -> local algorithm/preprocessing implementation
  -> core lifecycle, ownership, artifacts, measurements
```

Core modules must not import React, TensorFlow.js or an engine runtime. Shared contracts preserve concrete engine signatures through a typed registry; do not erase an engine into an `any` model or accept unchecked casts. Use a small adapter and composition, not a universal model inheritance hierarchy. Keep algorithms outside components.

## Integration steps

1. **Define the task and its data.** Reuse the existing five task identifiers. Add raw/prepared/fit/evaluation/inference types under the engine directory. Tabular classifiers have categorical targets, regressors numerical targets, clustering no mandatory labels. A CSV file is an input format, not a task or runtime. Do not put raw file/row/test data into a universal bag of optional fields.
2. **Validate import and schemas.** Add a bounded, modality-specific importer and explicit row/column/text validation. Preserve original data. Reject duplicate field names, target-as-feature, missing/invalid targets, unsupported values and resource limits. New CSV/text caps in V2 are proposals to validate, not already certified limits. Do not reuse image minimums as tabular eligibility rules.
3. **Freeze identity and partitions.** Create dataset/version/snapshot references and reproducibility metadata. Choose a seeded protocol appropriate to the task; classification may stratify, related rows must group, regression need not stratify, clustering can fit-all or use a declared holdout. Temporal data requires chronological ordering. Shared metadata/group/random helpers can be composed; do not pass image-specific file structures to a CSV splitter.
4. **Fit preprocessing on training only.** Implement fixed or fitted preprocessing contracts. Fit imputation, scalers, encoders or vocabularies using only `TrainingData.fit`. Freeze ID/version/parameters and `fittedOn: {snapshotId, partition:'train'}` (or `'fit'` for clustering). Apply unchanged state to validation/test/inference. Declare unknown-category/token behavior. Never silently refit on a prediction. Include feature order/schema and learned state in the artifact.
5. **Choose one actual local algorithm.** Implement it or audit a browser-compatible free dependency's license, maintenance, bundle size, determinism, bounds, serialization and cleanup. TF.js is optional. No paid API or Python backend is needed. Use a worker when practical for CPU algorithms; shared Worker transport now provides termination, stale-token isolation and owned transfer buffers; preserve cancellation and lifecycle ownership.
6. **Keep fitting narrow.** The training contract must contain fit data and optional validation, never a reserved test partition. Keep independent evaluation ownership outside the fitter. Use strongly typed algorithm configuration; expose real progress only. A closed-form solver may have stage/indeterminate progress and no epochs, batches or checkpoint.
7. **Own models explicitly.** Instantiate `RuntimeModelRegistry<RuntimeModel, Handle, Context>` with an engine disposer and **`loadedModelCapacity`** so production engines share the existing three-model budget. Acquire a lease for evaluation/inference/serialization; release in `finally`. Do not dispose a borrowed object. Failed/cancelled fitting must dispose its unregistered result. The shared registry invokes synchronous disposal; finish/await any asynchronous engine shutdown before final removal. Keep persistent deletion distinct from runtime removal.
8. **Bridge lifecycle/experiments.** Use `OperationController.run`, progress variants, cancellation mode, clock, errors and LIFO cleanup. The expensive operation needs the shared `mlOperations` lock; register its release as cleanup or delegate to a service that owns it, never acquire the same lock twice. Algorithms with deferred/no cancellation must advertise that limitation. Record real run IDs, task/algorithm/version, configuration, snapshot/preprocessing/runtime, metrics if available, timing/resources/failure and model/evaluation references. Do not generate a fictitious training history.
9. **Evaluate and predict by task.** Use the original snapshot/protocol; reject incompatible or missing test data. Shared classification counts support hard labels and optional probability-derived loss; do not invent probabilities. Reuse the regression metrics and clustering Euclidean/inertia/silhouette helpers where appropriate. Report undefined R²/silhouette as undefined/null with warnings. Numerical values and cluster IDs are not class scores; camera and abstention are image/score capabilities only.
10. **Implement an engine-owned serializer.** Supply `identity`, exact allowed files, `serialize(model)` and `restore(unknown)`. Validate envelope, runtime, algorithm/format versions, learned preprocessing, schemas, array lengths/types/finiteness, model structure and resource bounds **before** allocating a runtime. JSON trees, coefficients, statistics, vocabulary or centroids do not require model.json/weights.bin. Deserialize only known structures and trusted registered handlers. No executable expressions or imported archive scripts.
11. **Use common persistence/archive services.** `ArtifactRepository` stores envelope headers/files atomically in the additive engine stores and shares the legacy model quota. `SerializerRegistry` chooses an exact task/engine/algorithm/format/version. `exportModelArchive` / `inspectModelArchive` handle bounded ZIP extraction, manifest and file integrity. Include a truthful Model Card, history/evaluation provenance, dependencies and a working engine-specific standalone example. A SHA-256 digest is not a signature. Re-export must regenerate trusted code and exclude raw/private data by default. Listing must stay metadata-only; restore is explicit.
12. **Declare metadata and register last.** Add an `AlgorithmDefinition` with actual version/status/runtime, requirements, typed parameter metadata, metrics, output, limits and persistence. Add capabilities reflecting implemented operations. Extend the typed map in `engines/registry.ts`, then register the adapter only after the implementation works. The registry rejects metadata-only operational placeholders and mismatched algorithms/tasks. Planned entries remain visible but uncallable. UI actions derive availability/capabilities from the registry/catalog.
13. **Test before opening the workflow.** Add compiler checks for wrong task/model/config/output combinations; native tests for failure, cancellation, disposal and training-only preprocessing; deterministic split/leakage tests; analytical metrics/baselines; round-trip fixtures; malicious/oversized archives; browser reload/import/playground and bounded stress tests. Re-run all image regressions. Separate real algorithm evidence from test-only adapters and synthetic fixtures. Record environment and pending physical/real-data acceptance honestly.

## Minimal non-TensorFlow adapter example

This illustrative composition wraps an **injected solver**; no regression algorithm is supplied or exposed as available by Phase 1F. Its model is a plain TypeScript value and needs no MobileNet/TensorFlow methods. A complete engine additionally needs dataset/preprocessing, evaluation and serialization implementations.

```typescript
import { RuntimeModelRegistry, loadedModelCapacity } from '../core/registry/ModelRegistry'
import type { TrainingData } from '../core/types/datasets'
import type { TrainedModelHandle } from '../core/types/results'
import type { OperationContext } from '../core/lifecycle/operation'

type FitRows = {
  readonly features: readonly (readonly number[])[]
  readonly targets: readonly number[]
  readonly preprocessingId: string
}
type Config = { readonly regularization: number }
type LinearState = { readonly coefficients: readonly number[]; readonly bias: number }
type Handle = TrainedModelHandle<'regression'>
type Solver = {
  readonly version: string
  fit(rows: FitRows, config: Config, signal: AbortSignal): Promise<LinearState>
  predict(model: LinearState, row: readonly number[]): number
  dispose(model: LinearState): void
}

export function regressionOperations(solver: Solver) {
  const store = new RuntimeModelRegistry<LinearState, Handle, undefined>(
    model => solver.dispose(model), loadedModelCapacity,
  )
  return {
    async train(data: TrainingData<'regression', FitRows>, config: Config,
                context: OperationContext): Promise<Handle> {
      context.throwIfCancelled()
      store.assertCapacity()
      context.stage('training')
      context.report({ kind: 'indeterminate', message: 'Fitting local solver' })
      const owned = await solver.fit(data.fit, config, context.signal)
      try {
        context.throwIfCancelled()
        const handle: Handle = {
          id: crypto.randomUUID(), task: 'regression',
          engineId: 'example-regression', algorithmId: 'example-linear',
          runId: crypto.randomUUID(), snapshotId: data.snapshotId,
          preprocessing: { id: data.fit.preprocessingId, version: '1' },
          runtime: { id: 'typescript-solver', version: solver.version },
        }
        store.register(owned, handle, undefined)
        return handle
      } catch (error) { solver.dispose(owned); throw error }
    },
    predict(model: Handle, row: readonly number[]) {
      const lease = store.acquire(model.id)
      try { return { kind: 'numerical' as const, value: solver.predict(lease.model, row) } }
      finally { lease.release() }
    },
    dispose(model: Handle) { store.remove(model.id) },
  }
}
```

Production fitting must validate finite feature/target arrays, dimensions/configuration/schema and frozen preprocessing before calling the solver. Use the shared operation coordinator at the outer service boundary and preserve the actual experiment run ID rather than the standalone example's locally generated one. Bind algorithm capabilities to real solver support; do not claim interruptibility if a solver ignores AbortSignal. No example solver or fixture is registered in the app.

## Serializer/version checklist

Do not confuse database schema **4**, envelope version **2.0.0**, legacy image format/serializer **1.0.0**, engine/algorithm version and runtime library version. A format name/version identifies the actual payload structure; a runtime version identifies its implementation dependency. All must be checked by the engine serializer. A supported task alone does not authorize an unknown format.

The common envelope contains task/engine/algorithm/runtime, serialization identity, frozen preprocessing, input/output schema, metadata, original run/snapshot/evaluation IDs, compatibility requirements and per-file hashes. The archive adds manifest/checksum files and never executes included code. Preserve old bytes on failed validation/migration. Changing preprocessing semantics needs a new identity/version and an explicit compatibility decision, not silent substitution.

Image exports remain Phase 1E compatible by default. The generic image envelope is also readable/importable and has a separately generated plain-JS header/binary example. Future engines should not reuse that example unless they truly use its exact runtime/input contract.

## Suggested Phase 1G order

Bounded CSV/schema/target import → quality/provenance/group identity → deterministic split → training-only imputation/encoding and unknown-category policy → one local logistic implementation → majority baseline and classification metrics → row Playground → serializer/local save/reload/export/import/equivalence → failure/cancellation/worker/resource tests → measured browser limits. Audit tree/forest variants only after the first full path is stable. Do not open a planned engine based on catalog metadata alone.

## Commands

```powershell
Set-Location 'C:\Users\Ahlem\Desktop\DataLab Project\datalab-ai'
npm.cmd run test:core
npm.cmd run test:dataset
npm.cmd run test:training
npm.cmd run test:evaluation
npm.cmd run test:inference
npm.cmd run test:persistence
npm.cmd run test:export
npm.cmd run test:benchmark
npm.cmd run test:ml
npm.cmd run lint
npm.cmd run build
# Start Vite separately before browser modes:
npm.cmd run dev -- --host 127.0.0.1
node scripts/browser-smoke.mjs --architecture
node scripts/browser-smoke.mjs --evaluation
```

`core-fixtures.mjs` contains controlled constant-returning non-TF adapters used only to test contracts. Those are not learning algorithms, accuracy benchmarks, dependencies or operational project types. Never import them from production. `core-type-tests.ts` is compiled by `test:core` and never runs in the app. The Phase 1E compatibility fixtures are frozen pre-migration artifacts; do not regenerate them as part of the test command.

## Operational tabular reference (Phase 1G)

`engines/tabular-classification` provides strict CSV/schema types, duplicate/group-safe splitting, train-only fitted preprocessing, pure TypeScript solvers, a module Worker with train/validation buffers only, common metrics, versioned JSON artifacts and a trusted literal standalone runtime. `projects/tabularRepository.ts` and `tabularWorkspace.ts` adapt shared project headers, Autosave, revision conflicts, model links and task switching without forcing CSV into image structures. Database 4 adds three stores; image formats are unchanged. Shared model capacity remains three.

The logistic path passed full browser persistence/ZIP/standalone checks before CART/forest were registered. Regression now reuses feature fitting, connected-row grouping, Worker transport, structured repository/session and common CSV UI. It has its own finite target transform, non-stratified grouped protocol, numerical metrics and versioned serializer. Do not advertise a future algorithm merely because it appears in the catalog. Imported scripts remain inert; standalone code is regenerated from trusted literal source so minified production builds cannot break helper references. The compiled-UI acceptance exports and serves an actual ZIP without any `/src/` imports.

`npm.cmd run test:tabular` covers actual algorithms, analytical references, leakage, failures and v3 image-project migration. Browser modes: `--tabular`, `--tabular-benchmark`, `--tabular-production` (preview port 5174). See the [Phase 1G report](phase-01g-tabular-classification.md) and [manual guide](phase-01g-testing-guide.md).

## Operational regression reference (Phase 1H)

`engines/regression` separates target transformation, numerical metrics, QR and squared-error CART from shared feature preprocessing. `ml/tabular` contains task-neutral feature/group/Worker helpers; it must not acquire classifier labels. `projects/structuredRepository.ts` and `structuredWorkspace.ts` share CSV persistence and lifecycle while task hooks own snapshots, fit and model semantics. Database v5 adds two regression stores; source CSV is stored once per project in the existing source store. Regression history stores solver summaries, not another model-weight copy.

Expose only real algorithm parameters/progress: Linear/Ridge use intercept/rank tolerance/(alpha), QR column stages and finite coefficients; forest uses tree controls/counts. Typed numerical results and MAE/MSE/RMSE/R? must never pass through classification labels/probabilities. Training receives only copied train/validation buffers. Restore/export/standalone must invert the frozen target transform and retain units, checked with absolute plus relative tolerance. `test:regression`, `--regression`, `--regression-benchmark`, `--regression-production` exercise the implementation. See the [34-point report](phase-01h-regression.md).

## Operational NLP reference (Phase 1I)

`engines/text-classification` owns Unicode/tokenizer versions, quality checks, frozen training-only vocabulary/IDF, sparse vectors and categorical NLP models. It reuses the CSV/parser, connected stratified splitter, classification metrics/softmax, Worker transport, lifecycle and structured persistence. Schema v6 adds only NLP workspace/experiment stores; source documents reuse the existing CSV store. No text package, TensorFlow requirement or external NLP service is added.

Keep pure math in `runtime.ts`/`solver.ts` and Worker factories in `execution.ts`; Worker entry points must import the pure runtime, since importing several mutually referring Worker factories can cause circular Vite Worker bundles. Preparation and evaluation have their own cancellable Worker scopes. Fit inputs own only train/validation sparse features and frozen parameters. Never allocate unbounded documents-by-vocabulary matrices. Enforce candidate-term/nonzero/parameter/work/metadata/serialization budgets together, and report approximate heap scope honestly.

NLP inference restores the exact Unicode/stop-word/N-gram/DF/TF/L2 state, returns stable class mappings with uncalibrated scores and warns on unknown/zero vectors. Export regenerates trusted literal standalone code. Predicted output must carry the selected runtime identity in the UI so switching/training models cannot display an older model result. Keep imported text as React text content, not HTML. New checks: `test:nlp`, `--nlp`, `--nlp-benchmark`, `--nlp-production`. See the [report](phase-01i-text-classification.md) for formulas, independent references, real-data/default-model limitations and manual acceptance.

## Clustering reference

The clustering adapter reuses CSV import and frozen feature transforms. Its fitting input contains only fitting vectors, fitted preprocessing and provenance. Evaluation rows remain outside training. The manifest input is an encoded vector; the raw structured-input schema is supplied by the frozen preprocessing and input-schema sidecar. Output is cluster ID/name and Euclidean distances, never probabilities. Temporary multi-K models do not occupy the global three-model registry. Keep exact split IDs and compare fitted state canonically after serialization. See `src/ml/engines/clustering/` and `scripts/clustering.test.mjs`.
