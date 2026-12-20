import { MLError } from '../errors/MLError'
export type OperationState = 'idle' | 'validating' | 'preparing' | 'training' | 'finalizing' | 'completed' | 'cancelling' | 'cancelled' | 'failed'
export type TrainingProgress =
  | { readonly kind: 'epochs'; readonly completed: number; readonly total: number; readonly batch?: number; readonly batches?: number }
  | { readonly kind: 'iterations' | 'trees'; readonly completed: number; readonly total?: number }
  | { readonly kind: 'stages'; readonly stage: string; readonly completed?: number; readonly total?: number }
  | { readonly kind: 'indeterminate'; readonly message: string }
export interface OperationContext {
  readonly signal: AbortSignal
  readonly now: () => number
  report(progress: TrainingProgress): void
  stage(state: 'validating' | 'preparing' | 'training' | 'finalizing'): void
  throwIfCancelled(): void
  onCleanup(cleanup: () => void | Promise<void>): void
}
export interface OperationSnapshot { readonly state: OperationState; readonly progress?: TrainingProgress; readonly durationMs: number; readonly error?: { readonly code: string; readonly message: string } }
export class OperationController {
  private controller = new AbortController()
  private cleanups: (() => void | Promise<void>)[] = []
  private active = false
  private state: OperationSnapshot = Object.freeze({ state: 'idle', durationMs: 0 })
  private listeners = new Set<() => void>()
  readonly cancellation: 'cooperative' | 'deferred' | 'none'
  constructor(cancellation: 'cooperative' | 'deferred' | 'none' = 'cooperative') { this.cancellation = cancellation }
  getSnapshot = () => this.state
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener) } }
  private update(value: OperationSnapshot) { this.state = Object.freeze(value); for (const listener of this.listeners) listener() }
  cancel() { if (this.active && this.cancellation !== 'none') { this.controller.abort(); this.update({ ...this.state, state: 'cancelling' }) } }
  async run<T>(operation: (context: OperationContext) => Promise<T>): Promise<T> {
    if (this.active) throw new MLError('BUSY', 'An operation is already running.')
    this.active = true; this.controller = new AbortController(); this.cleanups = []
    const start = performance.now(), check = () => { if (this.controller.signal.aborted) throw new MLError('CANCELLED', 'Operation cancelled at a safe boundary; native work may finish before cleanup.') }
    const context: OperationContext = { signal: this.controller.signal, now: () => performance.now(), throwIfCancelled: check,
      report: progress => { if (!this.controller.signal.aborted) this.update({ ...this.state, progress: Object.freeze({ ...progress }), durationMs: performance.now() - start }) },
      stage: state => { check(); this.update({ ...this.state, state, durationMs: performance.now() - start }) },
      onCleanup: cleanup => { this.cleanups.push(cleanup) } }
    this.update({ state: 'validating', durationMs: 0 })
    let failure: { error: unknown } | undefined, result: { value: T } | undefined
    try { result = { value: await operation(context) }; check() } catch (error) { failure = { error } }
    for (const cleanup of this.cleanups.reverse()) { try { await cleanup() } catch (error) { failure ??= { error } } }
    this.active = false; this.cleanups = []
    if (failure) {
      const cancelled = this.controller.signal.aborted
      const cause = failure.error
      const error = { code: cancelled ? 'CANCELLED' : cause instanceof MLError ? cause.code : 'OPERATION_FAILED', message: cause instanceof Error ? cause.message : String(cause) }
      this.update({ ...this.state, state: cancelled ? 'cancelled' : 'failed', error, durationMs: performance.now() - start })
      throw cause
    }
    this.update({ ...this.state, state: 'completed', durationMs: performance.now() - start })
    if (!result) throw new MLError('OPERATION_RESULT', 'Operation did not produce a result.')
    return result.value
  }
}
export function operationContext(signal = new AbortController().signal, report: OperationContext['report'] = () => {}): OperationContext {
  return { signal, report, now: () => performance.now(), stage: () => {}, throwIfCancelled: () => { if (signal.aborted) throw new MLError('CANCELLED', 'Operation cancelled.') }, onCleanup: () => { throw new MLError('CONTEXT_OWNERSHIP', 'Use OperationController.run when acquiring temporary resources.') } }
}
