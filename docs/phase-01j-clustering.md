# Phase 1J — Clustering implementation report

Implemented locally in December 2026. This phase enables the fifth engine, K-Means, without starting Phase 2. [Manual guide](phase-01j-testing-guide.md), [foundation audit](phase-01-final-ml-foundation-report.md), [implementation plan](phase-01j-plan.md).

1. **Initial architecture audit.** Reviewed the repository, shared engine contracts, Phase 1I persistence/Worker/artifact patterns and Cahier des charges V2 CLU01–06. The original four engines were operational; clustering was catalog-only. The existing 140-test baseline passed sequentially. An initial competing-CPU run exposed an existing autosave timing-sensitive assertion; rerunning unchanged tests sequentially passed. No assertion was weakened.

2. **Reused infrastructure.** Shared CSV import/explorer, numeric/category feature transforms, grouping/random helpers, structured prediction form, operation controller, resource lock, runtime registry/leases, global three-model capacity, artifact repository, ZIP/integrity handling, project session/repository, autosave and common chart components. The clustering transport preserves existing Worker lifecycle semantics with task-specific messages.

3. **Technology/dependencies.** Browser-compatible TypeScript/Float64 arrays implement bounded Euclidean K-Means. No new dependency, Python service, paid infrastructure or TensorFlow requirement was introduced. Existing React/Vite/Dexie/fflate infrastructure remains. Mathematical references: [K-Means and starts](https://scikit-learn.org/stable/modules/generated/sklearn.cluster.k_means.html), [silhouette definition and sampling](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.silhouette_score).

4. **Milestones.** Native algorithm/preparation/metrics; typed adapter/Worker/portable artifacts; additive persistence and five-engine routing; twelve workspace tabs; math/recovery/reference tests; browser reload/export, benchmarks and foundation audit. No PCA or additional clustering algorithm was needed.

5. **Files.** New implementation: `src/ml/engines/clustering/{types,preparation,distance,kmeans,metrics,analysis,runtime,execution,clustering.worker,standalone,artifact,engine}.ts`, `src/projects/{clusteringRepository,clusteringWorkspace}.ts`, `src/features/clustering/{ClusteringStudio,ClusteringPlots}.tsx`. Added clustering native/browser/benchmark/production scripts and fixtures. Modified database schema, core cluster output validation, catalog/typed registry, workspace/project dispatch, App/My Projects/selector, compiler and compatibility assertions, package test command, ESLint browser globals and documentation. Earlier uncommitted phases were retained.

6. **Architecture.** Raw dataset, frozen snapshot, fit/evaluation matrices, K-Means model, assignment result and experiment are separate types. The fitter accepts only fitting vectors, fitted preprocessing and provenance. It never receives targets, source records or held-out vectors. Core remains engine-independent. Manifest input is the encoded vector schema; raw structured schema is carried by frozen preprocessing and its sidecar. Output is cluster count/ID, not classification.

7. **Import/exploration.** Existing bounded UTF-8 CSV importer preserves the original Blob and rows. Types/missing values/duplicates/distributions/outlier warnings are visible. Limits: 10 MB, 10,000 rows, 50 raw columns. Ambiguous delimiters require explicit selection. There is no target column selector.

8. **Feature selection.** Explicit feature checkboxes and type overrides. IDs, dates/free text and outcomes should be excluded. Encoded feature names must be unique. At most 256 encoded dimensions; one-hot growth is bounded. Distances use all selected encoded dimensions regardless of displayed axes.

9. **Cleaning.** Numeric invalid values require explicit exclusion or correction; entirely missing numeric columns fail. Missing numeric values are fitted mean/median, blank categories are explicit. Exact duplicate removal is optional and off by default: repeated observations influence density/means. Constants/outliers are reported, not automatically removed. Original data is never overwritten.

10. **Protocols.** Exploratory fits all eligible observations and labels metrics in-sample. Optional seeded 80/20 held-out validation keeps connected duplicates/equivalent feature vectors/source groups together. Preprocessing and centroids use fitting rows only. Exact split IDs/hash/config/version persist. Repeated K selection on validation is explicitly not an untouched final test.

11. **Preprocessing.** Shared median/mean imputation, standard/min-max/no scaling and frozen categorical one-hot vocabulary. Unknown categories use a bucket or reject. Fitted feature order and statistics restore unchanged; canonical comparisons avoid object-key-order errors after JSON round trips. Matrices are Float64 and capped at 32 MiB.

12. **Distances.** Squared Euclidean sum determines nearest centers and inertia; ordinary square root distances are returned to users. Strict less-than ties choose lowest centroid index. Matching finite dimensions and finite sums are required. A 3–4–5 independent test gives squared distance 25 and distance 5. Extreme overflow/underflow fails with a scaling explanation.

13. **K-Means.** Lloyd assignment/mean update with reassignment after each update. Returned inertia and sizes are recomputed from returned centers. Online means avoid an unnecessary large sum array. Analytical points −1,1,9,11 produce centers 0/10 and inertia 4. Iteration-cap results remain explicitly nonconverged and internally consistent.

14. **K-Means++.** Seeded first observation, then probability proportional to nearest squared distance. Weights are normalized to avoid summation overflow. Initial centers are distinct observed vectors. Random distinct-vector initialization is the optional alternative. K cannot exceed distinct fitting vectors.

15. **Multiple starts.** Independent deterministic derived seeds; all starts report actual inertia/iterations/timing/convergence/recoveries. Lowest fitting inertia wins, with the earliest start breaking exact ties. A failing initialization fails the fit explicitly rather than silently accepting incomplete starts. Evaluation never chooses the winning initialization.

16. **Empty clusters.** Deterministic farthest positive-distance observation is reseeded from a donor with more than one observation, followed by reassignment. Recovery is bounded; impossible/numerically indistinguishable groups fail rather than storing an empty requested cluster. Tests exercise duplicate initial centers directly.

17. **Hyperparameters/convergence.** K 1–10 (default 3), starts 1–10 (5), maximum iterations 1–300 (100), movement tolerance 0?1 (default 0.0001), seed (42), K-Means++/random. Stable assignments or maximum Euclidean centroid shift within tolerance end a start. Real convergence history is retained; no epochs or fabricated loss/accuracy.

18. **Worker/cancellation.** Preparation, fitting, analysis, multi-K and raw CSV work run in dedicated Workers. Owned fitting buffers are copied/transferred; raw records/evaluation/labels are excluded from fit messages. Tokens reject stale completions; Workers terminate on completion/error/cancel. Pure fallback cooperatively checks cancellation, including finalization. Progress counts completed starts and displays actual iterations. Hard distance-coordinate budgets: 250 million per fit and 400 million per multi-K run, with pre-estimates and actual counters including initialization/recovery/shift. Unsupported combinations fail before unbounded work.

19. **Inertia.** Sum of squared distances to the selected centers, in transformed feature units. Fitting inertia controls best-start selection. Held-out inertia uses fixed centers and is not directly comparable across different populations/scalings. Lower fitting inertia alone favors larger K and is not quality certification.

20. **Silhouette.** Euclidean `(b-a)/max(a,b)` mean, singleton contribution zero and zero denominator zero. One effective group or all singleton groups gives null with warning. Exact if bounded; otherwise seeded uniform subset without replacement, at most 500 and at most 20 million pair-coordinate operations. This estimates silhouette on the induced subset, not an exact full-population score. Method, seed, sample/population counts and effective groups are shown. No dense N×N distance matrix is allocated. Independent hand-calculated fixtures verify values.

21. **K exploration.** Candidates use identical frozen rows/preprocessing/protocol and independent starts. K=1 baseline is allowed with undefined silhouette. Inertia elbow and silhouette plots support judgment; a highest-silhouette suggestion is only heuristic. Temporary models never enter runtime/persistent libraries. Completed comparisons attach to the latest matching experiment; a comparison made before any training run is session-only. Cancellation preserves the previous completed comparison.

22. **Visualization.** Deterministic at-most-400-observation scatter sample, selectable transformed axes, all centers, color legend, sizes, elbow and silhouette plots. No PCA, 2D refit or claim that a projection proves separation. Full-partition metrics and profiles are separate from the display sample.

23. **Profiles.** Counts/percentages, observed original-scale numeric mean/median/min/max/missing/histograms, category distributions, transformed centroids, inverse numeric centroids, distance distribution and up to five nearest original-row previews. Empty evaluation clusters have null mean distance. Descriptive observations are measured, not causal/personality labels. Editable names change metadata only and persist with originating experiments; unrelated source rows are never substituted into historical previews.

24. **Playground.** Frozen model-specific structured form; raw input is transformed once and assigned to the nearest immutable center. Returns ID/name, selected/all Euclidean distances and unknown-category warnings. There are no scores, calibrated probabilities or automatic center updates. Independently trained IDs are not semantically aligned.

25. **Raw CSV export.** Separate explicit action, selected original features by default, optional all metadata, cluster ID/name/distance/partition, original row order. Exact source/snapshot/fitted/model revision guards prevent mismatched rows. RFC quoting and spreadsheet-formula protection cover control/Unicode whitespace prefixes; valid negative numbers remain numbers. 25 MiB bound. This intentionally contains raw data, unlike a model ZIP.

26. **Persistence.** Additive IndexedDB version 7 adds clustering workspaces/experiments, reuses tabular source Blobs, leaves versions 1–6 migrations intact. Stores config, active tab, exact snapshot, histories, profiles, K comparisons, names and model associations. Metadata-only listing/lazy restore, transactional source/config writes, CAS revisions and autosave failure/switch protection use shared infrastructure. Duplicate projects get independent identities; shared artifacts survive unlink/project deletion.

27. **Serialization.** Envelope v2 with `datalab-clustering`/`typescript-kmeans`/`datalab-kmeans-json` version 1.0.0, fitted transform, centers, sizes, actual convergence/starts, names, schemas and aggregate evaluation. Validates versions, finite shapes/dimensions/K, distinct centers, positive fitting sizes, fitted statistics and sidecar consistency before registry allocation. No fitting matrices, raw CSV, assignments, private filenames or representative rows are exported.

28. **ZIP/standalone.** Shared bounded ZIP/hash machinery, model card, README and trusted static standalone source. Imported scripts are inert to the importer; re-export regenerates trusted code. Standalone reconstructs raw-input transformation and nearest-center distances without application/database/raw data. Model ZIP is not a project backup. Hash integrity is not authenticity.

29. **Equivalence.** Native and browser tests cover live, IndexedDB restored, ZIP restored and served standalone predictions without retraining. Require identical ID for the same model and per-distance absolute+relative tolerance `1e-9 + 1e-10*abs(reference)`. Four browser scenarios and eight benchmark cases recorded maximum differences of zero. This does not require ID agreement between independently fitted models.

30. **Benchmarks.** [Measured JSON](phase1j-benchmarks.json) includes 150/1,000/5,000/10,000 rows, 2/8/20 dimensions, K 3/5/6, 2/3/5 starts, iteration caps 50/100, held-out and K1–4 comparisons. Worker training includes all starts and separately reports initialization; prep/parse/exploration/analysis, silhouette method/time, warm 100-prediction median/p95, serialization/restore/ZIP sizes/timing and coordinate work are recorded. Approximate main-thread heap excludes Workers and is not peak memory. See generated table below. These are seeded synthetic timings in local headless Chrome, not device guarantees.

31. **New tests.** 27 native clustering tests cover analytical distances/centroids/inertia/silhouette, seeded starts, duplicates/groups, missing/categories/scalers, convergence/empty recovery/work caps, final cancellation, narrow owned Worker messages/error/termination, no-refit prediction, invalid archives, exact-source CSV/formula safety, genuine schema-6 NLP preservation, quota/CAS/duplicate/delete and UCI/synthetic references. Compiler checks reject labels/targets/evaluation/class scores/neural epochs in clustering contracts.

32. **Previous baseline.** The prior 140 native tests passed unchanged sequentially before implementation. Final verification reruns every previous suite plus the new 27. Baseline timing sensitivity is recorded above; assertions were preserved.

33. **Browser integration.** [Clustering results](phase1j-browser-results.json) cover real DOM import/feature/protocol/train/evaluate/scatter/profiles/names/assignment/raw download, exact reload, lazy restore, ZIP/standalone, Worker cancellation/quota/retry and all-five-project switching. [Compiled UI](phase1j-production-results.json) separately checks actual downloads and standalone without `/src` imports. [Compatibility matrix](phase1j-compatibility-results.json) records all existing browser modes plus new clustering workflow/benchmark/production; see final verification for exit codes. Test profiles are isolated; user project data is not used.

34. **Five-engine audit.** All five discoverable engines expose real algorithms and route through My Projects/shared lifecycle/persistence. Existing archive formats remain unchanged, legacy image records survive migrations, schema-6 NLP UTF-8 Blob bytes survive version 7, and switching retains independent sources/history. The [foundation report](phase-01-final-ml-foundation-report.md) distinguishes automated checks, real datasets and open acceptance.

35. **PowerShell commands.** Use `npm.cmd` when execution policy blocks npm.ps1. Run `npm.cmd run test:core`, then `test:projects`, `test:dataset`, `test:training`, `test:evaluation`, `test:persistence`, `test:export`, `test:benchmark`, `test:inference`, `test:tabular`, `test:regression`, `test:nlp`, `test:clustering` sequentially. Also run `npm.cmd run test:ml`, `npm.cmd run lint`, `npm.cmd run build`. With Vite on 5173 and preview on 5174 run `node scripts/browser-smoke.mjs` with each flag recorded in the compatibility JSON, sequentially. The guide includes the three new commands. Browser harness accepts `DATALAB_BROWSER`/`DATALAB_URL` overrides.

36. **Manual instructions.** Follow the [beginner guide](phase-01j-testing-guide.md). All three synthetic CSVs and attributed Iris are bundled; no account or data upload is necessary. Test regular close/reopen and target-device behavior with model backups before relying on persistence.

37. **Limits/open acceptance.** K-Means only: Euclidean compact groups, scale/outlier sensitivity, local minima, bounded dimensions/rows/work and sampled silhouette. No non-Euclidean categories metric, PCA, DBSCAN or auto-optimal K. Unknown categories follow frozen policy. Raw project storage is local and unencrypted; artifacts expose aggregate training information. Physical camera, 500-image workload, target-device, regular close/reopen, real Bank Marketing/TrashNet and broad language checks remain pending from earlier phases. Default NLP logistic SMS validation did not beat majority baseline; do not hide this with tuned synthetic results.

38. **Readiness.** The five-engine local ML implementation is available for review and controlled use. Automated evidence supports integration and portability, not production or complete manual acceptance. Review the pending foundation matrix before advancing. Phase 2 is not started.

39. **Phase 2 recommendations.** Resolve target-device/real-data acceptance and NLP default validation; strengthen portable project backups and quotas, consolidate repeated workspace UI/transport code carefully, profile Worker peak memory and larger-dimension usability, plan accessible final UX and authentication/cloud threat models separately. Do not add infrastructure/deployment automatically.

## Reference results and measurement table

Reproduce the complete checks in PowerShell from the repository root (development server 5173 and preview 5174 must be running in other terminals):

```powershell
foreach ($suite in @('core','projects','dataset','training','evaluation','persistence','export','benchmark','inference','tabular','regression','nlp','clustering')) {
  npm.cmd run "test:$suite"
  if ($LASTEXITCODE -ne 0) { throw "Native suite failed: $suite" }
}
npm.cmd run test:ml
npm.cmd run lint
npm.cmd run build
$modes = @('', '--ui --cpu', '--training', '--evaluation', '--persistence', '--benchmark', '--startup', '--architecture', '--projects', '--tabular', '--tabular-benchmark', '--tabular-production', '--regression', '--regression-benchmark', '--regression-production', '--nlp', '--nlp-benchmark', '--nlp-production', '--clustering', '--clustering-benchmark', '--clustering-production')
foreach ($mode in $modes) {
  $arguments = @('scripts/browser-smoke.mjs')
  if ($mode) { $arguments += $mode.Split(' ') }
  & node @arguments
  if ($LASTEXITCODE -ne 0) { throw "Browser mode failed: $mode" }
}
```

Leave application sources unchanged during browser runs: a Vite reload can invalidate an active DevTools evaluation. The initial project-mode attempt encountered `Inspected target navigated or closed` after a source edit; its failed attempt is preserved separately from the final rerun results. No product assertion was removed to bypass it.

Public Iris: four numeric features, standard scaling, K=3, five K-Means++ starts, seed 42: inertia **141.15417813388657**, exact silhouette **0.46214947389312033**, sizes **50/56/44**, five winning-start iterations. Species excluded entirely. Historical UCI fixture attribution/errata: [dataset notes](../scripts/fixtures/CLUSTERING-DATASETS.md). No species accuracy claim.

Synthetic separated blobs: inertia **0.12882395392348603**, silhouette **0.983245890951548**, sizes **50/50/50**. Overlapping fixture silhouette **0.665550725328781**. Synthetic customers without plan: inertia **7.578139240642153**, silhouette **0.88230451769212**. Adding plan changes the geometry and silhouette; do not compare those as the identical feature experiment. [Native reference measurements](phase1j-reference-results.json).

| Rows | Dimensions | K / starts / cap | Fit ms | Init ms | Analysis wall ms | Warm p95 ms | ZIP bytes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 150 | 2 | 3 / 5 / 100 | 12.1 | 4.9 | 84.4 | 0.1 | 6874 |
| 1000 | 2 | 3 / 5 / 100 | 36.3 | 19.7 | 104.3 | 0.1 | 6880 |
| 5000 | 2 | 3 / 5 / 100 | 95.4 | 53.2 | 140.8 | 0.1 | 6873 |
| 10000 | 2 | 3 / 5 / 100 | 141.5 | 79.9 | 242.8 | 0.1 | 6886 |
| 1000 | 8 | 5 / 3 / 100 | 79.5 | 10.3 | 162.4 | 0.1 | 9660 |
| 10000 | 8 | 5 / 3 / 50 | 696.0 | 144.6 | 606.5 | 0.1 | 10456 |
| 10000 | 20 | 6 / 2 / 50 | 1277.5 | 211.0 | 1474.1 | 0.1 | 14109 |
| 10000 held-out | 2 | 3 / 5 / 100 | 135.5 | 81.1 | 245.2 | 0.0 | 6876 |

Environment: Windows 10, headless Chrome 158 (SwiftShader for image compatibility), Node 24.24.0. Timings above are one measured run, not confidence intervals. Worker fit times exclude Worker startup; analysis wall includes reconstruction/startup/profiles. Main-thread heap ranged approximately 47?136 MB in this run and excludes Worker memory.

Final verified result: **167 native tests, 21 browser modes, strict TypeScript, ESLint, production build and the real MobileNet smoke check passed**. [Verification record](phase1j-verification.json); [initial browser attempt history](phase1j-initial-browser-attempts.json). All browser modes recorded zero non-read requests, request payloads and external requests during the private phase. Initial public image model downloads are explicitly allowed.
