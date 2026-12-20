import type { ModelDatabase } from '../database/indexeddb'
import { BACKBONE_ID } from '../ml/dataset/config'
import { PREPROCESSING_ID } from '../ml/config'
import { cacheKey, sessionEmbeddingCache } from '../ml/dataset/featureExtractor'
import { hashBlob } from '../utils/hashing'
import { PROJECT_LIMITS } from './types'
import type { FeatureRecord } from './types'
import type { PreparedDataset } from '../ml/dataset/types'
export const featureId = (projectId: string, hash: string) => `${projectId}:${cacheKey(hash)}`
export class FeatureRepository {
  readonly database: ModelDatabase
  constructor(database: ModelDatabase) { this.database = database }
  async prepare(projectId: string, prepared: PreparedDataset): Promise<FeatureRecord[]> {
    const rows = new Map<string, Float32Array>(), metadata = new Map(prepared.snapshot.samples.map(item => [item.id, item]))
    for (const partition of Object.values(prepared.partitions)) {
      if (partition.embeddingDimension !== prepared.snapshot.embeddingDimension || partition.features.length !== partition.sampleCount * partition.embeddingDimension || !partition.features.every(Number.isFinite)) throw Error('Invalid prepared feature matrix.')
      partition.sampleIds.forEach((id, index) => { const hash = metadata.get(id)?.hash; if (!hash) throw Error('Missing feature association.'); rows.set(hash, partition.features.slice(index * partition.embeddingDimension, (index + 1) * partition.embeddingDimension)) })
    }
    const now = new Date().toISOString(), result: FeatureRecord[] = []
    for (const [hash, values] of rows) result.push({ id: featureId(projectId, hash), projectId, hash, backbone: BACKBONE_ID, backboneVersion: 2, alpha: 1, preprocessing: PREPROCESSING_ID, dimension: values.length, data: values.slice().buffer, checksum: await hashBlob(new Blob([values.slice().buffer])), createdAt: now, lastAccessedAt: now })
    return result
  }
  async readProject(projectId: string, hashes: readonly string[]) {
    const rows = await this.database.featureCache.bulkGet(hashes.map(hash => featureId(projectId, hash))), values = new Map<string, Float32Array>(), invalid: string[] = []
    for (let index = 0; index < rows.length; index++) {
      const row = rows[index]
      if (!row || row.projectId !== projectId || row.hash !== hashes[index] || row.backbone !== BACKBONE_ID || row.backboneVersion !== 2 || row.alpha !== 1 || row.preprocessing !== PREPROCESSING_ID || !(row.data instanceof ArrayBuffer) || !Number.isInteger(row.dimension) || row.dimension < 1 || row.dimension > 4096 || row.data.byteLength !== row.dimension * 4 || !new Float32Array(row.data).every(Number.isFinite) || await hashBlob(new Blob([row.data])) !== row.checksum) { invalid.push(hashes[index]);sessionEmbeddingCache.delete(cacheKey(hashes[index]));continue }
      const vector = new Float32Array(row.data.slice(0)); values.set(row.hash, vector); sessionEmbeddingCache.set(cacheKey(row.hash), vector)
    }
    const updates = rows.filter((row): row is FeatureRecord => !!row && values.has(row.hash)).map(row => ({ ...row, lastAccessedAt: new Date().toISOString() }))
    if (updates.length) await this.database.featureCache.bulkPut(updates)
    return { values, invalid }
  }
  async evict() {
    const rows = await this.database.featureCache.orderBy('lastAccessedAt').toArray(); let bytes = rows.reduce((sum, row) => sum + row.data.byteLength, 0), count = rows.length
    for (const row of rows) { if (bytes <= PROJECT_LIMITS.maxFeatureBytes && count <= PROJECT_LIMITS.maxFeatureEntries) break; await this.database.featureCache.delete(row.id); bytes -= row.data.byteLength; count-- }
  }
  clear(projectId?: string) { sessionEmbeddingCache.clear(); return projectId ? this.database.featureCache.where('projectId').equals(projectId).delete() : this.database.featureCache.clear() }
}
