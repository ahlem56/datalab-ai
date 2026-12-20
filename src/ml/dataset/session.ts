import { DEFAULT_SPLIT } from './config'
import type { TrainingDatasetSource } from '../training/types'
// Session bridge: original arrays/files stay owned by DatasetPrototype; no matrix copy.
class PreparedDatasetSession {
  private value:TrainingDatasetSource={classes:[],samples:[],splitConfig:DEFAULT_SPLIT}
  private listeners=new Set<()=>void>()
  getSnapshot=()=>this.value
  subscribe=(listener:()=>void)=>{this.listeners.add(listener);return()=>{this.listeners.delete(listener)}}
  publish(value:TrainingDatasetSource){this.value=Object.freeze(value);for(const listener of this.listeners)listener()}
}
export const preparedDatasetSession=new PreparedDatasetSession()
