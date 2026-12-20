import type { JSONValue, MLTask } from '../types/domain'
import type { TrainingData } from '../types/datasets'
export interface PreprocessingIdentity { readonly id: string; readonly version: string }
export type PreprocessingState =
  | { readonly kind: 'fixed'; readonly identity: PreprocessingIdentity; readonly configuration: JSONValue }
  | { readonly kind: 'fitted'; readonly identity: PreprocessingIdentity; readonly fittedOn: { readonly snapshotId: string; readonly partition: 'train' | 'fit' }; readonly parameters: JSONValue }
export interface FixedPreprocessor<I, O> {
  readonly state: Extract<PreprocessingState, { kind: 'fixed' }>
  transform(input: I): Promise<O>
}
export interface FittedPreprocessor<T extends MLTask, I, O> {
  // No validation/test input is supplied to fitting; engines own the learned state.
  fit(data: TrainingData<T, I>): Promise<Extract<PreprocessingState, { kind: 'fitted' }>>
  transform(input: I, frozenState: Extract<PreprocessingState, { kind: 'fitted' }>): Promise<O>
}
export function preprocessingCompatible(a: PreprocessingIdentity, b: PreprocessingIdentity) { return a.id === b.id && a.version === b.version }
