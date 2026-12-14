import * as tf from '@tensorflow/tfjs'
import { loadBackbone } from './backbone'
import { PREPROCESSING_ID } from './config'
import type { EmbeddingResult, PreparedImage } from './types'
export async function extractEmbedding(image: PreparedImage): Promise<EmbeddingResult> {
  const model = await loadBackbone()
  const tensorsBefore = tf.memory().numTensors
  const start = performance.now()
  // RGB [0,255]. MobileNet alone performs resize and normalization.
  const embedding = tf.tidy(() => model.infer(tf.browser.fromPixels(image.element, 3), true))
  let values: Float32Array
  try {
    if (embedding.rank !== 2 || embedding.shape[0] !== 1) throw new Error('Unexpected embedding shape.')
    values = Float32Array.from(await embedding.data())
    if (!values.length || !values.every(Number.isFinite)) throw new Error('Invalid embedding values.')
  } finally { embedding.dispose() }
  return { values, dimension: values.length, durationMs: performance.now() - start,
    preprocessingId: PREPROCESSING_ID, tensorsBefore, tensorsAfter: tf.memory().numTensors }
}
