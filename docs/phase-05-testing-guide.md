# Phase 5 — Evaluation Studio testing guide

Run `npm.cmd run dev` and open its local URL. Use the same browser profile and origin as your saved projects. Keep original datasets and exported model ZIPs separately; local project storage is not a cross-device backup.

## Common workflow

1. Create/open a project, prepare data and train a supported model. Choose the model/configuration using **validation** in Training Studio before consulting the final test.
2. Open Evaluate. Select a loaded model. In structured projects use **Open saved models** to restore its originating saved copy; for images use **Export → Saved Models / Export** or the existing Model Library. Confirm project, experiment, original snapshot and protocol. A missing, imported or incompatible source must have a clear explanation; a new unrelated dataset must not enable evaluation.
3. Click the task’s explicit evaluation action. Watch the real available status. Image/NLP/clustering support their existing cancellation; cancel a longer operation and confirm no partial valid result appears. Classical tabular/regression evaluation has no mid-computation cancellation. Do not expect an invented ETA.
4. Inspect cards, baseline and class/task details. Undefined metrics must be identified, never replaced with a fake score. Repeated use of final-test data across models is exploratory; further tuning needs validation and new independent final-test data.
5. Inspect charts and examples locally. Change filters, search and page; examples must retain original row/sample identities. Scores are uncalibrated model outputs, not guarantees.
6. Download evaluation JSON, CSV and HTML. With no example selection/opt-in, inspect the files: aggregates/provenance are present, original input rows/text/images and fitted dictionaries are absent. Review labels and metadata before sharing.
7. Select one or two example checkboxes, enable **Explicitly include only … individually selected examples**, and export again. Only selected examples may appear; image files must still be absent. Disable the option to return to aggregate-only reports. CSV formula-like strings must be prefixed safely. Open HTML and use browser Print → Save as PDF; if the tab is blocked, download/open HTML instead.
8. Wait for Saved locally, reload/reopen and select **Stored evaluation history**. Metrics, date, baseline and original snapshot should remain without running evaluation again. After source replacement, old results must remain historical and unrelated current rows must not be shown as their examples.
9. Restore/select the matching model and use **Continue to Playground**. This navigates without automatically predicting or evaluating. Imported standalone models may predict even without fresh evaluation. Viewing a different experiment’s history must not silently hand off unrelated weights.

## Image Classification

Prepare at least 30 independent valid labeled images per class (2–5 classes), then train the existing frozen MobileNet V2 + classification head. Select the intended completed head in Evaluate and click **Evaluate model**.

Check actual accuracy/loss, macro/weighted metrics, correct/incorrect counts and per-class support. The majority baseline uses the original training class counts, evaluated on the same recorded test labels. Select a confusion cell, including a correct diagonal cell; filters and image examples should match its measured count. Toggle row normalization. Filter actual/predicted class, select correct/incorrect/all and inspect original previews, filenames, IDs and score vectors. Missing historical previews must be labeled unavailable.

Repeat evaluation to verify stored-result reuse. Evaluate a second model on the same test source and verify exploratory guidance. No retraining should occur and head/backbone weights must remain unchanged (automated checks cover this). Check stored history after reload with lazy weights; restore the original model to predict. Test the physical camera separately in the existing Playground.

## Tabular Classification

Use your mixed numerical/category CSV or the existing synthetic fixture, choose a categorical target and prepare/train a supported classifier. Click **Evaluate reserved test**.

Compare accuracy and macro F1 against the training-majority baseline, not just against another model’s test score. Check per-class precision/recall/F1 and support. Select a confusion cell and verify actual/predicted filters, counts and relevant original input values. Search an original row ID/value and page the result table. A historical source replacement must not show new rows under the old snapshot. Use validation in Training Studio for alternative algorithm selection.

## Regression

Use a numerical target with meaningful units, prepare and train Linear/Ridge/Forest Regression. Click **Evaluate regression test**.

Check MAE/RMSE in target units, MSE in squared units and R² as a coefficient, not an accuracy percentage. Compare with the training-mean constant baseline on the same evaluated rows. Inspect actual versus predicted values and the ideal reference, residual versus predicted, residual distribution and absolute-error distribution. Errors should be ordered by measured absolute error; filter by minimum absolute error and inspect original inputs.

Try a constant-target dataset: R² may be undefined while absolute errors remain useful. No invented uncertainty interval should appear. Empty/non-finite historical plotting inputs must produce an unavailable state rather than non-finite SVG coordinates.

## Text Classification

Import text/label columns, prepare the train-only TF-IDF vocabulary and train Naive Bayes or Logistic Regression. Click **Evaluate text test**.

Inspect class support and macro metrics against the training-majority baseline. Select confusion cells, filter actual/predicted classes and correct/incorrect documents, search a phrase and inspect actual text/scores. No semantic explanation or calibrated confidence should be invented. Reports must omit document text and vocabulary by default; individual selection plus explicit export opt-in is required for text examples. Use representative real languages/domains for separate quality acceptance.

## Clustering

Use `scripts/fixtures/clustering-blobs.csv`, choose x/y, scaling and exploratory or held-out protocol, then fit K-Means. Click **Analyze clusters**.

Check the stated partition/scope, inertia, silhouette method/sample count, sizes, centroids and convergence. There must be no supervised accuracy/F1/confusion matrix or correct/incorrect error filters. Open selected-axis scatter and read its transformed-axis labels; the fit used all prepared dimensions. Inspect original cluster profiles/feature distributions. Explore a small supported K set to see actual elbow/silhouette results; lower fitting inertia alone is not a universal best-K ranking. Cluster names/IDs have no automatic business meaning.

After reload, reopen stored aggregates/profiles without analysis. Restore the original model and explicitly Analyze if point-level scatter needs reconstruction. Replacing the source should preserve historical aggregates while blocking a new incompatible analysis.

## Manual acceptance still required

Review desktop/mobile widths, keyboard operation, matrix focus/cell labels, readable tables, screen-reader behavior and native print/PDF workflows. Verify CSV protection in the intended spreadsheet application. Test real datasets, languages, physical cameras, normal full browser close/reopen and target-device stress separately from synthetic integration results. Phase 6 has not started.
