import type {TabularDataset} from '../tabular-classification/types'
import type {ClassificationMetrics} from '../../core/types/classification'
import type {TrainedModelHandle} from '../../core/types/results'
import type {ModelArtifact} from '../../core/types/artifacts'
export const NLP_LIMITS=Object.freeze({documents:10000,characters:10000,vocabulary:5000,classes:20,tokensPerDocument:10000,totalTerms:2_000_000,nonzeros:2_000_000,work:500_000_000})
export type TextDataset=TabularDataset
export interface TextDocument{id:number;text:string;label:string;group:string}
export interface TextAnnotation{row:number;label:string;excluded:boolean}
export interface TextColumnSchema{text:string;target:string;group:string}
export interface TokenizationConfiguration{normalization:'NFC'|'NFKC';lowercase:boolean;whitespace:boolean;punctuation:'keep'|'remove';numbers:'keep'|'remove';urls:'keep'|'replace'|'remove';html:'keep'|'remove';arabicNormalization:boolean;stopWords:'none'|'english'|'french';customStopWords:readonly string[];ngrams:'unigram'|'bigram'|'both'}
export interface TextPreprocessingConfiguration extends TokenizationConfiguration{features:readonly string[];target:string;group:string;dropDuplicates:boolean;dropEmpty:boolean;dropMissingTargets:boolean;excludedRows:readonly number[];ratios:readonly [number,number,number];seed:number;maxVocabulary:number;minDF:number;maxDF:number;tf:'count'|'sublinear';l2:boolean;language:string;domain:string}
export const defaultTextPreparation=():TextPreprocessingConfiguration=>({features:[],target:'',group:'',dropDuplicates:false,dropEmpty:false,dropMissingTargets:false,excludedRows:[],ratios:[.7,.15,.15],seed:42,normalization:'NFC',lowercase:true,whitespace:true,punctuation:'keep',numbers:'keep',urls:'replace',html:'remove',arabicNormalization:false,stopWords:'none',customStopWords:[],ngrams:'unigram',maxVocabulary:5000,minDF:1,maxDF:1,tf:'count',l2:true,language:'unspecified',domain:''})
export interface TextQualityReport{documents:number;classes:readonly {label:string;count:number}[];empty:number;missingLabels:number;exactDuplicates:number;normalizedDuplicates:number;conflicts:number;short:number;averageLength:number;minLength:number;maxLength:number;tokens:number;frequentTerms:readonly [string,number][];warnings:readonly string[]}
export interface Vocabulary{terms:readonly string[];documentFrequencies:readonly number[];termFrequencies:readonly number[]}
export interface FittedTextVectorizer extends Vocabulary{version:'1.0.0';snapshotId:string;trainingDocuments:number;idf:readonly number[];config:TextPreprocessingConfiguration;labels:readonly string[]}
export interface SparseFeatureVector{indices:readonly number[];values:readonly number[];known:number;unknown:number;coverage:number}
export interface SparseTextMatrix{vectors:readonly SparseFeatureVector[];y:Int32Array;rows:number;dimensions:number;nonzeros:number}
export interface TextDatasetSnapshot{version:'1.0.0';id:string;datasetId:string;datasetHash:string;signature:string;createdAt:string;config:TextPreprocessingConfiguration;fitted:FittedTextVectorizer;assignments:{train:readonly number[];validation:readonly number[];test:readonly number[]};quality:TextQualityReport}
export interface PreparedTextDataset{snapshot:TextDatasetSnapshot;train:SparseTextMatrix;validation:SparseTextMatrix;test:SparseTextMatrix;durationMs:number;timings:{analysisMs:number;cleaningMs:number;vocabularyMs:number;vectorizationMs:number};nonzeros:number}
export type NLPAlgorithm='tfidf-naive-bayes'|'tfidf-logistic-regression'
export type NLPTrainingConfiguration={algorithm:'tfidf-naive-bayes';alpha:number;prior:'empirical'|'uniform'}|{algorithm:'tfidf-logistic-regression';learningRate:number;maxIterations:number;regularization:number;tolerance:number}
export const nlpDefaults=(algorithm:NLPAlgorithm='tfidf-naive-bayes'):NLPTrainingConfiguration=>algorithm==='tfidf-naive-bayes'?{algorithm,alpha:1,prior:'empirical'}:{algorithm,learningRate:.5,maxIterations:200,regularization:.001,tolerance:1e-7}
export type NLPLearned={kind:'tfidf-naive-bayes';logPrior:readonly number[];logLikelihood:readonly number[]}|{kind:'tfidf-logistic-regression';weights:readonly number[];bias:readonly number[]}
export interface NLPTrainedModel{version:'1.0.0';algorithm:NLPAlgorithm;dimensions:number;classes:number;learned:NLPLearned;fitted:FittedTextVectorizer;config:NLPTrainingConfiguration;runId:string;projectId:string;snapshotId:string;createdAt:string;trainingMs:number;history:readonly {iteration:number;loss:number}[];classCounts:readonly number[];validation:ClassificationMetrics;validationBaseline:ClassificationMetrics;evaluation?:Omit<TextEvaluationResult,'errors'>}
export type NaiveBayesTextModel=NLPTrainedModel&{learned:Extract<NLPLearned,{kind:'tfidf-naive-bayes'}>}
export type LogisticRegressionTextModel=NLPTrainedModel&{learned:Extract<NLPLearned,{kind:'tfidf-logistic-regression'}>}
export interface TextPredictionInput{text:string}
export interface TextPredictionResult{index:number;label:string;scores:readonly number[];coverage:number;unknown:number;activeFeatures:number;warnings:readonly string[];durationMs:number}
export interface TextEvaluationResult{id:string;runId:string;snapshotId:string;evaluatedAt:string;metrics:ClassificationMetrics;baseline:ClassificationMetrics;confusion:readonly (readonly number[])[];balancedAccuracy:number;predictionMs:number;durationMs:number;exploratory:boolean;errors:readonly {row:number;actual:number;predicted:number;scores:readonly number[];coverage:number;unknown:number}[]}
export type NLPHandle=TrainedModelHandle<'text-classification'>&{origin?:'trained'|'restored'|'imported'}
export type NLPModelArtifact=ModelArtifact<'text-classification'>
export interface NLPExperiment{id:string;projectId:string;engineVersion:'1.0.0';algorithmVersion:'1.0.0';snapshot:TextDatasetSnapshot;config:NLPTrainingConfiguration;status:'training'|'completed'|'cancelled'|'failed';startedAt:string;durationMs:number;recordId?:string;modelId?:string;error?:string;history?:readonly {iteration:number;loss:number}[];validation?:ClassificationMetrics;validationBaseline?:ClassificationMetrics;evaluation?:TextEvaluationResult;modelBytes?:number;inferenceMs?:number;resources?:{nonzeros:number;dimensions:number;worker:boolean;trainDocuments:number;trainNonzeros:number;averageNonzeros:number;sparsity:number}}
