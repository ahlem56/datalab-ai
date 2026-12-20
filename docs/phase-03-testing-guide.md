# Phase 3 — beginner testing guide

Run `npm.cmd run dev` from the project folder. Open the printed address using the same browser profile/address as earlier projects. Start at **My Projects → Create Project**. No account is required. Dataset Studio uses six sections: Overview, Data Import, Data Preview, Data Quality, Labels and Features, Preparation.

## Common checks

1. Import a small dataset. Check the counts/source revision in Overview. Nothing is uploaded.
2. In Data Preview, search a value/filename, sort a column and change pages. Original row numbers should not change. Use the missing/duplicate/excluded filters for CSVs.
3. Select a disposable row and choose **Exclude selected rows**; confirm it. The original row stays stored. Restore it through Data Preview or **Data Quality → Restore all excluded rows**. Preparation must be regenerated after exclusions/settings change.
4. Review Data Quality. Open column summaries and real histograms. Possible outliers and identifier warnings need human review; no values are automatically removed. Correlation only describes linear association.
5. Prepare, inspect the exact partition sizes and seed, then choose **Continue to Training**. Do not tune repeatedly on the reserved supervised test data. Clustering has its own exploratory/held-out validation protocol instead.
6. Reload after Saved locally. Check source content, annotations/exclusions, settings and preparation. Search/page/checkbox selection are temporary view state.
7. Try replacing a CSV: download the current original, select another file, and choose **Keep current data**. The source and snapshot should remain. Retry with malformed CSV and confirm replacement: rejection must leave the committed source intact. Cancellation stops before replacement; a local save already started completes atomically.

## Image Classification

Create two classes in **Labels and Features**, then import JPG/PNG/WebP in Data Import and assign the correct class. Existing limits are 500 images, 10 MiB/image, 2–5 classes and at least 30 unique valid labeled examples/class for preparation.

For folders, choose a root containing class subfolders such as `photos/cats/*.png` and `photos/dogs/*.png`. **Review inferred folder labels** before confirming; change mappings if needed. Actual validation happens during import. A corrupt image should be rejected with a reason while valid images remain accepted.

In Data Preview, search filenames, filter class/annotation, select images and apply batch labels or related-source group IDs. **Exclude selected images (unlabel)** retains original files; reassign a class to restore them. Review duplicates/conflicts and class distributions in Data Quality. Class/image removal requires confirmation.

In Preparation, keep the recommended split, review seed/groups, **Generate split**, check leakage passed, then **Prepare dataset**. Cancel a real preparation and retry; original images remain. A second compatible preparation should reuse cached features. Verify readiness, frozen labels, partition counts and **Continue to Training**. Synthetic automated images do not replace real-photo or physical-camera acceptance.

## Tabular Classification

Use bundled `scripts/fixtures/iris.csv`, or a UTF-8 spreadsheet CSV with a categorical answer. In **Labels and Features**, select `species` as target and the four measurement columns as inputs; do not select the target as an input. Inspect missing values, class distribution and suspected IDs. In Preparation retain defaults unless your source requires groups or explicit cleaning. Click **Generate partitions & prepare**. Expect train/validation/test counts and class distributions, then continue to training.

For a mixed synthetic dataset use the project test generator in `scripts/tabular-fixtures.mjs`; it is not real Bank Marketing acceptance. Correct source issues or explicitly exclude affected rows rather than claiming arbitrary numeric codes are meaningful classes.

## Regression

Import a CSV whose answer column is numerical. Select **Regression target**, select relevant inputs and optionally enter the display unit (it does not convert values). Inspect the numerical target histogram and feature relationships. Exclude IDs and accidental post-outcome information. Choose supported missing-input handling/scaling, review split/seed/groups and click **Prepare regression dataset**. Inspect exact counts and continue to training. Missing or invalid numerical targets require explicit correction/exclusion.

## Text Classification

Import a CSV with text and label columns, or select them then add a labeled document through Data Import. Choose **Text column** and **Label column** in Labels and Features. Data Preview supports search, lengths, empty/duplicate indicators and row exclusion.

To correct a label, select documents and enter **New label for selected documents → Apply label change**. For a class rename use **Existing text label / Replacement label → Review label rename**. Back up the original CSV before confirming. This creates a new editable source, preserves text/metadata/order/settings and invalidates preparation. For continued historical evaluation, keep the original project and make edits in a duplicate; a reimported backup has a new identity and does not automatically reattach old snapshots. Old models retain their original classes and cannot silently evaluate against the changed source.

Review normalized-text conflicts; duplicate removal cannot repair conflicting labels. Preprocessing offers only the existing normalization/tokenization options. In Preparation review seed/groups and vocabulary settings, then **Prepare text dataset**. Vocabulary/IDF must be fitted only on training documents; imported-data frequent terms are exploratory. Continue to Training after the sparse snapshot is ready.

## Clustering

Use `scripts/fixtures/clustering-blobs.csv`. Select x and y, excluding row_id; there is no target. Inspect numeric distributions, missing values, correlation and scaling. Keep standard scaling and median imputation initially. Choose exploratory fitting or the existing held-out validation protocol, then **Prepare clustering dataset**. Exploratory shows fitting rows and zero evaluation rows; held-out shows fitting/evaluation groups. No artificial classes or accuracy are required. Continue to Training when ready.

## Remaining acceptance

Try desktop/tablet/mobile widths and keyboard operation, including dialogs and horizontally scrolling tables. Verify your browser's actual directory picker, real source data and regular full close/reopen with backups. Target-device performance, screen-reader review, physical camera, broad language quality and the 500-image workload remain separate manual tasks. Phase 4 is not started.
