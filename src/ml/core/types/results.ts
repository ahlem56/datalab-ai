import type { LabelMapping, MLTask, RuntimeIdentity } from './domain'
import type { PreprocessingIdentity } from '../contracts/preprocessing'
import type { ClassificationMetrics } from './classification'
export interface TrainedModelHandle<T extends MLTask> {
  readonly id: string; readonly task: T; readonly engineId: string; readonly algorithmId: string
  readonly runId: string; readonly snapshotId: string; readonly preprocessing: PreprocessingIdentity
  readonly runtime: RuntimeIdentity
}
export interface PredictionInput<T extends MLTask, I> { readonly task: T; readonly value: I }
export interface ClassificationOutput { readonly kind: 'classification'; readonly predictedClass: { readonly id: string; readonly name: string; readonly index: number }; readonly scores?: readonly { readonly classId: string; readonly score: number }[] }
export interface NumericalOutput { readonly kind: 'numerical'; readonly value: number; readonly unit?: string }
export interface ClusterOutput { readonly kind: 'cluster'; readonly cluster: number; readonly distances?: readonly number[] }
export interface OutputMap { 'image-classification': ClassificationOutput; 'tabular-classification': ClassificationOutput; 'text-classification': ClassificationOutput; regression: NumericalOutput; clustering: ClusterOutput }
export type PredictionResult<T extends MLTask = MLTask> = { [K in T]: { readonly task: K; readonly modelId: string; readonly predictedAt: string; readonly durationMs: number; readonly output: OutputMap[K] } }[T]
export interface ClassificationEvaluation { readonly kind: 'classification'; readonly accuracy: number; readonly macroF1: number; readonly labels: LabelMapping; readonly confusion: readonly (readonly number[])[]; readonly report: ClassificationMetrics }
export interface RegressionEvaluation { readonly kind: 'regression'; readonly mae: number; readonly mse: number; readonly rmse: number; readonly r2: number | null; readonly residuals?: readonly number[] }
export interface ClusteringEvaluation { readonly kind: 'clustering'; readonly inertia: number; readonly silhouette: number | null; readonly clusterSizes: readonly number[]; readonly characteristics: readonly string[] }
export interface EvaluationMetricsMap { 'image-classification': ClassificationEvaluation; 'tabular-classification': ClassificationEvaluation; 'text-classification': ClassificationEvaluation; regression: RegressionEvaluation; clustering: ClusteringEvaluation }
export type EvaluationResult<T extends MLTask = MLTask> = { [K in T]: { readonly task: K; readonly id: string; readonly modelId: string; readonly snapshotId: string; readonly evaluatedAt: string; readonly status: 'completed'; readonly sampleCount: number; readonly durationMs: number; readonly definitions: Readonly<Record<string, string>>; readonly warnings: readonly string[]; readonly metrics: EvaluationMetricsMap[K] } }[T]
export type OutputSchema = { readonly kind: 'classification'; readonly classes: LabelMapping } | { readonly kind: 'numerical'; readonly target: string; readonly unit?: string } | { readonly kind: 'cluster'; readonly count: number }
