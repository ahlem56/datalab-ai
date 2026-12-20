import {textTrainingInput} from '../../training/structuredInput'
import {runTrainingWorker} from '../../tabular/worker'
import type {OperationContext} from '../../core/lifecycle/operation'
import {prepareText,restoreTextPrepared} from './preparation'
import type {TextDataset,TextPreprocessingConfiguration,TextDatasetSnapshot,PreparedTextDataset} from './types'
export interface TextPreparationInput{dataset:TextDataset;snapshot?:TextDatasetSnapshot;trainingOnly?:boolean}
export function processTextWorker(dataset:TextDataset,config:TextPreprocessingConfiguration,context:OperationContext,snapshot?:TextDatasetSnapshot):Promise<PreparedTextDataset>{context.throwIfCancelled();context.stage('preparing');if(typeof Worker==='undefined')return Promise.resolve(snapshot?restoreTextPrepared(dataset,snapshot):prepareText(dataset,config));return runTrainingWorker<TextPreparationInput,TextPreprocessingConfiguration,PreparedTextDataset>(()=>new Worker(new URL('./preparation.worker.ts',import.meta.url),{type:'module'}),()=>({input:{dataset:{id:dataset.id,hash:dataset.hash,rows:dataset.rows,headers:dataset.headers,schema:[],original:new Blob(),filename:'',delimiter:dataset.delimiter,decimal:dataset.decimal,parseMs:dataset.parseMs,analysisMs:dataset.analysisMs},snapshot},transfers:[]}),config,context.signal,(completed,total,stage)=>context.report({kind:'stages',stage:stage??'Preparing text',completed,total}))}

export function processTrainingTextWorker(dataset:TextDataset,snapshot:TextDatasetSnapshot,context:OperationContext):Promise<ReturnType<typeof textTrainingInput>>{
 context.throwIfCancelled();context.stage('preparing');if(typeof Worker==='undefined')return Promise.resolve(textTrainingInput(dataset,snapshot));
 const included=new Set([...snapshot.assignments.train,...snapshot.assignments.validation]),rows=Array.from({length:dataset.rows.length},(_,id)=>included.has(id)?dataset.rows[id]:[]);
 return runTrainingWorker<TextPreparationInput,TextPreprocessingConfiguration,ReturnType<typeof textTrainingInput>>(()=>new Worker(new URL('./preparation.worker.ts',import.meta.url),{type:'module'}),()=>({input:{trainingOnly:true,snapshot,dataset:{...dataset,rows,original:new Blob(),schema:[]}},transfers:[]}),snapshot.config,context.signal,(completed,total,stage)=>context.report({kind:'stages',stage:stage??'Restoring training and validation only',completed,total}))
}
