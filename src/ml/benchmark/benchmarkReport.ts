import * as tf from '@tensorflow/tfjs'
import type { BenchmarkEnvironment, BenchmarkMeasurement } from './types'
import { MeasurementLedger } from '../core/lifecycle/measurements'
export function benchmarkEnvironment():BenchmarkEnvironment{
  const nav=typeof navigator==='undefined'?undefined:navigator
  return Object.freeze({browser:nav?.userAgent ?? null,os:nav?.platform ?? null,backend:tf.getBackend() || 'not initialized',hardwareConcurrency:nav?.hardwareConcurrency ?? null,deviceMemoryGiB:nav&&'deviceMemory'in nav?Number(nav.deviceMemory):null,acceleration:'unknown; WebGL backend alone does not identify hardware vs software rendering',tensorflowVersion:tf.version.tfjs,mobileNet:'@tensorflow-models/mobilenet 2.1.1 / V2 alpha 1.0'})
}
export const benchmarkLedger=new MeasurementLedger(benchmarkEnvironment)
export function benchmarkReport(measurements:readonly BenchmarkMeasurement[]){return JSON.stringify({formatVersion:'1.0.0',generatedAt:new Date().toISOString(),note:'Separate operation/experiment identities are not a single controlled benchmark. Unknown hardware and missing measurements are not inferred.',measurements},null,2)}
