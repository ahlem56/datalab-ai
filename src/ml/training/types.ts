import type * as tf from '@tensorflow/tfjs'
import type { DatasetClass, ImageSample, ImageSampleMetadata, LabelMapping, PreparationSnapshot, PreparedDataset, SplitConfig } from '../dataset/types'

export interface TrainingConfig { readonly epochs: number; readonly batchSize: 8 | 16 | 32; readonly learningRate: number; readonly initializationSeed: number }
export interface ClassifierConfig { readonly inputDimension: number; readonly classCount: number; readonly hiddenUnits: 128; readonly dropout: 0.2; readonly initializationSeed: number }
export type TrainingStatus = 'validating' | 'initializing' | 'training' | 'finalizing' | 'completed' | 'cancelling' | 'cancelled' | 'failed'
export interface EpochMetrics {
  readonly epoch: number; readonly loss: number; readonly accuracy: number; readonly validationLoss: number; readonly validationAccuracy: number
  readonly durationMs: number; readonly elapsedMs: number; readonly timestamp: string
}
export type TrainingHistory = readonly EpochMetrics[]
export interface TrainingProgress { readonly completedEpochs: number; readonly totalEpochs: number; readonly batch: number; readonly batchesPerEpoch: number; readonly percentage: number; readonly elapsedMs: number }
export interface ModelCheckpoint { readonly epoch: number; readonly metrics: EpochMetrics; readonly restored: boolean }
export interface OverfittingWarning { readonly code: string; readonly epochs: readonly number[]; readonly message: string }
export interface MemoryReading { readonly tensors: number; readonly bytes: number; readonly unreliable: boolean }
export interface TrainingMemory { readonly before: MemoryReading; readonly afterPreparation?: MemoryReading; readonly afterCleanup?: MemoryReading; readonly cleanupComplete: boolean }
export interface ArchitectureSummary { readonly config: ClassifierConfig; readonly summary: string; readonly trainableParameters: number; readonly inputShape: readonly (number | null)[]; readonly outputShape: readonly (number | null)[] }
export interface TrainingDatasetSource {
  readonly projectId?: string
  readonly prepared?: PreparedDataset
  readonly classes: readonly DatasetClass[]
  readonly samples: readonly ImageSample[]
  readonly splitConfig: SplitConfig
  readonly busy?: boolean
}
export type TrainingPreparedDataset = Omit<PreparedDataset, 'partitions'> & { readonly partitions: Pick<PreparedDataset['partitions'], 'train' | 'validation'> }
/** Actual fitting contract: metadata and train/validation only. No Files, previews or test matrix. */
export interface TrainingInput {
  readonly projectId?: string
  readonly prepared?: TrainingPreparedDataset
  readonly classes: readonly DatasetClass[]
  readonly samples: readonly ImageSampleMetadata[]
  readonly splitConfig: SplitConfig
  readonly busy?: boolean
}
export interface TrainingRun {
  readonly projectId?: string
  readonly id: string; readonly snapshotId?: string; readonly snapshot?: PreparationSnapshot
  readonly config: TrainingConfig; readonly status: TrainingStatus; readonly startedAt: string; readonly endedAt?: string
  readonly durationMs: number; readonly backend?: string; readonly tensorflowVersion: string
  readonly trainingSamples: number; readonly validationSamples: number
  readonly architecture?: ArchitectureSummary; readonly history: TrainingHistory; readonly progress: TrainingProgress
  readonly checkpoint?: ModelCheckpoint; readonly finalMetrics?: EpochMetrics; readonly selectedMetrics?: EpochMetrics
  readonly warnings: readonly OverfittingWarning[]; readonly modelId?: string; readonly error?: { readonly code: string; readonly message: string }
  readonly memory: TrainingMemory
}
export interface TrainedModelArtifact {
  readonly id: string; readonly runId: string; readonly snapshotId: string; readonly mapping: LabelMapping
  readonly backbone: PreparationSnapshot['backbone']; readonly preprocessingId: string
  readonly architecture: ArchitectureSummary; readonly checkpoint: ModelCheckpoint
  readonly training?: { readonly startedAt:string; readonly config:TrainingConfig; readonly finalMetrics?:EpochMetrics; readonly warnings:readonly OverfittingWarning[] }
  readonly origin?: {readonly kind:'restored'|'imported';readonly recordId:string;readonly originalModelId:string;readonly restoredAt:string}
}
export interface TrainingResult { readonly run: TrainingRun; readonly artifact?: TrainedModelArtifact }
export interface CancellationToken { readonly cancelled: boolean }
export interface ModelLease { readonly model: tf.LayersModel; readonly artifact: TrainedModelArtifact; readonly release: () => void }
export class TrainingError extends Error {
  readonly code: string
  constructor(code: string, message: string) { super(message); this.name='TrainingError'; this.code=code }
}
