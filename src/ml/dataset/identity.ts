import type { DatasetClass, ImageSampleMetadata } from './types'
// Canonical source metadata, independent of incidental import order. File bytes are identified by SHA-256.
export function sourceSignature(classes: readonly DatasetClass[], samples: readonly ImageSampleMetadata[]): string {
  return JSON.stringify({ classes: [...classes].sort((a,b) => a.id.localeCompare(b.id)), samples: [...samples].sort((a,b) => a.id.localeCompare(b.id)).map(({ id, hash, classId, groupId, width, height, size, filename, mimeType }) => ({ id, hash, classId, groupId, width, height, size, filename, mimeType })) })
}
