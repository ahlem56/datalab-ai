import * as tf from '@tensorflow/tfjs'
import { TrainingError } from './types'
import type { ArchitectureSummary, ClassifierConfig } from './types'
export function createClassifier(config: ClassifierConfig): { model: tf.Sequential; architecture: ArchitectureSummary } {
  if (!Number.isInteger(config.inputDimension) || config.inputDimension<=0 || !Number.isInteger(config.classCount) || config.classCount<2 || config.classCount>5 || config.hiddenUnits!==128 || config.dropout!==.2 || !Number.isInteger(config.initializationSeed) || config.initializationSeed<0 || config.initializationSeed>0x7ffffffe) throw new TrainingError('ARCHITECTURE','Use a positive embedding dimension, 2–5 classes and the Standard 128/ReLU/0.2 preset.')
  const model=tf.sequential()
  try {
    model.add(tf.layers.dense({ inputShape:[config.inputDimension], units:128, activation:'relu', kernelInitializer:tf.initializers.glorotUniform({seed:config.initializationSeed}), biasInitializer:'zeros' }))
    // No dropout seed: initialization seed deliberately does not claim to control training RNG.
    model.add(tf.layers.dropout({rate:.2}))
    model.add(tf.layers.dense({units:config.classCount,activation:'softmax',kernelInitializer:tf.initializers.glorotUniform({seed:config.initializationSeed+1}),biasInitializer:'zeros'}))
    if (model.inputs[0].shape[1]!==config.inputDimension || model.outputs[0].shape[1]!==config.classCount) throw new TrainingError('ARCHITECTURE','Constructed classifier shape does not match the dataset.')
    const lines:string[]=[]
    model.summary(undefined,undefined,(line) => lines.push(line))
    const trainableParameters=model.trainableWeights.reduce((sum,weight) => sum+weight.shape.reduce<number>((size,dimension) => size*(dimension ?? 0),1),0)
    return {model,architecture:Object.freeze({config:Object.freeze({...config}),summary:lines.join('\n'),trainableParameters,inputShape:Object.freeze([...model.inputs[0].shape]),outputShape:Object.freeze([...model.outputs[0].shape])})}
  } catch (error) { model.dispose(); throw error }
}
