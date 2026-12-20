import type { LabelMapping } from '../dataset/types'
import type { ClassificationMetrics } from './types'
import { classificationMetrics as sharedClassificationMetrics } from '../core/evaluation/classification'
export { categoricalLoss } from '../core/evaluation/classification'
// Compatible image-facing signature. Images always provide real Softmax scores and categorical loss.
export function classificationMetrics(actual: readonly number[], predicted: readonly number[], scores: readonly (readonly number[])[], mapping: LabelMapping): ClassificationMetrics {
  if (mapping.length < 2 || mapping.length > 5) throw new Error('Use two to five image classes.')
  const result = sharedClassificationMetrics(actual, predicted, mapping, scores)
  if (result.loss === undefined) throw new Error('Image evaluation requires categorical loss.')
  return Object.freeze({ ...result, loss: result.loss })
}