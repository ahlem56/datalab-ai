import * as tf from '@tensorflow/tfjs'
import { hashBlob } from '../../utils/hashing'
import { mlOperations, OperationCoordinator } from '../operationCoordinator'
import { ModelRegistry, modelRegistry } from '../training/modelRegistry'
import { readTrainingMemory } from '../training/trainer'
import { predictHead } from '../inference/headPrediction'
import { EvaluationRegistry, evaluationRegistry } from './evaluationRegistry'
import { validateEvaluationDataset } from './evaluationValidator'
import { classificationMetrics } from './metrics'
import { buildConfusionMatrix } from './confusionMatrix'
import { classificationReport } from './classificationReport'
import { misclassifications } from './errorAnalyzer'
import { recommendations } from './recommendations'
import { EvaluationError } from './types'
import type { EvaluationConfig, EvaluationProgress, EvaluationResult, SamplePrediction } from './types'
export class Evaluator {
  private state:EvaluationProgress=Object.freeze({status:'idle',processed:0,total:0,elapsedMs:0})
  private listeners=new Set<()=>void>();private controller?:AbortController
  readonly models:ModelRegistry;readonly history:EvaluationRegistry;private operations:OperationCoordinator
  constructor(models=modelRegistry,history=evaluationRegistry,operations=mlOperations){this.models=models;this.history=history;this.operations=operations}
  getSnapshot=()=>this.state
  subscribe=(listener:()=>void)=>{this.listeners.add(listener);return()=>{this.listeners.delete(listener)}}
  cancel(){this.controller?.abort()}
  private update(state:EvaluationProgress){this.state=Object.freeze(state);for(const listener of this.listeners)listener()}
  async evaluate(modelId:string,config:EvaluationConfig={batchSize:16,warmupBatches:1},onProgress?:(progress:EvaluationProgress)=>void):Promise<EvaluationResult>{
    if(!Number.isInteger(config.batchSize)||config.batchSize<1||config.batchSize>64||!Number.isInteger(config.warmupBatches)||config.warmupBatches<0||config.warmupBatches>3)throw new EvaluationError('CONFIG','Use evaluation batch size 1–64 and 0–3 warm-up batches.')
    const release=this.operations.acquire('evaluation'),start=performance.now(),before=readTrainingMemory()
    let lease:ReturnType<ModelRegistry['acquire']>|undefined
    this.controller=new AbortController();const signal=this.controller.signal
    const check=()=>{if(signal.aborted)throw new EvaluationError('CANCELLED','Evaluation cancelled; no partial result was stored.')}
    const progress=(state:EvaluationProgress)=>{this.update(state);onProgress?.(state)}
    try{
      progress({status:'validating',processed:0,total:0,elapsedMs:0})
      lease=this.models.acquire(modelId)
      const {artifact,model}=lease,source=this.models.resolveDataset(modelId),{test,metadata}=validateEvaluationDataset(model,artifact,source)
      const manifestRows=test.sampleIds.map((id,index)=>{const sample=metadata.get(id)!;return [id,sample.hash,sample.groupId,test.labels[index]]})
      const manifestHash=await hashBlob(new Blob([JSON.stringify({snapshot:artifact.snapshotId,mapping:artifact.mapping,rows:manifestRows}),test.features.slice().buffer,test.labels.slice().buffer]))
      check()
      const cached=this.history.find(modelId,manifestHash)
      if(cached){progress({status:'completed',processed:test.sampleCount,total:test.sampleCount,elapsedMs:performance.now()-start,reused:true});return cached}
      const keys=test.sampleIds.flatMap(id=>{const sample=metadata.get(id)!;return [`hash:${sample.hash}`,`group:${source!.prepared!.snapshot.datasetId}:${sample.groupId}`]})
      const mode=this.history.consult(manifestHash,modelId,keys),D=test.embeddingDimension,K=test.classCount
      const firstRows=Math.min(config.batchSize,test.sampleCount)
      for(let i=0;i<config.warmupBatches;i++){check();await predictHead(model,test.features.slice(0,firstRows*D),firstRows,D,K)}
      const predictions:SamplePrediction[]=[],batchMs:number[]=[]
      for(let offset=0;offset<test.sampleCount;offset+=config.batchSize){
        check();const rows=Math.min(config.batchSize,test.sampleCount-offset)
        const batch=await predictHead(model,test.features.slice(offset*D,(offset+rows)*D),rows,D,K)
        batchMs.push(batch.durationMs)
        batch.scores.forEach((scores,index)=>{
          const position=offset+index,actual=test.labels[position],predicted=scores.indexOf(Math.max(...scores)),sampleId=test.sampleIds[position]
          const sorted=[...scores].sort((a,b)=>b-a)
          predictions.push(Object.freeze({sampleId,filename:metadata.get(sampleId)?.filename ?? sampleId,actual,predicted,scores,predictedScore:scores[predicted],actualScore:scores[actual],margin:sorted[0]-sorted[1],snapshotId:artifact.snapshotId}))
        })
        progress({status:'evaluating',processed:predictions.length,total:test.sampleCount,elapsedMs:performance.now()-start})
        await new Promise<void>(resolve=>setTimeout(resolve,0))
      }
      check()
      const actual=predictions.map(sample=>sample.actual),predicted=predictions.map(sample=>sample.predicted),metrics=classificationMetrics(actual,predicted,predictions.map(sample=>sample.scores),artifact.mapping),matrix=buildConfusionMatrix(actual,predicted,artifact.mapping)
      const totalHead=batchMs.reduce((sum,value)=>sum+value,0)
      const result:EvaluationResult=Object.freeze({id:crypto.randomUUID(),modelId,runId:artifact.runId,snapshotId:artifact.snapshotId,checkpointEpoch:artifact.checkpoint.epoch,manifestHash,mapping:Object.freeze(artifact.mapping.map(entry=>Object.freeze({...entry}))),evaluatedAt:new Date().toISOString(),status:'completed',mode,durationMs:performance.now()-start,backend:tf.getBackend(),report:classificationReport(artifact.runId,artifact.snapshotId,metrics),matrix,predictions:Object.freeze(predictions),errors:misclassifications(predictions),recommendations:recommendations(metrics,matrix,predictions,artifact),headTiming:Object.freeze({scope:'classification-head batch prediction + output read, excluding warm-up; not full image inference',warmupBatches:config.warmupBatches,batchMs:Object.freeze(batchMs),totalMs:totalHead,amortizedMsPerSample:totalHead/test.sampleCount}),memoryBefore:before,memoryAfter:readTrainingMemory()})
      this.history.store(result);progress({status:'completed',processed:test.sampleCount,total:test.sampleCount,elapsedMs:result.durationMs,reused:false})
      return result
    }catch(error){this.update({status:signal.aborted?'cancelled':'failed',processed:this.state.processed,total:this.state.total,elapsedMs:performance.now()-start,error:String(error)});throw error}
    finally{lease?.release();this.controller=undefined;release()}
  }
}
export const evaluator=new Evaluator()
