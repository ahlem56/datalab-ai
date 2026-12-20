import { prepareImage } from '../preprocessing'
import { extractEmbedding } from '../embeddings'
import { PREPROCESSING_ID } from '../config'
import { BACKBONE_ID, DATASET_LIMITS } from './config'
import { encodeLabel } from './labelEncoder'
import { DatasetPreparationError } from './types'
import type { FeatureSample, ImageSample, LabelMapping, PreparationProgress } from './types'

export class EmbeddingCache {
  private entries = new Map<string, Float32Array>()
  private bytes = 0
  private readonly maxBytes: number
  private readonly maxEntries: number
  constructor(maxBytes: number = DATASET_LIMITS.cacheBytes, maxEntries: number = DATASET_LIMITS.cacheEntries) { this.maxBytes=maxBytes; this.maxEntries=maxEntries }
  get size() { return this.entries.size }
  get byteLength() { return this.bytes }
  get(key: string): Float32Array | undefined {
    const value = this.entries.get(key)
    if (!value) return undefined
    this.entries.delete(key); this.entries.set(key, value)
    return value.slice()
  }
  set(key: string, value: Float32Array) {
    if (value.byteLength > this.maxBytes || !this.maxEntries) return
    const previous = this.entries.get(key)
    if (previous) { this.bytes -= previous.byteLength; this.entries.delete(key) }
    this.entries.set(key, value.slice()); this.bytes += value.byteLength
    while (this.bytes > this.maxBytes || this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next().value!
      this.bytes -= this.entries.get(oldest)!.byteLength; this.entries.delete(oldest)
    }
  }
  clear() { this.entries.clear(); this.bytes=0 }
  delete(key:string){const value=this.entries.get(key);if(value){this.bytes-=value.byteLength;this.entries.delete(key)}}
}
export const sessionEmbeddingCache = new EmbeddingCache()
export const cacheKey = (hash: string, backbone = BACKBONE_ID, preprocessing = PREPROCESSING_ID) => JSON.stringify([hash, backbone, preprocessing])
export type ImageExtractor = (sample: ImageSample) => Promise<{ values: Float32Array; durationMs: number }>
const browserExtractor: ImageExtractor = async (sample) => {
  const image = await prepareImage(sample.file)
  try { return await extractEmbedding(image) }
  finally { image.dispose() }
}
export interface ExtractionOptions {
  readonly signal?: AbortSignal
  readonly onProgress?: (progress: PreparationProgress) => void
  readonly cache?: EmbeddingCache
  // Injection boundary for isolated orchestration tests. Production uses the real browser pipeline.
  readonly extract?: ImageExtractor
}
function checkCancellation(signal?: AbortSignal) {
  if (signal?.aborted) throw new DatasetPreparationError('CANCELLED', 'Preparation cancelled. Source images and valid cache entries are preserved.')
}
export async function extractFeatures(samples: readonly ImageSample[], mapping: LabelMapping, options: ExtractionOptions = {}) {
  const cache = options.cache ?? sessionEmbeddingCache, extract = options.extract ?? browserExtractor
  const start = performance.now(), features: FeatureSample[] = []
  let dimension = 0, hits = 0, misses = 0
  let progress: PreparationProgress = { processed: 0, total: samples.length, elapsedMs: 0, imageMs: 0, cacheHits: 0, cacheMisses: 0, newlyExtracted: 0, reused: 0 }
  options.onProgress?.(progress)
  for (const sample of samples) {
    checkCancellation(options.signal)
    if (!sample.classId) throw new DatasetPreparationError('UNKNOWN_LABEL', 'Cannot extract supervised features for an unlabeled image.', sample.id)
    const label = encodeLabel(mapping,sample.classId)
    const key = cacheKey(sample.hash), cached = cache.get(key), imageStart = performance.now()
    let values: Float32Array, durationMs: number
    try {
      if (cached) { values=cached; durationMs=performance.now()-imageStart; hits++ }
      else { misses++; const result = await extract(sample); values=result.values; durationMs=result.durationMs }
      if (!values.length || !values.every(Number.isFinite) || dimension && values.length !== dimension) throw new DatasetPreparationError('EMBEDDING', 'Embeddings must be finite, nonempty and have a consistent dimension.', sample.id)
      dimension=values.length
      if (!cached) cache.set(key,values)
    } catch (error) {
      if (error instanceof DatasetPreparationError) throw error
      throw new DatasetPreparationError('EXTRACTION', `Feature extraction failed for ${sample.filename}: ${String(error)}`, sample.id)
    }
    checkCancellation(options.signal)
    features.push({ sampleId: sample.id, label, values, durationMs, cached: !!cached })
    progress = Object.freeze({ processed: features.length, total: samples.length, elapsedMs: performance.now()-start, imageMs: durationMs, cacheHits: hits, cacheMisses: misses, newlyExtracted: misses, reused: hits, sampleId: sample.id })
    options.onProgress?.(progress)
    // Release the event loop between safe, sequential extraction steps.
    await new Promise<void>((resolve) => setTimeout(resolve,0))
  }
  checkCancellation(options.signal)
  return { features, dimension, progress }
}
