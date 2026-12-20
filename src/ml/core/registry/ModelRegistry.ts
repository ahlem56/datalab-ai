import { MLError } from '../errors/MLError'
type ErrorFactory = (code: string, message: string) => Error
export class ModelCapacity {
  readonly limit: number
  private owners = new Set<string>()
  constructor(limit = 3) { if (!Number.isInteger(limit) || limit < 1) throw new MLError('CAPACITY', 'Model capacity must be a positive integer.'); this.limit = limit }
  get size() { return this.owners.size }
  assertAvailable() { if (this.size >= this.limit) throw new MLError('REGISTRY_FULL', `Retained model limit (${this.limit}) reached. Remove an unused model first.`) }
  claim(id: string) { if (typeof id !== 'string' || !id.trim() || id.length > 180) throw new MLError('MODEL_ID', 'A nonempty stable model identity is required.'); if (this.owners.has(id)) throw new MLError('MODEL_ID', 'Model ID already exists.'); this.assertAvailable(); this.owners.add(id) }
  release(id: string) { this.owners.delete(id) }
}
export const loadedModelCapacity = new ModelCapacity(3)
export interface ModelLease<M, A> { readonly model: M; readonly artifact: A; release(): void }
/** Framework-free ownership. Engines provide disposal; runtime objects never need TF.js methods. */
export class RuntimeModelRegistry<M, A extends { readonly id: string }, C> {
  private entries = new Map<string, { model: M; artifact: A; context: C; leases: number }>()
  private listeners = new Set<() => void>()
  private selection?: string
  private revision = 0
  private dispose: (model: M) => void
  private error: ErrorFactory
  readonly budget: ModelCapacity
  constructor(dispose: (model: M) => void, budget = new ModelCapacity(), error: ErrorFactory = (code, message) => new MLError(code, message)) { this.dispose = dispose; this.budget = budget; this.error = error }
  get capacity() { return this.budget.limit }
  get selectedId() { return this.selection }
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener) } }
  getSnapshot = () => this.revision
  private emit() { this.revision++; for (const listener of this.listeners) listener() }
  list() { return [...this.entries.values()].map(entry => entry.artifact) }
  assertCapacity() { if (this.budget.size >= this.capacity) throw this.error('REGISTRY_FULL', `Retained model limit (${this.capacity}) reached. Remove an unused model before starting another run.`) }
  register(model: M, artifact: A, context: C) {
    this.assertCapacity(); if (this.entries.has(artifact.id)) throw this.error('MODEL_ID', 'Model ID already exists.')
    this.budget.claim(artifact.id); this.entries.set(artifact.id, { model, artifact, context, leases: 0 }); this.selection = artifact.id; this.emit()
  }
  context(id: string) { return this.entries.get(id)?.context }
  updateContext(id: string, update: (context: C) => C) { const entry = this.entries.get(id); if (entry) { entry.context = update(entry.context); this.emit() } }
  hasLeases(id: string) { return !!this.entries.get(id)?.leases }
  select(id: string) { if (!this.entries.has(id)) throw this.error('MODEL_MISSING', 'This model has been removed.'); this.selection = id; this.emit() }
  acquire(id: string): ModelLease<M, A> {
    const entry = this.entries.get(id); if (!entry) throw this.error('MODEL_MISSING', 'This model has been removed.')
    entry.leases++; let released = false
    return { model: entry.model, artifact: entry.artifact, release: () => { if (!released) { released = true; entry.leases-- } } }
  }
  remove(id: string) {
    const entry = this.entries.get(id); if (!entry) return
    if (entry.leases) throw this.error('MODEL_IN_USE', 'Release the active model lease before removing this model.')
    // If disposal fails, retain ownership and capacity so the caller can retry explicitly.
    this.dispose(entry.model); this.entries.delete(id); this.budget.release(id)
    if (this.selection === id) this.selection = this.entries.keys().next().value
    this.emit()
  }
  clear() { if ([...this.entries.values()].some(entry => entry.leases)) throw this.error('MODEL_IN_USE', 'Release active model leases first.'); for (const id of [...this.entries.keys()]) this.remove(id) }
}
