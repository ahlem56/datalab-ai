import {useState,useSyncExternalStore} from 'react'
import type {MLTask} from '../../ml/core/types/domain'
import type {TabularHandle,TabularPredictionInput} from '../../ml/engines/tabular-classification/types'
import type {RegressionHandle} from '../../ml/engines/regression/types'
import type {NLPHandle} from '../../ml/engines/text-classification/types'
import type {ClusteringHandle} from '../../ml/engines/clustering/types'
import {tabularEngine} from '../../ml/engines/tabular-classification/engine'
import {regressionEngine} from '../../ml/engines/regression/engine'
import {nlpEngine} from '../../ml/engines/text-classification/engine'
import {clusteringEngine} from '../../ml/engines/clustering/engine'
import {tabularWorkspace} from '../../projects/tabularWorkspace'
import {regressionWorkspace} from '../../projects/regressionWorkspace'
import {nlpWorkspace} from '../../projects/nlpWorkspace'
import {clusteringWorkspace} from '../../projects/clusteringWorkspace'
import {mlOperations} from '../../ml/operationCoordinator'
import {StructuredInputForm} from '../structured/StructuredInputForm'
import {BatchPredictions} from './BatchPredictions'
import {PredictionHistoryPanel} from './PredictionHistory'
import {PredictionResult} from './PredictionResult'
import {predictionHistory} from './model'
import type {PredictionOutput} from './model'
import './playground.css'
const engines={'tabular-classification':tabularEngine,regression:regressionEngine,'text-classification':nlpEngine,clustering:clusteringEngine};
export function StructuredPlayground({task}:{task:Exclude<MLTask,'image-classification'>}){
 const engine=engines[task];useSyncExternalStore(engine.registry.subscribe,engine.registry.getSnapshot as ()=>unknown);const operation=useSyncExternalStore(mlOperations.subscribe,mlOperations.getSnapshot),[text,setText]=useState(''),[storedResult,setResult]=useState<{modelId:string;output:PredictionOutput}>(),[error,setError]=useState(''),[busy,setBusy]=useState(false),handles=engine.registry.list(),handle=handles.find(h=>h.id===engine.registry.selectedId)??handles.at(-1);
 const result=storedResult?.modelId===handle?.id?storedResult?.output:undefined;
 const lease=handle?engine.registry.acquire(handle.id):undefined,model=lease?.model;lease?.release();
 async function predict(input:TabularPredictionInput):Promise<PredictionOutput>{if(!handle)throw Error('Load a model first.');
  if(task==='regression'){const r=await regressionWorkspace.predict(handle as RegressionHandle,input);if(!Number.isFinite(r.value))throw Error('Non-finite estimate rejected.');return {raw:r,label:`Estimated ${'target'in model!?model!.target.name:'target'}`,value:r.value,unit:r.unit,durationMs:r.durationMs,warnings:r.warnings}}
  if(task==='clustering'){const r=await clusteringWorkspace.predict(handle as ClusteringHandle,input);return {raw:r,label:`Cluster ${r.cluster}: ${r.name}`,distance:r.distance,distances:r.distances,durationMs:r.durationMs,warnings:r.warnings}}
  if(task==='text-classification'){const r=await nlpWorkspace.predict(handle as NLPHandle,{text:String(input.text??'')});const labels=model&&'labels'in model.fitted?model.fitted.labels:[];return {raw:r,label:r.label,scores:r.scores.map((value,i)=>({label:labels[i]??String(i),value})),durationMs:r.durationMs,warnings:[`Vocabulary coverage ${(r.coverage*100).toFixed(1)}%; ${r.unknown} unknown terms. No general-language understanding is claimed.`]}}
  const r=await tabularWorkspace.predict(handle as TabularHandle,input),labels=model&&'labels'in model.fitted?model.fitted.labels:[];return {raw:r,label:r.label,scores:r.scores.map((value,i)=>({label:labels[i]??String(i),value})),durationMs:r.durationMs,warnings:r.warnings}
 }
 const fitted=model&&'columns'in model.fitted?model.fitted:undefined,features=fitted?.columns.map(c=>c.name)??['text'];
 async function single(input:TabularPredictionInput){setBusy(true);setError('');try{const value=await predict(input);setResult({modelId:handle!.id,output:value});predictionHistory.add(task,handle!.id,value);return value.raw}finally{setBusy(false)}}
 return <div className="model-playground" data-testid="model-playground"><header><p className="eyebrow">DATALAB AI / MODEL PLAYGROUND</p><h2>Try new data</h2><p>Use a trained or imported model independently of the current dataset. Inputs always use its frozen preprocessing.</p></header><nav aria-label="Playground sections">{['Model Selection','Input Data','Prediction Results','Batch Predictions','Prediction History','Model Information'].map((name,i)=><a key={name} href={`#playground-${i}`} onClick={e=>{e.preventDefault();document.getElementById(`playground-${i}`)?.scrollIntoView({behavior:'smooth'})}}>{name}</a>)}</nav><section id="playground-0"><h3>Model Selection</h3><label>Loaded model<select aria-label="Playground model" disabled={busy||!!operation} value={handle?.id??''} onChange={e=>{if(e.target.value)engine.registry.select(e.target.value);setResult(undefined);setError('')}}><option value="">Select a model</option>{handles.map(h=><option key={h.id} value={h.id}>{h.algorithmId} · {h.runId.slice(0,8)} · {h.origin??'trained'}</option>)}</select></label><a className="ui-button secondary" href="#/library">Open Model Library</a>{!handle&&<p>Train a model or import/restore a compatible ZIP. Original datasets and evaluation are not required for standalone prediction.</p>}</section>
 {handle&&<button disabled={busy||!!operation} onClick={()=>{try{engine.registry.remove(handle.id)}catch(cause){setError(String(cause))}}}>Unload selected model</button>}<section id="playground-1"><h3>Input Data</h3>{handle&&fitted?<StructuredInputForm key={handle.id} fitted={fitted} onPredict={single} buttonLabel="Predict structured input" resultLabel={task==='regression'?'Regression prediction':task==='clustering'?'Cluster prediction':'Tabular prediction'}/>:task==='text-classification'&&handle?<form onSubmit={e=>{e.preventDefault();void single({text}).catch(cause=>setError(String(cause)))}}><label>New text<textarea aria-label="Prediction text" maxLength={10000} value={text} disabled={busy} onChange={e=>setText(e.target.value)}/></label><p>{text.length}/10,000 characters. The model predicts learned categories using its original tokenizer and vocabulary; it does not generate or understand text like an LLM.</p><button disabled={busy||!!operation||!text.trim()}>Classify text</button><details data-expert><summary>Technical prediction details</summary><pre aria-label="Text prediction">{JSON.stringify(result?.raw,null,2)}</pre></details></form>:<p>Load a model to see its expected inputs.</p>}{error&&<p role="alert">{error}</p>}</section>
 <div id="playground-2"><PredictionResult key={handle?.id} task={task} result={result}/></div>{handle&&<div id="playground-3"><BatchPredictions key={handle.id} task={task} modelId={handle.id} features={features} disabled={busy||!!operation} predict={input=>predict(input as Record<string,string>)}/></div>}<div id="playground-4"><PredictionHistoryPanel modelId={handle?.id}/></div><section id="playground-5"><h3>Model Information</h3>{handle&&model?<><p>Task {task} · algorithm {handle.algorithmId} · experiment {handle.runId} · snapshot {handle.snapshotId}.</p><details data-expert><summary>Expected inputs, configuration and historical metrics</summary><pre>{JSON.stringify({features,preprocessing:handle.preprocessing,configuration:model.config,validation:'validation'in model?model.validation:undefined,evaluation:model.evaluation,target:'target'in model?model.target:undefined},null,2)}</pre></details><p>Historical metrics refer to the model’s original evaluation protocol; new predictions do not establish correctness.</p></>:<p>No model selected.</p>}</section></div>
}
