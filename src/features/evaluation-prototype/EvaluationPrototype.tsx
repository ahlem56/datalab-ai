import {ImageEvaluationDashboard} from '../evaluation-studio/ImageEvaluationDashboard'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { modelRegistry } from '../../ml/training/modelRegistry'
import { mlOperations } from '../../ml/operationCoordinator'
import { evaluator } from '../../ml/evaluation/evaluator'
import { evaluationRegistry } from '../../ml/evaluation/evaluationRegistry'
import { filterExamples } from '../../ml/evaluation/errorAnalyzer'
import { ModelSelector } from '../shared/ModelSelector'
import { BlobPreview } from '../shared/BlobPreview'
import { imageWorkflow } from '../../ml/engines/registry'
import './EvaluationPrototype.css'
const percent=(value:number)=>`${(value*100).toFixed(1)}%`
export function EvaluationPrototype({active}:{active:boolean}){
  useSyncExternalStore(modelRegistry.subscribe,modelRegistry.getSnapshot)
  useSyncExternalStore(evaluationRegistry.subscribe,evaluationRegistry.getSnapshot)
  const operation=useSyncExternalStore(mlOperations.subscribe,mlOperations.getSnapshot),progress=useSyncExternalStore(evaluator.subscribe,evaluator.getSnapshot)
  const [selected,setSelected]=useState(''),[historyId,setHistoryId]=useState(''),[error,setError]=useState('')
  const [batchSize,setBatchSize]=useState(16),[normalized,setNormalized]=useState(false),[actual,setActual]=useState<number|null>(null),[predicted,setPredicted]=useState<number|null>(null),[cell,setCell]=useState(false),[sort,setSort]=useState<'high'|'uncertain'>('high')
  const mounted=useRef(false)
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;evaluator.cancel()}},[])
  const artifacts=modelRegistry.list(),modelId=artifacts.some(item=>item.id===selected)?selected:modelRegistry.selectedId ?? artifacts[0]?.id ?? ''
  const records=evaluationRegistry.list(),result=records.find(item=>item.id===historyId) ?? [...records].reverse().find(item=>item.modelId===modelId)
  const original=modelRegistry.resolveDataset(modelId),snapshot=original?.prepared?.snapshot,artifact=artifacts.find(item=>item.id===modelId)
  useEffect(()=>{if(!active)evaluator.cancel();return()=>evaluator.cancel()},[active])
  const examples=result?filterExamples(cell?result.predictions:result.errors,actual,predicted,sort):[]
  async function evaluate(){setError('');try{const next=await imageWorkflow.evaluateModel(modelId,{batchSize,warmupBatches:1});if(mounted.current){setHistoryId(next.id);setActual(null);setPredicted(null);setCell(false)}}catch(cause){if(mounted.current)setError(String(cause))}}
  const snapshotMatches=!!snapshot&&`${snapshot.datasetId}@${snapshot.preparedAt}`===artifact?.snapshotId
  return <main className="evaluation-prototype">
    <ImageEvaluationDashboard result={result} modelId={modelId} selection={<><ModelSelector value={modelId} disabled={!!operation} onChange={id=>{setSelected(id);modelRegistry.select(id);setHistoryId('')}}/><label>Stored evaluation history<select aria-label="Evaluation history" value={historyId} disabled={!!operation} onChange={e=>setHistoryId(e.target.value)}><option value="">Selected model</option>{records.map(r=><option key={r.id} value={r.id}>{r.runId.slice(0,8)} · {r.evaluatedAt}</option>)}</select></label></>} controls={<><p>{snapshotMatches?'Original frozen test snapshot is available.':'Original test snapshot unavailable. Restore the originating model/project; current unrelated data cannot be substituted.'}</p><details><summary>Evaluation batch settings</summary><label>Evaluation batch size<input type="number" min="1" max="64" value={batchSize} disabled={!!operation} onChange={e=>setBatchSize(Number(e.target.value))}/></label></details><button disabled={!modelId||!snapshotMatches||!!operation} onClick={()=>void evaluate()}>Evaluate model</button><button disabled={operation!=='evaluation'} onClick={()=>evaluator.cancel()}>Cancel evaluation</button><progress max={progress.total||1} value={progress.processed}/><p role="status">{progress.status} · {progress.processed}/{progress.total} · {progress.elapsedMs.toFixed(1)} ms {progress.reused?'· stored result reused':''}</p>{(error||progress.error)&&<p role="alert">{error||progress.error}</p>}</>} onPlayground={()=>{location.hash='#/workspace/inference'}}/>
<details className="technical-details"><summary>Existing image diagnostics and detailed tools</summary>    <header><p className="eyebrow">DATALAB AI / PHASE 1D</p><h1>Model evaluation</h1><p>Evaluate the selected validation checkpoint on its original independent test partition.</p></header>
    <section><h2>A. Model selection</h2><ModelSelector value={modelId} disabled={!!operation} onChange={id=>{setSelected(id);modelRegistry.select(id);setHistoryId('');setActual(null);setPredicted(null);setCell(false)}} />{artifact?.origin&&<details><summary>Saved historical evaluation aggregates</summary><p>These are historical results, not a new evaluation on this browser. Original test data is unavailable.</p><pre>{JSON.stringify(modelRegistry.resolveMetadata(modelId)?.evaluations??[],null,2)}</pre></details>}</section>
    <section><h2>B. Original test dataset</h2>{snapshotMatches&&snapshot ? <><p>Snapshot {artifact!.snapshotId}</p><p>Test features [{snapshot.split.assignments.test.length}, {snapshot.embeddingDimension}] · integer labels [{snapshot.split.assignments.test.length}] · one-hot layout if generated [{snapshot.split.assignments.test.length}, {snapshot.mapping.length}] · metadata leakage {original?.prepared?.leakage.valid?'passed':'failed'}</p><p>Distribution: {snapshot.mapping.map(entry=>`${entry.name}: ${snapshot.samples.filter(sample=>sample.classId===entry.classId&&snapshot.split.assignments.test.includes(sample.id)).length}`).join(' · ')}</p></> : <p>Original test snapshot unavailable. Inference remains possible, but a different current dataset cannot be substituted.</p>}
      <p className="hint">Select a model using validation information before evaluating. Test-informed improvements require new unseen data for a later final benchmark. Repeated use by different models is exploratory.</p>
    </section>
    <section aria-live="polite"><h2>C. Evaluation controls</h2><label>Evaluation batch size<input type="number" min="1" max="64" value={batchSize} disabled={!!operation} onChange={event=>setBatchSize(Number(event.target.value))} /></label>
      <button disabled={!modelId||!snapshotMatches||!!operation} onClick={()=>void evaluate()}>Evaluate model</button><button disabled={operation!=='evaluation'} onClick={()=>evaluator.cancel()}>Cancel evaluation</button>
      <progress max={progress.total||1} value={progress.processed} /><p>Status {progress.status} · {progress.processed} / {progress.total} · {progress.elapsedMs.toFixed(1)} ms {progress.reused?'· stored result reused':''}</p>{(error||progress.error)&&<p role="alert">{error||progress.error}</p>}
    </section>
    {result&&<>
      <section><h2>D. Overall test performance</h2><p>Record {result.id} · model {result.modelId} · snapshot {result.snapshotId} · {result.evaluatedAt}</p>
        <p>{result.mode==='final-held-out'?'Final held-out evaluation when first recorded':'Exploratory evaluation'}{evaluationRegistry.isNowExploratory(result)?' · This test data has now been consulted by other models; do not treat it as an untouched model-selection benchmark.':''}</p>
        <p>Accuracy {percent(result.report.metrics.accuracy)} · loss {result.report.metrics.loss.toFixed(6)} · correct {result.report.metrics.correct} · incorrect {result.report.metrics.incorrect} / {result.report.metrics.total}</p>
        <p>Macro precision {percent(result.report.metrics.macroPrecision)} · recall {percent(result.report.metrics.macroRecall)} · F1 {percent(result.report.metrics.macroF1)} · weighted F1 {percent(result.report.metrics.weightedF1)}</p>
        <p>Duration {result.durationMs.toFixed(1)} ms · {result.backend} · {result.headTiming.totalMs.toFixed(1)} ms head computation/read total · {result.headTiming.amortizedMsPerSample.toFixed(2)} ms amortized per sample</p><p className="hint">{result.headTiming.scope}. {result.headTiming.warmupBatches} warm-up batches excluded. Tensors {result.memoryBefore.tensors} → {result.memoryAfter.tensors}.</p>
        <ul>{result.report.metrics.warnings.map(warning=><li key={warning}>{warning}</li>)}</ul>
      </section>
      <section><h2>E. Classification report</h2><table><thead><tr><th>Class</th><th>TP</th><th>FP</th><th>FN</th><th>Precision</th><th>Recall</th><th>F1</th><th>Support</th></tr></thead><tbody>{result.report.metrics.perClass.map(entry=><tr key={entry.classId}><th>{entry.name}</th><td>{entry.truePositives}</td><td>{entry.falsePositives}</td><td>{entry.falseNegatives}</td><td>{percent(entry.precision)}</td><td>{percent(entry.recall)}</td><td>{percent(entry.f1)}</td><td>{entry.support}</td></tr>)}</tbody></table></section>
      <section><h2>F. Confusion matrix</h2><label><input type="checkbox" checked={normalized} onChange={event=>setNormalized(event.target.checked)} /> Row-normalized percentages</label><table><caption>Rows: actual class. Columns: predicted class. Select a cell to inspect samples.</caption><thead><tr><th>Actual ↓ / predicted →</th>{result.mapping.map(entry=><th key={entry.classId}>{entry.name}</th>)}</tr></thead><tbody>{result.matrix.counts.map((row,a)=><tr key={a}><th>{result.mapping[a].name}</th>{row.map((count,p)=><td key={p}><button aria-label={`Actual ${result.mapping[a].name}, predicted ${result.mapping[p].name}, ${count} samples`} onClick={()=>{setActual(a);setPredicted(p);setCell(true)}}>{normalized?percent(result.matrix.normalized[a][p]):count}</button></td>)}</tr>)}</tbody></table></section>
      <section><h2>G. Test examples and errors</h2><div className="diagnostic-row">
        <label>Actual class<select value={actual ?? ''} onChange={event=>setActual(event.target.value===''?null:Number(event.target.value))}><option value="">All</option>{result.mapping.map(entry=><option key={entry.classId} value={entry.index}>{entry.name}</option>)}</select></label>
        <label>Predicted class<select value={predicted ?? ''} onChange={event=>setPredicted(event.target.value===''?null:Number(event.target.value))}><option value="">All</option>{result.mapping.map(entry=><option key={entry.classId} value={entry.index}>{entry.name}</option>)}</select></label>
        <label>Sort<select value={sort} onChange={event=>setSort(event.target.value as 'high'|'uncertain')}><option value="high">Highest score first</option><option value="uncertain">Smallest margin first</option></select></label><button onClick={()=>{setCell(false);setActual(null);setPredicted(null)}}>Show all errors</button>
      </div><p>{examples.length} matching {cell?'cell samples':'errors'}; showing at most 40. Labels are never changed automatically.</p>
        <div className="example-grid">{examples.slice(0,40).map(sample=>{const blob=modelRegistry.resolveDataset(result.modelId)?.samples.find(item=>item.id===sample.sampleId)?.preview;return <article key={sample.sampleId}>{blob?<BlobPreview blob={blob} alt={sample.filename} />:<p>Original preview unavailable.</p>}<p>{sample.filename} · {sample.sampleId}</p><p>Actual {result.mapping[sample.actual].name} → predicted {result.mapping[sample.predicted].name}</p><p>Predicted score {percent(sample.predictedScore)} · actual-class score {percent(sample.actualScore)} · margin {sample.margin.toFixed(4)}</p><small>{sample.scores.map((score,index)=>`${result.mapping[index].name}: ${percent(score)}`).join(' · ')}</small></article>})}</div>
      </section>
      <section><h2>H. Possible improvements</h2><ul>{result.recommendations.map(item=><li key={item.code}>{item.message}</li>)}</ul></section>
    </>}
</details>
    <section><h2>I. Evaluation history</h2><p>Up to 20 completed records are retained. Consultation tracking remains for up to 50 test manifests, including evicted records.</p>{records.map(item=><p key={item.id}><button onClick={()=>{setHistoryId(item.id);setActual(null);setPredicted(null);setCell(false)}}>{item.id.slice(0,8)} · run {item.runId.slice(0,8)} · {item.mode} · {percent(item.report.metrics.accuracy)}</button> · {item.evaluatedAt}</p>)}</section>
  </main>
}
