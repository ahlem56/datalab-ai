import type { TrainedModelHandle } from '../../core/types/results'
import type { ClassificationMetrics } from '../../core/types/classification'
export const TABULAR_LIMITS = Object.freeze({ bytes:10_000_000, rows:10000, columns:50, classes:20, dimensions:256, matrixBytes:32*1024*1024, categories:100, trees:50, depth:12, nodes:30000, iterations:2000 })
export type Cell = string
export type TabularRow = readonly Cell[]
export type ColumnType = 'number'|'category'|'boolean'|'unsupported'
export interface ColumnSchema { name:string; type:ColumnType; missing:number; unique:number; warnings:string[]; min?:number; max?:number; mean?:number; median?:number; distribution?:readonly [string,number][] }
export interface TabularDataset { id:string; hash:string; filename:string; original:Blob; headers:readonly string[]; rows:readonly TabularRow[]; schema:readonly ColumnSchema[]; delimiter:string; decimal:'.'|','; parseMs:number; analysisMs:number }
export interface DataQualityReport { duplicates:number; missingTargets:number; conflicts:number; excluded:number; warnings:string[] }
export interface PreprocessingConfiguration { target:string; features:readonly string[]; overrides:Readonly<Record<string,ColumnType>>; confirmedEncodedTarget:boolean; dropDuplicates:boolean; dropMissingTargets:boolean; excludedRows:readonly number[]; group:string; imputation:'mean'|'median'; scaling:'standard'|'minmax'|'none'; unknown:'bucket'|'reject'; ratios:readonly [number,number,number]; seed:number }
export interface FeatureColumn { name:string; type:'number'|'category'|'boolean' }
export interface TargetColumn { name:string; labels:readonly string[] }
export interface FittedColumn extends FeatureColumn { impute:number; center:number; scale:number; min:number; max:number; categories:readonly string[] }
export interface FittedPreprocessor { version:'1.0.0'; snapshotId:string; columns:readonly FittedColumn[]; encoded:readonly string[]; unknown:'bucket'|'reject'; labels:readonly string[]; decimal:'.'|',' }
export interface TabularDatasetSnapshot { version:'1.0.0'; id:string; datasetId:string; datasetHash:string; signature:string; createdAt:string; config:PreprocessingConfiguration; assignments:{train:readonly number[];validation:readonly number[];test:readonly number[]}; labels:readonly string[]; quality:DataQualityReport; fitted:FittedPreprocessor }
export interface Matrix { x:Float64Array; y:Int32Array; rows:number; dimensions:number }
export interface PreparedTabularDataset { snapshot:TabularDatasetSnapshot; train:Matrix; validation:Matrix; test:Matrix; durationMs:number }
export type AlgorithmId = 'logistic-regression'|'decision-tree'|'random-forest'
export interface ClassificationAlgorithmConfiguration { algorithm:AlgorithmId; learningRate:number; maxIterations:number; regularization:number; tolerance:number; seed:number; maxDepth:number; minSplit:number; minLeaf:number; trees:number; maxFeatures:'sqrt'|'all' }
export const DEFAULT_TABULAR_CONFIG:ClassificationAlgorithmConfiguration={algorithm:'logistic-regression',learningRate:.1,maxIterations:500,regularization:.001,tolerance:1e-7,seed:42,maxDepth:6,minSplit:2,minLeaf:1,trees:20,maxFeatures:'sqrt'}
export const defaultPreparation=():PreprocessingConfiguration=>({target:'',features:[],overrides:{},confirmedEncodedTarget:false,dropDuplicates:false,dropMissingTargets:false,excludedRows:[],group:'',imputation:'median',scaling:'standard',unknown:'bucket',ratios:[.7,.15,.15],seed:42})
export interface TreeNode { counts:readonly number[]; feature?:number; threshold?:number; left?:TreeNode; right?:TreeNode }
export type LearnedModel = {kind:'logistic-regression';weights:readonly number[];bias:readonly number[]} | {kind:'decision-tree'|'random-forest';roots:readonly TreeNode[]}
export interface SolverHistory { iteration:number; loss:number }
export interface TabularTrainedModel { version:'1.0.0'; algorithm:AlgorithmId; dimensions:number; classes:number; learned:LearnedModel; fitted:FittedPreprocessor; config:ClassificationAlgorithmConfiguration; history:readonly SolverHistory[]; statistics:{nodes:number;leaves:number;depth:number}; runId:string; snapshotId:string; projectId:string; createdAt:string; trainingMs:number; validation:ClassificationMetrics; evaluation?:Omit<TabularEvaluationResult,'errors'|'durationMs'> }
export type TabularHandle = TrainedModelHandle<'tabular-classification'> & {origin?:'trained'|'restored'|'imported'}
export type TabularPredictionInput = Readonly<Record<string,string|number|boolean|null>>
export interface TabularPredictionResult { index:number; label:string; scores:readonly number[]; warnings:readonly string[]; durationMs:number }
export interface TabularEvaluationResult { id:string; runId:string; snapshotId:string; evaluatedAt:string; metrics:ClassificationMetrics; confusion:readonly (readonly number[])[]; balancedAccuracy:number; baseline:ClassificationMetrics; predictionMs:number; durationMs:number; exploratory:boolean; errors:readonly {row:number;actual:number;predicted:number;scores:readonly number[]}[] }
export interface TabularExperiment { algorithmVersion:'1.0.0'; engineVersion:'1.0.0'; id:string; projectId:string; snapshot:TabularDatasetSnapshot; config:ClassificationAlgorithmConfiguration; status:'training'|'completed'|'cancelled'|'failed'; startedAt:string; durationMs:number; modelId?:string; recordId?:string; error?:string; validation?:ClassificationMetrics; evaluation?:TabularEvaluationResult; history:readonly SolverHistory[]; modelBytes?:number; inferenceMs?:number; statistics?:{nodes:number;leaves:number;depth:number} }
