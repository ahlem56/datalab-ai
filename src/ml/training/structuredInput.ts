import {ensure} from '../engines/tabular-classification/csv'
import {signature,transformRows} from '../engines/tabular-classification/preparation'
import {validateFitted} from '../engines/tabular-classification/preprocessingValidation'
import type {TabularDataset,TabularDatasetSnapshot} from '../engines/tabular-classification/types'
import {regressionSignature,regressionMatrix} from '../engines/regression/preparation'
import type {RegressionDatasetSnapshot} from '../engines/regression/types'
import {validateFeatures} from '../tabular/validation'
import {textSignature,textMatrix} from '../engines/text-classification/preparation'
import {validateVectorizer} from '../engines/text-classification/vectorization'
import type {TextDatasetSnapshot} from '../engines/text-classification/types'
// Preparation and repository reopening validate the complete source and leakage protocol.
// Fitting reconstructs only train/validation from that frozen snapshot, without touching test rows.
export function assertTrainingSnapshot(dataset:TabularDataset,snapshot:{version:string;id:string;datasetId:string;datasetHash:string;signature:string;assignments:{train:readonly number[];validation:readonly number[];test:readonly number[]}},expected:string){
 ensure(snapshot.version==='1.0.0'&&snapshot.datasetId===dataset.id&&snapshot.datasetHash===dataset.hash&&snapshot.signature===expected,'Training snapshot source/configuration mismatch. Prepare again.');
 const ids=[...snapshot.assignments.train,...snapshot.assignments.validation,...snapshot.assignments.test];
 ensure(snapshot.assignments.train.length>0&&snapshot.assignments.validation.length>0&&new Set(ids).size===ids.length&&ids.every(id=>Number.isInteger(id)&&id>=0&&id<dataset.rows.length),'Invalid or overlapping frozen training partitions.');
}
export function tabularTrainingInput(dataset:TabularDataset,snapshot:TabularDatasetSnapshot){assertTrainingSnapshot(dataset,snapshot,signature(dataset,snapshot.config));validateFitted(snapshot.fitted);ensure(snapshot.fitted.snapshotId===snapshot.id,'Frozen classifier preprocessing mismatch.');return {snapshot,train:transformRows(dataset,snapshot.assignments.train,snapshot.fitted,snapshot.config.target),validation:transformRows(dataset,snapshot.assignments.validation,snapshot.fitted,snapshot.config.target)}}
export function regressionTrainingInput(dataset:TabularDataset,snapshot:RegressionDatasetSnapshot){assertTrainingSnapshot(dataset,snapshot,regressionSignature(dataset,snapshot.config));validateFeatures(snapshot.fitted);ensure(snapshot.fitted.snapshotId===snapshot.id&&snapshot.targetTransform.snapshotId===snapshot.id&&Number.isFinite(snapshot.targetTransform.scale)&&snapshot.targetTransform.scale>0,'Frozen regression preprocessing mismatch.');return {snapshot,train:regressionMatrix(dataset,snapshot.assignments.train,snapshot),validation:regressionMatrix(dataset,snapshot.assignments.validation,snapshot)}}
export function textTrainingInput(dataset:TabularDataset,snapshot:TextDatasetSnapshot){assertTrainingSnapshot(dataset,snapshot,textSignature(dataset,snapshot.config));validateVectorizer(snapshot.fitted);ensure(snapshot.fitted.snapshotId===snapshot.id,'Frozen vocabulary mismatch.');const train=textMatrix(dataset,snapshot.assignments.train,snapshot.fitted),validation=textMatrix(dataset,snapshot.assignments.validation,snapshot.fitted);return {snapshot,train,validation,nonzeros:train.nonzeros+validation.nonzeros}}
