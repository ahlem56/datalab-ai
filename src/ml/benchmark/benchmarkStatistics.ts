export {summarizeLatency as benchmarkStatistics} from '../inference/inferenceBenchmark'
export function cacheSpeedup(coldMs:number|null,warmMs:number|null):number|null{return coldMs!==null&&warmMs!==null&&Number.isFinite(coldMs)&&Number.isFinite(warmMs)&&coldMs>=0&&warmMs>0?coldMs/warmMs:null}
export const serializedBytes=(jsonSize:number,weightBytes:number)=>jsonSize+weightBytes
export function targetStatus(value:number|null,target:number,applicable:boolean):'pass'|'fail'|'unverified'{return !applicable||value===null||!Number.isFinite(value)?'unverified':value<=target?'pass':'fail'}
