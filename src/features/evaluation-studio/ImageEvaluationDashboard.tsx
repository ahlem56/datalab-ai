import type {ReactNode} from 'react'
import {useSyncExternalStore} from 'react'
import {EvaluationStudio} from './EvaluationStudio'
import {imageEvaluationView} from './adapters'
import {projectWorkspace} from '../../projects/workspace'
import {trainingEngine} from '../../ml/training/trainer'
import {modelRegistry} from '../../ml/training/modelRegistry'
import {evaluationRegistry} from '../../ml/evaluation/evaluationRegistry'
import type {EvaluationResult} from '../../ml/evaluation/types'
export function ImageEvaluationDashboard({result,modelId,selection,controls,onPlayground}:{result?:EvaluationResult;modelId:string;selection:ReactNode;controls:ReactNode;onPlayground:()=>void}){
 const workspace=useSyncExternalStore(projectWorkspace.subscribe,projectWorkspace.getSnapshot),runs=useSyncExternalStore(trainingEngine.runs.subscribe,trainingEngine.runs.getSnapshot);
 const run=runs.find(r=>r.id===result?.runId)??workspace.opened?.experiments.find(r=>r.runId===result?.runId)?.run,selectedArtifact=modelRegistry.list().find(a=>a.id===modelId),source=result?(modelRegistry.resolveDataset(result.modelId)??(selectedArtifact?.runId===result.runId&&selectedArtifact.snapshotId===result.snapshotId?modelRegistry.resolveDataset(modelId):undefined)):undefined;
 const view=result?imageEvaluationView(result,run,workspace.opened?.project.name??'Temporary image session',source&&run?.snapshotId===result.snapshotId?source:undefined):undefined;
 if(view&&result)view.exploratory=view.exploratory||evaluationRegistry.isNowExploratory(result);
 return <EvaluationStudio key={result?.id??modelId} view={view} selection={selection} controls={controls} modelAvailable={modelRegistry.list().some(a=>a.id===modelId&&(!result||a.runId===result.runId))} onPlayground={onPlayground}/>
}
