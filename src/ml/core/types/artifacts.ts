import type { JSONValue, MLTask, RuntimeIdentity } from './domain'
import type { PreprocessingState } from '../contracts/preprocessing'
import type { OutputSchema } from './results'
export const ENVELOPE_VERSION = '2.0.0'
export type InputSchema = { readonly kind: 'image'; readonly channels: 'RGB'; readonly dimension: number } | { readonly kind: 'row'; readonly features: readonly { readonly name: string; readonly type: 'number' | 'category' }[] } | { readonly kind: 'text'; readonly language: string } | { readonly kind: 'vector'; readonly dimension: number; readonly features: readonly string[] }
export type TaskInputSchema<T extends MLTask> = Extract<InputSchema, { kind: T extends 'image-classification' ? 'image' : T extends 'text-classification' ? 'text' : T extends 'clustering' ? 'vector' : 'row' }>
export type TaskOutputSchema<T extends MLTask> = Extract<OutputSchema, { kind: T extends 'regression' ? 'numerical' : T extends 'clustering' ? 'cluster' : 'classification' }>
export interface ModelManifest<T extends MLTask = MLTask> {
  readonly envelopeVersion: typeof ENVELOPE_VERSION; readonly task: T; readonly engineId: string; readonly engineVersion: string
  readonly algorithmId: string; readonly algorithmVersion: string; readonly modelId: string; readonly createdAt: string
  readonly runtime: RuntimeIdentity; readonly serialization: { readonly format: string; readonly version: string }
  readonly preprocessing: PreprocessingState; readonly inputSchema: TaskInputSchema<T>; readonly outputSchema: TaskOutputSchema<T>
  readonly metadata: Readonly<Record<string, JSONValue>>
  readonly provenance: { readonly runId: string; readonly snapshotId: string; readonly evaluationIds: readonly string[] }
  readonly requirements: readonly string[]; readonly files: Readonly<Record<string, string>>
}
export interface ModelArtifact<T extends MLTask = MLTask> { readonly manifest: ModelManifest<T>; readonly files: Readonly<Record<string, Uint8Array>> }
