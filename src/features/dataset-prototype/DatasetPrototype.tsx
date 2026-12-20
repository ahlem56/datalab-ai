import {DatasetSections} from '../dataset-studio/DatasetSections'
import {ImageFolderImport} from '../dataset-studio/ImageFolderImport'
import {Distribution} from '../structured/DatasetExplorer'
import {navigateTo} from '../../app/navigation'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { preparedDatasetSession } from '../../ml/dataset/session'
import { trainingEngine } from '../../ml/training/trainer'
import { mlOperations } from '../../ml/operationCoordinator'
import { addClass, deleteClass, renameClass } from '../../ml/dataset/classes'
import { analyzeDataset } from '../../ml/dataset/datasetAnalyzer'
import { splitDataset } from '../../ml/dataset/datasetSplitter'
import { createLabelMapping } from '../../ml/dataset/labelEncoder'
import { validateLeakage } from '../../ml/dataset/datasetValidator'
import { isPreparationCurrent } from '../../ml/dataset/datasetBuilder'
import { imageWorkflow } from '../../ml/engines/registry'
import { operationContext } from '../../ml/core/lifecycle/operation'
import { importImages } from '../../ml/dataset/imageImporter'
import { sessionEmbeddingCache } from '../../ml/dataset/featureExtractor'
import { sourceSignature } from '../../ml/dataset/identity'
import { DEFAULT_SPLIT, PARTITIONS } from '../../ml/dataset/config'
import { getMemory } from '../../ml/runtime'
import type { DatasetClass, DatasetSplit, ImageSample, ImportSummary, PreparationProgress, PreparedDataset, SplitConfig } from '../../ml/dataset/types'
import { ClassEditor } from './components/ClassEditor'
import { SampleCard } from './components/SampleCard'
import './DatasetPrototype.css'
import { projectWorkspace } from '../../projects/workspace'

export function DatasetPrototype({section='dataset'}:{section?:string}) {
  const initial=projectWorkspace.getSnapshot().opened?.draft
  const [workspaceGeneration]=useState(()=>projectWorkspace.getSnapshot().generation)
  const [datasetId] = useState(() => initial?.datasetId??crypto.randomUUID())
  const [classes,setClasses] = useState<DatasetClass[]>(()=>[...initial?.classes??[]])
  const [samples,setSamples] = useState<ImageSample[]>(()=>[...initial?.samples??[]])
  const [className,setClassName] = useState('')
  const [target,setTarget] = useState('')
  const [selected,setSelected] = useState<Set<string>>(new Set())
  const [group,setGroup] = useState('')
  const [filter,setFilter] = useState('all')
  const [annotation,setAnnotation] = useState('all')
  const [search,setSearch]=useState('')
  const [page,setPage] = useState(0)
  const [config,setConfig] = useState<SplitConfig>(initial?.config??DEFAULT_SPLIT)
  const [split,setSplit] = useState<DatasetSplit|undefined>(initial?.split)
  const [prepared,setPrepared] = useState<PreparedDataset|undefined>(initial?.prepared)
  const [progress,setProgress] = useState<PreparationProgress>()
  const [summary,setSummary] = useState<ImportSummary>()
  const [importProgress,setImportProgress] = useState('')
  const [busy,setBusy] = useState(false)
  const [status,setStatus] = useState('Idle')
  const [error,setError] = useState('')
  const [elapsed,setElapsed] = useState(0)
  const controller = useRef<AbortController | undefined>(undefined)
  const operationStart = useRef(0)
  const mounted = useRef(false)
  const operation=useSyncExternalStore(mlOperations.subscribe,mlOperations.getSnapshot)
  const releaseOperation=useRef<(()=>void)|undefined>(undefined)
  useSyncExternalStore(trainingEngine.runs.subscribe,trainingEngine.runs.getSnapshot)
  const trainingBusy=trainingEngine.isActive
  useEffect(() => { const opened=projectWorkspace.getSnapshot().opened;preparedDatasetSession.publish({projectId:opened?.project.datasetId===datasetId?opened.project.id:undefined,prepared,classes,samples,splitConfig:config,busy});if(!busy)projectWorkspace.captureDataset({datasetId,classes,samples,config,split,prepared},workspaceGeneration) },[prepared,classes,samples,config,busy,datasetId,split,workspaceGeneration])
  useEffect(()=>projectWorkspace.registerCleanup(()=>{controller.current?.abort()}),[])
  useEffect(() => { mounted.current=true; return () => { mounted.current=false; controller.current?.abort() } },[])
  useEffect(() => {
    if (!busy) return
    const timer = window.setInterval(() => setElapsed(performance.now()-operationStart.current),500)
    return () => window.clearInterval(timer)
  },[busy])
  const analysis=analyzeDataset(classes,samples), stats=analysis.statistics
  const signature=sourceSignature(classes,samples)
  const splitCurrent=!!split && split.sourceSignature===signature && JSON.stringify(split.config)===JSON.stringify(config)
  const report=split && classes.length>=2 ? validateLeakage(samples,createLabelMapping(classes),split) : undefined
  const current=!!prepared && isPreparationCurrent(prepared,classes,samples) && JSON.stringify(prepared.snapshot.split.config)===JSON.stringify(config)
  const filtered=samples.filter((sample) => (!search||sample.filename.toLowerCase().includes(search.toLowerCase())) && (filter==='all' || sample.classId===filter) && (annotation==='all' || (annotation==='unlabeled' ? sample.classId===null : sample.classId!==null)))
  const pages=Math.max(1,Math.ceil(filtered.length/40)), visible=filtered.slice(Math.min(page,pages-1)*40,(Math.min(page,pages-1)+1)*40)
  const memory=getMemory()

  function attempt(action: () => void) { setError(''); try { action() } catch (cause) { setError(String(cause)) } }
  function begin() {
    if (controller.current || trainingEngine.isActive || mlOperations.getSnapshot()) return undefined
    releaseOperation.current=mlOperations.acquire('dataset preparation/import')
    const next=new AbortController(); controller.current=next
    operationStart.current=performance.now(); setElapsed(0); setBusy(true); setError('')
    return next
  }
  function end() { controller.current=undefined;releaseOperation.current?.();releaseOperation.current=undefined; if (mounted.current) { setBusy(false); setElapsed(performance.now()-operationStart.current) } }
  async function uploadBatches(batches:readonly {classId:string|null;files:readonly File[]}[],nextClasses:readonly DatasetClass[]=classes) {
    const control=begin();if(!control)return
    setStatus('Importing');setSummary(undefined)
    const next=[...samples],total=batches.reduce((n,b)=>n+b.files.length,0),aggregate:ImportSummary={selected:total,imported:0,rejected:0,reasons:[]};let processed=0
    try {
      projectWorkspace.setOperation('importing',workspaceGeneration);await projectWorkspace.flush()
      for(const batch of batches){const result=await importImages(batch.files,next.length,batch.classId,(done)=>{if(mounted.current)setImportProgress(`${processed+done} / ${total}`)},control.signal);next.push(...result.samples);aggregate.imported+=result.summary.imported;aggregate.rejected+=result.summary.rejected;aggregate.reasons.push(...result.summary.reasons);processed+=batch.files.length}
      if(mounted.current){const committedClasses=next.length>samples.length?[...nextClasses]:classes;setClasses(committedClasses);setSamples(next);setSummary(aggregate);projectWorkspace.captureDataset({datasetId,classes:committedClasses,samples:next,config,split,prepared},workspaceGeneration,true);await projectWorkspace.flush();setStatus(control.signal.aborted?'Import cancelled; accepted images retained':'Import finished')}
    } catch(cause){if(mounted.current){setError(String(cause));setStatus('Import failed')}}
    finally{projectWorkspace.setOperation(undefined,workspaceGeneration);await projectWorkspace.flush().catch(()=>{});end()}
  }
  async function upload(files:File[]){await uploadBatches([{files,classId:target||null}])}
  async function prepare() {
    if (!split || !splitCurrent) return
    const control=begin(); if (!control) return
    setStatus('Preparing'); setProgress(undefined)
    try {
      projectWorkspace.setOperation('preparing',workspaceGeneration);await projectWorkspace.flush()
      const result=await imageWorkflow.dataset.prepare({id:datasetId,classes,samples,split},{...operationContext(control.signal),operationRelease:releaseOperation.current,imageProgress: (next) => { if (mounted.current) setProgress(next) }})
      if (mounted.current) { setPrepared(result.image);projectWorkspace.captureDataset({datasetId,classes,samples,config,split,prepared:result.image},workspaceGeneration,true);await projectWorkspace.flush();setStatus('Prepared') }
    } catch (cause) { if (mounted.current) { setError(String(cause)); setStatus(control.signal.aborted ? 'Cancelled' : 'Preparation failed') } }
    finally { projectWorkspace.setOperation(undefined,workspaceGeneration);await projectWorkspace.flush().catch(()=>{});end() }
  }
  function update(id: string, changes: Partial<Pick<ImageSample,'classId'|'groupId'>>) { setSamples((previous) => previous.map((sample) => sample.id===id ? Object.freeze({ ...sample,...changes }) : sample)) }
  function batch(changes: Partial<Pick<ImageSample,'classId'|'groupId'>>) { setSamples((previous) => previous.map((sample) => selected.has(sample.id) ? Object.freeze({ ...sample,...changes }) : sample)) }
  return <main className="dataset-prototype">
    <header><p className="eyebrow">DATALAB AI / DATASET STUDIO</p><h1>Image Dataset Studio</h1><p>Validate, label, split and extract local image features. No classifier training.</p><p className="hint">{initial?'Local project: original files and committed annotations survive reload on this origin/profile.':'Temporary session: reload clears this dataset. Create/open My Projects for persistence.'} Images, labels and embeddings are never uploaded.</p></header>
    <DatasetSections active={section} busy={busy||trainingBusy} onSelect={key=>projectWorkspace.setTab(key)}/>
    <div className="dataset-summary" aria-label="Dataset summary">{[['Images',stats.total],['Classes',stats.classCount],['Labeled',stats.labeled],['Unlabeled / excluded',stats.unlabeled],['Duplicates',stats.duplicates],['Source bytes',samples.reduce((n,s)=>n+s.size,0)],['Preparation',current?'Ready':'Needs preparation']].map(([name,value])=><div key={name}><span>{name}</span><strong>{value}</strong></div>)}</div>
    {section==='overview'&&<section><h2>Understand your image dataset</h2><p>A class is a category you want to recognize. Add classes, import images, review quality, then create independent partitions and prepare. Unlabeled images are retained but excluded from supervised fitting. Prepared image features are reusable numeric descriptions; compatible cached features are reused.</p><Distribution title="Image class distribution" items={stats.perClass.map(c=>({label:c.name,count:c.count}))}/><p>{initial?`Dataset revision ${projectWorkspace.getSnapshot().opened?.project.datasetRevision}; source ${datasetId}.`:'Temporary source: create a project to preserve it.'}</p></section>}
    <p role="status">{status} · {(elapsed/1000).toFixed(1)} s</p>{error && <p role="alert">{error}</p>}
    {trainingBusy && <p role="status">Dataset edits are locked while training is active.</p>}
    <fieldset disabled={busy || trainingBusy || !!operation}>
      <section hidden={section!=='features'}><h2>A. Classes</h2><p className="hint">Define 2–5 classes. Preparation requires 30 unique valid labeled images per class; 100 recommended. Deleting a class keeps its images as unlabeled.</p>
        <form className="row" onSubmit={(event) => { event.preventDefault(); attempt(() => { setClasses(addClass(classes,className)); setClassName('') }) }}>
          <label>New class<input value={className} maxLength={60} onChange={(event) => setClassName(event.target.value)} /></label><button disabled={classes.length>=5}>Add class</button>
        </form>
        {classes.map((item) => <ClassEditor key={item.id} item={item} count={stats.perClass.find((entry) => entry.classId===item.id)?.count ?? 0} rename={(name) => attempt(() => setClasses(renameClass(classes,item.id,name)))} remove={() => attempt(() => { if(!window.confirm('Delete this class? Its original images remain unlabeled and can be reassigned.'))return;const next=deleteClass(classes,samples,item.id); setClasses(next.classes); setSamples(next.samples); if(target===item.id) setTarget(''); if(filter===item.id) setFilter('all') })} />)}
      </section>
      <section hidden={!['dataset','explorer'].includes(section)}><h2>B. Import and annotation</h2>
        <label>Import / batch target class<select value={target} onChange={(event) => setTarget(event.target.value)}><option value="">Unlabeled</option>{classes.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
        <ImageFolderImport classes={classes} onImport={uploadBatches}/><div className="drop-area" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); if(!busy && !trainingEngine.isActive) void upload(Array.from(event.dataTransfer.files)) }}>
          <label>Drop images here or choose files (JPG, PNG, WebP; 10 MB each; 500 images maximum)
            <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={(event) => { const files=Array.from(event.target.files ?? []); event.target.value=''; if(files.length) void upload(files) }} />
          </label>
        </div>
        <p aria-live="polite">Import progress: {importProgress || 'Not started'}</p>
        {summary && <details open><summary>{summary.selected} selected · {summary.imported} imported · {summary.rejected} rejected</summary><ul>{summary.reasons.map((item,index) => <li key={index}>{item.filename}: {item.reason}</li>)}</ul></details>}
        <div className="row"><label>Search image filename<input aria-label="Search image filename" value={search} onChange={e=>{setSearch(e.target.value);setPage(0)}}/></label><label>Filter class<select value={filter} onChange={(event) => { setFilter(event.target.value); setPage(0) }}><option value="all">All classes</option>{classes.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
          <label>Annotation<select value={annotation} onChange={(event) => { setAnnotation(event.target.value); setPage(0) }}><option value="all">All</option><option value="labeled">Labeled</option><option value="unlabeled">Unlabeled</option></select></label>
          <button onClick={() => setSelected(new Set(visible.map((sample) => sample.id)))}>Select page</button><button onClick={() => setSelected(new Set())}>Clear selection</button>
        </div>
        <div className="row"><span>{selected.size} selected</span><button disabled={!selected.size} onClick={()=>{if(window.confirm('Keep the selected images but mark them unlabeled, excluding them from preparation? Reassign a class to restore them.'))batch({classId:null})}}>Exclude selected images (unlabel)</button><button disabled={!selected.size} onClick={() => batch({ classId: target || null })}>Apply target class</button>
          <label>Shared group ID<input value={group} maxLength={80} onChange={(event) => setGroup(event.target.value)} /></label>
          <button disabled={!selected.size || !group.trim()} onClick={() => batch({ groupId: group.trim() })}>Assign group</button>
          <button disabled={!selected.size} onClick={() => setSamples((previous) => previous.map((sample) => selected.has(sample.id) ? Object.freeze({ ...sample, groupId: sample.id }) : sample))}>Reset to individual groups</button>
        </div><p className="hint">Give related object/session/burst images the same group ID, including across classes where relevant. Default individual groups do not prove real-world independence.</p>
        <div className="sample-grid">{visible.map((sample) => <SampleCard key={sample.id} duplicate={stats.duplicateSets.some(set=>set.sampleIds.includes(sample.id))} conflicting={stats.duplicateSets.some(set=>set.conflicting&&set.sampleIds.includes(sample.id))} sample={sample} classes={classes} selected={selected.has(sample.id)} toggle={() => setSelected((previous) => { const next=new Set(previous); if(next.has(sample.id)) next.delete(sample.id); else next.add(sample.id); return next })} update={(changes) => update(sample.id,changes)} remove={() => { if(!window.confirm('Remove this original image from the editable project? Existing model results remain unchanged.'))return;setSamples((previous) => previous.filter((item) => item.id!==sample.id)); setSelected((previous) => { const next=new Set(previous); next.delete(sample.id); return next }) }} />)}</div>
        <div className="row"><button disabled={page===0} onClick={() => setPage((value) => value-1)}>Previous</button><span>Page {Math.min(page,pages-1)+1} / {pages} · {filtered.length} matching images</span><button disabled={page>=pages-1} onClick={() => setPage((value) => value+1)}>Next</button></div>
      </section>
      <section hidden={section!=='quality'}><h2>C. Dataset quality</h2><p>{stats.total} total · {stats.valid} valid · {stats.labeled} labeled · {stats.unlabeled} unlabeled · {stats.duplicates} duplicate copies · {stats.conflictingDuplicates} conflicting duplicate sets</p>
        <p>Classes: {stats.classCount} · class sizes {stats.minClassSize}–{stats.maxClassSize} · imbalance ratio {Number.isFinite(stats.imbalanceRatio) ? stats.imbalanceRatio.toFixed(2) : '∞'}</p>
        <p>Resolution: width {stats.resolution.minWidth}–{stats.resolution.maxWidth}, height {stats.resolution.minHeight}–{stats.resolution.maxHeight} px · {stats.resolution.lowCount} below 224 px on a side</p>
        <table><thead><tr><th>Class</th><th>Images</th><th>Unique</th><th>Distribution</th><th>Independent components</th></tr></thead><tbody>{stats.perClass.map((item) => <tr key={item.classId}><td>{item.name}</td><td>{item.count}</td><td>{item.uniqueCount}</td><td>{item.percentage.toFixed(1)}%</td><td>{item.groups}</td></tr>)}</tbody></table>
        <p>Preparation eligibility: {analysis.valid ? 'Eligible; generate a valid split next' : 'Blocked'}</p>
        <ul>{analysis.issues.map((item,index) => <li key={index}><strong>{item.blocking ? 'Blocks preparation' : 'Advisory'}:</strong> {item.message}</li>)}</ul>
        {!!stats.duplicates && <details><summary>Review exact duplicates</summary>{stats.duplicateSets.map((item) => <p key={item.hash}>{item.conflicting ? 'Conflicting labels' : 'Duplicate'} · {item.hash.slice(0,16)}… · {item.sampleIds.map((id) => samples.find((sample) => sample.id===id)?.filename).join(', ')}</p>)}</details>}
      </section>
      <section hidden={section!=='preparation'}><h2>D. Reproducible split</h2><div className="row">{PARTITIONS.map((partition) => <label key={partition}>{partition} %<input type="number" min="1" max="98" step="1" value={config[partition]*100} onChange={(event) => setConfig({ ...config,[partition]: Number(event.target.value)/100 })} /></label>)}
        <label>Seed<input type="number" min="0" max="4294967295" step="1" value={config.seed} onChange={(event) => setConfig({ ...config,seed: Number(event.target.value) })} /></label></div>
        <button disabled={classes.length<2 || !samples.length} onClick={() => attempt(() => setSplit(splitDataset(classes,samples,config)))}>Generate split</button>
        <p>Split: {split ? splitCurrent ? 'Current and frozen' : 'Outdated; regenerate' : 'Not generated'}</p>
        {split && <table><thead><tr><th>Partition</th><th>Samples</th>{classes.map((item) => <th key={item.id}>{item.name}</th>)}</tr></thead><tbody>{PARTITIONS.map((partition) => <tr key={partition}><td>{partition}</td><td>{split.assignments[partition].length}</td>{classes.map((item) => <td key={item.id}>{samples.filter((sample) => sample.classId===item.id && split.assignments[partition].includes(sample.id)).length}</td>)}</tr>)}</tbody></table>}
        {report && <p>Leakage validation: {report.valid && splitCurrent ? 'Passed' : 'Invalid or outdated'}{report.errors.length ? ` · ${report.errors.join(' ')}` : ''}</p>}
        <p className="hint">Whole connected groups stay together. Ratios are targets; independence and class coverage take priority.</p>
      </section>
      <section hidden={section!=='preparation'}><h2>E. Feature preparation</h2><button className="primary prepare-action" disabled={!analysis.valid || !splitCurrent} onClick={() => void prepare()}>Prepare dataset</button>
        <button onClick={() => { sessionEmbeddingCache.clear(); setStatus('Embedding cache cleared') }}>Clear embedding cache</button>
        <p className="hint">Requires 30 unique valid labeled images per class and a current validated split.</p>
      </section>
    </fieldset>
    <section hidden={section!=='preparation'&&!busy} aria-live="polite"><h2>Preparation progress</h2><progress value={progress?.processed ?? 0} max={progress?.total || 1} /><p>{progress?.processed ?? 0} / {progress?.total ?? 0} processed · elapsed {(elapsed/1000).toFixed(1)} s · last image {progress?.imageMs.toFixed(1) ?? '—'} ms</p>
      <p>Cache hits / misses: {progress?.cacheHits ?? 0} / {progress?.cacheMisses ?? 0} · extracted {progress?.newlyExtracted ?? 0} · reused {progress?.reused ?? 0}</p>
      <p>Cache: {sessionEmbeddingCache.size} vectors / {sessionEmbeddingCache.byteLength.toLocaleString()} bytes · tensors {memory.numTensors} / {memory.numBytes.toLocaleString()} bytes {memory.unreliable ? '(approximate)' : ''}</p>
      <button disabled={!busy} onClick={() => { controller.current?.abort(); setStatus('Cancelling after the current safe step') }}>Cancel</button>
    </section>
    <section hidden={section!=='preparation'}><h2>F. Prepared dataset</h2>{prepared ? <>
      <p>Snapshot: <strong>{current ? 'Current' : 'Outdated — prepare a new snapshot before future training'}</strong> · {prepared.snapshot.preparedAt}</p>
      <p>{prepared.snapshot.mapping.length} classes · {prepared.snapshot.embeddingDimension} embedding dimensions · {prepared.durationMs.toFixed(1)} ms total</p>
      <p>Frozen labels: {prepared.snapshot.mapping.map((entry) => `${entry.name} → ${entry.index}`).join(' · ')}</p>
      <table><thead><tr><th>Partition</th><th>Feature shape</th><th>One-hot label shape</th></tr></thead><tbody>{PARTITIONS.map((partition) => { const data=prepared.partitions[partition]; return <tr key={partition}><td>{partition}</td><td>[{data.sampleCount}, {data.embeddingDimension}]</td><td>[{data.sampleCount}, {data.classCount}]</td></tr> })}</tbody></table>
      <p>First real feature values (training):</p><pre>{Array.from(prepared.partitions.train.features.slice(0,12),(value) => value.toFixed(6)).join(', ')}</pre>
      <p>Snapshot leakage check: {prepared.leakage.valid ? 'Passed' : 'Failed'} · readiness: {current ? 'Prepared for Phase 1C integration' : 'Blocked: outdated source/configuration'}</p>
      <p className="hint">The test partition must remain excluded from classifier fitting and hyperparameter selection.</p><button disabled={!current||busy} onClick={()=>{projectWorkspace.setTab('training');navigateTo({page:'workspace',step:'training'})}}>Continue to Training</button>
    </> : <p>No dataset prepared. Source images remain available after cancellation or failure.</p>}</section>
  </main>
}
