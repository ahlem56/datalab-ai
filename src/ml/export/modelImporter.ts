import { validateArchive } from './archiveValidator'
import { modelRepository,ModelRepository } from '../persistence/modelRepository'
import { benchmarkLedger } from '../benchmark/benchmarkReport'
import { mlOperations } from '../operationCoordinator'
import type { ModelImportResult } from '../persistence/types'
export async function inspectArchive(blob:Blob){const release=mlOperations.acquire('archive validation'),start=performance.now();try{const result=await validateArchive(blob);benchmarkLedger.record('zip-validation',performance.now()-start,{archiveBytes:blob.size});return result.artifact}catch(error){benchmarkLedger.record('zip-validation',performance.now()-start,{archiveBytes:blob.size},'standalone-operation',String(error));throw error}finally{release()}}
export async function importModel(blob:Blob,repository:ModelRepository=modelRepository):Promise<ModelImportResult>{const start=performance.now(),artifact=await inspectArchive(blob),recordId=await repository.storeArtifact(artifact,'archive');const result=Object.freeze({recordId,originalModelId:artifact.manifest.modelId,durationMs:performance.now()-start,artifact});benchmarkLedger.record('zip-import',result.durationMs,{recordId,originalModelId:result.originalModelId,archiveBytes:blob.size});return result}
