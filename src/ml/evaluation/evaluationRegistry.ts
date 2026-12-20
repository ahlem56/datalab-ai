import { EvaluationError } from './types'
import type { EvaluationResult } from './types'
export class EvaluationRegistry {
  private records:readonly EvaluationResult[]=[]
  private consultations=new Map<string,{keys:Set<string>;models:Set<string>}>()
  private listeners=new Set<()=>void>();private revision=0
  subscribe=(listener:()=>void)=>{this.listeners.add(listener);return()=>{this.listeners.delete(listener)}}
  getSnapshot=()=>this.revision
  private emit(){this.revision++;for(const listener of this.listeners)listener()}
  list(){return this.records}
  exportConsultations(){return [...this.consultations].map(([manifestHash,value])=>({manifestHash,keys:[...value.keys],models:[...value.models]}))}
  replace(records:readonly EvaluationResult[],consultations:readonly {manifestHash:string;keys:readonly string[];models:readonly string[]}[]=[]){this.records=Object.freeze([...records].slice(-20));this.consultations=new Map(consultations.map(item=>[item.manifestHash,{keys:new Set(item.keys),models:new Set(item.models)}]));this.emit()}
  find(modelId:string,manifestHash:string){return this.records.find(result=>result.modelId===modelId&&result.manifestHash===manifestHash)}
  exploratory(modelId:string,keys:readonly string[]){const query=new Set(keys);return [...this.consultations.values()].some(item=>[...item.models].some(id=>id!==modelId)&&[...item.keys].some(key=>query.has(key)))}
  consult(manifestHash:string,modelId:string,keys:readonly string[]):'final-held-out'|'exploratory'{
    const exploratory=this.exploratory(modelId,keys)
    let entry=this.consultations.get(manifestHash)
    if(!entry){if(this.consultations.size>=50)throw new EvaluationError('HISTORY_LIMIT','Session consultation limit reached (50 manifests). Keep your records and use genuinely new unseen test data in a new session; reloading alone does not restore independence.');entry={keys:new Set(keys),models:new Set()};this.consultations.set(manifestHash,entry)}
    entry.models.add(modelId);this.emit();return exploratory?'exploratory':'final-held-out'
  }
  store(result:EvaluationResult){this.records=Object.freeze([...this.records,result].slice(-20));this.emit()}
  isNowExploratory(result:EvaluationResult){const keys=this.consultations.get(result.manifestHash)?.keys;return keys?this.exploratory(result.modelId,[...keys]):true}
}
export const evaluationRegistry=new EvaluationRegistry()
