import {validateFeatures} from '../../tabular/validation'
import {ensure} from './csv'
import {TABULAR_LIMITS as L} from './types'
import type {FittedPreprocessor} from './types'
export function validateFitted(value:unknown):asserts value is FittedPreprocessor{validateFeatures(value);const f=value as FittedPreprocessor;ensure(Array.isArray(f.labels)&&f.labels.length>=2&&f.labels.length<=L.classes&&f.labels.every(s=>typeof s==='string'&&s.length>0&&s.length<=10000)&&new Set(f.labels).size===f.labels.length,'Invalid frozen categorical target mapping.')}
