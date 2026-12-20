# Phase 1B — Dataset preparation

## Objective and audit

Prepare session-local, supervised image datasets for a future classifier. No classifier, training head, optimizer, evaluation metrics, storage backend or deployment is implemented. The pasted Phase 1B request governs scope; the previously read Word specification remains product reference material.

Reused Phase 1A React/TypeScript/Vite/ESLint configuration and TensorFlow.js 4.22.0 / MobileNet 2.1.1. Existing strict TypeScript and MobileNet V2 alpha 1.0 are unchanged. The WebGL-then-CPU initializer, shared model, native image decoder and synchronous-tidy/asynchronous-finally extraction lifecycle are preserved. Only file signature validation was factored out for reuse and isolated tests; the original preprocessing contract is unchanged.

Before Phase 1B changes, lint, strict build and all five real-weight CPU smoke extractions passed. The latest Phase 1A regression run loaded in 15,256 ms and returned [1,1280] finite embeddings five times, returning to the 108-tensor baseline. The user's Phase 1A browser demonstration is reported separately from automated measurements below.

Git was absent. Initialized locally, reviewed ignore rules, and created Phase 1A baseline commit 8352d1a using the existing configured identity. No remote configured or publication performed. Sandbox permissions required an override to write the Git index. Ownership differed between sandbox and host accounts; the baseline command used a workspace-specific, command-scoped safe.directory exception, without changing global Git settings. Phase 1B changes remain uncommitted for review.

No dependencies were added. Tests use Node's native test/assert modules and the already installed TypeScript compiler through a test-only loader. Browser automation uses Chromium's native DevTools protocol, without a browser automation package.

## Architecture and data models

`src/ml/dataset/types.ts` defines DatasetClass, ImageSample, DatasetStatistics, DatasetValidationResult, DatasetSplit, LabelMapping, FeatureSample, PreparedDataset, PreparationProgress and DatasetPreparationError. Errors carry stable codes and optional sample IDs.

ImageSample separates the original immutable File from metadata and its small preview Blob. It contains UUID, original filename, file size, natural width/height, sniffed MIME type, nullable stable class ID, SHA-256 of original file bytes, user-editable group ID and import timestamp. Embeddings are separate Float32Arrays.

- classes.ts: normalized/trimmed printable 1–60 character names, case-insensitive uniqueness, UUIDs, stable creation order, rename, delete and optional reassignment. Deletion defaults to retaining images as unlabeled. Drafts may have 0–1 classes; encoding/preparation requires 2–5.
- imageImporter.ts: sequential validation, decoding, SHA-256 hashing and bounded 128-pixel preview generation; per-file rejection summary and progress.
- datasetAnalyzer.ts: counts, distribution, unique hashes, duplicate sets/conflicts, resolution ranges, class size/imbalance and connected group counts.
- groups.ts: union-find across both content hash and group ID, including transitive links through unlabeled source images.
- labelEncoder.ts: stable class order, integer labels, reverse mapping and lazy one-hot encoding.
- datasetSplitter.ts: seeded, class-stratified whole-component assignment.
- datasetValidator.ts: dedicated structured leakage report.
- featureExtractor.ts: sequential extraction, cancellation, progress, injectable test boundary and session LRU cache.
- datasetBuilder.ts: readiness enforcement, split validation, matrix assembly, frozen snapshot and source-current checks.
- tensors.ts: explicit optional tensor adapter for future Phase 1C.
- src/utils/: browser SHA-256 and seeded random generator.
- src/features/dataset-prototype/: temporary UI, class editor and sample cards. App retains both prototypes while switching views, preserving session data and reusing the model.

## Import, quality and thresholds

Original file signatures identify JPEG/PNG/WebP, followed by actual browser decoding. Filename/MIME declarations are not trusted. Files must be nonempty and at most 10 × 1024 × 1024 bytes. Maximum 500 samples, including duplicate and unlabeled images. Invalid files are rejected individually without dropping other valid files. Files are processed sequentially, with only one full-resolution decoded image owned by an import step. Temporary images/object URLs and canvas buffers are released. Gallery object URLs reference small previews, are revoked on replacement/unmount, and only 40 sample cards are mounted per page.

Readiness requires at least 30 **unique** valid labeled hashes per class, rather than allowing duplicate copies to satisfy the minimum. 100 per class is advisory. Two to five classes, valid metadata/IDs, known labels, no conflicting exact duplicates and at least three independent connected groups per class are blocking requirements. Unlabeled images are advisory and excluded from supervised partitions. Duplicate copies are retained with warnings, share a partition and may reuse one cached embedding. Duplicate detection is byte-exact SHA-256, not perceptual matching.

Low resolution means either side below 224 pixels (advisory). Significant imbalance means largest class count / smallest class count > 2 (advisory). Statistics include total/valid/labeled/unlabeled counts, classes, per-class count/unique count/percentage/component count, duplicate copies beyond first instances, conflicting duplicate sets, width/height min/max, low-resolution count and min/max class size/imbalance ratio. Missing classes and insufficient groups block preparation. Analysis never modifies source images.

Group IDs default to sample IDs; this is convenient but not evidence of independence. Users must assign shared IDs to related objects/sessions/bursts. With only content hashing, differently encoded near-duplicates cannot be detected automatically.

## Deterministic split and leakage prevention

Defaults: train 0.70 / validation 0.15 / test 0.15, seed 42. Ratios must be finite, strictly positive and sum to one; seed is a uint32 integer. Source IDs must be unique, metadata valid and supervised labels known. Conflicting duplicate labels reject the split.

1. Sort stable sample IDs and union all group/hash connections, including unlabeled bridges. Remove unlabeled members only after forming components. Never divide a connected component.
2. Canonically order components, then shuffle with the seeded PRNG. The same source identities, classes, groups, ratios and seed yield identical assignments regardless of input array/import ordering. Fresh imports create new IDs and are a new dataset; no cross-session reconstruction guarantee is claimed.
3. Require each class to occur in at least three independent components. A bounded backtracking search establishes class coverage in all three partitions, prioritizing the most constrained missing class/partition pair.
4. Assign remaining whole components greedily to minimize a per-class squared deviation from target counts, normalized by target size. Up to four local improvement passes may move a whole component, preserving at least one sample of every class in every partition.
5. Sort partition sample IDs, freeze assignments/configuration, then run the dedicated leakage validator before feature extraction.

Coverage search is limited to 100,000 recursive visits. A search-limit error does not prove mathematical impossibility: it asks the user to simplify grouping or try another seed. Proven exhaustive coverage failures also produce actionable errors. There is no unsafe random fallback. Group-aware stratification is a heuristic optimization, not a guarantee of exact ratios or optimal balance. Tiny/integer partitions naturally deviate. Three group occurrences per class is necessary but not sufficient; mixed-class group arrangements can make coverage impossible.

Leakage validation checks repeated/unknown image IDs, hash/group crossings, transitive connected-component crossings, exact supervised coverage, total counts, class presence in each partition, mapping membership, and conflicting labels. It returns frozen counts/errors/valid status. Any failure blocks the builder. Split source signatures are checked before extraction, so edits require explicit regeneration.

## Label encoding

Classes are ordered by stable creation order with ID tie-breaks. For a user-created Paper / Plastic / Metal order, IDs map to 0 / 1 / 2, and one-hot values are [1,0,0] / [0,1,0] / [0,0,1]. These are examples, not hardcoded application classes. Unknown IDs or invalid indices throw. Mapping entries include frozen names, IDs and indices; later renaming cannot change an earlier snapshot.

## Features, cache and memory

The production extractor reuses Phase 1A prepareImage + extractEmbedding. Browser decoding produces native RGB [0,255]; MobileNet 2.1.1 alone normalizes to [0,1], bilinearly stretches to 224×224 (alignCorners=true) if necessary, batches, then infer(...,true) extracts features. No additional resize/normalization, weight fitting or image upload is introduced. Contract: mobilenet-2.1.1-rgb-native-api-v1.

Each image is decoded, inferred, read into a Float32Array and released in finally. Existing tf.tidy is synchronous; the returned tensor survives its asynchronous read and is disposed in finally. All vectors must be nonempty, finite and identically sized; dimensionality is measured, never hardcoded. Work is sequential with event-loop yields. Cancellation is checked between images and after a safe completed extraction; it does not interrupt an active GPU kernel, native decoder or upstream weight download. Source files are preserved. Failed/cancelled runs produce no partial prepared snapshot; already valid cache entries can be reused on retry.

Cache key: original SHA-256 + MobileNet package/architecture/alpha/versioned TF Hub weight identity + preprocessing ID. It does not include names, labels or group IDs. Session-only LRU, bounded by 500 vectors and 32 MiB, whichever is reached first; eviction and Clear cache are available. Copies at cache boundaries protect vectors from caller mutation. A label change can reuse features while rebuilding its label matrix and snapshot. No IndexedDB or persistent embeddings.

Extraction reports processed/total, elapsed and per-image time, cache hits/misses and extracted/reused counts. UI shows live tensor counts and reported bytes (approximate backend accounting, not total RAM/GPU use). Original File references remain in source state; previews and embedding buffers consume additional bounded memory. File-byte limits do not cap decoded pixel memory: exceptionally large compressed images may still exhaust a device.

## Prepared partitions and immutable snapshots

PreparedDataset contains separate train/validation/test partitions. Each has ordered sample IDs, one contiguous row-major Float32Array X, Int32Array integer labels, dynamic sample count/dimension/class count. One-hot labels are generated on demand to avoid retaining another full representation. Temporary feature rows are discarded after packing; cache copies are retained under the LRU policy.

Snapshot metadata is deeply frozen: dataset ID, timestamp, source metadata signature, sample IDs/hashes/groups/labels, class mapping, copied split assignments/configuration, backbone/weight identity, preprocessing ID and measured embedding dimension. Builder copies caller-owned split arrays/configuration before preserving them. Changes to source images, labels, groups, class names/order or split controls mark the UI snapshot outdated; explicit splitting/preparation is required again. Reverting to precisely identical source/configuration restores correspondence. Old snapshots are not silently rewritten.

Numerical matrices are owned buffers exposed for efficient Phase 1C reuse; JavaScript cannot freeze a nonempty typed array. Treat these buffers as read-only. Metadata immutability does not prevent a caller from intentionally corrupting its numerical matrix. Consumers should not mutate prepared arrays.

createPartitionTensors(partition,mapping) creates xs [N,D] and ys [N,K]. Initialize TensorFlow first; the **caller owns both tensors and must call the returned dispose() in finally**. These tensors are not retained by the dataset builder. Frozen-backbone extraction for all partitions is permitted because it fits no parameters. Future classifier fitting and tuning must exclude test data.

## Automated tests and measured results

Windows commands:

```powershell
npm.cmd ci --cache .npm-cache
npm.cmd run test:dataset
npm.cmd run test:ml
npm.cmd run lint
npm.cmd run build
npm.cmd run dev -- --host 127.0.0.1
# In a separate terminal, with local Chrome or Edge installed:
npm.cmd run test:browser
npm.cmd run test:browser -- --ui --cpu
```

The browser harness defaults to installed Windows Chrome/Edge, uses a separate temporary profile under ignored node_modules/.tmp, and opens no visible window. DATALAB_BROWSER and DATALAB_URL can override paths/URL. It downloads public pretrained weights; generated images stay in the local page. The execution sandbox blocked its DevTools connection, so successful automated browser checks used an approved execution override. No product runtime permission prompt is added.

Native Node service tests use deliberately mocked four-value vectors for fast orchestration checks; these are explicitly not ML accuracy or real-embedding evidence. Browser tests and test:ml use genuine pretrained inference. See measured browser results and remaining manual checks below.

### Recorded results (2026-12-14)

- Dataset service suite: **14 tests passed, zero failures**, including class limits/names/deletion/reassignment; file signatures/empty/oversize/capacity and mocked corrupt decoder cleanup; original-byte hashing; quality/conflicting duplicates; seed and ordering invariance; whole and mixed-class groups; impossible coverage; unlabeled transitive bridges; corruption of leakage coverage/mapping/hash/group; bounded cache/copies/invalidation/reuse; cancellation and failure recovery; finite/consistent vectors; shapes; frozen source/split metadata; source invalidation; tensor adapter disposal and isolation from caller edits during asynchronous preparation.
- 300-sample metadata fixture, three deterministic split runs: **54.1 ms** in one recorded run (varies with system load). Each default split had **210/45/45** samples with **70/15/15 per class**. This is a splitting benchmark, not feature extraction.
- Mocked four-dimensional 90-sample orchestration test: partition X shapes **[63,4] / [15,4] / [12,4]**. These dimensions are deliberately mocked and not MobileNet output. Tensor adapter creation/disposal returned to its starting tensor count for each partition. Source and caller-owned split edits did not mutate frozen snapshots.
- Lint: passed. Strict TypeScript + production build: passed; 1,293 transformed modules, JavaScript about **1,343 kB / 359 kB gzip**. Existing nonfatal chunk-size warning remains.
- Phase 1A real-weight Node CPU regression: five finite [1,1280] embeddings, **108** live tensors after every extraction. Load/warm-up **15,256 ms** in the audited run.
- Final Phase 1A regression after implementation also passed all five real-weight CPU extractions at the **108-tensor baseline**, with model load/warm-up **14,656 ms**.
- Real browser pipeline, headless Chrome using **software WebGL (SwiftShader)**: **90 unique synthetic 32×32 PNG images**, three classes, successful sequential decoding/import; **four invalid files rejected** (text renamed PNG, empty, oversized, corrupt PNG). Model load/warm-up **39,984 ms**.
- Real browser cold feature preparation: **51,451.7 ms**, **1,280 measured dimensions**, **90 misses / newly extracted vectors**. These are real pretrained features from synthetic images, not fabricated vectors or classification performance.
- Real prepared browser shapes:

| Partition | X features | One-hot labels (generated on demand) |
| --- | --- | --- |
| Train | [63, 1280] | [63, 3] |
| Validation | [15, 1280] | [15, 3] |
| Test | [12, 1280] | [12, 3] |

- Warm second preparation: **482.4 ms**, **90 cache hits / zero misses**. Model tensor baseline **108**, after cold preparation **108**, after cached preparation **108**, and after **20 extra uncached image extractions 108**. Browser cancellation between steps passed; source-change snapshot invalidation passed.
- Example measured browser feature prefix: **0.73314345, 0, 0.00673807, 0.02717425**. Exact floating point values can differ by backend and fixture row order; no code hardcodes these values.
- Actual browser UI: created three classes through React controls, rejected duplicate class name, imported **10 valid images through drag/drop** (including one exact duplicate), rejected one invalid file individually, detected conflicting duplicate labels, corrected its label, generated a safe split, blocked preparation for the undersized dataset and retained **all ten images** when deleting a class (four became unlabeled).
- Browser WebGL-unavailable test: canvas and OffscreenCanvas WebGL contexts deliberately unavailable before application startup; runtime selected **CPU**. Blocked TF Hub downloads produced a retryable error; unblocking and retrying reached ready. One recorded CPU retry load/warm-up was **11,345.4 ms**. This is a controlled fallback test, not a claim that Chrome's disable-webgl flag alone disables every WebGL context.
- Browser format regression after CPU retry: genuine **JPG, PNG and WebP** canvas encodings each decoded as **32×32**, returned **1,280 finite features**, and left tensor count at **108**. Recorded extraction durations: JPG **3,500.2 ms**, PNG **3,075.4 ms**, WebP **3,246.6 ms**; model retry in that run **13,224.6 ms**.
- Final saved `npm.cmd run test:browser -- --ui --cpu` command passed. Retry load **12,759.7 ms**; format extraction times **3,942.6 / 3,625.0 / 3,368.2 ms** for JPG/PNG/WebP, again **108 tensors before/after**. Network instrumentation observed **76 requests and zero non-read requests** (all request methods GET/OPTIONS); manual inspection with real user data remains recommended.

These measurements cover a synthetic technical fixture, not the specification's real Paper/Plastic/Metal photograph dataset. GPU/browser/device conditions affect timing. Raw photo throughput, native-hardware WebGL performance, visual quality and usability remain unmeasured. Automated tests verify representative UI controls and real browser services; they do not exhaustively click every UI path.

Verified acceptance: foundation regression, dynamic classes/labels, representative browser multi-import and rejection, duplicate/conflict detection, dataset statistics, deterministic safe stratified/group splits, frozen mapping, real browser embeddings, service-level progress/cancellation/cache reuse, tensor cleanup, real matrix/label shapes, immutable metadata, source invalidation, all 14 dataset tests, lint, strict compilation and production build. Pending manual acceptance: full real-photograph pipeline; all batch/filter/pagination/picker/rename/remove controls; the Prepare/Cancel UI buttons during a valid full-sized dataset; 500-image browser stress/resource behavior; target hardware WebGL and Edge coverage; keyboard/responsive usability; navigation/unmount during operations. No measured classification accuracy or production readiness is claimed.

## Manual acceptance and demonstration

1. Start Vite, open its URL in Chrome/Edge, and verify Dataset preparation and ML foundation tabs. Tab switching must preserve the draft dataset. Confirm TensorFlow/MobileNet ready and the active backend on the foundation page.
2. Create your own classes; test empty, duplicate and sixth names. Rename and delete a class; confirm associated images remain unlabeled. Follow [local demonstration dataset instructions](demo-dataset.md) for photographs you own.
3. Import multiple JPG, PNG and WebP files via picker and drag/drop. Verify previews, dimensions, sizes and summary. Mix valid files with empty, corrupt, unsupported and >10 MiB files; only individual invalid files should reject. At 500 images, additional files should reject.
4. Test per-image and batch class assignment, class/annotation filters, page selection, removal and shared group editing. Assign actual related objects/sessions/bursts together. Review duplicate warnings from the same bytes under different filenames; conflicting class labels must block preparation.
5. Inspect distribution, min/max resolutions, imbalance/low-resolution advice, unique-image minimum and group counts. Under 30 unique images per class must remain blocked. Unlabeled images must stay out of supervised splits.
6. Generate a split with seed 42, then again with the same source/configuration. Verify identical assignments/counts. Change seed and inspect the changed assignment (a different outcome is not guaranteed for constrained tiny datasets). Check every class occurs in each partition and leakage passes. One shared group per class must fail safely.
7. Prepare a valid dataset, monitor progress, time, cache counters and tensors. Inspect dynamic shapes, label mapping and actual feature values. Cancel, verify sources remain, then retry. Reprepare unchanged data to see cache hits.
8. Change a label/group/name/source image or split setting after preparation. Confirm outdated status and explicit new split/preparation requirements. Old frozen labels/results must remain unchanged.
9. Repeat with a realistic full-resolution dataset on target hardware; record browser/version/backend, model-load, cold and warm preparation times, memory/counts and actual shapes. Headless SwiftShader measurements below do not represent hardware WebGL performance.
10. Inspect Network manually for unexpected uploads; test keyboard navigation, mobile-width layouts, tab switching during preparation and leaving the page during an active operation. No real-world classifier performance is claimed.

## Phase 1C integration requirements and limitations

Use only a current, successfully prepared snapshot. Preserve mapping/order, split/configuration and preprocessing/weight identity. Use contiguous partition buffers or the owned tensor adapter. Fit a classifier only on train, tune on validation and reserve test for a later final assessment. Cache identity must change if weights or preprocessing change. Dataset state is session-only; reload loses it, so keep original files and a truthful local capture manifest.

Known limitations: group independence relies on user-provided provenance; hashing does not find visual near-duplicates; safe split search is bounded and not globally optimal; UI has no persistent project/version/manifest import; large ML bundle retains Vite's nonfatal >500 kB warning; active decoding/inference/download cannot be immediately interrupted; decoded pixel memory is not capped; no cross-device speed or accuracy guarantee. Full real-photograph acceptance and target-device performance remain a prerequisite to calling Phase 1B product validation complete. No automatic Phase 1C implementation follows.
