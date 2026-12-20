# Phase 1H regression testing guide

Run commands in Windows PowerShell from the project directory. Use Node.js 24. Keep the same browser profile, origin and port when checking persistence.

```powershell
Set-Location 'C:\Users\Ahlem\Desktop\DataLab Project\datalab-ai'
npm.cmd run dev -- --host 127.0.0.1
```

Open http://127.0.0.1:5173/. In **My Projects**, choose **Regression**, enter a name and create it. Open **Dataset Import** and select `scripts/fixtures/uci-housing.csv`; use comma delimiter and decimal point. Inspect the 414 rows in **Dataset Explorer**. Original CSV is retained; cleaning changes the prepared snapshot, not the original.

1. In **Features & Target**, choose `price_per_unit_area` as numerical target. Select only `house_age`, `distance_to_mrt`, `stores`, `latitude`, `longitude`. Do not select the ID or transaction date. Set target unit to `10,000 NTD / ping`.
2. In **Data Preparation**, keep seed 42, ratios 0.7 / 0.15 / 0.15, median imputation, standard feature and target scaling, unknown bucket. Click **Prepare regression dataset**. Check nonempty partitions and the frozen target transform. Connected duplicate/group observations remain together; actual ratios may differ slightly.
3. In **Training Studio**, choose Linear Regression with intercept. Click **Train regression model** and wait for completed history and saved model. QR has column progress, not neural-network epochs. Open **Model Comparison** to inspect validation metrics, mean baseline and solver diagnostics. Choose models using validation, before test consultation.
4. In **Evaluation**, explicitly click **Evaluate regression test**. Examine MAE, MSE, RMSE, R², bias and mean baseline in original units. R² may be negative; it is undefined for constant or insufficient-support targets. Inspect actual/predicted, residual scatter and both histograms. Residual is actual minus prediction. Error rows can be sorted and filtered; visual patterns are heuristic, not causal proof.
5. In **Model Playground**, fill only the selected features and click Predict. Check a finite numerical value and original target unit. It is not a class, probability or confidence percentage. Try missing numerical input, a valid changed value and an unseen category on a mixed-feature dataset. There is no arbitrary output clamp.
6. Train Ridge with alpha 1, then Random Forest with 20 trees/depth 6. Inspect their own validation metrics. Further test consultations on the dataset are marked exploratory; do not repeatedly tune against test results. Forest leaf means generally cannot extrapolate beyond observed training targets.
7. Wait for saved state, reload, open the same project, compare row count, selected features, target/unit, exact snapshot partitions and experiment history. Models should initially be unloaded. In **Saved Models / Export**, restore a saved model and repeat an identical feature input without training. Values must agree within `1e-8 + 1e-10 * abs(reference)` and units must match exactly.
8. Export regression ZIP, remove the runtime model, import and restore the ZIP. Predict again. Imported standalone models can predict without original CSV; original held-out evaluation requires the originating local dataset and snapshot. ZIP does not back up the editable project.
9. Extract the ZIP to a local folder, serve it over HTTP (for example `npx.cmd --yes http-server . -p 8080` if that optional utility is installed/approved), and open `/example/`. Enter the identical feature JSON. The example needs neither React, TensorFlow.js nor the training CSV. Do not open it via `file:` because browsers restrict fetch. An existing local static HTTP server is sufficient; no deployment is needed.
10. Create an Image Classification and a Tabular Classification project, import their respective valid files, switch among all three repeatedly and reload. Check original data and histories. Duplicate a regression project: editable source/configuration should copy independently, while experiments and runtime weights do not. Deleting a project must preserve separately saved models.

For Energy Efficiency, repeat using `scripts/fixtures/uci-energy.csv` (768 rows), target `heating_load`, all eight features from `relative_compactness` through `glazing_distribution`, and **exclude `cooling_load`**. This is a public simulation reference, not field energy measurements. Category-coded orientation/distribution may be explicitly overridden to categories; that changes preprocessing and results from the measured default numeric-code benchmark. See [dataset attribution](../scripts/fixtures/REGRESSION-DATASETS.md).

For deterministic mathematics, `scripts/regression-fixtures.mjs` generates `target = 5 + 2*x1 - 3*x2`; the tests recover raw coefficients/intercept and predict 12 at x1=2, x2=-1. It also generates correlated features, constant targets, mixed categories and a nonlinear target. Do not expect a linear model to learn a nonlinear relationship simply because a forest does.

Automated checks in a second terminal:

```powershell
npm.cmd run test:regression
npm.cmd run test:ml
npm.cmd run test:core
npm.cmd run test:projects
npm.cmd run test:tabular
npm.cmd run test:dataset
npm.cmd run test:training
npm.cmd run test:evaluation
npm.cmd run test:inference
npm.cmd run test:persistence
npm.cmd run test:export
npm.cmd run test:benchmark
npm.cmd run lint
npm.cmd run build
npm.cmd run test:browser -- --regression
npm.cmd run test:browser -- --regression-benchmark
npm.cmd run test:browser -- --tabular
npm.cmd run test:browser -- --architecture
npm.cmd run test:browser -- --projects
```

Run browser modes sequentially. The optional harness requires installed Chrome/Edge; `DATALAB_BROWSER` can specify its executable. Browser evidence is written to `node_modules/.tmp/phase1h-*.json`; committed snapshots are in `docs/phase1h-*.json`. Production acceptance uses a compiled bundle and actual UI/download actions:

```powershell
# Build first, then leave this in its own terminal:
npm.cmd run preview -- --host 127.0.0.1 --port 5174 --strictPort
# Another terminal:
npm.cmd run test:browser -- --regression-production
```

For storage failure testing, use a disposable browser profile. The automated recovery test injects write/model-save quota errors, checks rollback, preserves runtime weights, blocks a switch that would lose unsaved weights and retries the save. Do not clear storage in a profile containing wanted projects. Browser-managed storage can be evicted; original files and model ZIPs remain your responsibility.

Pending manual acceptance: regular browser close/reopen on the target machine; physical device speed/memory; large or high-cardinality real data near resource limits; manual interpretation of residuals; inherited real Bank Marketing, physical-camera, real TrashNet and 500-image checks. Automated reload and synthetic camera evidence does not substitute for those checks.
