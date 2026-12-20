# Phase 1I — Text Classification testing guide

Use Node.js 24 and Windows PowerShell in the project directory. All imported documents and predictions stay local. Browser storage belongs to the current profile, origin and port; a model ZIP does not back up an editable project.

```powershell
Set-Location 'C:\Users\Ahlem\Desktop\DataLab Project\datalab-ai'
npm.cmd run dev -- --host 127.0.0.1
```

Open http://127.0.0.1:5173/. In **My Projects**, choose **Text Classification**, name the project and click **Create project**. Clustering remains disabled.

## First test: SMS spam classification

1. In **Dataset Import**, choose `scripts/fixtures/uci-sms.csv`. It contains 5,574 records from the public UCI SMS Spam Collection. Select comma delimiter if detection is ambiguous. The original public file was label-tab-message; the included fixture already has `text,label` CSV columns. Do not import the ZIP directly.
2. Open **Text & Target Selection**. Choose text column `text`, label column `label`; leave group empty unless your own data has a genuine source/conversation identifier. Optional language/domain metadata describes the dataset; it does not select a pretrained language model.
3. Open **Text Dataset Explorer**. Review class counts, imbalance, lengths, missing/empty records, duplicate/conflict counts, token counts and paginated original previews. Imported-data statistics are exploratory; their frequent terms are not the fitted vocabulary.
4. In **Text Preprocessing**, begin with NFC normalization, lowercase and whitespace normalization on, punctuation/numbers kept, URL replacement, HTML-tag removal, no stop-word filtering and unigrams. Leave Arabic-specific normalization off for this English reference. Original text stays separate from the cleaned preview. Stop-word filtering is optional; the English/French lists preserve negation such as “not”, “no” and “pas”. Custom words can change meaning and are recorded exactly.
5. In **Dataset Preparation**, keep 70/15/15 ratios and seed 42, maximum vocabulary 5,000, minimum document frequency 1, maximum DF fraction 1, count TF and L2 normalization. Review warnings before selecting duplicate/empty/missing-label exclusions. Conflicting normalized documents require explicit correction or row exclusions; enabling duplicate removal does not resolve them automatically. Click **Prepare text dataset** and wait for the saved snapshot.
6. Check the displayed class coverage and partition sizes. For the measured SMS protocol these were 3,902 training, 836 validation and 836 test documents. Retained exact/normalized duplicates and declared source groups stay in one partition. Different cleaning/grouping options can change these numbers. Too few independent groups causes an explicit error.
7. Open **Vocabulary & TF-IDF**. Check training-only term counts, DF and IDF values. The formula is `log((1+n_train)/(1+df_train))+1`; TF is count or `1+log(count)`, with optional L2 normalization. The table displays a bounded subset. Unknown terms cannot expand this vocabulary.
8. In **Training Studio**, choose **tfidf-naive-bayes**, alpha 1, empirical prior. Click **Train text model**. Wait for completed status and `saved: true`. Naive Bayes reports accumulated training documents, not fake neural epochs. Inspect validation accuracy, macro F1 and the training-only majority baseline before consulting test data.
9. In **Evaluation**, click **Evaluate text test**. Inspect accuracy, log loss, per-class precision/recall/F1/support, macro metrics, weighted F1, balanced accuracy and the confusion matrix. On the documented fixed split, Naive Bayes test accuracy was about 96.3% and macro F1 about .909, versus majority accuracy 86.6% and macro F1 .464. These are reference results, not a guarantee for future messages.
10. In **Error Analysis**, filter actual/predicted classes, correct/incorrect examples and low vocabulary coverage. Examine original bounded text, scores, unknown terms and coverage. Do not tune repeatedly against test examples. Additional models evaluated on consulted data are marked exploratory; a model's cached evaluation is reused.

## Compare Logistic Regression and try new text

Choose **tfidf-logistic-regression** in Training Studio. Start with learning rate .5, 200 iterations, regularization .001 and tolerance 1e-7. It uses sparse full-batch softmax gradient descent with deterministic zero initialization; there is no meaningful random initialization seed to set. Inspect actual objective history and whether the iteration limit was reached.

On this imbalanced SMS reference, the measured default 200-iteration logistic model predicted only the majority class. It did not improve over baseline. That limitation is retained in the report. Increase the iteration allowance or review preprocessing/regularization **using validation**, within the work budget; no particular improvement is promised. Do not select hyperparameters by repeated reserved-test consultation. A conservative learning-rate error asks you to reduce the rate/regularization or enable L2 normalization.

In **Model Comparison**, compare only runs with the same snapshot, labels, vectorizer and partitions. Different settings trigger an incompatibility warning. Test results are explicit diagnostics, not the automatic model-selection criterion.

In **Model Playground**, choose the model and enter multiline text. Suggested inputs to explore:

- `WIN a free cash prize. Claim your reward now!`
- `Hi, can we meet for dinner tomorrow?`
- `The delivery was late, but the product works.`
- `zzzzallunknown` to exercise an unknown-only document.

Click **Classify text**. Check class, scores, runtime model identity, latency, character count, vocabulary coverage and warnings. Scores are uncalibrated, not a confidence guarantee. Unknown-only input uses priors or learned biases and says it has no textual evidence; an empty input is rejected. Switching models clears results belonging to the previous model. **Clear text** resets the input/output.

## Sentiment, multiclass and multilingual tests

Create a second project and import `scripts/fixtures/uci-sentiment.csv`, all 1,000 Amazon cells examples from UCI Sentiment Labelled Sentences. Select `text` and `label`, and repeat the default preparation/model steps. Both algorithms measured about 79.3% test accuracy on the fixed documented split, against a 50% majority baseline. Example inputs include `This product works well and I am happy`, `Terrible quality, it broke immediately`, and `It is not bad, although delivery was slow`. These are exploratory inputs; correctness is not guaranteed.

Generate controlled three-category or mixed-language CSVs in a second terminal:

```powershell
node --input-type=module -e "import {writeFileSync} from 'node:fs'; import {textCSV} from './scripts/nlp-fixtures.mjs'; writeFileSync('node_modules/.tmp/nlp-topics.csv',textCSV(150,{multiclass:true})); writeFileSync('node_modules/.tmp/nlp-multilingual.csv',textCSV(150,{sentiment:true,multilingual:true}));"
```

Import the topic file into a new project, select `text,label`, train both algorithms and try `computer software code chip`, `football team goal league`, and `company finance stock revenue`. The synthetic categories are deliberately separable; perfect fixture results are not a real-world accuracy claim.

The multilingual fixture includes English, accented French, Arabic script, emojis, negation, URLs and numbers. Inspect tokens such as `café`, `l’été`, `مرحبا` and `😊`; compare NFC/NFKC and punctuation options. Optional Arabic normalization removes specified diacritics/tatweel and folds selected alef/alef-maksura variants. No Arabic stop list, stemming, lemmatization, semantic translation or validated Derja sentiment is provided. Languages without whitespace word boundaries require their own future evaluation.

## Persistence, ZIP portability and failures

1. Wait for saved state. Record a feature-free text input and its class-score vector. Reload the same origin/profile, reopen the project and verify exact source, text/label choices, settings, partitions, vocabulary/IDF and experiment history.
2. Models start unloaded. In **Saved Models / Export**, restore a saved model without training and repeat the text. Require the same class/mapping and maximum absolute score difference ≤0.001. The automated checks measured zero differences.
3. Export the model ZIP. Unload it, import the ZIP and restore the associated model. Repeat the input. Imported models predict without the original CSV; held-out evaluation requires the originating local dataset/snapshot. Vocabularies and coefficients can reveal sensitive text; models are not automatically anonymous.
4. Extract the ZIP into a local folder, serve it with an existing local static HTTP server, then open `/example/`. For example, if the optional Node utility is installed/approved, `npx.cmd --yes http-server . -p 8080` serves the extracted folder. `file:` URLs are unsuitable because browsers restrict fetch. The standalone needs no React, TensorFlow.js, original CSV or external NLP API. Enter the identical text and compare scores/classes.
5. Create image, tabular classification and regression projects, import their appropriate files, and switch among all four project types repeatedly. Verify source counts/history and lazy model loading. Duplicating a text project copies editable text/settings independently, without copying experiment history or runtime weights. Deleting it preserves separately saved artifacts.
6. In a disposable project, try malformed quotes, missing labels, normalized duplicates with contradictory labels, whitespace-only text and text that becomes empty after stop-word cleaning. Resolve them by deliberate exclusions/corrections. Original imported content remains intact.
7. Add a labeled document in Dataset Import. Existing text values are retained, and the new editable version is represented by a generated UTF-8 CSV; exact original CSV bytes are replaced by that version. Preparation is invalidated. Documents and labels survive reload. Historical models keep their prior snapshot.
8. Test markup as text, such as `<img src=x onerror="alert(1)">`. Explorer/Playground render plain text, never executable imported markup. Long documents are rejected during selected-text validation unless explicitly excluded; no silent truncation is used for fitting. Display previews are bounded and labeled as previews.
9. Cancel a longer training/preparation operation. Earlier models must remain usable. A failed automatic model save retains available runtime weights and offers retry; switching projects is blocked if it would lose unsaved weights. Browser tests inject quota failures and verify atomic rollback. Use disposable browser profiles for such testing rather than clearing wanted projects.

## Exact verification commands

Run native suites and checks:

```powershell
npm.cmd run test:nlp
npm.cmd run test:regression
npm.cmd run test:tabular
npm.cmd run test:projects
npm.cmd run test:core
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
```

With Vite running separately, execute browser modes **sequentially**:

```powershell
npm.cmd run test:browser -- --nlp
npm.cmd run test:browser -- --nlp-benchmark
npm.cmd run test:browser -- --regression
npm.cmd run test:browser -- --regression-benchmark
npm.cmd run test:browser -- --tabular
npm.cmd run test:browser -- --architecture
npm.cmd run test:browser -- --projects
npm.cmd run test:browser -- --ui --cpu
```

For compiled acceptance, build first, leave preview in a separate terminal, then run the production mode:

```powershell
npm.cmd run preview -- --host 127.0.0.1 --port 5174 --strictPort
# Another terminal:
npm.cmd run test:browser -- --nlp-production
npm.cmd run test:browser -- --regression-production
```

Chrome/Edge is needed for optional browser checks. `DATALAB_BROWSER` can set its executable and `DATALAB_URL` the app origin. Do not start another Vite process on an occupied port. New results go to `node_modules/.tmp/phase1i-*.json`; the report links the checked-in evidence snapshots.

If fixtures are missing, `node scripts/download-nlp-fixtures.mjs` downloads only the attributed public reference archives and regenerates CSV/readme files. See [sources, licenses and conversion details](../scripts/fixtures/NLP-DATASETS.md).

Pending manual acceptance includes regular browser close/reopen on the actual target machine, physical-device speed/peak memory, longer/high-vocabulary real corpora, independent French/Arabic/Derja datasets and inherited real Bank Marketing/TrashNet/physical-camera/500-image checks. Automated reload, public English references and synthetic Unicode cases do not replace those checks.
