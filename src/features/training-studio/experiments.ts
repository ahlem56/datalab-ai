import type {TabularExperiment} from '../../ml/engines/tabular-classification/types'
import type {RegressionExperiment} from '../../ml/engines/regression/types'
import type {NLPExperiment} from '../../ml/engines/text-classification/types'
import type {ClusteringExperiment} from '../../ml/engines/clustering/types'
import type {ClassificationMetrics} from '../../ml/core/types/classification'
import type {TrainingRun} from '../../ml/training/types'
import type {ExperimentView} from './model'
import {classificationMetrics as measureClassification} from '../../ml/core/evaluation/classification'
import type {TabularDataset} from '../../ml/engines/tabular-classification/types'
function majorityBaseline(train:readonly number[],validation:readonly number[],labels:readonly string[]){if(!train.length||!validation.length||train.some(v=>v<0)||validation.some(v=>v<0))return undefined;const counts=labels.map((_,c)=>train.filter(v=>v===c).length),majority=counts.indexOf(Math.max(...counts));return classificationMetrics(measureClassification(validation,validation.map(()=>majority),labels.map((name,index)=>({name,index,classId:String(index)}))))}
export const classificationMetrics=(m?:ClassificationMetrics)=>({accuracy:m?.accuracy,precision:m?.macroPrecision,recall:m?.macroRecall,'macro F1':m?.macroF1})
type StructuredRun=TabularExperiment|RegressionExperiment|NLPExperiment|ClusteringExperiment
export function structuredExperiment(r:StructuredRun,available:boolean,dataset?:TabularDataset):ExperimentView {
 const base:ExperimentView={id:r.id,algorithm:r.config.algorithm,status:r.status,startedAt:r.startedAt,durationMs:r.durationMs,snapshot:r.snapshot.id,compatibility:JSON.stringify([r.projectId,r.snapshot.datasetId,r.snapshot.datasetHash,r.snapshot.signature,r.snapshot.assignments]),config:{...r.config},metrics:{},bytes:r.modelBytes,available,saved:!!r.recordId,error:r.error}
 if('protocol' in r.snapshot.config){const row=r as ClusteringExperiment,e=row.evaluation;return {...base,metrics:{'fit inertia':row.convergence?.inertia,'held-out inertia':e?.partition==='evaluation'?e.inertia:undefined,silhouette:e?.silhouette.value},converged:row.convergence?.converged,clusterSizes:row.convergence?.sizes,history:row.convergence?.history.map(h=>({step:h.iteration,value:h.inertia})),historyLabel:'Fitting inertia (winning initialization)',selectionMetric:undefined}}
 if('targetTransform' in r.snapshot){const row=r as RegressionExperiment;return {...base,metrics:{MAE:row.validation?.mae,RMSE:row.validation?.rmse,'R²':row.validation?.r2},baseline:{MAE:row.validationBaseline?.mae,RMSE:row.validationBaseline?.rmse,'R²':row.validationBaseline?.r2},selectionMetric:'RMSE',direction:'min'}}
 const row=r as TabularExperiment|NLPExperiment,baseline='validationBaseline'in row?row.validationBaseline:undefined,labels='labels'in row.snapshot?row.snapshot.labels:row.snapshot.fitted.labels,target=dataset?.headers.indexOf(row.snapshot.config.target)??-1;
 const derived=dataset&&target>=0&&dataset.id===row.snapshot.datasetId&&dataset.hash===row.snapshot.datasetHash?majorityBaseline(row.snapshot.assignments.train.map(id=>labels.indexOf(dataset.rows[id][target].trim())),row.snapshot.assignments.validation.map(id=>labels.indexOf(dataset.rows[id][target].trim())),labels):undefined;
 return {...base,metrics:classificationMetrics(row.validation),baseline:baseline?classificationMetrics(baseline):derived,history:row.history?.map(h=>({step:h.iteration,value:h.loss})),historyLabel:'Training objective (optimizer iterations)',limitReached:'maxIterations'in row.config&&row.config.algorithm.includes('logistic')&&row.history?.length===row.config.maxIterations,selectionMetric:'macro F1',direction:'max'}
}
export function imageExperiment(r:TrainingRun,available:boolean,saved:boolean):ExperimentView {
 const s=r.snapshot,m=r.selectedMetrics;
 const labelFor=(id:string)=>s?.mapping.findIndex(m=>m.classId===s.samples.find(sample=>sample.id===id)?.classId)??-1,baseline=s?.mapping&&s.samples?majorityBaseline(s.split.assignments.train.map(labelFor),s.split.assignments.validation.map(labelFor),s.mapping.map(m=>m.name)):undefined;
 return {id:r.id,algorithm:'mobilenet-head',status:r.status,startedAt:r.startedAt,durationMs:r.durationMs,snapshot:r.snapshotId??'No snapshot',compatibility:s?JSON.stringify([r.projectId,s.datasetId,s.sourceSignature,s.split,s.mapping,s.backbone,s.preprocessingId]):'',config:{...r.config},metrics:{accuracy:m?.validationAccuracy,loss:m?.validationLoss},baseline,available,saved,error:r.error?.message,bestEpoch:r.checkpoint?.epoch,gap:m?m.accuracy-m.validationAccuracy:undefined,selectionMetric:'loss',direction:'min'}
}
