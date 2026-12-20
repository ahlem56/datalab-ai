import { fitLocal } from './execution'
import type { TabularFitInput } from './execution'
import type { ClassificationAlgorithmConfiguration } from './types'
self.onmessage=async(event:MessageEvent<{token:string;input:TabularFitInput;config:ClassificationAlgorithmConfiguration}>)=>{const {token,input,config}=event.data;try{const model=await fitLocal(input,config,{cancelled:()=>false,yield:()=>Promise.resolve(),progress:(completed,total,loss)=>{if(completed===1||completed===total||completed%10===0)self.postMessage({token,kind:'progress',completed,total,loss})}});self.postMessage({token,kind:'result',model})}catch(error){self.postMessage({token,kind:'error',error:String(error)})}}
