import { shuffle } from '../../utils/seededRandom'
import { DEFAULT_SPLIT, PARTITIONS } from './config'
import { connectedGroups } from './groups'
import { sourceSignature } from './identity'
import { createLabelMapping, encodeLabel } from './labelEncoder'
import { validateLeakage } from './datasetValidator'
import { validMetadata } from './datasetAnalyzer'
import { DatasetPreparationError } from './types'
import type { DatasetClass, DatasetSplit, ImageSample, SplitConfig } from './types'

export function validateSplitConfig(config: SplitConfig) {
  const ratios = PARTITIONS.map((partition) => config[partition])
  if (ratios.some((ratio) => !Number.isFinite(ratio) || ratio <= 0 || ratio >= 1) || Math.abs(ratios.reduce((sum, ratio) => sum + ratio, 0) - 1) > 1e-8 || !Number.isInteger(config.seed) || config.seed < 0 || config.seed > 0xffffffff) throw new DatasetPreparationError('SPLIT_CONFIG', 'Use three positive ratios summing to 100% and an integer seed from 0 to 4294967295.')
}

export function splitDataset(classes: readonly DatasetClass[], samples: readonly ImageSample[], config: SplitConfig = DEFAULT_SPLIT): DatasetSplit {
  validateSplitConfig(config)
  if (samples.length > 500 || samples.some((sample) => !validMetadata(sample))) throw new DatasetPreparationError('METADATA', 'Use at most 500 valid images with nonempty group IDs; remove and reimport invalid samples.')
  const mapping = createLabelMapping(classes)
  const labeled = samples.filter((sample) => sample.classId !== null)
  if (new Set(samples.map((sample) => sample.id)).size !== samples.length) throw new DatasetPreparationError('DUPLICATE_ID', 'Image identifiers must be unique.')
  const labels = new Map<string, string>()
  for (const sample of labeled) {
    encodeLabel(mapping, sample.classId!)
    if (labels.has(sample.hash) && labels.get(sample.hash) !== sample.classId) throw new DatasetPreparationError('CONFLICTING_LABELS', 'Resolve conflicting labels on exact duplicates before splitting.')
    labels.set(sample.hash, sample.classId!)
  }
  const components = connectedGroups(samples).map((group) => group.filter((sample) => sample.classId !== null)).filter((group) => group.length).sort((a,b) => a[0].id.localeCompare(b[0].id))
  const groups = shuffle(components, config.seed).map((items) => ({ items, counts: mapping.map((entry) => items.filter((sample) => sample.classId === entry.classId).length) }))
  for (const entry of mapping) if (groups.filter((group) => group.counts[entry.index] > 0).length < 3) throw new DatasetPreparationError('INSUFFICIENT_GROUPS', `${entry.name} needs at least three independent groups. Add independent images or correct group assignments.`)
  const assignment = groups.map(() => -1)
  const counts = PARTITIONS.map(() => mapping.map(() => 0))
  const totals = mapping.map((entry) => labeled.filter((sample) => sample.classId === entry.classId).length)
  const targets = PARTITIONS.map((partition) => totals.map((total) => total * config[partition]))
  const score = () => counts.reduce((sum, row, p) => sum + row.reduce((value, count, c) => value + (count - targets[p][c]) ** 2 / Math.max(1, targets[p][c]), 0), 0)
  function add(g: number, p: number, sign: number) { groups[g].counts.forEach((count, c) => { counts[p][c] += sign * count }) }
  // First solve class coverage, then optimize ratio fit. Bound search rather than freezing the UI indefinitely.
  let visits = 0
  function cover(): boolean {
    if (++visits > 100000) return false
    let chosen: { partition: number; candidates: number[] } | undefined
    for (let p = 0; p < 3; p++) for (let c = 0; c < mapping.length; c++) {
      if (counts[p][c]) continue
      const candidates = groups.flatMap((group, g) => assignment[g] === -1 && group.counts[c] > 0 ? [g] : [])
      if (!candidates.length) return false
      if (!chosen || candidates.length < chosen.candidates.length) chosen = { partition: p, candidates }
    }
    if (!chosen) return true
    const { partition: p, candidates } = chosen
    candidates.sort((a,b) => groups[a].items.length - groups[b].items.length || a - b)
    for (const g of candidates) {
      assignment[g] = p; add(g,p,1)
      if (cover()) return true
      add(g,p,-1); assignment[g] = -1
    }
    return false
  }
  if (!cover()) throw new DatasetPreparationError('SPLIT_COVERAGE', visits > 100000 ? 'Coverage search limit reached. Simplify connected groups or try another seed; no unsafe split was produced.' : 'These connected groups cannot represent every class in all partitions. Add independent groups or correct group assignments.')
  const remaining = groups.map((_, g) => g).filter((g) => assignment[g] === -1).sort((a,b) => groups[b].items.length - groups[a].items.length || a-b)
  for (const g of remaining) {
    let best = 0, bestScore = Infinity
    for (let p=0; p<3; p++) { add(g,p,1); const value=score(); add(g,p,-1); if (value < bestScore) { bestScore=value; best=p } }
    assignment[g] = best; add(g,best,1)
  }
  // Whole-component local improvement. Never remove the final instance of a class.
  for (let pass=0; pass<4; pass++) {
    let changed = false
    for (let g=0; g<groups.length; g++) {
      const from=assignment[g]
      if (groups[g].counts.some((count,c) => count > 0 && counts[from][c] <= count)) continue
      let best=from, bestScore=score()
      add(g,from,-1)
      for (let p=0;p<3;p++) if (p!==from) { add(g,p,1); const value=score(); add(g,p,-1); if (value < bestScore - 1e-9) { best=p; bestScore=value } }
      add(g,best,1); assignment[g]=best; changed ||= best!==from
    }
    if (!changed) break
  }
  const assignments = { train: [] as string[], validation: [] as string[], test: [] as string[] }
  groups.forEach((group,g) => assignments[PARTITIONS[assignment[g]]].push(...group.items.map((sample) => sample.id)))
  const result: DatasetSplit = Object.freeze({ config: Object.freeze({ ...config }), sourceSignature: sourceSignature(classes,samples), assignments: Object.freeze({ train: Object.freeze(assignments.train.sort()), validation: Object.freeze(assignments.validation.sort()), test: Object.freeze(assignments.test.sort()) }) })
  const report = validateLeakage(samples,mapping,result)
  if (!report.valid) throw new DatasetPreparationError('LEAKAGE', report.errors.join(' '))
  return result
}
