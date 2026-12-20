import type { DataModality, LabelMapping, MLTask } from './domain'
export interface ColumnSchema { readonly name: string; readonly type: 'number' | 'category'; readonly nullable: boolean }
export interface DatasetSchemaMap {
  'image-classification': { readonly modality: 'image'; readonly classes: LabelMapping }
  'tabular-classification': { readonly modality: 'tabular'; readonly features: readonly ColumnSchema[]; readonly target: { readonly name: string; readonly kind: 'categorical' } }
  'regression': { readonly modality: 'tabular'; readonly features: readonly ColumnSchema[]; readonly target: { readonly name: string; readonly kind: 'numerical' } }
  'text-classification': { readonly modality: 'text'; readonly textColumn: string; readonly target: { readonly name: string; readonly kind: 'categorical' }; readonly classes: LabelMapping }
  'clustering': { readonly modality: 'tabular'; readonly features: readonly (ColumnSchema & { readonly type: 'number' })[]; readonly target?: never }
}
export interface DatasetReference<T extends MLTask = MLTask> { readonly id: string; readonly task: T; readonly version: string; readonly projectId?: string }
export type SplitStrategy =
  | { readonly kind: 'random'; readonly seed: number; readonly ratios: Readonly<Record<string, number>> }
  | { readonly kind: 'stratified'; readonly seed: number; readonly target: string; readonly groupKey?: string; readonly ratios: Readonly<Record<string, number>> }
  | { readonly kind: 'grouped'; readonly seed: number; readonly groupKey: string; readonly ratios: Readonly<Record<string, number>> }
  | { readonly kind: 'chronological'; readonly orderBy: string; readonly boundaries: readonly string[] }
  | { readonly kind: 'unsupervised'; readonly protocol: 'fit-all' | 'fit-holdout'; readonly seed?: number; readonly holdoutRatio?: number }
export interface PartitionReference { readonly id: string; readonly role: 'train' | 'validation' | 'test' | 'fit' | 'holdout'; readonly sampleCount: number }
export interface DatasetSnapshot<T extends MLTask> {
  readonly id: string; readonly dataset: DatasetReference<T>; readonly createdAt: string
  readonly schema: DatasetSchemaMap[T]; readonly sampleCount: number; readonly provenance: string
  readonly splitting: SplitStrategy; readonly partitions: readonly PartitionReference[]
}
/** Training has no slot for test data. Evaluation receives a separate view explicitly. */
export interface TrainingData<T extends MLTask, F, V = never> { readonly task: T; readonly snapshotId: string; readonly fit: F; readonly validation?: V }
export interface EvaluationData<T extends MLTask, E> { readonly task: T; readonly snapshotId: string; readonly role: 'test' | 'holdout' | 'fit-diagnostic'; readonly data: E }
export interface PreparedDataset<T extends MLTask, F, V, E, P> {
  readonly task: T; readonly snapshot: DatasetSnapshot<T>; readonly training: TrainingData<T, F, V>
  readonly evaluation?: EvaluationData<T, E>; readonly preprocessing: P; readonly durationMs: number
}
export interface DatasetMetadata { readonly modality: DataModality; readonly description: string; readonly validation: 'unchecked' | 'valid' | 'invalid'; readonly preparation: 'unprepared' | 'preparing' | 'ready' | 'failed' }
