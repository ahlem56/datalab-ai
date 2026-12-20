import type { ValidationResult } from '../core/types/domain'
export type Hyperparameter =
  | { readonly key: string; readonly label: string; readonly description: string; readonly kind: 'integer' | 'number'; readonly default: number; readonly min: number; readonly max: number }
  | { readonly key: string; readonly label: string; readonly description: string; readonly kind: 'boolean'; readonly default: boolean }
  | { readonly key: string; readonly label: string; readonly description: string; readonly kind: 'enum'; readonly default: string | number; readonly options: readonly (string | number)[] }
export function validateHyperparameters(schema: readonly Hyperparameter[], values: object): ValidationResult {
  const issues: { code: string; message: string; blocking: boolean }[] = []
  const source = new Map(Object.entries(values))
  if (source.size !== schema.length || [...source.keys()].some(key => !schema.some(item => item.key === key))) issues.push({ code: 'CONFIG_FIELDS', message: 'Missing or unsupported hyperparameters.', blocking: true })
  for (const item of schema) {
    const value: unknown = source.get(item.key)
    const valid = item.kind === 'boolean' ? typeof value === 'boolean'
      : item.kind === 'enum' ? item.options.some(option => option === value)
      : typeof value === 'number' && Number.isFinite(value) && value >= item.min && value <= item.max && (item.kind !== 'integer' || Number.isInteger(value))
    if (!valid) issues.push({ code: 'CONFIG_VALUE', message: `${item.label}: invalid value. ${item.description}`, blocking: true })
  }
  return Object.freeze({ valid: !issues.length, issues: Object.freeze(issues) })
}
/** A schema's keys are checked against the real config type; the algorithm retains its own typed validator. */
export function defineHyperparameters<C extends object>(parameters: readonly (Hyperparameter & { readonly key: Extract<keyof C, string> })[]) { return Object.freeze(parameters.map(item => Object.freeze(item))) }
