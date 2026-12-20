# Phase 2 — Platform architecture and UI/UX

## Implementation and architecture

The focused audit found that the five engines, repositories, autosave and ownership services were already separate from React, while global navigation, project presentation and diagnostic screens were concentrated in App and the studios. The V2 architecture/workspace/UX sections were reviewed from the existing extracted specification. Phase 2 builds on the preliminary UI update; it does not replace engine internals.

- `src/app/`: reusable application layout, typed hash navigation/hook, task descriptions and design tokens/styles. Hash routes support reload and browser Back/Forward without a routing dependency or server rewrite configuration.
- `src/components/ui.tsx`: buttons, cards, badges, fields, alerts, tables, progress, empty states and native modal dialogs with focus restoration and Escape support.
- `src/features/platform/`: landing page, Model Library, Settings and a service adapter to the existing model repositories/serializers. Existing `projects/`, database and ML modules retain ownership of business state and computation.
- `App.tsx` composes pages and keeps the active studio mounted when visiting other pages. Project switching still calls the existing safe open/flush/cleanup services. Workflow changes use existing task-specific tab setters. The URL identifies a page/step, while the existing database remembers the active project.

No dependencies, database migrations, model formats or ML algorithms were added or changed. `package.json` adds only `test:platform`. The four structured studios receive additional presentation props; image training, webcam, diagnostics, benchmarks and original saved-model tools remain accessible. Detailed internal studio redesign is deferred.

## Visible improvements

The light navy/teal layout adds a sidebar, contextual project header, responsive mobile menu and keyboard skip link. The landing page explains all five tasks, local processing and account-free access, without invented demo results. My Projects adds search, task filters, recent/modified sorting, metadata-based progress, task/input/output/format guidance and creation/rename/delete dialogs. Existing duplicate and delete services retain their identity and model-retention rules.

The shared workspace retains the guided steps and adds recorded milestones, prerequisite explanations, a glossary, tooltips, optional settings and contextual clustering terminology. Milestones describe recorded data/preparation/experiments/evaluations, not model quality or proof that the latest dataset has been evaluated.

The Model Library lists existing legacy image and envelope models without reading weights. It shows actual task/algorithm/date/size/project links and evaluation-record counts. Numerical metrics absent from headers remain in the original model tools rather than being invented or loaded eagerly. Import/load require a matching project; export regenerates trusted task-specific artifacts. Linked model deletion remains protected. Image envelope-specific tools continue through the original image workspace where the generic library adapter cannot handle them.

Settings presents browser storage estimates, existing cache cleanup with confirmation, backup/privacy explanations and runtime/browser information. Model ZIPs remain model backups, not complete project backups. Initial public image-backbone downloads, browser-profile/origin isolation and unencrypted local data are explained.

## Validation

Actual final results are recorded in `phase2-verification.json` and `phase2-browser-results.json`. The 167 existing native regression tests were rerun, plus five focused route/task/progress and Model Library tests. Build includes strict TypeScript. ESLint and relevant browser acceptance are checked separately. Earlier Phase 1 reports' 21 browser modes are historical evidence, not automatically claimed as rerun for Phase 2.

Browser acceptance covers real DOM creation/reopening of all five tasks, project search/filter/rename/duplicate/delete, confirmations and dialog focus, source/feature preservation across global navigation and reload, Back/Forward, library/settings and mobile navigation/overflow. The compiled clustering regression covers real fitting, evaluation, raw CSV/model ZIP downloads, Model Library loading and standalone assignment equivalence. An image training regression checks the retained image path. Test harnesses are adapted to the new navigation rather than removing their numerical or persistence assertions.

## Limitations and next phase

This is the platform layer, not a replacement for every technical studio panel. Some legacy model operations and rich historical metrics remain in the task-specific tools. Metadata listing is not a complete compatibility check; load/export validates the artifact. Some legacy image diagnostics still initialize the public backbone when mounted, and the existing large bundle advisory remains. Dark mode, full-project backup, cloud/auth and deployment are not implemented.

Physical cameras, target-device performance, regular close/reopen on the user's profile, screen-reader/manual accessibility review and earlier real-dataset/language acceptance remain pending. No browser test establishes clinical, financial or other real-world model quality. Phase 3 has not started; review the recorded automated results and manual guide before deciding its scope.

## Run and test

```powershell
npm.cmd run dev
npm.cmd run test:platform
npm.cmd run lint
npm.cmd run build
```

For browser acceptance run development on 5173 and preview on 5174, then sequentially run `node scripts/browser-smoke.mjs --platform`, `--clustering-production` and `--training`. See [manual guide](phase-02-manual-testing-guide.md) for the user flow and the Phase 1J report for all native regression commands.

## Final measured results

**172 native tests passed** (167 existing + 5 new), along with strict TypeScript, production build and ESLint. Three current browser modes passed: platform acceptance, compiled clustering and image training. Compiled standalone clustering distance difference was **0**, with the same saved-model cluster ID. Image training accessed reserved test data **0** times and returned from 108 baseline tensors to **108** after model cleanup. Desktop 1440?1000 and mobile 390?844 screenshots were inspected.

Evidence: [verification](phase2-verification.json), [platform browser](phase2-browser-results.json), [compiled model](phase2-clustering-production-results.json), [image training](phase2-image-training-results.json), [desktop screenshot](phase2-desktop.png), [mobile screenshot](phase2-mobile.png). Other old browser modes are historical and may require navigation-selector updates before reuse; they were not silently counted as current passes.

Before Phase 3, review the manual acceptance checklist and original real-data/language/device limitations. The platform layer is available for review; this is not a production deployment or a claim that every manual acceptance item is complete.
