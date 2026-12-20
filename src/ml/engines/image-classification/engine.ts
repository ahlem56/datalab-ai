import { analyzeDataset } from '../../dataset/datasetAnalyzer'
import { buildDataset } from '../../dataset/datasetBuilder'
import { splitDataset } from '../../dataset/datasetSplitter'
import { trainingEngine, TrainingEngine } from '../../training/trainer'
import { modelRegistry, ModelRegistry } from '../../training/modelRegistry'
import { evaluator, Evaluator } from '../../evaluation/evaluator'
import { predictor, Predictor } from '../../inference/predictor'
import { WebcamPredictor } from '../../inference/webcamPredictor'
import { modelRepository, ModelRepository } from '../../persistence/modelRepository'
import { serializeModel } from '../../persistence/modelSerializer'
import { exportSaved } from '../../export/modelExporter'
import { inspectArchive, importModel } from '../../export/modelImporter'
import { verifyRoundTrips } from '../../persistence/predictionEquivalence'
import { benchmarkStartup, runInferenceBenchmark, runDatasetBenchmark } from '../../benchmark/benchmarkRunner'
import { initializeTensorFlow } from '../../runtime'
import { loadBackbone } from '../../backbone'
import { requireCapability } from '../../core/capabilities/engineCapabilities'
import { MLError } from '../../core/errors/MLError'
import { operationContext } from '../../core/lifecycle/operation'
import type { OperationContext } from '../../core/lifecycle/operation'
import { experiments, ExperimentStore } from '../../core/lifecycle/experiments'
import { IMAGE_ALGORITHM_ID } from '../../algorithms/catalog'
import { IMAGE_ENGINE_ID, imageCapabilities } from './capabilities'
import { fixedImagePreprocessing, imageExperiment, imageHandle, trainingView } from './adapter'
import type { ImageDataset, ImagePreparedDataset, ImageTrainingData, ImagePredictionInput } from './types'
import type { TrainedModelHandle, PredictionResult as CorePrediction } from '../../core/types/results'
import type { EngineIdentity } from '../../core/contracts/engine'
import type { TrainingConfig, TrainingDatasetSource } from '../../training/types'
import type { ModelDetails } from '../../persistence/types'
import type { PredictionResult } from '../../inference/types'
import { ImageArtifactSerializer } from './serializer'
import { SerializerRegistry } from '../../core/registry/SerializerRegistry'
import { inspectModelArchive } from '../../export/modelArchive'
import { mlOperations } from '../../operationCoordinator'
import type { ImagePreparationContext } from './types'
import { benchmarkImage } from '../../inference/inferenceBenchmark'
import { prepareImage } from '../../preprocessing'
import { extractEmbedding } from '../../embeddings'
export class ImageClassificationEngine implements EngineIdentity<'image-classification'> {
  readonly id = IMAGE_ENGINE_ID
  readonly version = '1.0.0'
  readonly task = 'image-classification'
  readonly algorithmIds = Object.freeze([IMAGE_ALGORITHM_ID])
  readonly capabilities = imageCapabilities
  readonly registry: ModelRegistry
  readonly trainer: TrainingEngine
  readonly evaluator: Evaluator
  readonly predictor: Predictor
  readonly repository: ModelRepository
  readonly serialization: ImageArtifactSerializer
  readonly serializers = new SerializerRegistry()
  private history: ExperimentStore
  private originals = new WeakMap<ImageTrainingData, TrainingDatasetSource>()
  private unsubscribe: () => void
  constructor(services = { registry: modelRegistry, trainer: trainingEngine, evaluator, predictor, repository: modelRepository, history: experiments }) {
    this.registry = services.registry; this.trainer = services.trainer; this.evaluator = services.evaluator; this.predictor = services.predictor; this.repository = services.repository; this.history = services.history
    this.serialization = new ImageArtifactSerializer(this.registry); this.serializers.register(this.serialization)
    const synchronize = () => { for (const run of this.trainer.runs.getSnapshot()) this.history.save(imageExperiment(run, this.history.getSnapshot().find(item => item.id === run.id)?.evaluationIds)) }
    this.unsubscribe = this.trainer.runs.subscribe(synchronize); synchronize()
  }
  disposeAdapter() { this.unsubscribe() }
  get experimentHistory() { return this.history }
  private assertHandle(handle: TrainedModelHandle<'image-classification'>) {
    const actual = this.registry.list().find(item => item.id === handle.id)
    if (!actual || handle.task !== this.task || handle.engineId !== this.id || handle.algorithmId !== IMAGE_ALGORITHM_ID || actual.runId !== handle.runId || actual.snapshotId !== handle.snapshotId || actual.preprocessingId !== handle.preprocessing.id || handle.preprocessing.version !== '1.0.0' || handle.runtime.id !== 'tensorflow-js' || handle.runtime.version !== '4.22.0') throw new MLError('MODEL_ENGINE', 'Model identity/preprocessing does not match this engine.')
    return actual
  }
  handle(id: string) { const artifact = this.registry.list().find(item => item.id === id); if (!artifact) throw new MLError('MODEL_MISSING', 'This model has been removed.'); return imageHandle(artifact) }
  readonly dataset = {
    validate: (dataset: ImageDataset) => { const result = analyzeDataset(dataset.classes, dataset.samples); return { valid: result.valid, issues: result.issues } },
    split: splitDataset,
    prepare: async (dataset: ImageDataset, context: ImagePreparationContext): Promise<ImagePreparedDataset> => {
      context.throwIfCancelled(); context.stage('preparing')
      const release = context.operationRelease && mlOperations.owns(context.operationRelease) ? undefined : mlOperations.acquire('image dataset preparation')
      try {
      const image = await buildDataset(dataset.id, dataset.classes, dataset.samples, dataset.split, { signal: context.signal, onProgress: progress => { context.imageProgress?.(progress); context.report({ kind: 'stages', stage: 'image embeddings', completed: progress.processed, total: progress.total }) } })
      const source = { classes: dataset.classes, samples: dataset.samples, splitConfig: dataset.split.config, prepared: image }, training = this.trainingView(source)
      return Object.freeze<ImagePreparedDataset>({ task: this.task, image, training, preprocessing: fixedImagePreprocessing, durationMs: image.durationMs, snapshot: { id: training.snapshotId, dataset: { id: dataset.id, task: this.task, version: image.snapshot.preparedAt }, createdAt: image.snapshot.preparedAt, schema: { modality: 'image', classes: image.snapshot.mapping }, sampleCount: image.snapshot.samples.filter(item => item.classId !== null).length, provenance: 'User-supplied local images; source provenance not inferred', splitting: { kind: 'stratified', seed: dataset.split.config.seed, target: 'classId', groupKey: 'groupId and exact hash', ratios: { train: dataset.split.config.train, validation: dataset.split.config.validation, test: dataset.split.config.test } }, partitions: (['train', 'validation', 'test'] as const).map(role => ({ id: `${training.snapshotId}:${role}`, role, sampleCount: image.snapshot.split.assignments[role].length })) } })
      } finally { release?.() }
    },
  }
  trainingView(source: TrainingDatasetSource) { const view = trainingView(source); this.originals.set(view, source); return view }
  private async fitLegacy(data: ImageTrainingData, config: TrainingConfig, context: OperationContext) {
    if (data.task !== this.task || data.snapshotId !== (data.fit.prepared ? `${data.fit.prepared.snapshot.datasetId}@${data.fit.prepared.snapshot.preparedAt}` : '')) throw new MLError('TRAINING_DATA', 'Wrong task or training snapshot identity.')
    context.throwIfCancelled(); const cancel = () => this.trainer.cancel()
    const stopProgress = this.trainer.runs.subscribe(() => { const run = this.trainer.runs.getSnapshot().at(-1); if (run && !context.signal.aborted) { if (run.status === 'validating' || run.status === 'training' || run.status === 'finalizing') context.stage(run.status); else if (run.status === 'initializing') context.stage('preparing'); context.report({ kind: 'epochs', completed: run.progress.completedEpochs, total: run.config.epochs, batch: run.progress.batch, batches: run.progress.batchesPerEpoch }) } })
    context.signal.addEventListener('abort', cancel, { once: true })
    try {
      const result = await this.trainer.start(data.fit, config), source = this.originals.get(data)
      // Evaluation ownership is attached after fitting; only the projected train/validation input entered the trainer.
      if (result.artifact && source) this.registry.attachDataset(result.artifact.id, source)
      return result
    } finally { context.signal.removeEventListener('abort', cancel); stopProgress() }
  }
  readonly training = { train: async (data: ImageTrainingData, config: TrainingConfig, context: OperationContext) => { const result = await this.fitLegacy(data, config, context); if (!result.artifact) throw new MLError(result.run.error?.code ?? 'TRAINING_FAILED', result.run.error?.message ?? 'No completed model.'); return imageHandle(result.artifact) } }
  trainSource(source: TrainingDatasetSource, config: TrainingConfig, context = operationContext()) { return this.fitLegacy(this.trainingView(source), config, context) }
  readonly evaluation = { evaluate: async (handle: TrainedModelHandle<'image-classification'>, data: { readonly task: 'image-classification'; readonly snapshotId: string }, context: OperationContext) => {
    this.assertHandle(handle); if (data.task !== this.task || data.snapshotId !== handle.snapshotId) throw new MLError('EVALUATION_SNAPSHOT', 'Evaluation snapshot differs from training.')
    context.throwIfCancelled(); const cancel = () => this.evaluator.cancel(); context.signal.addEventListener('abort', cancel, { once: true })
    try { const result = await this.evaluator.evaluate(handle.id); this.history.addEvaluation(result.runId, result.id); return { task: this.task, image: result, id: result.id, modelId: result.modelId, snapshotId: result.snapshotId, evaluatedAt: result.evaluatedAt, status: result.status, sampleCount: result.report.metrics.total, durationMs: result.durationMs, definitions: { accuracy: 'Correct / evaluated samples', macroF1: 'Mean per-class F1; not comparable to R² or silhouette' }, warnings: result.report.metrics.warnings, metrics: { kind: 'classification' as const, accuracy: result.report.metrics.accuracy, macroF1: result.report.metrics.macroF1, labels: result.mapping, confusion: result.matrix.counts, report: result.report.metrics } } }
    finally { context.signal.removeEventListener('abort', cancel) }
  } }
  async evaluateModel(id: string, config = { batchSize: 16, warmupBatches: 1 }) { const handle = this.handle(id); this.assertHandle(handle); const result = await this.evaluator.evaluate(id, config); this.history.addEvaluation(result.runId, result.id); return result }
  readonly prediction = { predict: async (handle: TrainedModelHandle<'image-classification'>, input: ImagePredictionInput, context: OperationContext): Promise<CorePrediction<'image-classification'> & { readonly image: PredictionResult }> => {
    this.assertHandle(handle); context.throwIfCancelled(); const session = this.openPredictionSession(handle.id), cancel = () => { void session.close() }; context.signal.addEventListener('abort', cancel, { once: true })
    try { const image = input.kind === 'file' ? await session.predictImage(input.file, { threshold: input.threshold ?? .7 }) : await session.predictPixels(input.pixels, { threshold: input.threshold ?? .7 }); context.throwIfCancelled(); return { task: this.task, modelId: image.modelId, predictedAt: image.timestamp, durationMs: image.timing.totalMs, output: { kind: 'classification', predictedClass: { id: image.top1.classId, name: image.top1.name, index: image.top1.index }, scores: image.scores.map(score => ({ classId: score.classId, score: score.score })) }, image } }
    finally { context.signal.removeEventListener('abort', cancel); await session.close() }
  } }
  openPredictionSession(id: string, kind?: string) { requireCapability(this.capabilities, 'imageInput'); this.assertHandle(this.handle(id)); return this.predictor.openSession(id, kind) }
  async predictImage(file: File, id: string, config = { threshold: .7 }) { return (await this.prediction.predict(this.handle(id), { kind: 'file', file, threshold: config.threshold }, operationContext())).image }
  createWebcam() { requireCapability(this.capabilities, 'webcamInput'); return new WebcamPredictor(this.predictor) }
  readonly models = { dispose: (handle: TrainedModelHandle<'image-classification'>) => { this.assertHandle(handle); this.registry.remove(handle.id) } }
  readonly persistence = {
    save: (id: string, details: ModelDetails) => { this.assertHandle(this.handle(id)); return this.repository.save(id, details) },
    restore: async (id: string) => { const stored = await this.repository.get(id); this.serializers.assertSupported(stored); const artifact = await this.repository.restore(id); return this.handle(artifact.id) },
    serializeLegacy: (id: string, details: ModelDetails) => serializeModel(id, details, this.registry),
    export: (id: string) => exportSaved(id, this.repository),
    inspect: async (blob: Blob) => { const container = await inspectModelArchive(blob); if (container.kind === 'legacy-image') return inspectArchive(blob); this.serializers.assertSupported(container.artifact); return this.serialization.read(container.artifact) },
    import: async (blob: Blob) => { const container = await inspectModelArchive(blob); if (container.kind === 'legacy-image') return importModel(blob, this.repository); this.serializers.assertSupported(container.artifact); const artifact = await this.serialization.read(container.artifact), start = performance.now(), recordId = await this.repository.storeArtifact(artifact, 'archive'); return { recordId, originalModelId: artifact.manifest.modelId, durationMs: performance.now() - start, artifact } },
    equivalence: (id: string, details: ModelDetails, file: File | Float32Array) => verifyRoundTrips(id, details, file, this.repository, this.registry),
  }
  readonly benchmark = { startup: benchmarkStartup, inference: runInferenceBenchmark, dataset: runDatasetBenchmark, image: (file: File, id: string, iterations = 5, warmup = 1, signal?: AbortSignal) => benchmarkImage(file, id, iterations, warmup, this.predictor, signal) }
  readonly runtime = { initialize: initializeTensorFlow, loadBackbone }
  readonly preprocessing = { state: fixedImagePreprocessing, transform: async (file: File) => { const image = await prepareImage(file); try { return await extractEmbedding(image) } finally { image.dispose() } } }
}
export const imageEngine = new ImageClassificationEngine()
