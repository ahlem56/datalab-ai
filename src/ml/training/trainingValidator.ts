import { analyzeDataset } from '../dataset/datasetAnalyzer'
import { sourceSignature } from '../dataset/identity'
import { createLabelMapping } from '../dataset/labelEncoder'
import { validateLeakage } from '../dataset/datasetValidator'
import { BACKBONE_ID } from '../dataset/config'
import { PREPROCESSING_ID } from '../config'
import { validateTrainingConfig } from './config'
import { TrainingError } from './types'
import type { TrainingConfig, TrainingInput } from './types'

export function validateTrainingInput(source: TrainingInput, config: TrainingConfig) {
  validateTrainingConfig(config)
  const prepared=source.prepared
  if (!prepared) throw new TrainingError('NO_DATASET','Prepare a dataset in Dataset preparation first.')
  if (source.busy) throw new TrainingError('DATASET_BUSY','Wait for dataset import or preparation to finish.')
  const snapshot=prepared.snapshot
  if (snapshot.sourceSignature!==sourceSignature(source.classes,source.samples) || JSON.stringify(snapshot.split.config)!==JSON.stringify(source.splitConfig)) throw new TrainingError('OUTDATED','The prepared snapshot is outdated. Generate a new split and prepare again.')
  const quality=analyzeDataset(source.classes,source.samples)
  if (!quality.valid) throw new TrainingError('QUALITY',quality.issues.filter((issue) => issue.blocking).map((issue) => issue.message).join(' '))
  if (!prepared.leakage.valid || !validateLeakage(source.samples,snapshot.mapping,snapshot.split).valid) throw new TrainingError('LEAKAGE','Dataset leakage validation failed. Correct labels/groups and prepare again.')
  if (JSON.stringify(createLabelMapping(source.classes))!==JSON.stringify(snapshot.mapping)) throw new TrainingError('MAPPING','Frozen class mapping does not match the current dataset.')
  if (snapshot.backbone.weights!==BACKBONE_ID || snapshot.preprocessingId!==PREPROCESSING_ID) throw new TrainingError('BACKBONE','Prepare features again using the current backbone and preprocessing contract.')
  const dimension=snapshot.embeddingDimension, classCount=snapshot.mapping.length
  if (!Number.isInteger(dimension) || dimension<=0 || classCount<2 || classCount>5) throw new TrainingError('SHAPE','Invalid embedding dimension or class count.')
  const metadata=new Map(source.samples.map((sample) => [sample.id,sample]))
  // Intentionally never access prepared.partitions.test (including its features/labels).
  for (const name of ['train','validation'] as const) {
    const partition=prepared.partitions[name], expected=snapshot.split.assignments[name]
    if (!partition || !Number.isInteger(partition.sampleCount) || partition.sampleCount<=0 || partition.sampleCount!==partition.sampleIds.length || partition.sampleCount!==expected.length || partition.embeddingDimension!==dimension || partition.classCount!==classCount || partition.features.length!==partition.sampleCount*dimension || partition.labels.length!==partition.sampleCount || partition.sampleIds.some((id,index) => id!==expected[index])) throw new TrainingError('SHAPE',`${name}: feature, label or sample shapes are inconsistent. Prepare again.`)
    if (!partition.features.every(Number.isFinite)) throw new TrainingError('NONFINITE',`${name} contains non-finite feature values.`)
    const represented=new Set<number>()
    partition.labels.forEach((label,index) => {
      if (!Number.isInteger(label) || label<0 || label>=classCount || snapshot.mapping[label].index!==label || metadata.get(partition.sampleIds[index])?.classId!==snapshot.mapping[label].classId) throw new TrainingError('LABEL',`${name} contains an invalid or mismatched encoded label.`)
      represented.add(label)
    })
    if (represented.size!==classCount) throw new TrainingError('CLASS_COVERAGE',`${name} must contain every required class.`)
  }
  return prepared
}
