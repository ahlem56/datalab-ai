/// <reference lib="webworker" />
import {textTrainingInput} from '../../training/structuredInput'
import {prepareText,restoreTextPrepared} from './preparation'
import type {TextPreparationInput} from './preparationExecution'
import type {PreparedTextDataset,TextPreprocessingConfiguration} from './types'
self.onmessage=(event:MessageEvent<{token:string;input:TextPreparationInput;config:TextPreprocessingConfiguration}>)=>{const {token,input,config}=event.data;try{self.postMessage({token,kind:'progress',completed:0,total:1,stage:input.snapshot?'Restoring frozen sparse features':'Cleaning, splitting, fitting training vocabulary and transforming'});const model=input.trainingOnly&&input.snapshot?textTrainingInput(input.dataset,input.snapshot):input.snapshot?restoreTextPrepared(input.dataset,input.snapshot):prepareText(input.dataset,config,(stage,completed,total)=>self.postMessage({token,kind:'progress',stage,completed,total}));self.postMessage({token,kind:'result',model},[model.train.y.buffer,model.validation.y.buffer,...('test'in model?[(model as PreparedTextDataset).test.y.buffer]:[])])}catch(error){self.postMessage({token,kind:'error',error:String(error)})}}
