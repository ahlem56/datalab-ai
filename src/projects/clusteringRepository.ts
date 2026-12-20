import type {ModelDatabase} from '../database/indexeddb'
import {StructuredRepository} from './structuredRepository'
import type {StructuredWorkspaceRecord,StructuredOpened} from './structuredRepository'
import {defaultClusteringPreparation,kMeansDefaults} from '../ml/engines/clustering/types'
import type {ClusteringPreprocessingConfiguration,KMeansConfiguration,ClusteringDatasetSnapshot,ClusteringExperiment} from '../ml/engines/clustering/types'
import {clusteringSignature,restoreClusteringPrepared} from '../ml/engines/clustering/preparation'
import {validateKMeansConfig} from '../ml/engines/clustering/kmeans'
import {deserializeClustering,CLUSTER_ENGINE_ID} from '../ml/engines/clustering/artifact'
export type ClusteringWorkspaceRecord=StructuredWorkspaceRecord<ClusteringPreprocessingConfiguration,KMeansConfiguration,ClusteringDatasetSnapshot>
export type OpenedClustering=StructuredOpened<ClusteringPreprocessingConfiguration,KMeansConfiguration,ClusteringDatasetSnapshot,ClusteringExperiment>
export class ClusteringRepository extends StructuredRepository<ClusteringPreprocessingConfiguration,KMeansConfiguration,ClusteringDatasetSnapshot,ClusteringExperiment>{constructor(db:ModelDatabase){super(db,db.clusteringWorkspaces,db.clusteringExperiments,{task:'clustering',engineId:CLUSTER_ENGINE_ID,algorithmId:'k-means',defaultConfig:defaultClusteringPreparation,defaultTraining:kMeansDefaults,validateTraining:validateKMeansConfig,signature:clusteringSignature,rebuild:restoreClusteringPrepared,deserialize:deserializeClustering})}}
