import { IMAGE_ALGORITHM_ID } from '../../algorithms/catalog'
import type { ModelArtifact } from '../../core/types/artifacts'
import type { TrainedModelHandle } from '../../core/types/results'
import type { ArtifactSerializer } from '../../core/contracts/artifact'
import { assertArtifact, fileHash } from '../../core/serialization/artifacts'
import { canonicalJSON, jsonBytes, parseJSON, freezeJSON } from '../../core/serialization/json'
import { MLError } from '../../core/errors/MLError'
import { assertLegacyImageArtifact } from '../../persistence/compatibilityValidator'
import { validateIntegrity } from '../../persistence/integrityValidator'
import { serializeModel } from '../../persistence/modelSerializer'
import { deserializeModel } from '../../persistence/modelDeserializer'
import type { SerializedModelArtifact } from '../../persistence/types'
import { ModelRegistry } from '../../training/modelRegistry'
import { mlOperations } from '../../operationCoordinator'
import { modelCard } from '../../export/modelCardGenerator'
import { EXAMPLE_HTML, EXAMPLE_JS, EXAMPLE_README } from '../../export/integrationExample'
import { fixedImagePreprocessing, imageHandle } from './adapter'
import { IMAGE_ENGINE_ID } from './capabilities'
export const imageArtifactFiles = Object.freeze(['image-head.json', 'weights.bin', 'training-history.json', 'evaluation.json', 'model-card.md', 'README.md', 'example/index.html', 'example/inference.js'])
// The common envelope uses a header plus binary buffer; do not ship a legacy example with broken file URLs.
const envelopeExample = EXAMPLE_JS
  .replace("const manifest=await(await fetch('../manifest.json')).json(),labels=await(await fetch('../labels.json')).json();", "const header=await(await fetch('../image-head.json')).json(),manifest=header.manifest,labels=manifest.classes;")
  .replace("tf.loadLayersModel('../model.json')", "tf.loadLayersModel(tf.io.fromMemory({modelTopology:header.topology,weightSpecs:header.weightSpecs,weightData:await(await fetch('../weights.bin')).arrayBuffer()}))")
export class ImageArtifactSerializer implements ArtifactSerializer<'image-classification', TrainedModelHandle<'image-classification'>> {
  readonly identity = Object.freeze({ task: 'image-classification' as const, engineId: IMAGE_ENGINE_ID, algorithmId: IMAGE_ALGORITHM_ID, format: 'datalab-image-head', version: '1.0.0' })
  readonly allowedFiles = imageArtifactFiles
  private models: ModelRegistry
  constructor(models: ModelRegistry) { this.models = models }
  async serialize(handle: TrainedModelHandle<'image-classification'>): Promise<ModelArtifact<'image-classification'>> {
    const actual = this.models.list().find(item => item.id === handle.id)
    if (!actual || canonicalJSON(handle) !== canonicalJSON(imageHandle(actual))) throw new MLError('MODEL_ENGINE', 'Model handle does not match its owning image engine.')
    const metadata = this.models.resolveMetadata(handle.id)
    return this.wrap(await serializeModel(handle.id, { name: metadata?.name ?? `Image head ${handle.runId.slice(0, 8)}`, description: metadata?.description ?? '', intendedUse: metadata?.intendedUse ?? '', datasetProvenance: metadata?.datasetProvenance ?? 'Unknown', license: metadata?.license ?? 'Unknown' }, this.models))
  }
  async wrap(legacy: SerializedModelArtifact): Promise<ModelArtifact<'image-classification'>> {
    assertLegacyImageArtifact(legacy); await validateIntegrity(legacy)
    const { weightData, ...header } = legacy, text = (value: string) => new TextEncoder().encode(value)
    const files = { 'image-head.json': jsonBytes(header), 'weights.bin': new Uint8Array(weightData).slice(), 'training-history.json': jsonBytes(legacy.metadata.training), 'evaluation.json': jsonBytes(legacy.metadata.evaluations), 'model-card.md': text(modelCard(legacy).markdown), 'README.md': text(EXAMPLE_README.replace('labels.json fixes class order', 'image-head.json fixes class order') + '\nThis versioned envelope reconstructs the head from image-head.json and weights.bin using tf.io.fromMemory.\n'), 'example/index.html': text(EXAMPLE_HTML), 'example/inference.js': text(envelopeExample) }
    const hashes: Record<string, string> = {}; for (const [path, bytes] of Object.entries(files)) hashes[path] = await fileHash(bytes)
    return { manifest: freezeJSON({ envelopeVersion: '2.0.0', task: 'image-classification', engineId: IMAGE_ENGINE_ID, engineVersion: '1.0.0', algorithmId: IMAGE_ALGORITHM_ID, algorithmVersion: '1.0.0', modelId: legacy.manifest.modelId, createdAt: legacy.manifest.createdAt, runtime: { id: 'tensorflow-js', version: '4.22.0' }, serialization: { format: 'datalab-image-head', version: '1.0.0' }, preprocessing: fixedImagePreprocessing, inputSchema: { kind: 'image', channels: 'RGB', dimension: legacy.manifest.classifier.inputDimension }, outputSchema: { kind: 'classification', classes: legacy.manifest.classes }, metadata: { name: legacy.metadata.name, description: legacy.metadata.description }, provenance: { runId: legacy.manifest.trainingRunId, snapshotId: legacy.manifest.datasetSnapshotId, evaluationIds: legacy.metadata.evaluations.map(item => item.id) }, requirements: [legacy.manifest.backbone.weightsIdentity, legacy.manifest.preprocessing.version], files: hashes }), files }
  }
  async read(input: unknown): Promise<SerializedModelArtifact> {
    if (input && typeof input === 'object' && 'manifest' in input && input.manifest && typeof input.manifest === 'object' && 'formatVersion' in input.manifest) { assertLegacyImageArtifact(input); await validateIntegrity(input); return input }
    const artifact = await assertArtifact(input, this.allowedFiles), m = artifact.manifest, header = parseJSON(artifact.files['image-head.json'])
    if (!header || typeof header !== 'object' || Array.isArray(header)) throw new MLError('IMAGE_HEADER', 'Missing legacy-compatible image header.')
    const legacy = { ...header, weightData: artifact.files['weights.bin'].slice().buffer }; assertLegacyImageArtifact(legacy); await validateIntegrity(legacy)
    const expected = (await this.wrap(legacy)).manifest
    // Model-owned declarations must agree exactly; archive scripts remain inert and are regenerated on export.
    for (const key of ['envelopeVersion', 'task', 'engineId', 'engineVersion', 'algorithmId', 'algorithmVersion', 'modelId', 'createdAt', 'runtime', 'serialization', 'preprocessing', 'inputSchema', 'outputSchema', 'metadata', 'provenance', 'requirements'] as const) if (canonicalJSON(m[key]) !== canonicalJSON(expected[key])) throw new MLError('IMAGE_COMPATIBILITY', `Envelope and image payload disagree: ${key}`)
    if (canonicalJSON(parseJSON(artifact.files['training-history.json'])) !== canonicalJSON(legacy.metadata.training) || canonicalJSON(parseJSON(artifact.files['evaluation.json'])) !== canonicalJSON(legacy.metadata.evaluations)) throw new MLError('IMAGE_HISTORY', 'Image history files conflict with model metadata.')
    return legacy
  }
  async restore(input: unknown) {
    const artifact = await this.read(input), release = mlOperations.acquire('engine artifact restoration')
    let model: Awaited<ReturnType<typeof deserializeModel>> | undefined, registered = false
    try { this.models.assertCapacity(); model = await deserializeModel(artifact); const runtime = freezeJSON({ ...artifact.metadata.artifact, id: crypto.randomUUID() }); this.models.register(model, runtime, undefined, artifact.metadata); registered = true; return imageHandle(runtime) }
    finally { if (!registered) model?.dispose(); release() }
  }
}
