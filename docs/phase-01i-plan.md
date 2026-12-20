# Phase 1I implementation strategy

Audit: preserve the existing uncommitted B–H work and legacy formats; no remote publication. V2 NLP-01–06 requires local labelled text, deterministic train-only vectorization, classification metrics, majority baseline, persistence and text inference. Its original limits are proposals; start bounded and benchmark the request's proposed 10,000 documents / 20 classes with additional token, nonzero and work caps before acceptance.

Reuse the shared CSV parser, stratified connected-group splitter, classification metrics, softmax, Worker transport, lifecycle/leases, structured repository/session, secure archive/container and model library. Add two stores in additive schema 6, retaining the existing shared original CSV store. Generalize the structured repository's task identifier and import/preparation hooks only as needed. Do not change old payload versions.

Implement deterministic Unicode normalization/tokenization and project-authored small optional English/French function-word lists preserving negation; no language package, stemming, pretrained models or dependency. Vocabulary and smoothed IDF fit exclusively on frozen training documents; use sparse index/value pairs with count or sublinear TF and optional L2. Models have bounded dense class-by-vocabulary coefficients, never dense document-by-vocabulary matrices.

Implement and independently verify multinomial Naive Bayes first, then persistent UI/Worker/evaluation/reload/ZIP/standalone workflow. Only after that proof add sparse full-batch softmax logistic regression adapted from the tabular mathematical objective. Expose only real alpha/prior or optimizer parameters. No fake epochs, progress or scores.

Validate analytic TF-IDF/NB/softmax/gradient fixtures, Unicode/negation/unknown/zero vectors, group leakage, missing/conflicting labels, persistence/migration/quotas/cancellation/artifact bounds and safe plain-text rendering. Run the previous 115 tests, new native and browser workflows, production standalone acceptance and bounded 100/1k/5k/10k benchmarks. Separate public-reference data from synthetic and physical-device evidence. Keep clustering and Phase 1J unavailable.
