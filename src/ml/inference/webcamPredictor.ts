import { predictor, Predictor, PredictionSession } from './predictor'
import { InferenceError } from './types'
import type { PredictionResult, WebcamStatus } from './types'
export interface WebcamState {readonly status:WebcamStatus;readonly error?:string;readonly frequencyHz:number;readonly predictions:number}
export class WebcamPredictor {
  private session?:PredictionSession;private stream?:MediaStream;private video?:HTMLVideoElement
  private timer?:ReturnType<typeof setTimeout>;private pending?:Promise<void>;private generation=0
  private state:WebcamState=Object.freeze({status:'idle',frequencyHz:0,predictions:0})
  private listeners=new Set<()=>void>();private ending?:()=>void;private service:Predictor
  constructor(service:Predictor=predictor){this.service=service}
  getSnapshot=()=>this.state
  subscribe=(listener:()=>void)=>{this.listeners.add(listener);return()=>{this.listeners.delete(listener)}}
  private update(changes:Partial<WebcamState>){this.state=Object.freeze({...this.state,...changes});for(const listener of this.listeners)listener()}
  async start(video:HTMLVideoElement,modelId:string,onResult:(result:PredictionResult)=>void,threshold:()=>number=()=>.7,getMedia:(constraints:MediaStreamConstraints)=>Promise<MediaStream>=(constraints)=>navigator.mediaDevices.getUserMedia(constraints),cadenceMs=350){
    if(this.state.status==='starting'||this.state.status==='running'||this.state.status==='stopping')throw new InferenceError('CAMERA_BUSY','Stop the current camera session first.')
    if(!globalThis.isSecureContext)throw new InferenceError('CAMERA_CONTEXT','Camera access requires HTTPS or localhost.')
    if(!navigator.mediaDevices?.getUserMedia)throw new InferenceError('CAMERA_UNSUPPORTED','This browser does not support camera access.')
    const generation=++this.generation;this.update({status:'starting',error:undefined,predictions:0,frequencyHz:0})
    try{
      this.session=this.service.openSession(modelId,'webcam inference');this.video=video
      const stream=await getMedia({video:{width:{ideal:640},height:{ideal:480}},audio:false})
      if(generation!==this.generation){stream.getTracks().forEach(track=>track.stop());return}
      this.stream=stream;video.srcObject=stream;video.muted=true;video.playsInline=true
      this.ending=()=>{void this.stop('Camera disconnected.')}
      stream.getVideoTracks().forEach(track=>track.addEventListener('ended',this.ending!))
      if(stream.getVideoTracks().some(track=>track.readyState==='ended'))throw new InferenceError('CAMERA_DISCONNECTED','The camera disconnected before preview startup.')
      let startupTimer:ReturnType<typeof setTimeout>|undefined
      try{await Promise.race([video.play(),new Promise<never>((_,reject)=>{startupTimer=setTimeout(()=>reject(new InferenceError('CAMERA_STARTUP','Camera preview did not receive frames within 10 seconds.')),10000)})])}
      finally{if(startupTimer!==undefined)clearTimeout(startupTimer)}
      if(generation!==this.generation)return
      this.update({status:'running'})
      let previous=performance.now()
      const tick=()=>{
        if(generation!==this.generation||this.state.status!=='running')return
        const start=performance.now()
        const work=(async()=>{
          try{
            if(video.readyState<2){this.timer=setTimeout(tick,100);return}
            const result=await this.session!.predictPixels(video,{threshold:threshold()})
            if(generation!==this.generation)return
            const now=performance.now();this.update({predictions:this.state.predictions+1,frequencyHz:1000/Math.max(1,now-previous)});previous=now;onResult(result)
            this.timer=setTimeout(tick,Math.max(0,cadenceMs-(performance.now()-start)))
          }catch(error){if(generation===this.generation)void this.stop(String(error))}
        })()
        this.pending=work;void work.finally(()=>{if(this.pending===work)this.pending=undefined})
      }
      tick()
    }catch(error){if(generation===this.generation){await this.stop(String(error));throw error}}
  }
  async stop(error?:string){
    ++this.generation;if(this.timer!==undefined)clearTimeout(this.timer);this.timer=undefined
    const session=this.session;this.session=undefined
    this.update({status:'stopping'})
    if(this.stream){for(const track of this.stream.getTracks()){if(this.ending)track.removeEventListener('ended',this.ending);track.stop()}this.stream=undefined}
    if(this.video){this.video.pause();this.video.srcObject=null;this.video=undefined}
    await session?.close()
    this.update({status:error?'error':'stopped',error})
  }
}
