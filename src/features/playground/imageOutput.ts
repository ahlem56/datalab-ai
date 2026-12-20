import type {PredictionResult} from '../../ml/inference/types'
import type {PredictionOutput} from './model'
export function imageOutput(result:PredictionResult):PredictionOutput{return {label:result.decision.label,scores:result.scores.map(s=>({label:s.name,value:s.score})),durationMs:result.timing.totalMs,warnings:[`Threshold ${result.decision.threshold}; scores are not calibrated certainty.`]}}
