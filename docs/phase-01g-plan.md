# Phase 1G implementation plan and initial audit

Read the actual V2 Word document (15 December 2026), Phase 1F/F.1 reports, engine guide, registries, contracts, project schema 3, lifecycle and archive validators. Existing uncommitted work is preserved. V2 proposes CSV 10 MB / 10,000 rows / 50 columns; those are resource guards, not certified hardware performance targets. The image-specific workspace cannot safely accept CSV disguised as image samples.

Reuse EngineRegistry, AlgorithmCatalog, RuntimeModelRegistry with the shared three-model capacity, OperationController, mlOperations, classification metrics, Autosave, Dexie, ArtifactRepository, envelope validation and bounded ZIP import/export. Add a typed tabular workspace adapter under the same project dashboard and application coordinator; add stores rather than rewrite image/model records. Preserve image APIs and formats.

Milestones, validated in order:
1. G.1: strict bounded UTF-8 CSV state machine, exploration and typed raw/editable schema; parser/type/quality tests.
2. G.2: explicit cleaning, duplicate/group connected components, deterministic stratification, frozen train-only imputation/scaling/one-hot pipeline; leakage tests.
3. G.3: stable multinomial softmax logistic solver, actual iterations, validation/evaluation, local model/ZIP/standalone round trips; validate complete numerical and mixed-feature path before tree work.
4. G.4: bounded deterministic CART and seeded bootstrap/random-subspace forest; independent correctness tests before marking implemented.
5. G.5–G.7: shared evaluation/baselines, comparison/error rows, frozen-schema Playground, persistent projects and Worker lifecycle, browser tests/benchmarks/regressions/docs.

Technology decision: no additional runtime dependency initially. Papa Parse is an MIT browser/worker candidate (https://github.com/mholt/PapaParse); ml.js provides MIT classical models (https://github.com/mljs/logistic-regression). A strict bounded parser avoids CSV dynamic typing/prototype/header normalization surprises. Internal numerical solvers allow exact finite/dimension/tree limits, normalized multiclass softmax, deterministic tie-breaking, cancellation and one trusted standalone implementation without TF.js. This increases correctness obligations: use analytical/independent tests, actual reference data and adversarial artifacts. Do not claim these internal algorithms have third-party library maturity. Existing pinned dependencies remain unchanged; new solver/preprocessing formats are version 1.0.0. Training runs in a module Worker; raw/test rows are excluded from its fitting input. Parser/analysis/preparation are bounded local services and their responsiveness must be measured separately.

Iris source/license verified: UCI https://archive.ics.uci.edu/dataset/53/iris (CC BY 4.0, Fisher). A deterministic mixed-feature synthetic fixture will be supplied with explicit project-authored provenance rather than redistribute an ambiguously licensed Titanic copy. Document a public mixed-feature dataset source separately. No regression/NLP/clustering implementation or remote publication is authorized.
