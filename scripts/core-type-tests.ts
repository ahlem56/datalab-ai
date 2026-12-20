import type { MLEngine } from '../src/ml/core/contracts/engine'
import type { DatasetSchemaMap, TrainingData } from '../src/ml/core/types/datasets'
import type { PredictionResult, TrainedModelHandle } from '../src/ml/core/types/results'
import type { TaskOutputSchema } from '../src/ml/core/types/artifacts'
import type { ImageClassificationEngine } from '../src/ml/engines/image-classification/engine'
import type { ClusteringDataset } from '../src/ml/engines/clustering/contracts'
import type { TrainingInput } from '../src/ml/training/types'
import type {RegressionFitInput} from '../src/ml/engines/regression/execution'
import type {RegressionTrainingConfiguration,RegressionPredictionResult} from '../src/ml/engines/regression/types'
import type {NLPFitInput} from '../src/ml/engines/text-classification/execution'
import type {NLPTrainingConfiguration,TextPredictionInput} from '../src/ml/engines/text-classification/types'
export function verifyNLPContracts(input:NLPFitInput){
  // @ts-expect-error Reserved test documents never enter the NLP fitter.
  void input.test
  // @ts-expect-error NLP prediction accepts text, not a structured label/feature row.
  const prediction:TextPredictionInput={label:'positive',features:[1,2]}
  // @ts-expect-error Naive Bayes has smoothing/prior parameters, not logistic epochs.
  const config:NLPTrainingConfiguration={algorithm:'tfidf-naive-bayes',alpha:1,prior:'uniform',maxIterations:100}
  void [prediction,config]
}
export function verifyClusteringContracts(fit:import('../src/ml/engines/clustering/runtime').ClusteringFitInput){
  // @ts-expect-error Held-out rows cannot enter the clustering fitter.
  void fit.evaluation
  // @ts-expect-error Clustering fitting matrices have no supervised target.
  fit.fit.y = new Float64Array([1])
  // @ts-expect-error Clustering fitting matrices have no labels.
  fit.fit.labels = ['supervised']
  // @ts-expect-error Cluster predictions do not expose class scores.
  const prediction:import('../src/ml/engines/clustering/types').ClusteringPredictionResult={scores:[1]}
  // @ts-expect-error K-Means has no neural epochs.
  const config:import('../src/ml/engines/clustering/types').KMeansConfiguration={algorithm:'k-means',k:3,epochs:10}
  void [prediction,config]
}
export function verifyRegressionContracts(fit:RegressionFitInput){
  // @ts-expect-error Held-out test matrices cannot enter the regression fitter.
  void fit.test
  // @ts-expect-error Numerical regression outputs are not class scores.
  const result:RegressionPredictionResult={label:'class',scores:[1]}
  // @ts-expect-error QR does not expose a neural optimizer learning rate.
  const config:RegressionTrainingConfiguration={algorithm:'linear-regression',fitIntercept:true,rankTolerance:1e-10,learningRate:.1}
  void [result,config]
}
// Included by test:core's strict compiler; never executed or bundled into the application.
export function verifyContracts(image: ImageClassificationEngine, regression: TrainedModelHandle<'regression'>, clustering: ClusteringDataset, training: TrainingInput) {
  // @ts-expect-error Regression handles cannot enter the image engine.
  image.models.dispose(regression)
  // @ts-expect-error Reserved test numerical data is not part of the training contract.
  void training.prepared?.partitions.test
  // @ts-expect-error Clustering has no categorical target.
  const target: string = clustering.target
  // @ts-expect-error Regression cannot return classification scores as its output.
  const output: PredictionResult<'regression'>['output'] = { kind: 'classification', predictedClass: { id: 'a', name: 'A', index: 0 } }
  // @ts-expect-error Regression manifests cannot have a classification output schema.
  const schema: TaskOutputSchema<'regression'> = { kind: 'classification', classes: [] }
  // @ts-expect-error A regression target must be numerical.
  const dataset: DatasetSchemaMap['regression'] = { modality: 'tabular', features: [], target: { name: 'y', kind: 'categorical' } }
  // @ts-expect-error Test data cannot be passed as part of the shared training view.
  const view: TrainingData<'clustering', readonly number[][]> = { task: 'clustering', snapshotId: 's', fit: [], test: [] }
  void [target, output, schema, dataset, view]
}
// Verify the concrete image adapter satisfies the public compositional contract, without casts.
type ImageEngineContract = MLEngine<'image-classification', Parameters<ImageClassificationEngine['dataset']['prepare']>[0], Awaited<ReturnType<ImageClassificationEngine['dataset']['prepare']>>, Parameters<ImageClassificationEngine['training']['train']>[0], Parameters<ImageClassificationEngine['training']['train']>[1], Awaited<ReturnType<ImageClassificationEngine['training']['train']>>, Parameters<ImageClassificationEngine['evaluation']['evaluate']>[1], Parameters<ImageClassificationEngine['prediction']['predict']>[1], Awaited<ReturnType<ImageClassificationEngine['prediction']['predict']>>, Awaited<ReturnType<ImageClassificationEngine['evaluation']['evaluate']>>, Awaited<ReturnType<ImageClassificationEngine['serialization']['serialize']>>>
export const checkImageEngine = (engine: ImageClassificationEngine): ImageEngineContract => engine
