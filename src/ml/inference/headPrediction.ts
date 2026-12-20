import * as tf from '@tensorflow/tfjs'
import { InferenceError } from './types'
import { validateScores } from './predictionValidator'
/** Caller must hold a model lease and operation lock. Returns copied JS scores only. */
export async function predictHead(model:tf.LayersModel,features:Float32Array,rows:number,dimension:number,classes:number){
  if(!Number.isInteger(rows)||rows<=0||features.length!==rows*dimension||!features.every(Number.isFinite))throw new InferenceError('FEATURES','Invalid head feature dimensions or non-finite values.')
  const start=performance.now(),input=tf.tensor2d(features,[rows,dimension])
  let output:tf.Tensor|tf.Tensor[]|undefined
  try{
    output=model.predict(input)
    if(Array.isArray(output)||output.rank!==2||output.shape[0]!==rows||output.shape[1]!==classes)throw new InferenceError('OUTPUT','The head returned an unexpected output shape.')
    const values=await output.data(), scores=Array.from({length:rows},(_,index)=>Object.freeze(Array.from(values.slice(index*classes,(index+1)*classes))))
    scores.forEach(row=>validateScores(row,classes))
    return {scores:Object.freeze(scores),durationMs:performance.now()-start}
  }finally{input.dispose();if(output)tf.dispose(output)}
}
