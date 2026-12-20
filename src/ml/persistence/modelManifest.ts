import * as tf from '@tensorflow/tfjs'
import { BACKBONE_ID } from '../dataset/config'
import { PREPROCESSING_ID } from '../config'
import { FORMAT_VERSION } from './types'
import type { ModelManifest, ModelMetadata, ArtifactChecksums } from './types'
export const BACKBONE_SOURCE='https://tfhub.dev/google/imagenet/mobilenet_v2_100_224/classification/2'
export function modelManifest(metadata:ModelMetadata,integrity:Omit<ArtifactChecksums,'manifest'>):ModelManifest{
  const artifact=metadata.artifact,config=artifact.architecture.config
  return {formatVersion:FORMAT_VERSION,modelId:artifact.id,trainingRunId:artifact.runId,datasetSnapshotId:artifact.snapshotId,task:'image-classification',createdAt:artifact.training?.startedAt ?? new Date().toISOString(),framework:{name:'TensorFlow.js',version:tf.version.tfjs},backbone:{name:'MobileNet',version:2,alpha:1,packageVersion:'2.1.1',weightsIdentity:BACKBONE_ID,source:BACKBONE_SOURCE},classifier:{inputDimension:config.inputDimension,hiddenUnits:128,dropout:.2,outputDimension:config.classCount,parameters:artifact.architecture.trainableParameters},classes:artifact.mapping,preprocessing:{version:PREPROCESSING_ID,inputSize:[224,224],channels:'RGB',pixels:[0,255],normalization:'MobileNet API [0,1]',resize:'bilinear stretch, alignCorners=true',owner:'MobileNet API'},checkpoint:{epoch:artifact.checkpoint.epoch,selectionMetric:'validationLoss',validationLoss:artifact.checkpoint.metrics.validationLoss,validationAccuracy:artifact.checkpoint.metrics.validationAccuracy},integrity}
}
