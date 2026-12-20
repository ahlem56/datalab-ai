import type {TabularDataset,TabularPredictionInput} from '../tabular-classification/types'
import type {FeatureConfiguration,FittedFeatures} from '../../tabular/features'
import type {TrainedModelHandle} from '../../core/types/results'
import type {ModelArtifact} from '../../core/types/artifacts'
export const CLUSTER_LIMITS=Object.freeze({rows:10000,dimensions:256,k:10,initializations:10,iterations:300,work:250_000_000,multiWork:400_000_000,silhouetteSample:500,silhouetteWork:20_000_000,displayPoints:400})
export type ClusteringDataset=TabularDataset&{target?:never;labels?:never}
export type ClusteringFeatureSchema=FittedFeatures
export interface ClusteringPreprocessingConfiguration extends FeatureConfiguration{protocol:'exploratory'|'heldout';fitRatio:number;seed:number;group:string;dropDuplicates:boolean;excludedRows:readonly number[]}
export const defaultClusteringPreparation=():ClusteringPreprocessingConfiguration=>({features:[],overrides:{},imputation:'median',scaling:'standard',unknown:'bucket',protocol:'exploratory',fitRatio:.8,seed:42,group:'',dropDuplicates:false,excludedRows:[]})
export interface ClusteringQuality{original:number;eligible:number;duplicates:number;excluded:number;constants:readonly string[];outliers:readonly {feature:string;count:number}[];warnings:readonly string[]}
export interface ClusteringDatasetSnapshot{version:'1.0.0';id:string;datasetId:string;datasetHash:string;signature:string;createdAt:string;config:ClusteringPreprocessingConfiguration;fitted:FittedFeatures;assignments:{fit:readonly number[];evaluation:readonly number[]};quality:ClusteringQuality}
export interface ClusteringMatrix{x:Float64Array;rows:number;dimensions:number;rowIds:readonly number[];target?:never;labels?:never;y?:never}
export interface PreparedClusteringDataset{snapshot:ClusteringDatasetSnapshot;fit:ClusteringMatrix;evaluation:ClusteringMatrix;durationMs:number}
export interface KMeansConfiguration{algorithm:'k-means';k:number;initialization:'kmeans++'|'random';nInit:number;maxIterations:number;tolerance:number;seed:number}
export const kMeansDefaults=():KMeansConfiguration=>({algorithm:'k-means',k:3,initialization:'kmeans++',nInit:5,maxIterations:100,tolerance:.0001,seed:42})
export type ClusterCentroid=readonly number[]
export interface ClusterAssignment{row:number;cluster:number;distance:number;squaredDistance:number}
export interface KMeansIteration{iteration:number;inertia:number;shift:number;changed:number}
export interface KMeansLearned{centroids:readonly ClusterCentroid[];inertia:number;sizes:readonly number[];iterations:number;converged:boolean;reason:'assignments'|'tolerance'|'iteration-limit';winningInitialization:number;initializationMs:number;distanceWork:number;recoveries:number;history:readonly KMeansIteration[];starts:readonly {index:number;seed:number;inertia:number;iterations:number;converged:boolean;durationMs:number;initializationMs:number;recoveries:number}[]}
export interface SilhouetteResult{value:number|null;method:'exact'|'sampled'|'undefined';used:number;population:number;seed:number;sampling:string;effectiveClusters:number;durationMs:number;warnings:readonly string[]}
export interface ClusteringEvaluationResult{id:string;runId:string;snapshotId:string;evaluatedAt:string;partition:'fit'|'evaluation';scope:'in-sample exploratory'|'held-out validation';inertia:number;meanDistance:number;maxDistance:number;clusterSizes:readonly number[];silhouette:SilhouetteResult;durationMs:number;warnings:readonly string[]}
export interface ClusterProfile{id:number;name:string;count:number;percentage:number;centroid:readonly number[];originalCentroid:Readonly<Record<string,number>>;numeric:Readonly<Record<string,{observed:number;missing:number;mean:number|null;median:number|null;min:number|null;max:number|null;histogram:readonly {start:number;end:number;count:number}[]}>>;categorical:Readonly<Record<string,readonly {value:string;count:number;proportion:number}[]>>;meanDistance:number|null;distanceHistogram:readonly {start:number;end:number;count:number}[];representatives:readonly {row:number;distance:number}[]}
export interface ClusterAnalysis{modelRunId:string;datasetId:string;datasetHash:string;evaluation:ClusteringEvaluationResult;profiles:readonly ClusterProfile[];points:readonly {row:number;cluster:number;distance:number;values:readonly number[]}[];plotted:number;population:number;observations:readonly string[]}
export interface ClusterCountExperiment{k:number;config:KMeansConfiguration;fitInertia:number;evaluationInertia:number;silhouette:SilhouetteResult;sizes:readonly number[];trainingMs:number;iterations:number;converged:boolean}
export interface ClusterCountAnalysis{snapshotId:string;scope:string;durationMs:number;results:readonly ClusterCountExperiment[];recommendation:string}
export interface KMeansModel{version:'1.0.0';algorithm:'k-means';metric:'squared-euclidean';dimensions:number;k:number;fitted:FittedFeatures;config:KMeansConfiguration;protocol:'exploratory'|'heldout';runId:string;projectId:string;snapshotId:string;createdAt:string;trainingMs:number;learned:KMeansLearned;names:readonly string[];evaluation?:ClusteringEvaluationResult}
export type ClusteringPredictionInput=TabularPredictionInput
export interface ClusteringPredictionResult{cluster:number;name:string;distance:number;distances:readonly number[];warnings:readonly string[];durationMs:number}
export type ClusteringHandle=TrainedModelHandle<'clustering'>&{origin?:'trained'|'restored'|'imported'}
export type ClusteringModelArtifact=ModelArtifact<'clustering'>
export interface ClusteringExperiment{id:string;projectId:string;engineVersion:'1.0.0';algorithmVersion:'1.0.0';snapshot:ClusteringDatasetSnapshot;config:KMeansConfiguration;status:'training'|'completed'|'failed'|'cancelled';startedAt:string;durationMs:number;recordId?:string;modelId?:string;error?:string;names?:readonly string[];convergence?:Omit<KMeansLearned,'centroids'>;evaluation?:ClusteringEvaluationResult;profiles?:readonly ClusterProfile[];countAnalysis?:ClusterCountAnalysis;modelBytes?:number;resources?:{matrixBytes:number;rows:number;dimensions:number;worker:boolean}}
