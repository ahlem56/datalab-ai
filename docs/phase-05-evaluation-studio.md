# Phase 5 — Evaluation Studio

## Audit and scope

Reviewed the V2 evaluation/scientific-integrity requirements, the five evaluation services, image evaluation registry/consultation tracking, structured persisted experiments, original-source reconstruction, Phase 4 validation-only comparison, inference and portable model contracts. Existing classification reports, confusion counts, majority baselines, numerical errors/mean baselines, residual plots, cluster profiles/scatter and K exploration were reused.

The first baseline attempt encountered the previously observed image autosave timing assertion (`pending` instead of `failed`). The complete regression subsequently passed with the unchanged assertion. No test or model-save assertion was weakened. The existing 214 tests and new focused suite provide the regression evidence; exact final counts are in the verification file.

No Phase 6 work is included. No evaluation algorithm, training behavior, learned parameter, partition protocol or model archive format was replaced.

## Functionality

- Shared seven-section Evaluation Studio for Image Classification, Tabular Classification, Text Classification, Regression and Clustering: Model Selection, Performance Overview, Detailed Metrics, Visual Analysis, Error Analysis, Recommendations and Evaluation Report.
- Selected experiment/model, algorithm, configuration, original snapshot/source identity, protocol, evaluated count, date and completed/history status. Missing or incompatible source/model prerequisites have explanations. Imported models can still predict independently; they are not silently associated with a new local evaluation dataset.
- Stored evaluation history can be opened without restoring weights or recalculating results. Historical examples use only the exact original dataset ID **and** content hash. Reimporting identical bytes creates a different source identity and does not silently reconnect old rows. Existing stored metrics remain available.
- Measured classification cards: accuracy, macro precision/recall/F1, weighted F1, available loss and correct/incorrect counts. Each has a short explanation. The per-class table includes support, TP/FP/FN and identifies zero-denominator cases while preserving the engine’s stored zero convention.
- Accessible, keyboard-operable confusion matrices with actual rows/predicted columns, measured counts, row normalization, explicit correct/incorrect labels and cell-to-example filtering. Empty rows have undefined normalized percentages rather than an invented zero percentage.
- Searchable/paged correct/incorrect example tables, actual/predicted class filters, real uncalibrated scores, original image previews, selected tabular inputs and text samples. No artificial explanation is generated. At most 25 matching rows are rendered per page.
- Regression MAE/RMSE/MSE/R², units and the training-mean baseline. Existing actual/predicted, ideal-reference, residual and error-distribution charts are reused. Largest measured errors can be searched and filtered by minimum absolute error. Empty/non-finite chart inputs are guarded; scaled coordinates avoid overflow for extreme finite values. No regression accuracy or confidence intervals are invented.
- Clustering inertia, silhouette, exact/sampled/undefined scope, population/sample size, cluster sizes, frozen centroids and convergence. Existing selected-axis scatter, original cluster profiles, feature distributions and genuine K exploration remain accessible. Analysis hands its actual row-level result back to the existing visualization component. No supervised metrics are added to clustering, and selected axes are not described as the full fitted feature space.
- Same-partition baseline tables/differences. Structured engines reuse stored baseline metrics. Image majority baselines are derived using the original frozen training labels and the recorded evaluated labels through the existing classification metric function; older records without that provenance show unavailable baselines.
- Transparent advisory observations about baseline improvement, sample/support limitations, uneven support, difficult classes, numerical errors, undefined R², convergence and cluster separation. Every item states the observation, a possible meaning and a suggested action. Sample/support/imbalance review criteria are explicit heuristics, not universal quality thresholds or production guarantees.
- Current consultation context conservatively warns when other experiments have also evaluated the same source. The originally recorded evaluation mode is retained separately in report metadata. Phase 4 ranking remains validation-based; reports and dashboards never feed final-test results into automatic selection.
- Continue to Playground selects the existing prediction route and is available only when the appropriate weights are loaded. Viewing another experiment’s history does not enable a misleading handoff to unrelated weights. Standalone prediction remains available without forcing evaluation.

## Evaluation execution and persistence

Existing evaluation services remain authoritative for snapshot validation, feature order, frozen label mapping, operation ownership, cache reuse and artifact leases. Image, NLP and clustering retain their existing supported cancellation paths. Tabular/regression evaluation is a bounded synchronous implementation; the UI shows an indeterminate operation and explicitly does not claim mid-computation cancellation or a measured per-row progress percentage.

No new persistent tables, indexes or schema versions were introduced. Image results use `evaluationRegistry` and the existing project evaluation records/consultation manifests. Structured results remain attached to their original persisted experiment snapshots. Cached supervised results are reused by the existing services. Cluster aggregates/profiles reopen from storage; point-level scatter is reconstructed on explicit analysis rather than guessed or automatically refitted.

Original detailed tools remain in collapsible diagnostics, including existing specialized controls, imported-model history, image timing/memory data, residual controls and cluster tools. Dataset Studio and Training Studio are not redesigned.

## Reports and private data

Download JSON, CSV or readable printable HTML; the browser’s Print command can save the HTML as PDF without a PDF dependency. The report contains actual aggregates, same-sample baseline, class/confusion or cluster analysis, project/model/experiment references, original source/snapshot provenance, configuration, date, recorded mode, current exploratory context, advisory recommendations and limitations. Image test-manifest and checkpoint references are included where recorded.

Report building uses an explicit field whitelist. Original images, raw CSV/text examples, feature category dictionaries and NLP vocabularies are excluded by default. Individual examples must first be selected, then explicitly enabled for export. Only those selected examples’ available text/inputs/metadata/scores are included; image files/preview Blobs are never embedded. Selection resets when switching evaluation views. Labels, feature names and configuration metadata can still be sensitive and must be reviewed before sharing.

CSV cells quote/escape embedded quotes and neutralize formula-like string prefixes, including leading whitespace/control characters. Numeric measured values remain numeric. HTML escapes every untrusted value and includes no script or remote resource. Non-finite numbers become null in structured JSON and are labeled unavailable/undefined in the interface. Print layout uses readable tables, class/confusion reports and observation/explanation/action paragraphs.

## Architecture and files

New `src/features/evaluation-studio/`:

- `model.ts`: metric help/formatting, readiness, normalized cell/filter helpers, advisory rules and whitelist-based JSON/CSV/HTML reports.
- `adapters.ts`: typed projections of existing engine records, exact-source preview guards and the image training-majority baseline.
- `EvaluationStudio.tsx` and `evaluation-studio.css`: common accessible sections, matrix interactions, example filtering/pagination, selected-example opt-in and downloads/print view.
- `StructuredEvaluationStudio.tsx`: adapters to four existing workspaces/registries, evaluation history, progress/cancellation and specialized plot links.
- `ImageEvaluationDashboard.tsx`: image project/run/registry projection, compatible restored-source lookup and history display.

Integration changes are limited to the four structured studios, `EvaluationPrototype`, numerical plot guards, browser evaluation selectors/harness, ESLint browser globals and the `test:evaluation-studio` npm script. The browser harness now waits for the mounted workspace instead of an obsolete caption; all numerical, privacy and unchanged-weight assertions remain. New focused/native and five-engine browser tests are `scripts/evaluation-studio.test.mjs` and `scripts/browser-evaluation-studio.mjs`. No dependencies changed.

## Validation and limitations

Validation passed: **233 native tests (214 existing + 19 focused), 25 actual browser modes, strict TypeScript/production build and ESLint**. See [verification](phase5-verification.json), [browser attempts and results](phase5-compatibility-results.json), [five-engine evaluation details](phase5-browser-results.json), [desktop screenshot](phase5-evaluation-desktop.png) and [mobile screenshot](phase5-evaluation-mobile.png). Earlier failures and focused reruns remain recorded. All latest browser modes recorded zero non-read requests, payload requests and external requests during the private phase, with public pretrained downloads explicitly separated. New native tests cover metric/undefined display, matrix normalization/cell filters, residual filtering, baselines and guidance (including tied recall), exact-source guards, report privacy/selection, formula injection/HTML escaping, immutable trained parameters, cache reuse and reopen/history behavior. The new browser mode exercises all five engines, actual stored metric/report equality, interactions, replacement-source blocking, saved history, Playground navigation and unchanged image head/backbone weights. Existing suites continue to cover cancellation, leakage, standalone inference and portable ZIPs.

The first new browser attempt held a DOM reference across the image result panel’s remount. Its reference was corrected without changing the numerical, privacy or weight assertions. The Training Studio regression completed its functional checks but initially flagged eager public backbone downloads after the shortened startup wait. Both studio scenarios now explicitly finish public dependency warm-up before the private source/fitting/evaluation phase; strict zero-write/payload/private-external assertions remain. Initial chart prop-reassignment and control-character-regex lint findings were fixed rather than suppressed.

Synthetic CSVs/images demonstrate integration, not real-world model quality. Physical cameras, real datasets/languages, screen-reader review, native print/PDF dialogs, intended spreadsheet applications, target-device stress and the earlier 500-image/regular close-reopen acceptance remain manual. Browser print tabs can be blocked by browser settings; downloadable HTML is the fallback. Full-source inspections and synchronous classical evaluation can briefly occupy the main thread at the existing caps.

Original data history is not automatically archived. Historical aggregates remain when source data changes, but missing original inputs cannot be reconstructed. Imported models retain their existing historical metadata in the original diagnostic/Playground tools and do not gain a fabricated fresh local evaluation. Formal cross-run cluster stability is unavailable unless genuinely measured; recorded K/internal measures are advisory. Existing bundle-size advisories remain. Phase 6 has not started.

## Run

`npm.cmd run dev` serves the application. Run `npm.cmd run test:evaluation-studio`, the existing native scripts, `npm.cmd run lint`, `npm.cmd run build` and `npm.cmd run test:browser -- --evaluation-studio` (development port 5173). Existing production modes require preview on 5174. See [the five-engine manual guide](phase-05-testing-guide.md).
