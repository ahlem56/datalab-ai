import type {ClusteringWorkspaceRecord} from '../projects/clusteringRepository'
import type {ClusteringExperiment} from '../ml/engines/clustering/types'
import type {NLPWorkspaceRecord} from '../projects/nlpRepository'
import type {NLPExperiment} from '../ml/engines/text-classification/types'
import type {RegressionWorkspaceRecord} from '../projects/regressionRepository'
import type {RegressionExperiment} from '../ml/engines/regression/types'
import type {TabularWorkspaceRecord,TabularSourceRecord} from '../projects/tabularRepository'
import type {TabularExperiment} from '../ml/engines/tabular-classification/types'
import Dexie from 'dexie'
import type { Table } from 'dexie'
import type { StoredModelRecord } from '../ml/persistence/types'
import type { ModelManifest } from '../ml/core/types/artifacts'
import type { ProjectRecord, ImageDatasetRecord, ImageItemRecord, DatasetBlobRecord, SnapshotRecord, FeatureRecord, ProjectExperiment, ProjectEvaluation, ProjectModelLink, WorkspaceRecord } from '../projects/types'
export interface EngineArtifactRecord { readonly id: string; readonly manifest: ModelManifest; readonly createdAt: string; readonly byteSize: number }
export class ModelDatabase extends Dexie {
  models!:Table<StoredModelRecord,string>
  weights!:Table<{id:string;data:ArrayBuffer},string>
  engineArtifacts!: Table<EngineArtifactRecord, string>
  engineFiles!: Table<{recordId: string; path: string; data: ArrayBuffer}, [string, string]>
  projects!: Table<ProjectRecord, string>
  datasets!: Table<ImageDatasetRecord, string>
  datasetItems!: Table<ImageItemRecord, [string, string]>
  datasetBlobs!: Table<DatasetBlobRecord, string>
  datasetSnapshots!: Table<SnapshotRecord, string>
  featureCache!: Table<FeatureRecord, string>
  projectExperiments!: Table<ProjectExperiment, [string, string]>
  projectEvaluations!: Table<ProjectEvaluation, [string, string]>
  projectModelLinks!: Table<ProjectModelLink, [string, string]>
  workspaceStates!: Table<WorkspaceRecord, string>
  tabularWorkspaces!:Table<TabularWorkspaceRecord,string>
  tabularSources!:Table<TabularSourceRecord,string>
  tabularExperiments!:Table<TabularExperiment,string>
  clusteringWorkspaces!:Table<ClusteringWorkspaceRecord,string>
  clusteringExperiments!:Table<ClusteringExperiment,string>
  nlpWorkspaces!:Table<NLPWorkspaceRecord,string>
  nlpExperiments!:Table<NLPExperiment,string>
  regressionWorkspaces!:Table<RegressionWorkspaceRecord,string>
  regressionExperiments!:Table<RegressionExperiment,string>
  constructor(name='datalab-ai-models'){super(name);this.version(1).stores({models:'id, name, createdAt, source',weights:'id'});this.version(2).stores({models:'id, name, createdAt, source',weights:'id',engineArtifacts:'id, manifest.task, manifest.engineId, createdAt',engineFiles:'[recordId+path], recordId'});this.version(3).stores({projects:'id, task, updatedAt, lastOpenedAt',datasets:'id, &projectId',datasetItems:'[projectId+id], projectId, datasetId, blobId',datasetBlobs:'id, projectId',datasetSnapshots:'id, projectId',featureCache:'id, projectId, lastAccessedAt',projectExperiments:'[projectId+runId], projectId, snapshotId',projectEvaluations:'[projectId+id], projectId, runId',projectModelLinks:'[projectId+modelKey], projectId, recordId, runId',workspaceStates:'id, projectId'});this.version(4).stores({tabularWorkspaces:'id, projectId',tabularSources:'id, &projectId',tabularExperiments:'id, projectId'});this.version(5).stores({regressionWorkspaces:'id, projectId',regressionExperiments:'id, projectId'});this.version(6).stores({nlpWorkspaces:'id, projectId',nlpExperiments:'id, projectId'});this.version(7).stores({clusteringWorkspaces:'id, projectId',clusteringExperiments:'id, projectId'})}
}
export const modelDatabase=new ModelDatabase()
