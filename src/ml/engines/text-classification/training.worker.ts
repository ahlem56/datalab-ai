/// <reference lib="webworker" />
import {fitNLPLocal} from './runtime'
import type {NLPFitInput} from './runtime'
import type {NLPTrainingConfiguration} from './types'
self.onmessage=async(event:MessageEvent<{token:string;input:NLPFitInput;config:NLPTrainingConfiguration}>)=>{const {token,input,config}=event.data;try{const model=await fitNLPLocal(input,config,{cancelled:()=>false,progress:(completed,total,loss)=>self.postMessage({token,kind:'progress',completed,total,loss}),yield:()=>Promise.resolve()});self.postMessage({token,kind:'result',model})}catch(error){self.postMessage({token,kind:'error',error:String(error)})}}
