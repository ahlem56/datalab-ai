import type { ClassificationMetrics, ClassificationReport } from './types'
export const classificationReport=(runId:string,snapshotId:string,metrics:ClassificationMetrics):ClassificationReport=>Object.freeze({runId,snapshotId,metrics})
