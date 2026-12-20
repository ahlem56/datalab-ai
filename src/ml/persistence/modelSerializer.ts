import * as tf from '@tensorflow/tfjs'
import { modelRegistry, ModelRegistry } from '../training/modelRegistry'
import { trainingEngine } from '../training/trainer'
import { evaluationRegistry } from '../evaluation/evaluationRegistry'
import { mlOperations } from '../operationCoordinator'
import { validatePredictionModel } from '../inference/predictionValidator'
import { benchmarkLedger } from '../benchmark/benchmarkReport'
import { cloneJSON, canonicalJSON, freezeJSON } from './json'
import { sha256, artifactHashes } from './integrityValidator'
import { modelManifest } from './modelManifest'
import { validateSerialized } from './compatibilityValidator'
import { PersistenceError, STORAGE_POLICY } from './types'
import type { ModelDetails, ModelMetadata, SerializedModelArtifact } from './types'
export function collectMetadata(modelId:string,details:ModelDetails,registry:ModelRegistry=modelRegistry):ModelMetadata{
  const source=registry.list().find(artifact=>artifact.id===modelId)
  if(!source)throw new PersistenceError('MODEL_MISSING','Choose an available completed model.')
  const saved=registry.resolveMetadata(modelId),run=registry.resolveRun(modelId) ?? trainingEngine.runs.getSnapshot().find(run=>run.id===source.runId&&run.status==='completed')
  const {origin,...original}=source
  const artifact={...original,id:origin?.originalModelId ?? saved?.artifact.id ?? source.id}
  const originalDataset=registry.resolveDataset(modelId)?.prepared?.snapshot
  const evaluations=evaluationRegistry.list().filter(result=>result.modelId===modelId).map(result=>({id:result.id,modelId:artifact.id,runId:result.runId,snapshotId:result.snapshotId,checkpointEpoch:result.checkpointEpoch,manifestHash:result.manifestHash,evaluatedAt:result.evaluatedAt,mode:result.mode,metrics:result.report.metrics,matrix:result.matrix,backend:result.backend,durationMs:result.durationMs}))
  const metadata:ModelMetadata={...details,name:details.name.trim(),artifact,training:run?{runId:run.id,snapshotId:run.snapshotId!,startedAt:run.startedAt,endedAt:run.endedAt,durationMs:run.durationMs,config:run.config,history:run.history,memory:run.memory}:saved?.training ?? null,evaluations:evaluations.length?evaluations:saved?.evaluations ?? [],counts:originalDataset?{training:originalDataset.split.assignments.train.length,validation:originalDataset.split.assignments.validation.length,test:originalDataset.split.assignments.test.length}:saved?.counts ?? {training:null,validation:null,test:null}}
  return freezeJSON(cloneJSON(metadata))
}
export async function sealArtifact(topology:object,weightSpecs:tf.io.WeightsManifestEntry[],weightData:ArrayBuffer,metadata:ModelMetadata,existingManifest?:SerializedModelArtifact['manifest']):Promise<SerializedModelArtifact>{
  const integrity={topology:await sha256(canonicalJSON(topology)),weightSpecs:await sha256(canonicalJSON(weightSpecs)),weights:await sha256(weightData),metadata:await sha256(canonicalJSON(metadata))}
  const manifest=existingManifest?{...existingManifest,integrity}:modelManifest(metadata,integrity)
  const data={manifest:freezeJSON(cloneJSON(manifest)),metadata:freezeJSON(cloneJSON(metadata)),topology:freezeJSON(cloneJSON(topology)),weightSpecs:freezeJSON(cloneJSON(weightSpecs)),weightData}
  const artifact={...data,checksums:await artifactHashes(data)}
  validateSerialized(artifact);return Object.freeze(artifact)
}
export async function serializeModel(modelId:string,details:ModelDetails,registry:ModelRegistry=modelRegistry):Promise<SerializedModelArtifact>{
  const release=mlOperations.acquire('model serialization'),start=performance.now();let lease:ReturnType<ModelRegistry['acquire']>|undefined
  try{
    lease=registry.acquire(modelId);validatePredictionModel(lease.model,lease.artifact)
    const metadata=collectMetadata(modelId,details,registry)
    let captured:tf.io.ModelArtifacts|undefined
    await lease.model.save(tf.io.withSaveHandler(async artifacts=>{captured=artifacts;return {modelArtifactsInfo:tf.io.getModelArtifactsInfoForJSON(artifacts)}}),{includeOptimizer:false})
    if(!captured?.modelTopology||captured.modelTopology instanceof ArrayBuffer||!captured.weightSpecs||!captured.weightData)throw new PersistenceError('SERIALIZATION','TensorFlow.js did not provide complete JSON topology and weights.')
    const parts=Array.isArray(captured.weightData)?captured.weightData:[captured.weightData]
    let weightData:ArrayBuffer
    if(parts.length===1)weightData=parts[0]
    else{const total=parts.reduce((sum,part)=>sum+part.byteLength,0);if(total>STORAGE_POLICY.maxWeightBytes)throw new PersistenceError('WEIGHT_SIZE','Weight buffer exceeds the safety budget.');const merged=new Uint8Array(total);let offset=0;for(const part of parts){merged.set(new Uint8Array(part),offset);offset+=part.byteLength}weightData=merged.buffer}
    const artifact=await sealArtifact(captured.modelTopology,captured.weightSpecs,weightData,metadata)
    benchmarkLedger.record('serialization',performance.now()-start,{modelId,weightBytes:weightData.byteLength,parameters:artifact.manifest.classifier.parameters})
    return artifact
  }catch(error){benchmarkLedger.record('serialization',performance.now()-start,{modelId},'standalone-operation',String(error));throw error}
  finally{lease?.release();release()}
}
