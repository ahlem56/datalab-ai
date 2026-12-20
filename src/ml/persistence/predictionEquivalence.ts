import * as tf from '@tensorflow/tfjs'
import { modelRegistry,ModelRegistry } from '../training/modelRegistry'
import { mlOperations } from '../operationCoordinator'
import { extractEmbedding } from '../embeddings'
import { prepareImage } from '../preprocessing'
import { predictHead } from '../inference/headPrediction'
import { exportArtifact } from '../export/modelExporter'
import { validateArchive } from '../export/archiveValidator'
import { serializeModel } from './modelSerializer'
import { deserializeModel } from './modelDeserializer'
import { modelRepository,ModelRepository } from './modelRepository'
import { canonicalJSON } from './json'
import { benchmarkLedger } from '../benchmark/benchmarkReport'
import type { ModelDetails,PredictionEquivalenceResult } from './types'
export function comparePredictions(originalScores:readonly number[],restoredScores:readonly number[],mappingAgreement:boolean,dimensionAgreement:boolean,durationMs=0):PredictionEquivalenceResult{
 const tolerance=.001,differences=originalScores.map((value,index)=>Math.abs(value-restoredScores[index])),maxAbsoluteDifference=Math.max(...differences)
 const top=(values:readonly number[])=>values.indexOf(Math.max(...values)),margin=(values:readonly number[])=>{const sorted=[...values].sort((a,b)=>b-a);return sorted[0]-sorted[1]}
 const top1Agreement=top(originalScores)===top(restoredScores),nearTie=margin(originalScores)<=2*tolerance||margin(restoredScores)<=2*tolerance
 const scoreEquivalent=originalScores.length===restoredScores.length&&differences.every(Number.isFinite)&&maxAbsoluteDifference<=tolerance
 return Object.freeze({originalScores,restoredScores,differences,maxAbsoluteDifference,mappingAgreement,dimensionAgreement,top1Agreement,nearTie,scoreEquivalent,backend:tf.getBackend(),tolerance,status:!scoreEquivalent||!mappingAgreement||!dimensionAgreement?'different':top1Agreement?'equivalent':nearTie?'near-tie':'different',durationMs})
}
/** The reference stays in memory; neither images nor embeddings enter saved records. */
export async function verifyRoundTrips(modelId:string,details:ModelDetails,reference:File|Float32Array,repository:ModelRepository=modelRepository,registry:ModelRegistry=modelRegistry){
 const artifact=await serializeModel(modelId,details,registry),start=performance.now()
 let recordId:string|undefined,release:(()=>void)|undefined,lease:ReturnType<ModelRegistry['acquire']>|undefined,local:tf.LayersModel|undefined,portable:tf.LayersModel|undefined
 try{
  recordId=await repository.storeArtifact(artifact);release=mlOperations.acquire('prediction equivalence');lease=registry.acquire(modelId)
  const features=async()=>{if(reference instanceof Float32Array)return reference.slice();const image=await prepareImage(reference);try{return (await extractEmbedding(image)).values}finally{image.dispose()}}
  const D=artifact.manifest.classifier.inputDimension,K=artifact.manifest.classes.length
  const scores=async(model:tf.LayersModel)=>{const values=await features();if(values.length!==D)throw Error('Reference embedding dimension differs.');return (await predictHead(model,values,1,D,K)).scores[0]}
  const original=await scores(lease.model),stored=await repository.get(recordId);local=await deserializeModel(stored)
  const indexedDB=comparePredictions(original,await scores(local),canonicalJSON(artifact.manifest.classes)===canonicalJSON(stored.manifest.classes),local.inputs[0].shape[1]===D,performance.now()-start)
  const exported=await exportArtifact(artifact),imported=(await validateArchive(exported.blob)).artifact;portable=await deserializeModel(imported)
  const zip=comparePredictions(original,await scores(portable),canonicalJSON(artifact.manifest.classes)===canonicalJSON(imported.manifest.classes),portable.inputs[0].shape[1]===D,performance.now()-start)
  const result={modelId,referenceKind:reference instanceof Float32Array?'numerical embedding':'image through independent decode/MobileNet per path',indexedDB,zip,archiveBytes:exported.byteSize,weightBytes:artifact.weightData.byteLength,durationMs:performance.now()-start}
  benchmarkLedger.record('prediction-equivalence',result.durationMs,result);return Object.freeze(result)
 }finally{local?.dispose();portable?.dispose();lease?.release();release?.();if(recordId)await repository.delete(recordId)}
}
