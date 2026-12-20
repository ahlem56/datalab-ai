import * as tf from '@tensorflow/tfjs'
import { extractEmbedding, extractPixelEmbedding } from '../embeddings'
import { prepareImage } from '../preprocessing'
import { readTrainingMemory } from '../training/trainer'
import { ModelRegistry, modelRegistry } from '../training/modelRegistry'
import type { ModelLease } from '../training/types'
import { mlOperations, OperationCoordinator } from '../operationCoordinator'
import { validatePredictionModel } from './predictionValidator'
import { predictHead } from './headPrediction'
import { applyThreshold, validateThreshold } from './confidenceThreshold'
import { InferenceError } from './types'
import type { InferenceConfig, PredictionResult } from './types'

export class PredictionSession {
  private lease:ModelLease
  private releaseOperation:()=>void
  private pending?:Promise<PredictionResult>
  private closed=false;private released=false
  constructor(modelId:string,models:ModelRegistry,operations:OperationCoordinator,kind:string){
    this.releaseOperation=operations.acquire(kind)
    let lease:ModelLease|undefined
    try{lease=models.acquire(modelId);validatePredictionModel(lease.model,lease.artifact);this.lease=lease}
    catch(error){lease?.release();this.releaseOperation();throw error}
  }
  get artifact(){return this.lease.artifact}
  private run(task:()=>Promise<PredictionResult>):Promise<PredictionResult>{
    if(this.closed)throw new InferenceError('CLOSED','This prediction session has stopped.')
    if(this.pending)throw new InferenceError('BUSY','A prediction is already running in this session.')
    const pending=task().then(result=>{if(this.closed)throw new InferenceError('CANCELLED','Prediction stopped; stale output was discarded.');return result})
    this.pending=pending
    void pending.finally(()=>{if(this.pending===pending)this.pending=undefined}).catch(()=>{})
    return pending
  }
  private async finish(values:Float32Array,embeddingMs:number,preprocessingMs:number,start:number,before:ReturnType<typeof readTrainingMemory>,config:InferenceConfig):Promise<PredictionResult>{
    const {model,artifact}=this.lease
    if(values.length!==artifact.architecture.config.inputDimension)throw new InferenceError('DIMENSION','Extracted features do not match the selected head. Use the matching backbone.')
    if(this.closed)throw new InferenceError('CANCELLED','Prediction stopped before head computation.')
    const head=await predictHead(model,values,1,values.length,artifact.mapping.length),outputStart=performance.now()
    const scores=Object.freeze(artifact.mapping.map(entry=>Object.freeze({...entry,score:head.scores[0][entry.index]})).sort((a,b)=>b.score-a.score||a.index-b.index)),top1=scores[0]
    const decision=applyThreshold({top1},config.threshold),outputMs=performance.now()-outputStart
    return Object.freeze({modelId:artifact.id,runId:artifact.runId,snapshotId:artifact.snapshotId,timestamp:new Date().toISOString(),scores,top1,dimension:values.length,backend:tf.getBackend(),decision,timing:Object.freeze({preprocessingMs,embeddingMs,headMs:head.durationMs,outputMs,totalMs:performance.now()-start}),memoryBefore:before,memoryAfter:readTrainingMemory()})
  }
  predictImage(file:File,config:InferenceConfig={threshold:.7}):Promise<PredictionResult>{
    validateThreshold(config.threshold)
    return this.run(async()=>{
      const start=performance.now(),before=readTrainingMemory(),image=await prepareImage(file),preprocessingMs=performance.now()-start
      try{if(this.closed)throw new InferenceError('CANCELLED','Image prediction stopped.');const embedding=await extractEmbedding(image);return await this.finish(embedding.values,embedding.durationMs,preprocessingMs,start,before,config)}
      finally{image.dispose()}
    })
  }
  predictPixels(pixels:HTMLVideoElement|HTMLCanvasElement|ImageData,config:InferenceConfig={threshold:.7}):Promise<PredictionResult>{
    validateThreshold(config.threshold)
    return this.run(async()=>{const start=performance.now(),before=readTrainingMemory(),embedding=await extractPixelEmbedding(pixels);return this.finish(embedding.values,embedding.durationMs,0,start,before,config)})
  }
  async close(){this.closed=true;try{await this.pending}catch{/* Caller receives any failure. */}finally{if(!this.released){this.released=true;this.lease.release();this.releaseOperation()}}}
}
export class Predictor {
  readonly models:ModelRegistry;private operations:OperationCoordinator
  constructor(models=modelRegistry,operations=mlOperations){this.models=models;this.operations=operations}
  openSession(modelId:string,kind='image inference'){return new PredictionSession(modelId,this.models,this.operations,kind)}
  async predict(file:File,modelId:string,config:InferenceConfig={threshold:.7}){const session=this.openSession(modelId);try{return await session.predictImage(file,config)}finally{await session.close()}}
}
export const predictor=new Predictor()
