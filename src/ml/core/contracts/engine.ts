import type { MLTask, ValidationResult } from '../types/domain'
import type { EngineCapabilities } from '../capabilities/engineCapabilities'
import type { OperationContext } from '../lifecycle/operation'
export interface EngineIdentity<T extends MLTask = MLTask> {
  readonly id: string; readonly version: string; readonly task: T
  readonly algorithmIds: readonly string[]; readonly capabilities: EngineCapabilities
}
export interface DatasetOperations<D, P> { validate(dataset: D): ValidationResult; prepare(dataset: D, context: OperationContext): Promise<P> }
export interface TrainingOperations<D, C, M> { train(dataset: D, configuration: C, context: OperationContext): Promise<M> }
export interface EvaluationOperations<M, D, R> { evaluate(model: M, dataset: D, context: OperationContext): Promise<R> }
export interface PredictionOperations<M, I, O> { predict(model: M, input: I, context: OperationContext): Promise<O> }
export interface SerializationOperations<M, A> { serialize(model: M): Promise<A>; restore(artifact: A): Promise<M> }
export interface ModelOperations<M> { dispose(model: M): void | Promise<void> }
// Engines compose only applicable operations. There is no universal neural-network base class.
export type MLEngine<T extends MLTask, D, P, F, C, M, E, I, O, R, A> = EngineIdentity<T> & {
  readonly dataset: DatasetOperations<D, P>
  readonly training: TrainingOperations<F, C, M>
  readonly evaluation?: EvaluationOperations<M, E, R>
  readonly prediction?: PredictionOperations<M, I, O>
  readonly serialization?: SerializationOperations<M, A>
  readonly models: ModelOperations<M>
}
