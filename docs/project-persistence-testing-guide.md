# Project persistence testing guide

Use the existing TrashNet files. Keep the originals. Use one browser profile and exactly the same URL throughout: `http://127.0.0.1:5173/` differs from `http://localhost:5173/`. Do not use a temporary/private profile for the manual close/reopen test.

## Start

```powershell
Set-Location 'C:\Users\Ahlem\Desktop\DataLab Project\datalab-ai'
npm.cmd run dev -- --host 127.0.0.1
```

Open the URL printed by Vite. If another server already occupies 5173, use its existing URL consistently rather than inadvertently changing origins.

## Save and restore an actual dataset

1. In **My Projects**, create **Waste Classification**, Image Classification. Future engines must remain disabled.
2. Add Paper, Plastic and Metal classes. Select each import target and choose the corresponding TrashNet files. Use at least 30 unique valid images per class; 100 recommended. The existing 379-image dataset can be used. Wait for import completion and **saved**.
3. Inspect image previews, names and class counts. Change a label and give related captures a shared group ID. Record several filenames, labels, groups and the class IDs visible through DevTools if exact identities are being audited. Wait for **saved**; the timestamp must advance only after a successful commit.
4. Generate the split. Record seed, ratios, counts and sample assignments (DevTools → Application → IndexedDB → `datasetSnapshots` after preparing). Preparation must pass leakage checks.
5. Click **Prepare dataset**; wait for completion and **saved**. Record snapshot ID/time and partition counts. Record preparation duration separately from restoration duration.
6. Set training to 5 epochs, batch 16, learning rate 0.003. Wait for **saved**, then refresh. The dataset, classes, labels, groups, split and training settings must return. Compatible cached features should restore preparation without extracting MobileNet features again. Train must become available only for a valid current preparation.
7. Close the tab/browser normally, reopen the same URL/profile, and verify the last project again. No file picker should be needed. Preview URLs may change; file hashes and content must not.

## Train, evaluate and recover a model

1. Train a real head. Inspect actual epoch metrics and minimum-validation-loss checkpoint. In **My Projects**, wait until its model save state is **saved**. An experiment alone does not prove weights were stored.
2. Evaluate once against the original frozen test snapshot. Record metrics and test-consultation warnings. Predict an unseen image in **Model Playground** and record all class scores.
3. Refresh. Histories and evaluation results must remain, while runtime models are unloaded. Explicitly restore the project's saved model in My Projects or Saved Models.
4. Predict the same image on the same backend. Compare each score: maximum absolute difference must be at most **0.001**. No training is required. Re-evaluation requires the original compatible prepared dataset; unrelated project data must never replace it.
5. Rename a class, change a label/group, remove an image or change split settings. Check that the preparation becomes outdated and training is blocked. Generate a valid split and prepare again. Historical model class mappings and experiment snapshots must remain unchanged.

## Isolation and lifecycle

1. Create **Project B** with different classes and a small dataset. Switch A → B → A several times. Verify exact images, annotations, configuration, runs and evaluations for each project.
2. Start camera prediction with a restored model in A, then switch to B. Check that the browser camera indicator turns off and no old prediction appears. This is a physical-camera manual acceptance check.
3. Switch during import/preparation/training. The operation should cancel at a safe point; a switch must not lose unsaved successful model weights. Retry saving a failed model or explicitly unload it before switching.
4. Duplicate A from My Projects. The copy has editable images, classes, annotations and eligible split, with new identities; it starts without trained models, prepared features or experiments. Edit the copy and verify A is unchanged.
5. Delete the copy using its confirmation. Only its project records and original/derived dataset data disappear. Saved standalone/shared models remain. Unlink a model before permanently deleting that model from the global library.

## Cache, failures and concurrency

1. Use **Clear derived feature cache**. Original images and saved weights must remain. Reload: preparation should require recomputation and show a warning; generate/prepare as appropriate. It must never invent usable matrices.
2. Open the same project in two tabs. Commit a change in tab A, then edit/save tab B. B must show **conflict**, retain its unsaved edits, and avoid overwriting A. **Reload committed project** explicitly discards B's unsaved edits after confirmation. There is no collaborative merge.
3. Run automated quota/transaction injection tests below. Do not fill your actual disk or delete essential records in a valuable project. On a storage failure, the UI must not report a fresh successful save; retry should preserve committed data. Dashboard storage estimates may be unavailable depending on the browser.
4. Use a disposable project to interrupt a preparation/import by refreshing. The last committed data should return with an interruption warning; the app must not claim the operation resumed. Training interrupted by reload becomes a failed historical run rather than resumable epochs.
5. Separately test 500 images, large files up to the existing 10 MiB limit, the target laptop/browser, and browser storage pressure. Record actual timings and memory. These are not established by the 90-image synthetic automation.

## Automated commands

Run from the repository in Windows PowerShell; leave Vite running in another terminal for browser tests.

```powershell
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
npm.cmd run test:browser
npm.cmd run test:browser -- --ui --cpu
npm.cmd run test:browser -- --architecture
npm.cmd run test:browser -- --projects
```

The architecture browser mode also exercises the real training/evaluation/persistence/export pipeline and legacy/common-envelope standalone prediction. The projects mode crosses an actual reload and uses real MobileNet with synthetic images. Neither certifies TrashNet accuracy or physical hardware. Full project ZIP backup is not implemented; model ZIP export does not include original project images.
