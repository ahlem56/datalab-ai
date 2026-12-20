import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as tf from '@tensorflow/tfjs'
import { classificationMetrics, categoricalLoss } from '../src/ml/evaluation/metrics.ts'
import { buildConfusionMatrix } from '../src/ml/evaluation/confusionMatrix.ts'
import { validateEvaluationDataset } from '../src/ml/evaluation/evaluationValidator.ts'
import { Evaluator } from '../src/ml/evaluation/evaluator.ts'
import { EvaluationRegistry } from '../src/ml/evaluation/evaluationRegistry.ts'
import { OperationCoordinator } from '../src/ml/operationCoordinator.ts'
import { misclassifications,filterExamples } from '../src/ml/evaluation/errorAnalyzer.ts'
import { recommendations } from '../src/ml/evaluation/recommendations.ts'
import { makeTrainedFixture } from './ml-fixtures.mjs'

const mapping=Object.freeze(Array.from({length:3},(_,index)=>Object.freeze({classId:`c${index}`,name:`Class ${index}`,index})))
const approx=(actual,expected,tolerance=1e-6)=>assert.ok(Math.abs(actual-expected)<tolerance,`${actual} != ${expected}`)
test('independently calculated partial/imbalanced reference metrics and matrix orientation',()=>{
 // Actual row counts: [2,1,0], [1,1,0], [0,1,2]. Total 8, diagonal 5.
 const actual=[0,0,0,1,1,2,2,2],predicted=[0,0,1,0,1,1,2,2]
 const scores=predicted.map(label=>mapping.map(entry=>entry.index===label ? .8 : .1))
 const result=classificationMetrics(actual,predicted,scores,mapping),matrix=buildConfusionMatrix(actual,predicted,mapping)
 assert.deepEqual(matrix.counts,[[2,1,0],[1,1,0],[0,1,2]])
 approx(result.accuracy,5/8)
 // Precision [2/3,1/3,1], recall [2/3,1/2,2/3], F1 [2/3,2/5,4/5].
 approx(result.perClass[0].precision,2/3);approx(result.perClass[1].precision,1/3);approx(result.perClass[2].precision,1)
 approx(result.macroPrecision,2/3);approx(result.macroRecall,11/18);approx(result.macroF1,28/45);approx(result.weightedF1,13/20)
 approx(result.loss,(-5*Math.log(.8)-3*Math.log(.1))/8)
 approx(matrix.normalized[0][0],2/3)
 assert.equal(matrix.counts.flat().reduce((a,b)=>a+b,0),8)
})
test('perfect, completely incorrect and zero-support/zero-positive behavior',()=>{
 const perfect=classificationMetrics([0,1,2],[0,1,2],[[1,0,0],[0,1,0],[0,0,1]],mapping)
 assert.equal(perfect.accuracy,1);assert.equal(perfect.macroF1,1);approx(perfect.loss,-Math.log(1-1e-7))
 const wrong=classificationMetrics([0,1,2],[1,2,0],[[0,1,0],[0,0,1],[1,0,0]],mapping)
 assert.equal(wrong.accuracy,0);assert.equal(wrong.macroF1,0);approx(wrong.loss,-Math.log(1e-7))
 const zero=classificationMetrics([0,0],[0,0],[[1,0,0],[1,0,0]],mapping)
 assert.equal(zero.perClass[1].support,0);assert.equal(zero.perClass[1].recall,0);assert.equal(zero.perClass[1].precision,0);assert.ok(zero.warnings.length)
 assert.throws(()=>classificationMetrics([0],[0],[[NaN,0,0]],mapping))
 assert.throws(()=>buildConfusionMatrix([3],[0],mapping))
})
test('categorical loss matches TensorFlow Layers normalization/clipping reference',async()=>{
 await tf.setBackend('cpu');const targets=tf.tensor2d([[1,0,0],[0,1,0]]),scores=tf.tensor2d([[.8,.1,.1],[.2,.7,.1]])
 const loss=tf.metrics.categoricalCrossentropy(targets,scores)
 try{const values=await loss.data();approx((categoricalLoss([.8,.1,.1],0)+categoricalLoss([.2,.7,.1],1))/2,(values[0]+values[1])/2)}finally{targets.dispose();scores.dispose();loss.dispose()}
})
test('error metadata, actual/predicted filters and high-score/uncertain sorting',()=>{
 const records=[{sampleId:'correct',filename:'a.png',actual:0,predicted:0,predictedScore:.9,actualScore:.9,margin:.8,scores:[.9,.1,0],snapshotId:'original'},{sampleId:'high-error',filename:'b.png',actual:1,predicted:0,predictedScore:.95,actualScore:.04,margin:.91,scores:[.95,.04,.01],snapshotId:'original'},{sampleId:'uncertain-error',filename:'c.png',actual:1,predicted:2,predictedScore:.4,actualScore:.35,margin:.05,scores:[.25,.35,.4],snapshotId:'original'}]
 const errors=misclassifications(records)
 assert.deepEqual(errors.map(sample=>sample.sampleId),['high-error','uncertain-error'])
 assert.equal(filterExamples(errors,1,0)[0].filename,'b.png')
 assert.equal(filterExamples(errors,null,null,'uncertain')[0].sampleId,'uncertain-error')
 assert.equal(filterExamples(errors,null,null,'high')[0].sampleId,'high-error')
 assert.equal(records[1].snapshotId,'original')
})
test('bounded records preserve consultation history and overlapping test sets are exploratory',()=>{
 const history=new EvaluationRegistry()
 assert.equal(history.consult('first','model-a',['hash:shared']),'final-held-out')
 for(let i=0;i<25;i++)history.store({id:`record-${i}`,modelId:'model-a',manifestHash:'first'})
 assert.equal(history.list().length,20)
 assert.equal(history.consult('changed-snapshot','model-b',['hash:shared','hash:new']),'exploratory')
 for(let i=0;i<48;i++)history.consult(`manifest-${i}`,'model-a',[`hash:${i}`])
 assert.throws(()=>history.consult('over-limit','model-a',['hash:another']),e=>e.code==='HISTORY_LIMIT')
})
test('recommendations use measured class recall, precision, support, confusions and errors',()=>{
 const actual=[0,0,0,0,0,1,2],predicted=[1,1,1,1,1,1,1],scores=predicted.map(()=>[.02,.96,.02])
 const metrics=classificationMetrics(actual,predicted,scores,mapping),matrix=buildConfusionMatrix(actual,predicted,mapping)
 const advice=recommendations(metrics,matrix,actual.map((label,index)=>({actual:label,predicted:predicted[index],predictedScore:.96})),{training:{warnings:[{code:'example'}]}})
 for(const code of ['SMALL_TEST','IMBALANCE','OVERFITTING','HIGH_SCORE_ERRORS','FRESH_BENCHMARK'])assert.ok(advice.some(item=>item.code===code))
 assert.ok(advice.some(item=>item.code==='RECALL_0'))
 assert.ok(advice.some(item=>item.code==='CONFUSION_0_1'))
})
const fixture=await makeTrainedFixture()
test('evaluation eligibility rejects absent/mismatched/corrupted original test data',()=>{
 const lease=fixture.registry.acquire(fixture.result.artifact.id)
 try{
  assert.throws(()=>validateEvaluationDataset(lease.model,lease.artifact),e=>e.code==='NO_TEST_DATA')
  const source=fixture.source,test=source.prepared.partitions.test
  const replace=(changes)=>({...source,prepared:{...source.prepared,partitions:{...source.prepared.partitions,test:{...test,...changes}}}})
  assert.throws(()=>validateEvaluationDataset(lease.model,{...lease.artifact,snapshotId:'different'},source),e=>e.code==='SNAPSHOT')
  assert.throws(()=>validateEvaluationDataset(lease.model,lease.artifact,replace({features:new Float32Array(1)})),e=>e.code==='SHAPE')
  const bad=test.features.slice();bad[0]=Infinity
  assert.throws(()=>validateEvaluationDataset(lease.model,lease.artifact,replace({features:bad})),e=>e.code==='NONFINITE')
  const labels=test.labels.slice();labels[0]=99
  assert.throws(()=>validateEvaluationDataset(lease.model,lease.artifact,replace({labels})),e=>e.code==='LABEL')
 }finally{lease.release()}
})
test('unequal batch evaluation, cache identity, original snapshots and weight/history immutability',async()=>{
 const history=new EvaluationRegistry(),operations=new OperationCoordinator(),service=new Evaluator(fixture.registry,history,operations),id=fixture.result.artifact.id
 const baseline=tf.memory().numTensors,lease=fixture.registry.acquire(id),weights=lease.model.getWeights().map(w=>Array.from(w.dataSync())),historyBefore=JSON.stringify(fixture.engine.runs.getSnapshot())
 lease.release()
 const result=await service.evaluate(id,{batchSize:5,warmupBatches:1})
 assert.equal(result.report.metrics.total,fixture.source.prepared.partitions.test.sampleCount)
 assert.equal(result.matrix.counts.flat().reduce((a,b)=>a+b,0),result.report.metrics.total)
 assert.equal(result.mode,'final-held-out');assert.ok(Object.isFrozen(result.predictions[0].scores))
 assert.ok(result.errors.every(sample=>sample.actual!==sample.predicted&&sample.filename.startsWith('original-')))
 const cached=await service.evaluate(id,{batchSize:7,warmupBatches:0});assert.equal(cached,result);assert.equal(service.getSnapshot().reused,true)
 const after=fixture.registry.acquire(id);assert.deepEqual(after.model.getWeights().map(w=>Array.from(w.dataSync())),weights);after.release()
 assert.equal(JSON.stringify(fixture.engine.runs.getSnapshot()),historyBefore)
 assert.equal(tf.memory().numTensors,baseline);assert.equal(operations.getSnapshot(),null)
 console.log('EVALUATION_NUMERICAL_FIXTURE',JSON.stringify({metrics:result.report.metrics,matrix:result.matrix.counts,head:result.headTiming,memory:[result.memoryBefore.tensors,result.memoryAfter.tensors]}))
})
test('cancel/retry/concurrent rejection, exploratory tracking, disposal and retained results',async()=>{
 const history=new EvaluationRegistry(),operations=new OperationCoordinator(),service=new Evaluator(fixture.registry,history,operations),id=fixture.result.artifact.id,baseline=tf.memory().numTensors
 const release=operations.acquire('training');await assert.rejects(service.evaluate(id));release()
 await assert.rejects(service.evaluate('missing'))
 await assert.rejects(service.evaluate(id,{batchSize:1,warmupBatches:0},progress=>{if(progress.processed>=1)service.cancel()}),e=>e.code==='CANCELLED')
 assert.equal(history.list().length,0);assert.equal(tf.memory().numTensors,baseline)
 const result=await service.evaluate(id,{batchSize:5,warmupBatches:0})
 const lease=fixture.registry.acquire(id)
 // Register a separately trained head on the exact same snapshot (actual fit).
 lease.release()
 const second=await fixture.engine.start(fixture.source,{...fixture.result.run.config,epochs:5})
 const exploratory=await service.evaluate(second.artifact.id,{batchSize:3,warmupBatches:0})
 assert.equal(exploratory.mode,'exploratory');assert.equal(history.isNowExploratory(result),true)
 const recorded=JSON.stringify(result)
 fixture.registry.forgetDataset(second.artifact.id)
 await assert.rejects(service.evaluate(second.artifact.id),e=>e.code==='NO_TEST_DATA')
 fixture.registry.remove(second.artifact.id)
 assert.equal(JSON.stringify(result),recorded)
 assert.ok(history.list().some(entry=>entry.id===exploratory.id))
 assert.equal(tf.memory().numTensors,baseline)
})
test('fixture cleanup releases retained trained model weights',()=>{fixture.registry.clear()})
