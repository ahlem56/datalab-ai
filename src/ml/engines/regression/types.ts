import type { TabularDataset, ColumnType, TabularPredictionInput } from '../tabular-classification/types'
import type { FeatureConfiguration, FittedFeatures } from '../../tabular/features'
import type { TrainedModelHandle } from '../../core/types/results'
import type { ModelArtifact } from '../../core/types/artifacts'
export type RegressionDataset=TabularDataset
export type RegressionPredictionInput=TabularPredictionInput
export interface NumericalTargetSchema {name:string;unit:string}
export interface TargetTransformation {version:'1.0.0';kind:'none'|'standard';center:number;scale:number;trainingMean:number;trainingMin:number;trainingMax:number;snapshotId:string}
export interface RegressionPreparationConfiguration extends FeatureConfiguration {target:string;unit:string;dropDuplicates:boolean;dropInvalidTargets:boolean;excludedRows:readonly number[];group:string;ratios:readonly [number,number,number];seed:number;targetScaling:'none'|'standard'}
export const defaultRegressionPreparation=():RegressionPreparationConfiguration=>({target:'',unit:'',features:[],overrides:{},dropDuplicates:false,dropInvalidTargets:false,excludedRows:[],group:'',imputation:'median',scaling:'standard',unknown:'bucket',ratios:[.7,.15,.15],seed:42,targetScaling:'standard'})
export interface TargetStatistics {count:number;missing:number;invalid:number;min:number|null;max:number|null;mean:number|null;median:number|null;std:number|null;constant:boolean;outliers:number;histogram:readonly {start:number;end:number;count:number}[]}
export interface RegressionQuality {duplicates:number;excluded:number;invalidTargets:number;variableTargetsForSameFeatures:number;warnings:readonly string[]}
export interface RegressionDatasetSnapshot {version:'1.0.0';id:string;datasetId:string;datasetHash:string;signature:string;createdAt:string;config:RegressionPreparationConfiguration;fitted:FittedFeatures;target:NumericalTargetSchema;targetTransform:TargetTransformation;assignments:{train:readonly number[];validation:readonly number[];test:readonly number[]};quality:RegressionQuality}
export interface RegressionMatrix {x:Float64Array;y:Float64Array;rows:number;dimensions:number}
export interface PreparedRegressionDataset {snapshot:RegressionDatasetSnapshot;train:RegressionMatrix;validation:RegressionMatrix;test:RegressionMatrix;durationMs:number}
export type RegressionAlgorithm='linear-regression'|'ridge-regression'|'random-forest-regressor'
export type RegressionTrainingConfiguration={algorithm:'linear-regression';fitIntercept:boolean;rankTolerance:number}|{algorithm:'ridge-regression';fitIntercept:boolean;rankTolerance:number;alpha:number}|{algorithm:'random-forest-regressor';trees:number;maxDepth:number;minSplit:number;minLeaf:number;maxFeatures:'sqrt'|'all';seed:number}
export function regressionDefaults(algorithm:RegressionAlgorithm='linear-regression'):RegressionTrainingConfiguration{return algorithm==='random-forest-regressor'?{algorithm,trees:20,maxDepth:6,minSplit:2,minLeaf:1,maxFeatures:'sqrt',seed:42}:algorithm==='ridge-regression'?{algorithm,fitIntercept:true,rankTolerance:1e-10,alpha:1}:{algorithm,fitIntercept:true,rankTolerance:1e-10}}
export interface RegressionTree {count:number;value:number;feature?:number;threshold?:number;left?:RegressionTree;right?:RegressionTree}
export type RegressionLearned={kind:'linear-regression'|'ridge-regression';coefficients:readonly number[];intercept:number;solver:{method:'column-pivoted-householder-qr';rank:number;columns:number;rows:number;rankDeficient:boolean;warnings:readonly string[]}}|{kind:'random-forest-regressor';roots:readonly RegressionTree[];statistics:{nodes:number;leaves:number;depth:number}}
export interface RegressionMetrics {count:number;mae:number;mse:number;rmse:number;r2:number|null;bias:number;maxAbsoluteError:number;warnings:readonly string[]}
export interface RegressionErrorRow {row:number;actual:number;predicted:number;residual:number;absoluteError:number;squaredError:number}
export interface ResidualAnalysis {mean:number;std:number;min:number;max:number;histogram:readonly {start:number;end:number;count:number}[];absoluteHistogram:readonly {start:number;end:number;count:number}[];recommendations:readonly string[]}
export interface RegressionEvaluationResult {id:string;runId:string;snapshotId:string;evaluatedAt:string;metrics:RegressionMetrics;baseline:RegressionMetrics;predictionMs:number;durationMs:number;exploratory:boolean;residuals:ResidualAnalysis;errors:readonly RegressionErrorRow[]}
export interface RegressionTrainedModel {version:'1.0.0';algorithm:RegressionAlgorithm;dimensions:number;learned:RegressionLearned;fitted:FittedFeatures;target:NumericalTargetSchema;targetTransform:TargetTransformation;config:RegressionTrainingConfiguration;runId:string;snapshotId:string;projectId:string;createdAt:string;trainingMs:number;validation:RegressionMetrics;validationBaseline:RegressionMetrics;evaluation?:Omit<RegressionEvaluationResult,'errors'>}
export type LinearRegressionModel=RegressionTrainedModel&{learned:Extract<RegressionLearned,{kind:'linear-regression'|'ridge-regression'}>}
export type RidgeRegressionModel=LinearRegressionModel
export type RandomForestRegressionModel=RegressionTrainedModel&{learned:Extract<RegressionLearned,{kind:'random-forest-regressor'}>}
export type RegressionModelArtifact=ModelArtifact<'regression'>
export type RegressionHandle=TrainedModelHandle<'regression'>&{origin?:'trained'|'restored'|'imported'}
export interface RegressionPredictionResult {value:number;unit:string;warnings:readonly string[];durationMs:number}
export interface RegressionExperiment {id:string;projectId:string;algorithmVersion:'1.0.0';engineVersion:'1.0.0';snapshot:RegressionDatasetSnapshot;config:RegressionTrainingConfiguration;status:'training'|'completed'|'cancelled'|'failed';startedAt:string;durationMs:number;modelId?:string;recordId?:string;error?:string;validation?:RegressionMetrics;validationBaseline?:RegressionMetrics;evaluation?:RegressionEvaluationResult;modelBytes?:number;inferenceMs?:number;resources?:{designBytes:number|null;worker:boolean};solver?:({kind:'linear-regression'|'ridge-regression';solver:Extract<RegressionLearned,{kind:'linear-regression'|'ridge-regression'}>['solver']}|{kind:'random-forest-regressor';statistics:Extract<RegressionLearned,{kind:'random-forest-regressor'}>['statistics']})}
export type RegressionOverrides=Readonly<Record<string,ColumnType>>
