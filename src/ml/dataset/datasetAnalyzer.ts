import { DATASET_LIMITS as limits } from './config'
import { connectedGroups } from './groups'
import type { DatasetClass, DatasetValidationResult, ImageSampleMetadata, QualityIssue } from './types'
export function validMetadata(sample: ImageSampleMetadata): boolean {
  return !!sample.id && /^[a-f0-9]{64}$/.test(sample.hash) && !!sample.groupId.trim() && Number.isInteger(sample.width) && sample.width > 0 && Number.isInteger(sample.height) && sample.height > 0 && sample.size > 0 && sample.size <= 10 * 1024 * 1024 && sample.file.size === sample.size && ['image/jpeg','image/png','image/webp'].includes(sample.mimeType)
}
export function analyzeDataset(classes: readonly DatasetClass[], samples: readonly ImageSampleMetadata[]): DatasetValidationResult {
  const issues: QualityIssue[] = []
  const issue = (code: string, message: string, blocking = false) => issues.push({ code, message, blocking })
  const valid = samples.filter(validMetadata)
  const labeled = valid.filter((sample) => classes.some((item) => item.id === sample.classId))
  const groups = connectedGroups(valid)
  const hashes = new Map<string, ImageSampleMetadata[]>()
  for (const sample of valid) hashes.set(sample.hash, [...hashes.get(sample.hash) ?? [], sample])
  const duplicateSets = [...hashes].filter(([, values]) => values.length > 1).map(([hash, values]) => ({ hash, sampleIds: values.map((sample) => sample.id), conflicting: new Set(values.map((sample) => sample.classId).filter((id) => id !== null)).size > 1 }))
  const perClass = [...classes].sort((a,b) => a.order - b.order || a.id.localeCompare(b.id)).map((item) => {
    const matching = labeled.filter((sample) => sample.classId === item.id)
    return { classId: item.id, name: item.name, count: matching.length, uniqueCount: new Set(matching.map((sample) => sample.hash)).size, percentage: labeled.length ? matching.length / labeled.length * 100 : 0, groups: groups.filter((group) => group.some((sample) => sample.classId === item.id)).length }
  })
  if (classes.length < 2 || classes.length > 5) issue('CLASS_COUNT', 'Define two to five classes.', true)
  if (new Set(classes.map((item) => item.id)).size !== classes.length || new Set(classes.map((item) => item.name.trim().toLowerCase())).size !== classes.length || classes.some((item) => !item.name.trim() || !Number.isFinite(item.order))) issue('CLASS_METADATA', 'Class identifiers, names and ordering must be valid and unique.', true)
  if (samples.length > limits.maxImages) issue('SAMPLE_LIMIT', 'The maximum dataset size is 500 images.', true)
  if (valid.length !== samples.length || new Set(samples.map((sample) => sample.id)).size !== samples.length) issue('METADATA', 'Invalid image metadata or repeated image identifiers; remove and reimport affected images.', true)
  if (samples.some((sample) => sample.classId !== null && !classes.some((item) => item.id === sample.classId))) issue('UNKNOWN_LABEL', 'Some images refer to missing classes.', true)
  const unlabeled = valid.filter((sample) => sample.classId === null).length
  if (unlabeled) issue('UNLABELED', `${unlabeled} unlabeled images will be excluded from supervised preparation.`)
  for (const item of perClass) {
    if (item.uniqueCount < limits.minPerClass) issue('INSUFFICIENT_IMAGES', `${item.name}: ${item.uniqueCount} unique valid labeled images; at least 30 required.`, true)
    else if (item.uniqueCount < limits.recommendedPerClass) issue('RECOMMENDED_IMAGES', `${item.name}: aim for 100 independent images for a stronger demonstration.`)
    if (item.groups < 3) issue('INSUFFICIENT_GROUPS', `${item.name}: need at least three independent connected groups for a three-way split.`, true)
  }
  const sizes = perClass.map((item) => item.count)
  const minClassSize = sizes.length ? Math.min(...sizes) : 0, maxClassSize = sizes.length ? Math.max(...sizes) : 0
  const imbalanceRatio = minClassSize ? maxClassSize / minClassSize : maxClassSize ? Infinity : 0
  if (imbalanceRatio > limits.imbalanceRatio) issue('IMBALANCE', 'Largest class is more than twice the smallest class.')
  const duplicates = duplicateSets.reduce((sum, item) => sum + item.sampleIds.length - 1, 0)
  const conflictingDuplicates = duplicateSets.filter((item) => item.conflicting).length
  if (duplicates) issue('DUPLICATES', `${duplicates} exact duplicate copies found; retained and constrained to the same partition.`)
  if (conflictingDuplicates) issue('CONFLICTING_LABELS', 'Identical file bytes have conflicting labels. Resolve labels before preparation.', true)
  const lowCount = valid.filter((sample) => Math.min(sample.width, sample.height) < limits.lowResolution).length
  if (lowCount) issue('LOW_RESOLUTION', `${lowCount} images have a side below 224 pixels; upscaling does not restore detail.`)
  const widths = valid.map((sample) => sample.width), heights = valid.map((sample) => sample.height)
  return { valid: !issues.some((item) => item.blocking), issues, statistics: { total: samples.length, valid: valid.length, labeled: labeled.length, unlabeled, classCount: classes.length, perClass, duplicates, duplicateSets, conflictingDuplicates, minClassSize, maxClassSize, imbalanceRatio, resolution: { minWidth: widths.length ? Math.min(...widths) : 0, maxWidth: widths.length ? Math.max(...widths) : 0, minHeight: heights.length ? Math.min(...heights) : 0, maxHeight: heights.length ? Math.max(...heights) : 0, lowCount } } }
}
