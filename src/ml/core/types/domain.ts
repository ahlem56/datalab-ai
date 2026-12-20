export const ML_TASKS = ['image-classification', 'tabular-classification', 'regression', 'text-classification', 'clustering'] as const
export type MLTask = typeof ML_TASKS[number]
export type DataModality = 'image' | 'tabular' | 'text'
export type LearningParadigm = 'supervised' | 'unsupervised'
export type ImplementationStatus = 'available' | 'planned'
export interface MLProject<T extends MLTask = MLTask> {
  readonly id: string; readonly task: T; readonly name: string
  readonly createdAt: string; readonly updatedAt: string; readonly storage: 'local'
}
export interface MLTaskDefinition<T extends MLTask = MLTask> {
  readonly task: T; readonly name: string; readonly modality: DataModality
  readonly paradigm: LearningParadigm; readonly inputFormats: readonly string[]
  readonly phase: string; readonly description: string
}
export const taskDefinitions: readonly MLTaskDefinition[] = Object.freeze([
  { task: 'image-classification', name: 'Image Classification', modality: 'image', paradigm: 'supervised', inputFormats: ['JPG', 'PNG', 'WebP'], phase: '1A–1F', description: 'Classify local images using a frozen MobileNet backbone and a trained head.' },
  { task: 'tabular-classification', name: 'Tabular Classification', modality: 'tabular', paradigm: 'supervised', inputFormats: ['CSV'], phase: '1G', description: 'Predict categories from structured features. Not implemented.' },
  { task: 'regression', name: 'Regression', modality: 'tabular', paradigm: 'supervised', inputFormats: ['CSV'], phase: '1H', description: 'Predict numerical values from numerical and categorical features. Not implemented.' },
  { task: 'text-classification', name: 'Text Classification', modality: 'text', paradigm: 'supervised', inputFormats: ['Text', 'CSV'], phase: '1I', description: 'Classify labelled documents. Not implemented.' },
  { task: 'clustering', name: 'Clustering', modality: 'tabular', paradigm: 'unsupervised', inputFormats: ['CSV'], phase: '1J', description: 'Explore groups in unlabelled numerical data. Not implemented.' },
])
export interface RuntimeIdentity { readonly id: string; readonly version: string; readonly backend?: string }
export interface ValidationIssue { readonly code: string; readonly message: string; readonly blocking: boolean }
export interface ValidationResult { readonly valid: boolean; readonly issues: readonly ValidationIssue[] }
export interface LabelEntry { readonly classId: string; readonly name: string; readonly index: number }
export type LabelMapping = readonly LabelEntry[]
export type JSONValue = null | boolean | number | string | readonly JSONValue[] | { readonly [key: string]: JSONValue }
