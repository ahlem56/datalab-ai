import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as tf from '@tensorflow/tfjs'
import { applyThreshold } from '../src/ml/inference/confidenceThreshold.ts'
import { validateScores, validatePredictionModel } from '../src/ml/inference/predictionValidator.ts'
import { predictHead } from '../src/ml/inference/headPrediction.ts'
import { Predictor } from '../src/ml/inference/predictor.ts'
import { summarizeLatency } from '../src/ml/inference/inferenceBenchmark.ts'
import { WebcamPredictor } from '../src/ml/inference/webcamPredictor.ts'
import { OperationCoordinator } from '../src/ml/operationCoordinator.ts'
import { makeTrainedFixture } from './ml-fixtures.mjs'

test('threshold acceptance, abstention, exact boundary and score-only reinterpretation',()=>{
 const result={top1:{name:'Frozen label',score:.7}}
 assert.equal(applyThreshold(result,.7).accepted,true);assert.equal(applyThreshold(result,.8).label,'Uncertain');assert.equal(applyThreshold(result,0).accepted,true)
 assert.equal(applyThreshold(result,1).accepted,false);assert.equal(result.top1.score,.7)
 for(const threshold of [-1,2,NaN])assert.throws(()=>applyThreshold(result,threshold))
})
test('finite score normalization, output dimensions and percentile definitions',()=>{
 validateScores([.2,.3,.5],3)
 for(const scores of [[.2,.3],[NaN,.5,.5],[-.1,.6,.5],[.1,.1,.1]])assert.throws(()=>validateScores(scores,3))
 const stats=summarizeLatency([1,2,3,4,100],'cpu',1,'fixture')
 assert.equal(stats.meanMs,22);assert.equal(stats.p50Ms,3);assert.equal(stats.p95Ms,100);assert.equal(stats.count,5)
 assert.equal(summarizeLatency([1,2,3,4],'cpu',0,'even').p50Ms,2.5)
 assert.throws(()=>summarizeLatency([], 'cpu',0,'empty'))
})
const fixture=await makeTrainedFixture()
test('real trained-head predictions, frozen class mapping, model dimensions and repeated cleanup',async()=>{
 const id=fixture.result.artifact.id,lease=fixture.registry.acquire(id),baseline=tf.memory().numTensors
 try{
  validatePredictionModel(lease.model,lease.artifact)
  assert.throws(()=>validatePredictionModel(lease.model,{...lease.artifact,preprocessingId:'different'}),e=>e.code==='BACKBONE')
  assert.throws(()=>validatePredictionModel(lease.model,{...lease.artifact,architecture:{...lease.artifact.architecture,config:{...lease.artifact.architecture.config,inputDimension:99}}}),e=>e.code==='SHAPE')
  const before=lease.model.getWeights().map(weight=>Array.from(weight.dataSync()))
  for(let i=0;i<20;i++){
   const result=await predictHead(lease.model,new Float32Array([2,0,0]),1,3,3)
   validateScores(result.scores[0],3);assert.equal(result.scores[0].indexOf(Math.max(...result.scores[0])),0)
   assert.equal(tf.memory().numTensors,baseline)
  }
  assert.equal(lease.artifact.mapping[0].name,'Frozen class 0')
  fixture.source.classes[0].name='Edited source name'
  assert.equal(lease.artifact.mapping[0].name,'Frozen class 0')
  assert.deepEqual(lease.model.getWeights().map(weight=>Array.from(weight.dataSync())),before)
  await assert.rejects(predictHead(lease.model,new Float32Array([NaN,0,0]),1,3,3))
 }finally{lease.release()}
 assert.equal(tf.memory().numTensors,baseline)
})
test('prediction sessions reject missing/conflicting models and release leases after invalid files',async()=>{
 const operations=new OperationCoordinator(),service=new Predictor(fixture.registry,operations),id=fixture.result.artifact.id,baseline=tf.memory().numTensors
 assert.throws(()=>service.openSession('missing'))
 assert.equal(operations.getSnapshot(),null)
 const session=service.openSession(id)
 assert.throws(()=>fixture.registry.remove(id),e=>e.code==='MODEL_IN_USE')
 assert.throws(()=>service.openSession(id))
 await session.close();await session.close();assert.equal(operations.getSnapshot(),null)
 for(const file of [new File([],'empty.png'),new File(['text'],'renamed.png'),new File([new Uint8Array(10485761)],'big.png'),new File(['GIF89a'],'image.gif')])await assert.rejects(service.predict(file,id))
 assert.equal(operations.getSnapshot(),null);assert.equal(tf.memory().numTensors,baseline)
 const switched=service.openSession(id);assert.equal(switched.artifact.id,id);await switched.close()
 fixture.registry.forgetDataset(id)
 const historical=service.openSession(id);assert.equal(historical.artifact.mapping[0].name,'Frozen class 0');await historical.close()
})
test('bad head output shape, array outputs and nonfinite scores release all temporary tensors',async()=>{
 const baseline=tf.memory().numTensors
 for(const predict of [()=>tf.zeros([1,2]),()=>[tf.ones([1,3]),tf.ones([1,3])],()=>tf.fill([1,3],NaN)]){
  await assert.rejects(predictHead({predict},new Float32Array([1,2,3]),1,3,3))
  assert.equal(tf.memory().numTensors,baseline)
 }
})
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
class Track extends EventTarget {stops=0;stop(){this.stops++}}
function fakeCamera({reject=false,slow=false,failInference=false}={}){
 const track=new Track(),stream={getTracks:()=>[track],getVideoTracks:()=>[track]},video={readyState:2,srcObject:null,async play(){},pause(){}}
 let leases=0,active=0,max=0,resolveMedia
 const service={openSession(){leases++;let pending,closed=false;return {predictPixels(){active++;max=Math.max(max,active);pending=(async()=>{await pause(5);active--;if(failInference)throw Error('Mock frame failure');return {top1:{name:'mock camera output',score:.8}}})();return pending},async close(){try{await pending}catch{/* lifecycle failure injected */}if(!closed){closed=true;leases--}}}}}
 const media=()=>reject?Promise.reject(new DOMException('Denied','NotAllowedError')):slow?new Promise(resolve=>{resolveMedia=resolve}):Promise.resolve(stream)
 return {track,stream,video,service,media,resolve:()=>resolveMedia(stream),stats:()=>({leases,active,max})}
}
test('controlled camera lifecycle: explicit start, denial, nonoverlap, stop, errors and stale results',async()=>{
 const secure=Object.getOwnPropertyDescriptor(globalThis,'isSecureContext'),navigatorDescriptor=Object.getOwnPropertyDescriptor(globalThis,'navigator')
 Object.defineProperty(globalThis,'isSecureContext',{value:true,configurable:true})
 Object.defineProperty(globalThis,'navigator',{value:{mediaDevices:{getUserMedia(){}}},configurable:true})
 try{
  const fake=fakeCamera(),camera=new WebcamPredictor(fake.service),results=[]
  assert.equal(fake.stats().leases,0)
  await camera.start(fake.video,'first',result=>results.push(result),()=>.7,fake.media,1)
  await pause(35);await camera.stop();const count=results.length;await pause(20)
  assert.equal(fake.stats().max,1);assert.equal(fake.stats().leases,0);assert.equal(fake.track.stops,1);assert.equal(results.length,count);assert.ok(count>0)
  const denied=fakeCamera({reject:true}),deniedCamera=new WebcamPredictor(denied.service)
  await assert.rejects(deniedCamera.start(denied.video,'model',()=>{},()=>.7,denied.media))
  assert.equal(deniedCamera.getSnapshot().status,'error');assert.equal(denied.stats().leases,0)
  const delayed=fakeCamera({slow:true}),delayedCamera=new WebcamPredictor(delayed.service),stale=[]
  const start=delayedCamera.start(delayed.video,'old',result=>stale.push(result),()=>.7,delayed.media)
  await pause(1);await delayedCamera.stop();delayed.resolve();await start
  assert.equal(delayed.track.stops,1);assert.equal(delayed.stats().leases,0);assert.equal(stale.length,0)
  const failing=fakeCamera({failInference:true}),failureCamera=new WebcamPredictor(failing.service)
  await failureCamera.start(failing.video,'model',()=>{},()=>.7,failing.media,1);await pause(30)
  assert.equal(failureCamera.getSnapshot().status,'error');assert.equal(failing.track.stops,1);assert.equal(failing.stats().leases,0)
  const disconnected=fakeCamera(),disconnectCamera=new WebcamPredictor(disconnected.service)
  await disconnectCamera.start(disconnected.video,'model',()=>{},()=>.7,disconnected.media,1);disconnected.track.dispatchEvent(new Event('ended'));await pause(20)
  assert.equal(disconnectCamera.getSnapshot().status,'error');assert.equal(disconnected.stats().leases,0)
 }finally{
  if(secure)Object.defineProperty(globalThis,'isSecureContext',secure);else delete globalThis.isSecureContext
  if(navigatorDescriptor)Object.defineProperty(globalThis,'navigator',navigatorDescriptor);else delete globalThis.navigator
 }
})
test('fixture registry cleanup',()=>fixture.registry.clear())
