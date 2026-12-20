# Phase 6.1 — Monochrome & Cobalt

This redesign changes presentation and navigation, not the five engines, model parameters, training/evaluation protocols, archive versions, database schema or privacy boundaries. No dependency, backend, authentication or cloud storage was added. Phase 7 has not started.

## Implemented milestones

- **6.1A — Shared identity.** Dark canvas `#0C0C0D`, surfaces `#19191B`, thin `#303034` borders, `#8BA5F5` / `#4169E1` accents. Shared spacing, type, form, button, focus, table, chart and alert tokens live in `src/app/design-system.css`. Archivo, IBM Plex Sans and IBM Plex Mono are served from `public/fonts/`, with bundled SIL Open Font License notices; there are no runtime font-provider requests.
- **6.1B — Entry and projects.** Full landing page, original diagrammatic hero, five illustrated capabilities, process, use cases, privacy and footer. Sidebar uses original consistent line icons. Dashboard provides grid/list, real persisted totals, recent projects, task illustrations explicitly labelled as such, actual recorded milestones, continuing/renaming/duplicating/deleting and source backup through the existing service. Counts distinguish saved-model links from unique models. Creation is goal-first, then naming, with keyboard focus, official task names, input guidance and original validation. Creation is blocked while a prior dashboard action is still finishing.
- **6.1C — Guided workspace and Dataset Studio.** Five stages: Add your data, Prepare your data, Train your AI, Check your results, Use your AI. Stage completion uses actual available data/preparation/model/evaluation facts. Next-stage guidance respects prerequisites. Prediction and export remain separate accessible sub-tabs in Use your AI. Existing source galleries, column/type controls, distributions, exclusions, labels, quality messages and preparation services are reused. Raw IDs and the earlier four recorded project milestones remain available under expandable details.
- **6.1D — Training and evaluation.** Algorithm cards, measured progress, cancellation, genuine learning curves, comparisons and checkpoint history retain their original behavior. Contextual help explains epochs, learning rate and K. Evaluation adds a plain-language measured summary: classification correct/total and percentage, regression MAE in target units, or unsupervised group count. Matrices/charts retain their actual values and accessible labels; chart colors suit dark surfaces, with no purple palette. Diagnostic/provenance panels remain expandable.
- **6.1E — Use, keep and control.** Playground separates inputs/results on wider screens and stacks on small screens. Existing threshold, camera lifecycle, frozen forms, batches, cancellation, output history and CSV privacy remain. Model Library receives consistent illustrated model cards while preserving ZIP validation previews, links, leases, rename, Model Cards and deletion confirmations. Settings includes the shared presentation preference and clearly distinguishes source backups from full model/history backups.
- **6.1F — Responsive and accessible.** Desktop, tablet and mobile rules; visible keyboard focus; native dialogs; focus moved to naming after goal selection; semantic controls; scrollable data tables; locally served assets; reduced-motion rules. Actual browser review and regression evidence are recorded in the companion verification files.

## Beginner and Expert Mode

The new `datalab-interface-mode-v1` localStorage key stores only `beginner` or `expert`; default is Beginner. Invalid/unavailable storage falls back to usable session behavior. Other browser windows synchronize this preference through the storage event. No project/model record is read or written by the preference store.

The header and Settings expose the same control. Expert Mode reveals advanced configuration and diagnostic panels, and makes the existing advanced training controls visible without changing their parameter values. Changing back restores the prior disclosure state where possible; manually chosen per-project advanced settings remain the user's choices. All existing controls remain reachable in either mode. Mode changes never prepare data, train a model, change a source, invoke prediction or migrate storage.

## Assets and provenance

- `src/components/Visuals.tsx`: original DataLab mark, line navigation symbols, five distinct task diagrams and data→model→prediction illustration, authored for this project. Static diagrams are decorative explanations, never live charts or measured results.
- `public/assets/recycling-editorial.jpg`: original generated editorial image using the built-in imagegen tool, optimized to a local 960×640 JPEG. It is labelled as generated/illustrative and never imported into a user dataset. The original generated source remains outside the application; the app references only the local asset.
- Image prompt: “Premium editorial still-life photograph for a browser-local machine learning studio: a folded pale kraft paper, clear unbranded PET bottle with cobalt cap and unbranded brushed aluminum can on a matte charcoal tabletop. Wide composition, natural side lighting, neutral monochrome with selective cobalt, no text, logo, robot, gradient or glow. Static illustration, not user data.” Built-in generation was used, not an API/CLI dependency.
- `public/fonts/`: Google Fonts distributions of Archivo, IBM Plex Sans and IBM Plex Mono; corresponding `*-OFL.txt` files retain copyright and licensing notices. Fonts are not fetched from Google at runtime. The font binaries are unchanged.
- `public/favicon.svg`: matching original cobalt DataLab mark. Existing legacy assets need not be fetched or used by the new illustrations.

## Navigation changes and compatibility

| Previous main stage/action | New presentation | Existing route / behavior |
| --- | --- | --- |
| Create Project | New Project → choose goal → Continue → Create project | Existing `projectWorkspace.create` |
| Open project | Continue project | Existing project open / safeguards |
| Import Data | Add your data | overview, dataset, explorer, quality |
| Prepare Data | Prepare your data | features, preprocessing, preparation, vocabulary |
| Train Model | Train your AI | training, comparison, count |
| Evaluate | Check your results | evaluation, errors, residuals, visualization, profiles |
| Predict and Export | Use your AI | playground/inference and saved sub-tabs; existing ZIPs unchanged |

The earlier detailed French manual remains useful for the unchanged controls and services; use this table for renamed top-level navigation. Unsupported features remain unsupported: complete identity-remapped project backups, automatic image Quick Compare, model conversion formats and calibrated uncertainty are not added by a UI redesign.

## Manual acceptance

- [ ] Home: local images/fonts load; hero, five capabilities, process, use cases and privacy links work. Illustrations are labelled, no fake projects/metrics.
- [ ] Dashboard: search/filter, Grid/List, real recent projects and counts; create all five goals and check the saved project task; rename/duplicate only a disposable project and cancel deletion before confirming it.
- [ ] Five stages: import, inspect quality, choose inputs/target (no target for clustering), prepare and train with existing controls. Save source/model exports before changing originals.
- [ ] Mode: switch Beginner→Expert→Beginner during inspection; parameter values, weights, source, selected project and history remain. Reload and confirm preference persists.
- [ ] Results: inspect real curves, classifier correct/total, residuals or cluster measures; toggle matrix normalization and error filters. No score is presented as a guarantee.
- [ ] Playground: single inputs and results, threshold where supported, bounded batch with a bad row, cancellation, private default CSV and optional history.
- [ ] Library/Settings: validated model ZIP preview/confirmation, Model Cards, restore/export/unload and linked-model delete protection; source backup disclaimer and independent source restoration.
- [ ] 1440 / 1024 / 390 px: visible content, table scrolling, mobile menu, keyboard/dialog focus, no page overflow or broken assets. Turn on OS reduced motion and verify animations stop.
- [ ] Real camera: explicit permission, start/stop, model/project/navigation/hidden-page cleanup and camera-history consent. Synthetic browser streams do not establish physical-device acceptance.

## Verification

The final native run passed **259 tests across 19 test commands**. Strict TypeScript and the production build passed; ESLint passed. The existing TensorFlow bundle-size warning remains. No dependency was added.

All nine browser modes passed: redesign, Playground, tabular classification, regression, NLP, clustering, persistence, platform navigation and Evaluation Studio. These checks use isolated browser profiles, real fitted models and controlled synthetic fixtures. They cover frozen parameters/weights, reload and ZIP compatibility, default export privacy and navigation. Every mode reported zero upload requests and zero external requests during private-data processing; public backbone dependencies still load before that phase.

An image evaluation test previously assumed that the first confusion-matrix cell contained samples. It now selects a genuinely populated cell and verifies its exact displayed row count before testing explicit sample export. A timing-sensitive native project test passed on isolation and on the complete final run; assertions and engine behavior were retained.

The [screenshot gallery](phase-061-screenshots/README.md) contains 27 rendered captures, including onboarding, at desktop, tablet and mobile widths. The eight routed pages passed 24 viewport checks without page overflow or broken images. View [desktop landing](phase-061-screenshots/landing-desktop.png), [mobile landing](phase-061-screenshots/landing-mobile.png), [project creation](phase-061-screenshots/onboarding-mobile.png) and [evaluation](phase-061-screenshots/evaluation-desktop.png).

See [verification](phase-061-verification.json) and [browser observations](phase-061-browser-review.json) for the executed evidence. Real-world datasets, physical camera, actual mobile hardware and a complete assistive-technology audit need separate human acceptance. Fixture equivalence is not an accuracy or deployment guarantee. The manual checklist above deliberately remains unchecked for human acceptance.
