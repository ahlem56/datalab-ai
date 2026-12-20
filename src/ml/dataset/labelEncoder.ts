import { DatasetPreparationError } from './types'
import type { DatasetClass, LabelMapping } from './types'
export function createLabelMapping(classes: readonly DatasetClass[]): LabelMapping {
  if (classes.length < 2 || classes.length > 5 || new Set(classes.map((item) => item.id)).size !== classes.length) throw new DatasetPreparationError('CLASS_COUNT', 'Define two to five distinct classes.')
  return Object.freeze([...classes].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id)).map((item, index) => Object.freeze({ classId: item.id, name: item.name, index })))
}
export function encodeLabel(mapping: LabelMapping, id: string): number {
  const label = mapping.find((item) => item.classId === id)
  if (!label) throw new DatasetPreparationError('UNKNOWN_LABEL', `Unknown class ID: ${id}`)
  return label.index
}
export function decodeLabel(mapping: LabelMapping, index: number) {
  const entry = mapping[index]
  if (!Number.isInteger(index) || !entry) throw new DatasetPreparationError('UNKNOWN_LABEL', 'Invalid numerical label.')
  return entry
}
export function oneHot(mapping: LabelMapping, index: number): Float32Array {
  decodeLabel(mapping, index)
  const values = new Float32Array(mapping.length); values[index] = 1
  return values
}
