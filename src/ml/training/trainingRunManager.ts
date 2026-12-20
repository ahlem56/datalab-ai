import { TRAINING_LIMITS } from './config'
import type { TrainingRun } from './types'
export class TrainingRunManager {
  private runs:readonly TrainingRun[]=[]
  private listeners=new Set<() => void>()
  subscribe=(listener:()=>void) => {this.listeners.add(listener);return()=>{this.listeners.delete(listener)}}
  getSnapshot=()=>this.runs
  replace(runs:readonly TrainingRun[]){this.runs=Object.freeze([...runs].slice(-TRAINING_LIMITS.historyRuns));for(const listener of this.listeners)listener()}
  save(run:TrainingRun,retainedIds:readonly string[]=[]):TrainingRun {
    const next=[...this.runs.filter((item)=>item.id!==run.id),Object.freeze(run)]
    while(next.length>TRAINING_LIMITS.historyRuns) {
      const index=next.findIndex((item)=>item.id!==run.id && (!item.modelId || !retainedIds.includes(item.modelId)))
      if(index<0)break
      next.splice(index,1)
    }
    this.runs=Object.freeze(next);for(const listener of this.listeners)listener()
    return run
  }
}
