# Phase 1F.1 — Project persistence and workspace management

Implementation report, 15 December 2026. Only Image Classification is operational. This phase adds local persistence; it does not start Phase 1G, add future algorithms, deploy a backend, or implement full portable project backup.

## 1. Initial architectural audit

Phase 1F had shared ML contracts, catalog/engine/serializer registries, a production Image Engine adapter, bounded runtime models and two persistent artifact formats. The editable dataset lived in React state in `DatasetPrototype`; original Files, labels, groups and prepared matrices disappeared on refresh. Training/evaluation registries were global session services. IndexedDB schema 2 stored legacy model headers/weights and generic artifact headers/files, but no persistent editable project. This audit guided the new ownership boundary: a persistent project owns editable dataset, history and workspace metadata; saved models remain independently stored artifacts with explicit project links.

## 2. Implementation strategy

Add a repository and workspace service above the existing Image Engine. Reuse original import validation, group-aware splitting, preparation, trainer, evaluator, inference and serializers. Store binaries separately from editable metadata, commit related records atomically, and guard writes with a project revision. Do not serialize TensorFlow objects, live camera streams or object URLs. Reload metadata and prepared arrays without eagerly loading model weights.

## 3. New and modified files

New production files: `src/projects/{types,projectRepository,featureRepository,autosave,workspace,storage}.ts` and `src/features/projects/MyProjects.tsx`. Changes span `src/App.tsx`, database schema, Dataset/Training/Inference/SavedModels components, project-type diagnostic text, model/artifact deletion guards, dataset feature cache, training source/run metadata, image engine adapter, experiment store and evaluation registry restoration APIs. New tests: `scripts/projects.test.mjs`, `scripts/browser-projects-workflow.mjs`, format-2 fixture. Browser harness/training helper, core schema expectations, npm scripts and ESLint globals are updated. Documentation: this report, testing guide, roadmap and README. Earlier uncommitted B–F work is preserved.

## 4. Final database schema

Database: `datalab-ai-models`, Dexie version **3**. Domain records carry their own schema version **1**; this is separate from artifact format versions.

| Store | Primary key; indexes | Content |
| --- | --- | --- |
| models | id; name, createdAt, source | Unchanged legacy image headers |
| weights | id | Unchanged legacy binary weights |
| engineArtifacts | id; manifest.task, manifest.engineId, createdAt | Unchanged common artifact headers |
| engineFiles | [recordId+path]; recordId | Unchanged artifact files |
| projects | id; task, updatedAt, lastOpenedAt | MLProject identity, revision, dataset revision, counts/status |
| datasets | id; unique projectId | Classes, split settings/assignments, quality and active snapshot reference |
| datasetItems | [projectId+id]; projectId, datasetId, blobId | Annotation, group, SHA-256, dimensions, import position and binary reference |
| datasetBlobs | id; projectId | Original Blob, preview Blob and byte count |
| datasetSnapshots | id; projectId | Frozen preparation mapping, sample metadata, exact split and provenance |
| featureCache | id; projectId, lastAccessedAt | Compact Float32 binary vectors and compatibility/checksum metadata |
| projectExperiments | [projectId+runId]; projectId, snapshotId | Actual run/history and model-save outcome |
| projectEvaluations | [projectId+id]; projectId, runId | Historical evaluation results |
| projectModelLinks | [projectId+modelKey]; projectId, recordId, runId | Model association without duplicated weights |
| workspaceStates | id; projectId | Per-project tab/configuration/consultation ledger; application last-active pointer |

## 5. Migration results

Versions 1 and 2 remain declared; version 3 only adds project stores. No old model or ZIP rewrite, clear or replacement database is required. Native tests open independently seeded v1/v2 databases through the production upgrade and compare original headers and weight bytes exactly. A v2 common-envelope fixture is likewise seeded before upgrade; every file and manifest is compared and integrity validation succeeds afterward. The format-2 fixture wraps the frozen Phase 1E synthetic head with the unchanged Phase 1F serializer; it is not represented as a separately captured historical user model. Existing browser migration/export equivalence checks are rerun independently.

## 6. Project management implementation

`ProjectRecord` extends the shared MLProject domain and adds versioned local persistence metadata. Repository availability comes from the Engine Registry. Only the available image engine can create a workspace. My Projects provides create/list/open/rename/duplicate/delete, counts, timestamps, storage inspection and model-save history. No final product design is claimed.

## 7. Dataset persistence

One dataset belongs to each project. Item metadata includes stable IDs, filenames, MIME type, dimensions, size, hash, class, capture group and import order. Opening loads only the selected project's records and sequentially validates original SHA-256 content. Missing essential data produces an explicit error and leaves committed data intact. The list view reads project/history headers rather than decoding every project's image dataset.

## 8. Binary storage strategy

Originals and previews use IndexedDB structured-clone Blobs, not Base64/localStorage. No live preview URLs persist; components create/revoke those URLs during their normal lifetime. Label/group edits update item metadata without rewriting original binaries. Removing images garbage-collects only their project-owned binary records in the same transaction. Duplicate projects get independent binary records and identities. Browser storage remains origin/profile bound and can be cleared or evicted.

## 9. Annotation restoration

Class order and IDs are preserved exactly, as are nullable labels and capture groups. Default groups remain image identities; user-specified group names remain scoped to their project. Renames/relabels/group edits increment the semantic dataset revision and invalidate affected preparation; they never rewrite historical run class mappings. Existing 2–5 class, duplicate, image-format and quality checks remain in the image pipeline.

## 10. Dataset split restoration

Persist the actual train/validation/test sample-ID assignments, config, seed and signature. Reload never regenerates a split. Frozen preparation snapshots retain their exact mapping and provenance. Restoration verifies references, signature, preprocessing/backbone identity and leakage. If safe reconstruction is impossible, preparation stays unavailable with a warning and training is blocked. Old experiment/evaluation snapshots remain historical evidence, without pretending removed source images can be reconstructed.

## 11. Embedding cache persistence

Feature records associate project, image hash, backbone identity, preprocessing, dimension, finite Float32 bytes and SHA-256. Valid entries hydrate the bounded session cache; complete compatible entries reconstruct matrices in exact persisted partition order. Missing, corrupted or incompatible entries cannot produce a ready snapshot and are removed from the session lookup. Preparing again reuses valid entries and recomputes missing ones. Global LRU eviction applies only to derived records, never original files or saved heads. Persisted matrices are not redundantly copied into every project metadata save.

## 12. Autosave behavior

One serialized writer per active workspace, with a latest pending snapshot. Frequent annotation/configuration edits debounce at 250 ms; important completed operations and history updates commit immediately. Import/preparation flush both a start marker and completed data. A successful timestamp is published only after a successful transaction. States distinguish unsaved/saving/saved, failure, quota and conflict. Failed pending edits remain retryable; retry never blindly overwrites a newer revision. Unload events are not the sole save mechanism. Closing a page before an outstanding write commits can still lose those uncommitted edits; the save indicator is authoritative.

## 13. Workspace restoration

Bootstrap reopens only the last active project. Restore original images, annotations, split, compatible prepared arrays, valid training configuration, last working tab, experiments, evaluations, model links and test-consultation ledger. Runtime weights are restored explicitly. Invalid transient form input is not a valid persisted training configuration. An import/preparation interruption marker becomes a warning, not a resumed operation. Nonterminal training records become failed history with `INTERRUPTED`; exact-epoch continuation is unsupported.

## 14. Project switching and isolation

Switching stops registered camera/inference/import/preparation work, cancels trainer/evaluator, waits for the shared operation lock to release and flushes writes/automatic model jobs. Unsaved completed runtime weights block switching until saved or explicitly unloaded. It then clears runtime models, global session histories and feature cache before publishing the new project's scoped data. Generation plus dataset IDs reject stale component callbacks. React remounts editable components per generation. Model capacity remains three loaded heads.

## 15. Experiment persistence

Actual training configuration, statuses, epochs, checkpoints, metrics, timing and snapshot provenance persist with project/run keys. The existing session history cap is 30 runs. Evaluation results and the consultation ledger survive reload so repeated test use does not silently become an untouched holdout. Interrupted records are displayed as failures, not usable models.

## 16. Model association and automatic saving

New completed training runs save through the existing image persistence adapter after runtime cleanup and source attachment. Metadata explicitly distinguishes pending, saved, failed and unavailable weights. Failure keeps real history and available runtime weights, reports the error and offers automatic retry/manual save. A project link stores the original run/snapshot/model identity without copying or relabeling provenance. Compatible global-library models can be linked explicitly. Restoring an originating model can attach only its matching original prepared project/snapshot; another dataset is never substituted. Models from other projects can perform inference after association without acquiring invented evaluation eligibility.

## 17. Project duplication and deletion

Duplication copies editable files, classes, annotations, settings and an eligible split with remapped identities. It intentionally starts with no prepared feature/snapshot, experiment/evaluation history or model links. Atomic deletion removes only the selected project's dataset, binaries, snapshots, cache, histories, workspace and links. Model artifacts/weights remain standalone, preserving shared references and avoiding irreversible weight loss through project deletion. Explicit model deletion is rejected while project links exist; unlink first.

## 18. Storage limits and quota handling

Central configuration: `src/projects/types.ts`, `PROJECT_LIMITS`. Maximum 20 projects; existing 500 images/project and 10 MiB/image; 512 MiB/project and 1 GiB application-wide original-plus-preview dataset bytes; global derived cache 32 MiB/1,000 entries. Existing model policy remains 25 saved copies/100 MiB total with a 16 MiB per-record limit. Browser quota can be smaller. Storage estimates/persisted status are feature-detected; no persistence permission is requested automatically. Exceeding a limit refuses a write; essential user data is never automatically evicted. The dashboard offers separate derived-cache clearing.

## 19. Concurrency and error recovery

Each project mutation compares its expected revision inside an atomic transaction. A stale second tab gets an explicit conflict without overwriting the committed winner. Reloading the committed project requires explicit discard confirmation. This is conflict detection, not collaborative merging. Quota and injected transaction failures roll back all related writes. No automatic corrupted-project replacement or deletion occurs. Switching is blocked when flushing fails. A 30-second safe-operation wait can refuse a switch while leaving the active project open. Last-opened metadata is informational and does not overwrite user-editable content.

## 20. Backward compatibility, security and privacy

Legacy image format 1.0.0 and common envelope 2.0.0 keep their serializers and binary layouts. Global standalone models remain accessible; no project is fabricated for an old model. Model ZIP import/export remains model-only. Artifact validation and integrity checks precede runtime allocation. There is no image upload, auth, backend or cloud. Public ML dependencies may still download; local persistence does not promise a service-worker/offline installation or encrypted storage. Browser-profile access controls local data access.

## 21. Prediction equivalence results

The projects browser scenario compares every class score before/after a true reload and explicit weight restoration using the same image/backend, with the existing maximum absolute tolerance **0.001**. Measured maximum difference: **0**, without retraining. The compatibility browser rerun also measured **0** for restored/imported image predictions and both legacy/common-envelope standalone exports; the frozen legacy CPU head versus browser backend difference stayed within tolerance. See [compatibility evidence](phase1f1-compatibility-results.json). Synthetic inputs establish persistence equivalence, not real-world recognition quality.

## 22. New automated test results

`npm.cmd run test:projects`: **10 composite tests pass**. Coverage includes binary/annotation isolation, exact splits/features, invalid cache/eviction, duplicate/delete rollback, quota/CAS/missing binaries, serialized autosave, interruption/config/model provenance, v1/v2 migration, interrupted automatic saving, and actual numeric head training with failed automatic weights storage. Native dataset fixtures are minimal binary/hash fixtures and mocked finite features; they are not browser image-decoding or MobileNet accuracy evidence.

## 23. Previous regression test results

The existing **63 tests pass**: 13 core/image-contract tests plus 50 dataset/training/evaluation/inference/persistence/export/benchmark tests. Only database-version expectations changed from 2 to 3; binary/prediction assertions remain intact. The existing training browser helper now waits for unlocked controls after import instead of assuming a fixed delay. Strict TypeScript (`tsc -b` and core type checks), ESLint and production build pass. The ML CPU smoke performs five actual finite 1×1280 outputs with stable 108 tensors. Build retains the existing large TensorFlow bundle warning.

## 24. Browser integration results

The new `--projects` scenario passes in a fresh profile: actual UI imports of 90 generated PNGs, 90 actual MobileNet features, two actual five-epoch heads, one evaluation, reload, lazy model restore, score comparison, A/B project switching, camera cleanup with canvas video, duplication/deletion, an independent second browser window and injected quota rollback. Incompatible persistent features and interrupted preparation markers are explicitly reported. Final storage contains two isolated projects and 91 original binary records; project A originals plus previews occupy 69,552 bytes. See [project browser evidence](phase1f1-browser-results.json). The harness permits its second window explicitly; production popup policy is unchanged. Existing architecture, default and UI/CPU modes pass; these cover legacy migration, ZIP/standalone prediction, actual feature extraction, CPU fallback and JPG/PNG/WebP. Network audits report zero write/payload requests and zero external requests during private-data phases, while public dependencies download separately. Outputs are preserved separately from earlier Phase 1F evidence.

## 25. Performance and memory observations

No inference-time retraining occurs. Prepared features are compact arrays; 90×1280 Float32 values occupy 460,800 raw feature bytes before record metadata. Model weights load on demand; session cache and loaded models remain bounded. Original blobs are validated sequentially on open, which costs I/O and hashing proportional to the selected project. The native ML smoke verifies no tensor growth over five calls. Browser automation uses headless Chromium/SwiftShader and synthetic images; restoration latency, peak heap and 500-image performance on the user's device remain manual acceptance items. Historical Phase 1E/F measurements are not relabeled as Phase 1F.1 measurements.

## 26. Exact Windows PowerShell commands

See the complete executable list in [the testing guide](project-persistence-testing-guide.md#automated-commands). Use `npm.cmd`; run Vite on `127.0.0.1` in a separate terminal. Core testing includes strict contract/type checks and production build includes strict application TypeScript. Browser modes require installed Chrome/Edge; `DATALAB_BROWSER`/`DATALAB_URL` override defaults.

## 27. Step-by-step manual testing instructions

Follow [the TrashNet guide](project-persistence-testing-guide.md). It covers creation/import/annotations, exact reload, compatible-cache reuse, training/evaluation/restore, score equivalence, invalidation, A/B isolation, duplication/deletion, physical camera, concurrency and storage recovery. Record backend, browser version, timings, file counts and all class scores when collecting acceptance evidence.

## 28. Known limitations and remaining acceptance tests

Real TrashNet persistence/accuracy, physical webcam, target laptop/browser, normal full-browser close/reopen under that profile, 500-image capacity and real storage-pressure behavior require manual verification. The user's earlier 379-image result is prior user-reported evidence, not a newly reproduced persistence benchmark. No encrypted backup, cross-device sync, project ZIP archive, collaborative merge, exact training resume or old removed-source reconstruction is implemented. Browser data clearing/eviction removes local projects. A process crash may lose uncommitted edits; completed atomic transactions remain the restoration boundary.

## 29. Readiness assessment for Phase 1G

The architecture now has a local persistent project boundary suitable for future workspace adapters. Image Classification remains the only operational engine. Complete the identified manual acceptance checks and review measured browser evidence before deciding to start 1G. No 1G algorithm or implementation has been started by this phase.
