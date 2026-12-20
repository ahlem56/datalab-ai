import { zipSync } from 'fflate'
import { modelRepository,ModelRepository } from '../persistence/modelRepository'
import { validateSerialized } from '../persistence/compatibilityValidator'
import { validateIntegrity,sha256 } from '../persistence/integrityValidator'
import { canonicalJSON,jsonBytes } from '../persistence/json'
import { mlOperations } from '../operationCoordinator'
import { benchmarkLedger } from '../benchmark/benchmarkReport'
import { FORMAT_VERSION,STORAGE_POLICY,PersistenceError } from '../persistence/types'
import type { ModelExportResult,SerializedModelArtifact } from '../persistence/types'
import { modelCard } from './modelCardGenerator'
import { EXAMPLE_HTML,EXAMPLE_JS,EXAMPLE_README } from './integrationExample'
import { inspectZipDirectory } from './archiveValidator'
export async function exportArtifact(artifact:SerializedModelArtifact):Promise<ModelExportResult>{
  const start=performance.now();validateSerialized(artifact);await validateIntegrity(artifact)
  const text=(value:string)=>new TextEncoder().encode(value)
  const files:Record<string,Uint8Array>={'model.json':jsonBytes({format:'layers-model',generatedBy:'TensorFlow.js tfjs-layers v4.22.0',convertedBy:null,modelTopology:artifact.topology,weightsManifest:[{paths:['weights.bin'],weights:artifact.weightSpecs}]}),'weights.bin':new Uint8Array(artifact.weightData),'manifest.json':jsonBytes(artifact.manifest),'metadata.json':jsonBytes(artifact.metadata),'labels.json':jsonBytes(artifact.manifest.classes),'preprocessing.json':jsonBytes(artifact.manifest.preprocessing),'backbone.json':jsonBytes(artifact.manifest.backbone),'training-history.json':jsonBytes(artifact.metadata.training),'evaluation.json':jsonBytes(artifact.metadata.evaluations),'model-card.md':text(modelCard(artifact).markdown),'README.md':text(EXAMPLE_README),'example/index.html':text(EXAMPLE_HTML),'example/inference.js':text(EXAMPLE_JS)}
  const hashes:Record<string,string>={};for(const [path,bytes] of Object.entries(files))hashes[path]=await sha256(bytes)
  files['checksums.json']=text(canonicalJSON({formatVersion:FORMAT_VERSION,files:hashes,artifactChecksums:artifact.checksums}))
  if(Object.values(files).reduce((sum,value)=>sum+value.length,0)>STORAGE_POLICY.maxExpandedBytes)throw new PersistenceError('ZIP_SIZE','Export exceeds the uncompressed safety budget.')
  await new Promise<void>(resolve=>setTimeout(resolve,0))
  const zipped=zipSync(files,{level:6});inspectZipDirectory(zipped)
  const name=artifact.metadata.name.normalize('NFKD').replace(/[^a-zA-Z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)||'datalab-model'
  const result=Object.freeze({blob:new Blob([zipped.slice().buffer],{type:'application/zip'}),filename:`${name}-${artifact.manifest.modelId.slice(0,8)}.zip`,byteSize:zipped.length,durationMs:performance.now()-start,files:Object.freeze(Object.keys(files))})
  benchmarkLedger.record('zip-export',result.durationMs,{originalModelId:artifact.manifest.modelId,archiveBytes:result.byteSize,files:result.files.length});return result
}
export async function exportSaved(id:string,repository:ModelRepository=modelRepository){const release=mlOperations.acquire('model ZIP export');try{return await exportArtifact(await repository.get(id))}finally{release()}}
export function downloadBlob(blob:Blob,filename:string){const url=URL.createObjectURL(blob),anchor=document.createElement('a');anchor.href=url;anchor.download=filename;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
