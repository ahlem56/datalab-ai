import * as tf from '@tensorflow/tfjs'
import { TrainingEngine } from '../src/ml/training/trainer.ts'
import { ModelRegistry } from '../src/ml/training/modelRegistry.ts'
import { EmbeddingCache } from '../src/ml/dataset/featureExtractor.ts'
import { buildDataset } from '../src/ml/dataset/datasetBuilder.ts'
import { splitDataset } from '../src/ml/dataset/datasetSplitter.ts'
import { DEFAULT_TRAINING_CONFIG } from '../src/ml/training/config.ts'
import { DEFAULT_SPLIT } from '../src/ml/dataset/config.ts'
export async function makeTrainedFixture(k=3){
  await tf.setBackend('cpu');await tf.ready()
  const classes=Array.from({length:k},(_,index)=>({id:`fixture-class-${index}`,name:`Frozen class ${index}`,order:index}))
  const samples=Array.from({length:30*k},(_,index)=>({id:`fixture-sample-${String(index).padStart(3,'0')}`,filename:`original-${index}.png`,file:new File(['fixture'],'fixture.png'),size:7,width:224,height:224,mimeType:'image/png',classId:classes[Math.floor(index/30)].id,hash:index.toString(16).padStart(64,'0'),groupId:`group-${index}`,importedAt:'2026-12-14T00:00:00Z',preview:new Blob()}))
  const split=splitDataset(classes,samples,DEFAULT_SPLIT)
  const prepared=await buildDataset('evaluation-fixture',classes,samples,split,{cache:new EmbeddingCache(),extract:async sample=>{const values=new Float32Array(k);values[classes.findIndex(item=>item.id===sample.classId)]=2;return {values,durationMs:0}}})
  const source={classes,samples,prepared,splitConfig:DEFAULT_SPLIT},registry=new ModelRegistry(),engine=new TrainingEngine(registry)
  const result=await engine.start(source,{...DEFAULT_TRAINING_CONFIG,epochs:5,learningRate:.01})
  if(result.run.status!=='completed')throw Error(result.run.error?.message)
  return {source,registry,engine,result}
}
