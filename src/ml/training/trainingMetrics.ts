import { TrainingError } from './types'
import type { EpochMetrics } from './types'
export function normalizeEpochMetrics(epoch:number, logs: Record<string,number> | undefined, durationMs:number, elapsedMs:number): EpochMetrics {
  const read=(names:string[]) => {
    const key=names.find((name) => typeof logs?.[name]==='number')
    const value=key ? logs![key] : NaN
    if (!Number.isFinite(value)) throw new TrainingError('NONFINITE_METRIC',`Missing or non-finite metric: ${names.join('/')}. Training stopped.`)
    return value
  }
  const metrics={epoch,loss:read(['loss']),accuracy:read(['acc','accuracy','categoricalAccuracy','categorical_accuracy']),validationLoss:read(['val_loss']),validationAccuracy:read(['val_acc','val_accuracy','val_categoricalAccuracy','val_categorical_accuracy']),durationMs,elapsedMs,timestamp:new Date().toISOString()}
  if ([metrics.accuracy,metrics.validationAccuracy].some((value) => value<0 || value>1+1e-6) || metrics.loss<0 || metrics.validationLoss<0) throw new TrainingError('INVALID_METRIC','Training returned metrics outside their valid range.')
  return Object.freeze(metrics)
}
