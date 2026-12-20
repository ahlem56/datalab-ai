import { MLError } from '../errors/MLError'
export interface EngineCapabilities {
  readonly requiresLabels: boolean; readonly validationPartitions: boolean; readonly testPartitions: boolean
  readonly epochs: boolean; readonly batches: boolean; readonly checkpoints: boolean
  readonly cancellation: 'cooperative' | 'deferred' | 'none'
  readonly progress: readonly ('epochs' | 'iterations' | 'trees' | 'stages' | 'indeterminate')[]
  readonly classScores: boolean; readonly numericalPredictions: boolean; readonly clusterAssignment: boolean
  readonly webcamInput: boolean; readonly imageInput: boolean; readonly featureImportance: boolean
  readonly serialization: boolean; readonly standaloneExport: boolean
}
export function requireCapability<K extends keyof EngineCapabilities>(capabilities: EngineCapabilities, key: K) {
  if (capabilities[key] === false || capabilities[key] === 'none') throw new MLError('UNSUPPORTED_CAPABILITY', `This engine does not support ${key}.`)
}
