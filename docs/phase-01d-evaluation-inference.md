# Phase 1D — Evaluation and inference

## Scope, audit and integration

Implements independent test evaluation and image/webcam inference, entirely in the browser. Uses existing TensorFlow.js 4.22.0, MobileNet package 2.1.1, frozen MobileNet V2 alpha 1.0, prepared snapshots, trained heads and protected model leases. No dependencies, Python backend, paid services, persistent storage, export/import or next-phase functionality added.

Reviewed Phase 1A/1B/1C documentation, original project specification supplied earlier, preprocessing/embedding contracts, dataset builder and test interfaces, training metadata/ownership, registry leases and native DevTools browser harness. The pasted Phase 1D request determines this increment's scope. All existing uncommitted work was preserved; no Git reset, commit, remote publication or unrelated configuration upgrade.

Before changes: 14 dataset tests, 11 training tests, five real MobileNet CPU extractions, lint, strict production build and full browser training regression passed. The browser regression trained actual heads on real pretrained embeddings, retained two independent models, cancelled a third, verified no training access to test numerical data and returned to 108 tensors after explicit disposal.

The user's prior TrashNet results (213 images; train 149 / validation 32 / reserved test 32; 15 epochs; selected epoch 4; validation loss 0.474411; training about 11.91 seconds; 112 tensors with one head) are user-reported observations, not reproduced evaluation results. Real-photo evaluation, native reference-device latency and physical camera operation were not tested here.

## Architecture and changed files

- `src/ml/evaluation/`: types, eligibility/snapshot validator, evaluator, metric formulas, confusion matrix, classification report, error analyzer, recommendation rules and bounded evaluation registry.
- `src/ml/inference/`: types, model/output validator, shared temporary head prediction, prediction sessions, threshold decisions, latency benchmark and webcam lifecycle service.
- `src/ml/operationCoordinator.ts`: exclusive service-level operation ownership and UI subscriptions.
- `src/ml/training/modelRegistry.ts`: optional original dataset provenance associated with each successful model, plus explicit provenance release. Existing leases/selection/removal preserved.
- `src/ml/training/trainer.ts` / types.ts: training acquires the shared lock, records frozen training context, and passes the original prepared reference to the registry without reading test data.
- `src/ml/embeddings.ts`: image extraction delegates to a shared native-pixel extractor for images and video/canvas frames. Same RGB/MobileNet preprocessing, dimension validation and tensor cleanup.
- `src/features/evaluation-prototype/`, `src/features/inference-prototype/`, shared ModelSelector/BlobPreview: two temporary diagnostic tabs with lifecycle cleanup. Existing UI and navigation remain mounted to preserve session data; camera activity is explicitly stopped on leaving its tab.
- Existing dataset, training and ML diagnostic components integrate operation conflicts. App adds evaluation/playground tabs.
- New evaluation/inference fixture suites and full browser evaluation workflow. Existing browser harness gains --evaluation and destination/payload inspection. package.json/ESLint/README updated, without dependency changes.

## Original snapshot ownership and model selection

Successful registration borrows the exact prepared snapshot and captures frozen copies of its original class/sample metadata and split configuration. This does not access test features during training. Multiple heads on the same preparation share the numerical matrices rather than copying them. Registry retention remains three heads; provenance is released with its model or explicitly through forgetDataset(id). Raw source File/preview references and prepared buffers may remain while the corresponding retained model needs original test data.

Evaluation resolves data **from the selected model's registry entry**, never from the current editable dataset session. It validates composite snapshot ID (datasetId@preparedAt), source signature, mapping, backbone/preprocessing identity, recorded leakage, complete test sample assignment, matrix dimensions, finite features, valid integer labels and class membership. Wrong/missing originals block evaluation with an actionable message. A historical model can still perform inference after original test data is released.

Model selectors list only retained successful artifacts with restored checkpoints. They show original run/date, snapshot, frozen labels, configuration and validation checkpoint metrics. No automatic model choice based on test scores. All predictions decode the selected artifact's original mapping; renaming the current dataset does not relabel older models.

## Independent test-set protection and evaluation history

Evaluator acquires an exclusive operation lock and model lease, validates the original test partition, computes a SHA-256 manifest, performs optional warm-up and predicts in controlled batches. It calls predict only: no fit, compile, setWeights, optimizer, split regeneration, embedding recomputation or test-based checkpoint selection.

Manifest identity includes original model snapshot ID, frozen class mapping, ordered sample IDs/content hashes/groups/labels and copied feature/label bytes. An unchanged model and manifest reuse the completed record, with the same evaluation ID; batch-size changes do not create a different metric result. Cached records retain their original timing metadata and are identified as reused in the UI.

Session consultation tracking distinguishes the first held-out model assessment from exploratory evaluation of another model on previously consulted data. It detects overlapping content hashes across snapshots and shared groups within a dataset, not just identical manifest IDs. A conservative consultation entry is created before prediction, so cancellation/failure does not erase the fact that the partition was accessed. Repeating the same unchanged model does not by itself count as a different-model comparison.

Historical record mode is immutable. If other models later consult overlapping test data, the UI adds a current explanation to the earlier record rather than rewriting its original metrics/mode. These labels depend on recorded provenance and this session's knowledge; they cannot establish that data was never consulted elsewhere. Reloading does not scientifically restore independence. Improvements or selection informed by test findings require new genuinely unseen final data.

Bounded policy: 20 completed evaluation records; 50 consultation manifests. Evicting a displayed record does not erase its consultation ledger. A new manifest at the ledger limit is rejected with guidance to preserve records and use new independent data. Each record includes IDs for evaluation/model/run/snapshot/checkpoint, manifest hash, frozen mapping, timestamp/backend, status, metrics, matrix, every prediction, errors, recommendations, duration, head-only timing and memory observations. Removing a model never mutates an evaluation record.

## Metrics, loss and classification report

Raw top-1 predictions are used for all ordinary evaluation metrics, independent of abstention settings. Internally accuracy/precision/recall/F1 are fractions in [0,1]; only UI formatting converts them to percentages.

- Accuracy = diagonal/correct count divided by sample count.
- For class c: TP = matrix[c,c], FP = predicted-column total minus TP, FN = actual-row total minus TP.
- Precision = TP/(TP+FP); recall = TP/(TP+FN); F1 = 2PR/(P+R).
- Macro precision/recall/F1 give each configured class equal weight, including zero-support classes.
- Weighted F1 weights per-class F1 by actual support.
- Zero denominators produce zero plus explicit warnings for no support/no predicted positives.
- Test categorical cross-entropy is mean -log(score_of_actual_class), after normalizing each Softmax row by its sum and clipping to [1e-7,1-1e-7], matching installed tfjs-layers 4.22.0 categoricalCrossentropy behavior within floating point tolerance.

Softmax output must have the exact K values, finite nonnegative scores, upper tolerance 1e-5 and row-sum tolerance 1e-3. Accumulation uses all individual sample predictions, not an unweighted mean of unequal batch metrics. A report includes class name, TP/FP/FN, precision/recall/F1/support; overall accuracy/loss, macro aggregates, weighted F1 and total/correct/incorrect counts. Fewer than 10 samples per class produce cautious-interpretation warnings.

### Independent reference verification

The hand-calculated partial fixture has actual rows/predicted columns:

```text
2 1 0
1 1 0
0 1 2
```

Total 8; accuracy 5/8 = 0.625. Per-class precision [2/3,1/3,1], recall [2/3,1/2,2/3], F1 [2/3,2/5,4/5]. Macro precision 2/3, macro recall 11/18, macro F1 28/45, weighted F1 13/20. With top score 0.8 and alternatives 0.1, loss = (-5 log(0.8)-3 log(0.1))/8. Tests verify these independently calculated values, perfect/all-wrong fixtures, imbalanced support, zero denominators, and a separate TensorFlow categorical-loss reference. These are test fixtures, not application model results.

## Confusion matrix and error analysis

Rows are actual classes; columns predicted classes. Counts are frozen, with a separate per-row-normalized fraction matrix. Matrix totals equal evaluated sample count. UI offers count/percentage modes, accessible labels/table, and cell buttons that filter associated test samples, including correct diagonal examples.

Every sample records original ID/filename, actual/predicted indices, all raw scores, predicted/actual-class scores, top-two margin and snapshot reference. Misclassification means actual != predicted. Gallery supports actual/predicted filters, highest-score sorting and smallest-margin sorting. Up to 40 matching previews are mounted at once. Preview URLs are owned/revoked by BlobPreview. If a model's original previews were released, metadata remains available and the gallery explicitly reports unavailable images.

No automatic relabeling or correction. A correction belongs in the editable dataset followed by a new split/preparation; historical results remain immutable.

## Rule-based recommendations

No LLM/API. Recommendations use actual measured outcomes, consolidate by rule code and never retrain or adjust settings automatically:

- Per-class recall or precision below 0.70: review diversity/labels and corresponding missed/incorrect samples.
- Mutual confusion between two classes at least 20% of their combined test support: inspect that pair.
- Any per-class support below 10, or total below 30: larger independent benchmark recommended.
- Largest test support >2× smallest: inspect imbalance and macro/per-class results.
- Existing overfitting advisories or final train/validation accuracy gap ≥0.15: review validation behavior/diversity.
- Any incorrect prediction score ≥0.90: inspect high-score errors; scores need not be calibrated.
- Always explain the need for fresh independent data after test-informed optimization.

These are possible explanations and suggestions, not causal diagnoses or evidence of generalization.

## Image inference and score interpretation

PredictionSession acquires one exclusive operation and one protected model lease. It validates restored checkpoint, 2–5 frozen classes, mapping indices, backbone/weight/preprocessing identity and actual model input/output shapes. It prevents overlapping calls in that session. A session close invalidates pending output, waits for its safe tensor cleanup, then releases the lease and operation. Removed/failed/cancelled models are not offered by the registry.

File pipeline: Phase 1A signature/10 MiB/decode validation → native RGB pixels → shared MobileNet V2 feature extraction → actual measured D validation → head predict → asynchronous copied scores → finite/normalization validation → frozen class decoding/sorting → threshold decision. Every temporary image URL, embedding tensor, head input and output tensor is released. No embedding cache is used to disguise repeated-image compute latency. Images are not sent to a backend.

The exact existing preprocessing remains: RGB [0,255], MobileNet API alone normalizes to [0,1] and bilinearly stretches to 224×224 with alignCorners=true when required. No additional resize, normalization or fitted preprocessing. Webcam video frames go through the same extractPixelEmbedding service and native RGB contract. Output D is checked dynamically, never assumed to be 1280 in production inference.

Scores retain original class indices and are displayed descending, with all K classes (K≤5). Ties use stable class order. Top-1 means highest actual model output, not an assertion about an image's true material. Softmax scores are not necessarily calibrated probabilities of correctness.

Default threshold 0.70, configurable 0–1. Top score >= threshold accepts the frozen class; otherwise Uncertain. Pure applyThreshold reinterprets stored scores without feature extraction or head prediction. Equality is exact with the recorded numeric score; no random fallback class. Threshold has no effect on ordinary evaluation metrics. It is not advanced calibration or a reliable unknown-object/out-of-distribution detector.

## Webcam lifecycle and scheduling

Camera starts only from explicit Start camera action. Native getUserMedia requests video (ideal 640×480) and audio:false, requires HTTPS/localhost and usable media APIs. Preview is muted/playsInline. Denial, missing device/API, disconnected tracks, startup failure and inference errors are surfaced. Preview startup is bounded to 10 seconds; a track ending during startup also stops the session.

The loop awaits a complete MobileNet + head prediction before scheduling another. Target cadence 350 ms (~2.9 predictions/s if hardware permits); slower devices reduce rate naturally, with no queued/overlapping frame predictions. Frequency is measured from actual result intervals. No per-animation-frame inference and no recorded/stored webcam frames.

Stop invalidates the generation, cancels scheduling, detaches track listeners, stops every MediaStream track, pauses video, clears srcObject, awaits pending prediction cleanup and releases the model lease/operation. Old asynchronous results are discarded. Model switching stops the camera before switching and requires another explicit Start. Leaving the Playground, component unmount and page hiding stop it. A late permission result is immediately stopped if its request was superseded.

Mock lifecycle tests cover permission failure, sequential execution, pending startup cancellation, inference failure, disconnected tracks, stale-result prevention and release. Browser tests use a **synthetic canvas captureStream**, including actual video frames and real MobileNet inference. The fixture explicitly paints and requests frames; a static unpainted test canvas initially provided no frames and was corrected. This is not physical webcam validation.

## Concurrency, resources and benchmarking

Shared OperationCoordinator excludes training, evaluation, image sessions, benchmarks, webcam sessions and UI dataset work. Service-level acquisition rejects conflicts even if a button were incorrectly enabled. UI locks conflicting controls; selected-model leases prevent removal until safe completion. Backend choice remains the existing initialization strategy; no runtime backend-switch control added. Core lower-level predictHead documents that callers must already hold a lease/operation.

Temporary head tensors and outputs are disposed in finally, including invalid shapes/NaN outputs. Image decoder ownership is reused. Successful evaluation stores numerical JS metadata only, not live tensors. Camera sessions retain only the active stream/lease and last score result. Registered head variables remain owned by the registry until removal. Existing frozen MobileNet/head weights are never disposed by these services.

Each image result measures decode/preprocessing, MobileNet embedding, head predict/read, output sorting/decision and end-to-end pipeline time. Camera-frame decode time is zero because input is an existing video frame; RGB conversion is included in feature extraction. Camera permission/startup and UI rendering are outside prediction timing.

Benchmark supports 1–20 measured iterations and 0–3 excluded warm-ups; UI uses 1 warm-up + 5 measured. Reports count, mean, median p50 (mean of the middle pair for even counts), nearest-rank p95, min/max, backend and explicit scope. The head-only evaluation timing reports measured batch durations and amortized per-sample time; it is not image inference latency. Warm-up covers the configured first batch shape, not necessarily all later remainder shapes. The reference-device end-to-end p95 <500 ms remains a target, not a universal guarantee.

## Actual browser results

Environment: local headless Chrome, **SwiftShader software WebGL**, generated 32×32 training PNGs, genuine MobileNet features and actual trained Standard heads. Train/validation/test counts 63/15/12. No supplied real-photo test fixtures; no physical camera activated. All figures below are recorded measurements from one successful run, not hardcoded application data or real-world accuracy claims.

- First model test accuracy **1.0**; loss **0.08334376**; macro precision/recall/F1 and weighted F1 **1.0**.
- Per class: support **4**, TP **4**, FP/FN **0**, precision/recall/F1 **1.0**.
- Actual confusion matrix: `[[4,0,0],[0,4,0],[0,0,4]]`, total **12**, **zero misclassified fixtures**. Nonzero-error behavior is separately verified by independent partial/wrong fixtures and gallery/filter unit tests.
- Evaluation duration **342.9 ms**; measured warmed head predict/read **9.9 ms** for 12 samples, amortized **0.825 ms/sample**. The broader duration includes validation, manifest identity, warm-up and bookkeeping.
- Repeated same-model evaluation reused its record. A second trained model on the same test set was **exploratory**. Two historical records survived model disposal unchanged.
- A genuinely new synthetic PNG produced scores **C 0.84458125 / A 0.11257493 / B 0.04284383**. This verifies model output/class decoding, not image semantics. JPEG and WebP encodings also produced finite normalized scores. Threshold 1 abstained; threshold 0 accepted without changing scores.
- Individual JPEG/PNG/WebP pipeline timings: **413.6 / 417.1 / 414.4 ms**. They include preprocessing and actual repeated feature extraction.
- Separate warmed five-prediction benchmark: mean **309.72 ms**, p50 **307.6 ms**, p95/max **325.9 ms**, min **292.0 ms**, **one warm-up excluded**. This software-rendered synthetic-image result does not validate the target hardware/photo p95 requirement.
- Ten additional repeated real image predictions, three format predictions, UI prediction and warm-up/benchmark calls did not cause unexplained tensor growth.
- **116 tensors** with two retained heads before/after evaluation/inference/camera cleanup; **108** after both heads were removed. Head and every loaded MobileNet weight tensor had identical SHA-256 checksums before/after.
- Controlled permission denial, real synthetic MediaStream inference, manual Stop, model-switch stop and navigation stop passed across **three camera sessions**, with all stream tracks ended.

## Security and network inspection

Application processing uses only local files/frames, native Web Crypto and TensorFlow.js. No image/label/embedding/prediction/model upload implementation, recording endpoint, telemetry service or paid API was added. The only external application bootstrap traffic downloads public pretrained model files.

Browser inspection records destinations and request payload presence, checks image-bearing URL markers, and marks the private phase after model setup. In the recorded run: **310 HTTP requests**, **zero non-read requests**, **zero request payloads**, destinations **127.0.0.1, tfhub.dev, www.kaggle.com, storage.googleapis.com**, and **zero external requests during private evaluation/inference**. This is stronger than checking methods alone, and covers the tested synthetic workflow. Manual inspection on the user's browser/data remains appropriate; this is not a universal audit of arbitrary browser extensions or future code.

References consulted: [TensorFlow.js 4.22 API](https://js.tensorflow.org/api/4.22.0/), installed tfjs-layers categorical loss source for epsilon/normalization, and [MDN getUserMedia](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) for permission/secure-context behavior.

## Automated coverage and commands

Latest native suites passed: **10 evaluation tests, 7 inference/lifecycle tests, 11 training tests and 14 dataset tests (42 total)**, plus all five real MobileNet smoke extractions, ESLint and strict production build. The existing default dataset, CPU UI and training browser regressions were also rerun. The browser harness now handles Chrome closing DevTools before acknowledging Browser.close, preventing a successful test from lingering on shutdown.

After the shutdown fix, CPU UI and full training browser commands both exited successfully. The final training regression selected/restored epoch **3** rather than final epoch **5**, preserved zero test numerical accesses and returned to **108 tensors** after model removal. Final production bundle is approximately **1,408 kB / 378 kB gzip**; its existing nonfatal size warning remains.

Final full evaluation/inference rerun also passed model-specific display guards: stored predictions/benchmarks are shown only for their producing model, and model changes invalidate pending work. That run measured accuracy **1.0**, loss **0.04094932**, diagonal confusion counts **4/4/4**, evaluation **487.0 ms**, head batch **12.6 ms** and warm-image benchmark mean **321.22 ms**, p50 **326.0 ms**, p95/max **339.8 ms**, minimum **289.6 ms** (five measured, one excluded warm-up). Two heads remained at **116 tensors**, returning to **108** on removal; all weight, synthetic-camera and destination/payload checks passed again. These are a second stochastic synthetic training run, not replacement claims about real photographs.

```powershell
npm.cmd run test:evaluation
npm.cmd run test:inference
npm.cmd run test:training
npm.cmd run test:dataset
npm.cmd run test:ml
npm.cmd run lint
npm.cmd run build
npm.cmd run dev -- --host 127.0.0.1
# Separate terminal, local Chrome/Edge:
npm.cmd run test:browser -- --evaluation
npm.cmd run test:browser -- --training
npm.cmd run test:browser -- --ui --cpu
npm.cmd run test:browser
```

Evaluation suite covers independent metric/loss fixtures, orientation/coverage, zero denominators, immutable records/consultation bounds and overlapping manifests, recommendation thresholds, wrong/missing original snapshots, bad features/labels, unequal batches, cache reuse, weight/history preservation, cancellation/retry/conflict rejection, removed models and provenance release.

Inference suite covers real trained numerical-head updates/predictions, correct original labels after source renaming, missing/incompatible models, Softmax shape/finite/normalization failures, output tensor cleanup, threshold equality/reinterpretation, percentile definitions, repeated predictions, lease release, inference without test provenance, controlled camera denial/start/stop/disconnect/errors/nonoverlap and stale output prevention. JPG/PNG/WebP decoding and genuine MobileNet integration are exercised in the actual browser suite, not simulated Node accuracy claims.

Existing ML/dataset/training suites and browser modes remain available. Test executables use the installed TypeScript compiler and native Node testing/DevTools; no test package added. The browser harness supports DATALAB_BROWSER/DATALAB_URL and uses an isolated headless profile. Sandbox DevTools access required an approved execution override here; normal local operation has no such product permission requirement.

## Manual TrashNet evaluation

1. Run npm.cmd run dev and open the printed URL. Session reload loses models/data/history. Recreate/import your local Paper/Plastic/Metal dataset if starting a fresh session; keep original files and truthful capture/group provenance.
2. Review quality, generate the frozen split and prepare features. Your prior 213/149/32/32 counts are observations, not required outputs; use the actual displayed counts. Avoid inventing unknown group relationships or assuming hashing catches visual near-duplicates.
3. Train a head and choose its validation checkpoint/configuration before looking at final test performance. Confirm completed/restored and retained model availability. No retraining or reimport is needed merely to navigate to evaluation/playground.
4. Open Model evaluation, explicitly choose the desired run and verify original snapshot, class mapping, test count and matrix shape. Click Evaluate model. Confirm processed count equals the original test count and the matrix total matches it.
5. Inspect test accuracy/loss, per-class precision/recall/F1/support, macro and weighted metrics, warnings and recommendations. Low performance is a legitimate result; do not conceal it. Test metrics need not equal validation metrics.
6. Toggle count/row-normalized matrix modes. Select off-diagonal cells; inspect actual/predicted labels, original previews and all scores. Test actual/predicted filters and high-score/uncertain sorting. Do not auto-correct labels in the evaluation view.
7. Evaluate the unchanged model again: expect stored-result reuse. Evaluate a different model on overlapping test data: expect exploratory labeling and explanation. If these results guide improvements, collect a fresh independent final test set.
8. Change the editable dataset or create a new preparation. An older model must continue to use its original retained test snapshot, not the new source. If original provenance is released/unavailable, evaluation must block; its prior reports and image inference remain usable where the model remains retained.

## Manual unseen-photograph prediction

1. Open Model Playground and choose a retained successful run. Confirm its original classes/checkpoint. Take new photographs not used in train/validation/test.
2. Upload or drop JPG, PNG or WebP. Verify dimensions/preview; click Predict image. Check all sorted class scores and top-1/accepted decision.
3. Move threshold above/below the top score. Scores and prediction count should remain unchanged; only acceptance/Uncertain changes. Unknown objects can still receive high scores: thresholding does not establish known/unknown truth.
4. Repeat predictions and run the five-measurement benchmark. Check detailed stage timings, backend, excluded warm-up and tensor stability relative to retained model count. Do not compare head-only evaluation latency with full-photo latency.
5. Try invalid, empty, unsupported and >10 MiB files. They should fail clearly without disposing your model. Switch retained models and verify frozen labels. Navigation preserves models/evaluations; changing source labels must not rewrite historical class names.

## Manual physical webcam acceptance

1. Use localhost or HTTPS in a browser/device with a camera. Select a retained model, click Start camera and explicitly allow video access. No audio permission should be requested.
2. Verify live preview, sequential score updates, accepted/Uncertain decision, measured frequency and latency. Try changing the threshold; no automatic recording/upload should occur.
3. Stop camera and verify the camera indicator turns off. Restart, switch models, navigate away from Playground, hide the page and close/reload it; tracks/preview/inference should stop safely.
4. Deny permission in a fresh permission context and check the error. Test unavailable/disconnected hardware where feasible. A stuck preview should time out rather than remain indefinitely starting.
5. Inspect browser Network destinations/payloads during live prediction and compare tensor counts after stopping. Actual physical-device performance and behavior remain unverified by the synthetic stream tests.

## Limits, acceptance and Phase 1E boundary

Verified technical mechanisms include original-snapshot evaluation, real batch scores/metrics, reference formulas, immutable histories, exploratory reuse tracking, raw top-1 matrix/report, threshold reinterpretation, actual browser image formats, two model switching, repeated inference cleanup, synthetic camera lifecycle, unchanged weights and destination/payload inspection.

Pending user-device acceptance: real TrashNet test results and error galleries, real unseen photographs, physical webcam permission/device behavior, native GPU/CPU p95, broader Edge/browser support, 500-image stress, prolonged/background operations and catastrophic device-loss/out-of-memory recovery. No real-photo accuracy or physical-camera claim is made.

Known limits: session-only provenance/consultation history cannot know prior external test use; user grouping may miss leakage; exact hashing is not perceptual detection; small test support limits conclusions; scores are uncalibrated; benchmark samples are few and synthetic; file-byte limits do not cap decoded pixel memory; active native operations and unanswered permission prompts cannot be forcibly interrupted; tf.memory is global/backend-dependent; registered matrices are borrowed read-only typed buffers; HMR/code edits during a live experiment are not a persistence guarantee; nonfatal large-bundle warning remains.

Phase 1E can serialize head architecture/selected weights, frozen mapping, preprocessing/backbone identity, snapshot/evaluation provenance and model card. It must preserve ownership/compatibility and must not infer that reloading makes a consulted test set independent. ZIP export/import, IndexedDB, persistent experiments/evaluations, deployment and all other restricted features remain unimplemented. No automatic next phase.
