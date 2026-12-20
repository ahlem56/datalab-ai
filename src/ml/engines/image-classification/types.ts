import type { DatasetClass, DatasetSplit, ImageSample, PreparedDataset } from '../../dataset/types'
import type { DatasetSnapshot, TrainingData } from '../../core/types/datasets'
import type { TrainingInput } from '../../training/types'
import type { PreprocessingState } from '../../core/contracts/preprocessing'
import type { OperationContext } from '../../core/lifecycle/operation'
import type { PreparationProgress } from '../../dataset/types'
export interface ImagePreparationContext extends OperationContext { readonly imageProgress?: (progress: PreparationProgress) => void; readonly operationRelease?: () => void }
export interface ImageDataset { readonly id: string; readonly classes: readonly DatasetClass[]; readonly samples: readonly ImageSample[]; readonly split: DatasetSplit }
export type ImageTrainingData = TrainingData<'image-classification', TrainingInput>
export interface ImagePreparedDataset {
  readonly task: 'image-classification'; readonly snapshot: DatasetSnapshot<'image-classification'>
  readonly training: ImageTrainingData; readonly preprocessing: PreprocessingState
  readonly image: PreparedDataset; readonly durationMs: number
}
export type ImagePredictionInput = { readonly kind: 'file'; readonly file: File; readonly threshold?: number } | { readonly kind: 'pixels'; readonly pixels: HTMLVideoElement | HTMLCanvasElement | ImageData; readonly threshold?: number }
