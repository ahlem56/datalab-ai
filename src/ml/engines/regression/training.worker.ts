import {fitRegressionLocal} from './execution'
import type {RegressionFitInput} from './execution'
import type {RegressionTrainingConfiguration} from './types'
self.onmessage=async(event:MessageEvent<{token:string;input:RegressionFitInput;config:RegressionTrainingConfiguration}>)=>{const {token,input,config}=event.data;try{const model=await fitRegressionLocal(input,config,{cancelled:()=>false,yield:()=>Promise.resolve(),progress:(completed,total,stage)=>self.postMessage({token,kind:'progress',completed,total,stage})});self.postMessage({token,kind:'result',model})}catch(error){self.postMessage({token,kind:'error',error:String(error)})}}
