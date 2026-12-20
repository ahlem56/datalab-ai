import {RuntimeModelRegistry,loadedModelCapacity} from '../../core/registry/ModelRegistry'
import {SerializerRegistry} from '../../core/registry/SerializerRegistry'
import {OperationController} from '../../core/lifecycle/operation'
import type {OperationContext} from '../../core/lifecycle/operation'
import type {EngineCapabilities} from '../../core/capabilities/engineCapabilities'
import {mlOperations} from '../../operationCoordinator'
import {transformInput} from '../../tabular/features'
import {ensure} from '../tabular-classification/csv'
import {prepareRegression,inverseTarget} from './preparation'
import {fitRegressionWorker,predictRegressionLearned,evaluateRegression} from './execution'
import type {RegressionFitInput} from './execution'
import {serializeRegression,deserializeRegression,REGRESSION_ENGINE_ID} from './artifact'
import type {RegressionTrainedModel,RegressionHandle,RegressionDataset,RegressionPreparationConfiguration,RegressionTrainingConfiguration,RegressionPredictionInput,PreparedRegressionDataset,RegressionAlgorithm} from './types'
export class RegressionEngine{
 readonly id=REGRESSION_ENGINE_ID;readonly task='regression' as const;readonly version='1.0.0';readonly algorithmIds:readonly RegressionAlgorithm[]=['linear-regression','ridge-regression','random-forest-regressor']
 readonly capabilities:EngineCapabilities={requiresLabels:true,validationPartitions:true,testPartitions:true,epochs:false,batches:false,checkpoints:false,cancellation:'cooperative',progress:['stages','trees','indeterminate'],classScores:false,numericalPredictions:true,clusterAssignment:false,webcamInput:false,imageInput:false,featureImportance:false,serialization:true,standaloneExport:true}
 readonly registry=new RuntimeModelRegistry<RegressionTrainedModel,RegressionHandle,undefined>(()=>{},loadedModelCapacity)
 readonly operation=new OperationController();readonly serializers=new SerializerRegistry()
 constructor(){for(const algorithmId of this.algorithmIds)this.serializers.register({identity:{task:this.task,engineId:this.id,algorithmId,format:'datalab-regression-json',version:'1.0.0'},restore:async input=>this.register(await deserializeRegression(input),'imported')})}
 readonly dataset={validate:(input:{dataset:RegressionDataset;config:RegressionPreparationConfiguration})=>{try{prepareRegression(input.dataset,input.config);return {valid:true,issues:[]}}catch(error){return {valid:false,issues:[{code:'REGRESSION_DATA',severity:'error' as const,message:String(error)}]}}},prepare:async(input:{dataset:RegressionDataset;config:RegressionPreparationConfiguration},context:OperationContext)=>{context.throwIfCancelled();const prepared=prepareRegression(input.dataset,input.config);context.throwIfCancelled();return prepared}}
 register(model:RegressionTrainedModel,origin:RegressionHandle['origin']='trained'){const handle:RegressionHandle={id:crypto.randomUUID(),origin,task:this.task,engineId:this.id,algorithmId:model.algorithm,runId:model.runId,snapshotId:model.snapshotId,preprocessing:{id:'tabular-features-numerical-target',version:'1.0.0'},runtime:{id:'typescript-regression',version:'1.0.0'}};this.registry.register(model,handle,undefined);return handle}
 readonly training={train:async(input:RegressionFitInput,configuration:RegressionTrainingConfiguration,context:OperationContext)=>{ensure(this.algorithmIds.includes(configuration.algorithm),'Algorithm is not operational.');this.registry.assertCapacity();context.stage('training');context.throwIfCancelled();const model=await fitRegressionWorker(input,configuration,context.signal,(completed,total,stage)=>context.report(configuration.algorithm==='random-forest-regressor'?{kind:'trees',completed,total}:{kind:'stages',stage:stage??'QR factorization',completed,total}));context.throwIfCancelled();return this.register(model)}}
 async train(input:RegressionFitInput,config:RegressionTrainingConfiguration){return this.operation.run(async context=>{context.onCleanup(mlOperations.acquire('regression training'));return this.training.train(input,config,context)})}
 readonly prediction={predict:async(handle:RegressionHandle,input:RegressionPredictionInput,context:OperationContext)=>{context.throwIfCancelled();const start=performance.now(),lease=this.registry.acquire(handle.id);try{const transformed=transformInput(lease.model.fitted,input),value=inverseTarget(predictRegressionLearned(lease.model.learned,transformed.values),lease.model.targetTransform);return {value,unit:lease.model.target.unit,warnings:transformed.warnings,durationMs:performance.now()-start}}finally{lease.release()}}}
 readonly evaluation={evaluate:async(handle:RegressionHandle,prepared:PreparedRegressionDataset,context:OperationContext,exploratory=false)=>{context.throwIfCancelled();const release=mlOperations.acquire('regression evaluation'),lease=this.registry.acquire(handle.id);try{return evaluateRegression(lease.model,prepared.test,prepared.snapshot,exploratory)}finally{lease.release();release()}}}
 readonly serialization={serialize:async(handle:RegressionHandle)=>{const lease=this.registry.acquire(handle.id);try{return await serializeRegression(lease.model)}finally{lease.release()}},restore:async(input:unknown)=>{const handle=await this.serializers.restore(input);ensure(handle.task==='regression','Wrong task returned from regression serializer.');return {...handle,task:'regression' as const,origin:'imported' as const}}}
 readonly models={dispose:(handle:RegressionHandle)=>this.registry.remove(handle.id)}
}
export const regressionEngine=new RegressionEngine()
