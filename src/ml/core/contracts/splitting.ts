import type { SplitStrategy, PartitionReference } from '../types/datasets'
import { MLError } from '../errors/MLError'
export interface SplitPlanner<D, R> { split(dataset: D, strategy: SplitStrategy): R; validate(dataset: D, result: R): { readonly valid: boolean; readonly errors: readonly string[] }; references(result: R): readonly PartitionReference[] }
export function validateSplitStrategy(strategy: SplitStrategy, ordering: 'independent' | 'temporal' = 'independent') {
  if (ordering === 'temporal' && strategy.kind !== 'chronological') throw new MLError('TEMPORAL_SPLIT', 'Chronological data requires an explicit chronological protocol; random splitting is unsafe. Forecasting is not implemented.')
  if (strategy.kind === 'chronological') { if (!strategy.orderBy || !strategy.boundaries.length) throw new MLError('SPLIT_CONFIG', 'Chronological boundaries and an ordering field are required.'); return }
  if (strategy.kind === 'unsupervised') { if (strategy.protocol === 'fit-holdout' && !(Number.isFinite(strategy.holdoutRatio) && strategy.holdoutRatio! > 0 && strategy.holdoutRatio! < 1)) throw new MLError('SPLIT_CONFIG', 'A holdout protocol requires a ratio strictly between zero and one.'); return }
  if (!Number.isInteger(strategy.seed) || strategy.seed < 0 || strategy.seed > 4294967295 || !Object.keys(strategy.ratios).length || Object.values(strategy.ratios).some(value => !Number.isFinite(value) || value <= 0) || Math.abs(Object.values(strategy.ratios).reduce((a, b) => a + b, 0) - 1) > 1e-9) throw new MLError('SPLIT_CONFIG', 'Use finite positive ratios summing to one and a uint32 seed.')
}
