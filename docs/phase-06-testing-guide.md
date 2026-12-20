# Phase 6 testing guide

## Run locally

From the project folder, run `npm.cmd run dev` and open the local URL shown by Vite (normally http://127.0.0.1:5173). Use the same browser profile and port to retain existing projects. Do not install dependencies again if they are already present.

## Manual acceptance

1. Open My Projects. Create or reopen a project for each of Image Classification, Tabular Classification, Regression, Text Classification and Clustering. Import, prepare and train using the existing workflow, or open an empty matching project and import a compatible saved model ZIP.
2. Open Playground. Select a loaded model. Confirm all six sections appear. Enter one sample, then predict. The result must show a label and scores for classification, an estimate/units for regression, or membership/distances for clustering. Targets must not appear as prediction fields. Try missing numbers, an out-of-range number, an unknown category and unknown-only text; check the actual frozen policy or warning. Blank text and nonfinite numbers must fail clearly.
3. For structured/text batches, create a UTF-8 CSV using the displayed required headers; a text CSV uses `text`. Choose the delimiter before upload. Include two valid rows and one invalid numeric/blank-text row. File selection must preview only; click Run. Check original row order, two successes and one failure. Extra columns and targets must be ignored. For image batches choose valid images plus a malformed image and check per-file failures.
4. Run a larger bounded batch and cancel. Verify no new samples start after the current sample boundary and counts report unprocessed samples. Navigate away or change project and check no stale results appear in the next model's panel.
5. Download results CSV. Inputs must be absent by default. For a structured batch, separately enable retention before running and inclusion before downloading to deliberately include private values. Spreadsheet-leading `=`, `+`, `-`, `@` and control characters must be neutralized.
6. Inspect Prediction History. It should contain outputs only and at most 100 records. Reload with persistence off: session history disappears. Explicitly enable persistence, predict and reload: non-camera outputs return. Disable persistence, reload and confirm they are absent. Delete one record and clear the rest. Inspect browser localStorage if desired: no input text/image/frame/embedding or `raw` diagnostics should be stored.
7. Image webcam: in a secure browser context click Start, grant permission, optionally list/select a camera and restart. Try denial/no device. Stop; switch model/project; navigate away; hide the tab. Confirm the camera indicator turns off and frames do not overlap. Camera output history requires its own checkbox and must disappear on reload even with ordinary persistence enabled. **Physical camera/device/mobile behavior requires a real-device check.**
8. Open Model Library. Search/filter by task. Preview a model ZIP: no model is saved until confirmation. Try a wrong task, corrupted ZIP and source-project backup ZIP. Rename a saved model, download its ZIP and load it in a matching project without training. Existing linked-model deletion safeguards and runtime lease protections must remain effective.
9. Open Model Card, add optional intended-use/license/limitation notes, and download JSON and Markdown. Facts and notes must be distinct; no raw training/prediction samples, filename, fitted category dictionary, vocabulary or embedding should appear. Open the trusted integration example in an exported ZIP using a static HTTP server and compare the same input. Keep model parameters/preprocessing unchanged. Classification/cluster IDs must agree and score/value/distance differences must satisfy the applicable existing engine tolerance (browser shared acceptance ceiling 0.001).
10. In Settings, export Project source backup after reading the private-data warning. Preview and restore it while the original project still exists. A new editable copy must appear in My Projects with identical source bytes and settings; original project unchanged. The UI must clearly state that models, preparation, experiments and evaluations are omitted. Reopen/reload the copy. Try a corrupt or oversized archive: no partial project may remain. Export saved model ZIPs separately.
11. At desktop and narrow mobile widths, check section navigation, readable forms/results, table scrolling, keyboard focus and error recovery. Navigate Evaluation → Playground → Model Library → Settings → My Projects.

## Automated commands

Verified on 18 December 2026: all 233 existing native tests and 18 focused Phase 6 tests passed (251 total). Eight isolated browser modes passed: `--playground`, `--tabular`, `--regression`, `--nlp`, `--clustering`, `--persistence`, `--platform` and `--evaluation-studio`. TypeScript, ESLint and production build passed; the existing large-bundle warning remains.

Tested model reload, ZIP round trips and standalone examples produced a maximum measured numerical difference of **0** on the fixtures across all five engines. Existing tolerance assertions were retained (including the stricter clustering standalone comparison). No upload, request payload or external request during private-data processing was observed. Native restore tests cover all five source project types and injected mid-transaction failure. Camera checks used a synthetic local MediaStream; physical cameras remain untested. Browser navigation tests now wait for committed rename/duplicate rendering and workspace visibility instead of relying on short fixed delays; their required outcomes are unchanged.

This is fixture equivalence, not a real-world accuracy or deployment guarantee. Complete model/history project backup and the manual checks above remain outside this milestone.

```powershell
npm.cmd run test:playground
npm.cmd run lint
npm.cmd run build
node scripts/browser-smoke.mjs --playground
```

The existing native suites remain relevant: core, projects, dataset, training, evaluation, persistence, export, benchmark, inference, tabular, regression, nlp, clustering, platform, dataset-studio, training-studio and evaluation-studio. Browser tests use separate temporary profiles, genuine local models and synthetic inputs; they never use the user's Chrome profile. Production browser modes require `npm.cmd run preview -- --host 127.0.0.1 --port 5174` after a build. Use the flags documented in existing testing guides for standalone compatibility and webcam lifecycle regression.

`playground.test.mjs` covers sequential order, row-level failures, cancellation, resource bounds, CSV privacy/formula protection, history consent/bounds/sanitization, session-only camera outputs, Model Card privacy, all five independent source restores, reload, archive rejection and atomic rollback. The `--playground` browser mode exercises real schema forms, single/batch inference, unchanged fitted models, ZIP equivalence, cards, validated previews, rename, source restoration and navigation. Existing engine browser/native suites provide standalone and model reload compatibility checks.

Executed results and remaining manual checks are recorded in `phase-06-verification.json`. Automated tests do not establish real-world model quality, actual mobile performance or physical-camera acceptance. Phase 7 is not started; acceptance remains subject to those manual checks and the documented partial-backup scope.
