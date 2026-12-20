export async function browserPersistenceBeforeReload(train){
 const assert=(value,message)=>{if(!value)throw Error(message)},pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 const f=await train(true),id=f.models[0]
 const source=await(await fetch('/src/features/persistence-prototype/SavedModels.tsx')).text()
 const workflowUrl=[...source.matchAll(/from\s+["']([^"']+)["']/g)].find(row=>row[1].split('?')[0]==='/src/ml/engines/registry.ts')[1]
 const {imageWorkflow}=await import(workflowUrl),repo=imageWorkflow.repository,registry=imageWorkflow.registry
 assert(registry.list().length===2,'Registry mismatch')
 await imageWorkflow.evaluateModel(id)
 const existingRecordIds=(await repo.refresh()).map(item=>item.id)
 console.log('PRIVACY_DATA_PHASE_STARTED')
 void (location.hash='#/workspace/saved');await pause(100)
 registry.select(id);await pause(50)
 const root=[...document.querySelectorAll('main')].find(main=>main.textContent.includes('Saved Models & Export'))
 const save=[...root.querySelectorAll('button')].find(button=>button.textContent==='Save locally');assert(save&&!save.disabled,'Save UI unavailable');save.click()
 for(let i=0;i<300&&repo.getSnapshot().length===existingRecordIds.length;i++)await pause(30)
 assert(repo.getSnapshot().length===existingRecordIds.length+1,'Save UI failed '+root.textContent)
 const recordId=repo.getSnapshot().find(item=>!existingRecordIds.includes(item.id)).id,artifact=await repo.get(recordId),file=f.source.samples[0].file
 assert(artifact.metadata.training.history.length===5&&artifact.metadata.evaluations.length===1,'Historical metadata missing')
 assert(!JSON.stringify(artifact.metadata).includes('training-0-0.png'),'Private filename leaked')
 const reference=await imageWorkflow.predictImage(file,id),details={name:'Equivalence fixture',description:'',intendedUse:'Test',datasetProvenance:'Synthetic PNGs',license:'Unknown'}
 const memory=(await import('/src/ml/runtime.ts')).getMemory(),before=memory.numTensors
 const equivalence=await imageWorkflow.persistence.equivalence(id,details,file)
 assert(equivalence.indexedDB.status==='equivalent'&&equivalence.zip.status==='equivalent','Round-trip differs')
 assert((await import('/src/ml/runtime.ts')).getMemory().numTensors===before,'Equivalence leaked tensors')
 const exported=await imageWorkflow.persistence.export(recordId),bytes=new Uint8Array(await exported.blob.arrayBuffer());let archive='';for(let i=0;i<bytes.length;i+=8192)archive+=String.fromCharCode(...bytes.subarray(i,i+8192));archive=btoa(archive)
 const fileURL=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(file)})
 const state={recordId,existingRecordIds,reference:reference.scores,archive,fileURL};sessionStorage.setItem('datalab-test-reference',JSON.stringify(state))
 const legacyReference=await imageWorkflow.predictor.predict(file,id),adapterMaxDifference=Math.max(...reference.scores.map(row=>Math.abs(row.score-legacyReference.scores.find(item=>item.index===row.index).score)))
 assert(adapterMaxDifference<=.001,'Adapter changed original predictor scores')
 const benchmark=await imageWorkflow.benchmark.inference(file,id,{scenario:'small',sourceKind:'synthetic',referenceDevice:'Headless Chromium / SwiftShader, not physical GPU',iterations:20,warmup:1})
 return {recordId,archive,fileURL,adapterMaxDifference,engineId:imageWorkflow.id,sharedRuns:imageWorkflow.experimentHistory.getSnapshot().length,reference:reference.scores,equivalence,benchmark,weightBytes:artifact.weightData.byteLength,storedBytes:repo.getSnapshot().find(item=>item.id===recordId).byteSize,archiveBytes:exported.byteSize,exportDurationMs:exported.durationMs,measurements:(await import('/src/ml/benchmark/benchmarkReport.ts')).benchmarkLedger.getSnapshot(),usage:await repo.usage(),preparationMs:f.prepared.durationMs,trainingMs:f.first.durationMs,trainingMemory:f.first.memory,historicalEpochs:artifact.metadata.training.history.length,historicalEvaluations:artifact.metadata.evaluations.length}
}
export async function browserPersistenceAfterReload(){
 const assert=(value,message)=>{if(!value)throw Error(message)},pause=ms=>new Promise(resolve=>setTimeout(resolve,ms)),state=JSON.parse(sessionStorage.getItem('datalab-test-reference'))
 for(let i=0;i<1200&&!document.querySelector('.dataset-prototype');i++)await pause(30)
 assert(document.querySelector('.dataset-prototype'),'Workspace image dataset did not mount after bootstrap: '+document.body.innerText.slice(0,1200))
 const source=await(await fetch('/src/features/persistence-prototype/SavedModels.tsx')).text(),workflowUrl=[...source.matchAll(/from\s+["']([^"']+)["']/g)].find(row=>row[1].split('?')[0]==='/src/ml/engines/registry.ts')[1]
 const {imageWorkflow}=await import(workflowUrl),repo=imageWorkflow.repository,registry=imageWorkflow.registry
 await repo.refresh();assert(registry.list().length===0,'Heads eagerly loaded after reload');assert(repo.getSnapshot().length===state.existingRecordIds.length+1,'IndexedDB did not survive reload')
 void (location.hash='#/workspace/saved');await pause(50)
 const root=[...document.querySelectorAll('main')].find(main=>main.textContent.includes('Saved Models & Export'))
 const article=[...root.querySelectorAll('article')].find(item=>item.textContent.includes(state.recordId));const restore=[...article.querySelectorAll('button')].find(button=>button.textContent==='Restore & select');restore.click()
 for(let i=0;i<300&&!registry.list().length;i++)await pause(30)
 assert(registry.list().length===1,'Restore UI failed');const restored=registry.list()[0]
 assert(!registry.resolveDataset(restored.id),'Original test data invented');assert(registry.resolveMetadata(restored.id).evaluations.length===1,'History lost')
 void (location.hash='#/workspace/evaluation');await pause(50)
 assert([...document.querySelector('.evaluation-prototype').querySelectorAll('button')].find(button=>button.textContent==='Evaluate model').disabled,'Missing original test data not blocked')
 const file=new File([await(await fetch(state.fileURL)).blob()],'unseen-datalab-private-fixture.png',{type:'image/png'})
 const prediction=await imageWorkflow.predictImage(file,restored.id);console.log('PRIVACY_DATA_PHASE_STARTED')
 const difference=actual=>Math.max(...actual.map(row=>Math.abs(row.score-state.reference.find(item=>item.index===row.index).score)))
 assert(difference(prediction.scores)<=.001,'Reload prediction differs')
 await repo.delete(state.recordId);assert(registry.list().length===1,'Persistent deletion unloaded head');registry.clear()
 const blob=new Blob([Uint8Array.from(atob(state.archive),char=>char.charCodeAt(0))]),imported=await imageWorkflow.persistence.import(blob),head=await imageWorkflow.persistence.restore(imported.recordId)
 assert(registry.list().find(item=>item.id===head.id).origin.kind==='imported','Import origin incorrect');const after=await imageWorkflow.predictImage(file,head.id);assert(difference(after.scores)<=.001,'Imported prediction differs')
 const maxDifference=difference(after.scores)
 // Imported head through the actual Playground camera UI with a controlled local MediaStream.
 const canvas=document.createElement('canvas');canvas.width=32;canvas.height=32;const context=canvas.getContext('2d');context.fillStyle='#2abc84';context.fillRect(0,0,32,32)
 const getMedia=navigator.mediaDevices.getUserMedia;let stream,timer,frame=0
 const playground=document.querySelector('.inference-prototype'),wait=async check=>{for(let i=0;i<600;i++){if(check())return;await pause(30)}throw Error('Imported camera timed out '+playground.innerText)}
 try{navigator.mediaDevices.getUserMedia=async()=>{stream=canvas.captureStream(0);const track=stream.getVideoTracks()[0];timer=setInterval(()=>{if(track.readyState==='ended'){clearInterval(timer);return}context.fillStyle=frame++%2?'#2abc84':'#2abd84';context.fillRect(0,0,1,1);track.requestFrame()},100);return stream}
  void (location.hash='#/workspace/inference');await pause(100)
  const start=[...playground.querySelectorAll('button')].find(button=>button.textContent==='Start camera');assert(start&&!start.disabled,'Imported camera unavailable');start.click()
  await wait(()=>Number(playground.innerText.match(/(\d+) frames predicted/)?.[1])>=2)
  void (location.hash='#/workspace/saved');await wait(()=>playground.innerText.includes('Status stopped'))
  assert(stream.getTracks().every(track=>track.readyState==='ended'),'Imported camera navigation leaked track')
 }finally{navigator.mediaDevices.getUserMedia=getMedia;clearInterval(timer);stream?.getTracks().forEach(track=>track.stop())}
 registry.clear();assert(repo.getSnapshot().length===state.existingRecordIds.length+1,'Runtime unload deleted persistent model');await repo.delete(imported.recordId)
 const {benchmarkLedger}=await import('/src/ml/benchmark/benchmarkReport.ts');sessionStorage.removeItem('datalab-test-reference')
 return {reloadSurvived:true,lazyHeaders:true,restoredWithoutTraining:true,missingOriginalTestBlocked:true,historicalTrainingAndEvaluation:true,indexedDBReloadMaxDifference:difference(prediction.scores),zipImportMaxDifference:maxDifference,importedHeadCamera:'Synthetic stream prediction and navigation cleanup passed; physical camera untested',deletionAndUnloadSeparate:true,tensorsAfterUnload:(await import('/src/ml/runtime.ts')).getMemory().numTensors,measurements:benchmarkLedger.getSnapshot(),usage:await repo.usage()}
}
export async function browserDatasetBenchmark(train){
 const f=await train(true),source=await(await fetch('/src/features/benchmark-prototype/BenchmarkPrototype.tsx')).text(),url=[...source.matchAll(/from\s+["']([^"']+)["']/g)].find(row=>row[1].split('?')[0]==='/src/ml/engines/registry.ts')[1],{imageWorkflow}=await import(url)
 console.log('PRIVACY_DATA_PHASE_STARTED')
 const result=await imageWorkflow.benchmark.dataset(f.source,{scenario:'small',sourceKind:'synthetic',referenceDevice:'Headless Chromium / SwiftShader, not physical GPU',iterations:20,warmup:1})
 const registrySource=await(await fetch('/src/features/persistence-prototype/SavedModels.tsx')).text(),registryUrl=[...registrySource.matchAll(/from\s+["']([^"']+)["']/g)].find(row=>row[1].split('?')[0]==='/src/ml/training/modelRegistry.ts')[1],{modelRegistry}=await import(registryUrl)
 modelRegistry.clear();const tensors=(await import('/src/ml/runtime.ts')).getMemory().numTensors
 if(tensors!==f.baseline)throw Error('Dataset benchmark leaked tensors')
 if(result.preparation.coldProgress.cacheMisses!==90||result.preparation.warmProgress.cacheHits!==90)throw Error('Incorrect cache benchmark')
 return {...result,tensorsAfterUnload:tensors}
}
