import type {ModelDatabase} from '../database/indexeddb'
import {StructuredRepository} from './structuredRepository'
import type {StructuredWorkspaceRecord,StructuredOpened,StructuredSource} from './structuredRepository'
import {defaultPreparation,DEFAULT_TABULAR_CONFIG} from '../ml/engines/tabular-classification/types'
import type {PreprocessingConfiguration,ClassificationAlgorithmConfiguration,TabularDatasetSnapshot,TabularExperiment} from '../ml/engines/tabular-classification/types'
import {signature,rebuildPrepared} from '../ml/engines/tabular-classification/preparation'
import {validateConfig} from '../ml/engines/tabular-classification/solver'
import {deserializeTabular,TABULAR_ENGINE_ID} from '../ml/engines/tabular-classification/artifact'
export type TabularWorkspaceRecord=StructuredWorkspaceRecord<PreprocessingConfiguration,ClassificationAlgorithmConfiguration,TabularDatasetSnapshot>
export type TabularSourceRecord=StructuredSource
export type OpenedTabular=StructuredOpened<PreprocessingConfiguration,ClassificationAlgorithmConfiguration,TabularDatasetSnapshot,TabularExperiment>
export class TabularRepository extends StructuredRepository<PreprocessingConfiguration,ClassificationAlgorithmConfiguration,TabularDatasetSnapshot,TabularExperiment>{constructor(db:ModelDatabase){super(db,db.tabularWorkspaces,db.tabularExperiments,{task:'tabular-classification',engineId:TABULAR_ENGINE_ID,algorithmId:'logistic-regression',defaultConfig:defaultPreparation,defaultTraining:()=>({...DEFAULT_TABULAR_CONFIG}),validateTraining:validateConfig,signature,rebuild:rebuildPrepared,deserialize:deserializeTabular})}}
