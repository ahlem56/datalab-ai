import type { ColumnSchema } from '../../core/types/datasets'
import type { FeatureValue } from '../tabular-classification/contracts'
export interface RegressionDataset { readonly task: 'regression'; readonly id: string; readonly columns: readonly ColumnSchema[]; readonly rows: readonly Readonly<Record<string, FeatureValue>>[]; readonly target: { readonly name: string; readonly kind: 'numerical' } }
export interface RegressionInput { readonly task: 'regression'; readonly features: Readonly<Record<string, FeatureValue>> }
export interface RidgeConfiguration { readonly regularization: number }
