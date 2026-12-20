import type { LabelMapping } from '../types/domain'
import type { ClassificationMetrics, ConfusionMatrix } from '../types/classification'
import { MLError } from '../errors/MLError'
// Shared label-based calculations; image-specific previews and the 2–5 image class policy stay outside core.
export function confusionMatrix(actual: readonly number[], predicted: readonly number[], mapping: LabelMapping): ConfusionMatrix {
  if (mapping.length < 2 || mapping.length > 100 || actual.length !== predicted.length || !actual.length || mapping.some((entry, index) => entry.index !== index) || new Set(mapping.map(entry => entry.classId)).size !== mapping.length) throw new MLError('METRICS', 'Use matching nonempty labels and a valid bounded class mapping.')
  const counts = mapping.map(() => mapping.map(() => 0))
  actual.forEach((label, index) => { const prediction = predicted[index]; if (!Number.isInteger(label) || !Number.isInteger(prediction) || !mapping[label] || !mapping[prediction]) throw new MLError('LABEL', 'Invalid reference or predicted class index.'); counts[label][prediction]++ })
  return Object.freeze({ labels: Object.freeze(mapping.map(entry => Object.freeze({ ...entry }))), counts: Object.freeze(counts.map(row => Object.freeze(row))), normalized: Object.freeze(counts.map(row => { const total = row.reduce((a, b) => a + b, 0); return Object.freeze(row.map(value => total ? value / total : 0)) })) })
}
export function normalizedScores(scores: readonly number[], classes: number) {
  if (scores.length !== classes || scores.some(score => !Number.isFinite(score) || score < 0 || score > 1 + 1e-5) || Math.abs(scores.reduce((sum, value) => sum + value, 0) - 1) > 1e-3) throw new MLError('SCORES', 'The model returned invalid class scores or normalization.')
}
export function categoricalLoss(scores: readonly number[], actual: number): number {
  normalizedScores(scores, scores.length)
  if (!Number.isInteger(actual) || actual < 0 || actual >= scores.length) throw new MLError('LABEL', 'Invalid categorical label.')
  const normalized = scores[actual] / scores.reduce((sum, value) => sum + value, 0)
  return -Math.log(Math.min(1 - 1e-7, Math.max(1e-7, normalized)))
}
export function classificationMetrics(actual: readonly number[], predicted: readonly number[], mapping: LabelMapping, scores?: readonly (readonly number[])[]): ClassificationMetrics {
  const matrix = confusionMatrix(actual, predicted, mapping), warnings: string[] = []
  if (scores && scores.length !== actual.length) throw new MLError('METRICS', 'Prediction scores and labels must have equal sample counts.')
  const perClass = mapping.map(entry => {
    const index = entry.index, tp = matrix.counts[index][index], support = matrix.counts[index].reduce((a, b) => a + b, 0), positive = matrix.counts.reduce((sum, row) => sum + row[index], 0)
    if (!positive) warnings.push(`${entry.name}: no predicted positives; precision is defined as zero.`)
    if (!support) warnings.push(`${entry.name}: no test support; recall is defined as zero.`)
    if (support < 10) warnings.push(`${entry.name}: fewer than 10 test samples; interpret metrics cautiously.`)
    const precision = positive ? tp / positive : 0, recall = support ? tp / support : 0
    return Object.freeze({ ...entry, truePositives: tp, falsePositives: positive - tp, falseNegatives: support - tp, precision, recall, f1: precision + recall ? 2 * precision * recall / (precision + recall) : 0, support })
  })
  const correct = perClass.reduce((sum, entry) => sum + entry.truePositives, 0), total = actual.length
  const loss = scores ? scores.reduce((sum, row, index) => { normalizedScores(row, mapping.length); return sum + categoricalLoss(row, actual[index]) }, 0) / total : undefined
  return Object.freeze({ accuracy: correct / total, ...(loss === undefined ? {} : { loss }), correct, incorrect: total - correct, total, macroPrecision: perClass.reduce((sum, entry) => sum + entry.precision, 0) / mapping.length, macroRecall: perClass.reduce((sum, entry) => sum + entry.recall, 0) / mapping.length, macroF1: perClass.reduce((sum, entry) => sum + entry.f1, 0) / mapping.length, weightedF1: perClass.reduce((sum, entry) => sum + entry.f1 * entry.support, 0) / total, perClass: Object.freeze(perClass), warnings: Object.freeze(warnings) })
}
