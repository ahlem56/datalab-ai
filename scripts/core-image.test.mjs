import 'fake-indexeddb/auto'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import Dexie from 'dexie'
import * as tf from '@tensorflow/tfjs'
import { ModelDatabase } from '../src/database/indexeddb.ts'
import { ModelRepository } from '../src/ml/persistence/modelRepository.ts'
import { ModelRegistry } from '../src/ml/training/modelRegistry.ts'
import { TrainingEngine } from '../src/ml/training/trainer.ts'
import { Evaluator } from '../src/ml/evaluation/evaluator.ts'
import { Predictor } from '../src/ml/inference/predictor.ts'
import { ExperimentStore } from '../src/ml/core/lifecycle/experiments.ts'
import { OperationController } from '../src/ml/core/lifecycle/operation.ts'
import { ImageClassificationEngine } from '../src/ml/engines/image-classification/engine.ts'
import { predictHead } from '../src/ml/inference/headPrediction.ts'
import { validateArchive } from '../src/ml/export/archiveValidator.ts'
import { makeTrainedFixture } from './ml-fixtures.mjs'
const fixture=JSON.parse(await readFile(new URL('./fixtures/phase1e-record.json',import.meta.url),'utf8'))
const legacyZip=new Blob([await readFile(new URL('./fixtures/phase1e-head.zip',import.meta.url))])
const weights=Uint8Array.from(Buffer.from(fixture.weightsBase64,'base64')).buffer
function engineServices(registry,database,trainer=new TrainingEngine(registry)){
 return {registry,trainer,evaluator:new Evaluator(registry),predictor:new Predictor(registry),repository:new ModelRepository(database,registry),history:new ExperimentStore()}
}
test('image adapter projects away test matrices, files and previews; actual training/evaluation enter shared experiment tracking',async()=>{
 const f=await makeTrainedFixture(),db=new ModelDatabase(`image-adapter-${crypto.randomUUID()}`),services=engineServices(f.registry,db,f.engine),engine=new ImageClassificationEngine(services),controller=new OperationController();let reads=0
 const protectedSource={...f.source,prepared:{...f.source.prepared,partitions:{train:f.source.prepared.partitions.train,validation:f.source.prepared.partitions.validation,get test(){reads++;throw Error('Reserved test was exposed')}}}}
 try{
  const data=engine.trainingView(protectedSource);assert.equal('test'in data.fit.prepared.partitions,false);assert.equal(data.fit.samples.some(item=>item.file instanceof File||'preview'in item),false)
  const handle=await controller.run(context=>engine.training.train(data,{epochs:5,batchSize:16,learningRate:.01,initializationSeed:17},context))
  assert.equal(reads,0);assert.equal(handle.task,'image-classification');assert.equal(services.history.getSnapshot().find(item=>item.id===handle.runId).history.length,5)
  await assert.rejects(controller.run(context=>engine.evaluation.evaluate(handle,{task:'image-classification',snapshotId:'wrong'},context)),/snapshot/)
  f.registry.attachDataset(handle.id,f.source)
  const evaluation=await controller.run(context=>engine.evaluation.evaluate(handle,{task:'image-classification',snapshotId:handle.snapshotId},context))
  assert.equal(evaluation.metrics.kind,'classification');assert.ok(evaluation.metrics.report.accuracy>=0);assert.equal(services.history.getSnapshot().find(item=>item.id===handle.runId).evaluationIds[0],evaluation.id)
  const artifact=await engine.serialization.serialize(handle);assert.equal(artifact.manifest.algorithmId,handle.algorithmId)
 }finally{engine.disposeAdapter();f.registry.clear();await db.delete()}
})
test('actual schema-1 database upgrades additively, original Phase 1E record/ZIP/checksums/history remain unchanged and usable',async()=>{
 const name=`legacy-upgrade-${crypto.randomUUID()}`,old=new Dexie(name);old.version(1).stores({models:'id, name, createdAt, source',weights:'id'})
 await old.open();await old.transaction('rw',old.table('models'),old.table('weights'),async()=>{await old.table('models').add(fixture.record);await old.table('weights').add({id:fixture.record.id,data:weights})});old.close()
 const db=new ModelDatabase(name),registry=new ModelRegistry(),services=engineServices(registry,db),engine=new ImageClassificationEngine(services)
 try{
  await db.open();assert.equal(db.verno,7);assert.deepEqual(await db.models.get(fixture.record.id),fixture.record);assert.deepEqual((await db.weights.get(fixture.record.id)).data,weights)
  const restored=await engine.persistence.restore(fixture.record.id),lease=registry.acquire(restored.id)
  const original=await predictHead(lease.model,new Float32Array(fixture.reference),1,3,3);lease.release();assert.ok(Math.max(...original.scores[0].map((v,i)=>Math.abs(v-fixture.scores[i])))<=.001)
  assert.equal(registry.resolveMetadata(restored.id).training.history.length,5);assert.equal(registry.resolveMetadata(restored.id).evaluations.length,1);assert.equal(registry.resolveDataset(restored.id),undefined)
  const exported=await engine.persistence.export(fixture.record.id),checked=(await validateArchive(exported.blob)).artifact;assert.equal(checked.manifest.formatVersion,'1.0.0');assert.deepEqual(checked.weightData,weights)
  const imported=await engine.persistence.import(legacyZip),second=await engine.persistence.restore(imported.recordId),other=registry.acquire(second.id),prediction=await predictHead(other.model,new Float32Array(fixture.reference),1,3,3);other.release();assert.deepEqual(prediction.scores,original.scores)
  assert.deepEqual(await db.models.get(fixture.record.id),fixture.record)
  await services.repository.delete(imported.recordId);assert.equal(registry.list().length,2)
  const bad=weights.slice(0);new Uint8Array(bad)[0]^=1;await db.weights.put({id:fixture.record.id,data:bad});registry.clear()
  await assert.rejects(engine.persistence.restore(fixture.record.id),/Integrity/);assert.deepEqual(await db.models.get(fixture.record.id),fixture.record);assert.deepEqual((await db.weights.get(fixture.record.id)).data,bad)
 }finally{engine.disposeAdapter();registry.clear();await db.delete()}
})
test('common envelope dispatch restores real image head equivalently and rejects incompatible preprocessing before allocation',async()=>{
 const db=new ModelDatabase(`image-envelope-${crypto.randomUUID()}`),registry=new ModelRegistry(),services=engineServices(registry,db),engine=new ImageClassificationEngine(services)
 try{
  const artifact={...fixture.record.artifact,weightData:weights},envelope=await engine.serialization.wrap(artifact),handle=await engine.serializers.restore(envelope),lease=registry.acquire(handle.id),prediction=await predictHead(lease.model,new Float32Array(fixture.reference),1,3,3);lease.release()
  assert.ok(Math.max(...prediction.scores[0].map((v,i)=>Math.abs(v-fixture.scores[i])))<=.001)
  const baseline=tf.memory().numTensors
  await assert.rejects(engine.serializers.restore({...envelope,manifest:{...envelope.manifest,preprocessing:{...envelope.manifest.preprocessing,identity:{id:'wrong',version:'1'}}}}),/preprocessing/)
  await assert.rejects(engine.serializers.restore({...envelope,manifest:{...envelope.manifest,algorithmId:'random-forest'}}),/Unsupported/);assert.equal(tf.memory().numTensors,baseline)
  const again=await engine.serialization.serialize(handle);assert.equal(again.manifest.modelId,fixture.record.artifact.manifest.modelId)
 }finally{engine.disposeAdapter();registry.clear();await db.delete()}
})
