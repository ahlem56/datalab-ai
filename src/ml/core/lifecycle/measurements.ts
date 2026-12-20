export interface Measurement<E> { readonly id: string; readonly experimentId: string; readonly operation: string; readonly observedAt: string; readonly durationMs: number | null; readonly status: 'measured' | 'failed' | 'unavailable'; readonly environment: E; readonly data: Readonly<Record<string, unknown>>; readonly error?: string }
/** Environment is supplied by the engine: tensors, MobileNet and WebGL are not core requirements. */
export class MeasurementLedger<E> {
  private records: readonly Measurement<E>[] = Object.freeze([])
  private listeners = new Set<() => void>()
  private environment: () => E
  constructor(environment: () => E) { this.environment = environment }
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener) } }
  getSnapshot = () => this.records
  record(operation: string, durationMs: number | null, data: Record<string, unknown> = {}, experimentId = 'standalone-operation', error?: string) {
    const result: Measurement<E> = Object.freeze({ id: crypto.randomUUID(), experimentId, operation, observedAt: new Date().toISOString(), durationMs, status: error ? 'failed' : durationMs === null ? 'unavailable' : 'measured', environment: this.environment(), data: Object.freeze(data), error })
    this.records = Object.freeze([...this.records, result].slice(-150)); for (const listener of this.listeners) listener(); return result
  }
}
