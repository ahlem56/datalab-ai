import 'fake-indexeddb/auto'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import Dexie from 'dexie'
import { readFile } from 'node:fs/promises'
import { ModelDatabase } from '../src/database/indexeddb.ts'
import { ProjectRepository } from '../src/projects/projectRepository.ts'
import { Autosave } from '../src/projects/autosave.ts'
import { PROJECT_LIMITS } from '../src/projects/types.ts'
import { hashBlob } from '../src/utils/hashing.ts'
import { splitDataset } from '../src/ml/dataset/datasetSplitter.ts'
import { buildDataset } from '../src/ml/dataset/datasetBuilder.ts'
import { EmbeddingCache } from '../src/ml/dataset/featureExtractor.ts'
import { DEFAULT_SPLIT } from '../src/ml/dataset/config.ts'
import { DEFAULT_TRAINING_CONFIG } from '../src/ml/training/config.ts'
import { makeTrainedFixture } from './ml-fixtures.mjs'
const available=task=>{if(task!=='image-classification')throw Error('Engine unavailable');return {id:'datalab-image-classification',algorithmIds:['mobilenet-v2-dense']}}
async function fixture(){const db=new ModelDatabase(`projects-${crypto.randomUUID()}`),repo=new ProjectRepository(db,available),project=await repo.create('Waste Classification'),classes=Array.from({length:3},(_,index)=>({id:crypto.randomUUID(),name:['Paper','Plastic','Metal'][index],order:index})),samples=[]
 for(let index=0;index<90;index++){const file=new File([new Uint8Array([137,80,78,71,13,10,26,10,index])],`sample-${index}.png`,{type:'image/png'});samples.push({id:crypto.randomUUID(),filename:file.name,file,size:file.size,width:32,height:32,mimeType:'image/png',classId:classes[Math.floor(index/30)].id,hash:await hashBlob(file),groupId:`capture-${index}`,importedAt:new Date().toISOString(),preview:new Blob(['preview'])})}
 const draft={datasetId:project.datasetId,classes,samples,config:DEFAULT_SPLIT},value={draft,training:DEFAULT_TRAINING_CONFIG,tab:'dataset',experiments:[],evaluations:[],consultations:[]};return {db,repo,project,draft,value}
}
test('project creation/list/rename and binary image/class/annotation/group restoration are scoped and revisioned',async()=>{
 const f=await fixture();try{const second=await f.repo.create('Other');assert.notEqual(second.id,f.project.id);await assert.rejects(f.repo.create('No NLP','text-classification'),/unavailable/)
  const revision=await f.repo.commit(f.project.id,1,f.value),opened=await f.repo.open(f.project.id);assert.equal(revision,2);assert.equal(opened.draft.samples.length,90);assert.deepEqual(opened.draft.classes,f.draft.classes);assert.equal(opened.draft.samples[0].groupId,'capture-0');assert.deepEqual(await opened.draft.samples[0].file.arrayBuffer(),await f.draft.samples[0].file.arrayBuffer());assert.equal((await f.repo.open(second.id)).draft.samples.length,0)
  const renamed=await f.repo.rename(f.project.id,2,'Renamed');assert.equal(renamed.revision,3);assert.equal((await f.repo.list()).length,2)
  const draft={...opened.draft,classes:opened.draft.classes.map((row,i)=>i?row:{...row,name:'New Paper'}),samples:opened.draft.samples.map((row,i)=>i?row:{...row,classId:null,groupId:'shared'})}
  await f.repo.commit(f.project.id,3,{...f.value,draft});const after=await f.repo.open(f.project.id);assert.equal(after.project.datasetRevision,2);assert.equal(after.draft.samples[0].classId,null);assert.equal(after.draft.samples[0].groupId,'shared');assert.equal(after.draft.classes[0].id,f.draft.classes[0].id)
 }finally{await f.db.delete()}
})
test('exact split/snapshot and compact finite features restore; edits invalidate without rewriting historical snapshots',async()=>{
 const f=await fixture();try{const split=splitDataset(f.draft.classes,f.draft.samples),prepared=await buildDataset(f.draft.datasetId,f.draft.classes,f.draft.samples,split,{cache:new EmbeddingCache(),extract:async sample=>({values:new Float32Array([f.draft.classes.findIndex(c=>c.id===sample.classId),1,2]),durationMs:0})}),draft={...f.draft,split,prepared}
  await f.repo.commit(f.project.id,1,{...f.value,draft});f.db.close();await f.db.open();const restored=await f.repo.open(f.project.id)
  assert.deepEqual(restored.draft.split.assignments,split.assignments);assert.equal(restored.reusedFeatures,90);assert.equal(restored.draft.prepared.snapshot.preparedAt,prepared.snapshot.preparedAt);assert.deepEqual(restored.draft.prepared.partitions.test.features,prepared.partitions.test.features)
  const snapshot=await f.db.datasetSnapshots.toArray(),changed={...draft,classes:draft.classes.map((c,i)=>i?c:{...c,name:'Renamed'})};await f.repo.commit(f.project.id,2,{...f.value,draft:changed});const outdated=await f.repo.open(f.project.id);assert.equal(outdated.draft.prepared,undefined);assert.ok(outdated.warnings.length);assert.deepEqual(await f.db.datasetSnapshots.toArray(),snapshot)
 }finally{await f.db.delete()}
})
test('cache corruption/incompatibility and eviction cannot remove originals or invent a prepared snapshot',async()=>{
 const f=await fixture();try{const split=splitDataset(f.draft.classes,f.draft.samples),prepared=await buildDataset(f.draft.datasetId,f.draft.classes,f.draft.samples,split,{cache:new EmbeddingCache(),extract:async()=>({values:new Float32Array([1,2,3]),durationMs:0})});await f.repo.commit(f.project.id,1,{...f.value,draft:{...f.draft,split,prepared}})
  const row=(await f.db.featureCache.toArray())[0];await f.db.featureCache.update(row.id,{preprocessing:'incompatible'});const opened=await f.repo.open(f.project.id);assert.equal(opened.draft.prepared,undefined);assert.ok(opened.warnings.some(message=>message.includes('incompatible')))
  await f.repo.features.clear(f.project.id);assert.equal(await f.db.datasetBlobs.count(),90);assert.equal((await f.repo.open(f.project.id)).draft.samples.length,90)
  const entries=Array.from({length:PROJECT_LIMITS.maxFeatureEntries+1},(_,i)=>({...row,id:`eviction-${i}`,projectId:f.project.id,lastAccessedAt:String(i).padStart(8,'0')}));await f.db.featureCache.bulkPut(entries);await f.repo.features.evict();assert.equal(await f.db.featureCache.count(),PROJECT_LIMITS.maxFeatureEntries);assert.equal(await f.db.datasetBlobs.count(),90)
 }finally{await f.db.delete()}
})
test('duplication uses new identities; deletion is atomic and retains standalone/shared model references',async()=>{
 const f=await fixture();try{await f.repo.commit(f.project.id,1,f.value);const duplicate=await f.repo.duplicate(f.project.id,2,'Copy'),copy=await f.repo.open(duplicate.id);assert.notEqual(copy.draft.samples[0].id,f.draft.samples[0].id);assert.notEqual(copy.draft.classes[0].id,f.draft.classes[0].id);assert.equal(copy.experiments.length,0);assert.equal(copy.links.length,0)
  const originalCount=await f.db.datasetBlobs.count(),failDelete=()=>{throw Error('interrupted delete')};f.db.datasetBlobs.hook('deleting',failDelete);await assert.rejects(f.repo.delete(f.project.id,2),/interrupted/);f.db.datasetBlobs.hook('deleting').unsubscribe(failDelete);assert.ok(await f.db.projects.get(f.project.id));assert.equal(await f.db.datasetBlobs.count(),originalCount)
  await f.repo.delete(f.project.id,2);assert.equal((await f.repo.open(duplicate.id)).draft.samples.length,90);assert.equal(await f.db.datasetBlobs.count(),90)
 }finally{await f.db.delete()}
})
test('transaction/quota failure and stale revisions preserve committed data; corrupt records do not silently repair',async()=>{
 const f=await fixture();try{const add=f.db.datasetBlobs.bulkAdd;f.db.datasetBlobs.bulkAdd=async()=>{throw new DOMException('full','QuotaExceededError')};await assert.rejects(f.repo.commit(f.project.id,1,f.value),/full/);assert.equal(await f.db.datasetItems.count(),0);assert.equal((await f.repo.get(f.project.id)).revision,1);f.db.datasetBlobs.bulkAdd=add
  await f.repo.commit(f.project.id,1,f.value);await assert.rejects(f.repo.commit(f.project.id,1,{...f.value,tab:'training'}),/another tab/);assert.equal((await f.repo.get(f.project.id)).revision,2)
  const row=(await f.db.datasetBlobs.toArray())[0];await f.db.datasetBlobs.delete(row.id);await assert.rejects(f.repo.open(f.project.id),/Missing or corrupted/);assert.equal(await f.db.datasetItems.count(),90)
 }finally{await f.db.delete()}
})
test('autosave serializes writes, keeps newer edits, and reports quota/conflict without false Saved',async()=>{
 const writes=[],save=new Autosave(1,async(value,revision)=>{await new Promise(resolve=>setTimeout(resolve,3));writes.push([value,revision]);return revision+1})
 save.schedule('first');const pending=save.flush();assert.equal(save.getSnapshot().status,'saving');save.schedule('latest');await pending;assert.deepEqual(writes,[['first',1],['latest',2]]);assert.equal(save.getSnapshot().status,'saved');assert.ok(save.getSnapshot().savedAt)
 const conflict=new Autosave(1,async()=>{throw new (await import('../src/projects/types.ts')).ProjectError('STORAGE_CONFLICT','conflict')});conflict.schedule('unsaved');await assert.rejects(conflict.flush(),/conflict/);assert.equal(conflict.getSnapshot().status,'conflict');assert.equal(conflict.getSnapshot().savedAt,null);conflict.cancelPending()
 const quota=new Autosave(1,async()=>{throw new DOMException('full','QuotaExceededError')});quota.schedule('new');await assert.rejects(quota.flush());assert.equal(quota.getSnapshot().status,'quota');quota.cancelPending()
})
test('history/configuration persist, interrupted work becomes explicit failure, and model links have real provenance',async()=>{
 const f=await fixture(),trained=await makeTrainedFixture();try{const run={...trained.result.run,id:'interrupted-run',projectId:f.project.id,status:'training',endedAt:undefined},value={...f.value,training:{...DEFAULT_TRAINING_CONFIG,epochs:5},experiments:[{projectId:f.project.id,runId:run.id,snapshotId:run.snapshotId,run,modelSave:'pending'}]};await f.repo.commit(f.project.id,1,value);const restored=await f.repo.open(f.project.id);assert.equal(restored.workspace.training.epochs,5);assert.equal(restored.experiments[0].run.status,'failed');assert.equal(restored.experiments[0].run.error.code,'INTERRUPTED')
  const fixture=JSON.parse(await readFile(new URL('./fixtures/phase1e-record.json',import.meta.url),'utf8'));await f.db.models.add(fixture.record);await f.db.weights.add({id:fixture.record.id,data:Uint8Array.from(Buffer.from(fixture.weightsBase64,'base64')).buffer});const link=await f.repo.link(f.project.id,fixture.record.id);assert.equal(link.runId,fixture.record.artifact.manifest.trainingRunId);assert.notEqual(link.snapshotId,f.project.datasetId)
  await f.repo.delete(f.project.id,2);assert.ok(await f.db.models.get(fixture.record.id));assert.ok(await f.db.weights.get(fixture.record.id))
 }finally{trained.registry.clear();await f.db.delete()}
})
test('schema-1 and schema-2 upgrades leave legacy and generic records byte-for-byte intact',async()=>{
 const fixture=JSON.parse(await readFile(new URL('./fixtures/phase1e-record.json',import.meta.url),'utf8'))
 const generic=JSON.parse(await readFile(new URL('./fixtures/phase1f-envelope.json',import.meta.url),'utf8'))
 const genericFiles=Object.entries(generic.files).map(([path,base64])=>({recordId:'frozen-envelope',path,data:Uint8Array.from(Buffer.from(base64,'base64')).buffer}))
 // Version-2 data is seeded through its old schema, before the production upgrade runs.
 const name=`generic-upgrade-${crypto.randomUUID()}`,old=new Dexie(name)
 old.version(2).stores({models:'id, name, createdAt, source',weights:'id',engineArtifacts:'id, manifest.task, manifest.engineId, createdAt',engineFiles:'[recordId+path], recordId'})
 const header={id:'frozen-envelope',manifest:generic.manifest,createdAt:generic.manifest.createdAt,byteSize:genericFiles.reduce((sum,row)=>sum+row.data.byteLength,0)}
 await old.table('engineArtifacts').add(header);await old.table('engineFiles').bulkAdd(genericFiles);old.close()
 const upgraded=new ModelDatabase(name)
 try{await upgraded.open();assert.deepEqual(await upgraded.engineArtifacts.get(header.id),header);for(const row of genericFiles)assert.deepEqual((await upgraded.engineFiles.get([row.recordId,row.path])).data,row.data);const {ArtifactRepository}=await import('../src/ml/persistence/artifactRepository.ts');assert.deepEqual((await new ArtifactRepository(upgraded).get(header.id)).manifest,generic.manifest)}finally{await upgraded.delete()}
 for(const version of [1,2]){const name=`projects-upgrade-${crypto.randomUUID()}`,old=new Dexie(name);old.version(version).stores({models:'id, name, createdAt, source',weights:'id',...(version===2?{engineArtifacts:'id, manifest.task, manifest.engineId, createdAt',engineFiles:'[recordId+path], recordId'}:{})});await old.table('models').add(fixture.record);const bytes=Uint8Array.from(Buffer.from(fixture.weightsBase64,'base64')).buffer;await old.table('weights').add({id:fixture.record.id,data:bytes});old.close();const db=new ModelDatabase(name);try{await db.open();assert.equal(db.verno,7);assert.deepEqual(await db.models.get(fixture.record.id),fixture.record);assert.deepEqual((await db.weights.get(fixture.record.id)).data,bytes);assert.equal(await db.projects.count(),0)}finally{await db.delete()}}
})
test('reload does not leave an interrupted automatic model save pending forever',async()=>{
 const f=await fixture(),trained=await makeTrainedFixture()
 try{const run={...trained.result.run,projectId:f.project.id};await f.repo.commit(f.project.id,1,{...f.value,experiments:[{projectId:f.project.id,runId:run.id,snapshotId:run.snapshotId,run,modelSave:'pending'}]});const opened=await f.repo.open(f.project.id);assert.equal(opened.experiments[0].modelSave,'unavailable');assert.match(opened.experiments[0].modelSaveError,/interrupted/);assert.equal(opened.experiments[0].run.status,'completed')}
 finally{trained.registry.clear();await f.db.delete()}
})
test('completed training model-save failure persists actual history and weights remain available for explicit retry',async()=>{
 const f=await fixture(),{ProjectWorkspace}=await import('../src/projects/workspace.ts'),{imageWorkflow}=await import('../src/ml/engines/registry.ts'),{preparedDatasetSession}=await import('../src/ml/dataset/session.ts'),workspace=new ProjectWorkspace(f.repo)
 const save=imageWorkflow.persistence.save
 try{const split=splitDataset(f.draft.classes,f.draft.samples),prepared=await buildDataset(f.draft.datasetId,f.draft.classes,f.draft.samples,split,{cache:new EmbeddingCache(),extract:async sample=>({values:new Float32Array([f.draft.classes.findIndex(c=>c.id===sample.classId),1,2]),durationMs:0})});await f.repo.commit(f.project.id,1,{...f.value,draft:{...f.draft,split,prepared}});await workspace.open(f.project.id)
  imageWorkflow.persistence.save=async()=>{throw new DOMException('Automatic weights quota failure','QuotaExceededError')}
  const result=await imageWorkflow.trainSource(preparedDatasetSession.getSnapshot(),{epochs:5,batchSize:16,learningRate:.01,initializationSeed:17});await workspace.flush();const row=await f.db.projectExperiments.get([f.project.id,result.run.id]);assert.equal(row.modelSave,'failed');assert.equal(row.run.history.length,5);assert.equal(imageWorkflow.registry.list().length,1);assert.equal(row.modelRecordId,undefined)
  const other=await f.repo.create('Other');await assert.rejects(workspace.open(other.id),/unsaved weights/);assert.equal(workspace.getSnapshot().opened.project.id,f.project.id)
 }finally{imageWorkflow.persistence.save=save;imageWorkflow.registry.clear();await workspace.close();await f.db.delete()}
})
