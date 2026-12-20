import type { ColumnSchema } from '../../core/types/datasets'
export type FeatureValue = number | string | null
export interface TabularClassificationDataset { readonly task: 'tabular-classification'; readonly id: string; readonly columns: readonly ColumnSchema[]; readonly rows: readonly Readonly<Record<string, FeatureValue>>[]; readonly target: { readonly name: string; readonly kind: 'categorical' } }
export interface TabularClassificationInput { readonly task: 'tabular-classification'; readonly features: Readonly<Record<string, FeatureValue>> }
export interface LogisticConfiguration { readonly regularization: number; readonly maxIterations: number }
export interface ForestConfiguration { readonly trees: number; readonly maxDepth: number; readonly seed: number }
