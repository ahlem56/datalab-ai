import { InferenceError } from './types'
import type { PredictionResult } from './types'
export function validateThreshold(threshold:number){if(!Number.isFinite(threshold)||threshold<0||threshold>1)throw new InferenceError('THRESHOLD','Use a threshold between 0 and 1.')}
export function applyThreshold(result:Pick<PredictionResult,'top1'>,threshold=.7){validateThreshold(threshold);return Object.freeze({accepted:result.top1.score>=threshold,label:result.top1.score>=threshold?result.top1.name:'Uncertain',threshold})}
