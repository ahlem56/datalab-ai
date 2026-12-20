import 'fake-indexeddb/auto'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as tf from '@tensorflow/tfjs'
import { makeTrainedFixture } from './ml-fixtures.mjs'
import { ModelDatabase } from '../src/database/indexeddb.ts'
import { ModelRepository } from '../src/ml/persistence/modelRepository.ts'
import { serializeModel } from '../src/ml/persistence/modelSerializer.ts'
import { deserializeModel } from '../src/ml/persistence/modelDeserializer.ts'
import { validateSerialized } from '../src/ml/persistence/compatibilityValidator.ts'
import { predictHead } from '../src/ml/inference/headPrediction.ts'
export const details={name:'Fixture head',description:'Numerical fixture',intendedUse:'Testing',datasetProvenance:'Synthetic numerical embeddings',license:'Unknown'}
test('real TF serialization, atomic IndexedDB save, lazy headers, restore, rename and independent deletion',async()=>{
 const f=await makeTrainedFixture(),db=new ModelDatabase(`test-${crypto.randomUUID()}`),repo=new ModelRepository(db,f.registry)
 try{
  const artifact=await serializeModel(f.result.artifact.id,details,f.registry)
  assert.equal(artifact.weightData.byteLength,artifact.manifest.classifier.parameters*4)
  assert.equal(artifact.metadata.training.history.length,5)
  const serialized=JSON.stringify(artifact.metadata);assert.ok(!serialized.includes('original-'));assert.ok(!serialized.includes('features'))
  const id=await repo.storeArtifact(artifact);assert.equal((await repo.refresh()).length,1)
  await repo.update(id,{name:'Renamed',description:'Changed'});assert.equal((await repo.get(id)).metadata.name,'Renamed')
  const original=f.registry.acquire(f.result.artifact.id),features=f.source.prepared.partitions.test.features.slice(0,3)
  const before=await predictHead(original.model,features,1,3,3);original.release()
  f.registry.clear();db.close();await db.open()
  const restored=await repo.restore(id);assert.equal(restored.origin.kind,'restored');assert.equal(f.registry.resolveDataset(restored.id),undefined)
  const lease=f.registry.acquire(restored.id);const after=await predictHead(lease.model,features,1,3,3);lease.release()
  assert.ok(Math.max(...before.scores[0].map((v,i)=>Math.abs(v-after.scores[0][i])))<=.001)
  await repo.delete(id);assert.equal(f.registry.list().length,1);f.registry.clear();assert.equal(await db.weights.count(),0)
 }finally{f.registry.clear();await db.delete()}
})
test('corrupt weights and incompatible topology rejected before TensorFlow allocation; failed write rolls back both stores',async()=>{
 const f=await makeTrainedFixture(),db=new ModelDatabase(`test-${crypto.randomUUID()}`),repo=new ModelRepository(db,f.registry)
 try{
  const a=await serializeModel(f.result.artifact.id,details,f.registry),baseline=tf.memory().numTensors
  const bad={...a,weightData:a.weightData.slice(0)};new Uint8Array(bad.weightData)[0]^=1
  await assert.rejects(deserializeModel(bad));assert.equal(tf.memory().numTensors,baseline)
  assert.throws(()=>validateSerialized({...a,manifest:{...a.manifest,formatVersion:'99'}}))
  assert.throws(()=>validateSerialized({...a,topology:{...a.topology,class_name:'Lambda'}}))
  const add=db.weights.add;db.weights.add=async()=>{throw new DOMException('full','QuotaExceededError')}
  await assert.rejects(repo.storeArtifact(a),/QuotaExceededError/);assert.equal(await db.models.count(),0);assert.equal(await db.weights.count(),0);db.weights.add=add
 }finally{f.registry.clear();await db.delete()}
})
test('persistent policy rejects excess copies without eviction; restoration deduplicates pending requests and respects leases',async()=>{
 const f=await makeTrainedFixture(),db=new ModelDatabase(`test-${crypto.randomUUID()}`),repo=new ModelRepository(db,f.registry)
 try{
  const a=await serializeModel(f.result.artifact.id,details,f.registry),ids=[]
  for(let i=0;i<25;i++)ids.push(await repo.storeArtifact(a))
  await assert.rejects(repo.storeArtifact(a),/limit/);assert.equal(await db.models.count(),25);assert.equal(await db.weights.count(),25)
  f.registry.clear();const [first,second]=await Promise.all([repo.restore(ids[0]),repo.restore(ids[0])]);assert.equal(first.id,second.id);assert.equal(f.registry.list().length,1)
  const lease=f.registry.acquire(first.id);assert.throws(()=>f.registry.remove(first.id),/lease/);lease.release()
  await repo.restore(ids[1]);await repo.restore(ids[2]);const tensors=tf.memory().numTensors;await assert.rejects(repo.restore(ids[3]),/limit/);assert.equal(tf.memory().numTensors,tensors)
 }finally{f.registry.clear();await db.delete()}
})
