# DataLab AI

Phase 6.1 introduces the **Monochrome & Cobalt** interface: illustrated landing page, goal-first project creation, a five-step workspace, persistent Beginner/Expert presentation modes, and shared dark studio layouts. Existing engines, project/model storage and ZIP formats are retained. See the [implementation and manual checklist](docs/phase-061-redesign.md), [rendered browser review](docs/phase-061-browser-review.json), and [screenshots](docs/phase-061-screenshots/). Phase 7 has not started.

Phase 6 adds a shared Playground for all five engines, bounded batches, opt-in output history, validated model import previews, downloadable Model Cards and independent source-project backups. Backups include editable data/settings; saved models, preparation and history must be kept separately. See the [implementation report](docs/phase-06-playground-model-export.md) and [testing guide](docs/phase-06-testing-guide.md). Existing Evaluation Studio, training, fitted preprocessing and model ZIP compatibility are retained. Phase 7 has not started.

Browser-local No-Code Machine Learning Studio with five project types. All five engines are operational with persistent local projects, including K-Means clustering. See the [Phase 1J report](docs/phase-01j-clustering.md), [clustering testing guide](docs/phase-01j-testing-guide.md) and [final ML foundation audit](docs/phase-01-final-ml-foundation-report.md).

| Project type | Status | Algorithms |
| --- | --- | --- |
| Image Classification | Available | Frozen MobileNet V2 + Dense head |
| Tabular Classification | Available | Multinomial Logistic Regression, CART Decision Tree, seeded Random Forest |
| Regression | Available | Linear/Ridge Regression, Random Forest Regressor  |
| Text Classification | Available | TF-IDF + Naive Bayes / Logistic Regression |
| Clustering | Available | K-Means |

Open **My Projects**, select Image Classification, Tabular Classification, Regression, Text Classification or Clustering, enter a name and create a project. All five project types are enabled. The catalog/Engine Registry supplies availability and capabilities. The operational image workflow retains dataset preparation, actual training, held-out evaluation, image/webcam inference, saved heads, ZIP import/export and diagnostics.

Use Node.js 24 and npm. In Windows PowerShell, use `npm.cmd` if execution policy blocks `npm.ps1`.

```powershell
npm.cmd ci --cache .npm-cache
npm.cmd run dev
npm.cmd run lint
npm.cmd run build
npm.cmd run test:ml
npm.cmd run test:dataset
npm.cmd run test:training
npm.cmd run test:evaluation
npm.cmd run test:inference
npm.cmd run test:persistence
npm.cmd run test:export
npm.cmd run test:benchmark
npm.cmd run test:core
npm.cmd run test:projects
npm.cmd run test:tabular
npm.cmd run test:regression
npm.cmd run test:nlp
npm.cmd run test:clustering
```

The ML smoke test downloads real pretrained weights and uses the JavaScript CPU backend in Node; application ML runs in the browser. No Python backend or paid services are used.

Projects persist original image Blobs, previews, classes, annotations, capture groups, exact splits, compatible features, training settings and experiment/evaluation history in IndexedDB. Successful new training runs automatically save their heads when storage limits allow. Check the save indicator before closing; failed model saves offer retry and retain available runtime weights. My Projects supports opening, renaming, duplicating editable data and deleting projects. Browser data is tied to the same origin and profile; retain original files because clearing browser storage removes local projects. The additive database upgrade preserves old image records and Phase 1E ZIPs.

Optional automated Chrome/Edge checks (start Vite first in another terminal):

```powershell
npm.cmd run test:browser
npm.cmd run test:browser -- --ui --cpu
npm.cmd run test:browser -- --training
npm.cmd run test:browser -- --evaluation
npm.cmd run test:browser -- --persistence
npm.cmd run test:browser -- --benchmark
npm.cmd run test:browser -- --startup
npm.cmd run test:browser -- --architecture
npm.cmd run test:browser -- --projects
npm.cmd run test:browser -- --tabular
npm.cmd run test:browser -- --tabular-benchmark
npm.cmd run test:browser -- --regression
npm.cmd run test:browser -- --regression-benchmark
npm.cmd run test:browser -- --nlp
npm.cmd run test:browser -- --nlp-benchmark
# After build + preview on port 5174 in another terminal:
npm.cmd run test:browser -- --tabular-production
npm.cmd run test:browser -- --regression-production
npm.cmd run test:browser -- --nlp-production
```

The default browser test uses software WebGL and 90 synthetic PNG fixtures for real MobileNet extraction. The UI/CPU test makes WebGL contexts unavailable, checks fallback, blocked-download retry, image import/annotation diagnostics and real JPG/PNG/WebP inference. Synthetic fixtures do not demonstrate classification accuracy. Use `DATALAB_BROWSER` and `DATALAB_URL` environment variables to override the local browser executable and app URL.

- [Phase 1A architecture and original acceptance checklist](docs/phase-01-ml-prototype.md).
- [Phase 1B architecture, measured results and manual acceptance](docs/phase-01b-dataset-preparation.md).
- [Prepare your own Paper / Plastic / Metal demonstration dataset](docs/demo-dataset.md).
- [Phase 1C training architecture, actual results and step-by-step local TrashNet testing](docs/phase-01c-model-training.md).
- [Phase 1D evaluation, image/webcam inference, measured results and manual TrashNet checks](docs/phase-01d-evaluation-inference.md).
- [Phase 1E architecture, Windows commands and step-by-step save/restore/export/import/equivalence/benchmark guide](docs/phase-01e-persistence-benchmark.md).
- [Final ML prototype report and outstanding acceptance tests](docs/ml-prototype-final-report.md).
- [Phase 1F architecture, migration and verification](docs/phase-01f-ml-architecture-generalization.md).
- [ML engine development guide](docs/ml-engine-development-guide.md).
- [Phase 1F implementation report](docs/phase-01f-implementation-report.md).
- [Phase 1F.1 persistence architecture and implementation report](docs/phase-01f1-project-persistence.md).
- [Step-by-step project persistence testing with TrashNet](docs/project-persistence-testing-guide.md).
- [Development roadmap](docs/development-roadmap.md).

After preparing a valid dataset, open **Model training** without reimporting images. Configure 5–30 epochs, batch 8/16/32 and learning rate 0.0001–0.01. The Standard head uses Dense 128 ReLU, Dropout 0.2 and K-class Softmax on frozen MobileNet embeddings. Actual train/validation curves and epoch metrics are shown; the minimum validation-loss checkpoint is restored. Test features/labels stay unused. Cancellation preserves prepared data and earlier models.

Up to three successful heads and 30 run histories are retained in memory. Project history persists; weights load only on explicit restore. Switching projects flushes saves, cancels operations, stops camera tracks and unloads runtime heads. Removing a runtime model disposes its weights; saved copies remain. Initialization seed controls dense kernels only, not shuffle/dropout. Browser training tests use real MobileNet features from synthetic images; their accuracy is not a real-world performance claim.

After training, **Model evaluation** uses that model's original frozen test snapshot for accuracy/loss, precision/recall/F1, confusion matrix and error analysis. Repeated results are reused; additional models on consulted test data are marked exploratory. **Model Playground** predicts unseen JPG/PNG/WebP images and optional camera frames using protected model leases. Threshold changes reinterpret stored scores; they do not detect every unknown object. A shared operation lock prevents conflicting ML work. Camera navigation/model switching stop tracks and pending output. The full evaluation browser mode uses synthetic canvas video, not a physical camera, and inspects network destinations/payloads as well as request methods.

Tabular projects support bounded CSV import/exploration, explicit cleaning/target selection, training-only imputation/scaling/encoding, module Worker training, evaluation/baselines, experiment comparison, structured prediction and portable JSON models. CSV limits: 10 MB, 10,000 rows, 50 raw columns, 20 classes and 256 encoded dimensions, plus combined work budgets. Scores are uncalibrated. The three-model runtime capacity and persistent model quota are shared with images. Raw CSV, exact partitions, fitted state, settings and history persist in additive database schema 7. Run browser tests sequentially.

- [Phase 1G architecture, 32-point report and measured results](docs/phase-01g-tabular-classification.md).
- [Beginner Iris/mixed-feature testing guide](docs/phase-01g-testing-guide.md).
- [Included Iris CSV](scripts/fixtures/iris.csv), [synthetic mixed CSV](scripts/fixtures/mixed-churn.csv) and [provenance/licensing](scripts/fixtures/TABULAR-DATASETS.md).

Regression projects reuse CSV import, frozen training-only feature preparation and structured persistence, and add finite numerical targets/units, QR Linear/Ridge, squared-error regression forests, mean baselines, MAE/MSE/RMSE/R?, residual plots and numerical Playground/standalone inference.

- [Phase 1H implementation report and measured results](docs/phase-01h-regression.md).
- [Exact regression testing steps and PowerShell commands](docs/phase-01h-testing-guide.md).
- [Housing and energy CSV attribution](scripts/fixtures/REGRESSION-DATASETS.md).

Text projects add Unicode-aware cleaning/tokenization, optional stop words and bigrams, train-only sparse TF-IDF, actual Naive Bayes/sparse logistic models, classification reports/majority baselines, text Playground and portable inference. They share project storage and Worker/lifecycle infrastructure. Scores are uncalibrated; vocabularies can expose sensitive terms. Default logistic settings need validation-led review on imbalanced data.

- [Phase 1I architecture, 39-point report and measured evidence](docs/phase-01i-text-classification.md).
- [Beginner NLP testing guide and exact PowerShell commands](docs/phase-01i-testing-guide.md).
- [Public NLP fixture sources/licenses](scripts/fixtures/NLP-DATASETS.md).
