import { MLError as PersistenceError } from '../errors/MLError'
import { ARTIFACT_LIMITS as STORAGE_POLICY } from './limits'
export function canonicalJSON(value:unknown):string{
  function normalize(item:unknown,depth:number):unknown{
    if(depth>24)throw new PersistenceError('JSON_DEPTH','JSON nesting exceeds the supported limit.')
    if(item===null||typeof item==='string'||typeof item==='boolean')return item
    if(typeof item==='number'){if(!Number.isFinite(item))throw new PersistenceError('JSON_NUMBER','Metadata contains a non-finite number.');return item}
    if(Array.isArray(item))return item.map(value=>normalize(value,depth+1))
    if(typeof item==='object'&&item){return Object.fromEntries(Object.keys(item).sort().filter(key=>(item as Record<string,unknown>)[key]!==undefined).map(key=>{if(['__proto__','constructor','prototype'].includes(key))throw new PersistenceError('JSON_KEY','Unsafe metadata key.');return [key,normalize((item as Record<string,unknown>)[key],depth+1)]}))}
    throw new PersistenceError('JSON_TYPE','Unsupported metadata value.')
  }
  return JSON.stringify(normalize(value,0))
}
export function parseJSON(bytes:Uint8Array):unknown{if(bytes.byteLength>STORAGE_POLICY.maxJsonBytes)throw new PersistenceError('JSON_SIZE','JSON artifact is too large.');try{const value:unknown=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));canonicalJSON(value);return value}catch(error){throw new PersistenceError('JSON',`Invalid bounded JSON artifact: ${String(error)}`)}}
export const cloneJSON=<T>(value:T):T=>JSON.parse(canonicalJSON(value)) as T
export function freezeJSON<T>(value:T):T{if(value&&typeof value==='object'){for(const item of Object.values(value))freezeJSON(item);Object.freeze(value)}return value}
export const jsonBytes=(value:unknown)=>new TextEncoder().encode(canonicalJSON(value))
