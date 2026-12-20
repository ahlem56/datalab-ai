# Phase 1I — Text Classification and NLP implementation report

Implemented 2026-12-16. The fourth operational engine provides local sparse TF-IDF classification with Multinomial Naive Bayes and Logistic Regression. Clustering remains unavailable; Phase 1J has not started. See the [implementation plan](phase-01i-plan.md), [testing guide](phase-01i-testing-guide.md), [public data attribution](../scripts/fixtures/NLP-DATASETS.md) and [verification evidence](phase1i-verification.json).

## 1. Initial architecture audit

Reviewed the supplied Phase 1I request, V2 NLP-01–06 specification, Phase 1F/F.1/G/H reports, engine guide, CSV/profile services, classification metrics/splitting, tabular logistic solver, shared Worker transport, project/autosave/revision services, artifact dispatch and archive limits. The untouched starting suite passed 115 tests. Existing B–H work was already uncommitted and was retained; no reset, commit, remote publication or deployment was performed.

## 2. Reused existing components

Reused CSV UTF-8/RFC-style parsing, categorical encoding and stratified connected-group splitting; shared classification metrics/confusion matrices; stable softmax; operation contexts and shared computation lock; model leases/global three-model capacity; structured repository/workspace, autosave, revision conflicts, source CSV storage and model links; artifact repository, manifest/checksum/path/entry/expansion validation; existing diagnostic navigation/import UI. The dense tabular solver is not used to allocate document-by-vocabulary matrices. The shared Worker helper now ignores callbacks after settlement as well as stale tokens.

## 3. Technology and dependency decisions

No dependency added or upgraded. Unicode normalization/property escapes and small project-authored optional English/French function-word lists avoid a language-package download, third-party stop-list license and extra runtime/bundle dependency. No stemming, lemmatization, external inference, pretrained language model, Python or mandatory TensorFlow is introduced. Explicit source lists and tokenizer/vectorizer versions make the pipeline reproducible.

The local implementation owns maintenance and language limitations. Mathematical formulations are checked independently, rather than relying on successful fitting/finite output alone. The smoothed IDF and multinomial likelihood formulations align with the standard [scikit-learn text feature reference](https://scikit-learn.org/stable/modules/feature_extraction.html#text-feature-extraction) and [multinomial Naive Bayes formulation](https://scikit-learn.org/stable/modules/naive_bayes.html#multinomial-naive-bayes). No Python/scikit-learn runtime is installed or claimed as an executed reference.

## 4. Completed milestones

Audit/plan → Unicode import/cleaning/quality/grouping → train-only sparse TF-IDF → independently verified Naive Bayes → persistent native and actual UI/Worker/reload/ZIP/standalone Naive Bayes proof → sparse logistic implementation and analytical gradient checks → both-algorithm evaluation/Playground/persistence → public references, recovery, compiled UI, compatibility and bounded benchmarks. Naive Bayes completed its end-to-end browser proof before Logistic Regression became operational. Algorithm availability is individual, not a blanket planned-engine toggle.

## 5. New and modified files

New engine modules under `src/ml/engines/text-classification/`: `types`, `tokenization`, `vectorization`, `preparation`, `preparationExecution`, `preparation.worker`, `solver`, `runtime`, `execution`, `training.worker`, `evaluation.worker`, `artifact`, `standalone`, `engine`. Existing future-only contracts remain separate. New `src/projects/nlpRepository.ts`, `nlpWorkspace.ts`, `src/features/nlp/NLPStudio.tsx`. Modified central project routing/repository/MyProjects/App, engine registry/catalog, shared structured repository task union, database/schema, Worker settlement guard and project selector. New native/fixture/download/browser NLP scripts, public CSV/readme files, docs/evidence. Updated package test script, ESLint browser globals, strict type tests and old schema/catalog availability expectations. Existing payload formats and earlier phase evidence are retained.

## 6. NLP engine architecture

Strong types separate original CSV/text, document/annotation/schema/quality, editable cleaning configuration, frozen snapshot/vectorizer, sparse vectors/matrices, narrow train/validation fit input, learned NB/logistic parameters, text input/output, evaluation, experiments, handles and versioned artifacts. Runtime math is independent of React. `runtime.ts` contains pure fitting/scoring; `execution.ts` owns Worker factories. Worker entry points import pure runtime only, avoiding circular Worker bundles.

## 7. Text import capabilities

Shared CSV handles comma/semicolon/tab, UTF-8/BOM, quoted commas/newlines/escaped quotes, accents, emoji and empty fields. Invalid encoding, malformed rows, duplicate headers and raw resource caps fail explicitly. The selected text and categorical target are distinct; metadata is excluded from model inputs except optional grouping. Manual labeled additions preserve existing document values and create a new generated UTF-8 CSV version, invalidating current preparation. The generated version replaces exact previous CSV bytes; original text values remain present. Historical snapshots/models remain historical.

## 8. Dataset exploration

Original bounded plain-text previews, pagination (25 rows, 500 characters each), class counts/imbalance, min/max/mean lengths, empty/missing-label counts, exact/normalized duplicates, conflicts, short-document and term statistics, frequent imported terms and quality warnings. Exploratory global statistics never seed fitted vocabulary/IDF. Quality analysis is memoized by dataset/configuration; CSV profiling and exploratory UI analysis remain bounded main-thread operations, while preparation/model processing use Workers. These are diagnostic displays, not final professional UI.

## 9. Text preprocessing

Persisted NFC/NFKC, optional lowercase/whitespace normalization, punctuation and number retention/removal, URL keep/replace/remove, HTML-tag keep/remove, optional Arabic folding, stop words/custom list, unigrams/bigrams/both, TF strategy and L2 configuration. Default keeps punctuation, emoji and numbers, replaces URLs and removes HTML tags. Original text is separate from cleaned/tokens/feature state. HTML-like input always renders as text; it is never executed. Preview errors are displayed, not allowed to crash the component.

## 10. Tokenization and multilingual support

Unicode letters/marks/numbers, apostrophes within words, common punctuation and emoji handling replace ASCII-only word boundaries. English, accented French, Arabic-script and mixed controlled fixtures are tested. Optional Arabic folding removes specified diacritic/tatweel ranges and folds selected alef/alef-maksura variants; it is not morphology or translation. Script processing is not a claim of accurate Arabic/Derja sentiment. CJK word segmentation, every emoji grapheme sequence, language-specific clitics and universal linguistic support are not provided.

## 11. Stop words and N-grams

None/English/French and bounded custom stops. Included short lists are project-authored source, with no external corpus/list license; they retain common negation. Apostrophe/clitic forms are not exhaustively removed. N-grams are adjacent post-filter token pairs; unigram/bigram combinations are deterministic and bounded. Exact configuration/version travels with the model and trusted standalone runtime. Native equivalence checks cover NFKC, Arabic folding, URL/number/punctuation removal, French/custom stops, sublinear TF and combined N-grams.

## 12. Duplicate and label handling

Detect raw text duplicates, identical normalized token sequences, contradictory labels, empty-after-cleaning documents, missing labels, short/long input and imbalance. No automatic majority relabeling. Duplicate removal cannot silently remove a conflicting label: users must correct or explicitly exclude it. Related retained observations and optional source metadata form connected groups. Label markers inside text and duplicated target metadata trigger heuristic leakage warnings. Exact/normalized matching cannot discover every paraphrase or semantic leak.

## 13. Dataset splitting

Reuses seeded stratified connected-group splitting, default 70/15/15 and seed 42. At least three independent groups per retained class are required for three-class-covered partitions; infeasible protocols fail. Labels have a stable sorted mapping. Whole groups stay together, so actual ratios can differ. Exact assignments persist. Reload validates the persisted protocol/vectorizer and uses frozen assignments; it does not replace them with newly sampled splits.

## 14. Leakage prevention

Validate/clean and establish identities → freeze split → fit vocabulary and IDF only on training documents → transform immutable state → fit only train/validation input → explicit test evaluation. Unknown/new text never changes vocabulary or IDF. Training Worker payloads own only train/validation sparse data and frozen vectorizer/provenance, with no raw CSV or reserved test property. Tests use throwing getters and held-out-only terms to verify this boundary. Preparation Worker can inspect source rows to establish partitions, but never fits vocabulary on held-out rows. Evaluation has a separate Worker and ownership scope.

## 15. Vocabulary construction

Training term frequency ranks candidates, lexical code-unit ordering breaks ties, maximum vocabulary truncates the ranked candidates, and selected terms receive stable lexical indices. Configurable minimum document count and maximum document-frequency fraction. Versioned fitted state stores term/DF/frequency arrays, IDF, training count, labels and exact cleaning/vectorization configuration/snapshot ID. No empty vocabulary or implicit prediction-time expansion.

## 16. TF-IDF implementation

`idf(t)=log((1+n_train)/(1+df_train(t)))+1`. TF is raw count or `1+log(count)`. Optional L2 normalization leaves a zero vector unchanged. Unknown terms are ignored and counted; coverage is known generated terms divided by all generated terms after configured filtering/N-grams. Nonnegative finite values and consistent sorted indices are required. Independent corpus `cat cat dog` / `dog fish` verifies vocabulary, DF, IDF, counts, sublinear TF and L2 arithmetic.

## 17. Sparse representation and limits

Each document holds sorted index/value pairs, target integer and coverage metadata. No dense documents×vocabulary matrix is allocated. Class×vocabulary coefficients are bounded to 60,000 entries; fitted vectorizer metadata to 512 KiB. Raw caps: 10 MB, 10,000 documents, 50 columns, 10,000 UTF-16 code units/document, 20 classes, 5,000 vocabulary terms, 500 custom stops. Token/N-gram budget: 10,000 base tokens/document, at most twice that with combined grams, two million total terms/nonzeros. Logistic estimated work ≤500 million units, with conservative step eligibility. Shared artifact/record/ZIP quotas remain unchanged. V2's 5,000-text/2–10-class limits were explicitly proposals; the request's 10,000-text/20-class caps are combined with these stricter budgets and measured short/medium-text benchmarks, not a guarantee for every Cartesian combination of limits.

## 18. Naive Bayes

Class priors are empirical training counts or uniform. Smoothed likelihood is `(class_feature_mass+alpha)/(total_class_mass+alpha*vocabulary_size)`, evaluated in log space. TF-IDF is a nonnegative fractional-count representation, not a literal generative text guarantee. Softmax normalizes joint log scores; no direct probability-product underflow. Alpha 1e-6–100, default 1. Independent two-feature/count fixture gives likelihood 3/4 and posterior .9; separate prior/tie/zero-vector tests verify empirical/uniform behavior.

## 19. Logistic Regression

Adapted the Phase 1G full-batch multinomial softmax cross-entropy/L2 objective and stable log-sum-exp, with sparse row traversal instead of dense feature loops over every document. Zero initialization is deterministic; no ignored seed is exposed. Bias is unpenalized. Dense coefficient/gradient arrays are bounded separately from sparse documents. A conservative smooth-objective step bound rejects unstable rate/regularization/raw-count combinations. Actual objective history, iteration limits and tolerance are recorded; history evaluates the objective before each update, matching the independently checked one-step reference. It does not claim global optimality at an arbitrary iteration cap.

## 20. Configuration

Discriminated NB alpha/prior versus logistic rate/iterations/regularization/tolerance. Defaults: NB alpha 1/empirical; logistic .5/200/.001/1e-7. Cleaning, split, DF, vocabulary, TF, normalization, language/domain are separate from model hyperparameters. Unsupported fields/versions/options fail validation. Changes invalidate preparation; historical runs retain their configuration. No neural epochs, batches, checkpoints or pretrained-network settings appear in NLP controls.

## 21. Worker and cancellation behavior

Separate module Workers for preparation/restoring sparse data, fitting and held-out scoring. Shared transport handles tokens, owned transfers, abort/error/settlement and termination. Preparation stages correspond to real cleaning/grouping, train-vocabulary fitting and transformation; NB counts documents, logistic counts actual iterations. Project-scoped operations guard stale generations and leases. Switching flushes state, cancels work and unloads runtime weights; unsaved successful weights block a losing switch until retry/unload/discard. Native fallback checks fitting cancellation boundaries; it is bounded but not parallel. Browser recovery measured termination and preservation of earlier models.

## 22. Evaluation metrics

Shared accuracy, per-class precision/recall/F1/support, macro precision/recall/F1, weighted F1, log loss where score vectors exist, confusion matrix and balanced accuracy (macro recall). Explicit held-out evaluation uses the original frozen model/snapshot/vectorizer; no fitting. Missing-prediction precision/support warnings remain visible. Repeated results are cached; additional models on consulted data are marked exploratory. Evaluation results/history remain local; exported models include aggregates only.

## 23. Majority baseline

Fitted only from training label counts, with first stable class winning ties. Reused on validation/test without recomputing from those partitions. Accuracy alone can conceal minority failure; macro F1/recall/support accompany the baseline. Validation failure to improve triggers a diagnostic warning. The default logistic SMS result genuinely equals baseline and is retained, not hidden behind a universal accuracy threshold.

## 24. Binary and multiclass acceptance

Controlled spam-like, sentiment-like/multilingual and business/sports/technology fixtures: both algorithms learned the deliberately separable patterns, with correct class mappings and score sums. These are synthetic pipeline checks, not real-world NLP performance. Public reference results use fixed seed 42, grouped splits and default configurations in native Node JavaScript. Both source CSVs retained all converted records; conflict-exclusion protocol removed zero rows in this run.

| Reference / model | Train / validation / test | Test accuracy | Test macro F1 | Majority accuracy / macro F1 |
| --- | --- | ---: | ---: | ---: |
| SMS, Naive Bayes | 3902 / 836 / 836 | .962919 | .909209 | .866029 / .464103 |
| SMS, Logistic (200 iterations) | 3902 / 836 / 836 | .866029 | .464103 | .866029 / .464103 |
| Amazon sentiment, Naive Bayes | 700 / 150 / 150 | .793333 | .793324 | .500000 / .333333 |
| Amazon sentiment, Logistic | 700 / 150 / 150 | .793333 | .792587 | .500000 / .333333 |

The default logistic SMS model predicts only the majority class; its validation result also shows that failure. It needs validation-led convergence/configuration review before practical use. Both algorithms improve on the sentiment baseline; NB improves substantially on imbalanced SMS macro F1. No automatic hyperparameter search or test-driven tuning was performed. Full validation/test reports, configurations, lengths, vocabulary and sparse sizes are in [public reference evidence](phase1i-public-results.json). Data/rights: [UCI SMS](https://archive.ics.uci.edu/dataset/228/sms+spam+collection), [UCI Sentiment](https://archive.ics.uci.edu/dataset/331/sentiment+labelled+sentences), both identified by UCI as CC BY 4.0; original notices are retained.

## 25. Error analysis and feature inspection

Bounded original-text previews, actual/predicted classes, scores, length/coverage/unknown information; actual/predicted/correctness/low-coverage filters. Diagnostics discuss support, imbalance, weak vocabulary/baseline, language/domain mismatch and validation/test gaps. Training terms/DF/IDF, active features, average nonzeros/sparsity and class term associations are inspectable. NB shows class-conditional log likelihoods; logistic shows mapped class coefficients. These are associations, not causal or document-specific explanations. No unsupported feature-importance score is advertised.

## 26. Model comparison

Algorithm/version, complete vectorizer/model configuration, vocabulary, snapshot, validation accuracy/macro F1, fit time, model bytes, inference time and explicit test metrics. Different snapshot signatures warn against direct comparison, including altered labels, preprocessing and partitions. Validation remains the selection basis. Test labels are never included as input features.

## 27. Playground

Multiline text, character count, model selector/identity, classify/clear, class and normalized uncalibrated scores, latency, active terms/coverage and unknown warnings. Empty/oversized input fails; unknown-only text yields priors/biases with a clear no-textual-evidence warning. Scores do not imply calibrated confidence or a semantic understanding guarantee. Results are stamped with runtime model identity so a newly selected/trained model cannot display the previous model's output as its own.

## 28. Project persistence

Additive database v6 adds `nlpWorkspaces` and `nlpExperiments`. Original/parsed sources reuse `tabularSources` under project IDs, avoiding a duplicate document store. Persist text/label/group selection, original values, manual annotations as edited source, preprocessing, language/domain, exact splits, fitted vocabulary/IDF, settings, algorithm/engine versions, objective history, evaluations and artifact links. Weights load lazily. Atomic source/header commits, revision conflict/quota rollback, independent editable duplication and safe deletion reuse shared infrastructure. Schema-5 regression source/metadata/Blob bytes are explicitly preserved by migration tests; image/tabular legacy tests remain intact. Clearing browser storage still removes local projects.

## 29. Model serialization

Envelope 2.0.0; engine `datalab-text-classification` 1.0.0, runtime `typescript-nlp` 1.0.0, format `datalab-nlp-json` 1.0.0, preprocessing `unicode-tfidf` 1.0.0. Frozen configuration, vocabulary/DF/IDF, labels, coefficients/likelihoods/priors, provenance and aggregate history. Validate versions, bounded dimensions, unique terms/labels, DF/IDF consistency, nonnegative/finite shapes, normalized NB probabilities, class counts, known configuration and sidecar consistency before model allocation. Existing image/tabular/regression payload versions remain unchanged.

## 30. ZIP and standalone inference

Eleven payload files plus manifest/checksums fit the existing 16-entry budget. Include model/preprocessing/vocabulary/vectorizer/labels/history/evaluation, card/readme and trusted HTML/JS example. Raw documents, private filenames and misclassified samples are excluded by default. Vocabulary/parameters can disclose sensitive training information; artifacts are not anonymous. Archive scripts are inert during import; standalone code is regenerated from a trusted literal, independent of minifier helper names. HTTP-served inference needs no original CSV, DataLab, React, TensorFlow.js or NLP API.

## 31. Prediction equivalence

Criterion: identical predicted class and frozen mapping, maximum absolute class-score difference ≤.001; ties select first frozen class. Native multilingual/options tests, IndexedDB reload/ZIP and six real-browser standalone comparisons measured zero differences. Six means two algorithms across three controlled datasets. Compiled production UI performed actual downloads for both algorithms and served their examples without `/src/` imports; both measured zero differences. Sixteen benchmark restore/ZIP comparisons also measured zero. Historical error-text previews require matching source identity; replaced sources show an unavailable notice rather than unrelated current text. See [browser](phase1i-browser-results.json) and [compiled production](phase1i-production-results.json) evidence.

## 32. Benchmark measurements

Windows headless Chrome 158, software graphics, real module Workers, Node 24 tooling. Synthetic short text averages roughly 52–54 UTF-16 units; repeated-topic medium text roughly 265–267. Unigrams, two classes, default model settings. One measured run per configuration; not physical-target speed or a guarantee for maximum-length corpora. At 10,000 documents, vocabulary capped at 5,000 and total nonzeros were 69,987. No dense 10,000×5,000 matrix was created.

| Documents / mean length | Text analysis ms | Total preparation ms | NB fit+validation ms | Logistic fit+validation ms |
| --- | ---: | ---: | ---: | ---: |
| 100 / 52 | 12.8 | 41.0 | 6.1 | 76.8 |
| 1,000 / 53 | 36.4 | 160.4 | 13.5 | 595.3 |
| 5,000 / 54 | 146.9 | 743.0 | 48.4 | 2226.4 |
| 10,000 / 54 | 170.0 | 902.4 | 44.8 | 3492.6 |
| 10,000 / 267 | 407.4 | 2051.3 | 47.1 | 2610.8 |

Full CSV parse/profile, separately measured text analysis, cleaning/tokenization/grouping, vocabulary/vectorization, training/evaluation, warm median/p95 (100 samples), serialization/restoration/ZIP, bytes, vocabulary/nonzeros, UI heartbeats and memory readings are in [benchmark evidence](phase1i-benchmarks.json). Fit timer includes validation but excludes Worker startup. Warm prediction includes cleaning/TF-IDF. Memory is approximate main-thread heap, excludes Worker heap and is not model-exclusive; sparse numeric-byte estimates exclude JS container overhead. Timer resolution and garbage collection affect small operations and tails; zero timer values do not mean no computation. Public-reference native timings are a separate environment and are not compared directly with browser timings.

## 33. New automated tests

`test:nlp`: 25 tests cover UTF-8/BOM/quoted multiline/Unicode, selection, cleaning/options/negation/N-grams, explicit invalid records, normalized conflicts/groups, deterministic partitions, train-only vocabulary, manual IDF/count/sublinear/L2 calculations, NB priors/smoothing/known posterior, logistic known gradient and decreasing/deterministic objective, binary/multiclass/public reference behavior, sparse bounds, cancellation/stale Worker tokens and owned payloads, malformed parameters/versions, multilingual standalone equivalence, explicit oversized-document exclusions without false empty statistics, manual/persistent/duplicate/revision behavior, quota rollback and v5→v6 byte-preserving migration. Browser tests additionally exercise safe markup rendering and real Worker termination/storage recovery. Strict type tests reject NLP fit test properties, non-text prediction inputs and cross-algorithm parameters.

## 34. Previous 115-test regression baseline

Initial 115/115 passed before implementation. Final retained suites: core 13 plus other prior suites 102 =115; new NLP 25 brings total to 140. Schema expectations advanced to6, operational algorithm count to9, engine availability to4 and planned selector count to1. Existing mathematical/byte/lease/archive assertions were not weakened. Strict TypeScript, build and ESLint pass; the pre-existing TensorFlow application chunk-size advisory remains. The separate MobileNet CPU smoke retains finite 1,280-dimensional features and stable tensor count.

## 35. Browser integration results

Real app UI verifies controlled spam/sentiment/multiclass, both algorithms, confusion/metrics/Playground, lazy reload/ZIP, six standalone examples and compiled UI downloads. Recovery covers all four engine families with preserved source hashes/history, image Blob imports, duplicate/deletion safety, malformed CSV, unknown/empty inputs, cancellation/terminated Workers, failed automatic weight save/retry/switch blocking, quota rollback, incompatible ZIP and inert imported HTML/script text. No non-read request, data payload or external private-phase request occurred in the recorded modes. All seven Phase 1H browser paths (regression workflow/benchmark/production, tabular, image architecture, projects and CPU fallback) and the three NLP modes are rerun; final per-command outcomes are in [verification](phase1i-verification.json). These are controlled headless tests, not physical-camera acceptance.

## 36. Exact Windows PowerShell commands

The [guide](phase-01i-testing-guide.md#exact-verification-commands) includes all existing/new npm scripts, sequential browser modes and compiled preview command. `test:nlp`, `test:core` and all prior suites use the actual installed Node/TypeScript runner; no test framework or backend dependency was added. `--nlp`, `--nlp-benchmark`, `--nlp-production` are new optional Chrome/Edge harness modes. Developers can reproduce the public fixtures with `node scripts/download-nlp-fixtures.mjs`.

## 37. Manual testing instructions

The guide covers verified public downloads/licensing, already converted schemas, selecting text/labels/groups, recommended default preprocessing/parameters, spam/sentiment/topic inputs, multilingual token inspection, validation/baseline interpretation, restoring without retraining, ZIP/HTTP standalone checks, four-engine isolation, manual additions and failure troubleshooting. Regular close/reopen on the target device remains manual; automated reload equivalence is recorded separately.

## 38. Known limitations and pending acceptance

Uncalibrated bag-of-words/bigram models; no semantic duplicate detection, universal word segmentation, stemming, lemmatization, advanced embeddings, LLM, RAG, generation or automatic tuning. Default logistic SMS result needs validation-led improvement. English public reference accuracy does not validate French/Arabic/Derja sentiment. Larger/high-cardinality/longer real corpora, actual Worker peak memory and physical-device usability need manual acceptance; bounds may reject combinations below individual raw caps. Browser storage may be evicted. Exact prior CSV bytes change on a manual edit, while original document values persist in the edited source. Model ZIP is not full project backup. Earlier Bank Marketing, real TrashNet, physical-camera and 500-image acceptance remains open. No cloud/authentication/synchronization/deployment was introduced.

## 39. Readiness for Phase 1J

Four engines, reusable sparse text/vectorizer infrastructure, typed task boundaries, Worker ownership, structured persistence and portable inference are implemented and available for user review. Manual/physical/language limitations remain explicit. Clustering stays disabled and Phase 1J has not been started. Any future clustering work requires its own protocol, mathematical/benchmark acceptance and scope authorization.
