import 'fake-indexeddb/auto'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { benchmarkStatistics,cacheSpeedup,targetStatus } from '../src/ml/benchmark/benchmarkStatistics.ts'
import { comparePredictions,verifyRoundTrips } from '../src/ml/persistence/predictionEquivalence.ts'
import { makeTrainedFixture } from './ml-fixtures.mjs'
import { ModelDatabase } from '../src/database/indexeddb.ts'
import { ModelRepository } from '../src/ml/persistence/modelRepository.ts'
import * as tf from '@tensorflow/tfjs'
test('statistics use actual median and nearest-rank p95 without changing input',()=>{
 const values=[20,10,40,30],stats=benchmarkStatistics(values,'cpu',2,'test')
 assert.equal(stats.meanMs,25);assert.equal(stats.p50Ms,25);assert.equal(stats.p95Ms,40);assert.deepEqual(values,[20,10,40,30]);assert.equal(stats.count,4)
 assert.throws(()=>benchmarkStatistics([],'cpu',0,''));assert.throws(()=>benchmarkStatistics([NaN],'cpu',0,''));assert.equal(cacheSpeedup(100,10),10);assert.equal(cacheSpeedup(100,0),null)
 assert.equal(targetStatus(100,500,false),'unverified');assert.equal(targetStatus(501,500,true),'fail')
})
test('equivalence distinguishes near ties, mismatches, and tolerance failures',()=>{
 assert.equal(comparePredictions([.7,.3],[.7,.3],true,true).status,'equivalent')
 assert.equal(comparePredictions([.5001,.4999],[.4999,.5001],true,true).status,'near-tie')
 assert.equal(comparePredictions([.8,.2],[.7,.3],true,true).status,'different')
 assert.equal(comparePredictions([.8,.2],[.8,.2],false,true).status,'different')
})
test('real numerical prediction equivalence through temporary IndexedDB and ZIP leaves no tensors or records',async()=>{
 const f=await makeTrainedFixture(),db=new ModelDatabase(`equivalence-${crypto.randomUUID()}`),repo=new ModelRepository(db,f.registry)
 try{const before=tf.memory().numTensors,result=await verifyRoundTrips(f.result.artifact.id,{name:'Numerical fixture',description:'',intendedUse:'Tests',datasetProvenance:'Synthetic embedding',license:'Unknown'},new Float32Array([2,0,0]),repo,f.registry);assert.equal(tf.memory().numTensors,before);assert.equal(result.indexedDB.maxAbsoluteDifference,0);assert.equal(result.zip.maxAbsoluteDifference,0);assert.equal(await db.models.count(),0);assert.equal(await db.weights.count(),0)}finally{f.registry.clear();await db.delete()}
})
