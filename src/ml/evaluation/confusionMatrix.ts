import type { LabelMapping } from '../dataset/types'
import { EvaluationError } from './types'
import { confusionMatrix } from '../core/evaluation/classification'
import type { ConfusionMatrix } from './types'
export function buildConfusionMatrix(actual: readonly number[], predicted: readonly number[], mapping: LabelMapping): ConfusionMatrix {
  if (mapping.length < 2 || mapping.length > 5) throw new EvaluationError('METRICS', 'Use matching nonempty labels and two to five classes.')
  return confusionMatrix(actual, predicted, mapping)
}