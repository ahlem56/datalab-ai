import type { JSONValue, MLTask, RuntimeIdentity } from '../types/domain'
import type { OperationState, TrainingProgress } from './operation'
export interface TrainingConfiguration<A extends string, C> { readonly algorithmId: A; readonly values: C }
export interface ResourceMeasurement { readonly name: string; readonly value: number | null; readonly unit: 'bytes' | 'count' | 'ms'; readonly approximate: boolean }
export interface MetricEvent { readonly progress: TrainingProgress; readonly values: Readonly<Record<string, number | null>>; readonly observedAt: string }
export interface TrainingRun<T extends MLTask, C, H> {
  readonly id: string; readonly task: T; readonly engineId: string; readonly algorithmId: string; readonly algorithmVersion: string
  readonly projectId?: string; readonly snapshotId: string | null; readonly preprocessingId: string | null
  readonly configuration: C; readonly state: OperationState; readonly startedAt: string; readonly endedAt?: string
  readonly durationMs: number; readonly runtime: RuntimeIdentity; readonly history: readonly H[]
  readonly modelId?: string; readonly evaluationIds: readonly string[]; readonly resources: readonly ResourceMeasurement[]
  readonly failure?: { readonly code: string; readonly message: string }
}
export type ExperimentRecord = TrainingRun<MLTask, Readonly<Record<string, JSONValue>>, MetricEvent>
export class ExperimentStore {
  private state: readonly ExperimentRecord[] = Object.freeze([])
  private listeners = new Set<() => void>()
  getSnapshot = () => this.state
  clear(){this.state=Object.freeze([]);for(const listener of this.listeners)listener()}
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener) } }
  save(record: ExperimentRecord) {
    const frozen = Object.freeze({ ...record, configuration: Object.freeze({ ...record.configuration }), runtime: Object.freeze({ ...record.runtime }), history: Object.freeze(record.history.map(event => Object.freeze({ ...event, progress: Object.freeze({ ...event.progress }), values: Object.freeze({ ...event.values }) }))), evaluationIds: Object.freeze([...record.evaluationIds]), resources: Object.freeze(record.resources.map(item => Object.freeze({ ...item }))) })
    this.state = Object.freeze([...this.state.filter(item => item.id !== record.id), frozen].slice(-30))
    for (const listener of this.listeners) listener()
    return frozen
  }
  addEvaluation(runId: string, evaluationId: string) { const record = this.state.find(item => item.id === runId); if (record && !record.evaluationIds.includes(evaluationId)) this.save({ ...record, evaluationIds: [...record.evaluationIds, evaluationId] }) }
}
export const experiments = new ExperimentStore()
