import type * as tf from '@tensorflow/tfjs'
import { TRAINING_LIMITS } from './config'
import { TrainingError } from './types'
import type { ModelLease, TrainedModelArtifact, TrainingDatasetSource, TrainingRun } from './types'
import type { ModelMetadata } from '../persistence/types'
import { RuntimeModelRegistry, ModelCapacity, loadedModelCapacity } from '../core/registry/ModelRegistry'
interface ImageModelContext { readonly dataset?: TrainingDatasetSource; readonly metadata?: ModelMetadata; readonly run?: TrainingRun }
function frozenDataset(dataset: TrainingDatasetSource): TrainingDatasetSource {
  return Object.freeze({ ...dataset, classes: Object.freeze(dataset.classes.map(item => Object.freeze({ ...item }))), samples: Object.freeze(dataset.samples.map(sample => Object.freeze({ ...sample }))), splitConfig: Object.freeze({ ...dataset.splitConfig }), busy: false })
}
export class ModelRegistry {
  private store: RuntimeModelRegistry<tf.LayersModel, TrainedModelArtifact, ImageModelContext>
  constructor(capacity: number = TRAINING_LIMITS.retainedModels, budget = new ModelCapacity(capacity)) { this.store = new RuntimeModelRegistry(model => { model.dispose() }, budget, (code, message) => new TrainingError(code, message)) }
  get capacity() { return this.store.capacity }
  get selectedId() { return this.store.selectedId }
  subscribe = (listener: () => void) => this.store.subscribe(listener)
  getSnapshot = () => this.store.getSnapshot()
  list() { return this.store.list() }
  assertCapacity() { this.store.assertCapacity() }
  register(model: tf.LayersModel, artifact: TrainedModelArtifact, dataset?: TrainingDatasetSource, metadata?: ModelMetadata) { this.store.register(model, artifact, { dataset: dataset ? frozenDataset(dataset) : undefined, metadata }) }
  attachDataset(id: string, dataset: TrainingDatasetSource) {
    const artifact = this.list().find(item => item.id === id), snapshot = dataset.prepared?.snapshot
    if (!artifact || !snapshot || artifact.snapshotId !== `${snapshot.datasetId}@${snapshot.preparedAt}`) throw new TrainingError('SNAPSHOT', 'Original dataset does not match the registered model.')
    this.store.updateContext(id, context => ({ ...context, dataset: frozenDataset(dataset) }))
  }
  resolveMetadata(id: string) { return this.store.context(id)?.metadata }
  resolveRun(id: string) { return this.store.context(id)?.run }
  attachRun(id: string, run: TrainingRun) { if (this.list().find(item => item.id === id)?.runId === run.id && run.status === 'completed') this.store.updateContext(id, context => ({ ...context, run })) }
  resolveDataset(id: string) { return this.store.context(id)?.dataset }
  forgetDataset(id: string) { if (this.store.hasLeases(id)) throw new TrainingError('MODEL_IN_USE', 'Release model leases before releasing original test data.'); this.store.updateContext(id, context => ({ ...context, dataset: undefined })) }
  select(id: string) { this.store.select(id) }
  acquire(id: string): ModelLease { return this.store.acquire(id) }
  remove(id: string) { this.store.remove(id) }
  clear() { this.store.clear() }
}
export const modelRegistry = new ModelRegistry(TRAINING_LIMITS.retainedModels, loadedModelCapacity)
