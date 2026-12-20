import { DATASET_LIMITS } from './config'
import { DatasetPreparationError } from './types'
import type { DatasetClass, ImageSample } from './types'
function validName(name: string, classes: readonly DatasetClass[], except?: string): string {
  const trimmed = name.trim().normalize('NFKC')
  if (!trimmed || trimmed.length > 60 || [...trimmed].some((char) => char.charCodeAt(0) < 32)) throw new DatasetPreparationError('CLASS_NAME', 'Class names must contain 1–60 printable characters.')
  if (classes.some((item) => item.id !== except && item.name.toLowerCase() === trimmed.toLowerCase())) throw new DatasetPreparationError('CLASS_DUPLICATE', 'A class with this name already exists.')
  return trimmed
}
export function addClass(classes: readonly DatasetClass[], name: string): DatasetClass[] {
  if (classes.length >= DATASET_LIMITS.maxClasses) throw new DatasetPreparationError('CLASS_LIMIT', 'A dataset supports at most five classes.')
  return [...classes, Object.freeze({ id: crypto.randomUUID(), name: validName(name, classes), order: Math.max(-1, ...classes.map((item) => item.order)) + 1 })]
}
export function renameClass(classes: readonly DatasetClass[], id: string, name: string): DatasetClass[] {
  if (!classes.some((item) => item.id === id)) throw new DatasetPreparationError('UNKNOWN_CLASS', 'Class not found.')
  const nextName = validName(name, classes, id)
  return classes.map((item) => item.id === id ? Object.freeze({ ...item, name: nextName }) : item)
}
export function deleteClass(classes: readonly DatasetClass[], samples: readonly ImageSample[], id: string, replacement: string | null = null) {
  if (!classes.some((item) => item.id === id) || replacement === id || replacement !== null && !classes.some((item) => item.id === replacement)) throw new DatasetPreparationError('UNKNOWN_CLASS', 'Choose an existing replacement class or leave images unlabeled.')
  return { classes: classes.filter((item) => item.id !== id), samples: samples.map((sample) => sample.classId === id ? Object.freeze({ ...sample, classId: replacement }) : sample) }
}
