import { zipSync } from 'fflate'
import { extractBounded } from './archiveContainer'
import { safeArtifactPath, assertArtifact, assertManifest, fileHash } from '../core/serialization/artifacts'
import { jsonBytes, parseJSON } from '../core/serialization/json'
import { ARTIFACT_LIMITS } from '../core/serialization/limits'
import { MLError } from '../core/errors/MLError'
import type { ModelArtifact } from '../core/types/artifacts'
const policy = { allowed: safeArtifactPath, required: ['manifest.json', 'checksums.json'] }
export async function exportModelArchive(artifact: ModelArtifact): Promise<Blob> {
  const verified = await assertArtifact(artifact), files = { ...verified.files, 'manifest.json': jsonBytes(verified.manifest) }, hashes: Record<string, string> = {}
  for (const [path, bytes] of Object.entries(files)) hashes[path] = await fileHash(bytes)
  const output = zipSync({ ...files, 'checksums.json': jsonBytes({ envelopeVersion: '2.0.0', files: hashes }) }, { level: 6 })
  if (output.byteLength > ARTIFACT_LIMITS.maxArchiveBytes) throw new MLError('ZIP_SIZE', 'Export exceeds compressed archive limit.')
  // The same container safety and actual expansion caps apply on write and read.
  await extractBounded(output, policy)
  return new Blob([output.slice().buffer], { type: 'application/zip' })
}
export async function inspectModelArchive(blob: Blob): Promise<{ readonly kind: 'legacy-image'; readonly blob: Blob } | { readonly kind: 'envelope'; readonly artifact: ModelArtifact }> {
  if (blob.size > ARTIFACT_LIMITS.maxArchiveBytes) throw new MLError('ZIP_SIZE', 'Archive exceeds compressed size limit.')
  const files = await extractBounded(new Uint8Array(await blob.arrayBuffer()), policy), manifest = parseJSON(files['manifest.json'])
  if (manifest && typeof manifest === 'object' && 'formatVersion' in manifest && manifest.formatVersion === '1.0.0' && 'task' in manifest && manifest.task === 'image-classification') return { kind: 'legacy-image', blob }
  assertManifest(manifest)
  const rawChecks = parseJSON(files['checksums.json'])
  if (!rawChecks || typeof rawChecks !== 'object' || !('envelopeVersion' in rawChecks) || rawChecks.envelopeVersion !== '2.0.0' || !('files' in rawChecks) || !rawChecks.files || typeof rawChecks.files !== 'object') throw new MLError('ARCHIVE_CHECKSUMS', 'Invalid archive checksums.')
  const hashes = new Map(Object.entries(rawChecks.files)), expected = Object.keys(files).filter(path => path !== 'checksums.json')
  if (hashes.size !== expected.length) throw new MLError('ARCHIVE_CHECKSUMS', 'Archive checksum file set differs.')
  for (const path of expected) if (hashes.get(path) !== await fileHash(files[path])) throw new MLError('ARCHIVE_CHECKSUMS', `Archive integrity failed: ${path}`)
  const { 'manifest.json': manifestBytes, 'checksums.json': checksumBytes, ...payload } = files; void manifestBytes; void checksumBytes
  return { kind: 'envelope', artifact: await assertArtifact({ manifest, files: payload }) }
}
