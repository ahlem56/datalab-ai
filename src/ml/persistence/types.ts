import type * as tf from '@tensorflow/tfjs'
import type { TrainedModelArtifact, TrainingConfig, EpochMetrics, TrainingMemory } from '../training/types'
import type { ClassificationMetrics, ConfusionMatrix } from '../evaluation/types'
import { ARTIFACT_LIMITS } from '../core/serialization/limits'
export const FORMAT_VERSION='1.0.0'
export const STORAGE_POLICY=Object.freeze({...ARTIFACT_LIMITS,maxParameters:1000000,maxDimension:4096})
export interface ModelDetails {name:string;description:string;intendedUse:string;datasetProvenance:string;license:string}
export interface HistoricalEvaluation {
  readonly id:string;readonly modelId:string;readonly runId:string;readonly snapshotId:string;readonly checkpointEpoch:number;readonly manifestHash:string;readonly evaluatedAt:string;readonly mode:'final-held-out'|'exploratory';readonly metrics:ClassificationMetrics;readonly matrix:ConfusionMatrix;readonly backend:string;readonly durationMs:number
}
export interface SavedTraining {readonly runId:string;readonly snapshotId:string;readonly startedAt:string;readonly endedAt?:string;readonly durationMs:number;readonly config:TrainingConfig;readonly history:readonly EpochMetrics[];readonly memory?:TrainingMemory}
export interface ModelMetadata extends ModelDetails {readonly artifact:TrainedModelArtifact;readonly training:SavedTraining|null;readonly evaluations:readonly HistoricalEvaluation[];readonly counts:{readonly training:number|null;readonly validation:number|null;readonly test:number|null}}
export interface ModelManifest {
  readonly formatVersion:typeof FORMAT_VERSION;readonly modelId:string;readonly trainingRunId:string;readonly datasetSnapshotId:string;readonly task:'image-classification';readonly createdAt:string
  readonly framework:{readonly name:'TensorFlow.js';readonly version:string}
  readonly backbone:{readonly name:'MobileNet';readonly version:2;readonly alpha:1;readonly packageVersion:'2.1.1';readonly weightsIdentity:string;readonly source:string}
  readonly classifier:{readonly inputDimension:number;readonly hiddenUnits:128;readonly dropout:0.2;readonly outputDimension:number;readonly parameters:number}
  readonly classes:TrainedModelArtifact['mapping'];readonly preprocessing:{readonly version:string;readonly inputSize:readonly [224,224];readonly channels:'RGB';readonly pixels:readonly [0,255];readonly normalization:'MobileNet API [0,1]';readonly resize:'bilinear stretch, alignCorners=true';readonly owner:'MobileNet API'}
  readonly checkpoint:{readonly epoch:number;readonly selectionMetric:'validationLoss';readonly validationLoss:number;readonly validationAccuracy:number}
  readonly integrity:{readonly topology:string;readonly weightSpecs:string;readonly weights:string;readonly metadata:string}
}
export interface ArtifactChecksums {topology:string;weightSpecs:string;weights:string;metadata:string;manifest:string}
export interface SerializedModelArtifact {readonly manifest:ModelManifest;readonly metadata:ModelMetadata;readonly topology:object;readonly weightSpecs:tf.io.WeightsManifestEntry[];readonly weightData:ArrayBuffer;readonly checksums:ArtifactChecksums}
export interface StoredModelRecord {readonly id:string;readonly name:string;readonly createdAt:string;readonly updatedAt:string;readonly revision:number;readonly source:'local'|'archive';readonly byteSize:number;readonly artifact:Omit<SerializedModelArtifact,'weightData'>}
export interface SavedModelSummary {readonly id:string;readonly name:string;readonly createdAt:string;readonly updatedAt:string;readonly source:'local'|'archive';readonly byteSize:number;readonly status:'compatible-header'|'invalid';readonly record?:StoredModelRecord;readonly error?:string}
export interface ModelCompatibilityResult {readonly compatible:boolean;readonly errors:readonly string[]}
export interface ModelIntegrityResult {readonly valid:boolean;readonly checked:readonly string[]}
export interface ModelCard {readonly markdown:string}
export interface ModelExportResult {readonly blob:Blob;readonly filename:string;readonly byteSize:number;readonly durationMs:number;readonly files:readonly string[]}
export interface ModelImportResult {readonly recordId:string;readonly originalModelId:string;readonly durationMs:number;readonly artifact:SerializedModelArtifact}
export interface StorageUsage {readonly available:boolean;readonly models:number;readonly artifactBytes:number;readonly usage:number|null;readonly quota:number|null;readonly persistent:boolean|null;readonly error?:string}
export interface PredictionEquivalenceResult {readonly originalScores:readonly number[];readonly restoredScores:readonly number[];readonly differences:readonly number[];readonly maxAbsoluteDifference:number;readonly mappingAgreement:boolean;readonly dimensionAgreement:boolean;readonly top1Agreement:boolean;readonly scoreEquivalent:boolean;readonly nearTie:boolean;readonly backend:string;readonly tolerance:number;readonly status:'equivalent'|'near-tie'|'different';readonly durationMs:number}
export class PersistenceError extends Error {readonly code:string;constructor(code:string,message:string){super(message);this.name='PersistenceError';this.code=code}}
