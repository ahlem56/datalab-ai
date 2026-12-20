import { PARTITIONS } from './config'
import { connectedGroups } from './groups'
import type { DatasetSplit, ImageSampleMetadata, LabelMapping, LeakageReport } from './types'
export function validateLeakage(samples: readonly ImageSampleMetadata[], mapping: LabelMapping, split: DatasetSplit): LeakageReport {
  const errors: string[] = []
  const counts = { train: 0, validation: 0, test: 0 }
  const supervised = samples.filter((sample) => sample.classId !== null)
  const source = new Map(samples.map((sample) => [sample.id, sample]))
  const seen = new Set<string>()
  const hashOwners = new Map<string, string>(), groupOwners = new Map<string, string>()
  const partitionById = new Map<string, string>()
  if (source.size !== samples.length) errors.push('Source sample IDs are not unique.')
  for (const partition of PARTITIONS) {
    const classes = new Set<string>()
    for (const id of split.assignments[partition]) {
      counts[partition]++
      const sample = source.get(id)
      if (!sample) { errors.push(`Unknown sample ${id}.`); continue }
      if (seen.has(id)) errors.push(`Sample ${id} appears more than once.`)
      seen.add(id)
      partitionById.set(id,partition)
      if (!sample.classId || !mapping.some((item) => item.classId === sample.classId)) errors.push(`Sample ${id} has an invalid or unlabeled class.`)
      else classes.add(sample.classId)
      for (const [value, owners, name] of [[sample.hash, hashOwners, 'Hash'], [sample.groupId, groupOwners, 'Group']] as const) {
        if (owners.has(value) && owners.get(value) !== partition) errors.push(`${name} ${value} crosses partitions.`)
        owners.set(value, partition)
      }
    }
    for (const entry of mapping) if (!classes.has(entry.classId)) errors.push(`${partition} is missing class ${entry.name}.`)
  }
  for (const sample of supervised) if (!seen.has(sample.id)) errors.push(`Sample ${sample.id} is unassigned.`)
  for (const group of connectedGroups(samples)) if (new Set(group.map((sample) => partitionById.get(sample.id)).filter(Boolean)).size > 1) errors.push('A connected group/hash component crosses partitions, including links through unlabeled images.')
  if (Object.values(counts).reduce((sum, count) => sum + count, 0) !== supervised.length) errors.push('Partition counts do not match the supervised dataset.')
  const labelsByHash = new Map<string, string>()
  for (const sample of supervised) {
    if (labelsByHash.has(sample.hash) && labelsByHash.get(sample.hash) !== sample.classId) errors.push(`Conflicting labels for hash ${sample.hash}.`)
    labelsByHash.set(sample.hash, sample.classId!)
  }
  return Object.freeze({ valid: !errors.length, errors: Object.freeze(errors), counts: Object.freeze(counts) })
}
