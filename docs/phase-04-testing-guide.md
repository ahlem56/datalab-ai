# Phase 4 — Training Studio testing guide

Run `npm.cmd run dev`, open the printed local URL and keep the same browser profile/origin for your saved projects. This is local storage; export model ZIPs and retain original datasets separately. Clearing browser storage removes projects.

## Common workflow

1. Open or create a project in My Projects. In Dataset Studio import data, choose inputs/target as appropriate and prepare it.
2. Open Train Model. Check project name, snapshot/version, fitting/validation counts and encoded dimensions. With no current snapshot, the Start action must be disabled and Return to Dataset Studio must be available.
3. Read the suggested starting algorithm. Cards describe tradeoffs, not accuracy guarantees. Choose a supported algorithm; selecting a card applies its actual default configuration.
4. Train in beginner mode. Enable Advanced mode to inspect or change the original algorithm-specific controls. Expand the advanced settings section. Invalid settings should block training with a useful explanation; correct them or choose defaults.
5. Start a run. Observe real reported progress, elapsed time and available metrics. Cancel an independent run; completed models must remain and the cancelled run must not acquire valid weights. There is no resume of interrupted training.
6. Inspect Experiment History. Name a run, reuse its configuration and train another independent run. A new run must have a new ID and preserve the previous history. Deleting a saved/loaded/evaluated run is blocked to retain provenance; unlinked failed/cancelled entries can be removed after confirmation.
7. Select two completed run checkboxes. Confirm compatible data/partition/protocol before reading validation order. Change inputs and prepare another snapshot: runs on different provenance must not receive a shared ranking. Final-test results must never appear in this selection table.
8. Select a model and continue to Evaluation. This restores/selects weights when available, but does not automatically evaluate final-test data. Continue using the existing explicit evaluation, prediction and export screens.
9. Wait for Saved locally, reload and reopen. Configuration, names, selected experiment, comparison checkboxes, completed histories and saved weights should remain. A saved model may need explicit restoration; interrupted operations do not resume.

## Image Classification

Use at least 30 independent valid labeled images per class (2–5 classes), check grouping/leakage, generate the split and prepare frozen MobileNet features. Training shows the sole supported MobileNet V2 + Dense head card. In Advanced mode try five epochs, batch 16 and a supported learning rate. Hidden width and dropout are fixed; initialization seed does not make shuffle/dropout deterministic.

Verify actual train/validation accuracy and loss curves/table, minimum-validation-loss checkpoint and restored status. Train another independent head and compare checkpoint validation loss on the same snapshot. Remove a loaded model only after reviewing save status; its history and saved copy must remain. Test cancellation during a longer run and verify retained heads still predict. Image Quick Compare is deferred; use the supported settings for manual independent runs. Check the physical camera separately in the existing Predict screen.

## Tabular Classification

Use your mixed numerical/category CSV or a 150-row synthetic fixture. Choose the category target and exclude identifiers/post-outcome columns, then prepare train/validation/test. Start with Logistic Regression; inspect its real optimizer objective. Compare Decision Tree and Random Forest using their depth/leaf/tree parameters rather than fabricated epochs.

With three free loaded-model slots, expand Optional Quick Compare, review its three default algorithms, then confirm. No run should start before confirmation. Expect three sequential saved runs on one frozen snapshot. Compare validation accuracy, macro precision/recall/F1 and the training-majority validation baseline. Cancel a comparison and check already completed runs remain.

## Regression

Use a numerical target, such as the synthetic linear fixture generator in `scripts/regression-fixtures.mjs`. Choose meaningful inputs and units, then prepare. Compare Linear Regression, Ridge and Random Forest Regression. Ridge alpha applies only to Ridge; linear/QR fitting has no epochs or learning rate.

Quick Compare runs the three defaults sequentially. Read validation MAE/RMSE in target units and R² as a coefficient, not an accuracy percentage. Lower RMSE defines the validation order only for compatible snapshots. Constant-target R² can be undefined. Check mean-prediction baseline and warnings before choosing a model. Continue to the unchanged residual/evaluation screens explicitly.

## Text Classification

Use a CSV with distinct text and categorical-label columns. Prepare the existing train-only TF-IDF vocabulary. Start with Naive Bayes, then compare Logistic Regression. Alpha/prior apply to Naive Bayes; optimizer settings apply to logistic. The latter can display measured objective iterations; Naive Bayes must not display an invented epoch curve.

Quick Compare requires two free slots and produces two saved runs. Compare validation macro F1 and majority baseline on the same vocabulary/partitions. Review language and word coverage using real representative documents. Label corrections invalidate preparation; previous-source runs retain their provenance and cannot be silently merged with the new snapshot.

## Clustering

Use `scripts/fixtures/clustering-blobs.csv`, select x/y, standard scaling and no target. Choose exploratory or held-out protocol and prepare. Start with K=3; expose initializations/seed/tolerance/iteration limit only in Advanced mode. Check real winning-start inertia, convergence and cluster sizes. No classification accuracy, F1 or confusion matrix belongs here.

Use Explore a few K values to open existing Cluster Count Analysis; keep its bounded K set and computation safeguards. Compare internal metrics with scope clearly identified. Lower fitting inertia across larger K is not a universal ranking. Silhouette can be undefined or sampled. Review meaningful group differences with domain knowledge and use the existing cluster assignment/export screens.

## Resource and manual checks

With occupied model slots, Quick Compare must explain its free-slot requirement; save and unload runtime models using the existing model screens. No model is silently evicted. Saved/loaded models and evaluations protect experiment deletion. A storage failure must retain available runtime weights and offer the existing save/retry/export actions.

Try desktop/mobile widths, keyboard navigation, focus, charts' measured-value tables and the real OS file picker. Run real datasets and intended languages, physical cameras and target-device stress separately. Synthetic browser fixtures establish integration and data ownership, not real-world predictive quality or final accessibility acceptance. Phase 5 has not started.
