import { ModelDatabase, modelDatabase } from '../../database/indexeddb'
import { assertArtifact } from '../core/serialization/artifacts'
import { ARTIFACT_LIMITS } from '../core/serialization/limits'
import { jsonBytes, cloneJSON } from '../core/serialization/json'
import { MLError } from '../core/errors/MLError'
import type { ModelArtifact } from '../core/types/artifacts'
import type { SerializerRegistry } from '../core/registry/SerializerRegistry'
/** Shared envelope storage. Legacy stores remain readable and are included in the same safety budget. */
export class ArtifactRepository {
  readonly database: ModelDatabase
  constructor(database = modelDatabase) { this.database = database }
  list() { return this.database.engineArtifacts.toArray() }
  async get(id: string): Promise<ModelArtifact> {
    const [record, rows] = await this.database.transaction('r', this.database.engineArtifacts, this.database.engineFiles, () => Promise.all([this.database.engineArtifacts.get(id), this.database.engineFiles.where('recordId').equals(id).toArray()]))
    if (!record) throw new MLError('ARTIFACT_MISSING', 'Saved engine artifact is missing.')
    return assertArtifact({ manifest: record.manifest, files: Object.fromEntries(rows.map(row => [row.path, new Uint8Array(row.data)])) })
  }
  async save(value: ModelArtifact) {
    const artifact = await assertArtifact(value), byteSize = jsonBytes(artifact.manifest).byteLength + Object.values(artifact.files).reduce((sum, bytes) => sum + bytes.byteLength, 0)
    if (byteSize > ARTIFACT_LIMITS.maxRecordBytes) throw new MLError('ARTIFACT_SIZE', 'Artifact exceeds record safety limit.')
    const id = crypto.randomUUID(); let committed = false
    try {
      await this.database.transaction('rw', this.database.models, this.database.engineArtifacts, this.database.engineFiles, async () => {
        const [legacy, current] = await Promise.all([this.database.models.toArray(), this.database.engineArtifacts.toArray()]), all = [...legacy, ...current]
        if (all.length >= ARTIFACT_LIMITS.maxModels || all.reduce((sum, record) => sum + record.byteSize, 0) + byteSize > ARTIFACT_LIMITS.maxTotalBytes) throw new MLError('STORAGE_POLICY', 'Saved artifact limit reached; no records were evicted.')
        await this.database.engineArtifacts.add({ id, manifest: cloneJSON(artifact.manifest), createdAt: new Date().toISOString(), byteSize })
        await this.database.engineFiles.bulkAdd(Object.entries(artifact.files).map(([path, bytes]) => ({ recordId: id, path, data: bytes.slice().buffer })))
      })
      committed = true; await this.get(id); return id
    } catch (error) { if (committed) await this.delete(id).catch(() => {}); throw error }
  }
  restore(id: string, serializers: SerializerRegistry) { return this.get(id).then(artifact => serializers.restore(artifact)) }
  delete(id: string) { return this.database.transaction('rw', this.database.engineArtifacts, this.database.engineFiles,this.database.projectModelLinks, async () => { if(await this.database.projectModelLinks.where('recordId').equals(id).count())throw new MLError('MODEL_LINKED','Unlink this model from projects before deleting it.');await this.database.engineFiles.where('recordId').equals(id).delete(); await this.database.engineArtifacts.delete(id) }) }
}
