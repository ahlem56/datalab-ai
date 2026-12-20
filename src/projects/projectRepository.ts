import Dexie from 'dexie'
import {ClusteringRepository} from './clusteringRepository'
import {NLPRepository} from './nlpRepository'
import {RegressionRepository} from './regressionRepository'
import {TabularRepository} from './tabularRepository'
import type { ModelDatabase } from '../database/indexeddb'
import { DEFAULT_SPLIT } from '../ml/dataset/config'
import { DEFAULT_TRAINING_CONFIG, validateTrainingConfig } from '../ml/training/config'
import { validateSplitConfig } from '../ml/dataset/datasetSplitter'
import { sourceSignature } from '../ml/dataset/identity'
import { analyzeDataset } from '../ml/dataset/datasetAnalyzer'
import { validateLeakage } from '../ml/dataset/datasetValidator'
import { validateTrainingInput } from '../ml/training/trainingValidator'
import { BACKBONE_ID } from '../ml/dataset/config'
import { PREPROCESSING_ID } from '../ml/config'
import { hashBlob } from '../utils/hashing'
import { FeatureRepository } from './featureRepository'
import { PROJECT_LIMITS, ProjectError } from './types'
import type { ProjectRecord, ProjectCommit, ImageDatasetRecord, ImageItemRecord, DatasetBlobRecord, SnapshotRecord, OpenedProject, ProjectModelLink } from './types'
import type { MLTask } from '../ml/core/types/domain'
import type { ImageSample, PreparedPartition, PreparedDataset } from '../ml/dataset/types'
import { validateCompatibility } from '../ml/persistence/compatibilityValidator'
import { assertManifest } from '../ml/core/serialization/artifacts'
const scoped = ['datasets','datasetItems','datasetBlobs','datasetSnapshots','featureCache','projectExperiments','projectEvaluations','projectModelLinks','workspaceStates']
const writeStores = ['projects', ...scoped]
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const nameValue = (name: string) => { const value = name.trim(); if (!value || value.length > 100) throw new ProjectError('NAME', 'Use a project name of 1–100 characters.'); return value }
export function assertProject(value: unknown): asserts value is ProjectRecord {
  if (!value || typeof value !== 'object' || !('schemaVersion' in value) || value.schemaVersion !== 1 || !('id' in value) || typeof value.id !== 'string' || !('name' in value) || typeof value.name !== 'string' || !value.name.trim() || !('task' in value) || !['image-classification','tabular-classification','regression','text-classification','clustering'].includes(String(value.task)) || !('revision' in value) || !Number.isInteger(value.revision) || Number(value.revision) < 1 || !('datasetId' in value) || typeof value.datasetId !== 'string' || !('datasetBytes' in value) || !Number.isFinite(value.datasetBytes)) throw new ProjectError('CORRUPT_PROJECT', 'Unsupported or corrupted project record. Original data was left unchanged.')
}
export class ProjectRepository {
  readonly database: ModelDatabase
  readonly features: FeatureRepository
  private engine: (task: MLTask) => {id: string; algorithmIds: readonly string[]}
  constructor(database: ModelDatabase, engine: (task: MLTask) => {id: string; algorithmIds: readonly string[]}) { this.database = database; this.features = new FeatureRepository(database); this.engine = engine }
  async list() { const rows = await this.database.projects.toArray(); return rows.map(row => { try { assertProject(row); return { project: row, error: null } } catch (error) { return { project: row, error: String(error) } } }) }
  async get(id: string) { const project = await this.database.projects.get(id); if (!project) throw new ProjectError('MISSING_PROJECT', 'This project no longer exists.'); assertProject(project); return project }
  async create(name: string, task: MLTask = 'image-classification', description = '') {
    const engine = this.engine(task); if (task !== 'image-classification') throw new ProjectError('ENGINE_UNAVAILABLE', 'This engine has no persistent workspace implementation yet.')
    const id = crypto.randomUUID(), now = new Date().toISOString(), project: ProjectRecord = { schemaVersion: 1, storage:'local',id, name: nameValue(name), description: description.slice(0, 2000), task, engineId: engine.id, algorithmId: engine.algorithmIds[0], datasetId: crypto.randomUUID(), createdAt: now, updatedAt: now, lastOpenedAt: null, revision: 1, datasetRevision: 0, status: 'draft', itemCount: 0, datasetBytes: 0 }
    await this.database.transaction('rw', ['projects','datasets','workspaceStates'], async () => {
      if (await this.database.projects.count() >= PROJECT_LIMITS.maxProjects) throw new ProjectError('PROJECT_LIMIT', 'Project limit reached; no existing project was evicted.')
      await this.database.projects.add(project)
      await this.database.datasets.add({ schemaVersion: 1, id: project.datasetId, projectId: id, task, revision: 0, classes: [], config: DEFAULT_SPLIT, signature: sourceSignature([], []), quality: analyzeDataset([], []) })
      await this.database.workspaceStates.add({ kind: 'image', schemaVersion: 1, id, projectId: id, task, tab: 'dataset', training: DEFAULT_TRAINING_CONFIG, consultations: [] })
    }); return project
  }
  private async checkBudget(project: ProjectRecord, bytes: number) {
    const rows = await this.database.projects.toArray(), total = rows.reduce((sum, row) => sum + row.datasetBytes, 0) - project.datasetBytes + bytes
    if (bytes > PROJECT_LIMITS.maxProjectBytes || total > PROJECT_LIMITS.maxDatasetBytes) throw new ProjectError('STORAGE_LIMIT', 'Original dataset storage limit reached. Remove data explicitly; caches never evict original images.')
  }
  async commit(id: string, expectedRevision: number, value: ProjectCommit) {
    const project = await this.get(id), draft = value.draft
    if (project.task !== 'image-classification' || draft.datasetId !== project.datasetId) throw new ProjectError('WORKSPACE_ID', 'Project and dataset identities differ.')
    validateSplitConfig(draft.config); validateTrainingConfig(value.training)
    if (draft.samples.length > 500 || new Set(draft.samples.map(sample => sample.id)).size !== draft.samples.length) throw new ProjectError('DATASET_LIMIT', 'Use at most 500 unique image identifiers.')
    const classes = new Set(draft.classes.map(item => item.id))
    if (draft.classes.length > 5 || classes.size !== draft.classes.length || draft.classes.some(item => !item.name.trim() || item.name.length > 60) || new Set(draft.classes.map(item => item.name.trim().toLowerCase())).size !== draft.classes.length) throw new ProjectError('CLASSES', 'Invalid class identities or names.')
    const previous = await this.database.datasetItems.where('projectId').equals(id).toArray(), byId = new Map(previous.map(item => [item.id, item])), items: ImageItemRecord[] = [], blobs: DatasetBlobRecord[] = []
    for (const [position,sample] of draft.samples.entries()) {
      if (!(sample.file instanceof Blob) || !(sample.preview instanceof Blob) || sample.file.size !== sample.size || !sample.size || sample.size > 10 * 1024 * 1024 || !/^[a-f0-9]{64}$/.test(sample.hash) || !sample.groupId.trim() || sample.classId !== null && !classes.has(sample.classId) || !['image/png','image/jpeg','image/webp'].includes(sample.mimeType) || !Number.isInteger(sample.width) || !Number.isInteger(sample.height) || sample.width < 1 || sample.height < 1) throw new ProjectError('IMAGE_METADATA', 'Invalid image metadata, annotation or binary association.')
      const existing = byId.get(sample.id)
      if (existing && (existing.hash !== sample.hash || existing.size !== sample.size)) throw new ProjectError('IMMUTABLE_IMAGE', 'Replace an original image by removing and reimporting it with a new ID.')
      const blobId = existing?.blobId ?? crypto.randomUUID(), {file, preview, ...metadata} = sample
      items.push({ ...metadata, schemaVersion: 1, task: 'image-classification', projectId: id, datasetId: project.datasetId, blobId, validation: 'valid',position })
      if (!existing) { if (await Dexie.waitFor(hashBlob(file)) !== sample.hash) throw new ProjectError('IMAGE_HASH', 'Image content does not match its SHA-256 identity.'); blobs.push({ id: blobId, projectId: id, itemId: sample.id, original: file.slice(0, file.size, sample.mimeType), preview, bytes: file.size + preview.size }) }
    }
    const oldBlobs = await this.database.datasetBlobs.where('projectId').equals(id).toArray(), retainedBlobIds = new Set(items.map(item => item.blobId)), bytes = oldBlobs.filter(row => retainedBlobIds.has(row.id)).reduce((sum, row) => sum + row.bytes, 0) + blobs.reduce((sum, row) => sum + row.bytes, 0)
    await this.checkBudget(project, bytes)
    let estimated: StorageEstimate | undefined
    try { if (typeof navigator !== 'undefined' && navigator.storage?.estimate) estimated = await Dexie.waitFor(navigator.storage.estimate()) } catch { /* Optional advisory preflight; the transaction remains authoritative. */ }
    if (bytes > project.datasetBytes && estimated?.quota !== undefined && estimated.usage !== undefined && estimated.usage + bytes - project.datasetBytes > estimated.quota) throw new ProjectError('STORAGE_QUOTA', 'Browser estimated capacity is insufficient. Original data was not changed.')
    const signature = sourceSignature(draft.classes, draft.samples), oldDataset = await this.database.datasets.get(project.datasetId), changed = oldDataset?.signature !== signature || !same(oldDataset.config, draft.config), datasetRevision = project.datasetRevision + (changed ? 1 : 0)
    let prepared: PreparedDataset | undefined
    if (draft.split && draft.split.sourceSignature === signature && same(draft.split.config, draft.config) && !validateLeakage(draft.samples, draft.classes.map((item, index) => ({ classId: item.id, name: item.name, index })), draft.split).valid) throw new ProjectError('LEAKAGE', 'Unsafe partition assignments cannot be committed.')
    if (draft.prepared && draft.prepared.snapshot.sourceSignature === signature && same(draft.prepared.snapshot.split.config, draft.config)) {
      if (draft.prepared.snapshot.datasetId !== project.datasetId || draft.prepared.snapshot.backbone.weights !== BACKBONE_ID || draft.prepared.snapshot.preprocessingId !== PREPROCESSING_ID) throw new ProjectError('PREPARATION_ID', 'Prepared data uses an incompatible identity.')
      validateTrainingInput({ classes: draft.classes, samples: draft.samples, splitConfig: draft.config, prepared: draft.prepared }, value.training)
      const test = draft.prepared.partitions.test, snapshot = draft.prepared.snapshot, metadata = new Map(snapshot.samples.map(item => [item.id, item]))
      if (test.sampleCount !== test.sampleIds.length || !same(test.sampleIds, snapshot.split.assignments.test) || test.labels.length !== test.sampleCount || test.labels.some((label, index) => snapshot.mapping[label]?.classId !== metadata.get(test.sampleIds[index])?.classId)) throw new ProjectError('TEST_SNAPSHOT', 'Test partition does not match its frozen metadata.')
      prepared = draft.prepared
    }
    const snapshotId = prepared ? `${id}:${prepared.snapshot.datasetId}@${prepared.snapshot.preparedAt}` : undefined, newPreparation = !!prepared && snapshotId !== oldDataset?.activeSnapshotId
    const featureRows = prepared && newPreparation ? await this.features.prepare(id, prepared) : []
    const dataset: ImageDatasetRecord = { schemaVersion: 1, id: project.datasetId, projectId: id, task: 'image-classification', revision: datasetRevision, classes: draft.classes, config: draft.config, split: draft.split, signature, activeSnapshotId: snapshotId, quality: analyzeDataset(draft.classes, draft.samples) }
    await this.database.transaction('rw', writeStores, async () => {
      const current = await this.get(id); if (current.revision !== expectedRevision) throw new ProjectError('STORAGE_CONFLICT', 'This project changed in another tab. Local edits were not overwritten; reload the committed version explicitly.')
      await this.checkBudget(current, bytes)
      for (const row of items) if (!same(row, byId.get(row.id))) await this.database.datasetItems.put(row)
      for (const row of previous) if (!items.some(item => item.id === row.id)) { await this.database.datasetItems.delete([id, row.id]); await this.database.datasetBlobs.delete(row.blobId) }
      if (blobs.length) await this.database.datasetBlobs.bulkAdd(blobs)
      await this.database.datasets.put(dataset)
      if (prepared && snapshotId && newPreparation) await this.database.datasetSnapshots.put({ id: snapshotId, projectId: id, datasetRevision, snapshot: prepared.snapshot, leakage: prepared.leakage, progress: prepared.progress, durationMs: prepared.durationMs })
      if (featureRows.length) await this.database.featureCache.bulkPut(featureRows)
      await this.features.evict()
      if (value.experiments.some(row => row.projectId !== id) || value.evaluations.some(row => row.projectId !== id)) throw new ProjectError('PROJECT_SCOPE', 'History belongs to another project.')
      if (value.experiments.length) await this.database.projectExperiments.bulkPut([...value.experiments])
      if (value.evaluations.length) await this.database.projectEvaluations.bulkPut([...value.evaluations])
      await this.database.workspaceStates.put({ kind: 'image', schemaVersion: 1, id, projectId: id, task: 'image-classification', tab: value.tab, training: value.training, trainingStudio:value.trainingStudio, consultations: value.consultations,operation:value.operation })
      await this.database.projects.put({ ...current, name: value.name === undefined ? current.name : nameValue(value.name), description: value.description ?? current.description, revision: current.revision + 1, datasetRevision, itemCount: items.length, datasetBytes: bytes, updatedAt: new Date().toISOString(), status: prepared ? 'ready' : oldDataset?.activeSnapshotId || draft.prepared ? 'outdated' : 'draft' })
    }); return expectedRevision + 1
  }
  async open(id: string, remember = true): Promise<OpenedProject> {
    const project = await this.get(id); this.engine(project.task)
    const [dataset, workspace, items, blobs, experiments, evaluations, links] = await Promise.all([this.database.datasets.get(project.datasetId), this.database.workspaceStates.get(id), this.database.datasetItems.where('projectId').equals(id).toArray(), this.database.datasetBlobs.where('projectId').equals(id).toArray(), this.database.projectExperiments.where('projectId').equals(id).toArray(), this.database.projectEvaluations.where('projectId').equals(id).toArray(), this.database.projectModelLinks.where('projectId').equals(id).toArray()])
    if (!dataset || dataset.schemaVersion !== 1 || dataset.projectId !== id || dataset.task !== 'image-classification' || !workspace || workspace.kind !== 'image' || workspace.schemaVersion !== 1 || workspace.projectId !== id) throw new ProjectError('CORRUPT_WORKSPACE', 'Project dataset/workspace record is missing or unsupported. Original records were not altered.')
    if (!Array.isArray(dataset.classes) || items.length !== project.itemCount) throw new ProjectError('CORRUPT_DATASET', 'Dataset items or class metadata are missing; project was not altered.')
    validateSplitConfig(dataset.config);validateTrainingConfig(workspace.training)
    const byBlob = new Map(blobs.map(row => [row.id, row])), samples: ImageSample[] = []
    for (const item of items.sort((a,b)=>a.position-b.position)) {
      const binary = byBlob.get(item.blobId)
      if (item.schemaVersion !== 1 || item.validation !== 'valid' || item.task !== 'image-classification' || item.projectId !== id || item.datasetId !== project.datasetId || !binary || binary.projectId !== id || binary.itemId !== item.id || !(binary.original instanceof Blob) || !(binary.preview instanceof Blob) || binary.original.size !== item.size || await hashBlob(binary.original) !== item.hash) throw new ProjectError('MISSING_BINARY', `Missing or corrupted original image ${item.filename}. Project left unchanged; do not substitute other files silently.`)
      const {schemaVersion, task, projectId, datasetId, blobId, validation, position, ...metadata} = item; void [schemaVersion, task, projectId, datasetId, blobId, validation,position]
      samples.push({ ...metadata, file: new File([binary.original], item.filename, { type: item.mimeType }), preview: binary.preview })
    }
    const warnings: string[] = [], hashes = [...new Set(samples.filter(item=>item.classId!==null).map(item => item.hash))], cached = await this.features.readProject(id, hashes)
    if(workspace.operation)warnings.push(`Previous ${workspace.operation} operation did not commit its completion. Last saved data is restored; the interrupted operation is not resumed.`)
    let prepared: PreparedDataset | undefined
    if (dataset.activeSnapshotId) {
      const stored = await this.database.datasetSnapshots.get(dataset.activeSnapshotId)
      try { if (!stored || stored.projectId !== id || stored.snapshot.datasetId !== project.datasetId || stored.snapshot.sourceSignature !== sourceSignature(dataset.classes, samples) || !same(stored.snapshot.split.config, dataset.config) || stored.snapshot.backbone.weights !== BACKBONE_ID || stored.snapshot.preprocessingId !== PREPROCESSING_ID || !validateLeakage(samples, stored.snapshot.mapping, stored.snapshot.split).valid) throw Error('Snapshot references or preprocessing no longer match.')
        prepared = this.rebuild(stored, cached.values)
      } catch (error) { warnings.push(`Preparation unavailable: ${String(error)} Keep the original split and Prepare again; missing or incompatible features will be recomputed.`) }
    } else if (project.status === 'outdated') warnings.push('Dataset edits made the previous preparation outdated. Generate a valid split and prepare again; historical runs were not modified.')
    if (cached.invalid.length && dataset.activeSnapshotId) warnings.push(`${cached.invalid.length} feature entries missing or incompatible. Original images and trained models are unaffected.`)
    const recovered = experiments.map(record => ['completed','failed','cancelled'].includes(record.run.status) ? record : { ...record, modelSave: 'unavailable' as const, run: { ...record.run, status: 'failed' as const, endedAt: new Date().toISOString(), error: { code: 'INTERRUPTED', message: 'Previous operation was interrupted; exact-epoch resume is not supported.' } } })
    if(recovered.some(row=>row.run.error?.code==='INTERRUPTED'))warnings.push('An interrupted training run is available as failed history, not an active/resumable model.')
    if(remember){await this.database.projects.update(id, { lastOpenedAt: new Date().toISOString() });await this.database.workspaceStates.put({ kind: 'application', id: '@application', projectId: null, lastActiveProjectId: id })}
    const restoredExperiments=recovered.map(record=>record.run.status==='completed'&&record.modelSave==='pending'&&!record.modelRecordId?{...record,modelSave:'unavailable' as const,modelSaveError:'Automatic model saving was interrupted before saved weights were linked. History is retained; runtime weights cannot survive a reload.'}:record)
    return { project, draft: { datasetId: project.datasetId, classes: dataset.classes, samples, config: dataset.config, split: dataset.split, prepared }, workspace, experiments: restoredExperiments, evaluations, links, warnings, reusedFeatures: cached.values.size }
  }
  private rebuild(stored: SnapshotRecord, cached: Map<string, Float32Array>): PreparedDataset {
    const snapshot = stored.snapshot, metadata = new Map(snapshot.samples.map(item => [item.id, item])), build = (role: 'train'|'validation'|'test'): PreparedPartition => {
      const sampleIds = snapshot.split.assignments[role], features = new Float32Array(sampleIds.length * snapshot.embeddingDimension), labels = new Int32Array(sampleIds.length)
      sampleIds.forEach((id, index) => { const item = metadata.get(id), vector = item ? cached.get(item.hash) : undefined, label = snapshot.mapping.find(entry => entry.classId === item?.classId); if (!vector || vector.length !== snapshot.embeddingDimension || !label) throw Error('Compatible feature/label association missing.'); features.set(vector, index * snapshot.embeddingDimension); labels[index] = label.index })
      return { sampleIds, features, labels, sampleCount: sampleIds.length, embeddingDimension: snapshot.embeddingDimension, classCount: snapshot.mapping.length }
    }
    return { snapshot, partitions: { train: build('train'), validation: build('validation'), test: build('test') }, leakage: stored.leakage, durationMs: stored.durationMs, progress: { ...stored.progress, cacheHits: snapshot.samples.filter(item => item.classId !== null).length, cacheMisses: 0, reused: snapshot.samples.filter(item => item.classId !== null).length, newlyExtracted: 0 } }
  }
  async rename(id: string, revision: number, name: string) { await this.database.transaction('rw', this.database.projects, async () => { const row = await this.get(id); if (row.revision !== revision) throw new ProjectError('STORAGE_CONFLICT', 'Project changed; refresh before renaming.'); await this.database.projects.put({ ...row, name: nameValue(name), revision: revision + 1, updatedAt: new Date().toISOString() }) }); return this.get(id) }
  async duplicate(id: string, revision: number, name: string) {
    if((await this.get(id)).task==='clustering')return new ClusteringRepository(this.database).duplicate(id,revision,name)
    if((await this.get(id)).task==='text-classification')return new NLPRepository(this.database).duplicate(id,revision,name)
    if((await this.get(id)).task==='regression')return new RegressionRepository(this.database).duplicate(id,revision,name)
    if((await this.get(id)).task==='tabular-classification')return new TabularRepository(this.database).duplicate(id,revision,name)
    const original = await this.open(id,false); if (original.project.revision !== revision) throw new ProjectError('STORAGE_CONFLICT', 'Project changed; refresh before duplication.')
    // Independent binary records and fresh editable identities; no shared mutable annotations or model/history links.
    const resultId = crypto.randomUUID(), datasetId = crypto.randomUUID(), classIds = new Map(original.draft.classes.map(item => [item.id, crypto.randomUUID()])), itemIds = new Map(original.draft.samples.map(item => [item.id, crypto.randomUUID()])), classes = original.draft.classes.map(item => ({ ...item, id: classIds.get(item.id)! })), now = new Date().toISOString()
    await this.database.transaction('rw', writeStores, async () => {
      if ((await this.get(id)).revision !== revision) throw new ProjectError('STORAGE_CONFLICT', 'Source changed during duplication.')
      if (await this.database.projects.count() >= PROJECT_LIMITS.maxProjects) throw new ProjectError('PROJECT_LIMIT', 'Project limit reached.')
      await this.checkBudget({ ...original.project, datasetBytes: 0 }, original.project.datasetBytes)
      const samples = original.draft.samples.map(item => ({ ...item, id: itemIds.get(item.id)!, classId: item.classId ? classIds.get(item.classId)! : null, groupId: itemIds.get(item.groupId) ?? item.groupId })), signature = sourceSignature(classes, samples)
      const split = original.draft.split?.sourceSignature===sourceSignature(original.draft.classes,original.draft.samples) ? { ...original.draft.split, sourceSignature: signature, assignments: { train: original.draft.split.assignments.train.map(key => itemIds.get(key)!), validation: original.draft.split.assignments.validation.map(key => itemIds.get(key)!), test: original.draft.split.assignments.test.map(key => itemIds.get(key)!) } } : undefined
      for (const [position,item] of samples.entries()) { const blobId = crypto.randomUUID(), {file, preview, ...metadata} = item; await this.database.datasetBlobs.add({ id: blobId, projectId: resultId, itemId: item.id, original: file.slice(), preview, bytes: file.size + preview.size }); await this.database.datasetItems.add({ ...metadata, schemaVersion: 1, task: 'image-classification', projectId: resultId, datasetId, blobId, validation: 'valid',position }) }
      await this.database.projects.add({ ...original.project, id: resultId, name: nameValue(name), datasetId, revision: 1, datasetRevision: 1, createdAt: now, updatedAt: now, lastOpenedAt: null, status: 'draft' })
      await this.database.datasets.add({ schemaVersion: 1, id: datasetId, projectId: resultId, task: 'image-classification', revision: 1, classes, config: original.draft.config, split, signature, quality: analyzeDataset(classes, samples) })
      await this.database.workspaceStates.add({ ...original.workspace, id: resultId, projectId: resultId, tab: 'dataset', consultations: [] })
    }); return this.get(resultId)
  }
  async delete(id: string, revision: number) {
    if((await this.get(id)).task==='clustering')return new ClusteringRepository(this.database).delete(id,revision)
    if((await this.get(id)).task==='text-classification')return new NLPRepository(this.database).delete(id,revision)
    if((await this.get(id)).task==='regression')return new RegressionRepository(this.database).delete(id,revision)
    if((await this.get(id)).task==='tabular-classification')return new TabularRepository(this.database).delete(id,revision)
    await this.database.transaction('rw', writeStores, async () => { if ((await this.get(id)).revision !== revision) throw new ProjectError('STORAGE_CONFLICT', 'Project changed; refresh before deletion.'); for (const table of scoped) await this.database.table(table).where('projectId').equals(id).delete(); await this.database.projects.delete(id); const app = await this.database.workspaceStates.get('@application'); if (app?.kind === 'application' && app.lastActiveProjectId === id) await this.database.workspaceStates.put({ ...app, lastActiveProjectId: null }) })
  }
  async link(id: string, recordId: string, storage: 'legacy'|'engine' = 'legacy'): Promise<ProjectModelLink> {
    const project = await this.get(id), record = storage === 'legacy' ? await this.database.models.get(recordId) : await this.database.engineArtifacts.get(recordId)
    const manifest = record && ('artifact' in record ? record.artifact.manifest : record.manifest)
    if(record){if('artifact' in record)validateCompatibility(record.artifact);else{assertManifest(record.manifest);if(record.manifest.engineId!==project.engineId||record.manifest.algorithmId!==project.algorithmId)throw new ProjectError('MODEL_COMPATIBILITY','Engine/algorithm mismatch.')}}
    if (!manifest || manifest.task !== project.task) throw new ProjectError('MODEL_COMPATIBILITY', 'Model missing or incompatible with this project task.')
    const link: ProjectModelLink = { projectId: id, modelKey: `${storage}:${recordId}`, recordId, storage, runId: 'trainingRunId' in manifest ? manifest.trainingRunId : manifest.provenance.runId, snapshotId: 'datasetSnapshotId' in manifest ? manifest.datasetSnapshotId : manifest.provenance.snapshotId, modelId: manifest.modelId }
    await this.database.transaction('rw', this.database.projects, this.database.projectModelLinks,this.database.models,this.database.engineArtifacts, async () => { await this.get(id);if(!(storage==='legacy'?await this.database.models.get(recordId):await this.database.engineArtifacts.get(recordId)))throw new ProjectError('MODEL_MISSING','Model was deleted before association.'); await this.database.projectModelLinks.put(link) }); return link
  }
  async lastActive() { const row = await this.database.workspaceStates.get('@application'); return row?.kind === 'application' ? row.lastActiveProjectId : null }
  async clearLastActive() { await this.database.workspaceStates.put({ kind: 'application', id: '@application', projectId: null, lastActiveProjectId: null }) }
}
