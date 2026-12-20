import { TrainingError } from './types'
import type { TrainingConfig } from './types'
export const DEFAULT_TRAINING_CONFIG: TrainingConfig = Object.freeze({ epochs: 15, batchSize: 16, learningRate: .001, initializationSeed: 17 })
export const TRAINING_LIMITS = Object.freeze({ retainedModels: 3, historyRuns: 30 })
export function validateTrainingConfig(config: TrainingConfig) {
  if (!Number.isInteger(config.epochs) || config.epochs<5 || config.epochs>30) throw new TrainingError('CONFIG','Epochs must be an integer from 5 to 30.')
  if (![8,16,32].includes(config.batchSize)) throw new TrainingError('CONFIG','Batch size must be 8, 16 or 32.')
  if (!Number.isFinite(config.learningRate) || config.learningRate<.0001 || config.learningRate>.01) throw new TrainingError('CONFIG','Learning rate must be between 0.0001 and 0.01.')
  if (!Number.isInteger(config.initializationSeed) || config.initializationSeed<0 || config.initializationSeed>0x7ffffffe) throw new TrainingError('CONFIG','Initialization seed must be an integer from 0 to 2147483646.')
}
