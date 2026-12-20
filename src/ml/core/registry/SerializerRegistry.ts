import { MLError } from '../errors/MLError'
import { ML_TASKS } from '../types/domain'
import type { MLTask } from '../types/domain'
import type { SerializerIdentity } from '../contracts/artifact'
import type { TrainedModelHandle } from '../types/results'
interface Reader { readonly identity: SerializerIdentity; restore(input: unknown): Promise<TrainedModelHandle<MLTask>> }
export function manifestRouting(input: unknown): SerializerIdentity {
  if (!input || typeof input !== 'object' || !('manifest' in input)) throw new MLError('MANIFEST', 'Artifact manifest is missing.')
  const manifest = input.manifest
  if (!manifest || typeof manifest !== 'object' || !('task' in manifest) || typeof manifest.task !== 'string' || !ML_TASKS.some(task => task === manifest.task)) throw new MLError('MANIFEST_TASK', 'Unknown artifact task.')
  // This legacy route is still fully checked by the image compatibility validator before allocation.
  if ('formatVersion' in manifest && manifest.formatVersion === '1.0.0' && manifest.task === 'image-classification') return { task: 'image-classification', engineId: 'datalab-image-classification', algorithmId: 'mobilenet-v2-dense', format: 'datalab-image-head', version: '1.0.0' }
  if (!('envelopeVersion' in manifest) || manifest.envelopeVersion !== '2.0.0' || !('engineId' in manifest) || typeof manifest.engineId !== 'string' || !('algorithmId' in manifest) || typeof manifest.algorithmId !== 'string' || !('serialization' in manifest) || !manifest.serialization || typeof manifest.serialization !== 'object' || !('format' in manifest.serialization) || typeof manifest.serialization.format !== 'string' || !('version' in manifest.serialization) || typeof manifest.serialization.version !== 'string') throw new MLError('MANIFEST_VERSION', 'Unsupported artifact envelope or serialization identity.')
  const task = ML_TASKS.find(task => task === manifest.task)
  if (!task) throw new MLError('MANIFEST_TASK', 'Unknown task.')
  return { task, engineId: manifest.engineId, algorithmId: manifest.algorithmId, format: manifest.serialization.format, version: manifest.serialization.version }
}
const key = (identity: SerializerIdentity) => JSON.stringify([identity.task, identity.engineId, identity.algorithmId, identity.format, identity.version])
export class SerializerRegistry {
  private readers = new Map<string, Reader>()
  register(reader: Reader) { const id = key(reader.identity); if (this.readers.has(id)) throw new MLError('DUPLICATE_SERIALIZER', 'A serializer for this exact task/engine/format/version already exists.'); this.readers.set(id, reader) }
  supports(identity: SerializerIdentity) { return this.readers.has(key(identity)) }
  assertSupported(input: unknown) { const identity = manifestRouting(input); if (!this.supports(identity)) throw new MLError('SERIALIZER_UNAVAILABLE', `Unsupported ${identity.task} / ${identity.format} ${identity.version}; no engine code was executed.`); return identity }
  async restore(input: unknown) { const identity = this.assertSupported(input), reader = this.readers.get(key(identity)); if (!reader) throw new MLError('SERIALIZER_UNAVAILABLE', 'Serializer disappeared.'); return reader.restore(input) }
}
