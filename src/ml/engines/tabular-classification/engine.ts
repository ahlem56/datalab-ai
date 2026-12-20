import { RuntimeModelRegistry, loadedModelCapacity } from '../../core/registry/ModelRegistry'
import { SerializerRegistry } from '../../core/registry/SerializerRegistry'
import { OperationController } from '../../core/lifecycle/operation'
import type { OperationContext } from '../../core/lifecycle/operation'
import type { EngineCapabilities } from '../../core/capabilities/engineCapabilities'
import { mlOperations } from '../../operationCoordinator'
import { prepareTabular, transformInput } from './preparation'
import { fitInWorker } from './execution'
import type { TabularFitInput } from './execution'
import { predictLearned } from './solver'
import { serializeTabular, deserializeTabular, TABULAR_ENGINE_ID } from './artifact'
import { evaluateTabular } from './evaluation'
import { ensure } from './csv'
import type { TabularTrainedModel, TabularHandle, TabularDataset, PreprocessingConfiguration, ClassificationAlgorithmConfiguration, PreparedTabularDataset, TabularPredictionInput, TabularPredictionResult, AlgorithmId } from './types'
export class TabularEngine {
 readonly id=TABULAR_ENGINE_ID;readonly task='tabular-classification' as const;readonly version='1.0.0'
 readonly algorithmIds:readonly AlgorithmId[]=['logistic-regression','decision-tree','random-forest']
 readonly capabilities:EngineCapabilities={requiresLabels:true,validationPartitions:true,testPartitions:true,epochs:false,batches:false,checkpoints:false,cancellation:'cooperative',progress:['iterations','trees','stages'],classScores:true,numericalPredictions:false,clusterAssignment:false,webcamInput:false,imageInput:false,featureImportance:false,serialization:true,standaloneExport:true}
 readonly registry=new RuntimeModelRegistry<TabularTrainedModel,TabularHandle,undefined>(()=>{},loadedModelCapacity)
 readonly operation=new OperationController()
 readonly serializers=new SerializerRegistry()
 constructor(){for(const algorithmId of this.algorithmIds)this.serializers.register({identity:{task:this.task,engineId:this.id,algorithmId,format:'datalab-tabular-json',version:'1.0.0'},restore:async input=>this.register(await deserializeTabular(input))})}
 readonly dataset={validate:(input:{dataset:TabularDataset;config:PreprocessingConfiguration})=>{try{prepareTabular(input.dataset,input.config);return {valid:true,issues:[]}}catch(error){return {valid:false,issues:[{code:'TABULAR_DATA',severity:'error' as const,message:String(error)}]}}},prepare:async(input:{dataset:TabularDataset;config:PreprocessingConfiguration},context:OperationContext)=>{context.throwIfCancelled();const prepared=prepareTabular(input.dataset,input.config);context.throwIfCancelled();return prepared}}
 register(model:TabularTrainedModel,origin:TabularHandle['origin']='trained'){const handle:TabularHandle={origin,id:crypto.randomUUID(),task:this.task,engineId:this.id,algorithmId:model.algorithm,runId:model.runId,snapshotId:model.snapshotId,preprocessing:{id:'tabular-impute-onehot',version:'1.0.0'},runtime:{id:'typescript-classifiers',version:'1.0.0'}};this.registry.register(model,handle,undefined);return handle}
 readonly training={train:async(input:TabularFitInput,configuration:ClassificationAlgorithmConfiguration,context:OperationContext)=>{ensure(this.algorithmIds.includes(configuration.algorithm),'Algorithm unavailable.');this.registry.assertCapacity();context.throwIfCancelled();context.stage('training');const model=await fitInWorker(input,configuration,context.signal,(completed,total)=>context.report({kind:configuration.algorithm==='logistic-regression'?'iterations':'trees',completed,total}));context.throwIfCancelled();return this.register(model)}}
 async train(input:TabularFitInput,configuration:ClassificationAlgorithmConfiguration){return this.operation.run(async context=>{const release=mlOperations.acquire('tabular training');context.onCleanup(release);return this.training.train(input,configuration,context)})}
 readonly prediction={predict:async(handle:TabularHandle,input:TabularPredictionInput,context:OperationContext):Promise<TabularPredictionResult>=>{context.throwIfCancelled();const lease=this.registry.acquire(handle.id),start=performance.now();try{const transformed=transformInput(lease.model.fitted,input),scores=predictLearned(lease.model.learned,transformed.values,lease.model.classes),index=scores.indexOf(Math.max(...scores));return {index,label:lease.model.fitted.labels[index],scores,warnings:transformed.warnings,durationMs:performance.now()-start}}finally{lease.release()}}}
 readonly evaluation={evaluate:async(handle:TabularHandle,prepared:PreparedTabularDataset,context:OperationContext,exploratory=false)=>{context.throwIfCancelled();const release=mlOperations.acquire('tabular evaluation'),lease=this.registry.acquire(handle.id);try{return evaluateTabular(lease.model,prepared.test,prepared.train,prepared.snapshot,exploratory)}finally{lease.release();release()}}}
 readonly serialization={serialize:async(handle:TabularHandle)=>{const lease=this.registry.acquire(handle.id);try{return await serializeTabular(lease.model)}finally{lease.release()}},restore:async(input:unknown)=>this.serializers.restore(input)}
 readonly models={dispose:(handle:TabularHandle)=>this.registry.remove(handle.id)}
}
export const tabularEngine=new TabularEngine()
