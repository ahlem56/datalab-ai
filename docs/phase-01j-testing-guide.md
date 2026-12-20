# Phase 1J manual testing guide

Use Node 24, Windows PowerShell and Chrome/Edge. From the project directory run `npm.cmd run dev`, then open the printed local URL. Use the same browser profile and origin for persistence checks. A different port has a different database. No account or server is required. See [dataset provenance](../scripts/fixtures/CLUSTERING-DATASETS.md).

## First controlled experiment

1. In **My Projects**, choose **Clustering**, enter a name and create it.
2. Import [clustering-blobs.csv](../scripts/fixtures/clustering-blobs.csv). The explorer should show 150 rows. Inspect types, missing values and duplicate warnings.
3. In **Feature Selection**, select `x` and `y`. Leave `row_id` excluded. There is no target selector. Keep numerical types; do not encode identifiers as features.
4. In **Data Preparation**, use exploratory protocol, median imputation and standard scaling. Keep duplicate removal off unless duplicates are confirmed unwanted. Click **Prepare clustering dataset**. Expect 150 fitting rows and zero held-out rows. Note the frozen snapshot ID and encoded feature order.
5. In **Training Studio**, use K=3, K-Means++, 5 independent initializations, maximum 100 iterations, tolerance 0.0001 and seed 42. Click **Train K-Means**. Wait for `saved: true`. Inspect real iterations, convergence, sizes and winning initialization. Progress counts completed starts; a start may converge early.
6. In **Evaluation**, click **Analyze clusters**. Expect fitting inertia about 0.128824, exact silhouette about 0.983246 and three groups of 50. These are controlled synthetic results, not universal thresholds.
7. In **Cluster Count Analysis**, enter `1,2,3,4` and analyze. K=1 has undefined silhouette. For these data the elbow and high silhouette favor K=3; smaller inertia at K=4 alone does not establish a better segmentation. Candidates share the frozen rows and transforms. This is a heuristic, not automatic model selection.
8. Inspect **Cluster Visualization** and **Cluster Profiles**. Axes are selected transformed coordinates; all dimensions still determine assignments. Crosses are centroids. Histograms and original numeric summaries describe observed values; one-hot centroid fractions are not literal category labels. Change a cluster name and confirm predictions retain the same ID/distances. Names express your interpretation.
9. In **Model Playground**, enter `x=-10`, `y=-10` and assign. Expect one cluster ID/name, distance to every centroid and warnings. Distances are not probabilities or confidence. Repeat without moving the centroids.
10. In **Cluster Profiles**, explicitly export clustered CSV. Expect 150 data rows plus header, selected features, cluster ID/name, distance and partition. Metadata is excluded unless selected. Formula-like strings receive a protective apostrophe; original stored data remains unchanged. This CSV contains original observations and may be sensitive.

## Additional datasets and protocol checks

Import [clustering-overlap.csv](../scripts/fixtures/clustering-overlap.csv) and repeat with x/y. Its groups overlap more and silhouette is lower (about 0.665551 in the seeded reference run). Do not demand a fixed silhouette cutoff for arbitrary datasets.

For [clustering-customers.csv](../scripts/fixtures/clustering-customers.csv), select age, income and spending, excluding customer_id. Optionally add categorical plan to exercise frozen one-hot encoding. Standard scaling prevents income from dominating solely through units. Compare original-scale income/spending profiles. Example assignment: age=30, income=40000, spending=50, plan=basic if selected. An unknown plan uses the configured bucket or fails under reject policy. These are fictional customers; do not infer verified personal traits.

For a public reference use the bundled [Iris CSV](../scripts/fixtures/iris.csv), attributed to Fisher/UCI under CC BY 4.0. The [verified UCI page](https://archive.ics.uci.edu/dataset/53/iris) supplies downloads and historical errata. Select sepal_length, sepal_width, petal_length and petal_width; exclude species. With the defaults expect inertia about 141.154178, exact silhouette about 0.462149 and sizes 50/56/44. IDs may permute across different trained models. Species labels are never used to fit, stratify or compute accuracy/F1.

For held-out validation, create a fresh blobs project, choose **heldout**, fitting fraction 0.8 and seed 42, then prepare. Expect 120 fitting/30 validation rows. Means/scalers/centroids use fitting observations only. Evaluation reports **held-out validation** and must not move centroids. K exploration uses that validation partition: it is not an untouched final test after K selection. Choose a group column when rows belong to related sources. Connected duplicates/groups stay together, so proportions can differ from the requested fraction.

CSV requirements: UTF-8, unique nonempty headers, consistent comma/semicolon/tab fields with RFC-style quoting, finite numeric values or blanks, at most 10 MB, 10,000 rows and 50 raw columns. Choose an explicit delimiter if automatic detection is ambiguous (including one-column CSVs). Exclude free text, dates, IDs and label/outcome columns. Invalid numeric values require an explicit type correction or row exclusion. Entirely missing numeric features must be excluded. Numeric blanks use fitting median/mean; categorical blanks are a category. Review outliers rather than automatically deleting them.

## Restore, export and failures

Wait for project/model saved status. Reload the tab; features, exact snapshot, experiment history, metrics, profiles and names should return. Models load lazily: choose **Restore clustering model** before prediction. Compare the same input's cluster ID and distances. Unload and restore without training again.

Export the model ZIP from **Saved Models / Export**, then import it into a clustering workspace. Compare predictions again. Extract the ZIP and serve its contents locally, for example `npx.cmd --offline vite <extracted-directory> --host 127.0.0.1 --port 5180`, or use a static server you already have. Open `example/` over HTTP; file URLs may block JSON fetching. The standalone page needs the included files, no application database or raw CSV. ZIP is a model backup, not a complete project backup. Do not execute scripts from an untrusted archive outside this application's validated importer.

For numerical comparison require the same cluster ID for the same saved model and `abs(actual-reference) <= 1e-9 + 1e-10*abs(reference)` per distance. Different independently trained models can have permuted IDs. Normal reload, ZIP restore and standalone are covered automatically; still verify regular browser close/reopen on the intended device/profile.

Try invalid K=0, K greater than distinct vectors, excessive starts and oversized work. Expect actionable errors. Cancel an actual fit or K exploration; prior saved models/results must remain usable. A quota failure should retain an unsaved completed model and offer retry. Do not delete browser data to work around a save failure without backing up models first. A CSV with different identity cannot be used to export an old model's rows. Imported ZIPs can predict without original data; row-level analysis requires the originating source/snapshot.

If predictions seem unreasonable, inspect feature units, scaling, outliers, selected IDs, unknown categories and the frozen model schema. A scatterplot is a projection, not proof of separation. Zero warm benchmark milliseconds means timer resolution, not zero computation. K-Means favors compact Euclidean groups and is sensitive to scaling, outliers and initialization.

## Automated commands

```powershell
npm.cmd run test:clustering
npm.cmd run test:core
npm.cmd run lint
npm.cmd run build
# Keep development and preview servers running in separate terminals:
npm.cmd run dev -- --host 127.0.0.1
npm.cmd run preview -- --host 127.0.0.1 --port 5174
# In a third terminal, sequentially:
node scripts/browser-smoke.mjs --clustering
node scripts/browser-smoke.mjs --clustering-benchmark
node scripts/browser-smoke.mjs --clustering-production
```

The [implementation report](phase-01j-clustering.md) and [foundation audit](phase-01-final-ml-foundation-report.md) distinguish automated evidence from pending physical-device and real-data acceptance. Phase 2 is not started.
