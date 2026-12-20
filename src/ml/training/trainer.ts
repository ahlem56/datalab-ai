import * as tf from '@tensorflow/tfjs'
import { mlOperations } from '../operationCoordinator'
import { initializeTensorFlow } from '../runtime'
import { createPartitionTensors } from '../dataset/tensors'
import { createClassifier } from './classifier'
import { CheckpointManager } from './checkpointManager'
import { ModelRegistry, modelRegistry } from './modelRegistry'
import { TrainingRunManager } from './trainingRunManager'
import { normalizeEpochMetrics } from './trainingMetrics'
import { detectOverfitting } from './overfittingDetector'
import { validateTrainingInput } from './trainingValidator'
import { TrainingError } from './types'
import type { MemoryReading, TrainedModelArtifact, TrainingConfig, TrainingDatasetSource, TrainingInput, TrainingResult, TrainingRun } from './types'

// Compatibility context only. Used after fitting for provenance, never by model.fit.
function hasOriginalDataset(source: TrainingInput): source is TrainingDatasetSource {
  return !!source.prepared && 'test' in source.prepared.partitions && source.samples.every(sample => sample.file instanceof File && 'preview' in sample && sample.preview instanceof Blob)
}

export function readTrainingMemory():MemoryReading {
  const memory=tf.memory()
  return Object.freeze({tensors:memory.numTensors,bytes:memory.numBytes,unreliable:!!memory.unreliable})
}
export class TrainingEngine {
  readonly runs=new TrainingRunManager()
  readonly registry:ModelRegistry
  private active?:{id:string;controller:AbortController;model?:tf.LayersModel}
  constructor(registry:ModelRegistry=modelRegistry){this.registry=registry}
  get isActive(){return !!this.active}
  cancel() {
    if(!this.active)return
    this.active.controller.abort()
    if(this.active.model)this.active.model.stopTraining=true
    const run=this.runs.getSnapshot().find((item)=>item.id===this.active!.id)
    if(run)this.save({...run,status:'cancelling'})
  }
  private save(run:TrainingRun) { return this.runs.save(run,this.registry.list().map((artifact)=>artifact.id)) }
  async start(source:TrainingInput,requested:TrainingConfig):Promise<TrainingResult> {
    if(this.active)throw new TrainingError('BUSY','Another training run is active. Cancel it or wait for completion.')
    const releaseOperation=mlOperations.acquire('training')
    const id=crypto.randomUUID(), start=performance.now(), controller=new AbortController()
    this.active={id,controller}
    const config=Object.freeze({...requested}), snapshot=source.prepared?.snapshot
    let run:TrainingRun={id,projectId:source.projectId,snapshot,snapshotId:snapshot ? `${snapshot.datasetId}@${snapshot.preparedAt}` : undefined,config,status:'validating',startedAt:new Date().toISOString(),durationMs:0,tensorflowVersion:tf.version.tfjs,trainingSamples:source.prepared?.partitions.train?.sampleCount ?? 0,validationSamples:source.prepared?.partitions.validation?.sampleCount ?? 0,history:Object.freeze([]),warnings:Object.freeze([]),progress:Object.freeze({completedEpochs:0,totalEpochs:config.epochs,batch:0,batchesPerEpoch:0,percentage:0,elapsedMs:0}),memory:Object.freeze({before:readTrainingMemory(),cleanupComplete:false})}
    let model:tf.Sequential | undefined, optimizer:tf.AdamOptimizer | undefined
    let training:ReturnType<typeof createPartitionTensors> | undefined, validation:ReturnType<typeof createPartitionTensors> | undefined
    const checkpoints=new CheckpointManager()
    let artifact:TrainedModelArtifact | undefined, registered=false, callbackError:unknown
    const update=(changes:Partial<TrainingRun>)=>{run=this.save({...run,...changes})}
    const checkCancellation=()=>{if(controller.signal.aborted)throw new TrainingError('CANCELLED','Training cancelled. Prepared data and previous successful models are preserved.')}
    try {
      update({})
      const prepared=validateTrainingInput(source,config)
      this.registry.assertCapacity()
      checkCancellation()
      update({status:'initializing'})
      await initializeTensorFlow()
      checkCancellation()
      const created=createClassifier({inputDimension:prepared.snapshot.embeddingDimension,classCount:prepared.snapshot.mapping.length,hiddenUnits:128,dropout:.2,initializationSeed:config.initializationSeed})
      model=created.model;this.active.model=model
      optimizer=tf.train.adam(config.learningRate)
      model.compile({optimizer,loss:'categoricalCrossentropy',metrics:['accuracy']})
      training=createPartitionTensors(prepared.partitions.train,prepared.snapshot.mapping)
      validation=createPartitionTensors(prepared.partitions.validation,prepared.snapshot.mapping)
      const batches=Math.ceil(prepared.partitions.train.sampleCount/config.batchSize)
      update({status:'training',backend:tf.getBackend(),architecture:created.architecture,memory:Object.freeze({...run.memory,afterPreparation:readTrainingMemory()}),progress:Object.freeze({...run.progress,batchesPerEpoch:batches})})
      checkCancellation()
      let epochStart=performance.now(), completedBatches=0
      // Never throw from callbacks: let fit finish its own batch/log cleanup, then propagate.
      const safely=(action:()=>void)=>{try{action()}catch(error){callbackError ??= error;model!.stopTraining=true}}
      await model.fit(training.xs,training.ys,{
        epochs:config.epochs,batchSize:config.batchSize,validationData:[validation.xs,validation.ys],shuffle:true,verbose:0,yieldEvery:'batch',
        callbacks:{
          onEpochBegin:()=>{epochStart=performance.now();completedBatches=0;if(controller.signal.aborted)model!.stopTraining=true},
          onBatchEnd:(batch,logs)=>safely(()=>{
            completedBatches=batch+1
            for(const key of ['loss','acc','accuracy'])if(logs?.[key]!==undefined && !Number.isFinite(logs[key]))throw new TrainingError('NONFINITE_METRIC','A non-finite batch metric was detected. Try a smaller learning rate and inspect input features.')
            if(controller.signal.aborted)model!.stopTraining=true
            const elapsedMs=performance.now()-start
            update({durationMs:elapsedMs,progress:Object.freeze({...run.progress,batch:batch+1,percentage:Math.min(100,(run.history.length+(batch+1)/batches)/config.epochs*100),elapsedMs})})
          }),
          onEpochEnd:(epoch,logs)=>safely(()=>{
            if(controller.signal.aborted || callbackError || completedBatches!==batches)return
            const metrics=normalizeEpochMetrics(epoch+1,logs,performance.now()-epochStart,performance.now()-start)
            checkpoints.consider(model!,metrics)
            const history=Object.freeze([...run.history,metrics])
            update({history,finalMetrics:metrics,checkpoint:checkpoints.checkpoint,warnings:Object.freeze([...run.warnings,...detectOverfitting(history)]),durationMs:metrics.elapsedMs,progress:Object.freeze({...run.progress,completedEpochs:history.length,percentage:history.length/config.epochs*100,elapsedMs:metrics.elapsedMs})})
          }),
        },
      })
      checkCancellation()
      if(callbackError)throw callbackError
      if(run.history.length!==config.epochs)throw new TrainingError('INCOMPLETE','Training stopped before all configured epochs completed.')
      update({status:'finalizing'})
      const checkpoint=checkpoints.restore(model)
      checkCancellation()
      artifact=Object.freeze({id:crypto.randomUUID(),runId:id,snapshotId:run.snapshotId!,mapping:prepared.snapshot.mapping,backbone:prepared.snapshot.backbone,preprocessingId:prepared.snapshot.preprocessingId,architecture:created.architecture,checkpoint,training:Object.freeze({startedAt:run.startedAt,config,finalMetrics:run.finalMetrics,warnings:run.warnings})})
      this.registry.register(model,artifact,hasOriginalDataset(source)?source:undefined);registered=true
      update({status:'completed',checkpoint,selectedMetrics:checkpoint.metrics,modelId:artifact.id})
    } catch(error) {
      const failure=error instanceof TrainingError ? error : new TrainingError('TRAINING_FAILED',error instanceof Error?error.message:String(error))
      update({status:controller.signal.aborted?'cancelled':'failed',error:Object.freeze({code:controller.signal.aborted?'CANCELLED':failure.code,message:failure.message})})
    } finally {
      // No asynchronous tidy. Ownership: input tensors/checkpoint clones/Adam are temporary;
      // only a successfully registered model's four head variables survive.
      training?.dispose();validation?.dispose();checkpoints.dispose();optimizer?.dispose()
      if(!registered)model?.dispose()
      this.active=undefined
      releaseOperation()
      update({endedAt:new Date().toISOString(),durationMs:performance.now()-start,memory:Object.freeze({...run.memory,afterCleanup:readTrainingMemory(),cleanupComplete:true})})
      if(registered&&artifact)this.registry.attachRun(artifact.id,run)
    }
    return Object.freeze({run,artifact:registered?artifact:undefined})
  }
}
export const trainingEngine=new TrainingEngine()
