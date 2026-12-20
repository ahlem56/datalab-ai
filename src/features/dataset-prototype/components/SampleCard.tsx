import { useEffect, useRef } from 'react'
import type { DatasetClass, ImageSample } from '../../../ml/dataset/types'
export function SampleCard({ sample, classes, selected, toggle, update, remove,duplicate=false,conflicting=false }: {
  sample: ImageSample; classes: readonly DatasetClass[]; selected: boolean
  toggle: () => void; update: (changes: Partial<Pick<ImageSample,'classId'|'groupId'>>) => void; remove: () => void;duplicate?:boolean;conflicting?:boolean
}) {
  const image = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const next = URL.createObjectURL(sample.preview)
    if (image.current) image.current.src=next
    return () => URL.revokeObjectURL(next)
  },[sample.preview])
  return <article className="sample-card">
    <p className="hint">{sample.classId?'Labeled':'Unlabeled / excluded from preparation'}{duplicate?' / duplicate bytes':''}{conflicting?' / conflicting labels':''}{Math.min(sample.width,sample.height)<224?' / low resolution':''}</p>
    <label><input type="checkbox" checked={selected} onChange={toggle} /> Select {sample.filename}</label>
    <img ref={image} alt={sample.filename} loading="lazy" width="128" height="128" />
    <small>{sample.width} × {sample.height} · {sample.size.toLocaleString()} bytes</small>
    <label>Class<select value={sample.classId ?? ''} onChange={(event) => update({ classId: event.target.value || null })}>
      <option value="">Unlabeled</option>{classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
    </select></label>
    <label>Group<input value={sample.groupId} maxLength={80} onChange={(event) => update({ groupId: event.target.value })} /></label>
    <small title={sample.hash}>SHA-256: {sample.hash.slice(0,16)}…</small>
    <button type="button" onClick={remove}>Remove image</button>
  </article>
}
