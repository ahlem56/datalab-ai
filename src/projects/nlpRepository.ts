import type {ModelDatabase} from '../database/indexeddb'
import {StructuredRepository} from './structuredRepository'
import type {StructuredWorkspaceRecord,StructuredOpened} from './structuredRepository'
import {defaultTextPreparation,nlpDefaults} from '../ml/engines/text-classification/types'
import type {TextPreprocessingConfiguration,NLPTrainingConfiguration,TextDatasetSnapshot,NLPExperiment} from '../ml/engines/text-classification/types'
import {textSignature,restoreTextPrepared} from '../ml/engines/text-classification/preparation'
import {validateNLPConfig} from '../ml/engines/text-classification/solver'
import {deserializeNLP,NLP_ENGINE_ID} from '../ml/engines/text-classification/artifact'
export type NLPWorkspaceRecord=StructuredWorkspaceRecord<TextPreprocessingConfiguration,NLPTrainingConfiguration,TextDatasetSnapshot>
export type OpenedNLP=StructuredOpened<TextPreprocessingConfiguration,NLPTrainingConfiguration,TextDatasetSnapshot,NLPExperiment>
export class NLPRepository extends StructuredRepository<TextPreprocessingConfiguration,NLPTrainingConfiguration,TextDatasetSnapshot,NLPExperiment>{constructor(db:ModelDatabase){super(db,db.nlpWorkspaces,db.nlpExperiments,{task:'text-classification',engineId:NLP_ENGINE_ID,algorithmId:'tfidf-naive-bayes',defaultConfig:defaultTextPreparation,defaultTraining:nlpDefaults,validateTraining:validateNLPConfig,signature:textSignature,rebuild:restoreTextPrepared,deserialize:deserializeNLP})}}
