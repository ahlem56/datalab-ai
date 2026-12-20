import type { LabelEntry } from '../dataset/types'
import type { MemoryReading } from '../training/types'
export interface ClassScore extends LabelEntry { readonly score:number }
export interface InferenceConfig { readonly threshold:number }
export interface PredictionTiming { readonly preprocessingMs:number; readonly embeddingMs:number; readonly headMs:number; readonly outputMs:number; readonly totalMs:number }
export interface PredictionResult {
  readonly modelId:string; readonly runId:string; readonly snapshotId:string; readonly timestamp:string
  readonly scores:readonly ClassScore[]; readonly top1:ClassScore; readonly dimension:number; readonly backend:string
  readonly timing:PredictionTiming; readonly memoryBefore:MemoryReading; readonly memoryAfter:MemoryReading
  readonly decision:{readonly accepted:boolean;readonly label:string;readonly threshold:number}
}
export interface InferenceBenchmark { readonly modelId?:string; readonly count:number; readonly meanMs:number; readonly p50Ms:number; readonly p95Ms:number; readonly minMs:number; readonly maxMs:number; readonly backend:string; readonly warmupIterations:number; readonly scope:string }
export type WebcamStatus='idle'|'starting'|'running'|'stopping'|'stopped'|'error'
export class InferenceError extends Error {
  readonly code:string
  constructor(code:string,message:string){super(message);this.name='InferenceError';this.code=code}
}
