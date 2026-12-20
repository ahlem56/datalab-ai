import { useEffect, useRef, useState } from 'react'
import { loadBackbone, getBackboneState } from '../../ml/backbone'
import { getMemory, getRuntimeState, getTensorFlowVersion } from '../../ml/runtime'
import { prepareImage } from '../../ml/preprocessing'
import { extractEmbedding } from '../../ml/embeddings'
import type { EmbeddingResult, PreparedImage } from '../../ml/types'
import { mlOperations } from '../../ml/operationCoordinator'
import './MLPrototype.css'

export function MLPrototype() {
  const [, refresh] = useState(0)
  const [image, setImage] = useState<PreparedImage>()
  const current = useRef<PreparedImage | undefined>(undefined)
  const mounted = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<EmbeddingResult>()
  const runtime = getRuntimeState()
  const backbone = getBackboneState()
  const memory = getMemory()

  async function initialize() {
    const operation = loadBackbone()
    refresh((value) => value + 1)
    try { await operation } catch { /* Service exposes its error. */ }
    finally { if (mounted.current) refresh((value) => value + 1) }
  }
  useEffect(() => {
    mounted.current = true
    void loadBackbone().catch(() => {}).finally(() => {
      if (mounted.current) refresh((value) => value + 1)
    })
    const timer = window.setInterval(() => refresh((value) => value + 1), 1000)
    return () => {
      mounted.current = false
      window.clearInterval(timer)
      current.current?.dispose()
      current.current = undefined
    }
  }, [])

  async function upload(file: File) {
    setBusy(true); setError(''); setResult(undefined)
    try {
      const next = await prepareImage(file)
      if (!mounted.current) { next.dispose(); return }
      current.current?.dispose()
      current.current = next
      setImage(next)
    } catch (cause) { if (mounted.current) setError(String(cause)) }
    finally { if (mounted.current) setBusy(false) }
  }
  async function extract() {
    if (!image) return
    setBusy(true); setError(''); setResult(undefined)
    let release:(()=>void)|undefined
    try {
      release=mlOperations.acquire('ML diagnostics')
      const next = await extractEmbedding(image)
      if (mounted.current) setResult(next)
    } catch (cause) { if (mounted.current) setError(String(cause)) }
    finally { release?.();if (mounted.current) setBusy(false) }
  }
  return <main>
    <header><p className="eyebrow">DATALAB AI / PHASE 1A</p><h1>Machine learning diagnostics</h1>
      <p>Local image feature extraction. Development prototype.</p>
      <p className="hint">Images and embeddings stay in this browser session. Pretrained weights download on first load.</p></header>
    <div className="diagnostics">
      <section><h2>TensorFlow.js</h2><dl>
        <dt>Version</dt><dd>{getTensorFlowVersion()}</dd>
        <dt>Status</dt><dd>{runtime.status}</dd>
        <dt>Backend</dt><dd>{runtime.backend ?? 'Pending'}</dd>
        <dt>Allocated tensors</dt><dd>{memory.numTensors}</dd>
        <dt>Tensor bytes</dt><dd>{memory.numBytes.toLocaleString()}</dd>
      </dl>{runtime.error && <p role="alert">{runtime.error}</p>}</section>
      <section><h2>MobileNet</h2><dl>
        <dt>Configuration</dt><dd>V2 / alpha 1.0 / 224 x 224 / package 2.1.1</dd>
        <dt>Status</dt><dd>{backbone.status}</dd>
        <dt>Load + warm-up</dt><dd>{backbone.durationMs?.toFixed(0) ?? '-'} ms</dd>
        <dt>Weights</dt><dd>Frozen / inference only</dd>
      </dl>{backbone.error && <p role="alert">{backbone.error}</p>}
      {backbone.status === 'error' && <button onClick={() => void initialize()}>Retry initialization</button>}</section>
    </div>
    <section><h2>Image testing</h2>
      <label className="upload">Choose a JPG, PNG, or WebP image (maximum 10 MB)
        <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void upload(file)
        }} />
      </label>
      {image && <div className="image-details"><img src={image.url} alt="Uploaded image preview" />
        <p>{image.name}<br />{image.width} x {image.height} pixels<br />{image.size.toLocaleString()} bytes</p></div>}
      <button disabled={!image || busy || backbone.status !== 'ready'} onClick={() => void extract()}>
        {busy ? 'Processing...' : 'Extract embeddings'}</button>
      <p className="hint">Extraction requires a decoded image and a ready backbone.</p>
    </section>
    <section aria-live="polite"><h2>Feature extraction results</h2>
      {error && <p role="alert">{error}</p>}
      {result ? <><p>Success / {result.dimension} dimensions / {result.durationMs.toFixed(1)} ms</p>
        <p>Tensors before / after: {result.tensorsBefore} / {result.tensorsAfter}</p>
        <h3>First 16 values</h3><pre>{Array.from(result.values.slice(0, 16), (value) => value.toFixed(6)).join(', ')}</pre>
        <p className="hint">Contract: {result.preprocessingId}</p></> : <p>No embedding extracted yet.</p>}
      <p className="hint">Memory reporting: {memory.unreliable ? `approximate (${memory.reasons?.join('; ') ?? 'backend limitation'})` : 'reliable tensor accounting'}. GPU allocation may differ.</p>
    </section>
  </main>
}
