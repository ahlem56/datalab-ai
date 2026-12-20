import type { ImageSampleMetadata } from './types'
// Union-find also handles transitive connections: group A -> duplicate hash -> group B.
export function connectedGroups<S extends ImageSampleMetadata>(samples: readonly S[]): S[][] {
  const sorted = [...samples].sort((a,b) => a.id.localeCompare(b.id))
  const parent = sorted.map((_, index) => index)
  function root(index: number): number {
    if (parent[index] !== index) parent[index] = root(parent[index])
    return parent[index]
  }
  const keys = new Map<string, number>()
  sorted.forEach((sample, index) => {
    for (const key of [`hash:${sample.hash}`, `group:${sample.groupId}`]) {
      const other = keys.get(key)
      if (other !== undefined) parent[root(index)] = root(other)
      else keys.set(key, index)
    }
  })
  const groups = new Map<number, S[]>()
  sorted.forEach((sample, index) => { const key = root(index); groups.set(key, [...groups.get(key) ?? [], sample]) })
  return [...groups.values()]
}
