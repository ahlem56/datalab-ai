export type InterfaceMode='beginner'|'expert'
const KEY='datalab-interface-mode-v1'
export class InterfacePreference {
 private mode:InterfaceMode='beginner';private listeners=new Set<()=>void>();private storage?:Storage
 constructor(storage?:Storage){this.storage=storage;try{if(storage?.getItem(KEY)==='expert')this.mode='expert'}catch{/* Session preference remains usable when storage is unavailable. */}}
 getSnapshot=()=>this.mode
 subscribe=(listener:()=>void)=>{this.listeners.add(listener);return()=>{this.listeners.delete(listener)}}
 set(mode:InterfaceMode){if(mode!=='beginner'&&mode!=='expert')return;this.mode=mode;try{this.storage?.setItem(KEY,mode)}catch{/* Never block a project operation for an optional interface preference. */}for(const listener of this.listeners)listener()}
 sync(value:string|null){this.mode=value==='expert'?'expert':'beginner';for(const listener of this.listeners)listener()}
}
let storage:Storage|undefined;try{if(typeof localStorage!=='undefined')storage=localStorage}catch{/* Optional browser preference only. */}
export const interfacePreference=new InterfacePreference(storage)
if(typeof window!=='undefined')window.addEventListener('storage',event=>{if(event.key===KEY)interfacePreference.sync(event.newValue)})
