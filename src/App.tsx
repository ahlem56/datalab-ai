import {getRuntimeState,initializeTensorFlow} from './ml/runtime'
import './features/dataset-studio/dataset-studio.css'
import {isPreparationCurrent} from './ml/dataset/datasetBuilder'
import {modelRegistry} from './ml/training/modelRegistry'
import {useEffect,useState,useSyncExternalStore} from 'react'
import {AppLayout} from './app/AppLayout'
import {useNavigation} from './app/useNavigation'
import {navigateTo} from './app/navigation'
import {taskPresentation} from './app/taskPresentation'
import {Alert,Badge,Button,EmptyState,Progress} from './components/ui'
import {Landing} from './features/platform/Landing'
import {ModelLibrary} from './features/platform/ModelLibrary'
import {Settings} from './features/platform/Settings'
import {WorkflowNav} from './features/structured/WorkflowNav'
import {ClusteringStudio} from './features/clustering/ClusteringStudio'
import {NLPStudio} from './features/nlp/NLPStudio'
import {RegressionStudio} from './features/regression/RegressionStudio'
import {TabularStudio} from './features/tabular/TabularStudio'
import {MLPrototype} from './features/ml-prototype/MLPrototype'
import {DatasetPrototype} from './features/dataset-prototype/DatasetPrototype'
import {TrainingPrototype} from './features/training-prototype/TrainingPrototype'
import {EvaluationPrototype} from './features/evaluation-prototype/EvaluationPrototype'
import {InferencePrototype} from './features/inference-prototype/InferencePrototype'
import {SavedModels} from './features/persistence-prototype/SavedModels'
import {BenchmarkPrototype} from './features/benchmark-prototype/BenchmarkPrototype'
import {ProjectTypeSelector} from './features/project-type-prototype/ProjectTypeSelector'
import {MyProjects} from './features/projects/MyProjects'
import {projectWorkspace} from './projects/workspace'
import {tabularWorkspace} from './projects/tabularWorkspace'
import {regressionWorkspace} from './projects/regressionWorkspace'
import {nlpWorkspace} from './projects/nlpWorkspace'
import {clusteringWorkspace} from './projects/clusteringWorkspace'
import './app/platform.css'
const imageTabs=[['overview','Overview'],['dataset','Import & prepare images'],['explorer','Data Preview'],['quality','Data Quality'],['features','Labels and Features'],['preparation','Preparation'],['training','Model training'],['evaluation','Model evaluation'],['inference','Model Playground'],['saved','Saved Models / Export'],['ml','ML foundation'],['benchmark','Benchmark']]
const statuses:Record<string,string>={saved:'Saved locally',saving:'Saving changes...',unsaved:'Changes waiting to save',failed:'Save needs attention',quota:'Storage full - export a backup',conflict:'Another tab changed this project'}
export default function App(){
 useSyncExternalStore(modelRegistry.subscribe,modelRegistry.getSnapshot)
 const [imageReady,setImageReady]=useState(()=>getRuntimeState().status==='ready'),[imageError,setImageError]=useState('')
 const route=useNavigation(),workspace=useSyncExternalStore(projectWorkspace.subscribe,projectWorkspace.getSnapshot)
 const structured=workspace.tabular??workspace.regression??workspace.nlp??workspace.clustering
 const activeProject=workspace.opened?.project??structured?.project
 useEffect(()=>{if(!workspace.ready||structured)return;let active=true;void initializeTensorFlow().then(()=>{if(active)setImageReady(true)}).catch(e=>{if(active)setImageError(String(e))});return()=>{active=false}},[workspace.ready,structured])
 const tab=structured?.state.tab??workspace.opened?.workspace.tab??(imageTabs.some(([key])=>key===route.step)?route.step!:'dataset')
 useEffect(()=>{void projectWorkspace.bootstrap().catch(()=>{})},[])
 useEffect(()=>{
  if(!workspace.ready||route.page!=='workspace'||!route.step)return
  const key=route.step,state=projectWorkspace.getSnapshot()
  if(state.clustering){if(!['preprocessing','vocabulary','errors','residuals','inference','ml'].includes(key))clusteringWorkspace.tab(key)}
  else if(state.nlp){if(!['count','residuals','visualization','profiles','inference','ml'].includes(key))nlpWorkspace.tab(key)}
  else if(state.regression){if(!['preprocessing','vocabulary','count','errors','visualization','profiles','inference','ml'].includes(key))regressionWorkspace.tab(key)}
  else if(state.tabular){if(!['preprocessing','vocabulary','count','errors','residuals','visualization','profiles','inference','ml'].includes(key))tabularWorkspace.tab(key)}
  else if(imageTabs.some(([step])=>step===key))projectWorkspace.setTab(key)
 },[route.page,route.step,workspace.ready,activeProject?.id])
 const warnings=workspace.opened?.warnings??structured?.warnings??[]
 const hasData=!!(workspace.opened?.draft.samples.length||structured?.dataset?.rows.length)
 const draft=workspace.opened?.draft
 const prepared=!!(draft?.prepared?isPreparationCurrent(draft.prepared,draft.classes,draft.samples)&&JSON.stringify(draft.prepared.snapshot.split.config)===JSON.stringify(draft.config):structured?.state.snapshot)
 const experiments=workspace.opened?.experiments??structured?.experiments??[]
 const evaluated=!!(workspace.opened?.evaluations.length||structured?.experiments.some(run=>'evaluation'in run&&run.evaluation))
 const progress=[hasData,prepared,experiments.length>0,evaluated].filter(Boolean).length
 const visible=route.page==='workspace'
 return <AppLayout route={route} projectName={activeProject?.name}>
 {!workspace.ready?<main><Alert>Restoring your local workspace...</Alert></main>:<>
  <div hidden={route.page!=='home'}><Landing/></div>
  <div hidden={route.page!=='projects'}><MyProjects onOpen={()=>navigateTo({page:'workspace'})}/></div>
  {route.page==='library'&&<ModelLibrary/>}{route.page==='settings'&&<Settings/>}
  <div hidden={route.page!=='engines'}><ProjectTypeSelector onOpen={()=>navigateTo({page:'projects'})}/></div>
  <div hidden={!visible} className="project-workspace">
   <div className="workspace-heading"><div><Badge>{activeProject?taskPresentation[activeProject.task].name:'Temporary image session'}</Badge><h1>{activeProject?.name??'Image workspace'}</h1></div><a href="#/projects" className="ui-button secondary">Switch project</a></div>
   <aside className="project-status" aria-live="polite" aria-busy={workspace.loading}><strong>{workspace.loading?'Restoring project...':statuses[workspace.save.status]??workspace.save.status}</strong>{activeProject&&<Button variant="secondary" disabled={workspace.loading} onClick={()=>void projectWorkspace.flush().catch(()=>{})}>Save now / retry</Button>}{workspace.save.status==='conflict'&&activeProject&&<Button variant="secondary" onClick={()=>{if(window.confirm('Discard unsaved local edits and reload the committed project?'))void projectWorkspace.open(activeProject.id,true).catch(()=>{})}}>Reload committed project</Button>}<small>Projects stay in this browser. Save a model ZIP for a separate model backup.</small></aside>
   {(workspace.error||workspace.save.error)&&<Alert tone="error">{workspace.error||workspace.save.error} Keep this tab open and retry saving or export your model.</Alert>}
   {warnings.map(message=><Alert key={message}>{message}</Alert>)}
   <details className="workspace-milestones"><summary>Project status and recorded milestones</summary><Progress value={progress} max={4} label={`${progress} of 4 milestones recorded: data, preparation, experiment, evaluation`}/>
   <p className="prerequisite-note">{!hasData?'Start by importing your data.':!prepared?'Next prerequisite: select your inputs and prepare the dataset before training.':!experiments.length?'Dataset prepared. You can now train with the recommended defaults.':!evaluated?'An experiment is recorded. Check its status and evaluate a completed model.':'Evaluation recorded. Review its metrics before trying predictions or exporting.'} Predictions and exports require a trained or restored model.</p></details>
   {!activeProject&&<EmptyState title="Start with a persistent project" action={<a className="ui-button primary" href="#/projects">Create or open a project</a>}>The image tools below also support a temporary session. Create a project to retain your original data and workspace.</EmptyState>}
   {workspace.clustering?<div key={workspace.generation}><fieldset disabled={workspace.loading}><ClusteringStudio/></fieldset></div>:workspace.nlp?<div key={workspace.generation}><fieldset disabled={workspace.loading}><NLPStudio/></fieldset></div>:workspace.regression?<div key={workspace.generation}><fieldset disabled={workspace.loading}><RegressionStudio/></fieldset></div>:workspace.tabular?<div key={workspace.generation}><fieldset disabled={workspace.loading}><TabularStudio/></fieldset></div>:!imageReady?<Alert tone={imageError?'error':'info'}>{imageError||'Initializing the local image runtime. Other project types remain available.'}</Alert>:<div key={workspace.generation}>
    <WorkflowNav tabs={imageTabs} active={tab} onSelect={key=>{projectWorkspace.setTab(key);navigateTo({page:'workspace',step:key})}} busy={workspace.loading} hasData={hasData} evaluated={evaluated} modelReady={modelRegistry.list().length>0} prepared={prepared} loadedModels={modelRegistry.list().length}/>
    <fieldset disabled={workspace.loading}><div hidden={!['overview','dataset','explorer','quality','features','preparation'].includes(tab)}><DatasetPrototype section={tab}/></div><div hidden={tab!=='ml'}><MLPrototype/></div><div hidden={tab!=='training'}><TrainingPrototype/></div><div hidden={tab!=='evaluation'}><EvaluationPrototype active={visible&&tab==='evaluation'}/></div><div hidden={tab!=='inference'}><InferencePrototype active={visible&&tab==='inference'}/></div><div hidden={tab!=='saved'}><SavedModels/></div><div hidden={tab!=='benchmark'}><BenchmarkPrototype active={visible&&tab==='benchmark'}/></div></fieldset>
   </div>}
  </div>
 </>}
 </AppLayout>
}
