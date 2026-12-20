import { ML_TASKS } from '../types/domain'
import type { ModelArtifact, ModelManifest } from '../types/artifacts'
import { MLError } from '../errors/MLError'
import { canonicalJSON } from './json'
import { ARTIFACT_LIMITS } from './limits'
import { hashBlob } from '../../../utils/hashing'
export const safeArtifactPath = (path: string) => path.length <= 120 && /^[A-Za-z0-9][A-Za-z0-9_./-]*$/.test(path) && path.split('/').every(part => !!part && part !== '.' && part !== '..')
function ensure(value: unknown, message: string): asserts value { if (!value) throw new MLError('ARTIFACT_SCHEMA', message) }
function object(value: unknown): Record<string, unknown> { ensure(value && typeof value === 'object' && !Array.isArray(value), 'Expected an artifact object.'); return value as Record<string, unknown> }
export function assertManifest(value: unknown): asserts value is ModelManifest {
  const m = object(value)
  const keys = ['envelopeVersion', 'task', 'engineId', 'engineVersion', 'algorithmId', 'algorithmVersion', 'modelId', 'createdAt', 'runtime', 'serialization', 'preprocessing', 'inputSchema', 'outputSchema', 'metadata', 'provenance', 'requirements', 'files']
  ensure(Object.keys(m).length === keys.length && keys.every(key => key in m) && canonicalJSON(m).length <= ARTIFACT_LIMITS.maxJsonBytes, 'Unsupported or excessive envelope metadata.')
  ensure(m.envelopeVersion === '2.0.0' && ML_TASKS.some(task => task === m.task), 'Unsupported envelope version/task.')
  for (const key of ['engineId', 'engineVersion', 'algorithmId', 'algorithmVersion', 'modelId', 'createdAt']) ensure(typeof m[key] === 'string' && m[key].length > 0 && m[key].length <= 180, 'Invalid envelope identity.')
  const runtime = object(m.runtime), serialization = object(m.serialization)
  ensure(typeof runtime.id === 'string' && typeof runtime.version === 'string' && typeof serialization.format === 'string' && typeof serialization.version === 'string', 'Runtime and serialization are distinct required identities.')
  const prep = object(m.preprocessing), identity = object(prep.identity), provenance = object(m.provenance)
  ensure(typeof identity.id === 'string' && typeof identity.version === 'string' && typeof provenance.runId === 'string' && typeof provenance.snapshotId === 'string' && Array.isArray(provenance.evaluationIds) && provenance.evaluationIds.length <= 20 && provenance.evaluationIds.every(id => typeof id === 'string'), 'Invalid preprocessing/provenance.')
  ensure(prep.kind === 'fixed' || prep.kind === 'fitted', 'Preprocessing state kind is required.')
  if (prep.kind === 'fixed') ensure('configuration' in prep && !('fittedOn' in prep), 'Fixed preprocessing cannot claim fitted state.')
  else { const fitted = object(prep.fittedOn); ensure(fitted.snapshotId === provenance.snapshotId && fitted.partition === (m.task === 'clustering' ? 'fit' : 'train') && 'parameters' in prep, 'Fitted preprocessing must reference this model’s training/fit partition only.') }
  const input = object(m.inputSchema), output = object(m.outputSchema)
  ensure(input.kind === (m.task === 'image-classification' ? 'image' : m.task === 'text-classification' ? 'text' : m.task === 'clustering' ? 'vector' : 'row'), 'Input schema is incompatible with task.')
  ensure(output.kind === (m.task === 'regression' ? 'numerical' : m.task === 'clustering' ? 'cluster' : 'classification'), 'Output schema is incompatible with task.')
  if (output.kind === 'classification') ensure(Array.isArray(output.classes) && output.classes.length >= 2 && output.classes.length <= 100 && output.classes.every((value, index) => { const entry = object(value); return typeof entry.classId === 'string' && typeof entry.name === 'string' && entry.index === index }), 'Invalid frozen output mapping.')
  if (output.kind === 'numerical') ensure(typeof output.target === 'string', 'Numerical target schema is required.')
  if (output.kind === 'cluster') ensure(Number.isInteger(output.count) && Number(output.count) >= 1 && Number(output.count) <= 100, 'Invalid cluster output schema.')
  ensure(Array.isArray(m.requirements) && m.requirements.every(value => typeof value === 'string'), 'Invalid compatibility requirements.')
  object(m.metadata)
  const files = object(m.files)
  ensure(Object.keys(files).length > 0 && Object.keys(files).length <= ARTIFACT_LIMITS.maxEntries - 2 && Object.entries(files).every(([path, hash]) => safeArtifactPath(path) && !['manifest.json', 'checksums.json'].includes(path) && typeof hash === 'string' && /^[a-f0-9]{64}$/.test(hash)), 'Invalid file paths or SHA-256 values.')
}
export async function fileHash(bytes: Uint8Array) { return hashBlob(new Blob([bytes.slice().buffer])) }
export async function assertArtifact(value: unknown, allowedFiles?: readonly string[]): Promise<ModelArtifact> {
  const artifact = object(value); assertManifest(artifact.manifest); const files = object(artifact.files), manifest = artifact.manifest
  ensure(Object.keys(artifact).length === 2 && Object.keys(files).length === Object.keys(manifest.files).length && Object.keys(files).every(path => path in manifest.files), 'Artifact files differ from manifest.')
  if (allowedFiles) ensure(allowedFiles.length === Object.keys(files).length && allowedFiles.every(path => path in files), 'Serializer file set does not match the selected format.')
  let total = 0
  for (const [path, bytes] of Object.entries(files)) { ensure(bytes instanceof Uint8Array && bytes.byteLength <= (path.endsWith('.bin') ? ARTIFACT_LIMITS.maxWeightBytes : ARTIFACT_LIMITS.maxJsonBytes), 'File exceeds byte budget.'); total += bytes.byteLength; ensure(total <= ARTIFACT_LIMITS.maxExpandedBytes && await fileHash(bytes) === manifest.files[path], `Artifact integrity failed: ${path}`) }
  // Full structural and binary validation above establishes the public, framework-free representation.
  const verified: Record<string, Uint8Array> = Object.create(null)
  for (const [path, bytes] of Object.entries(files)) { ensure(bytes instanceof Uint8Array, 'Expected bytes.'); verified[path] = bytes }
  return { manifest, files: verified }
}
