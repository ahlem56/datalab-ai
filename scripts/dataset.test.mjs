import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as tf from '@tensorflow/tfjs'
import { addClass, renameClass, deleteClass } from '../src/ml/dataset/classes.ts'
import { createLabelMapping, encodeLabel, decodeLabel, oneHot } from '../src/ml/dataset/labelEncoder.ts'
import { analyzeDataset } from '../src/ml/dataset/datasetAnalyzer.ts'
import { splitDataset } from '../src/ml/dataset/datasetSplitter.ts'
import { validateLeakage } from '../src/ml/dataset/datasetValidator.ts'
import { sourceSignature } from '../src/ml/dataset/identity.ts'
import { connectedGroups } from '../src/ml/dataset/groups.ts'
import { buildDataset, encodedLabels, isPreparationCurrent } from '../src/ml/dataset/datasetBuilder.ts'
import { createPartitionTensors } from '../src/ml/dataset/tensors.ts'
import { extractFeatures, EmbeddingCache, cacheKey } from '../src/ml/dataset/featureExtractor.ts'
import { validateImageFile, prepareImage } from '../src/ml/preprocessing.ts'
import { importImages } from '../src/ml/dataset/imageImporter.ts'
import { hashBlob } from '../src/utils/hashing.ts'

const classes=[{id:'a',name:'User class A',order:0},{id:'b',name:'User class B',order:1},{id:'c',name:'User class C',order:2}]
const fixture=(n=30,k=3) => Array.from({length:n*k},(_,i) => ({id:`sample-${String(i).padStart(4,'0')}`,filename:`image-${i}.png`,file:new File([new Uint8Array([i%256,1,2])],`image-${i}.png`,{type:'image/png'}),size:3,width:256,height:240,mimeType:'image/png',classId:classes[Math.floor(i/n)].id,hash:i.toString(16).padStart(64,'0'),groupId:`group-${i}`,importedAt:'2026-12-14T00:00:00Z',preview:new Blob()}))
const fakeExtractor=async (sample) => ({values:new Float32Array([parseInt(sample.hash.slice(-4),16),.5,1,2]),durationMs:1})
const png=new Uint8Array([137,80,78,71,13,10,26,10])

test('class names, stable order, boundaries, deletion and explicit reassignment',() => {
 let items=[]
 items=addClass(items,' Alpha ')
 assert.equal(items[0].name,'Alpha')
 assert.throws(()=>addClass(items,'alpha'),/already exists/)
 assert.throws(()=>addClass(items,'   '))
 assert.throws(()=>createLabelMapping(items),/two to five/)
 for(const name of ['Beta','Gamma','Delta','Epsilon']) items=addClass(items,name)
 assert.throws(()=>addClass(items,'Sixth'),/five/)
 const renamed=renameClass(items,items[0].id,'New name')
 assert.equal(renamed[0].id,items[0].id)
 assert.throws(()=>renameClass(items,items[0].id,'beta'))
 const samples=[{...fixture(1,1)[0],classId:items[0].id}]
 assert.equal(deleteClass(items,samples,items[0].id).samples[0].classId,null)
 assert.equal(deleteClass(items,samples,items[0].id,items[1].id).samples[0].classId,items[1].id)
 assert.throws(()=>deleteClass(items,samples,items[0].id,'missing'))
 assert.equal(deleteClass(items,samples,items[0].id).samples.length,1)
})
test('dynamic, frozen numerical mapping, reverse and one-hot labels',() => {
 const mapping=createLabelMapping([...classes].reverse())
 assert.equal(encodeLabel(mapping,'b'),1)
 assert.equal(decodeLabel(mapping,2).classId,'c')
 assert.deepEqual(Array.from(oneHot(mapping,1)),[0,1,0])
 assert.throws(()=>encodeLabel(mapping,'unknown'))
 assert.throws(()=>decodeLabel(mapping,-1))
 assert.throws(()=>oneHot(mapping,1.5))
 assert.ok(Object.isFrozen(mapping) && Object.isFrozen(mapping[0]))
})
test('file signatures, empty, oversized, unsupported, corrupt decoding, and capacity',async () => {
 await assert.rejects(validateImageFile(new File([],'empty.png')))
 await assert.rejects(validateImageFile(new File([new Uint8Array(10*1024*1024+1)],'big.png')))
 await assert.rejects(validateImageFile(new File(['not png'],'renamed.png')))
 await assert.rejects(validateImageFile(new File(['GIF89a'],'image.gif')))
 assert.equal(await validateImageFile(new File([png],'wrong-name.txt')),'image/png')
 assert.equal(await validateImageFile(new File([new Uint8Array([255,216,255])],'image.jpg')),'image/jpeg')
 assert.equal(await validateImageFile(new File(['RIFFxxxxWEBP'],'image.webp')),'image/webp')
 const result=await importImages([new File([png],'a.png'),new File([png],'b.png')],500,null)
 assert.equal(result.summary.rejected,2);assert.equal(result.samples.length,0)
 const original=globalThis.Image
 let revoked=0
 const revoke=URL.revokeObjectURL
 globalThis.Image=class { async decode(){ throw Error('corrupt fixture') } }
 URL.revokeObjectURL=()=>revoked++
 try { await assert.rejects(prepareImage(new File([png],'corrupt.png')),/decoded/); assert.equal(revoked,1) }
 finally { globalThis.Image=original; URL.revokeObjectURL=revoke }
})
test('hash identity uses original bytes, independent of filename',async () => {
 const a=await hashBlob(new File([png],'a.png')), b=await hashBlob(new File([png],'b.png'))
 assert.equal(a,b);assert.match(a,/^[a-f0-9]{64}$/)
 assert.notEqual(a,await hashBlob(new Blob(['different'])))
})
test('quality statistics, duplicate warnings, conflicts, unlabeled and metadata',() => {
 const samples=fixture()
 assert.equal(analyzeDataset(classes,samples).valid,true)
 const duplicated=[...samples,{...samples[0],id:'copy',filename:'new-name.png',groupId:'copy-group'}]
 const analysis=analyzeDataset(classes,duplicated)
 assert.equal(analysis.statistics.duplicates,1)
 assert.equal(analysis.statistics.perClass[0].uniqueCount,30)
 assert.equal(analysis.statistics.perClass[0].count,31)
 const conflict=analyzeDataset(classes,[...samples,{...duplicated.at(-1),classId:'b'}])
 assert.equal(conflict.statistics.conflictingDuplicates,1);assert.equal(conflict.valid,false)
 const small=analyzeDataset(classes,fixture(2))
 assert.equal(small.valid,false)
 const invalid=analyzeDataset(classes,[...samples,{...samples[0],id:'invalid',width:0,hash:'bad',classId:null}])
 assert.equal(invalid.valid,false)
 const unlabeled=analyzeDataset(classes,[...samples,{...samples[0],id:'unlabeled',classId:null,width:20}])
 assert.equal(unlabeled.statistics.unlabeled,1);assert.equal(unlabeled.statistics.resolution.lowCount,1)
 const imbalanced=analyzeDataset(classes,[...fixture(),...Array.from({length:40},(_,i)=>({...samples[0],id:`extra-${i}`,hash:(1000+i).toString(16).padStart(64,'0'),groupId:`extra-${i}`}))])
 assert.ok(imbalanced.issues.some(i=>i.code==='IMBALANCE' && !i.blocking))
 assert.equal(analyzeDataset([],[]).valid,false)
 assert.ok(analyzeDataset(classes,Array.from({length:501},(_,i)=>({...samples[i%90],id:`${i}`}))).issues.some(i=>i.code==='SAMPLE_LIMIT'))
})
test('seeded splits: permutation independence, seed variation, coverage, exact stratification',() => {
 const samples=fixture(100), start=performance.now()
 const split=splitDataset(classes,samples)
 assert.deepEqual(split,splitDataset(classes,[...samples].reverse()))
 assert.notDeepEqual(split.assignments,splitDataset(classes,samples,{...split.config,seed:43}).assignments)
 assert.equal(validateLeakage(samples,createLabelMapping(classes),split).valid,true)
 assert.deepEqual(Object.values(split.assignments).map(ids=>ids.length),[210,45,45])
 for(const [partition,expected] of [['train',70],['validation',15],['test',15]]) for(const entry of classes) assert.equal(samples.filter(sample=>sample.classId===entry.id && split.assignments[partition].includes(sample.id)).length,expected)
 console.log(`300-sample split benchmark: ${(performance.now()-start).toFixed(1)} ms for three splits`)
 assert.ok(Object.isFrozen(split.assignments.train))
})
test('whole groups, exact duplicates, transitive union and no overlap',() => {
 const samples=fixture()
 samples[1]={...samples[1],groupId:samples[0].groupId}
 samples[2]={...samples[2],hash:samples[1].hash}
 samples[3]={...samples[3],groupId:samples[2].groupId}
 const split=splitDataset(classes,samples)
 assert.ok(Object.values(split.assignments).some(ids=>samples.slice(0,4).every(sample=>ids.includes(sample.id))))
 assert.equal(connectedGroups(samples).some(group=>group.length===4),true)
 assert.equal(validateLeakage(samples,createLabelMapping(classes),split).valid,true)
 const conflict=[...samples,{...samples[0],id:'conflict',classId:'b'}]
 assert.throws(()=>splitDataset(classes,conflict),/conflicting/)
})
test('split rejects invalid configurations and insufficient independent groups',() => {
 const samples=fixture()
 for(const config of [{train:.8,validation:.15,test:.15,seed:42},{train:1,validation:0,test:0,seed:42},{train:.7,validation:.15,test:.15,seed:NaN}]) assert.throws(()=>splitDataset(classes,samples,config))
 assert.throws(()=>splitDataset(classes,samples.map(sample=>({...sample,groupId:sample.classId}))),/three independent/)
 const split=splitDataset(classes,[...samples,{...samples[0],id:'unlabeled',classId:null}])
 assert.ok(!Object.values(split.assignments).flat().includes('unlabeled'))
})
test('cross-class group coverage, impossible coverage, and unlabeled transitive bridges',() => {
 const samples=fixture()
 const shared=samples.map((sample,i)=>({...sample,groupId:`shared-${i%30}`}))
 const split=splitDataset(classes,shared)
 assert.equal(validateLeakage(shared,createLabelMapping(classes),split).valid,true)
 const four=[...classes,{id:'d',name:'Fourth',order:3}]
 const triples=[[0,1,2],[0,1,3],[0,2,3],[1,2,3]]
 const impossible=triples.flatMap((nodes,c)=>nodes.map((group,j)=>({...samples[c*3+j],classId:four[c].id,groupId:`node-${group}`})))
 assert.throws(()=>splitDataset(four,impossible),/cannot represent every class/)
 const bridge=[...samples,{...samples[0],id:'unlabeled-bridge',classId:null,groupId:samples[1].groupId}]
 const bridged=splitDataset(classes,bridge)
 assert.ok(Object.values(bridged.assignments).some(ids=>ids.includes(samples[0].id) && ids.includes(samples[1].id)))
 const bad={...samples[0],groupId:''}
 assert.throws(()=>splitDataset(classes,[bad,...samples.slice(1)]),/group IDs/)
})
test('leakage report rejects sample, hash, group, mapping and coverage corruption',() => {
 const samples=fixture(), split=splitDataset(classes,samples), mapping=createLabelMapping(classes)
 const trainId=split.assignments.train[0]
 const corrupt={...split,assignments:{...split.assignments,test:[...split.assignments.test,trainId]}}
 assert.equal(validateLeakage(samples,mapping,corrupt).valid,false)
 const missing={...split,assignments:{...split.assignments,train:split.assignments.train.slice(1)}}
 assert.equal(validateLeakage(samples,mapping,missing).valid,false)
 const testId=split.assignments.test[0], source=samples.find(s=>s.id===trainId)
 for(const changes of [{hash:source.hash},{groupId:source.groupId},{classId:'unknown'}]) assert.equal(validateLeakage(samples.map(s=>s.id===testId?{...s,...changes}:s),mapping,split).valid,false)
})
test('bounded cache identity, copies, label-independent reuse and eviction',async () => {
 const cache=new EmbeddingCache(32,2), key=cacheKey('hash')
 cache.set(key,new Float32Array([1,2,3,4]))
 cache.get(key)[0]=99; assert.equal(cache.get(key)[0],1)
 assert.notEqual(key,cacheKey('hash','different weights'))
 assert.notEqual(key,cacheKey('hash',undefined,'different preprocessing'))
 cache.set('second',new Float32Array(4));cache.set('third',new Float32Array(4))
 assert.equal(cache.size,2);assert.equal(cache.get(key),undefined);assert.equal(cache.byteLength,32)
 cache.clear();assert.equal(cache.byteLength,0)
 const samples=fixture(1,2), mapping=createLabelMapping(classes.slice(0,2))
 const first=await extractFeatures(samples,mapping,{cache,extract:fakeExtractor})
 assert.equal(first.progress.cacheMisses,2)
 const next=await extractFeatures(samples.map(s=>({...s,classId:s.classId==='a'?'b':'a'})),mapping,{cache,extract:()=>{throw Error('must reuse')}})
 assert.equal(next.progress.cacheHits,2);assert.equal(next.features[0].label,1)
})
test('sequential extraction progress, cancellation, finite/dimension validation and recovery',async () => {
 const samples=fixture(2,2), mapping=createLabelMapping(classes.slice(0,2)), cache=new EmbeddingCache()
 const control=new AbortController();let active=0,max=0
 await assert.rejects(extractFeatures(samples,mapping,{cache,signal:control.signal,extract:async s=>{active++;max=Math.max(max,active);const r=await fakeExtractor(s);active--;return r},onProgress:p=>{if(p.processed===1)control.abort()}}),e=>e.code==='CANCELLED')
 assert.equal(max,1);assert.equal(cache.size,1)
 const recovered=await extractFeatures(samples,mapping,{cache,extract:fakeExtractor})
 assert.equal(recovered.progress.cacheHits,1);assert.equal(recovered.features.length,4)
 for(const values of [new Float32Array(),new Float32Array([NaN]),new Float32Array([Infinity])]) await assert.rejects(extractFeatures(samples,mapping,{cache:new EmbeddingCache(),extract:async()=>({values,durationMs:0})}),e=>e.code==='EMBEDDING')
 let count=0
 await assert.rejects(extractFeatures(samples,mapping,{cache:new EmbeddingCache(),extract:async()=>({values:new Float32Array(++count),durationMs:0})}),/consistent dimension/)
 await assert.rejects(extractFeatures(samples,mapping,{cache:new EmbeddingCache(),extract:async()=>{throw Error('simulated failure')}}),e=>e.code==='EXTRACTION' && !!e.sampleId)
 assert.equal(samples.length,4)
})
test('builder shapes, frozen snapshots, invalidation, stale split and tensor ownership',async () => {
 const samples=fixture(), split=splitDataset(classes,samples), cache=new EmbeddingCache()
 const borrowed={...split,config:{...split.config},assignments:Object.fromEntries(Object.entries(split.assignments).map(([key,ids])=>[key,[...ids]]))}
 const prepared=await buildDataset('dataset-id',classes,samples,borrowed,{cache,extract:fakeExtractor})
 borrowed.assignments.train.length=0;borrowed.config.seed=99
 assert.equal(prepared.snapshot.split.assignments.train.length,63)
 assert.equal(prepared.snapshot.split.config.seed,42)
 assert.equal(prepared.snapshot.embeddingDimension,4)
 assert.equal(prepared.leakage.valid,true)
 assert.equal(isPreparationCurrent(prepared,classes,samples),true)
 const renamed=classes.map(c=>c.id==='a'?{...c,name:'renamed'}:c)
 assert.equal(isPreparationCurrent(prepared,renamed,samples),false)
 assert.equal(prepared.snapshot.mapping[0].name,'User class A')
 assert.ok(Object.isFrozen(prepared.snapshot.samples[0]))
 assert.equal(isPreparationCurrent(prepared,classes,samples.map((s,i)=>i===0?{...s,groupId:'changed'}:s)),false)
 assert.equal(isPreparationCurrent(prepared,classes,samples.map((s,i)=>i===0?{...s,classId:'b'}:s)),false)
 await assert.rejects(buildDataset('id',renamed,samples,split,{extract:fakeExtractor}),/new split/)
 await assert.rejects(buildDataset('id',classes,fixture(2),split,{extract:fakeExtractor}),e=>e.code==='NOT_READY')
 await tf.setBackend('cpu');await tf.ready()
 for(const data of Object.values(prepared.partitions)) {
  assert.equal(data.features.length,data.sampleCount*4)
  assert.equal(data.labels.length,data.sampleCount)
  assert.equal(encodedLabels(data,prepared.snapshot.mapping).length,data.sampleCount*3)
  const before=tf.memory().numTensors, tensors=createPartitionTensors(data,prepared.snapshot.mapping)
  assert.deepEqual(tensors.xs.shape,[data.sampleCount,4]);assert.deepEqual(tensors.ys.shape,[data.sampleCount,3])
  tensors.dispose();assert.equal(tf.memory().numTensors,before)
 }
 assert.equal(sourceSignature(classes,samples),sourceSignature([...classes].reverse(),[...samples].reverse()))
 const reused=await buildDataset('dataset-id',classes,samples,split,{cache,extract:()=>{throw Error('cache miss')}})
 assert.equal(reused.progress.cacheHits,90)
 console.log('Orchestration fixture (mock 4D embeddings, not ML benchmark):',Object.fromEntries(Object.entries(prepared.partitions).map(([key,p])=>[key,[p.sampleCount,p.embeddingDimension]])))
})
test('builder captures source metadata before asynchronous preparation starts',async () => {
 const samples=fixture(), definitions=classes.map(item=>({...item})), split=splitDataset(definitions,samples)
 let changed=false
 const prepared=await buildDataset('snapshot-isolation',definitions,samples,split,{cache:new EmbeddingCache(),extract:async sample=>{
  if(!changed){changed=true;samples[0].classId='b';definitions[0].name='Changed during extraction'}
  return fakeExtractor(sample)
 }})
 assert.equal(prepared.snapshot.samples[0].classId,'a')
 assert.equal(prepared.snapshot.mapping[0].name,'User class A')
 assert.equal(isPreparationCurrent(prepared,definitions,samples),false)
})
