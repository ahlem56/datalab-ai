import { ARCHIVE_PATHS, extractBounded } from './archiveContainer'
export { ARCHIVE_PATHS, crc32, inspectZipDirectory, extractBounded } from './archiveContainer'
import { parseJSON,canonicalJSON } from '../persistence/json'
import { validateSerialized,requireValue } from '../persistence/compatibilityValidator'
import { validateIntegrity,sha256 } from '../persistence/integrityValidator'
import { FORMAT_VERSION,PersistenceError,STORAGE_POLICY } from '../persistence/types'
import type { SerializedModelArtifact } from '../persistence/types'
export async function validateArchive(blob:Blob):Promise<{artifact:SerializedModelArtifact;files:Record<string,Uint8Array>}>{
  if(blob.size>STORAGE_POLICY.maxArchiveBytes)throw new PersistenceError('ZIP_SIZE','ZIP exceeds the 16 MiB compressed limit.')
  const files=await extractBounded(new Uint8Array(await blob.arrayBuffer()))
  const checksumDocument=parseJSON(files['checksums.json']) as {formatVersion?:unknown;files?:Record<string,unknown>;artifactChecksums?:SerializedModelArtifact['checksums']}
  requireValue(checksumDocument?.formatVersion===FORMAT_VERSION&&!!checksumDocument.files&&Object.keys(checksumDocument.files).length===ARCHIVE_PATHS.length-1,'Invalid archive checksums document.')
  for(const path of ARCHIVE_PATHS)if(path!=='checksums.json')requireValue(checksumDocument.files[path]===await sha256(files[path]),`Archive integrity failed: ${path}`)
  const model=parseJSON(files['model.json']) as {format?:unknown;modelTopology?:unknown;weightsManifest?:{paths?:unknown;weights?:unknown}[]}
  requireValue(model.format==='layers-model'&&Array.isArray(model.weightsManifest)&&model.weightsManifest.length===1&&canonicalJSON(model.weightsManifest[0].paths)==='["weights.bin"]','Invalid model weights manifest; remote paths are not allowed.')
  const artifact={manifest:parseJSON(files['manifest.json']),metadata:parseJSON(files['metadata.json']),topology:model.modelTopology,weightSpecs:model.weightsManifest[0].weights,weightData:files['weights.bin'].slice().buffer,checksums:checksumDocument.artifactChecksums} as SerializedModelArtifact
  validateSerialized(artifact);await validateIntegrity(artifact)
  for(const [file,value] of [['labels.json',artifact.manifest.classes],['backbone.json',artifact.manifest.backbone],['preprocessing.json',artifact.manifest.preprocessing],['training-history.json',artifact.metadata.training],['evaluation.json',artifact.metadata.evaluations]] as const)requireValue(canonicalJSON(parseJSON(files[file]))===canonicalJSON(value),`Conflicting duplicate metadata: ${file}`)
  // Example JS/HTML are checked as inert bytes, never imported/evaluated or carried into model records.
  return {artifact,files}
}
