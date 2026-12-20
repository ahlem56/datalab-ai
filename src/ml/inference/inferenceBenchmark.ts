import { predictor, Predictor } from './predictor'
import { InferenceError } from './types'
import type { InferenceBenchmark } from './types'
export function summarizeLatency(values:readonly number[],backend:string,warmupIterations:number,scope:string):InferenceBenchmark{
  if(!values.length||values.some(value=>!Number.isFinite(value)||value<0))throw new InferenceError('BENCHMARK','Use nonempty finite nonnegative timing measurements.')
  const sorted=[...values].sort((a,b)=>a-b),percentile=(p:number)=>sorted[Math.max(0,Math.ceil(sorted.length*p)-1)]
  const middle=Math.floor(sorted.length/2),median=sorted.length%2?sorted[middle]:(sorted[middle-1]+sorted[middle])/2
  return Object.freeze({count:values.length,meanMs:values.reduce((sum,value)=>sum+value,0)/values.length,p50Ms:median,p95Ms:percentile(.95),minMs:sorted[0],maxMs:sorted.at(-1)!,backend,warmupIterations,scope})
}
export async function benchmarkImage(file:File,modelId:string,iterations=5,warmup=1,service:Predictor=predictor,signal?:AbortSignal){
  if(!Number.isInteger(iterations)||iterations<1||iterations>20||!Number.isInteger(warmup)||warmup<0||warmup>3)throw new InferenceError('BENCHMARK','Use 1–20 measured predictions and 0–3 warm-ups.')
  const session=service.openSession(modelId,'inference benchmark'),times:number[]=[];let backend=''
  try{for(let i=0;i<warmup+iterations;i++){if(signal?.aborted)throw new InferenceError('CANCELLED','Benchmark cancelled.');const result=await session.predictImage(file);backend=result.backend;if(i>=warmup)times.push(result.timing.totalMs);await new Promise<void>(resolve=>setTimeout(resolve,0))}
    if(signal?.aborted)throw new InferenceError('CANCELLED','Benchmark cancelled.')
    return Object.freeze({...summarizeLatency(times,backend,warmup,'end-to-end image decode + RGB/MobileNet + classification head + output; warm-ups excluded'),modelId})
  }finally{await session.close()}
}
