import { initializeTensorFlow,getRuntimeState,getMemory } from '../runtime'
import { loadBackbone,getBackboneState } from '../backbone'
import { predictor } from '../inference/predictor'
import { summarizeLatency } from '../inference/inferenceBenchmark'
import { mlOperations } from '../operationCoordinator'
import { buildDataset } from '../dataset/datasetBuilder'
import { splitDataset } from '../dataset/datasetSplitter'
import { EmbeddingCache } from '../dataset/featureExtractor'
import { trainingEngine } from '../training/trainer'
import { DEFAULT_TRAINING_CONFIG } from '../training/config'
import { evaluator } from '../evaluation/evaluator'
import { benchmarkEnvironment,benchmarkLedger } from './benchmarkReport'
import { cacheSpeedup } from './benchmarkStatistics'
import type { BenchmarkConfig } from './types'
import type { TrainingDatasetSource } from '../training/types'
export async function benchmarkStartup(){
 const release=mlOperations.acquire('runtime and backbone benchmark'),id=crypto.randomUUID(),runtimeBefore=getRuntimeState().status,backboneBefore=getBackboneState().status,before=runtimeBefore==='idle'?null:getMemory(),start=performance.now()
 try{await initializeTensorFlow();const runtimeMs=performance.now()-start,backboneStart=performance.now();await loadBackbone();const backboneMs=performance.now()-backboneStart,result={id,runtimeBefore,backboneBefore,runtimeMs,backboneMs,pageRuntimeInitializationMs:getRuntimeState().durationMs??null,pageBackboneLoadMs:getBackboneState().durationMs??null,memoryBefore:before,memoryAfter:getMemory(),environment:benchmarkEnvironment(),scope:'The ML Foundation starts public service loading at app mount. pageRuntimeInitializationMs/pageBackboneLoadMs are original service timings; runtimeMs/backboneMs are this button operation wait or reuse durations. Browser HTTP cache may be warm. Image/kernel warm-up is separate.'};benchmarkLedger.record('runtime-backbone-initialization',performance.now()-start,result,id);return result}
 catch(error){benchmarkLedger.record('runtime-backbone-initialization',performance.now()-start,{runtimeBefore,backboneBefore},id,String(error));throw error}finally{release()}
}
export async function runInferenceBenchmark(file:File,modelId:string,config:BenchmarkConfig,signal?:AbortSignal){
 if(!Number.isInteger(config.iterations)||config.iterations<20||config.iterations>100||!Number.isInteger(config.warmup)||config.warmup<1||config.warmup>3)throw Error('Use 20–100 measured iterations and 1–3 warm-ups.')
 const id=crypto.randomUUID(),memoryBefore=getMemory(),runtimeBefore=getRuntimeState().status,backboneBefore=getBackboneState().status,start=performance.now()
 await initializeTensorFlow();const runtimeMs=performance.now()-start,loading=performance.now();await loadBackbone();const backboneMs=performance.now()-loading
 const session=predictor.openSession(modelId,'full image benchmark'),measured:Awaited<ReturnType<typeof session.predictImage>>[]=[],warmup:typeof measured=[]
 try{
  for(let index=0;index<config.iterations+config.warmup;index++){if(signal?.aborted)throw Error('Benchmark cancelled.');const result=await session.predictImage(file);(index<config.warmup?warmup:measured).push(result);await new Promise<void>(resolve=>setTimeout(resolve,0))}
  const stages=Object.fromEntries((['preprocessingMs','embeddingMs','headMs','outputMs','totalMs'] as const).map(key=>[key,summarizeLatency(measured.map(row=>row.timing[key]),measured[0].backend,config.warmup,key)]))
  const result={id,config,environment:benchmarkEnvironment(),runtime:{stateBefore:runtimeBefore,durationMs:runtimeMs},backbone:{stateBefore:backboneBefore,durationMs:backboneMs},startup:'A genuinely cold graph/runtime requires a fresh page. Ready services are reuse, not cold load.',firstInvocation:warmup[0].timing,warmup:warmup.map(row=>row.timing),stages,memoryBefore,memoryAfter:getMemory(),target:{warmP95Ms:500,status:config.referenceDevice&&config.sourceKind==='real-photos'?(stages.totalMs.p95Ms<=500?'pass':'fail'):'unverified'},prior785_9ms:'User-reported first prediction from a different experiment. Compare firstInvocation stages with steady-state stages; no cause is assumed.'}
  benchmarkLedger.record('full-image-benchmark',performance.now()-start,result,id);return result
 }catch(error){benchmarkLedger.record('full-image-benchmark',performance.now()-start,{config},id,String(error));throw error}finally{await session.close()}
}
export async function runDatasetBenchmark(source:TrainingDatasetSource,config:BenchmarkConfig){
 const expected={small:90,standard:300,stress:500,current:source.samples.filter(item=>item.classId!==null).length}[config.scenario],actual=source.samples.filter(item=>item.classId!==null).length
 if(expected!==actual)throw Error(`Scenario requires ${expected} labelled images; current data has ${actual}. Import that dataset explicitly; no automatic generation or downsampling.`)
 const id=crypto.randomUUID(),cache=new EmbeddingCache(),before=getMemory(),release=mlOperations.acquire('dataset benchmark preparation');let cold,warm
 try{await loadBackbone();const split=splitDataset(source.classes,source.samples,source.splitConfig);cold=await buildDataset(id,source.classes,source.samples,split,{cache});warm=await buildDataset(id,source.classes,source.samples,split,{cache})}finally{release()}
 const trained=await trainingEngine.start({...source,prepared:warm},DEFAULT_TRAINING_CONFIG)
 if(!trained.artifact)throw Error(trained.run.error?.message??'Training did not complete.')
 const evaluation=await evaluator.evaluate(trained.artifact.id)
 const result={id,config,environment:benchmarkEnvironment(),samples:actual,counts:{train:warm.partitions.train.sampleCount,validation:warm.partitions.validation.sampleCount,test:warm.partitions.test.sampleCount},preparation:{coldMs:cold.durationMs,warmMs:warm.durationMs,coldProgress:cold.progress,warmProgress:warm.progress,speedup:cacheSpeedup(cold.durationMs,warm.durationMs),cacheBytes:cache.byteLength},leakage:warm.leakage,training:trained.run,evaluation:{metrics:evaluation.report.metrics,headTiming:evaluation.headTiming},memoryBefore:before,memoryAfter:getMemory(),modelId:trained.artifact.id,target:{preparationPlusTrainingMs:300000,status:actual===150&&config.referenceDevice&&config.sourceKind==='real-photos'?(cold.durationMs+trained.run.durationMs<=300000?'pass':'fail'):'unverified'},stress500:actual===500?'measured':'pending'}
 // Strip source snapshot IDs/hashes/groups and any sample-derived details from downloaded diagnostics.
 const {snapshot,...runSummary}=result.training;void snapshot
 const sanitized={...result,training:runSummary,preparation:{...result.preparation,coldProgress:{...cold.progress,sampleId:undefined},warmProgress:{...warm.progress,sampleId:undefined}}}
 benchmarkLedger.record('dataset-preparation-training-evaluation',cold.durationMs+warm.durationMs+trained.run.durationMs,sanitized,id);return sanitized
}
