import 'fake-indexeddb/auto'
import test from 'node:test'
import assert from 'node:assert/strict'
import {parseRoute,routeHash} from '../src/app/navigation.ts'
import {taskPresentation,formatBytes,formatDate,projectProgress} from '../src/app/taskPresentation.ts'
import {ArtifactRepository} from '../src/ml/persistence/artifactRepository.ts'
import {listModels,exportLibraryModel} from '../src/features/platform/modelLibraryService.ts'
import {importCSV} from '../src/ml/engines/tabular-classification/csv.ts'
import {clusteringCSV,clusteringCSVFile} from './clustering-fixtures.mjs'
import {defaultClusteringPreparation,kMeansDefaults} from '../src/ml/engines/clustering/types.ts'
import {prepareClustering} from '../src/ml/engines/clustering/preparation.ts'
import {fitClustering} from '../src/ml/engines/clustering/runtime.ts'
import {serializeClustering,deserializeClustering} from '../src/ml/engines/clustering/artifact.ts'
import {inspectModelArchive} from '../src/ml/export/modelArchive.ts'
import {clusteringEngine} from '../src/ml/engines/clustering/engine.ts'
test('global routes and workspace deep links round trip without accepting unknown screens',()=>{
 for(const page of ['home','projects','workspace','library','settings','engines'])assert.equal(parseRoute(routeHash({page})).page,page)
 assert.deepEqual(parseRoute('#/workspace/preparation'),{page:'workspace',step:'preparation'})
 assert.deepEqual(parseRoute('#/workspace/unknown'),{page:'workspace'})
 for(const hash of ['','javascript:alert(1)','#/missing','#/../settings'])assert.equal(parseRoute(hash).page,'home')
})
test('task guidance covers all five engines and preserves unsupervised terminology',()=>{
 assert.equal(Object.keys(taskPresentation).length,5)
 for(const task of Object.values(taskPresentation))for(const key of ['name','input','output','formats','example'])assert.ok(task[key].length>5)
 assert.match(taskPresentation.clustering.input,/no labels/)
 assert.match(taskPresentation.clustering.output,/distances/)
 assert.doesNotMatch(taskPresentation.clustering.output,/scores|accuracy/)
})
test('project progress reports recorded facts rather than invented model quality',()=>{
 assert.equal(projectProgress(0,0,0),'Add your first dataset')
 assert.equal(projectProgress(150,0,0),'Data imported')
 assert.equal(projectProgress(150,1,0),'Experiments recorded')
 assert.equal(projectProgress(150,1,1),'Saved model available')
 assert.equal(formatBytes(null),'Unavailable');assert.equal(formatBytes(0),'0 B');assert.equal(formatBytes(1048576),'1.0 MB');assert.equal(formatDate('bad'),'Date unavailable')
})
async function savedFixture(){
 const dataset=await importCSV(clusteringCSVFile(clusteringCSV(12))),prepared=prepareClustering(dataset,{...defaultClusteringPreparation(),features:['x','y']})
 const model=await fitClustering({fit:prepared.fit,fitted:prepared.snapshot.fitted,protocol:'exploratory',runId:crypto.randomUUID(),projectId:'library-test',snapshotId:prepared.snapshot.id},{...kMeansDefaults(),nInit:1})
 const repo=new ArtifactRepository(),id=await repo.save(await serializeClustering(model));return {repo,id,model}
}
test('Model Library metadata listing never reads model files or allocates a runtime',async()=>{
 const {repo,id}=await savedFixture(),get=ArtifactRepository.prototype.get
 try{ArtifactRepository.prototype.get=async()=>{throw Error('Unexpected model-file read')};const rows=await listModels(),item=rows.find(r=>r.id===id);assert.ok(item);assert.equal(item.task,'clustering');assert.deepEqual(item.projects,[]);assert.equal(item.evaluations,0);assert.ok(item.bytes>0);assert.equal(clusteringEngine.registry.list().length,0)}finally{ArtifactRepository.prototype.get=get;await repo.delete(id)}
})
test('Model Library exports the actual frozen model without loading or retraining it',async()=>{
 const {repo,id,model}=await savedFixture()
 try{const item=(await listModels()).find(row=>row.id===id),archive=await inspectModelArchive(await exportLibraryModel(item));assert.equal(archive.kind,'envelope');const restored=await deserializeClustering(archive.artifact);assert.deepEqual(restored.learned.centroids,model.learned.centroids);assert.deepEqual(restored.fitted,model.fitted);assert.equal(restored.runId,model.runId);assert.equal(clusteringEngine.registry.list().length,0);assert.ok(!JSON.stringify(restored).includes('clustering-fixture.csv'))}finally{await repo.delete(id)}
})
