import { canonicalJSON } from './json'
import { PersistenceError } from './types'
import type { ArtifactChecksums, ModelIntegrityResult, SerializedModelArtifact } from './types'
export async function sha256(value:string|ArrayBuffer|Uint8Array):Promise<string>{const bytes=typeof value==='string'?new TextEncoder().encode(value):value instanceof Uint8Array?value.slice():new Uint8Array(value);const digest=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('')}
export async function artifactHashes(artifact:Omit<SerializedModelArtifact,'checksums'>):Promise<ArtifactChecksums>{
  return {topology:await sha256(canonicalJSON(artifact.topology)),weightSpecs:await sha256(canonicalJSON(artifact.weightSpecs)),weights:await sha256(artifact.weightData),metadata:await sha256(canonicalJSON(artifact.metadata)),manifest:await sha256(canonicalJSON(artifact.manifest))}
}
export async function validateIntegrity(artifact:SerializedModelArtifact):Promise<ModelIntegrityResult>{
  const actual=await artifactHashes(artifact)
  for(const key of Object.keys(actual) as (keyof ArtifactChecksums)[])if(actual[key]!==artifact.checksums?.[key] || key!=='manifest'&&actual[key]!==artifact.manifest.integrity[key])throw new PersistenceError('CHECKSUM',`Integrity verification failed for ${key}. Checksums do not establish authenticity.`)
  return Object.freeze({valid:true,checked:Object.freeze(Object.keys(actual))})
}
