import type { Partition, SplitConfig } from './types'
export const DATASET_LIMITS = { minClasses: 2, maxClasses: 5, maxImages: 500, minPerClass: 30, recommendedPerClass: 100, lowResolution: 224, imbalanceRatio: 2, cacheBytes: 32 * 1024 * 1024, cacheEntries: 500 } as const
export const DEFAULT_SPLIT: SplitConfig = Object.freeze({ train: 0.7, validation: 0.15, test: 0.15, seed: 42 })
export const PARTITIONS: readonly Partition[] = ['train', 'validation', 'test']
export const BACKBONE_ID = 'mobilenet@2.1.1:v2:alpha1:google/imagenet/mobilenet_v2_100_224/classification/2'
