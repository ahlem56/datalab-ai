# Phase 01: ML foundation prototype

## Scope and repository audit

Implemented only Phase 1A from the pasted user request. The Word specification is product reference material; its broader first-week classifier/export scope does not override the narrower request. No classifier training, datasets, cloud, authentication, export or deployment is included.

Initial repository: working React/Vite starter, npm lockfile and installed dependencies. React/React DOM 19.3.1, Vite 8.4.2, TypeScript 6.0.3, ESLint 10.17.0 installed. React plugin and flat ESLint recommended TypeScript/hooks/refresh configuration preserved. Vite configuration unchanged. Both TypeScript projects now explicitly enable strict mode. No AGENTS.md found in the repository or its immediate parent. Git was not initialized; no git history or commits created.

Environment: Node 24.24.0, npm 11.21.3. Node satisfies installed Vite's ^20.19.0 || >=22.12.0 requirement. PowerShell blocks npm.ps1; npm.cmd works without changing execution policy. npm's default cache was unwritable in the sandbox, so commands use workspace .npm-cache (ignored).

## Dependencies

Added exact @tensorflow/tfjs 4.22.0 and @tensorflow-models/mobilenet 2.1.1. Lockfile updated. npm install reported zero vulnerabilities and npm ls reports no invalid peer dependencies. Existing dependency ranges retained. No paid API, Python or GPU server added. TensorFlow.js and the MobileNet package carry Apache-2.0 licenses; pretrained model provenance is the package's default Google ImageNet MobileNet V2 TF Hub artifact.

## Architecture

- src/ml/config.ts: pinned backbone, maximum upload bytes, preprocessing identifier.
- src/ml/types.ts: service state, owned decoded-image resource and embedding interfaces.
- src/ml/runtime.ts: shared initialization promise, WebGL then CPU, kernel smoke check and error state. Failed initialization can be retried; successful initialization reused.
- src/ml/backbone.ts: shared pretrained model promise, load/warm-up timing and retryable state. Graph inference only; weights never updated. Kept for the browser session.
- src/ml/preprocessing.ts: file validation, native decoder and owned object URL.
- src/ml/embeddings.ts: real feature extraction, dynamic dimension, asynchronous data read and tensor cleanup.
- src/features/ml-prototype/: temporary diagnostic page and responsive CSS.
- src/App.tsx and src/index.css: starter replaced with diagnostics and minimal global styles. Unused starter assets/App.css retained.
- scripts/ml-smoke.mjs: reproducible real-weight CPU package integration test.

No extra state library or worker. Diagnostic state is polled once per second and the interval is cleared on unmount. Services deduplicate React StrictMode initialization. UI disables image changes/extraction during operations.

## Backbone and preprocessing contract

MobileNet package 2.1.1, version 2, alpha 1.0, package default pretrained classification/2 artifact. Default URL: https://tfhub.dev/google/imagenet/mobilenet_v2_100_224/classification/2 (redirects may occur). Backbone loads asynchronously with warm-up; displayed duration includes download, graph setup and warm-up after runtime initialization.

Contract ID: mobilenet-2.1.1-rgb-native-api-v1. Accept nonempty files up to 10 * 1024 * 1024 bytes. Validate JPEG/PNG/WebP signatures independently of filename/MIME, then require successful HTMLImageElement.decode and positive natural dimensions. Reject malformed content even if it has an image extension. Signature and decoder checks are format validation, not a full security scanner.

Use browser-decoded natural dimensions; tf.browser.fromPixels(element, 3) yields RGB integer pixels [0,255]. Alpha is discarded. Browser-native color/orientation handling applies. No custom crop, resize or normalization. The installed MobileNet infer implementation casts to float, maps [0,255] to [0,1], bilinearly stretches to 224x224 with alignCorners=true only when needed, and batches internally. Preserve this exact contract in future training and inference; changing it requires a new identifier. Transparent/animated images use browser rendering behavior; no custom compositing/animation processing.

Call model.infer(rgbTensor, true). This returns the feature vector rather than classification logits. Validate [1,N], read N dynamically from actual data and ensure finite values. The CPU smoke test observed N=1280; production code does not hardcode it.

Reference: https://github.com/tensorflow/tfjs-models/tree/master/mobilenet ; implementation verified against installed 2.1.1 dist/index.js, not just current README.

## Memory and privacy

Synchronous tf.tidy owns input and infer intermediates. The returned tensor survives until its data read completes and is disposed in finally, including failure. Results retain a copied Float32Array, no tensors. UI replaces old results. Tensor counts are measured before and after extraction; global counts may include other concurrent work. tf.memory is approximate on some backends and is not total browser/GPU RAM.

Object URLs are revoked on decode failure, replacement and component cleanup. Decoded resources finishing after unmount are disposed. Backbone weights remain resident intentionally for reuse. Application uploads no images or embeddings, persists no data and adds no analytics; pretrained weight requests require network access. Browser cache behavior is not guaranteed offline storage.

## Commands and actual results (2026-12-14)

- npm.cmd install --save-exact @tensorflow/tfjs@4.22.0 @tensorflow-models/mobilenet@2.1.1 --cache .npm-cache: passed, 64 packages added, zero reported vulnerabilities.
- npm.cmd ls --depth=0: passed, dependency tree resolves.
- npm.cmd run lint: passed.
- npm.cmd run build: passed (tsc -b plus Vite), 1275 modules. Bundle ~1,311 kB / 349 kB gzip. Nonfatal >500 kB chunk warning retained.
- npm.cmd run dev -- --host 127.0.0.1: started; HTTP GET / returned 200.
- Real-weight CPU smoke test run from node_modules/.tmp/ml-smoke.mjs, now preserved as scripts/ml-smoke.mjs / npm.cmd run test:ml: downloaded and loaded backbone in 13,720 ms; repeated synthetic RGB extraction results below. This tests package compatibility, not browser decoding or the UI/services end-to-end.
- Chrome headless debugging attempt: connection to localhost:9222 refused. Automated browser validation unavailable in this session.

CPU smoke result: all five extractions returned shape [1,1280] with finite values and identical first values (0.55951875, 0, 0.40364286). Live tensor count returned to the 108-tensor backbone baseline after every extraction. This is verified package-level memory stability on CPU, not yet browser service validation.

## Manual browser acceptance checklist

1. Run npm.cmd ci --cache .npm-cache, then npm.cmd run dev. Open the URL printed by Vite in Chrome or Edge.
2. Wait for TensorFlow and MobileNet ready. Confirm TF version 4.22.0, backend webgl (or cpu), and a nonzero model loading duration.
3. Upload a genuine JPG, PNG and WebP separately. Verify preview, original dimensions and byte size. Select the same image again to confirm input reset works.
4. Extract embeddings. Expect success, finite values, nonzero measured duration and actual dimensions (CPU package test observed 1280).
5. Extract the same image at least 20 times; compare tensors before/after and idle count after warm-up. Counts should stabilize, without monotonically growing live tensors. Replacing images should release prior previews.
6. Try an empty file, text renamed .png, damaged file with valid magic bytes, unsupported GIF and a file over 10 MB. Expect understandable errors and no extraction for the rejected file. The previous valid preview may remain usable.
7. Use a fresh browser context with cache disabled, block TF Hub/model download requests or disconnect before model loading, then reload. Expect error state and Retry initialization. Restore network and retry; model should become ready. Offline reload may succeed if the browser has cached weights.
8. Disable WebGL in a separate browser session, reload and check CPU fallback. Do not change the backend during an active model session.
9. Inspect DevTools Network while uploading/extracting: no image, embedding or learned model upload requests. Check keyboard focus, narrow layout and console errors.
10. Navigate/reload after image replacement; verify no persistent image or embedding storage is created. Record browser/device/backend and timing when reporting feasibility.

Verified: strict compilation, lint, build, dev HTTP serving, package resolution and real CPU package inference. Pending: browser React rendering, decoding/upload, WebGL initialization/fallback, service-level repeated extraction memory stability, malformed-image UI handling, download-error retry and network privacy inspection. Full acceptance remains pending those browser checks.

## Limitations and next step

Large ML bundle; no chunk optimization claimed. CPU can be slow and block the main thread. No progress percentage from upstream loader, download cancellation, dedicated worker, persistence, classifier or accuracy claims. File-byte cap does not cap decoded pixel memory, so very large compressed images may exceed device resources. Failed upstream graph downloads may allocate resources outside this service's control; browser failure/retry memory behavior needs validation. No universal browser support or offline guarantee. Synthetic smoke-test values demonstrate real inference, not classification quality.

Next: complete manual acceptance and record device/backend timings and memory results. Then agree on the next bounded Phase 1 task; no next phase starts automatically.
