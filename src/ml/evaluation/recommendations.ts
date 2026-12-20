import type { TrainedModelArtifact } from '../training/types'
import type { ClassificationMetrics, ConfusionMatrix, ModelRecommendation, SamplePrediction } from './types'
export function recommendations(metrics:ClassificationMetrics,matrix:ConfusionMatrix,predictions:readonly SamplePrediction[],artifact:TrainedModelArtifact):readonly ModelRecommendation[]{
  const advice:ModelRecommendation[]=[]
  const add=(code:string,message:string)=>advice.push(Object.freeze({code,message}))
  for(const entry of metrics.perClass){if(entry.recall<.7)add(`RECALL_${entry.index}`,`${entry.name} recall is below 70%. Review diverse independent examples and inspect missed samples.`);if(entry.precision<.7)add(`PRECISION_${entry.index}`,`${entry.name} precision is below 70%. Review examples incorrectly assigned to this class.`)}
  for(let a=0;a<matrix.labels.length;a++)for(let b=a+1;b<matrix.labels.length;b++){
    const support=metrics.perClass[a].support+metrics.perClass[b].support
    if(support && (matrix.counts[a][b]+matrix.counts[b][a])/support>=.2)add(`CONFUSION_${a}_${b}`,`${matrix.labels[a].name} and ${matrix.labels[b].name} are frequently confused (at least 20% of their combined test support). Inspect those errors.`)
  }
  if(metrics.perClass.some(entry=>entry.support<10)||metrics.total<30)add('SMALL_TEST','Small test support limits conclusions. Collect a larger independent benchmark.')
  const supports=metrics.perClass.map(entry=>entry.support)
  if(Math.max(...supports)>2*Math.min(...supports))add('IMBALANCE','Test support differs by more than 2× across classes. Inspect per-class and macro metrics rather than accuracy alone.')
  if(artifact.training?.warnings.length || (artifact.training?.finalMetrics && artifact.training.finalMetrics.accuracy-artifact.training.finalMetrics.validationAccuracy>=.15))add('OVERFITTING','Training history has potential overfitting indicators. Review diversity and validation behavior; this is not a causal diagnosis.')
  if(predictions.some(sample=>sample.actual!==sample.predicted&&sample.predictedScore>=.9))add('HIGH_SCORE_ERRORS','Some incorrect predictions score at least 90%. Review those examples; Softmax scores are not calibrated certainty.')
  add('FRESH_BENCHMARK','If test-error findings guide changes or model selection, use new unseen test data for a subsequent final benchmark.')
  return Object.freeze(advice)
}
