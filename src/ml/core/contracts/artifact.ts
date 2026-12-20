import type { MLTask } from '../types/domain'
import type { ModelArtifact } from '../types/artifacts'
import type { TrainedModelHandle } from '../types/results'
export interface SerializerIdentity<T extends MLTask = MLTask> { readonly task: T; readonly engineId: string; readonly algorithmId: string; readonly format: string; readonly version: string }
export interface ArtifactSerializer<T extends MLTask, M extends TrainedModelHandle<T>> {
  readonly identity: SerializerIdentity<T>
  readonly allowedFiles: readonly string[]
  serialize(model: M): Promise<ModelArtifact<T>>
  // An importer receives unknown bytes/JSON, not an unchecked cast to a model implementation.
  restore(artifact: unknown): Promise<M>
}
