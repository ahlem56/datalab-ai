import type {MLTask} from '../../ml/core/types/domain'
import {modelDatabase} from '../../database/indexeddb'
import {ArtifactRepository} from '../../ml/persistence/artifactRepository'
import {modelRepository} from '../../ml/persistence/modelRepository'
import {imageWorkflow} from '../../ml/engines/registry'
import {exportModelArchive} from '../../ml/export/modelArchive'
import {deserializeTabular,serializeTabular} from '../../ml/engines/tabular-classification/artifact'
import {deserializeRegression,serializeRegression} from '../../ml/engines/regression/artifact'
import {deserializeNLP,serializeNLP} from '../../ml/engines/text-classification/artifact'
import {deserializeClustering,serializeClustering} from '../../ml/engines/clustering/artifact'
import {tabularWorkspace} from '../../projects/tabularWorkspace'
import {regressionWorkspace} from '../../projects/regressionWorkspace'
import {nlpWorkspace} from '../../projects/nlpWorkspace'
import {clusteringWorkspace} from '../../projects/clusteringWorkspace'
import {projectWorkspace} from '../../projects/workspace'
import {inspectModelArchive} from '../../ml/export/modelArchive'
import {inspectArchive} from '../../ml/export/modelImporter'
import {parseJSON} from '../../ml/core/serialization/json'
import {createModelCard,cardMetrics} from '../playground/modelCard'
import type {CardAnnotations} from '../playground/modelCard'
import {jsonBytes} from '../../ml/core/serialization/json'
import {ARTIFACT_LIMITS} from '../../ml/core/serialization/limits'
export interface LibraryItem{id:string;task:MLTask;name:string;algorithm:string;createdAt:string;bytes:number;storage:'legacy'|'engine';projects:string[];evaluations:number}
export async function listModels():Promise<LibraryItem[]>{
 const [engines,legacy,links,projects]=await Promise.all([new ArtifactRepository().list(),modelDatabase.models.toArray(),modelDatabase.projectModelLinks.toArray(),modelDatabase.projects.toArray()])
 const names=(id:string)=>links.filter(link=>link.recordId===id).map(link=>projects.find(p=>p.id===link.projectId)?.name??'Unavailable project')
 return [...engines.map(r=>({id:r.id,task:r.manifest.task,name:String(r.manifest.metadata.name??r.manifest.algorithmId),algorithm:r.manifest.algorithmId,createdAt:r.createdAt,bytes:r.byteSize,storage:'engine' as const,projects:names(r.id),evaluations:r.manifest.provenance.evaluationIds.length})),...legacy.map(r=>({id:r.id,task:'image-classification' as const,name:r.name,algorithm:'MobileNet V2 + Dense head',createdAt:r.createdAt,bytes:r.byteSize,storage:'legacy' as const,projects:names(r.id),evaluations:r.artifact.metadata.evaluations.length}))]
}
function structured(task:MLTask){switch(task){case 'tabular-classification':return tabularWorkspace;case 'regression':return regressionWorkspace;case 'text-classification':return nlpWorkspace;case 'clustering':return clusteringWorkspace;default:throw Error('Use the image model tools for this model.')}}
export async function loadModel(item:LibraryItem){
 const state=projectWorkspace.getSnapshot(),project=state.opened?.project??state.tabular?.project??state.regression?.project??state.nlp?.project??state.clustering?.project
 if(!project||project.task!==item.task)throw Error('Open a project with the same task first, then load this model.')
 if(item.storage==='legacy'){await projectWorkspace.associate(item.id);await projectWorkspace.restoreModel(item.id)}
 else{const session=structured(item.task);await session.repository.link(project.id,item.id);await session.restore(item.id)}
}
export async function exportLibraryModel(item:LibraryItem){
 if(item.storage==='legacy')return (await imageWorkflow.persistence.export(item.id)).blob
 const artifact=await new ArtifactRepository().get(item.id)
 switch(item.task){
  case 'tabular-classification':{const safe=await serializeTabular(await deserializeTabular(artifact));return exportModelArchive({...safe,manifest:{...safe.manifest,metadata:{...safe.manifest.metadata,name:item.name}}})}
  case 'regression':{const safe=await serializeRegression(await deserializeRegression(artifact));return exportModelArchive({...safe,manifest:{...safe.manifest,metadata:{...safe.manifest.metadata,name:item.name}}})}
  case 'text-classification':{const safe=await serializeNLP(await deserializeNLP(artifact));return exportModelArchive({...safe,manifest:{...safe.manifest,metadata:{...safe.manifest.metadata,name:item.name}}})}
  case 'clustering':{const safe=await serializeClustering(await deserializeClustering(artifact));return exportModelArchive({...safe,manifest:{...safe.manifest,metadata:{...safe.manifest.metadata,name:item.name}}})}
  default:throw Error('Open the image workspace Saved Models / Export tools for this envelope.')
 }
}
export async function importLibraryModel(file:File,task:MLTask){
 if(task==='image-classification'){const result=await imageWorkflow.persistence.import(file);await projectWorkspace.associate(result.recordId);return}
 await structured(task).importModel(file)
}
export function deleteLibraryModel(item:LibraryItem){return item.storage==='legacy'?modelRepository.delete(item.id):new ArtifactRepository().delete(item.id)}
export async function renameLibraryModel(item:LibraryItem,name:string){
 name=name.trim();if(!name||name.length>100)throw Error('Use a model name of 1–100 characters.')
 if(item.storage==='legacy'){const artifact=await modelRepository.get(item.id);await modelRepository.update(item.id,{name,description:artifact.metadata.description});return}
 await modelDatabase.transaction('rw',modelDatabase.engineArtifacts,modelDatabase.models,async()=>{const current=await modelDatabase.engineArtifacts.get(item.id);if(!current)throw Error('Saved model no longer exists.');const manifest={...current.manifest,metadata:{...current.manifest.metadata,name}},byteSize=current.byteSize-jsonBytes(current.manifest).length+jsonBytes(manifest).length,all=[...await modelDatabase.engineArtifacts.toArray(),...await modelDatabase.models.toArray()];if(byteSize>ARTIFACT_LIMITS.maxRecordBytes||all.reduce((sum,row)=>sum+row.byteSize,0)-current.byteSize+byteSize>ARTIFACT_LIMITS.maxTotalBytes)throw Error('Renaming would exceed storage limits.');await modelDatabase.engineArtifacts.update(item.id,{manifest,byteSize})})
}
/** Read-only, fully validated preview. Imported JavaScript is never executed. */
export async function previewLibraryModel(file:File,task:MLTask){
 const preview=await inspectModelArchive(file)
 if(preview.kind==='legacy-image'){if(task!=='image-classification')throw Error('This image ZIP does not match the opened project.');const artifact=await inspectArchive(file);return {task,name:artifact.metadata.name,algorithm:'MobileNet V2 + Dense head',createdAt:artifact.manifest.createdAt}}
 const artifact=preview.artifact;if(artifact.manifest.task!==task)throw Error('The model task does not match the opened project.')
 switch(task){case 'tabular-classification':await deserializeTabular(artifact);break;case 'regression':await deserializeRegression(artifact);break;case 'text-classification':await deserializeNLP(artifact);break;case 'clustering':await deserializeClustering(artifact);break;default:throw Error('Use a supported image model ZIP.')}
 return {task,name:String(artifact.manifest.metadata.name??artifact.manifest.algorithmId),algorithm:artifact.manifest.algorithmId,createdAt:artifact.manifest.createdAt}
}
export async function libraryModelCard(item:LibraryItem,annotations?:CardAnnotations){
 if(item.storage==='legacy'){const a=await modelRepository.get(item.id);return createModelCard({name:item.name,task:item.task,algorithm:item.algorithm,createdAt:item.createdAt,modelId:a.manifest.modelId,runtime:'TensorFlow.js / MobileNet V2',inputs:'Image decoded using the frozen MobileNet preprocessing',outputs:a.manifest.classes,preprocessing:JSON.stringify(a.manifest.preprocessing),provenance:{runId:a.manifest.trainingRunId,snapshotId:a.manifest.datasetSnapshotId},metrics:{checkpoint:a.manifest.checkpoint,evaluations:a.metadata.evaluations.map(e=>({id:e.id,mode:e.mode,metrics:cardMetrics(e.metrics)}))}},annotations)}
 const a=await new ArtifactRepository().get(item.id),m=a.manifest
 // Only aggregate evaluation files are exposed. Never include fitted dictionaries or model.json.
 return createModelCard({name:item.name,task:item.task,algorithm:item.algorithm,createdAt:m.createdAt,modelId:m.modelId,runtime:`${m.runtime.id} ${m.runtime.version}`,inputs:m.inputSchema,outputs:m.outputSchema,preprocessing:`${m.preprocessing.identity.id} ${m.preprocessing.identity.version}; fitted on training only`,provenance:m.provenance,metrics:a.files['evaluation.json']?cardMetrics(parseJSON(a.files['evaluation.json'])):null},annotations)
}
