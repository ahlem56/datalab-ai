import { prepareImage, validateImageFile } from '../preprocessing'
import { hashBlob } from '../../utils/hashing'
import { DATASET_LIMITS } from './config'
import type { ImageSample, ImportSummary } from './types'

async function thumbnail(element: HTMLImageElement): Promise<Blob> {
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, 128 / Math.max(element.naturalWidth, element.naturalHeight))
  canvas.width = Math.max(1, Math.round(element.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(element.naturalHeight * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Cannot create image preview.')
  context.drawImage(element, 0, 0, canvas.width, canvas.height)
  try { return await new Promise<Blob>((resolve,reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Cannot encode preview.')), 'image/webp', .75)) }
  finally { canvas.width=0; canvas.height=0 }
}
export async function importImages(files: readonly File[], existingCount: number, classId: string | null, onProgress?: (processed: number, total: number) => void, signal?: AbortSignal): Promise<{ samples: ImageSample[]; summary: ImportSummary }> {
  const samples: ImageSample[] = [], summary: ImportSummary = { selected: files.length, imported: 0, rejected: 0, reasons: [] }
  for (let index=0; index<files.length; index++) {
    const file=files[index]
    if (signal?.aborted) {
      for (const remaining of files.slice(index)) { summary.rejected++; summary.reasons.push({ filename: remaining.name, reason: 'Import cancelled.' }) }
      onProgress?.(files.length,files.length)
      break
    }
    try {
      if (signal?.aborted) throw new Error('Import cancelled.')
      if (existingCount + samples.length >= DATASET_LIMITS.maxImages) throw new Error('Dataset limit of 500 images reached.')
      const mimeType = await validateImageFile(file)
      const image = await prepareImage(file)
      try {
        if (signal?.aborted) throw new Error('Import cancelled.')
        const preview = await thumbnail(image.element)
        const hash = await hashBlob(file)
        const id = crypto.randomUUID()
        samples.push(Object.freeze({ id, filename: file.name, file, size: file.size, width: image.width, height: image.height, mimeType, classId, hash, groupId: id, importedAt: new Date().toISOString(), preview }))
        summary.imported++
      } finally { image.dispose() }
    } catch (error) { summary.rejected++; summary.reasons.push({ filename: file.name, reason: String(error) }) }
    onProgress?.(summary.imported + summary.rejected, files.length)
    await new Promise<void>((resolve) => setTimeout(resolve,0))
  }
  return { samples, summary }
}
