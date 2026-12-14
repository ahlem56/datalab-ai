import * as tf from '@tensorflow/tfjs'
import mobilenet from '@tensorflow-models/mobilenet'
import assert from 'node:assert/strict'
await tf.setBackend('cpu'); await tf.ready()
const start=performance.now()
const model=await mobilenet.load({version:2,alpha:1})
console.log('Loaded',tf.version.tfjs,tf.getBackend(),Math.round(performance.now()-start),'ms')
const baseline=tf.memory().numTensors
for(let i=0;i<5;i++) {
 const output=tf.tidy(()=>model.infer(tf.zeros([48,64,3]),true))
 try {
  const data=await output.data()
  assert.equal(output.rank,2)
  assert.equal(output.shape[0],1)
  assert.ok(data.length > 0 && data.every(Number.isFinite))
  console.log('run',i+1,'shape',output.shape,'finite',true,'first',Array.from(data.slice(0,3)))
 } finally { output.dispose() }
 if(tf.memory().numTensors!==baseline) throw Error('Tensor growth')
}
console.log('Stable tensor count:',baseline)
