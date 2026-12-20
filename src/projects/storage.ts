import { projectRepository } from './workspace'
export async function projectStorage(repository = projectRepository) {
  const database = repository.database, [projects, features, models, engines] = await Promise.all([database.projects.toArray(), database.featureCache.toArray(), database.models.toArray(), database.engineArtifacts.toArray()])
  let usage: number | null = null, quota: number | null = null, persistent: boolean | null = null
  try { if (typeof navigator !== 'undefined' && navigator.storage) { const estimate = await navigator.storage.estimate(); usage = estimate.usage ?? null; quota = estimate.quota ?? null; persistent = navigator.storage.persisted ? await navigator.storage.persisted() : null } } catch { /* Estimation is optional, not a storage guarantee. */ }
  return { projects: projects.length, items: projects.reduce((sum, row) => sum + row.itemCount, 0), originalBytes: projects.reduce((sum, row) => sum + row.datasetBytes, 0), featureBytes: features.reduce((sum, row) => sum + row.data.byteLength, 0), modelBytes: [...models, ...engines].reduce((sum, row) => sum + row.byteSize, 0), usage, quota, persistent }
}
