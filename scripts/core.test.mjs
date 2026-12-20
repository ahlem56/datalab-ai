import 'fake-indexeddb/auto'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EngineRegistry } from '../src/ml/core/registry/EngineRegistry.ts'
import { AlgorithmCatalog,algorithmCatalog } from '../src/ml/algorithms/catalog.ts'
import { validateHyperparameters } from '../src/ml/algorithms/hyperparameters.ts'
import { requireCapability } from '../src/ml/core/capabilities/engineCapabilities.ts'
import { OperationController } from '../src/ml/core/lifecycle/operation.ts'
import { ExperimentStore } from '../src/ml/core/lifecycle/experiments.ts'
import { MeasurementLedger } from '../src/ml/core/lifecycle/measurements.ts'
import { ModelCapacity,RuntimeModelRegistry } from '../src/ml/core/registry/ModelRegistry.ts'
import { SerializerRegistry } from '../src/ml/core/registry/SerializerRegistry.ts'
import { validateSplitStrategy } from '../src/ml/core/contracts/splitting.ts'
import { preprocessingCompatible } from '../src/ml/core/contracts/preprocessing.ts'
import { assertArtifact } from '../src/ml/core/serialization/artifacts.ts'
import { ModelDatabase } from '../src/database/indexeddb.ts'
import { ArtifactRepository } from '../src/ml/persistence/artifactRepository.ts'
import { exportModelArchive,inspectModelArchive } from '../src/ml/export/modelArchive.ts'
import { fixtureEngine,testAlgorithm } from './core-fixtures.mjs'
import { readdir,readFile } from 'node:fs/promises'
import { resolve,dirname,relative } from 'node:path'
import ts from 'typescript'
import { classificationMetrics } from '../src/ml/core/evaluation/classification.ts'
test('engine registration/discovery is task-safe, planned engines stay unavailable and algorithm metadata is validated',()=>{
 const catalog=new AlgorithmCatalog([testAlgorithm('tabular-classification')]),registry=new EngineRegistry(catalog),engine=fixtureEngine('tabular-classification')
 assert.equal(registry.discover().length,5);assert.equal(registry.isAvailable('clustering'),false);assert.throws(()=>registry.require('clustering'),/planned/)
 registry.register(engine.task,engine);assert.equal(registry.get(engine.task),engine);assert.equal(registry.capabilities(engine.task).epochs,false);assert.equal(registry.algorithms(engine.task)[0].id,engine.algorithmIds[0])
 assert.throws(()=>registry.register(engine.task,engine),/already/);assert.throws(()=>registry.register('regression',engine),/task/)
 const placeholders=new EngineRegistry(catalog);assert.throws(()=>placeholders.register(engine.task,{id:engine.id,version:engine.version,task:engine.task,algorithmIds:engine.algorithmIds,capabilities:engine.capabilities}),/placeholders/)
 assert.throws(()=>new AlgorithmCatalog([{...testAlgorithm('regression'),output:'class'}]),/paradigm/)
 assert.throws(()=>catalog.register(testAlgorithm('tabular-classification')),/already/)
 assert.equal(algorithmCatalog.list().filter(item=>item.status==='implemented').length,10)
 assert.throws(()=>requireCapability(engine.capabilities,'webcamInput'),/does not support/)
})
test('numerical, integer, boolean and enum schema validation keeps algorithm-specific values',()=>{
 const schema=[{key:'trees',kind:'integer',min:1,max:10,default:2,label:'Trees',description:''},{key:'strength',kind:'number',min:0,max:1,default:.1,label:'Strength',description:''},{key:'normalize',kind:'boolean',default:true,label:'Normalize',description:''},{key:'mode',kind:'enum',default:'a',options:['a','b'],label:'Mode',description:''}]
 assert.equal(validateHyperparameters(schema,{trees:3,strength:.2,normalize:true,mode:'b'}).valid,true)
 assert.equal(validateHyperparameters(schema,{trees:1.5,strength:NaN,normalize:'true',mode:'c'}).issues.length,4)
 assert.equal(validateHyperparameters(schema,{trees:3}).valid,false)
})
test('shared classification metrics support more than five classes and hard labels without invented scores/loss',()=>{
 const mapping=Array.from({length:6},(_,index)=>({classId:`class-${index}`,name:`Class ${index}`,index})),result=classificationMetrics([0,1,2,3,4,5],[0,1,2,3,4,5],mapping)
 assert.equal(result.accuracy,1);assert.equal(result.macroF1,1);assert.equal('loss'in result,false)
 assert.equal(result.perClass.length,6)
})
test('shared model ownership supports plain objects, cross-engine capacity, protected leases and disposal failures',()=>{
 const budget=new ModelCapacity(2),a=new RuntimeModelRegistry(model=>{model.disposed=true},budget),b=new RuntimeModelRegistry(()=>{},budget),model={disposed:false}
 a.register(model,{id:'a'},{});b.register({}, {id:'b'},{});assert.equal(budget.size,2);assert.throws(()=>a.register({}, {id:'c'},{}),/limit/)
 const lease=a.acquire('a');assert.throws(()=>a.remove('a'),/lease/);assert.throws(()=>a.clear(),/lease/);lease.release();lease.release();a.remove('a');assert.equal(model.disposed,true);b.clear();assert.equal(budget.size,0)
 const broken=new RuntimeModelRegistry(()=>{throw Error('dispose failed')},budget);broken.register({}, {id:'broken'},{});assert.throws(()=>broken.remove('broken'),/dispose/);assert.equal(budget.size,1)
})
test('stage/iteration lifecycle supports cooperative, deferred and unavailable cancellation plus LIFO cleanup',async()=>{
 const controller=new OperationController(),events=[]
 await controller.run(async context=>{context.stage('training');context.report({kind:'iterations',completed:2,total:3});context.onCleanup(()=>events.push('first'));context.onCleanup(()=>events.push('second'));return 42})
 assert.deepEqual(events,['second','first']);assert.equal(controller.getSnapshot().progress.kind,'iterations');assert.equal(controller.getSnapshot().state,'completed')
 for(const mode of ['cooperative','deferred']){const operation=new OperationController(mode);let disposed=false;await assert.rejects(operation.run(async context=>{context.onCleanup(()=>{disposed=true});operation.cancel();if(mode==='cooperative')context.throwIfCancelled();return 'discarded'}),/cancelled/);assert.equal(disposed,true);assert.equal(operation.getSnapshot().state,'cancelled')}
 const unavailable=new OperationController('none');assert.equal(await unavailable.run(async()=>{unavailable.cancel();return true}),true)
 const failure=new OperationController();await assert.rejects(failure.run(async context=>{context.onCleanup(()=>{throw Error('cleanup failure')});throw Error('original failure')}),/original failure/);assert.equal(failure.getSnapshot().state,'failed')
})
test('test-only non-TF classification, regression and unlabelled engines fit/predict without epochs or probability requirements',async()=>{
 for(const task of ['tabular-classification','regression','clustering']){
  const engine=fixtureEngine(task),operation=new OperationController(),dataset={task,rows:[[1],[2]],...(task==='clustering'?{}:{target:task==='regression'?{kind:'numerical',name:'y'}:{kind:'categorical',name:'label'}})}
  assert.equal(engine.dataset.validate(dataset).valid,true)
  const model=await operation.run(async context=>engine.training.train(await engine.dataset.prepare(dataset,context),{constant:2},context))
  const result=await operation.run(context=>engine.prediction.predict(model,{task,value:[1]},context))
  assert.equal(result.output.kind,task==='regression'?'numerical':task==='clustering'?'cluster':'classification');assert.equal('scores'in result.output,false);engine.models.dispose(model)
 }
})
test('fitted preprocessing/splitting contracts isolate training, permit unlabelled protocols and reject unsafe temporal random splits',()=>{
 assert.equal(preprocessingCompatible({id:'scale',version:'1'},{id:'scale',version:'2'}),false)
 validateSplitStrategy({kind:'unsupervised',protocol:'fit-all'});validateSplitStrategy({kind:'random',seed:4,ratios:{train:.8,test:.2}})
 assert.throws(()=>validateSplitStrategy({kind:'random',seed:4,ratios:{train:.8,test:.2}},'temporal'),/Chronological/)
 assert.throws(()=>validateSplitStrategy({kind:'unsupervised',protocol:'fit-holdout'}),/ratio/)
})
test('engine-specific JSON persistence/archive/serializer dispatch works without TF weights, and rejects unknown manifests/preprocessing',async()=>{
 const engine=fixtureEngine('regression'),op=new OperationController(),model=await op.run(context=>engine.training.train({task:'regression',snapshotId:'test-snapshot',fit:{rows:[[1]],target:'y'}},{constant:7},context)),serializers=new SerializerRegistry(),db=new ModelDatabase(`core-${crypto.randomUUID()}`),repo=new ArtifactRepository(db)
 try{
  serializers.register(engine.serializer);assert.throws(()=>serializers.register(engine.serializer),/already/)
  const artifact=await engine.serializer.serialize(model);assert.equal('weights.bin'in artifact.files,false)
  const id=await repo.save(artifact);engine.models.dispose(model);db.close();await db.open();assert.equal((await repo.list()).length,1)
  const restored=await repo.restore(id,serializers),prediction=await op.run(context=>engine.prediction.predict(restored,{task:'regression',value:[1]},context));assert.equal(prediction.output.value,7);engine.models.dispose(restored)
  const archive=await exportModelArchive(await repo.get(id)),inspected=await inspectModelArchive(archive);assert.equal(inspected.kind,'envelope');const imported=await serializers.restore(inspected.artifact);engine.models.dispose(imported)
  await assert.rejects(serializers.restore({...artifact,manifest:{...artifact.manifest,serialization:{format:'unknown',version:'1'}}}),/Unsupported/)
  assert.equal(engine.registry.list().length,0)
  await assert.rejects(assertArtifact({...artifact,manifest:{...artifact.manifest,preprocessing:{...artifact.manifest.preprocessing,fittedOn:{snapshotId:'test-snapshot',partition:'test'}}}}),/training/)
  await assert.rejects(serializers.restore({...artifact,manifest:{...artifact.manifest,preprocessing:{...artifact.manifest.preprocessing,identity:{id:'wrong',version:'1'}}}}),/identity/)
  const corrupt={...artifact,files:{...artifact.files,'fixture.json':new TextEncoder().encode('{}')}};await assert.rejects(assertArtifact(corrupt),/integrity/)
  await repo.delete(id);assert.equal((await repo.list()).length,0);assert.equal(await db.engineFiles.count(),0)
 }finally{engine.registry.clear();await db.delete()}
})
test('shared measurements and experiment tracking do not require tensors or neural metrics',()=>{
 const ledger=new MeasurementLedger(()=>({runtime:{id:'test-object',version:'1'}})),reading=ledger.record('fitting',12,{trees:3},'run')
 assert.equal('tensorflowVersion'in reading.environment,false)
 const store=new ExperimentStore(),record={id:'run',task:'regression',engineId:'test',algorithmId:'test',algorithmVersion:'test',snapshotId:'s',preprocessingId:'p',configuration:{regularization:.1},state:'completed',startedAt:new Date().toISOString(),durationMs:12,runtime:{id:'test-object',version:'1'},history:[],modelId:'m',evaluationIds:[],resources:[]}
 store.save(record);store.addEvaluation('run','evaluation');assert.deepEqual(store.getSnapshot()[0].evaluationIds,['evaluation']);assert.deepEqual(store.getSnapshot()[0].history,[])
})
test('new core and engine module boundaries have no runtime cycles or React/TensorFlow dependencies in core',async()=>{
 const root=resolve('src'),files=(await readdir(root,{recursive:true})).filter(file=>/\.tsx?$/.test(file)).map(file=>resolve(root,file)),known=new Set(files),graph=new Map()
 for(const file of files){const source=await readFile(file,'utf8'),ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true),imports=[]
  for(const statement of ast.statements){if(!(ts.isImportDeclaration(statement)||ts.isExportDeclaration(statement))||!statement.moduleSpecifier||!ts.isStringLiteral(statement.moduleSpecifier)||statement.isTypeOnly||statement.importClause?.isTypeOnly)continue
   const specifier=statement.moduleSpecifier.text
   if(relative(root,file).replaceAll('\\','/').startsWith('ml/core/'))assert.ok(!specifier.includes('@tensorflow')&&!specifier.includes('/engines/')&&!specifier.includes('react'),'Framework leaked into core: '+file)
   if(specifier.startsWith('.')){const target=resolve(dirname(file),specifier),match=[target,target+'.ts',target+'.tsx',resolve(target,'index.ts')].find(path=>known.has(path));if(match)imports.push(match)}
  }graph.set(file,imports)
 }
 const done=new Set(),active=new Set(),stack=[]
 function visit(file){if(active.has(file)){const cycle=stack.slice(stack.indexOf(file));assert.ok(!cycle.some(path=>/ml[\\/](core|engines)[\\/]/.test(path)),'New runtime dependency cycle: '+cycle.map(path=>relative(root,path)).join(' -> '));return}if(done.has(file))return;active.add(file);stack.push(file);for(const next of graph.get(file)??[])visit(next);stack.pop();active.delete(file);done.add(file)}
 for(const file of files)visit(file)
})
