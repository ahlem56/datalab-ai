import type * as tf from '@tensorflow/tfjs'
import { validatePredictionModel } from '../inference/predictionValidator'
import { validateLeakage } from '../dataset/datasetValidator'
import { sourceSignature } from '../dataset/identity'
import type { TrainedModelArtifact, TrainingDatasetSource } from '../training/types'
import { EvaluationError } from './types'
export function validateEvaluationDataset(model:tf.LayersModel,artifact:TrainedModelArtifact,source?:TrainingDatasetSource){
  validatePredictionModel(model,artifact)
  if(!source?.prepared)throw new EvaluationError('NO_TEST_DATA','The original prepared test partition is unavailable. Inference can still use this model; evaluation cannot substitute the current dataset.')
  const prepared=source.prepared,snapshot=prepared.snapshot
  if(`${snapshot.datasetId}@${snapshot.preparedAt}`!==artifact.snapshotId || snapshot.sourceSignature!==sourceSignature(source.classes,source.samples) || JSON.stringify(snapshot.mapping)!==JSON.stringify(artifact.mapping) || snapshot.backbone.weights!==artifact.backbone.weights || snapshot.preprocessingId!==artifact.preprocessingId)throw new EvaluationError('SNAPSHOT','The test dataset does not match this model’s original frozen snapshot.')
  if(!prepared.leakage.valid||!validateLeakage(source.samples,snapshot.mapping,snapshot.split).valid)throw new EvaluationError('LEAKAGE','Original test snapshot leakage validation failed.')
  const test=prepared.partitions.test,ids=snapshot.split.assignments.test,D=artifact.architecture.config.inputDimension,K=artifact.mapping.length
  if(!test||!test.sampleCount||test.sampleCount!==ids.length||test.sampleIds.length!==ids.length||test.sampleIds.some((id,index)=>id!==ids[index])||test.embeddingDimension!==D||test.classCount!==K||test.features.length!==test.sampleCount*D||test.labels.length!==test.sampleCount)throw new EvaluationError('SHAPE','Original test feature, label or sample dimensions are inconsistent.')
  if(!test.features.every(Number.isFinite))throw new EvaluationError('NONFINITE','Test features contain non-finite values.')
  const metadata=new Map(source.samples.map(sample=>[sample.id,sample]))
  test.labels.forEach((label,index)=>{if(!Number.isInteger(label)||label<0||label>=K||metadata.get(test.sampleIds[index])?.classId!==artifact.mapping[label].classId)throw new EvaluationError('LABEL','Each test sample must have exactly one valid original class label.')})
  return {prepared,test,metadata}
}
