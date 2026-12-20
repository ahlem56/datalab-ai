# Phase 3 — Dataset Studio

## Audit and boundaries

Reviewed the V2 workspace/data requirements RF-03–RF-08, Phase 2 layout/navigation, all five dataset adapters, structured workspace transactions, image annotations/cache, text normalization, exact split reconstruction and snapshot/source validation. Existing CSV parsing, image validation, preprocessing, grouping/stratification, leakage checks, operation locks, preparation Workers and IndexedDB services remain authoritative.

The initial regression attempt encountered the previously observed image automatic-save timing race (`pending` before expected `failed`) while build work competed for CPU. The unchanged assertion passed in the complete isolated final run. This was not bypassed by relaxing persistence assertions.

No new ML algorithm, learning protocol, model format, database schema, dependency, cloud service or authentication was introduced. A UI runtime-readiness gate now waits for the existing TensorFlow backend initialization before mounting image memory diagnostics, preserving CPU fallback rather than triggering a premature backend read. Phase 4 is not started.

## Implemented

- Common Dataset Studio navigation: Overview, Data Import, Data Preview, Data Quality, Labels and Features, Preparation, adapted to images and the four CSV engines.
- Summaries show actual rows/images, selected inputs, classes where applicable, empty cells, duplicates, source size/revision, preparation status and available source/snapshot identity. Image readiness checks the original source/configuration, not simply whether an old prepared matrix exists.
- CSV drag/drop and file selection retain the strict parser/limits, explicit delimiter/decimal controls and required headers. Existing data replacement requires confirmation and offers an original-source backup. Counts distinguish file-level acceptance/rejection from parsed rows. Progress is indeterminate because the parser does not report percentages. Cancellation checks before reading/after decoding/hashing and before replacement; an atomic save already begun finishes safely.
- Image folders have an explicit class-assignment preview before import. Confirmation reuses existing class validation and image import, with real progress and aggregate accepted/rejected reasons. Nested files are grouped by immediate parent folder as explicitly displayed. Unsupported browsers can use normal file import/manual labels.
- Paginated 25-row previews add search, detected types, sorting, included/excluded/missing/duplicate filters, stable original row IDs, batch exclusion and restoration. Search/sort never reorder stored data. Exclusions persist through existing preparation configuration and invalidate snapshots.
- Real observed numeric summaries, ten-bin histograms, category/target counts and pairwise Pearson correlations for the first twelve selected numeric features. All are exploratory, before imputation; they do not fit scalers, vocabularies or encoders. Undefined correlations remain undefined.
- Quality cards explain empty/invalid cells, duplicates, conflicting raw selected inputs/targets, constants, high cardinality, potential identifiers/leakage, imbalance and IQR outliers. They identify original row IDs or affected columns, distinguish recommendations from supported blocking checks, and offer explicit review/exclusion. Engine-specific preparation still performs full validation. No outliers or columns are removed automatically. Previews/quality counts describe source rows not explicitly excluded; configured automatic cleaning may reduce the actual frozen partition counts.
- Text adds searchable samples/lengths, actual token/frequent-term exploration, normalized duplicate/conflict checks and existing vocabulary controls. Selected label correction and whole-class renaming create an explicit new editable CSV source. The original Blob remains immutable during the edit; old runs/models retain their frozen provenance. Old-source evaluation is rejected after a source change instead of silently evaluating unrelated data. For continued evaluation of old runs, keep the original project and edit a duplicate; reimporting a CSV creates a new source identity and does not automatically reattach historical snapshots.
- Image preview adds filename search and per-image labeling/duplicate/conflict/resolution indicators, retaining selection, group annotations, class management and batch labels. Batch exclusion deliberately uses the existing unlabeled state; reassign a class to restore inclusion. Image/class removal requires confirmation.
- Preparation checklists show source/configuration prerequisites, actual frozen partition sizes/class distributions, encoded dimensions and timestamps. Existing seed, ratios, group-aware splitting, fitting-only preprocessing, image feature cache, cancellation and recovery remain in place. Current settings are summarized in plain text while optional cleaning, preprocessing, tokenization, vocabulary and split parameters are collapsible. Ready datasets provide **Continue to Training**.

## Architecture and files

`src/features/dataset-studio/` contains pure inspection/folder-plan helpers, shared dataset navigation, overview/quality/preparation panels, text label tools, folder preview and styles. `features/structured/CSVImport` and `DatasetExplorer` are reused by all four structured studios. The existing image component remains the owner of original files and image preparation; its underlying services were not replaced.

`StructuredWorkspace.import` adds an optional abort signal; existing callers remain compatible. Its new protected row-revision method uses the same strict importer and transactional writer, preserving configuration while invalidating preparation. `NLPWorkspace.editLabels` validates rows/labels and delegates to that path. UI import callbacks now propagate errors directly to the importer so a rejected file cannot be displayed as accepted.

App/WorkflowNav and the four studios receive dataset routes and presentation integration. The CSV parser adds cancellation boundaries, not a new parsing protocol. Tests and browser navigation selectors are updated for the real routed interface. `package.json` adds only `test:dataset-studio`; no dependency was installed.

## Validation

The final native run passed **189 tests: 172 existing plus 17 new Dataset Studio tests**. New tests cover independent statistics, numerical extremes, correlations, original row identity, missing/duplicate/invalid data, malformed/oversized/cancelled CSVs, folder planning, immutable originals, atomic label revisions, exact snapshot retention on cancellation, reload and frozen-model safety after edits.

All **23 browser modes passed** after focused reruns, including the 22 existing compatibility modes and the new Dataset Studio mode. Legacy database migration, saved-model reload and standalone prediction equivalence passed. Earlier failed attempts remain recorded in the compatibility evidence.

The new browser mode `--dataset-studio` passed complete workflows for all five engines. It imported 150 synthetic rows per structured task, previewed/excluded/restored rows, prepared exact partitions, verified training handoff, cancelled CSV replacement and rejected malformed replacement without losing the prepared source. The text case corrected a label and verified invalidation. The image case confirmed two inferred folder labels, imported 60 real synthetic PNGs, rejected one corrupt image, prepared real MobileNet features, verified 60 cache hits/zero misses on retry, and restored originals/labels/readiness after reload. These are synthetic integration results, not real-world model-quality or physical-camera acceptance.

Current build, ESLint and browser regression outcomes are recorded in [verification](phase3-verification.json) and [browser compatibility evidence](phase3-compatibility-results.json), including earlier attempts and focused reruns. Earlier reports' passing browser counts are historical and are not substituted for this run. The existing large-bundle advisory is retained. Reviewed screenshots: [desktop](phase3-dataset-desktop.png) and [mobile](phase3-dataset-mobile.png).

## Limits and manual acceptance

CSV inspection remains bounded to existing 10 MB/10,000 rows/50 columns, with 25 displayed rows and at most twelve selected numeric correlation inputs. Some analysis/parsing is synchronous and can briefly occupy the main thread near maximum size; no fake per-row progress is shown. Correlation is descriptive, not causal, and outlier rules are review aids rather than truth.

There is one editable CSV source, not an automatic raw-source history archive. Before correcting labels or replacing data, download the current original if old-source replay is required. Models and recorded provenance persist; exact old-source evaluations require their original data. Image exclusion stores the existing unlabeled state rather than a separate remembered previous-label overlay. Source/feature selections/settings persist; transient search, page and checkbox selection are view state.

Folder picking is browser-dependent; automated folder tests supply controlled relative-path metadata rather than operating the native OS picker. Complete screen-reader/manual keyboard review, real datasets, 500-image/target-device stress, regular close/reopen and physical cameras remain pending. Old public-data and language-quality limitations from Phase 1 remain unchanged. Review manual acceptance and any remaining automation compatibility failures before deciding Phase 4 scope.

## Run

```powershell
npm.cmd run dev
npm.cmd run test:dataset-studio
npm.cmd run lint
npm.cmd run build
node scripts/browser-smoke.mjs --dataset-studio
```

The browser test expects development on 5173. Production modes use preview on 5174. See [beginner guide](phase-03-testing-guide.md) for the exact task flows and [Phase 1J report](phase-01j-clustering.md) for the full regression command loop.
