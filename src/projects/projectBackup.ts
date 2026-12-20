import {zipSync} from 'fflate'
import {modelDatabase} from '../database/indexeddb'
import type {ModelDatabase} from '../database/indexeddb'
import {ProjectRepository,assertProject} from './projectRepository'
import {TabularRepository} from './tabularRepository'
import {RegressionRepository} from './regressionRepository'
import {NLPRepository} from './nlpRepository'
import {ClusteringRepository} from './clusteringRepository'
import type {StructuredRepository,StructuredExperiment} from './structuredRepository'
import type {ProjectRecord} from './types'
import type {MLTask} from '../ml/core/types/domain'
import type {DatasetClass,ImageSampleMetadata,SplitConfig} from '../ml/dataset/types'
import type {TrainingConfig} from '../ml/training/types'
import {IMAGE_ENGINE_ID} from '../ml/engines/image-classification/capabilities'
import {IMAGE_ALGORITHM_ID} from '../ml/algorithms/catalog'
import {extractBounded} from '../ml/export/archiveContainer'
import {ARTIFACT_LIMITS} from '../ml/core/serialization/limits'
import {jsonBytes,parseJSON} from '../ml/core/serialization/json'
import {fileHash} from '../ml/core/serialization/artifacts'
import {hashBlob} from '../utils/hashing'
import type {TabularDataset} from '../ml/engines/tabular-classification/types'
import {importCSV} from '../ml/engines/tabular-classification/csv'
import {validateTrainingConfig} from '../ml/training/config'
import {validateSplitConfig} from '../ml/dataset/datasetSplitter'

export const BACKUP_SCOPE='source-and-settings' as const
const paths=['manifest.json','records.json','weights.bin','checksums.json'],policy={allowed:(p:string)=>paths.includes(p),required:paths}
const check:(condition:unknown,message:string)=>asserts condition=(condition,message)=>{if(!condition)throw Error(`Project backup: ${message}`)}
interface BinaryRef {offset:number;length:number;type:string}
interface BackupContent {project:ProjectRecord;config:unknown;training:unknown;csv?:{filename:string;delimiter:string;decimal:'.'|',';hash:string;original:BinaryRef};images?:{classes:readonly DatasetClass[];samples:readonly {metadata:Omit<ImageSampleMetadata,'file'>;original:BinaryRef;preview:BinaryRef}[]}}
export interface ProjectBackupPreview {name:string;task:MLTask;sourceProjectId:string;sourceCount:number;bytes:number;scope:typeof BACKUP_SCOPE;conflict:boolean;content:BackupContent;binary:Uint8Array}
const imageRepository=(db:ModelDatabase)=>new ProjectRepository(db,()=>({id:IMAGE_ENGINE_ID,algorithmIds:[IMAGE_ALGORITHM_ID]}))
function structured(db:ModelDatabase,task:MLTask){switch(task){case 'tabular-classification':return new TabularRepository(db);case 'regression':return new RegressionRepository(db);case 'text-classification':return new NLPRepository(db);case 'clustering':return new ClusteringRepository(db);default:throw Error('Unsupported project task.')}}
/** Deliberately partial format: original data + editable settings, no frozen identity graph. */
export async function exportProjectBackup(id:string,db=modelDatabase):Promise<Blob>{
 const chunks:Uint8Array[]=[],project=await db.projects.get(id);check(project,'Project is missing.');assertProject(project);let size=0
 async function binary(blob:Blob):Promise<BinaryRef>{check(size+blob.size<=ARTIFACT_LIMITS.maxWeightBytes,'Source and preview data exceed the 8 MiB supported backup limit. Keep original files separately.');const bytes=new Uint8Array(await blob.arrayBuffer()),ref={offset:size,length:bytes.length,type:blob.type};chunks.push(bytes);size+=bytes.length;return ref}
 let content:BackupContent
 // Repositories open a consistent persisted snapshot; callers flush autosave first.
 if(project.task==='image-classification'){const value=await imageRepository(db).open(id,false),samples=[];for(const sample of value.draft.samples){const {file,preview,...metadata}=sample;samples.push({metadata,original:await binary(file),preview:await binary(preview)})}content={project,config:value.draft.config,training:value.workspace.training,images:{classes:value.draft.classes,samples}}}
 else{const value=await structured(db,project.task).open(id,false),d=value.dataset;content={project,config:value.state.config,training:value.state.training,...(d?{csv:{filename:d.filename,delimiter:d.delimiter,decimal:d.decimal,hash:d.hash,original:await binary(d.original)}}:{})}}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}
 check((await db.projects.get(id))?.revision===project.revision,'Project changed during export. Retry after saving finishes.')
 const records=jsonBytes(content);check(records.length<=ARTIFACT_LIMITS.maxJsonBytes,'Metadata exceeds the 2 MiB supported backup limit.')
 const manifest=jsonBytes({kind:'datalab-project-backup',version:1,scope:BACKUP_SCOPE,databaseVersion:7,createdAt:new Date().toISOString(),projectId:id,task:project.task,omitted:['prepared-artifacts','experiments','models','evaluations','prediction-history']})
 const files={'manifest.json':manifest,'records.json':records,'weights.bin':bytes},checks:Record<string,string>={};for(const [path,data]of Object.entries(files))checks[path]=await fileHash(data)
 const output=zipSync({...files,'checksums.json':jsonBytes(checks)},{level:6});await extractBounded(output,policy);return new Blob([output.slice().buffer],{type:'application/zip'})
}
function blobAt(ref:BinaryRef,binary:Uint8Array){check(ref&&Number.isSafeInteger(ref.offset)&&Number.isSafeInteger(ref.length)&&ref.offset>=0&&ref.length>=0&&ref.offset+ref.length<=binary.length&&typeof ref.type==='string'&&ref.type.length<=120,'Invalid binary reference.');return new Blob([binary.slice(ref.offset,ref.offset+ref.length).buffer],{type:ref.type})}
function validateEditable<C extends {features:readonly string[]},T,S extends {signature:string},E extends StructuredExperiment>(repo:StructuredRepository<C,T,S,E>,content:BackupContent){repo.hooks.validateTraining(content.training as T)}
export async function inspectProjectBackup(blob:Blob,db=modelDatabase):Promise<ProjectBackupPreview>{
 check(blob.size<=ARTIFACT_LIMITS.maxArchiveBytes,'Archive exceeds 16 MiB.');const files=await extractBounded(new Uint8Array(await blob.arrayBuffer()),policy),manifest=parseJSON(files['manifest.json']) as Record<string,unknown>,hashes=parseJSON(files['checksums.json']) as Record<string,unknown>
 check(manifest&&manifest.kind==='datalab-project-backup'&&manifest.version===1&&manifest.scope===BACKUP_SCOPE&&manifest.databaseVersion===7,'Unsupported format, scope or database version.');check(hashes&&Object.keys(hashes).length===3,'Invalid checksum set.');for(const path of paths.filter(p=>p!=='checksums.json'))check(hashes[path]===await fileHash(files[path]),`Integrity failed for ${path}.`)
 const content=parseJSON(files['records.json']) as BackupContent;assertProject(content?.project);check(content.project.id===manifest.projectId&&content.project.task===manifest.task,'Project identity mismatch.');check(content.project.name.length<=100&&typeof content.project.description==='string'&&content.project.description.length<=2000,'Invalid project description.');const binary=files['weights.bin'];let count=0;const ranges:BinaryRef[]=[]
 if(content.project.task==='image-classification'){check(content.images&&!content.csv&&Array.isArray(content.images.samples)&&content.images.samples.length<=500&&Array.isArray(content.images.classes)&&content.images.classes.length<=5,'Invalid image source collection.');count=content.images.samples.length;for(const sample of content.images.samples){const original=blobAt(sample.original,binary);blobAt(sample.preview,binary);check(sample.metadata&&sample.metadata.size===original.size&&sample.metadata.hash===await hashBlob(original),'Image content hash mismatch.');ranges.push(sample.original,sample.preview)}}
 else{check(!content.images,'Image sources do not match this task.');if(content.csv){const csv=content.csv;check(typeof csv.filename==='string'&&csv.filename.length<=255&&[',',';','\t'].includes(csv.delimiter)&&['.',','].includes(csv.decimal),'Invalid CSV descriptor.');const original=blobAt(csv.original,binary);check(await hashBlob(original)===csv.hash,'CSV content hash mismatch.');const d=await importCSV(new File([original],csv.filename),csv.delimiter,csv.decimal);count=d.rows.length;ranges.push(csv.original)}check(content.config&&typeof content.config==='object'&&'features'in content.config&&Array.isArray(content.config.features)&&content.config.features.every(v=>typeof v==='string'),'Invalid editable feature settings.')}
 switch(content.project.task){case 'image-classification':validateTrainingConfig(content.training as TrainingConfig);validateSplitConfig(content.config as SplitConfig);break;case 'tabular-classification':validateEditable(new TabularRepository(db),content);break;case 'regression':validateEditable(new RegressionRepository(db),content);break;case 'text-classification':validateEditable(new NLPRepository(db),content);break;case 'clustering':validateEditable(new ClusteringRepository(db),content);break}
 let end=0;for(const ref of [...ranges].sort((a,b)=>a.offset-b.offset)){check(ref.offset===end,'Overlapping, missing or unreferenced private binary data.');end+=ref.length}check(end===binary.length,'Unreferenced binary data.');return {name:content.project.name,task:content.project.task,sourceProjectId:content.project.id,sourceCount:count,bytes:blob.size,scope:BACKUP_SCOPE,conflict:!!await db.projects.get(content.project.id),content,binary}
}
async function restoreStructured<C extends {features:readonly string[]},T,S extends {signature:string},E extends StructuredExperiment>(repo:StructuredRepository<C,T,S,E>,preview:ProjectBackupPreview,dataset?:TabularDataset){
 const {content}=preview,p=await repo.create(`${content.project.name.slice(0,85)} (restored)`,content.project.description),opened=await repo.open(p.id,false)
 await repo.commit({...opened,dataset,state:{...opened.state,config:content.config as C,training:content.training as T,snapshot:undefined,consulted:[],tab:'dataset'},experiments:[]},p.revision);return p.id
}
/** Revalidate the actual archive and restore in one transaction; never trust a mutable UI preview. */
export async function restoreProjectBackup(blob:Blob,db=modelDatabase){
 const preview=await inspectProjectBackup(blob,db),csv=preview.content.csv,dataset=csv?await importCSV(new File([blobAt(csv.original,preview.binary)],csv.filename),csv.delimiter,csv.decimal):undefined
 return db.transaction('rw',db.tables,async()=>{
  const {content,binary}=preview
  if(preview.task!=='image-classification')switch(preview.task){case 'tabular-classification':return restoreStructured(new TabularRepository(db),preview,dataset);case 'regression':return restoreStructured(new RegressionRepository(db),preview,dataset);case 'text-classification':return restoreStructured(new NLPRepository(db),preview,dataset);case 'clustering':return restoreStructured(new ClusteringRepository(db),preview,dataset)}
  const repo=imageRepository(db),p=await repo.create(`${content.project.name.slice(0,85)} (restored)`,'image-classification',content.project.description);check(content.images,'Missing image data.')
  const samples=content.images.samples.map(s=>({...s.metadata,id:crypto.randomUUID(),file:new File([blobAt(s.original,binary)],s.metadata.filename,{type:s.metadata.mimeType}),preview:blobAt(s.preview,binary)}))
  await repo.commit(p.id,p.revision,{draft:{datasetId:p.datasetId,classes:content.images.classes,samples,config:content.config as SplitConfig},training:content.training as TrainingConfig,tab:'dataset',experiments:[],evaluations:[],consultations:[]});return p.id
 })
}
