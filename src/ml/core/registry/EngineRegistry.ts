import type { EngineIdentity } from '../contracts/engine'
import { MLError } from '../errors/MLError'
import { taskDefinitions } from '../types/domain'
import type { MLTask } from '../types/domain'
import type { AlgorithmCatalog } from '../../algorithms/catalog'
/** Typed keys preserve concrete engine signatures. Discovery exposes identity, never unknown-argument training. */
export class EngineRegistry<M extends { [K in keyof M]: EngineIdentity<K & MLTask> }> {
  private engines: Partial<M> = {}
  private identities = new Map<MLTask, EngineIdentity>()
  private catalog: AlgorithmCatalog
  constructor(catalog: AlgorithmCatalog) { this.catalog = catalog }
  register<K extends keyof M & MLTask>(task: K, engine: M[K]) {
    if (engine.task !== task) throw new MLError('ENGINE_TASK', 'Engine registration task does not match its implementation.')
    if (this.identities.has(task) || [...this.identities.values()].some(item => item.id === engine.id)) throw new MLError('DUPLICATE_ENGINE', `An engine for ${task} or this engine ID already exists.`)
    if (!taskDefinitions.some(item => item.task === task) || !engine.id || !engine.version || !engine.algorithmIds.length) throw new MLError('ENGINE_METADATA', 'Invalid engine metadata.')
    const method = (container: unknown, name: string) => !!container && typeof container === 'object' && typeof Reflect.get(container, name) === 'function'
    if (!('dataset' in engine) || !method(engine.dataset, 'validate') || !method(engine.dataset, 'prepare') || !('training' in engine) || !method(engine.training, 'train') || !('models' in engine) || !method(engine.models, 'dispose')) throw new MLError('ENGINE_IMPLEMENTATION', 'Operational engines require real dataset, training and model-lifetime operations; metadata-only placeholders are not available engines.')
    for (const id of engine.algorithmIds) { const algorithm = this.catalog.get(id); if (algorithm.status !== 'implemented' || !algorithm.tasks.includes(task)) throw new MLError('ENGINE_ALGORITHM', `Algorithm ${id} is not implemented for ${task}.`) }
    this.engines[task] = engine; this.identities.set(task, engine)
  }
  get<K extends keyof M & MLTask>(task: K): M[K] { const engine = this.engines[task]; if (!engine) throw new MLError('ENGINE_UNAVAILABLE', `The ${task} engine is not available.`); return engine }
  require(task: MLTask) { const engine = this.identities.get(task); if (!engine) throw new MLError('ENGINE_UNAVAILABLE', `The ${task} engine is planned and unavailable.`); return engine }
  isAvailable(task: MLTask) { return this.identities.has(task) }
  capabilities(task: MLTask) { return this.require(task).capabilities }
  algorithms(task: MLTask) { return this.catalog.list(task) }
  discover() { return taskDefinitions.map(definition => Object.freeze({ ...definition, status: this.isAvailable(definition.task) ? 'available' as const : 'planned' as const, engine: this.identities.get(definition.task), algorithms: this.algorithms(definition.task) })) }
}
