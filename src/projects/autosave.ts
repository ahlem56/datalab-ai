import { ProjectError, PROJECT_LIMITS } from './types'
export type SaveState = { readonly status: 'saved' | 'unsaved' | 'saving' | 'failed' | 'quota' | 'conflict'; readonly savedAt: string | null; readonly error?: string }
/** One writer per workspace, optimistic revisions across tabs, never "saved" before commit. */
export class Autosave<T> {
  private pending?: T
  private inFlight?: Promise<void>
  private timer?: ReturnType<typeof setTimeout>
  private state: SaveState = { status: 'saved', savedAt: null }
  private listeners = new Set<() => void>()
  private commit: (value: T, revision: number) => Promise<number>
  revision: number
  constructor(revision: number, commit: (value: T, revision: number) => Promise<number>, savedAt:string|null=null) { this.revision = revision; this.commit = commit;this.state={status:'saved',savedAt} }
  getSnapshot = () => this.state
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener) } }
  private update(state: SaveState) { this.state = Object.freeze(state); for (const listener of this.listeners) listener() }
  schedule(value: T, immediate = false) { this.pending = value; clearTimeout(this.timer); this.update({ ...this.state, status: 'unsaved', error: undefined }); if (immediate) void this.flush().catch(() => {}); else this.timer = setTimeout(() => { void this.flush().catch(() => {}) }, PROJECT_LIMITS.autosaveMs) }
  flush(): Promise<void> {
    clearTimeout(this.timer)
    if (this.inFlight) return this.inFlight.then(() => this.pending ? this.flush() : undefined)
    if (!this.pending) return Promise.resolve()
    const value = this.pending; this.pending = undefined; this.update({ ...this.state, status: 'saving', error: undefined })
    const work = this.commit(value, this.revision).then(revision => { this.revision = revision; this.update({ status: this.pending ? 'unsaved' : 'saved', savedAt: new Date().toISOString() }) }).catch((error: unknown) => { this.pending ??= value; const code = error instanceof ProjectError ? error.code : error instanceof Error ? error.name : ''; this.update({ ...this.state, status: /conflict/i.test(code) ? 'conflict' : /quota|limit/i.test(code) ? 'quota' : 'failed', error: error instanceof Error ? error.message : String(error) }); throw error }).finally(() => { this.inFlight = undefined })
    this.inFlight = work
    return work.then(() => this.pending ? this.flush() : undefined)
  }
  cancelPending() { clearTimeout(this.timer); this.pending = undefined }
}
