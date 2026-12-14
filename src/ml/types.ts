export type ServiceState = { status: 'idle' | 'loading' | 'ready' | 'error'; error?: string; durationMs?: number; backend?: string }
export interface PreparedImage {
  element: HTMLImageElement
  url: string
  name: string
  size: number
  width: number
  height: number
  dispose: () => void
}
export interface EmbeddingResult {
  values: Float32Array
  dimension: number
  durationMs: number
  preprocessingId: string
  tensorsBefore: number
  tensorsAfter: number
}
