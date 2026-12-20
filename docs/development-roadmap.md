# Development roadmap

| Phase | Scope | Status |
| --- | --- | --- |
| 1A–1D | Browser ML, preparation, training, evaluation/inference | Implemented; physical-device and real-photo acceptance remains manual |
| 1E | Model persistence, ZIP export/import, benchmarks | Implemented; original evidence retained in phase documents |
| 1F | Shared contracts, engine registry, image adapter, artifact dispatch | Implemented; initial unavailable engines enabled progressively after validation |
| 1F.1 | Local persistent projects and workspace management | Implemented; see persistence report for measured checks and pending acceptance |
| 1G | CSV, train-only preprocessing, Logistic Regression, CART/forest, persistent tabular workspace and portable models | Implemented and tested; manual target-device/real mixed-data acceptance remains |
| 1H | Numerical preparation, Linear/Ridge QR, regression forest, evaluation/residuals, persistent workspace and portable inference | Implemented and tested; physical-device/manual acceptance remains |
| 1I | Unicode text preparation, sparse TF-IDF, Naive Bayes/logistic, persistent NLP workspace and portable inference | Implemented and tested; physical-device/language acceptance remains |
| 1J | Seeded K-Means, fit-all/held-out protocols, profiles, multi-K analysis, persistent workspace and portable nearest-centroid assignment | Implemented; see Phase 1J evidence and remaining manual acceptance |

| 2 | Shared platform layout, landing, searchable project dashboard, workflow routing, Model Library, Settings and accessible responsive components | Implemented; automated results and remaining manual acceptance in the Phase 2 report |

| 3 | Shared Dataset Studio: safe imports, previews, quality, labels/features and preparation across five engines | Implemented; see [report](phase-03-dataset-studio.md) and [testing guide](phase-03-testing-guide.md) for verification and remaining manual acceptance |

| 4 | Shared Training Studio, algorithm guidance, configuration, measured progress, persistent experiment notes and validation comparison | Implemented; bounded Quick Compare for three engines, existing K exploration for clustering; image sweeps deferred. See [report](phase-04-training-studio.md) and [guide](phase-04-testing-guide.md) |

| 5 | Shared Evaluation Studio, metrics/baselines, interactive errors and visual analysis, historical results, private-by-default reports and Playground handoff | Implemented; see [report](phase-05-evaluation-studio.md) and [guide](phase-05-testing-guide.md) for evidence and remaining manual acceptance |

Before deciding the scope of Phase 6, run the NLP guide on the target device and review public/custom data class support, language coverage and validation results. The earlier TrashNet close/reopen, physical-camera and 500-image acceptance checks remain open. Portable project backup, cloud synchronization, authentication and final UI remain separate future work. Local project persistence is not a cross-device backup.

Phase 1H is implemented; see [report](phase-01h-regression.md) and [testing guide](phase-01h-testing-guide.md). Phase 1I is implemented; see [report](phase-01i-text-classification.md) and [guide](phase-01i-testing-guide.md). Phase 1J is implemented; see [report](phase-01j-clustering.md), [testing guide](phase-01j-testing-guide.md) and [foundation audit](phase-01-final-ml-foundation-report.md). Phase 2 platform architecture and UI/UX are implemented; see [report](phase-02-platform-architecture-ui-ux.md) and [manual guide](phase-02-manual-testing-guide.md). Phases 3–5 are implemented; Phase 6 has not started.
