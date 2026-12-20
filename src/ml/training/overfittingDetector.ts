import type { OverfittingWarning, TrainingHistory } from './types'
export function detectOverfitting(history:TrainingHistory): readonly OverfittingWarning[] {
  if (history.length<3) return []
  const recent=history.slice(-3), warnings:OverfittingWarning[]=[]
  const epochs=Object.freeze(recent.map((metric) => metric.epoch))
  if (recent.every((metric) => metric.accuracy-metric.validationAccuracy>=.15)) warnings.push(Object.freeze({code:'ACCURACY_GAP',epochs,message:'Potential overfitting: training accuracy exceeds validation accuracy by at least 15 percentage points for three epochs. Collect more diverse independent examples.'}))
  const first=recent[0], last=recent[2]
  if (recent[1].loss<first.loss && last.loss<recent[1].loss && recent[1].validationLoss>first.validationLoss && last.validationLoss>recent[1].validationLoss && last.validationLoss-first.validationLoss>Math.max(.01,first.validationLoss*.05)) warnings.push(Object.freeze({code:'LOSS_DIVERGENCE',epochs,message:'Potential overfitting: training loss decreased while validation loss rose for three epochs. Review data diversity and training configuration; the best validation checkpoint will be retained.'}))
  if (last.accuracy-first.accuracy>=.05 && last.validationAccuracy<=first.validationAccuracy && last.loss<first.loss) warnings.push(Object.freeze({code:'VALIDATION_STAGNATION',epochs,message:'Potential overfitting: training accuracy improved by at least five points while validation accuracy did not improve across three epochs. This is an advisory heuristic, not proof.'}))
  return Object.freeze(warnings)
}
