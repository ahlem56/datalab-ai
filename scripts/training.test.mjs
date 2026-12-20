import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as tf from '@tensorflow/tfjs'
import { createClassifier } from '../src/ml/training/classifier.ts'
import { validateTrainingInput } from '../src/ml/training/trainingValidator.ts'
import { normalizeEpochMetrics } from '../src/ml/training/trainingMetrics.ts'
import { CheckpointManager } from '../src/ml/training/checkpointManager.ts'
import { detectOverfitting } from '../src/ml/training/overfittingDetector.ts'
import { TrainingEngine } from '../src/ml/training/trainer.ts'
import { ModelRegistry } from '../src/ml/training/modelRegistry.ts'
import { DEFAULT_TRAINING_CONFIG } from '../src/ml/training/config.ts'
import { buildDataset } from '../src/ml/dataset/datasetBuilder.ts'
import { splitDataset } from '../src/ml/dataset/datasetSplitter.ts'
import { DEFAULT_SPLIT } from '../src/ml/dataset/config.ts'
import { EmbeddingCache } from '../src/ml/dataset/featureExtractor.ts'

await tf.setBackend('cpu');await tf.ready()
const config={...DEFAULT_TRAINING_CONFIG,epochs:8,batchSize:16,learningRate:.01}
const classifierConfig=(d=3,k=3)=>({inputDimension:d,classCount:k,hiddenUnits:128,dropout:.2,initializationSeed:17})
const metric=(epoch,loss,validationLoss,accuracy=.7,validationAccuracy=.6)=>({epoch,loss,validationLoss,accuracy,validationAccuracy,durationMs:1,elapsedMs:epoch,timestamp:new Date().toISOString()})
async function fixture(k=3) {
 const classes=Array.from({length:k},(_,index)=>({id:`class-${index}`,name:`Numerical fixture ${index}`,order:index}))
 const samples=Array.from({length:k*30},(_,index)=>({id:`sample-${String(index).padStart(4,'0')}`,filename:`fixture-${index}.png`,file:new File(['fixture'],'fixture.png'),size:7,width:224,height:224,mimeType:'image/png',classId:classes[Math.floor(index/30)].id,hash:index.toString(16).padStart(64,'0'),groupId:`independent-${index}`,importedAt:'2026-12-14T00:00:00Z',preview:new Blob()}))
 const split=splitDataset(classes,samples)
 const prepared=await buildDataset('controlled-numerical-fixture',classes,samples,split,{cache:new EmbeddingCache(),extract:async sample=>{
  const values=new Float32Array(k);values[classes.findIndex(c=>c.id===sample.classId)]=2
  return {values,durationMs:0}
 }})
 return {prepared,classes,samples,splitConfig:DEFAULT_SPLIT}
}
const source=await fixture()
const replacePartition=(name,changes)=>({...source,prepared:{...source.prepared,partitions:{...source.prepared.partitions,[name]:{...source.prepared.partitions[name],...changes}}}})

test('dynamic 2/3/5-class head shapes, summary, parameters and initialization',()=>{
 const baseline=tf.memory().numTensors
 for(const k of [2,3,5])for(const d of [2,7]){
  const {model,architecture}=createClassifier(classifierConfig(d,k))
  assert.deepEqual(model.inputs[0].shape,[null,d]);assert.deepEqual(model.outputs[0].shape,[null,k])
  assert.equal(architecture.trainableParameters,d*128+128+128*k+k)
  assert.match(architecture.summary,/dense/i)
  assert.equal(model.layers[1].getConfig().rate,.2)
  model.dispose()
 }
 const a=createClassifier(classifierConfig()), b=createClassifier(classifierConfig())
 assert.deepEqual(Array.from(a.model.getWeights()[0].dataSync()),Array.from(b.model.getWeights()[0].dataSync()))
 a.model.dispose();b.model.dispose()
 for(const bad of [{...classifierConfig(),classCount:1},{...classifierConfig(),inputDimension:0},{...classifierConfig(),dropout:.5}])assert.throws(()=>createClassifier(bad))
 assert.equal(tf.memory().numTensors,baseline)
})
test('eligibility rejects missing/outdated/unsafe data, labels, nonfinite values and configuration',()=>{
 assert.equal(validateTrainingInput(source,config),source.prepared)
 assert.throws(()=>validateTrainingInput({...source,prepared:undefined},config),e=>e.code==='NO_DATASET')
 assert.throws(()=>validateTrainingInput({...source,classes:source.classes.map((c,i)=>i?c:{...c,name:'renamed'})},config),e=>e.code==='OUTDATED')
 assert.throws(()=>validateTrainingInput({...source,splitConfig:{...DEFAULT_SPLIT,seed:43}},config),e=>e.code==='OUTDATED')
 assert.throws(()=>validateTrainingInput({...source,busy:true},config),e=>e.code==='DATASET_BUSY')
 assert.throws(()=>validateTrainingInput(replacePartition('train',{features:new Float32Array(1)}),config),e=>e.code==='SHAPE')
 const invalid=source.prepared.partitions.validation.features.slice();invalid[0]=NaN
 assert.throws(()=>validateTrainingInput(replacePartition('validation',{features:invalid}),config),e=>e.code==='NONFINITE')
 const labels=source.prepared.partitions.train.labels.slice();labels[0]=9
 assert.throws(()=>validateTrainingInput(replacePartition('train',{labels}),config),e=>e.code==='LABEL')
 const reversed=source.prepared.partitions.train.labels.slice();reversed[0]=(reversed[0]+1)%3
 assert.throws(()=>validateTrainingInput(replacePartition('train',{labels:reversed}),config),e=>e.code==='LABEL')
 assert.throws(()=>validateTrainingInput({...source,prepared:{...source.prepared,leakage:{...source.prepared.leakage,valid:false}}},config),e=>e.code==='LEAKAGE')
 for(const changes of [{epochs:4},{epochs:31},{epochs:5.5},{batchSize:4},{learningRate:NaN},{learningRate:.1},{initializationSeed:-1}])assert.throws(()=>validateTrainingInput(source,{...config,...changes}),e=>e.code==='CONFIG')
})
test('metric aliases and nonfinite/missing metric rejection',()=>{
 assert.equal(normalizeEpochMetrics(1,{loss:.5,acc:.7,val_loss:.6,val_acc:.6},1,1).accuracy,.7)
 assert.equal(normalizeEpochMetrics(1,{loss:.5,accuracy:.7,val_loss:.6,val_accuracy:.6},1,1).validationAccuracy,.6)
 assert.throws(()=>normalizeEpochMetrics(1,{loss:NaN,acc:.7,val_loss:.6,val_acc:.6},1,1))
 assert.throws(()=>normalizeEpochMetrics(1,{loss:.5,acc:1.4,val_loss:.6,val_acc:.6},1,1))
 assert.throws(()=>normalizeEpochMetrics(1,{loss:.5},1,1))
})
test('checkpoint clones replace safely, minimum selection restores weights and releases clones',()=>{
 const baseline=tf.memory().numTensors,{model}=createClassifier(classifierConfig()), manager=new CheckpointManager()
 const initial=Array.from(model.getWeights()[0].dataSync()), modelCount=tf.memory().numTensors
 manager.consider(model,metric(1,.9,.8));assert.equal(tf.memory().numTensors,modelCount+4)
 const changed=tf.tidy(()=>model.getWeights().map(w=>tf.add(w,1)));model.setWeights(changed);tf.dispose(changed)
 const best=Array.from(model.getWeights()[0].dataSync());assert.notDeepEqual(best,initial)
 manager.consider(model,metric(2,.5,.4));assert.equal(tf.memory().numTensors,modelCount+4)
 manager.consider(model,metric(3,.3,.6));assert.equal(manager.checkpoint.epoch,2)
 const zeros=tf.tidy(()=>model.getWeights().map(w=>tf.zerosLike(w)));model.setWeights(zeros);tf.dispose(zeros)
 manager.restore(model);manager.dispose()
 assert.deepEqual(Array.from(model.getWeights()[0].dataSync()),best)
 assert.equal(manager.checkpoint.restored,true)
 const invalid=tf.tidy(()=>model.getWeights().map(weight=>tf.fill(weight.shape,NaN)))
 model.setWeights(invalid);tf.dispose(invalid)
 assert.throws(()=>manager.consider(model,metric(4,.2,.3)),e=>e.code==='NONFINITE_WEIGHTS')
 model.dispose();assert.equal(tf.memory().numTensors,baseline)
})
test('overfitting heuristics use multi-epoch gaps and divergent losses',()=>{
 assert.equal(detectOverfitting([metric(1,.8,.9)]).length,0)
 const history=[metric(1,.8,.8,.7,.5),metric(2,.6,.9,.8,.5),metric(3,.4,1,.9,.5)]
 const warnings=detectOverfitting(history)
 assert.ok(warnings.some(w=>w.code==='ACCURACY_GAP'))
 assert.ok(warnings.some(w=>w.code==='LOSS_DIVERGENCE'))
 assert.deepEqual(warnings[0].epochs,[1,2,3])
})
test('genuine learning, real histories, restored metrics, test isolation and memory accounting',async()=>{
 const registry=new ModelRegistry(),engine=new TrainingEngine(registry),baseline=tf.memory().numTensors
 // A throwing getter proves the engine never reads any test numerical partition.
 const guarded={...source,prepared:{...source.prepared,partitions:{train:source.prepared.partitions.train,validation:source.prepared.partitions.validation,get test(){throw Error('Test partition accessed')}}}}
 const inputBefore=source.prepared.partitions.train.features.slice()
 const startWeights=createClassifier(classifierConfig())
 const original=Array.from(startWeights.model.getWeights()[0].dataSync());startWeights.model.dispose()
 const result=await engine.start(guarded,config)
 assert.equal(result.run.status,'completed',result.run.error?.message)
 assert.equal(result.run.history.length,config.epochs)
 assert.ok(result.run.history.every(m=>Number.isFinite(m.loss)&&Number.isFinite(m.validationLoss)))
 assert.ok(result.run.selectedMetrics.validationAccuracy>.9,'Controlled fixture should be learnable')
 assert.ok(result.run.history.at(-1).loss<result.run.history[0].loss)
 const minimum=Math.min(...result.run.history.map(m=>m.validationLoss))
 assert.equal(result.run.selectedMetrics.validationLoss,minimum)
 assert.equal(result.run.checkpoint.restored,true)
 assert.equal(result.run.memory.afterCleanup.tensors,baseline+4)
 assert.equal(result.run.memory.cleanupComplete,true)
 const lease=registry.acquire(result.artifact.id)
 assert.notDeepEqual(Array.from(lease.model.getWeights()[0].dataSync()),original)
 assert.throws(()=>registry.remove(result.artifact.id),e=>e.code==='MODEL_IN_USE')
 lease.release();lease.release()
 assert.deepEqual(source.prepared.partitions.train.features,inputBefore)
 console.log('MEASURED_NUMERICAL_TRAINING',JSON.stringify({durationMs:result.run.durationMs,parameters:result.run.architecture.trainableParameters,memory:result.run.memory,epochs:result.run.history,checkpoint:result.run.checkpoint}))
 registry.remove(result.artifact.id);assert.equal(tf.memory().numTensors,baseline)
})
test('independent runs, bounded registry, frozen mapping and explicit disposal',async()=>{
 const registry=new ModelRegistry(2),engine=new TrainingEngine(registry),baseline=tf.memory().numTensors
 const a=await engine.start(source,{...config,epochs:5}),b=await engine.start(source,{...config,epochs:5})
 assert.equal(a.run.status,'completed');assert.equal(b.run.status,'completed')
 assert.notEqual(a.run.id,b.run.id);assert.notEqual(a.artifact.id,b.artifact.id)
 const first=registry.acquire(a.artifact.id),second=registry.acquire(b.artifact.id)
 assert.notEqual(first.model,second.model);assert.ok(Object.isFrozen(first.artifact.mapping[0]))
 first.release();second.release()
 registry.select(a.artifact.id);assert.equal(registry.selectedId,a.artifact.id)
 const blocked=await engine.start(source,config);assert.equal(blocked.run.error.code,'REGISTRY_FULL')
 assert.equal(registry.list().length,2)
 registry.clear();assert.equal(tf.memory().numTensors,baseline)
 assert.equal(engine.runs.getSnapshot().filter(r=>r.status==='completed').length,2)
})
test('concurrency guard, safe mid-batch cancellation, retry and previous model preservation',async()=>{
 const registry=new ModelRegistry(),engine=new TrainingEngine(registry),baseline=tf.memory().numTensors
 const previous=await engine.start(source,{...config,epochs:5})
 const stop=engine.runs.subscribe(()=>{
  const run=engine.runs.getSnapshot().at(-1)
  if(run.status==='training'&&run.progress.batch===1)engine.cancel()
 })
 const pending=engine.start(source,{...config,epochs:30,batchSize:8})
 await assert.rejects(engine.start(source,config),e=>e.code==='BUSY')
 const cancelled=await pending;stop()
 assert.equal(cancelled.run.status,'cancelled');assert.equal(cancelled.artifact,undefined)
 assert.equal(registry.list().length,1);assert.equal(tf.memory().numTensors,baseline+4)
 const failed=await engine.start(replacePartition('train',{features:new Float32Array(1)}),config)
 assert.equal(failed.run.status,'failed');assert.equal(tf.memory().numTensors,baseline+4)
 const retry=await engine.start(source,{...config,epochs:5})
 assert.equal(retry.run.status,'completed');assert.equal(registry.list().length,2)
 assert.ok(registry.list().some(a=>a.id===previous.artifact.id))
 registry.clear();assert.equal(tf.memory().numTensors,baseline)
})
test('checkpoint/finalization failure performs cleanup and allows recovery',async()=>{
 const registry=new ModelRegistry(),engine=new TrainingEngine(registry),baseline=tf.memory().numTensors
 const register=registry.register.bind(registry)
 registry.register=()=>{throw Error('Injected registration failure after real fit')}
 const failed=await engine.start(source,{...config,epochs:5})
 assert.equal(failed.run.status,'failed');assert.equal(failed.run.error.code,'TRAINING_FAILED')
 assert.equal(failed.run.history.length,5)
 assert.equal(tf.memory().numTensors,baseline)
 registry.register=register
 const recovered=await engine.start(source,{...config,epochs:5});assert.equal(recovered.run.status,'completed')
 registry.clear();assert.equal(tf.memory().numTensors,baseline)
})
test('callback checkpoint failure stops fit safely without leaking its batch/log tensors',async()=>{
 const registry=new ModelRegistry(),engine=new TrainingEngine(registry),baseline=tf.memory().numTensors
 const original=CheckpointManager.prototype.consider
 CheckpointManager.prototype.consider=()=>{throw Error('Injected checkpoint capture failure')}
 let failed
 try{failed=await engine.start(source,{...config,epochs:5})}
 finally{CheckpointManager.prototype.consider=original}
 assert.equal(failed.run.status,'failed')
 assert.match(failed.run.error.message,/checkpoint capture failure/)
 assert.equal(registry.list().length,0)
 assert.equal(tf.memory().numTensors,baseline)
 const retry=await engine.start(source,{...config,epochs:5})
 assert.equal(retry.run.status,'completed')
 registry.clear();assert.equal(tf.memory().numTensors,baseline)
})
test('small training partitions below the configured batch size remain valid',async()=>{
 const tiny=await fixture(2)
 const split=splitDataset(tiny.classes,tiny.samples,{train:.05,validation:.45,test:.5,seed:42})
 const prepared=await buildDataset('small-train',tiny.classes,tiny.samples,split,{cache:new EmbeddingCache(),extract:async sample=>({values:Float32Array.from(sample.classId===tiny.classes[0].id?[2,0]:[0,2]),durationMs:0})})
 assert.ok(prepared.partitions.train.sampleCount<8)
 const registry=new ModelRegistry(),engine=new TrainingEngine(registry),baseline=tf.memory().numTensors
 const result=await engine.start({...tiny,prepared,splitConfig:split.config},{...config,epochs:5,batchSize:32})
 assert.equal(result.run.status,'completed',result.run.error?.message);assert.equal(result.run.progress.batchesPerEpoch,1)
 registry.clear();assert.equal(tf.memory().numTensors,baseline)
})
