import { modelDatabase, ModelDatabase } from '../../database/indexeddb'
import { storageUsage } from '../../database/storageManager'
import { modelRegistry, ModelRegistry } from '../training/modelRegistry'
import { mlOperations } from '../operationCoordinator'
import { benchmarkLedger } from '../benchmark/benchmarkReport'
import { serializeModel,sealArtifact } from './modelSerializer'
import { deserializeModel } from './modelDeserializer'
import { validateSerialized,validateCompatibility } from './compatibilityValidator'
import { validateIntegrity } from './integrityValidator'
import { canonicalJSON,cloneJSON,freezeJSON } from './json'
import { PersistenceError,STORAGE_POLICY } from './types'
import type { ModelDetails,SerializedModelArtifact,StoredModelRecord,SavedModelSummary } from './types'
function storageError(error:unknown){if(error instanceof PersistenceError)return error;const name=error instanceof Error?error.name:'';return new PersistenceError(/quota/i.test(name)?'QUOTA':'STORAGE',`Local model storage failed (${name||'unavailable'}). Keep the active model and export a ZIP backup. ${error instanceof Error?error.message:String(error)}`)}
export class ModelRepository {
  readonly database:ModelDatabase;readonly registry:ModelRegistry
  private state:readonly SavedModelSummary[]=[];private listeners=new Set<()=>void>();private restoring=new Map<string,Promise<ReturnType<ModelRegistry['list']>[number]>>()
  constructor(database=modelDatabase,registry=modelRegistry){this.database=database;this.registry=registry}
  subscribe=(listener:()=>void)=>{this.listeners.add(listener);return()=>{this.listeners.delete(listener)}}
  getSnapshot=()=>this.state
  async refresh(){try{const records=await this.database.models.toArray();this.state=Object.freeze(records.map(record=>{try{validateCompatibility(record.artifact);return Object.freeze({id:record.id,name:record.artifact.metadata.name,createdAt:record.createdAt,updatedAt:record.updatedAt,source:record.source,byteSize:record.byteSize,status:'compatible-header' as const,record})}catch(error){return Object.freeze({id:record.id,name:record.name||record.id,createdAt:record.createdAt,updatedAt:record.updatedAt,source:record.source,byteSize:record.byteSize,status:'invalid' as const,error:String(error)})}}));for(const listener of this.listeners)listener();return this.state}catch(error){throw storageError(error)}}
  async get(id:string):Promise<SerializedModelArtifact>{const start=performance.now();try{const [record,weights]=await this.database.transaction('r',this.database.models,this.database.weights,()=>Promise.all([this.database.models.get(id),this.database.weights.get(id)]));if(!record||!weights)throw new PersistenceError('MISSING','Saved model or binary weights are missing.');const artifact={...record.artifact,weightData:weights.data};validateSerialized(artifact);await validateIntegrity(artifact);benchmarkLedger.record('indexeddb-read',performance.now()-start,{recordId:id,bytes:record.byteSize});return artifact}catch(error){throw storageError(error)}}
  async storeArtifact(artifact:SerializedModelArtifact,source:'local'|'archive'='local'):Promise<string>{
    validateSerialized(artifact);await validateIntegrity(artifact)
    const {weightData,...header}=artifact,byteSize=new TextEncoder().encode(canonicalJSON(header)).byteLength+weightData.byteLength
    if(byteSize>STORAGE_POLICY.maxRecordBytes)throw new PersistenceError('RECORD_SIZE','Serialized artifact exceeds the 16 MiB local safety limit.')
    const id=crypto.randomUUID(),now=new Date().toISOString(),record:StoredModelRecord={id,name:artifact.metadata.name,createdAt:now,updatedAt:now,revision:1,source,byteSize,artifact:cloneJSON(header)},start=performance.now()
    let committed=false
    try{await this.database.transaction('rw',this.database.models,this.database.weights,this.database.engineArtifacts,async()=>{const records=[...await this.database.models.toArray(),...await this.database.engineArtifacts.toArray()];if(records.length>=STORAGE_POLICY.maxModels||records.reduce((sum,item)=>sum+item.byteSize,0)+byteSize>STORAGE_POLICY.maxTotalBytes)throw new PersistenceError('POLICY','Saved model limit reached. Explicitly delete an unused persistent copy or export a backup.');await this.database.models.add(record);await this.database.weights.add({id,data:weightData})});committed=true;await this.get(id);benchmarkLedger.record('indexeddb-write-and-verify',performance.now()-start,{recordId:id,bytes:byteSize});await this.refresh();return id}
    catch(error){if(committed)await this.database.transaction('rw',this.database.models,this.database.weights,()=>Promise.all([this.database.models.delete(id),this.database.weights.delete(id)])).catch(()=>{});benchmarkLedger.record('indexeddb-write',performance.now()-start,{},'standalone-operation',String(error));throw storageError(error)}
  }
  async save(modelId:string,details:ModelDetails){const artifact=await serializeModel(modelId,details,this.registry);return this.storeArtifact(artifact)}
  restore(id:string){const pending=this.restoring.get(id);if(pending)return pending;const loaded=this.registry.list().find(model=>model.origin?.recordId===id);if(loaded){this.registry.select(loaded.id);return Promise.resolve(loaded)}
    const promise=this.restoreNew(id);this.restoring.set(id,promise);void promise.finally(()=>this.restoring.delete(id)).catch(()=>{});return promise
  }
  private async restoreNew(id:string){const release=mlOperations.acquire('model restoration'),start=performance.now();let model:Awaited<ReturnType<typeof deserializeModel>>|undefined,registered=false
    try{this.registry.assertCapacity();const artifact=await this.get(id),record=await this.database.models.get(id);if(!record)throw new PersistenceError('MISSING','Saved model was removed during restoration.');model=await deserializeModel(artifact)
      const restored=freezeJSON(cloneJSON({...artifact.metadata.artifact,id:crypto.randomUUID(),origin:{kind:record.source==='archive'?'imported' as const:'restored' as const,recordId:id,originalModelId:artifact.manifest.modelId,restoredAt:new Date().toISOString()}}))
      this.registry.register(model,restored,undefined,freezeJSON(cloneJSON(artifact.metadata)));registered=true;benchmarkLedger.record('restore-total',performance.now()-start,{recordId:id,modelId:restored.id,originalModelId:artifact.manifest.modelId});return restored
    }finally{if(!registered)model?.dispose();release()}
  }
  async update(id:string,changes:Pick<ModelDetails,'name'|'description'>){const original=await this.database.models.get(id);if(!original)throw new PersistenceError('MISSING','Saved model not found.');const artifact=await this.get(id),metadata=freezeJSON(cloneJSON({...artifact.metadata,name:changes.name.trim(),description:changes.description})),sealed=await sealArtifact(artifact.topology,artifact.weightSpecs,artifact.weightData,metadata,artifact.manifest),{weightData,...header}=sealed
    const byteSize=weightData.byteLength+new TextEncoder().encode(canonicalJSON(header)).byteLength
    try{await this.database.transaction('rw',this.database.models,this.database.engineArtifacts,async()=>{const current=await this.database.models.get(id);if(current?.revision!==original.revision)throw new PersistenceError('CONFLICT','Saved metadata changed in another operation. Refresh and retry.');const records=[...await this.database.models.toArray(),...await this.database.engineArtifacts.toArray()];if(byteSize>STORAGE_POLICY.maxRecordBytes||records.reduce((sum,item)=>sum+item.byteSize,0)-original.byteSize+byteSize>STORAGE_POLICY.maxTotalBytes)throw new PersistenceError('POLICY','Updated model metadata exceeds storage limits.');await this.database.models.put({...original,name:metadata.name,updatedAt:new Date().toISOString(),revision:original.revision+1,artifact:header,byteSize})});await this.refresh()}catch(error){throw storageError(error)}
  }
  async delete(id:string){try{await this.database.transaction('rw',this.database.models,this.database.weights,this.database.projectModelLinks,async()=>{if(await this.database.projectModelLinks.where('recordId').equals(id).count())throw new PersistenceError('MODEL_LINKED','Model is linked to a project. Unlink it explicitly before deleting its persistent copy.');await Promise.all([this.database.models.delete(id),this.database.weights.delete(id)])});await this.refresh()}catch(error){throw storageError(error)}}
  async usage(){try{const records=await this.refresh();return storageUsage(records.length,records.reduce((sum,item)=>sum+item.byteSize,0))}catch(error){return storageUsage(0,0,false,String(error))}}
}
export const modelRepository=new ModelRepository()
