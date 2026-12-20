import type {TrainingStudioState} from '../features/training-studio/model'
import {clusteringWorkspace,clusteringRepository} from './clusteringWorkspace'
import type {OpenedClustering} from './clusteringRepository'
import {nlpWorkspace,nlpRepository} from './nlpWorkspace'
import type {OpenedNLP} from './nlpRepository'
import {regressionWorkspace,regressionRepository} from './regressionWorkspace'
import type {OpenedRegression} from './regressionRepository'
import {tabularWorkspace,tabularRepository} from './tabularWorkspace'
import type {OpenedTabular} from './tabularRepository'
import type {MLTask} from '../ml/core/types/domain'
import { modelDatabase } from '../database/indexeddb'
import { imageWorkflow, engineRegistry } from '../ml/engines/registry'
import { preparedDatasetSession } from '../ml/dataset/session'
import { sessionEmbeddingCache } from '../ml/dataset/featureExtractor'
import { evaluationRegistry } from '../ml/evaluation/evaluationRegistry'
import { mlOperations } from '../ml/operationCoordinator'
import { validateTrainingConfig } from '../ml/training/config'
import { ArtifactRepository } from '../ml/persistence/artifactRepository'
import { ProjectRepository } from './projectRepository'
import { Autosave } from './autosave'
import type { SaveState } from './autosave'
import type { ImageDraft, OpenedProject, ProjectCommit } from './types'
import type { TrainingConfig } from '../ml/training/types'
import { ProjectError } from './types'
export const projectRepository = new ProjectRepository(modelDatabase, task => engineRegistry.require(task))
export interface WorkspaceState { readonly ready: boolean; readonly loading: boolean; readonly generation: number; readonly opened?: OpenedProject; readonly tabular?:OpenedTabular; readonly regression?:OpenedRegression;readonly nlp?:OpenedNLP;readonly clustering?:OpenedClustering; readonly save: SaveState; readonly error?: string }
export class ProjectWorkspace {
  private state: WorkspaceState = { ready: false, loading: false, generation: 0, save: { status: 'saved', savedAt: null } }
  private listeners = new Set<() => void>()
  private cleanups = new Set<() => void | Promise<void>>()
  private writer?: Autosave<ProjectCommit>
  private writerSubscription?: () => void
  private restoring = false
  private startup?: Promise<void>
  private autoModels = new Map<string, Promise<void>>()
  private attempted = new Set<string>()
  readonly repository: ProjectRepository
  constructor(repository = projectRepository) {
    this.repository = repository
    clusteringWorkspace.subscribe(()=>{const cluster=clusteringWorkspace.getSnapshot();this.update({clustering:cluster.opened,...(cluster.opened?{save:cluster.save}:{})})})
    nlpWorkspace.subscribe(()=>{const nlp=nlpWorkspace.getSnapshot();this.update({nlp:nlp.opened,...(nlp.opened?{save:nlp.save}:{})})})
    regressionWorkspace.subscribe(()=>{const reg=regressionWorkspace.getSnapshot();this.update({regression:reg.opened,...(reg.opened?{save:reg.save}:{})})})
    tabularWorkspace.subscribe(()=>{const tabular=tabularWorkspace.getSnapshot();this.update({tabular:tabular.opened,...(tabular.opened?{save:tabular.save}: {})})})
    imageWorkflow.trainer.runs.subscribe(() => this.trainingChanged())
    evaluationRegistry.subscribe(() => this.evaluationChanged())
  }
  getSnapshot = () => this.state
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener) } }
  private update(changes: Partial<WorkspaceState>) { this.state = Object.freeze({ ...this.state, ...changes }); for (const listener of this.listeners) listener() }
  registerCleanup(cleanup: () => void | Promise<void>) { this.cleanups.add(cleanup); return () => { this.cleanups.delete(cleanup) } }
  bootstrap() { this.startup ??= (async () => { try { const id = await this.repository.lastActive(); if (id) await this.open(id) } catch (error) { this.update({ error: String(error) }) } finally { this.update({ ready: true }) } })(); return this.startup }
  private value(): ProjectCommit {
    const opened = this.state.opened; if (!opened) throw new ProjectError('NO_PROJECT', 'Open a project first.')
    return { trainingStudio:opened.workspace.trainingStudio, draft: opened.draft, training: opened.workspace.training, tab: opened.workspace.tab, operation:opened.workspace.operation,experiments: opened.experiments, evaluations: opened.evaluations, consultations: evaluationRegistry.exportConsultations() }
  }
  private queue(immediate = false) { if (!this.restoring && this.writer && this.state.opened) this.writer.schedule(this.value(), immediate) }
  captureDataset(draft: ImageDraft, generation: number, immediate = false) {
    const opened = this.state.opened
    if (this.restoring || !opened || generation !== this.state.generation || draft.datasetId !== opened.project.datasetId) return
    if (draft.classes === opened.draft.classes && draft.samples === opened.draft.samples && draft.config === opened.draft.config && draft.split === opened.draft.split && draft.prepared === opened.draft.prepared) return
    const important = draft.samples.length !== opened.draft.samples.length || draft.classes !== opened.draft.classes || draft.split !== opened.draft.split || draft.prepared !== opened.draft.prepared
    this.update({ opened: { ...opened, draft } }); this.queue(immediate || important)
  }
  setTraining(training: TrainingConfig, generation: number) {
    const opened = this.state.opened; if (!opened || this.restoring || generation !== this.state.generation || JSON.stringify(training) === JSON.stringify(opened.workspace.training)) return
    try { validateTrainingConfig(training) } catch { return }
    this.update({ opened: { ...opened, workspace: { ...opened.workspace, training } } }); this.queue()
  }
  setTrainingStudio(trainingStudio:TrainingStudioState) { const opened=this.state.opened; if(!opened||this.restoring||mlOperations.getSnapshot())return; this.update({opened:{...opened,workspace:{...opened.workspace,trainingStudio}}});this.queue() }
  async deleteTrainingExperiment(id:string){
    const opened=this.state.opened,generation=this.state.generation;
    if(!opened||this.restoring||mlOperations.getSnapshot())throw new ProjectError('BUSY','Wait for active work to finish.');
    const record=opened.experiments.find(e=>e.runId===id);
    if(!record||!['completed','cancelled','failed'].includes(record.run.status)||record.modelRecordId||opened.links.some(l=>l.runId===id)||opened.evaluations.some(e=>e.runId===id)||imageWorkflow.registry.list().some(m=>m.runId===id))throw new ProjectError('EXPERIMENT_DEPENDENCY','A saved/loaded model or evaluation protects this experiment. Its provenance is retained.');
    await this.flush();if(generation!==this.state.generation||mlOperations.getSnapshot())throw new ProjectError('STALE_WORKSPACE','Workspace changed before deletion.');
    await this.repository.database.projectExperiments.delete([opened.project.id,id]);
    const current=this.state.opened!;this.update({opened:{...current,experiments:current.experiments.filter(e=>e.runId!==id)}});imageWorkflow.trainer.runs.replace(imageWorkflow.trainer.runs.getSnapshot().filter(r=>r.id!==id));this.queue(true);await this.flush()
  }
  setTab(tab: string) { const opened = this.state.opened; if (!opened || this.restoring || opened.workspace.tab === tab || ['my-projects','projects'].includes(tab)) return; this.update({ opened: { ...opened, workspace: { ...opened.workspace, tab } } }); this.queue() }
  setOperation(operation:'importing'|'preparing'|undefined,generation:number){const opened=this.state.opened;if(!opened||generation!==this.state.generation)return;this.update({opened:{...opened,workspace:{...opened.workspace,operation}}});this.queue(true)}
  async flush() { await clusteringWorkspace.flush();await nlpWorkspace.flush();await regressionWorkspace.flush();await tabularWorkspace.flush();await this.writer?.flush(); if (this.autoModels.size) await Promise.all([...this.autoModels.values()]); await this.writer?.flush() }
  private async stop() {
    if(clusteringWorkspace.getSnapshot().opened)await clusteringWorkspace.stop()
    if(nlpWorkspace.getSnapshot().opened)await nlpWorkspace.stop()
    if(regressionWorkspace.getSnapshot().opened)await regressionWorkspace.stop()
    if(tabularWorkspace.getSnapshot().opened)await tabularWorkspace.stop()
    for (const cleanup of this.cleanups) await cleanup()
    imageWorkflow.trainer.cancel(); imageWorkflow.evaluator.cancel()
    const start = Date.now(); while (mlOperations.getSnapshot()) { if (Date.now() - start > 30000) throw new ProjectError('BUSY', 'Operation has not reached a safe stopping point. The current project remains open.'); await new Promise(resolve => setTimeout(resolve, 25)) }
    await this.flush()
    const current=this.state.opened
    if(current?.experiments.some(row=>row.modelSave==='failed'&&row.run.modelId&&imageWorkflow.registry.list().some(model=>model.id===row.run.modelId)))throw new ProjectError('UNSAVED_MODEL','A completed model has unsaved weights. Retry/manual-save it or explicitly unload it before switching projects.')
  }
  async open(id: string, discardUnsaved = false) {
    const target=await this.repository.get(id)
    const structured=target.task==='clustering'?clusteringWorkspace:target.task==='text-classification'?nlpWorkspace:target.task==='regression'?regressionWorkspace:target.task==='tabular-classification'?tabularWorkspace:undefined
    if(structured){
      if(!discardUnsaved)await this.stop();else await this.stopOperationsOnly()
      this.update({loading:true,error:undefined})
      try{if(structured!==clusteringWorkspace&&clusteringWorkspace.getSnapshot().opened)await clusteringWorkspace.close();if(structured!==nlpWorkspace&&nlpWorkspace.getSnapshot().opened)await nlpWorkspace.close();if(structured!==regressionWorkspace&&regressionWorkspace.getSnapshot().opened)await regressionWorkspace.close();if(structured!==tabularWorkspace&&tabularWorkspace.getSnapshot().opened)await tabularWorkspace.close();await structured.open(id,discardUnsaved);this.writerSubscription?.();this.writer?.cancelPending();this.writer=undefined;imageWorkflow.registry.clear();imageWorkflow.trainer.runs.replace([]);imageWorkflow.experimentHistory.clear();evaluationRegistry.replace([]);sessionEmbeddingCache.clear();this.update({opened:undefined,clustering:clusteringWorkspace.getSnapshot().opened,nlp:nlpWorkspace.getSnapshot().opened,tabular:tabularWorkspace.getSnapshot().opened,regression:regressionWorkspace.getSnapshot().opened,generation:this.state.generation+1,save:structured.getSnapshot().save,ready:true})}catch(error){this.update({error:String(error)});throw error}finally{this.update({loading:false})}return
    }
    if(clusteringWorkspace.getSnapshot().opened)await clusteringWorkspace.close()
    if(nlpWorkspace.getSnapshot().opened)await nlpWorkspace.close()
    if(regressionWorkspace.getSnapshot().opened)await regressionWorkspace.close()
    if(tabularWorkspace.getSnapshot().opened)await tabularWorkspace.close()
    this.update({tabular:undefined,regression:undefined,nlp:undefined,clustering:undefined})
    if (!discardUnsaved) await this.stop(); else { this.writer?.cancelPending(); await this.stopOperationsOnly() }
    this.update({ loading: true, error: undefined }); this.restoring = true
    try {
      sessionEmbeddingCache.clear()
      const opened = await this.repository.open(id)
      imageWorkflow.registry.clear(); imageWorkflow.trainer.runs.replace([]); imageWorkflow.experimentHistory.clear(); evaluationRegistry.replace([])
      this.writerSubscription?.(); this.writer?.cancelPending()
      this.attempted.clear(); this.writer = new Autosave(opened.project.revision, async (value, revision) => {
        const current = this.state.opened; if (current?.project.id !== id) throw new ProjectError('STALE_WORKSPACE', 'Discarded stale project callback.')
        const next = await this.repository.commit(id, revision, value), project = await this.repository.get(id)
        if (this.state.opened?.project.id === id) this.update({ opened: { ...this.state.opened, project } }); return next
      },opened.project.updatedAt)
      this.writerSubscription = this.writer.subscribe(() => this.update({ save: this.writer!.getSnapshot() }))
      this.update({ opened, generation: this.state.generation + 1, save: this.writer.getSnapshot(), ready: true })
      imageWorkflow.trainer.runs.replace(opened.experiments.map(item => item.run)); evaluationRegistry.replace(opened.evaluations.map(item => item.result), opened.workspace.consultations)
      preparedDatasetSession.publish({ projectId: id, classes: opened.draft.classes, samples: opened.draft.samples, splitConfig: opened.draft.config, prepared: opened.draft.prepared })
    } catch (error) { this.update({ error: String(error) }); throw error } finally { this.restoring = false; this.update({ loading: false }) }
  }
  private async stopOperationsOnly() { for (const cleanup of this.cleanups) await cleanup(); imageWorkflow.trainer.cancel(); imageWorkflow.evaluator.cancel(); const start = Date.now(); while (mlOperations.getSnapshot()) { if (Date.now() - start > 30000) throw new ProjectError('BUSY', 'Wait for safe operation cleanup.'); await new Promise(resolve => setTimeout(resolve, 25)) } }
  async close() { await this.stop();if(clusteringWorkspace.getSnapshot().opened)await clusteringWorkspace.close();if(nlpWorkspace.getSnapshot().opened)await nlpWorkspace.close();if(regressionWorkspace.getSnapshot().opened)await regressionWorkspace.close();if(tabularWorkspace.getSnapshot().opened)await tabularWorkspace.close(); this.restoring = true; try { imageWorkflow.registry.clear(); imageWorkflow.trainer.runs.replace([]); imageWorkflow.experimentHistory.clear(); evaluationRegistry.replace([]); sessionEmbeddingCache.clear(); this.writerSubscription?.(); this.writer = undefined; await this.repository.clearLastActive(); this.update({ opened: undefined, generation: this.state.generation + 1, save: { status: 'saved', savedAt: null } }) } finally { this.restoring = false } }
  async create(name: string, description = '',task:MLTask='image-classification') { engineRegistry.require(task);await this.stop(); const project = task==='clustering'?await clusteringRepository.create(name,description):task==='text-classification'?await nlpRepository.create(name,description):task==='regression'?await regressionRepository.create(name,description):task==='tabular-classification'?await tabularRepository.create(name,description):await this.repository.create(name, task, description); await this.open(project.id); return project }
  private trainingChanged() {
    const opened = this.state.opened; if (!opened || this.restoring) return
    const records = new Map(opened.experiments.map(item => [item.runId, item]))
    let changed = false
    for (const run of imageWorkflow.trainer.runs.getSnapshot()) {
      if (run.projectId !== opened.project.id && !records.has(run.id)) continue
      const previous = records.get(run.id)
      if (previous?.run === run) continue
      changed = true; records.set(run.id, { ...previous, projectId: opened.project.id, runId: run.id, snapshotId: run.snapshotId ?? null, run, modelSave: previous?.modelSave ?? (run.status === 'failed' || run.status === 'cancelled' ? 'unavailable' : 'pending') })
      if (run.status === 'completed' && run.memory.cleanupComplete && run.modelId && !previous?.modelRecordId && !this.attempted.has(run.id)) {
        this.attempted.add(run.id)
        const work = new Promise<void>(resolve => setTimeout(resolve, 0)).then(() => this.saveRunModel(run.id)).finally(() => this.autoModels.delete(run.id)); this.autoModels.set(run.id, work)
      }
    }
    if (changed) { this.update({ opened: { ...opened, experiments: [...records.values()] } }); this.queue(true) }
  }
  private evaluationChanged() {
    const opened = this.state.opened; if (!opened || this.restoring) return
    const runs = new Set(opened.experiments.map(row => row.runId)), existing = new Map(opened.evaluations.map(row => [row.id, row]))
    for (const result of evaluationRegistry.list()) if (runs.has(result.runId)) existing.set(result.id, { projectId: opened.project.id, id: result.id, runId: result.runId, result })
    this.update({ opened: { ...opened, evaluations: [...existing.values()] } }); this.queue(true)
  }
  async saveRunModel(runId: string) {
    const opened = this.state.opened, record = opened?.experiments.find(item => item.runId === runId)
    if (!opened || !record || !record.run.modelId) return
    try {
      const recordId = record.modelRecordId ?? await imageWorkflow.persistence.save(record.run.modelId, { name: `${opened.project.name} — ${runId.slice(0, 8)}`.slice(0,80), description: 'Automatically saved completed project experiment', intendedUse: '', datasetProvenance: 'User-supplied local project images; provenance not independently verified', license: 'Unknown' })
      const link = await this.repository.link(opened.project.id, recordId)
      if (this.state.opened?.project.id !== opened.project.id) return
      const current = this.state.opened
      this.update({ opened: { ...current, links: [...current.links.filter(row => row.modelKey !== link.modelKey), link], experiments: current.experiments.map(row => row.runId === runId ? { ...row, modelSave: 'saved', modelRecordId: recordId, modelSaveError: undefined } : row) } }); this.queue(true)
    } catch (error) {
      if (this.state.opened?.project.id !== opened.project.id) return
      const current = this.state.opened
      this.update({ opened: { ...current, experiments: current.experiments.map(row => row.runId === runId ? { ...row, modelSave: 'failed', modelSaveError: String(error) } : row) } }); this.queue(true)
    }
  }
  async associate(recordId: string, storage: 'legacy'|'engine' = 'legacy', generation=this.state.generation) { const opened = this.state.opened; if (!opened || generation!==this.state.generation) throw new ProjectError('NO_PROJECT', 'Open the originating project to link this model.'); const link = await this.repository.link(opened.project.id, recordId, storage); if(this.state.generation!==generation||this.state.opened?.project.id!==opened.project.id)throw new ProjectError('STALE_WORKSPACE','Model linked to its originating project; a newer workspace was not changed.');const current=this.state.opened;this.update({ opened: { ...current, links: [...current.links.filter(row => row.modelKey !== link.modelKey), link],experiments:current.experiments.map(row=>row.runId===link.runId?{...row,modelSave:'saved',modelRecordId:recordId,modelSaveError:undefined}:row) } });this.queue(true); return link }
  async unlink(recordId: string) { const opened = this.state.opened; if (!opened) return; for (const link of opened.links.filter(row => row.recordId === recordId)) await this.repository.database.projectModelLinks.delete([opened.project.id, link.modelKey]); this.update({ opened: { ...opened, links: opened.links.filter(row => row.recordId !== recordId) } }) }
  async restoreModel(recordId: string) {
    const generation=this.state.generation
    const opened = this.state.opened, link = opened?.links.find(row => row.recordId === recordId)
    if (!opened || !link) throw new ProjectError('PROJECT_MODEL', 'This model is not linked to the current project.')
    const handle = link.storage === 'legacy' ? await imageWorkflow.persistence.restore(recordId) : await imageWorkflow.serializers.restore(await new ArtifactRepository(this.repository.database).get(recordId))
    if(this.state.generation!==generation||this.state.opened?.project.id!==opened.project.id){imageWorkflow.registry.remove(handle.id);throw new ProjectError('STALE_WORKSPACE','Model restoration finished after switching projects. Its runtime weights were unloaded.')}
    const source = preparedDatasetSession.getSnapshot()
    if (source.projectId === opened.project.id && source.prepared && `${source.prepared.snapshot.datasetId}@${source.prepared.snapshot.preparedAt}` === handle.snapshotId) imageWorkflow.registry.attachDataset(handle.id, source)
    return handle
  }
}
export const projectWorkspace = new ProjectWorkspace()
