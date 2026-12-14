import { load } from '@tensorflow-models/mobilenet'
import type { MobileNet } from '@tensorflow-models/mobilenet'
import { BACKBONE_CONFIG } from './config'
import { initializeTensorFlow } from './runtime'
import type { ServiceState } from './types'
let state: ServiceState = { status: 'idle' }
let pending: Promise<MobileNet> | undefined
export const getBackboneState = () => state
export function loadBackbone(): Promise<MobileNet> {
  if (pending) return pending
  state = { status: 'loading' }
  pending = (async () => {
    await initializeTensorFlow()
    const start = performance.now()
    // Inference-only graph; no optimizer or weight updates.
    const model = await load(BACKBONE_CONFIG)
    state = { status: 'ready', durationMs: performance.now() - start }
    return model
  })().catch((error: unknown) => {
    state = { status: 'error', error: `MobileNet could not load. Check your connection and retry. ${String(error)}` }
    pending = undefined
    throw new Error(state.error)
  })
  return pending
}
