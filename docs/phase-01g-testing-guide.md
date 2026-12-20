# Phase 1G manual testing guide

Keep the same browser profile and origin throughout. Local data on `127.0.0.1` is separate from `localhost`. The app needs no Python, account or cloud service.

## Start

```powershell
Set-Location 'C:\Users\Ahlem\Desktop\DataLab Project\datalab-ai'
npm.cmd run dev -- --host 127.0.0.1
```

Open http://127.0.0.1:5173/ (or the exact URL printed by your existing Vite server). Use **My Projects → Tabular Classification**, enter a project name and click **Create project**. Image Classification also remains available; Regression, Text Classification and Clustering stay planned.

## Iris: numerical multiclass classification

1. Create a project named **Iris**. Under **Dataset Import**, choose `scripts/fixtures/iris.csv`. This included 150-row reference has headers already. The original source is [UCI Iris](https://archive.ics.uci.edu/dataset/53/iris), Fisher, CC BY 4.0; see [fixture attribution](../scripts/fixtures/TABULAR-DATASETS.md). The UCI archive's original `iris.data` has no header and needs the five header names listed below before import.
2. Open **Dataset Explorer**. Check 150 rows, five columns, numerical ranges, counts and paginated preview. Raw duplicates can remain; equivalent feature rows are grouped across partitions.
3. Open **Features & Target**. Choose `species` as target. Check `sepal_length`, `sepal_width`, `petal_length`, `petal_width`; leave the target unchecked. The labels are Iris-setosa, Iris-versicolor and Iris-virginica.
4. Open **Data Preparation**. Keep median imputation, standard scaling, unknown-category bucket, ratios 0.70/0.15/0.15 and seed 42. Click **Generate partitions & prepare**. Check every partition's class distribution. Group constraints and class coverage take priority over exact ratio rounding. Reference split: 102 train, 24 validation, 24 test.
5. Open **Training Studio**. Choose `logistic-regression`; start with learning rate 0.1, maximum iterations 700, L2 0.001, tolerance 0.0000001. Click **Train tabular model**. Progress reports actual optimization iterations. Inspect genuine loss history and validation metrics; wait for the experiment's **saved** indicator.
6. Choose your preferred model on validation before opening its final test. In **Evaluation**, click **Evaluate reserved test**. Review accuracy, macro F1, per-class recall/support, confusion matrix, balanced accuracy and the majority baseline. The automated reference run had validation accuracy 91.67%, test accuracy 100% (24/24), baseline 33.33%. This small split is not a guarantee for other data or seeds.
7. In **Model Playground**, enter 5.1, 3.5, 1.4, 0.2 in feature order and predict. Inspect class, all scores, warnings, latency and model identity. The target must not be requested. Scores are uncalibrated.
8. Optionally train `decision-tree` with depth 6, split minimum 2, leaf minimum 1, then `random-forest` with 20 trees, depth 6, split 2, leaf 1, seed 42, sqrt features per split. Compare validation, configuration, model size and timing in **Model Comparison**. Subsequent tests on consulted data are explicitly exploratory. There is no automatic best-model selection on test.
9. At most three models can be loaded across engines. Use **Unload tabular model** to release a runtime copy; saved weights remain. Tree statistics are recorded in experiment details; no unsupported feature importance is claimed.

## Mixed features and missing values

1. Create **Mixed churn** and import `scripts/fixtures/mixed-churn.csv`. It is deterministic synthetic data, not private customers. Select target `churn`; select `age`, `income`, `plan`, `active` as features.
2. Inspect missing counts and categorical distributions. Keep missing numeric values for train-only median imputation. Empty categorical values get a separate missing category; unknown values have a distinct reserved bucket.
3. Prepare with defaults, then train Logistic Regression with the Iris settings. Predict age 30, income 2000, plan basic and active false. Blank numerical inputs reuse the frozen training imputation. Use the unseen-category test option to check a warning; change the preprocessing unknown policy to reject and prepare/train another snapshot if you want rejection instead.
4. Train trees/forest after the Logistic Regression path succeeds. Scaling **none** is valid for trees; changing preprocessing settings creates another snapshot and makes cross-snapshot comparisons advisory. Historical model schemas remain frozen.
5. Filter evaluation rows by actual class, predicted class and correctness. Selected feature values are shown locally for up to 25 matching examples; the raw dataset stays in the Explorer. Interpret class imbalance/low-recall/baseline recommendations as hypotheses.
6. For a real public mixed dataset, download [UCI Bank Marketing](https://archive.ics.uci.edu/dataset/222/bank+marketing), CC BY 4.0. Extract the smaller **bank.csv** (4,521 rows); use semicolon delimiter, point decimal, target **y**. Suitable initial features: age, job, marital, education, default, balance, housing, loan, contact, day, month, campaign, pdays, previous, poutcome. Exclude **duration**: its value is unavailable before the call finishes and can leak the outcome. Review whether all other fields are available at your intended prediction time. Literal `unknown` values are categories, not automatically missing. The full 45,211-row CSV exceeds the guard. Bank Marketing accuracy/target-device acceptance remains a manual check; compare macro F1 and minority recall with the baseline, not just raw accuracy.

## Cleaning and invalidation

1. Import a disposable CSV containing empty target labels. Preparation must refuse it until **Exclude missing target labels** is selected. Check affected-row counts.
2. Append identical full rows. Confirm the duplicate count; opt into duplicate removal or retain them grouped. A feature-equivalent row with a different target must block preparation. Do not let the application choose the correct label automatically. Explicitly exclude the bad row indices, or correct the CSV and import it as a new source.
3. Use **Exclude row indices** for invalid observations. **Restore original rows** resets exclusion/duplicate/missing-target cleaning choices. The original CSV and parsed rows were not overwritten.
4. Test an identifier, free-text or date column. It should be flagged/excluded unless explicitly overridden and deliberately selected. Confirm numerical codes as categorical targets explicitly when required. Constant columns are reported; scaling them must stay finite.
5. Change target/features/types/group/cleaning/ratios/seed. Current preparation must become unavailable; old runs and label mappings remain frozen. Prepare again before training.

## Refresh, portable models and project isolation

1. Wait for **saved**, refresh, then close/reopen the same URL/profile. Verify original CSV, schema overrides, choices, exact assignments, fitted state, settings, history and evaluations. No CSV picker is required. Weights remain unloaded until explicit restore.
2. In **Saved Models / Export**, restore a linked copy. Predict the same inputs and compare all scores and frozen labels: maximum score difference must be ≤ 0.001, with identical predicted class except a declared exact tie (first class wins). No retraining is required.
3. Export ZIP. Import it, then explicitly restore the imported copy. It predicts without original CSV; imported history is not a new local test consultation. For a fresh evaluation use the originating local model with its compatible original dataset/snapshot.
4. Extract a trusted exported ZIP into a separate folder. Serve it with any static HTTP server. For example, from that folder: `& 'C:\Users\Ahlem\Desktop\DataLab Project\datalab-ai\node_modules\.bin\vite.cmd' --host 127.0.0.1 --port 5180`. Open `/example/`, enter feature JSON and predict. No DataLab application, React, TF.js or original CSV is required. Never run scripts from an untrusted imported archive. The application validates imported data and regenerates its own trusted example on export.
5. ZIPs exclude raw CSV, filenames and error rows. Learned parameters/category vocabularies may still be sensitive. Model ZIPs are not complete project backups.
6. Create/open an image project and switch repeatedly with the tabular project. Check original images/classes and CSV/features/histories remain separate. Duplicate a tabular project: independent editable source, no copied runs/models/preparation. Delete the copy; standalone/shared trained models must remain.

## Cancellation, failure and limits

1. Start a longer Logistic Regression run (maximum 2,000 iterations, tolerance 0) and click **Cancel tabular training** promptly. Prior models/history must remain. Training Worker termination may occur before the next progress message reaches the UI.
2. Run the automated failure-injection browser scenario below. It checks failed automatic weight saves, retained runtime weights, switch blocking, explicit retry, quota rollback, malformed CSV and invalid archives. Avoid filling a real disk or corrupting valuable IndexedDB data manually.
3. Open the same project in two tabs. Commit in A, then edit/save B: B must report a conflict. Use **Reload committed project** to explicitly discard B's local edits; no collaborative merge is implemented.
4. Maximums: 10 MB CSV, 10,000 rows, 50 raw columns, 20 classes, 100 learned categories/feature, 256 encoded dimensions, 32 MiB per matrix, 2,000 logistic iterations, 50 trees, depth 12, 30,000 nodes/forest. Combined work budgets can require smaller settings even inside individual limits. At least three independent groups/class are needed to cover all three partitions; this is not a sufficient-data guarantee.
5. Use **Benchmark** for measured warm prediction latency. Browser automation covers 150/1,000/5,000/10,000 rows with four selected features and bounded settings. Verify other shapes, ordinary browser close/reopen and physical-device performance separately. Parsing/preparation are bounded main-thread operations and can briefly pause rendering; training is in a Worker.

## Windows regression commands

```powershell
npm.cmd run test:tabular
npm.cmd run test:projects
npm.cmd run test:core
npm.cmd run test:ml
npm.cmd run test:dataset
npm.cmd run test:training
npm.cmd run test:evaluation
npm.cmd run test:inference
npm.cmd run test:persistence
npm.cmd run test:export
npm.cmd run test:benchmark
npm.cmd run lint
npm.cmd run build
# Keep Vite running; execute these browser checks one at a time:
npm.cmd run test:browser -- --tabular
npm.cmd run test:browser -- --tabular-benchmark
npm.cmd run test:browser -- --architecture
npm.cmd run test:browser -- --projects
npm.cmd run test:browser -- --ui --cpu
```

The browser harness uses fresh isolated profiles and synthetic video, not a physical webcam. The earlier TrashNet, webcam and 500-image manual acceptance items remain open; this phase does not certify them or start Phase 1H.
