import type { LabelMapping } from '../dataset/types'
import type { MemoryReading } from '../training/types'
export interface EvaluationConfig { readonly batchSize:number; readonly warmupBatches:number }
export type EvaluationStatus='idle'|'validating'|'evaluating'|'completed'|'cancelled'|'failed'
export interface EvaluationProgress { readonly status:EvaluationStatus; readonly processed:number; readonly total:number; readonly elapsedMs:number; readonly reused?:boolean; readonly error?:string }
export type { PerClassMetrics, ConfusionMatrix } from '../core/types/classification'
import type { ConfusionMatrix, ClassificationMetrics as SharedClassificationMetrics } from '../core/types/classification'
export interface ClassificationMetrics extends SharedClassificationMetrics { readonly loss: number }
export interface ClassificationReport { readonly runId: string; readonly snapshotId: string; readonly metrics: ClassificationMetrics }
export interface SamplePrediction { readonly sampleId:string; readonly filename:string; readonly actual:number; readonly predicted:number; readonly scores:readonly number[]; readonly predictedScore:number; readonly actualScore:number; readonly margin:number; readonly snapshotId:string }
export type MisclassifiedSample=SamplePrediction
export interface ModelRecommendation { readonly code:string; readonly message:string }
export interface EvaluationResult {
  readonly id:string; readonly modelId:string; readonly runId:string; readonly snapshotId:string; readonly checkpointEpoch:number; readonly manifestHash:string
  readonly mapping:LabelMapping; readonly evaluatedAt:string; readonly status:'completed'; readonly mode:'final-held-out'|'exploratory'; readonly durationMs:number; readonly backend:string
  readonly report:ClassificationReport; readonly matrix:ConfusionMatrix; readonly predictions:readonly SamplePrediction[]; readonly errors:readonly MisclassifiedSample[]; readonly recommendations:readonly ModelRecommendation[]
  readonly headTiming:{readonly scope:string;readonly warmupBatches:number;readonly batchMs:readonly number[];readonly totalMs:number;readonly amortizedMsPerSample:number}
  readonly memoryBefore:MemoryReading; readonly memoryAfter:MemoryReading
}
export class EvaluationError extends Error {readonly code:string;constructor(code:string,message:string){super(message);this.name='EvaluationError';this.code=code}}
