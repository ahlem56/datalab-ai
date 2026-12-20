# Phase 1E — Persistence & Benchmark

Implemented on 15 December 2026. Diagnostic prototype only; Phase 2 has not started. Read this together with the final prototype report for measured results and outstanding acceptance tests.

## Repository audit and regression baseline

The baseline commit was `8352d1a` (Phase 1A). Phases 1B–1D were present as uncommitted work and were preserved. The app already had dataset preparation, frozen MobileNet V2 features, actual Standard head training, validation checkpoint restoration, independent held-out evaluation, image inference and camera lifecycle management. No backend or project persistence existed.

Before implementation, all 42 dataset/training/evaluation/inference tests, five foundation smoke checks, ESLint and the production build passed. The existing full Chromium evaluation workflow also passed with genuine MobileNet features and synthetic images. Those synthetic results and the user's earlier TrashNet measurements are separate experiments.

## Architecture and ownership

`ModelRegistry` owns up to three loaded heads. Leases prevent disposal during an operation; the existing global operation coordinator prevents competing ML work. A restored/imported head receives a fresh runtime UUID, while its original model, run and snapshot IDs remain immutable provenance. Restoration creates no fictitious training run and borrows no current dataset. Fresh held-out evaluation is blocked without the original test partition. The Playground accepts restored and imported heads for image/camera inference through the existing registry.

Dexie **4.4.7** wraps native IndexedDB. Database `datalab-ai-models`, schema version 1:

| Store | Key / indexes | Contents |
| --- | --- | --- |
| `models` | `id`; indexes `name`, `createdAt`, `source` | dates, revision, local/imported source, byte size, validated JSON header, manifest, metadata, topology, weight specifications, checksums |
| `weights` | `id` | binary classifier weights |

Startup lists only the header store. Loading binary weights and reconstructing TensorFlow layers happens only on explicit restore. Saves write both stores atomically, then read back and verify. Failed writes roll back; failed verification removes only that newly written copy. Renaming reseals metadata integrity and checks revisions to reject concurrent edits. Persistent deletion and runtime unloading are independent, explicit operations. No automatic eviction or overwriting of existing copies occurs.

Policy: 25 persistent models, 100 MiB aggregate serialized artifacts, 16 MiB per record; runtime limit three heads. Browser quotas differ and can be smaller. `navigator.storage.estimate()` and `persisted()` are reported where supported; unknown values stay unknown. Private browsing, disabled storage, quota errors and eviction are possible. Local records are not encrypted. Origin matters: `localhost` and `127.0.0.1`, different ports, and different browser profiles have separate databases. Export independent backups before clearing site data.

## Actual serialization contract

The head uses the real TensorFlow.js `model.save(tf.io.withSaveHandler(...), {includeOptimizer:false})` path. Serialization captures JSON topology, four float32 tensor specifications and their binary values. No random replacement or new training is performed. Only the restored best validation checkpoint can be saved. No optimizer state or backbone weights enter the record.

Format `1.0.0` pins TensorFlow.js **4.22.0**, MobileNet package **2.1.1**, V2 alpha **1.0**, its original TF Hub classification/2 identity, and preprocessing `mobilenet-2.1.1-rgb-native-api-v1`. The head dimension comes from its actual frozen architecture. Raw RGB 0–255 pixels enter the MobileNet API, which owns normalization to [0,1] and bilinear stretching to 224×224 with `alignCorners=true`; no second normalization is added. Frozen class IDs, names and indices determine output order.

The topology validator accepts only the Standard Sequential Dense(ReLU,128) → Dropout(0.2) → Dense(Softmax,K) head. It checks exact configuration fields, 2–5 classes, D≤4096, at most one million parameters, exactly four correctly named/shaped float32 weights and exact finite binary length. Unsupported layers, custom classes, Lambda, arbitrary initializers, regularizers, constraints and incompatible contracts fail before `loadLayersModel` allocates a model.

Canonical JSON sorts object keys and rejects unsafe keys, unsupported values, excessive depth and nonfinite numbers. SHA-256 covers topology, specifications, weights, metadata and manifest. The manifest embeds the first four digests; its own digest is external to avoid a circular checksum. Checksums detect corruption, **not origin or authenticity**.

Metadata preserves descriptions, intended use, user-provided provenance and license, aggregate split counts, all epoch histories, training configuration, checkpoint, memory readings and aggregate evaluation reports/confusion matrices. Source image bytes, filenames, previews, per-sample predictions, raw embeddings, dataset source signatures and sample/group/hash lists are omitted. User-entered free text and class names remain; review them before sharing.

## ZIP contract and untrusted imports

Pinned **fflate 0.8.4** is the deliberate alternative to JSZip. Import validates the central and local directories before streaming decompression. Compressed input is capped at 16 MiB, expanded bytes at 24 MiB, entries at 16, weights at 8 MiB and other individual files at 2 MiB. Actual streamed output is counted, including dishonest declared sizes; extraction stops on overflow. The importer rejects path traversal, absolute/unexpected paths, duplicates, symlinks, encrypted/descriptor/unsupported compression entries, multidisk/ZIP64, overlaps, hidden entries, truncation and CRC or SHA mismatches. This deliberately narrow ZIP subset accepts DataLab exports, rather than every general-purpose ZIP producer.

Every export contains exactly these files:

```text
model.json                 weights.bin
manifest.json              metadata.json
labels.json                preprocessing.json
backbone.json              checksums.json
training-history.json      evaluation.json
model-card.md              README.md
example/index.html         example/inference.js
```

`model.json` is a real TF.js Layers model with one relative `weights.bin` shard. External weight URLs are rejected on import. Duplicated metadata files must agree. Checksums cover every other archive file. The Model Card reports actual checkpoint/configuration/metrics where recorded, unknown licenses honestly, dependence on MobileNet and limits of thresholding/domain generalization.

Import first inspects the entire bundle, displays its identity and requires the user to import the validated copy; it never runs uploaded HTML/JS. Imported code is neither stored with the head nor carried into re-export. Re-export generates the application's trusted example anew. An archive with valid hashes is not automatically trustworthy code; review external examples before running them.

## Windows commands

```powershell
Set-Location 'C:\Users\Ahlem\Desktop\DataLab Project\datalab-ai'
npm.cmd install
npm.cmd run dev -- --host 127.0.0.1
```

Open `http://127.0.0.1:5173/`. Keep the same origin when testing reloads.

In another PowerShell window:

```powershell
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
node scripts/browser-smoke.mjs --persistence
node scripts/browser-smoke.mjs --benchmark
node scripts/browser-smoke.mjs --startup
node scripts/browser-smoke.mjs --evaluation
```

The optional browser harness uses installed Chrome/Edge and an isolated profile. It generates synthetic fixtures, downloads the public backbone/dependencies, tests real browser inference, audits requests and never uses your TrashNet data. `fake-indexeddb` **6.2.9** is dev-only for native transaction tests. Browser test output is saved to ignored `node_modules/.tmp/phase1e-browser-result.json`; it is not a target-device or real-photo benchmark.

## Save and restore your TrashNet head

1. Import/label your images in Dataset preparation, generate a leakage-safe split and prepare it. Train in Model training. Select using validation results. Evaluate the selected checkpoint on its original test partition before saving if you want historical evaluation preserved.
2. Stop any camera or active operation. Open **Saved Models / Export**, select the intended run/checkpoint and enter a name and descriptions. State actual dataset provenance/license, or leave Unknown.
3. Click **Save locally**. Wait for the saved-and-verified message and persistent copy row. Historical details show the frozen mapping, configuration, epochs and aggregate evaluation.
4. Reload at the same origin. The runtime registry is now empty. Open Saved Models and click **Restore & select**. No retraining is required. The correct head is reconstructed lazily.
5. Open Model Playground, select the restored head if needed and predict a local image. Original test data is unavailable after reload; historical evaluation remains viewable but is not a fresh local evaluation.
6. To release GPU/CPU resources use **Unload selected runtime head**. To remove a stored copy use **Delete persistent copy**, then **Confirm deletion**. These actions do not imply each other.

## Export and import

1. Save the intended head, then click **Export ZIP** on that persistent row. Record the displayed byte size and duration; keep the downloaded backup.
2. In the same or a fresh browser profile, choose that ZIP under Import compatible archive. Wait for validation and inspect the original identity/class mapping.
3. Click **Import validated copy**. It gets a new local persistent ID and preserves original provenance. Then click **Restore & select** and use the Playground without retraining.
4. Corrupt or incompatible files produce an error and do not replace previous records. Imported scripts are never executed by this workflow.

## Verify equivalent predictions

1. With the original head loaded, choose it in Saved Models. Use the exact same JPG, PNG or WebP reference image throughout the comparison.
2. Select the file under Prediction equivalence and click **Verify IndexedDB & ZIP predictions**. Leave a persistent slot free for the temporary copy.
3. Inspect ordered scores, differences, dimensions, mapping, top-1 agreement, backend and the maximum absolute difference for each route. Each image route repeats decode/MobileNet and real head prediction. Temporary reconstructed heads and persistent data are cleaned up.
4. Acceptance tolerance is 0.001 per score on the same backend. A changed top-1 with a margin within twice the tolerance is separately reported as a near tie; a materially different vector, mapping or dimension fails. Numerical fixtures do not establish real-photo equivalence.
5. Separately test actual reload and imported-head predictions against an original recorded vector. No original images or embeddings are retained by the product, so keep the reference image yourself.

## Independent standalone example

Extract your own trusted export into a folder. In PowerShell at that folder:

```powershell
npx.cmd --yes http-server@14.1.1 . -p 8080
```

Open `http://localhost:8080/example/`, wait for Ready, choose the identical reference image and click Predict. Compare scores by frozen class index, not sorted display position; on the same backend require maximum absolute difference≤0.001. The example uses plain JavaScript, pinned CDN dependencies, no React, no app registry, no IndexedDB and no ML backend. A static HTTP server is needed for fetch/model loading. Internet may be required for libraries/backbone; this ZIP is not claimed fully offline. A physical browser/GPU or different backend can introduce numerical changes; record them.

## Remaining benchmark procedure

In **Benchmark**, select the dataset provenance (synthetic or real photos) honestly and describe the reference computer/browser/hardware. Stop the camera and other work first.

Reload, open Benchmark and click **Measure runtime & backbone initialization** to view original page service durations separately from button wait/reuse time. Public loading already starts at app mount; HTTP cache is not assumed cold. For full inference, restore/select a head, choose a reference image and run 20–100 measured iterations with 1–3 excluded warm-ups. The report gives mean, true p50 median, nearest-rank p95, min/max for preprocessing, MobileNet, head, output and full pipeline. The first invocation is retained separately. The existing ML Foundation starts public runtime/backbone loading at page mount. Startup diagnostics retain their original service durations separately from benchmark-button wait/reuse times; state before measurement is explicit, and HTTP cache state is not assumed. Capture backbone initialization separately from embedding/head kernel warm-up. The prior 785.9 ms result is user-reported from another run: compare the first stage breakdown with steady state before proposing a cause or optimization.

For preparation/training, import exactly 90, 300 or explicitly 500 labelled images, or select Current for another count (including the original 150-image target). Leave a runtime slot free. Run dataset benchmark: it creates an isolated empty cache, does actual extraction and cached preparation, measures cache hits/misses/bytes and speedup, trains the real head and evaluates its independent test partition. It retains that benchmark head for inspection; source data and the Dataset tab's prepared snapshot are not overwritten. Do not navigate away until this dataset run finishes. Download the diagnostic JSON. Separate operation IDs, model IDs, source kind and environment distinguish unrelated measurements.

Targets are proposed, not guarantees: ~5 min preparation+training on 150 images after backbone load on a documented reference device; warm full-image p95≤500 ms; serialization max score difference≤0.001; no sample/hash/group leakage; macro F1≥0.80 on independently evaluated demonstration data. Synthetic accuracy or head-only latency cannot establish these real-photo targets. Until performed, physical-camera validation, real-photo round trips, target-device cold/warm tests, 150/300-image full-pipeline benchmarks and the 500-image stress test remain pending.

## File map

New services live in `src/database`, `src/ml/persistence`, `src/ml/export`, `src/ml/benchmark`; the new diagnostic screens are `features/persistence-prototype/SavedModels.tsx` and `features/benchmark-prototype/BenchmarkPrototype.tsx`. `App.tsx` adds navigation, `ModelSelector` displays restored/imported provenance, Evaluation displays historical aggregates, and training/registry retain completed run metadata. New native test files are `scripts/persistence.test.mjs`, `export.test.mjs`, `benchmark.test.mjs`; the browser workflow extends `browser-smoke.mjs` with `browser-persistence-workflow.mjs`. Dependencies/scripts and lockfile are updated. Existing A–D work remains present.
