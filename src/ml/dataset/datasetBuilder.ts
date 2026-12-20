import { BACKBONE_CONFIG, PREPROCESSING_ID } from '../config'
import { BACKBONE_ID, PARTITIONS } from './config'
import { analyzeDataset } from './datasetAnalyzer'
import { validateLeakage } from './datasetValidator'
import { validateSplitConfig } from './datasetSplitter'
import { extractFeatures } from './featureExtractor'
import type { ExtractionOptions } from './featureExtractor'
import { sourceSignature } from './identity'
import { createLabelMapping, oneHot } from './labelEncoder'
import { DatasetPreparationError } from './types'
import type { DatasetClass, DatasetSplit, ImageSample, PreparedDataset, PreparedPartition } from './types'

export async function buildDataset(datasetId: string, sourceClasses: readonly DatasetClass[], sourceSamples: readonly ImageSample[], split: DatasetSplit, options: ExtractionOptions = {}): Promise<PreparedDataset> {
  const start = performance.now()
  const classes=sourceClasses.map((item) => Object.freeze({ ...item })), samples=sourceSamples.map((sample) => Object.freeze({ ...sample }))
  const analysis = analyzeDataset(classes,samples)
  if (!analysis.valid) throw new DatasetPreparationError('NOT_READY', analysis.issues.filter((issue) => issue.blocking).map((issue) => issue.message).join(' '))
  const signature = sourceSignature(classes,samples)
  validateSplitConfig(split.config)
  if (split.sourceSignature !== signature) throw new DatasetPreparationError('OUTDATED_SPLIT', 'Source data changed. Generate a new split before preparation.')
  const mapping = createLabelMapping(classes), leakage = validateLeakage(samples,mapping,split)
  if (!leakage.valid) throw new DatasetPreparationError('LEAKAGE', leakage.errors.join(' '))
  const frozenSplit: DatasetSplit = Object.freeze({ sourceSignature: signature, config: Object.freeze({ ...split.config }), assignments: Object.freeze({ train: Object.freeze([...split.assignments.train]), validation: Object.freeze([...split.assignments.validation]), test: Object.freeze([...split.assignments.test]) }) })
  const supervised = samples.filter((sample) => sample.classId !== null).sort((a,b) => a.id.localeCompare(b.id))
  const { features, dimension, progress } = await extractFeatures(supervised,mapping,options)
  const byId = new Map(features.map((feature) => [feature.sampleId,feature]))
  const partitions = {} as Record<typeof PARTITIONS[number], PreparedPartition>
  for (const partition of PARTITIONS) {
    const sampleIds = frozenSplit.assignments[partition], matrix = new Float32Array(sampleIds.length*dimension), labels = new Int32Array(sampleIds.length)
    sampleIds.forEach((id,index) => { const feature=byId.get(id)!; matrix.set(feature.values,index*dimension); labels[index]=feature.label })
    partitions[partition] = Object.freeze({ sampleIds, features: matrix, labels, sampleCount: sampleIds.length, embeddingDimension: dimension, classCount: mapping.length })
  }
  const snapshot = Object.freeze({ datasetId, preparedAt: new Date().toISOString(), sourceSignature: signature, samples: Object.freeze([...samples].sort((a,b) => a.id.localeCompare(b.id)).map(({ id,hash,groupId,classId }) => Object.freeze({ id,hash,groupId,classId }))), mapping, split: frozenSplit,
    backbone: Object.freeze({ ...BACKBONE_CONFIG, weights: BACKBONE_ID }), preprocessingId: PREPROCESSING_ID, embeddingDimension: dimension })
  return Object.freeze({ snapshot, partitions: Object.freeze(partitions), leakage, durationMs: performance.now()-start, progress })
}
export const isPreparationCurrent = (prepared: PreparedDataset, classes: readonly DatasetClass[], samples: readonly ImageSample[]) => prepared.snapshot.sourceSignature === sourceSignature(classes,samples)
export function encodedLabels(partition: PreparedPartition, mapping: PreparedDataset['snapshot']['mapping']): Float32Array {
  const labels = new Float32Array(partition.sampleCount*mapping.length)
  partition.labels.forEach((label,index) => labels.set(oneHot(mapping,label),index*mapping.length))
  return labels
}
