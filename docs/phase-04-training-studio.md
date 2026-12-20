# Phase 4 — Training Studio

## Audit and scope

Reviewed V2 RF-09–RF-16, the five engine capability/configuration contracts, image run manager/checkpoints/registry, structured Workers and operation controller, frozen snapshots, train-only fitted preprocessing, project autosave/artifact links and existing experiment/comparison screens. The existing 189-test native baseline passed. Existing fitting, cancellation, checkpoint selection, serialization and resource budgets remain authoritative.

Training screens already supported the actual algorithms, measured progress, local history and explicit final evaluation. The main gaps were guidance, shared organization, beginner configuration, fair comparison, workspace notes and a bounded comparison queue. No Phase 5 work is included.

## Implemented

- Shared six-section workspace: Dataset Readiness, Algorithm Selection, Training Configuration, Training Progress, Experiment History and Model Comparison, across all five engines.
- Active project, actual snapshot/version, fitting and validation counts, prepared dimensions, selected inputs and blocking readiness explanations with Dataset Studio navigation.
- Only supported algorithm cards, with plain descriptions, use cases, advantages, limitations, effective parameters and explicitly qualitative complexity. Frozen MobileNet V2 uses the existing fixed Dense 128/dropout 0.2 head; there is no fictitious backbone or dropout control.
- Local deterministic advisory rules: simple classification/text/linear baselines, Ridge for many encoded inputs relative to rows, and forest exploration for larger high-dimensional tables. Training counts, minority support and encoded category dimensions provide context. There are no accuracy promises or external AI calls.
- Beginner mode hides the original advanced controls; advanced mode retains engine-specific settings and validators. K remains available to beginners. Configuration and mode persist in projects.
- Actual operation lifecycle, reported epoch/iteration/tree/stage counts, bounded progress only when a real denominator exists, elapsed action time and accessible cancellation outside disabled configuration fields. No fabricated ETA or optimizer curves for direct QR/tree/Naive Bayes fits.
- Real image train/validation loss and accuracy charts/table, best checkpoint, warnings and cleanup diagnostics. Actual tabular/NLP optimizer objective and K-Means winning-initialization inertia curves have accessible values. Regression uses measured validation MAE/RMSE/R²; direct solvers do not gain artificial epochs.
- Persistent run details, editable workspace names, selected experiment and comparison IDs; immutable configurations/history remain unchanged. Reuse configuration, start independent runs, restore/select saved models, guarded history deletion and Evaluation/saved-model handoffs. Unloading a runtime model preserves its history and saved copy.
- Side-by-side validation metrics, baseline where available, configuration, duration, measured model bytes and provenance. Classification uses macro metrics; regression uses numerical errors; clustering uses internal measures. Identical source identity, preprocessing signature and assignments are required for ranking. Image ranks checkpoint validation loss, classification macro F1 and regression RMSE. Final-test results are excluded, even if a user previously evaluated them elsewhere.
- Quick Compare for tabular (three algorithms), regression (three algorithms) and text (two algorithms): explicit review/confirmation, sequential independent runs on the same snapshot, existing shared three-model capacity, 30-run history limit, reproducible supported defaults, visible completed count, cancellation and stop-on-failure/source-change. Completed models persist. Original configuration is restored only if the same snapshot remains active.
- Clustering reuses its existing bounded K exploration. Automatic image sweeps are deferred; manual independent runs expose the actual supported head settings.
- Educational observations about image train/validation gaps, iteration caps, baseline failures, low validation accuracy and weak silhouette. Each explains the observation, possible meaning and a non-destructive next step. Missing measurements do not become invented warnings.

## Services and architecture

`features/training-studio/model.ts` contains pure guides, advisory rules, comparison/diagnostic logic and the bounded queue. `experiments.ts` projects immutable engine runs into a view that never reads final evaluation metrics. `TrainingStudio.tsx` and its stylesheet provide the common UI. `StructuredTrainingStudio.tsx` adapts four existing workspaces; `ImageTrainingStudio.tsx` adapts the existing image trainer and project persistence. The old `TrainingPrototype` remains the application entry component.

Workspace notes are optional fields on existing workspace records. No IndexedDB stores, indexes or database versions changed (version 7 remains). Structured workspace writes and the image project commit include notes through their existing optimistic-revision autosave. History deletion is explicit and blocks saved/loaded model or evaluation dependencies; it does not remove model artifacts or unrelated runs. Saved provenance remains conservatively protected even after a model is unloaded.

The previous structured reconstruction path rebuilt test matrices before discarding them at the fit boundary. `ml/training/structuredInput.ts` now restores only train/validation using existing transformations and validators; NLP preparation Workers receive only those rows for fitting reconstruction. Full-source integrity, partition/group leakage and protocol checks still run during preparation and project reopening. This changes the projection into fitting, not algorithms, split protocols or learned preprocessing. Reserved test row getters in focused tests prove that reconstruction does not inspect test inputs/targets. Snapshot partition IDs remain visible as provenance.

No training service or evaluation service was replaced. No schema migration, algorithm, dependency, cloud service, resumable checkpoint format or model ZIP format was added.

## Files

New shared UI: `src/features/training-studio/{model.ts,experiments.ts,TrainingStudio.tsx,StructuredTrainingStudio.tsx,ImageTrainingStudio.tsx,training-studio.css}`. New fit projection: `src/ml/training/structuredInput.ts`. Focused tests: `scripts/training-studio.test.mjs`, `scripts/browser-training-studio.mjs`.

Integration updates: the four structured studio components, `TrainingPrototype`, `WorkflowNav`, App clustering comparison routing, structured/image workspace record types and commits, NLP preparation execution/Worker, regression matrix export and the three supervised structured workspace fitting calls. Browser harness/navigation assertions, `package.json` test script and ESLint browser globals are updated. Existing dependencies are unchanged.

## Validation and limits

Validation passed: **214 native tests (189 existing + 25 focused), 24 actual browser modes, strict TypeScript/production build and ESLint**. The native total is the latest per-suite aggregate: the complete isolated regression passed with 23 new tests, then the final focused run passed all 25 after adding two deletion checks. See [verification](phase4-verification.json), [browser attempts/results](phase4-compatibility-results.json), [five-engine browser details](phase4-browser-results.json), [desktop screenshot](phase4-training-desktop.png) and [mobile screenshot](phase4-training-mobile.png). New focused tests cover recommendations, resource-bounded queues, cancellation, validators, fair ranking, final-test exclusion, guarded deletion, workspace-note persistence and train/validation-only reconstruction. Existing numerical learning, checkpoint, persistence/migration, prediction and portable export assertions remain in the regression suite. All latest browser modes recorded zero non-read requests, payload requests and external requests during the private phase; pretrained dependency downloads have separate explicit public phases.

The initial browser Training Studio attempt overlapped development hot reload and failed during image import after the four structured workflows. An initial concurrent native run hit the previously observed autosave timing assertion (`pending` vs `failed`); the unchanged isolated retry passed. A preliminary PowerShell loop split scalar flags into characters and therefore ran the default browser scenario under incorrect labels. Those labels are discarded; final browser evidence uses explicit string arrays and records the actual arguments. These attempts are retained rather than reported as named-mode successes.

These are synthetic integration fixtures with genuine fitting and MobileNet extraction, not evidence of real-world accuracy. Physical cameras, real datasets/languages, screen-reader review, full native-folder interaction, target-device load and the earlier 500-image/close-reopen acceptance remain manual.

Image automatic sweeps are deferred because the current fixed-head engine has stochastic dropout/shuffling and a different session/persistent artifact lifecycle. There is no checkpoint resume. Image training records only selected accuracy/loss, so no unmeasured precision/F1 is fabricated. Structured fitting losses are shown only where recorded; classical models do not gain invented training metrics. Regression error magnitude needs domain-specific units and a baseline; no arbitrary universal “high error” threshold is asserted. Clustering fitting inertia is not ranked as a universal best-K score. Existing K analysis is advisory and must be reviewed with its protocol and stability limitations.

The main bundle still produces its existing size advisory. No speculative code-splitting or unrelated Dataset Studio redesign was performed. Phase 5 has not started; review the remaining manual acceptance before final evaluation UX scope.

## Run and review

Start with `npm.cmd run dev`. Use [the five-engine testing guide](phase-04-testing-guide.md). Automated checks include `npm.cmd run test:training-studio`, the existing native scripts, `npm.cmd run lint`, `npm.cmd run build` and `npm.cmd run test:browser -- --training-studio` (development on 5173). Existing production browser modes use preview on 5174.
