import * as tf from '@tensorflow/tfjs'
import { encodedLabels } from './datasetBuilder'
import type { PreparedDataset, PreparedPartition } from './types'
/** Caller owns both returned tensors and MUST call dispose() after training/evaluation. */
export function createPartitionTensors(partition: PreparedPartition, mapping: PreparedDataset['snapshot']['mapping']) {
  const { xs, ys } = tf.tidy(() => ({
    xs: tf.tensor2d(partition.features, [partition.sampleCount,partition.embeddingDimension]),
    ys: tf.tensor2d(encodedLabels(partition,mapping), [partition.sampleCount,mapping.length]),
  }))
  return { xs, ys, dispose: () => { xs.dispose(); ys.dispose() } }
}
