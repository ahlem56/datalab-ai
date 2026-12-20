export interface DatasetClass { readonly id: string; readonly name: string; readonly order: number }
export interface ImageSampleMetadata {
  readonly id: string
  readonly filename: string
  readonly file: Pick<File, 'size'>
  readonly size: number
  readonly width: number
  readonly height: number
  readonly mimeType: string
  readonly classId: string | null
  readonly hash: string
  readonly groupId: string
  readonly importedAt: string
}
export interface ImageSample extends ImageSampleMetadata { readonly file: File; readonly preview: Blob }
export type Partition = 'train' | 'validation' | 'test'
export interface SplitConfig { readonly train: number; readonly validation: number; readonly test: number; readonly seed: number }
export type { LabelEntry, LabelMapping } from '../core/types/domain'
import type { LabelMapping } from '../core/types/domain'
export interface DatasetSplit {
  readonly config: SplitConfig
  readonly assignments: Readonly<Record<Partition, readonly string[]>>
  readonly sourceSignature: string
}
export interface QualityIssue { readonly code: string; readonly message: string; readonly blocking: boolean }
export interface DatasetStatistics {
  total: number; valid: number; labeled: number; unlabeled: number; classCount: number
  perClass: { classId: string; name: string; count: number; uniqueCount: number; percentage: number; groups: number }[]
  duplicates: number
  duplicateSets: { hash: string; sampleIds: string[]; conflicting: boolean }[]
  conflictingDuplicates: number
  resolution: { minWidth: number; maxWidth: number; minHeight: number; maxHeight: number; lowCount: number }
  minClassSize: number; maxClassSize: number; imbalanceRatio: number
}
export interface DatasetValidationResult { readonly valid: boolean; readonly issues: readonly QualityIssue[]; readonly statistics: DatasetStatistics }
export interface LeakageReport { readonly valid: boolean; readonly errors: readonly string[]; readonly counts: Readonly<Record<Partition, number>> }
export interface FeatureSample { readonly sampleId: string; readonly label: number; readonly values: Float32Array; readonly durationMs: number; readonly cached: boolean }
export interface PreparationProgress {
  readonly processed: number; readonly total: number; readonly elapsedMs: number; readonly imageMs: number
  readonly cacheHits: number; readonly cacheMisses: number; readonly newlyExtracted: number; readonly reused: number
  readonly sampleId?: string
}
export interface PreparedPartition {
  readonly sampleIds: readonly string[]
  readonly features: Float32Array
  readonly labels: Int32Array
  readonly sampleCount: number
  readonly embeddingDimension: number
  readonly classCount: number
}
export interface PreparationSnapshot {
  readonly datasetId: string; readonly preparedAt: string; readonly sourceSignature: string
  readonly samples: readonly { readonly id: string; readonly hash: string; readonly groupId: string; readonly classId: string | null }[]
  readonly mapping: LabelMapping; readonly split: DatasetSplit
  readonly backbone: Readonly<{ version: number; alpha: number; weights: string }>
  readonly preprocessingId: string; readonly embeddingDimension: number
}
export interface PreparedDataset {
  readonly snapshot: PreparationSnapshot
  readonly partitions: Readonly<Record<Partition, PreparedPartition>>
  readonly leakage: LeakageReport
  readonly durationMs: number
  readonly progress: PreparationProgress
}
export class DatasetPreparationError extends Error {
  readonly code: string
  readonly sampleId?: string
  constructor(code: string, message: string, sampleId?: string) {
    super(message); this.name = 'DatasetPreparationError'; this.code=code; this.sampleId=sampleId
  }
}
export interface ImportSummary { selected: number; imported: number; rejected: number; reasons: { filename: string; reason: string }[] }
