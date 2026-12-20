import { useState } from 'react'
import type { DatasetClass } from '../../../ml/dataset/types'
export function ClassEditor({ item, count, rename, remove }: { item: DatasetClass; count: number; rename: (name:string) => void; remove: () => void }) {
  const [name,setName] = useState(item.name)
  return <form className="row" onSubmit={(event) => { event.preventDefault(); rename(name) }}>
    <label>Class name<input value={name} maxLength={60} onChange={(event) => setName(event.target.value)} /></label>
    <span>{count} images</span><button type="submit">Rename</button><button type="button" onClick={remove}>Delete</button>
  </form>
}
