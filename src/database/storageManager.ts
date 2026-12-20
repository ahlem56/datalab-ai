import { STORAGE_POLICY } from '../ml/persistence/types'
import type { StorageUsage } from '../ml/persistence/types'
export async function storageUsage(models:number,artifactBytes:number,available=true,error?:string):Promise<StorageUsage>{
  let usage:number|null=null,quota:number|null=null,persistent:boolean|null=null
  try{if(typeof navigator!=='undefined'&&navigator.storage){const estimate=await navigator.storage.estimate();usage=estimate.usage ?? null;quota=estimate.quota ?? null;if(navigator.storage.persisted)persistent=await navigator.storage.persisted()}}catch{/* Browser estimate may be unavailable even when IndexedDB works. */}
  return Object.freeze({available,models,artifactBytes,usage,quota,persistent,error})
}
export const storagePolicyDescription=`At most ${STORAGE_POLICY.maxModels} saved heads and ${STORAGE_POLICY.maxTotalBytes/1024/1024} MiB of application artifacts. No automatic eviction. Browser storage can still be cleared or evicted and is not automatically encrypted; keep independent ZIP backups.`
