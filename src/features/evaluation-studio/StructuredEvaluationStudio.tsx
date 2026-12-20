import {useState,useSyncExternalStore} from 'react'
import {EvaluationStudio} from './EvaluationStudio'
import {sameEvaluationSource,structuredEvaluationView} from './adapters'
import {evaluationReadiness} from './model'
import type {EvaluationTask} from './model'
import {tabularWorkspace} from '../../projects/tabularWorkspace'
import {regressionWorkspace} from '../../projects/regressionWorkspace'
import {nlpWorkspace} from '../../projects/nlpWorkspace'
import {clusteringWorkspace} from '../../projects/clusteringWorkspace'
import {tabularEngine} from '../../ml/engines/tabular-classification/engine'
import {regressionEngine} from '../../ml/engines/regression/engine'
import {nlpEngine} from '../../ml/engines/text-classification/engine'
import {clusteringEngine} from '../../ml/engines/clustering/engine'
import {RegressionPlots} from '../regression/RegressionPlots'
import {ClusterCountPlots} from '../clustering/ClusteringPlots'
import {mlOperations} from '../../ml/operationCoordinator'
import type {ClusterAnalysis} from '../../ml/engines/clustering/types'
const adapters={
 'tabular-classification':{workspace:tabularWorkspace,engine:tabularEngine,evaluate:async(id:string)=>{const h=tabularEngine.registry.list().find(h=>h.id===id);if(h)await tabularWorkspace.evaluate(h)}},
 regression:{workspace:regressionWorkspace,engine:regressionEngine,evaluate:async(id:string)=>{const h=regressionEngine.registry.list().find(h=>h.id===id);if(h)await regressionWorkspace.evaluate(h)}},
 'text-classification':{workspace:nlpWorkspace,engine:nlpEngine,evaluate:async(id:string)=>{const h=nlpEngine.registry.list().find(h=>h.id===id);if(h)await nlpWorkspace.evaluate(h)}},
 clustering:{workspace:clusteringWorkspace,engine:clusteringEngine,evaluate:async(id:string)=>{const h=clusteringEngine.registry.list().find(h=>h.id===id);if(h)return clusteringWorkspace.analyze(h)}}
}
export function StructuredEvaluationStudio({task,modelId,onAnalysis}:{task:Exclude<EvaluationTask,'image-classification'>;modelId?:string;onAnalysis?:(analysis:ClusterAnalysis)=>void}){
 const a=adapters[task],w=a.workspace,e=a.engine;useSyncExternalStore(w.subscribe,w.getSnapshot as ()=>unknown);useSyncExternalStore(e.registry.subscribe,e.registry.getSnapshot as ()=>unknown);
 const op=useSyncExternalStore(e.operation.subscribe,e.operation.getSnapshot),global=useSyncExternalStore(mlOperations.subscribe,mlOperations.getSnapshot),[history,setHistory]=useState(''),[working,setWorking]=useState(false),[error,setError]=useState(''),s=w.getSnapshot(),opened=s.opened!,handles=e.registry.list(),handle=handles.find(h=>h.id===(modelId??e.registry.selectedId)),run=history?opened.experiments.find(r=>r.id===history):handle?.origin==='imported'?undefined:opened.experiments.find(r=>r.id===handle?.runId),view=run?structuredEvaluationView(task,run,opened.project.name,opened.dataset):undefined,busy=working||s.busy||!!global;
 if(view&&run&&task!=='clustering'&&opened.experiments.some(other=>other.id!==run.id&&other.snapshot.datasetHash===run.snapshot.datasetHash&&other.evaluation))view.exploratory=true;
 const reason=evaluationReadiness({model:!!handle&&(handle.origin==='imported'||handle.runId===run?.id),imported:handle?.origin==='imported',sourceMatches:!!run&&sameEvaluationSource(opened.dataset,run.snapshot),completed:run?.status==='completed',busy}),cancellable=task==='text-classification'||task==='clustering';
 async function evaluate(){setWorking(true);setError('');try{await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));const result=await a.evaluate(handle!.id);if(result)onAnalysis?.(result);await w.flush()}catch(cause){setError(String(cause))}finally{setWorking(false)}}
 const label=task==='tabular-classification'?'Evaluate reserved test':task==='regression'?'Evaluate regression test':task==='text-classification'?'Evaluate text test':'Analyze clusters';
 const navigate=(tab:string)=>{w.tab(tab);location.hash=`#/workspace/${tab}`};
 const selection=<><label>Evaluation model<select aria-label="Evaluation model" disabled={busy} value={history?'':handle?.id??''} onChange={event=>{setHistory('');if(event.target.value)e.registry.select(event.target.value)}}><option value="">Select a loaded model</option>{handles.map(h=><option key={h.id} value={h.id}>{h.algorithmId} · {h.runId.slice(0,8)}{h.origin==='imported'?' · imported':''}</option>)}</select></label><label>Stored evaluation history<select aria-label="Evaluation history" disabled={busy} value={history} onChange={event=>setHistory(event.target.value)}><option value="">Selected model</option>{opened.experiments.filter(r=>r.evaluation).map(r=><option key={r.id} value={r.id}>{r.config.algorithm} · {r.id.slice(0,8)} · {r.evaluation!.evaluatedAt}</option>)}</select></label><button disabled={busy} onClick={()=>navigate('saved')}>Open saved models</button></>;
 let visuals;
 if(task==='regression'&&run?.evaluation&&'residuals'in run.evaluation)visuals=<RegressionPlots evaluation={run.evaluation}/>;
 if(task==='clustering'&&view?.clustering)visuals=<><p>Cluster sizes describe the evaluated partition, not verified categories.</p><div className="evaluation-table"><table><thead><tr><th>Cluster ID</th><th>Evaluated observations</th></tr></thead><tbody>{view.clustering.clusterSizes.map((count,i)=><tr key={i}><td>{i}</td><td>{count}</td></tr>)}</tbody></table></div><button onClick={()=>navigate('visualization')}>Open selected-axis cluster scatter</button><button onClick={()=>navigate('profiles')}>Inspect cluster profiles</button><button onClick={()=>navigate('count')}>Explore K values</button>{run&&'countAnalysis'in run&&run.countAnalysis&&<ClusterCountPlots analysis={run.countAnalysis}/>}<p>Scatter uses selected transformed dimensions; K-Means fits all prepared dimensions. Stability is unavailable unless measured by the existing recorded starts/K exploration.</p></>;
 return <EvaluationStudio key={`${task}:${run?.id??handle?.id??'empty'}`} view={view} selection={selection} controls={<><button className="primary evaluation-run" disabled={!!reason} onClick={()=>void evaluate()}>{label}</button>{view&&<p>Stored completed results are displayed without recalculation. {task==='clustering'?'Analyze reconstructs profiles on demand.':'Evaluate reuses the existing cached result when compatible.'}</p>}{reason&&<p role="status">{reason}</p>}{busy&&<div role="status"><progress/><p>{cancellable?op.state:'evaluating (bounded synchronous service)'} · {op.progress?JSON.stringify(op.progress):'Validating / evaluating the frozen partition'} · {(op.durationMs/1000).toFixed(1)} s. No estimated completion time.</p>{cancellable?<button onClick={()=>e.operation.cancel()}>Cancel evaluation</button>:<p>This bounded synchronous evaluator does not support mid-fit cancellation.</p>}</div>}{error&&<p role="alert">{error}</p>}</>} visuals={visuals} modelAvailable={!!handle&&(!run||handle.runId===run.id)} onPlayground={()=>navigate('playground')} empty={handle?.origin==='imported'?'Imported model: prediction is available; original local evaluation data is required for a new evaluation. Historical model metadata remains available in Playground.':undefined}/>
}

