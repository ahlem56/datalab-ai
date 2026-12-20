import * as tf from '@tensorflow/tfjs'
import { validateSerialized } from './compatibilityValidator'
import { validateIntegrity } from './integrityValidator'
import { validatePredictionModel } from '../inference/predictionValidator'
import { initializeTensorFlow } from '../runtime'
import { benchmarkLedger } from '../benchmark/benchmarkReport'
import type { SerializedModelArtifact } from './types'
/** Returns an owned head. Caller must register it or dispose it in finally. */
export async function deserializeModel(artifact:SerializedModelArtifact):Promise<tf.LayersModel>{
  const start=performance.now();validateSerialized(artifact);await validateIntegrity(artifact);await initializeTensorFlow()
  let model:tf.LayersModel|undefined
  try{model=await tf.loadLayersModel(tf.io.fromMemory({modelTopology:artifact.topology,weightSpecs:artifact.weightSpecs,weightData:artifact.weightData}),{strict:true});validatePredictionModel(model,artifact.metadata.artifact);benchmarkLedger.record('reconstruction',performance.now()-start,{originalModelId:artifact.manifest.modelId});return model}
  catch(error){model?.dispose();benchmarkLedger.record('reconstruction',performance.now()-start,{},'standalone-operation',String(error));throw error}
}
