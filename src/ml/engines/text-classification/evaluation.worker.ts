/// <reference lib="webworker" />
import {evaluateText} from './runtime'
import type {NLPTrainedModel,PreparedTextDataset} from './types'
self.onmessage=(event:MessageEvent<{token:string;input:{model:NLPTrainedModel;prepared:Pick<PreparedTextDataset,'snapshot'|'test'>;exploratory:boolean}}>)=>{const {token,input}=event.data;try{self.postMessage({token,kind:'progress',completed:0,total:1,stage:'Scoring reserved sparse test vectors'});const model=evaluateText(input.model,input.prepared,input.exploratory);self.postMessage({token,kind:'result',model})}catch(error){self.postMessage({token,kind:'error',error:String(error)})}}
