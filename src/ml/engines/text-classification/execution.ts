import {runTrainingWorker} from '../../tabular/worker'
import {solverHooks} from '../tabular-classification/solver'
import type {SolverHooks} from '../tabular-classification/solver'
import {fitNLPLocal,evaluateText} from './runtime'
import type {NLPFitInput} from './runtime'
import type {NLPTrainingConfiguration,NLPTrainedModel,PreparedTextDataset,TextEvaluationResult} from './types'
export {fitNLPLocal,evaluateText,scoreText} from './runtime'
export type {NLPFitInput} from './runtime'
export function fitNLPWorker(input:NLPFitInput,config:NLPTrainingConfiguration,signal:AbortSignal,progress:SolverHooks['progress']){if(typeof Worker==='undefined')return fitNLPLocal(input,config,{...solverHooks(),cancelled:()=>signal.aborted,progress});return runTrainingWorker<NLPFitInput,NLPTrainingConfiguration,NLPTrainedModel,number>(()=>new Worker(new URL('./training.worker.ts',import.meta.url),{type:'module'}),()=>{const copy={train:structuredClone(input.train),validation:structuredClone(input.validation),fitted:input.fitted,runId:input.runId,projectId:input.projectId,snapshotId:input.snapshotId};return {input:copy,transfers:[copy.train.y.buffer,copy.validation.y.buffer]}},config,signal,progress)}
export function evaluateNLPWorker(model:NLPTrainedModel,prepared:Pick<PreparedTextDataset,'snapshot'|'test'>,exploratory:boolean,signal:AbortSignal):Promise<TextEvaluationResult>{if(typeof Worker==='undefined')return Promise.resolve(evaluateText(model,prepared,exploratory));return runTrainingWorker(()=>new Worker(new URL('./evaluation.worker.ts',import.meta.url),{type:'module'}),()=>({input:{model,prepared:{snapshot:prepared.snapshot,test:prepared.test},exploratory},transfers:[]}),{},signal,()=>{})}
