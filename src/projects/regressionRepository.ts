import type {ModelDatabase} from '../database/indexeddb'
import {StructuredRepository} from './structuredRepository'
import type {StructuredWorkspaceRecord,StructuredOpened} from './structuredRepository'
import {defaultRegressionPreparation,regressionDefaults} from '../ml/engines/regression/types'
import type {RegressionPreparationConfiguration,RegressionTrainingConfiguration,RegressionDatasetSnapshot,RegressionExperiment} from '../ml/engines/regression/types'
import {regressionSignature,restoreRegressionPrepared} from '../ml/engines/regression/preparation'
import {validateRegressionConfig} from '../ml/engines/regression/linear'
import {deserializeRegression,REGRESSION_ENGINE_ID} from '../ml/engines/regression/artifact'
export type RegressionWorkspaceRecord=StructuredWorkspaceRecord<RegressionPreparationConfiguration,RegressionTrainingConfiguration,RegressionDatasetSnapshot>
export type OpenedRegression=StructuredOpened<RegressionPreparationConfiguration,RegressionTrainingConfiguration,RegressionDatasetSnapshot,RegressionExperiment>
export class RegressionRepository extends StructuredRepository<RegressionPreparationConfiguration,RegressionTrainingConfiguration,RegressionDatasetSnapshot,RegressionExperiment>{constructor(db:ModelDatabase){super(db,db.regressionWorkspaces,db.regressionExperiments,{task:'regression',engineId:REGRESSION_ENGINE_ID,algorithmId:'linear-regression',defaultConfig:defaultRegressionPreparation,defaultTraining:regressionDefaults,validateTraining:validateRegressionConfig,signature:regressionSignature,rebuild:restoreRegressionPrepared,deserialize:deserializeRegression})}}
