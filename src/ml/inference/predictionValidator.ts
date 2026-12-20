import type * as tf from '@tensorflow/tfjs'
import { BACKBONE_ID } from '../dataset/config'
import { PREPROCESSING_ID } from '../config'
import type { TrainedModelArtifact } from '../training/types'
import { InferenceError } from './types'
export function validatePredictionModel(model:tf.LayersModel,artifact:TrainedModelArtifact){
  const {inputDimension,classCount}=artifact.architecture.config
  if(!artifact.checkpoint.restored || artifact.mapping.length<2 || artifact.mapping.length>5 || classCount!==artifact.mapping.length || artifact.mapping.some((entry,index)=>entry.index!==index) || new Set(artifact.mapping.map(entry=>entry.classId)).size!==classCount)throw new InferenceError('MODEL','Select an available completed model with a restored checkpoint and valid frozen labels.')
  if(artifact.preprocessingId!==PREPROCESSING_ID || artifact.backbone.weights!==BACKBONE_ID || artifact.backbone.version!==2 || artifact.backbone.alpha!==1)throw new InferenceError('BACKBONE','This model requires an incompatible backbone or preprocessing contract.')
  if(model.inputs.length!==1 || model.outputs.length!==1 || model.inputs[0].shape.length!==2 || model.inputs[0].shape[1]!==inputDimension || model.outputs[0].shape.length!==2 || model.outputs[0].shape[1]!==classCount)throw new InferenceError('SHAPE','The registered head has incompatible input/output dimensions.')
}
export function validateScores(scores:readonly number[],classCount:number){
  if(scores.length!==classCount || scores.some(score=>!Number.isFinite(score)||score<0||score>1+1e-5) || Math.abs(scores.reduce((sum,value)=>sum+value,0)-1)>1e-3)throw new InferenceError('SCORES','The model returned invalid Softmax dimensions, values or normalization.')
}
