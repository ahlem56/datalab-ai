import {processTextWorker} from './preparationExecution'
import {RuntimeModelRegistry,loadedModelCapacity} from '../../core/registry/ModelRegistry'
import {SerializerRegistry} from '../../core/registry/SerializerRegistry'
import {OperationController} from '../../core/lifecycle/operation'
import type {OperationContext} from '../../core/lifecycle/operation'
import type {EngineCapabilities} from '../../core/capabilities/engineCapabilities'
import {mlOperations} from '../../operationCoordinator'
import {prepareText} from './preparation'
import {transformText} from './vectorization'
import {fitNLPWorker,evaluateNLPWorker} from './execution'
import type {NLPFitInput} from './execution'
import {predictNLP} from './solver'
import {serializeNLP,deserializeNLP,NLP_ENGINE_ID} from './artifact'
import {ensure} from '../tabular-classification/csv'
import type {TextDataset,TextPreprocessingConfiguration,NLPTrainedModel,NLPHandle,NLPAlgorithm,NLPTrainingConfiguration,TextPredictionInput,TextPredictionResult,PreparedTextDataset} from './types'
export class NLPEngine{
 readonly id=NLP_ENGINE_ID;readonly task='text-classification' as const;readonly version='1.0.0';readonly algorithmIds:readonly NLPAlgorithm[]=['tfidf-naive-bayes','tfidf-logistic-regression']
 readonly capabilities:EngineCapabilities={requiresLabels:true,validationPartitions:true,testPartitions:true,epochs:false,batches:false,checkpoints:false,cancellation:'cooperative',progress:['stages','iterations'],classScores:true,numericalPredictions:false,clusterAssignment:false,webcamInput:false,imageInput:false,featureImportance:false,serialization:true,standaloneExport:true}
 readonly registry=new RuntimeModelRegistry<NLPTrainedModel,NLPHandle,undefined>(()=>{},loadedModelCapacity);readonly operation=new OperationController();readonly serializers=new SerializerRegistry()
 constructor(){for(const algorithmId of this.algorithmIds)this.serializers.register({identity:{task:this.task,engineId:this.id,algorithmId,format:'datalab-nlp-json',version:'1.0.0'},restore:async input=>this.register(await deserializeNLP(input))})}
 register(model:NLPTrainedModel,origin:NLPHandle['origin']='trained'){const handle:NLPHandle={origin,id:crypto.randomUUID(),task:this.task,engineId:this.id,algorithmId:model.algorithm,runId:model.runId,snapshotId:model.snapshotId,preprocessing:{id:'unicode-tfidf',version:'1.0.0'},runtime:{id:'typescript-nlp',version:'1.0.0'}};this.registry.register(model,handle,undefined);return handle}
 readonly dataset={validate:(input:{dataset:TextDataset;config:TextPreprocessingConfiguration})=>{try{prepareText(input.dataset,input.config);return {valid:true,issues:[]}}catch(error){return {valid:false,issues:[{code:'NLP_DATA',severity:'error' as const,message:String(error)}]}}},prepare:async(input:{dataset:TextDataset;config:TextPreprocessingConfiguration},context:OperationContext)=>{context.throwIfCancelled();return processTextWorker(input.dataset,input.config,context)}}
 readonly training={train:async(input:NLPFitInput,config:NLPTrainingConfiguration,context:OperationContext)=>{ensure(this.algorithmIds.includes(config.algorithm),'NLP algorithm unavailable.');this.registry.assertCapacity();context.throwIfCancelled();context.stage('training');const model=await fitNLPWorker(input,config,context.signal,(completed,total)=>context.report(config.algorithm==='tfidf-naive-bayes'?{kind:'stages',stage:'Accumulating training feature likelihoods',completed,total}:{kind:'iterations',completed,total}));context.throwIfCancelled();return this.register(model)}}
 train(input:NLPFitInput,config:NLPTrainingConfiguration){return this.operation.run(async context=>{context.onCleanup(mlOperations.acquire('NLP training'));return this.training.train(input,config,context)})}
 readonly prediction={predict:async(handle:NLPHandle,input:TextPredictionInput,context:OperationContext):Promise<TextPredictionResult>=>{context.throwIfCancelled();ensure(typeof input.text==='string'&&input.text.trim().length>0,'Enter nonempty text.');const lease=this.registry.acquire(handle.id),start=performance.now();try{const model=lease.model,v=transformText(model.fitted,input.text),scores=predictNLP(model.learned,v,model.classes,model.dimensions),index=scores.indexOf(Math.max(...scores)),warnings=['Scores are uncalibrated model scores, not a guarantee of correctness.'];if(v.unknown)warnings.push('Unknown vocabulary terms were ignored.');if(!v.indices.length)warnings.push('No known terms: prediction uses class priors or learned biases; no textual evidence.');if(v.coverage<.25)warnings.push('Low vocabulary coverage; inspect language/domain mismatch.');return {index,label:model.fitted.labels[index],scores,coverage:v.coverage,unknown:v.unknown,activeFeatures:v.indices.length,warnings,durationMs:performance.now()-start}}finally{lease.release()}}}
 readonly evaluation={evaluate:async(handle:NLPHandle,prepared:PreparedTextDataset,context:OperationContext,exploratory=false)=>{context.throwIfCancelled();const release=mlOperations.acquire('NLP evaluation'),lease=this.registry.acquire(handle.id);try{return await evaluateNLPWorker(lease.model,prepared,exploratory,context.signal)}finally{lease.release();release()}}}
 readonly serialization={serialize:async(handle:NLPHandle)=>{const lease=this.registry.acquire(handle.id);try{return await serializeNLP(lease.model)}finally{lease.release()}},restore:async(input:unknown)=>this.serializers.restore(input)}
 readonly models={dispose:(handle:NLPHandle)=>this.registry.remove(handle.id)}
}
export const nlpEngine=new NLPEngine()
