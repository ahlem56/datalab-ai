import type { MLTask, RuntimeIdentity } from './domain'
import type { ResourceMeasurement } from '../lifecycle/experiments'
export interface BenchmarkResult {
  readonly id: string; readonly task: MLTask; readonly engineId: string; readonly algorithmId: string
  readonly experimentId: string; readonly measuredAt: string; readonly operation: 'preparation' | 'training' | 'evaluation' | 'inference' | 'serialization' | 'restoration' | 'export' | 'import' | 'engine-specific'
  readonly durationMs: number | null; readonly artifactBytes?: number; readonly resources: readonly ResourceMeasurement[]
  readonly environment: { readonly runtime: RuntimeIdentity; readonly browser: string | null; readonly hardware: string | null }
  readonly details: Readonly<Record<string, number | string | boolean | null>>
}
