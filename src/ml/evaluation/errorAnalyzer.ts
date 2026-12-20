import type { SamplePrediction } from './types'
export const misclassifications=(predictions:readonly SamplePrediction[])=>Object.freeze(predictions.filter(sample=>sample.actual!==sample.predicted))
export function filterExamples(predictions:readonly SamplePrediction[],actual:number|null,predicted:number|null,sort:'high'|'uncertain'='high'){
  return predictions.filter(sample=>(actual===null||sample.actual===actual)&&(predicted===null||sample.predicted===predicted)).sort((a,b)=>sort==='high'?b.predictedScore-a.predictedScore:a.margin-b.margin)
}
