import * as tf from '@tensorflow/tfjs'
import { TrainingError } from './types'
import type { EpochMetrics, ModelCheckpoint } from './types'
export class CheckpointManager {
  private weights: tf.Tensor[]=[]
  private selected?: ModelCheckpoint
  get checkpoint() { return this.selected }
  consider(model:tf.LayersModel, metrics:EpochMetrics) {
    if (!Number.isFinite(metrics.validationLoss)) throw new TrainingError('CHECKPOINT','Cannot select a non-finite validation checkpoint.')
    if(!tf.tidy(()=>model.getWeights().every((weight)=>tf.all(tf.isFinite(weight)).dataSync()[0]===1))) throw new TrainingError('NONFINITE_WEIGHTS','Classifier weights are non-finite. Reduce the learning rate and inspect feature values.')
    if (this.selected && metrics.validationLoss>=this.selected.metrics.validationLoss) return
    // Installed 4.22.0 getWeights() returns live variable tensors. Clone inside tidy;
    // never dispose those original references. setWeights() copies into variables.
    const next=tf.tidy(() => model.getWeights().map((weight) => weight.clone()))
    const previous=this.weights
    this.weights=next; this.selected=Object.freeze({epoch:metrics.epoch,metrics,restored:false})
    tf.dispose(previous)
  }
  restore(model:tf.LayersModel): ModelCheckpoint {
    if (!this.selected || !this.weights.length) throw new TrainingError('CHECKPOINT','No completed validation checkpoint is available.')
    model.setWeights(this.weights)
    this.selected=Object.freeze({...this.selected,restored:true})
    return this.selected
  }
  dispose() { tf.dispose(this.weights);this.weights=[] }
}
