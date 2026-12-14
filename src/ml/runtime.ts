import * as tf from '@tensorflow/tfjs'
import type { ServiceState } from './types'
let state: ServiceState = { status: 'idle' }
let pending: Promise<void> | undefined
export const getRuntimeState = () => state
export const getMemory = () => tf.memory()
export const getTensorFlowVersion = () => tf.version.tfjs
export function initializeTensorFlow(): Promise<void> {
  if (pending) return pending
  state = { status: 'loading' }
  pending = (async () => {
    const start = performance.now()
    for (const backend of ['webgl', 'cpu']) {
      try {
        if (!await tf.setBackend(backend)) continue
        await tf.ready()
        tf.tidy(() => tf.scalar(1).square().dataSync())
        state = { status: 'ready', backend: tf.getBackend(), durationMs: performance.now() - start }
        return
      } catch { /* Try the next backend. */ }
    }
    throw new Error('Cannot initialize WebGL or CPU. Try a current desktop browser.')
  })().catch((error: unknown) => {
    state = { status: 'error', error: String(error) }
    pending = undefined
    throw error
  })
  return pending
}
