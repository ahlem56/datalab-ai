import { PREPROCESSING_ID } from '../../config'
import { IMAGE_ALGORITHM_ID } from '../../algorithms/catalog'
import { IMAGE_ENGINE_ID } from './capabilities'
import type { TrainingDatasetSource, TrainingInput, TrainedModelArtifact, TrainingRun } from '../../training/types'
import type { ImageTrainingData } from './types'
import type { TrainedModelHandle } from '../../core/types/results'
import type { PreprocessingState } from '../../core/contracts/preprocessing'
import type { ExperimentRecord } from '../../core/lifecycle/experiments'
export function trainingView(source: TrainingDatasetSource): ImageTrainingData {
  const prepared = source.prepared
  const input: TrainingInput = Object.freeze({
    projectId: source.projectId,
    classes: Object.freeze(source.classes.map(item => Object.freeze({ ...item }))),
    samples: Object.freeze(source.samples.map(({ file, preview, ...metadata }) => { void preview; return Object.freeze({ ...metadata, file: Object.freeze({ size: file.size }) }) })),
    splitConfig: Object.freeze({ ...source.splitConfig }), busy: source.busy,
    prepared: prepared ? Object.freeze({ snapshot: prepared.snapshot, leakage: prepared.leakage, durationMs: prepared.durationMs, progress: prepared.progress, partitions: Object.freeze({ train: prepared.partitions.train, validation: prepared.partitions.validation }) }) : undefined,
  })
  return Object.freeze({ task: 'image-classification', snapshotId: prepared ? `${prepared.snapshot.datasetId}@${prepared.snapshot.preparedAt}` : '', fit: input })
}
export function imageHandle(artifact: TrainedModelArtifact): TrainedModelHandle<'image-classification'> {
  return Object.freeze({ id: artifact.id, task: 'image-classification', engineId: IMAGE_ENGINE_ID, algorithmId: IMAGE_ALGORITHM_ID, runId: artifact.runId, snapshotId: artifact.snapshotId, preprocessing: Object.freeze({ id: artifact.preprocessingId, version: '1.0.0' }), runtime: Object.freeze({ id: 'tensorflow-js', version: '4.22.0' }) })
}
export const fixedImagePreprocessing: Extract<PreprocessingState, {kind: 'fixed'}> = Object.freeze({ kind: 'fixed', identity: Object.freeze({ id: PREPROCESSING_ID, version: '1.0.0' }), configuration: Object.freeze({ pixels: 'RGB [0,255]', owner: 'MobileNet 2.1.1 API', normalization: '[0,1] inside API only', resize: '224x224 bilinear stretch; alignCorners=true', backbone: 'MobileNet V2 alpha 1.0' }) })
export function imageExperiment(run: TrainingRun, evaluationIds: readonly string[] = []): ExperimentRecord {
  return { id: run.id, projectId: run.projectId, task: 'image-classification', engineId: IMAGE_ENGINE_ID, algorithmId: IMAGE_ALGORITHM_ID, algorithmVersion: '1.0.0', snapshotId: run.snapshotId ?? null, preprocessingId: run.snapshot?.preprocessingId ?? null, configuration: { ...run.config }, state: run.status === 'initializing' ? 'preparing' : run.status, startedAt: run.startedAt, endedAt: run.endedAt, durationMs: run.durationMs, runtime: { id: 'tensorflow-js', version: run.tensorflowVersion, backend: run.backend }, history: run.history.map(epoch => ({ observedAt: epoch.timestamp, progress: { kind: 'epochs', completed: epoch.epoch, total: run.config.epochs }, values: { loss: epoch.loss, accuracy: epoch.accuracy, validationLoss: epoch.validationLoss, validationAccuracy: epoch.validationAccuracy } })), modelId: run.modelId, evaluationIds, failure: run.error, resources: [{ name: 'tensors-before', value: run.memory.before.tensors, unit: 'count', approximate: run.memory.before.unreliable }, { name: 'tensors-after-cleanup', value: run.memory.afterCleanup?.tensors ?? null, unit: 'count', approximate: run.memory.afterCleanup?.unreliable ?? true }] }
}
