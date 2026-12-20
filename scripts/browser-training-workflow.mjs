// Serialized into the local browser page by browser-smoke.mjs --training.
export async function browserTrainingWorkflow(keepModels=false) {
  const assert=(condition,message)=>{if(!condition)throw Error(message)}
  const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  const wait=async(check,message,limit=120000)=>{const start=performance.now();while(performance.now()-start<limit){if(check())return;await pause(30)}throw Error(message)}
  const set=(input,value)=>{Object.getOwnPropertyDescriptor(input instanceof HTMLSelectElement?HTMLSelectElement.prototype:HTMLInputElement.prototype,'value').set.call(input,value);input.dispatchEvent(new Event(input instanceof HTMLSelectElement?'change':'input',{bubbles:true}))}
  const click=(root,text)=>{const button=[...root.querySelectorAll('button')].find(item=>item.textContent.replace(/[\u2197\u2192+]/g,'').trim()===text);assert(button&&!button.disabled,`Unavailable button ${text}`);button.click()}
  const selector=document.querySelector('.project-type-prototype')
  if(selector){assert(selector.querySelectorAll('[data-task]').length===5,'Project types missing');assert(selector.querySelectorAll('[data-task] button:disabled').length===0,'Planned engines became available');click(selector,'Open existing workflow');await pause(30)}
  location.hash='#/workspace/dataset';await pause(100)
  // Resolve the same transformed import URLs as React, including Vite HMR stamps.
  // An unstamped dynamic import can otherwise instantiate a second singleton.
  const componentSource=await(await fetch('/src/features/training-studio/ImageTrainingStudio.tsx')).text()
  const serviceUrl=(path)=>{
    const match=[...componentSource.matchAll(/from\s+["']([^"']+)["']/g)].find(item=>item[1].split('?')[0]===path)
    assert(match,`Cannot locate shared service ${path}`);return match[1]
  }
  const {trainingEngine}=await import(serviceUrl('/src/ml/training/trainer.ts'))
  const {imageWorkflow}=await import(serviceUrl('/src/ml/engines/registry.ts'))
  const {projectWorkspace}=await import(serviceUrl('/src/projects/workspace.ts'))
  assert(imageWorkflow.trainer===trainingEngine,'Training workflow bypassed registered engine')
  const {preparedDatasetSession}=await import(serviceUrl('/src/ml/dataset/session.ts'))
  const {loadBackbone}=await import('/src/ml/backbone.ts')
  const {getMemory,getRuntimeState}=await import('/src/ml/runtime.ts')
  const backbone=await loadBackbone()
  // Test-only inspection of the installed MobileNet wrapper's GraphModel weights.
  async function checksumBackbone(){
    const result=[]
    for(const tensor of Object.values(backbone.model.weights).flat()){
      const values=await tensor.data()
      const digest=await crypto.subtle.digest('SHA-256',values.buffer.slice(values.byteOffset,values.byteOffset+values.byteLength))
      result.push(Array.from(new Uint8Array(digest),value=>value.toString(16).padStart(2,'0')).join(''))
    }
    return JSON.stringify(result)
  }
  const checksum=await checksumBackbone(),baseline=getMemory().numTensors
  const dataset=document.querySelector('.dataset-prototype');location.hash='#/workspace/features';await pause(100)
  for(const name of ['Training fixture A','Training fixture B','Training fixture C']){
    set(dataset.querySelector('section form input'),name);await pause(30);dataset.querySelector('section form').requestSubmit();await pause(30)
  }
  location.hash='#/workspace/dataset';await pause(100)
  const canvas=document.createElement('canvas');canvas.width=32;canvas.height=32
  const context=canvas.getContext('2d')
  for(let c=0;c<3;c++){
    const target=dataset.querySelector('section:nth-of-type(2) select');set(target,target.options[c+1].value);await pause(30)
    const transfer=new DataTransfer()
    for(let i=0;i<30;i++){
      const color=[20,20,20];color[c]=150+i*3
      context.fillStyle=`rgb(${color.join(',')})`;context.fillRect(0,0,32,32)
      context.fillStyle='white';context.fillRect(i%24,(i*3)%24,3+c,3)
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
      transfer.items.add(new File([blob],`training-${c}-${i}.png`,{type:'image/png'}))
    }
    dataset.querySelector('.drop-area').dispatchEvent(new DragEvent('drop',{bubbles:true,dataTransfer:transfer}))
    await wait(()=>dataset.innerText.includes('Import finished') && preparedDatasetSession.getSnapshot().samples.length===(c+1)*30,'Import did not complete')
    await wait(()=>!dataset.querySelector('fieldset').disabled,'Import controls remained locked')
  }
  await wait(()=>!dataset.querySelector('fieldset').disabled,'Import operation did not release dataset controls')
  location.hash='#/workspace/preparation';await pause(100)
  click(dataset,'Generate split');await pause(50)
  await wait(()=>dataset.innerText.includes('Leakage validation: Passed'),'Unsafe split')
  assert(dataset.innerText.includes('Leakage validation: Passed'),'Unsafe split')
  click(dataset,'Prepare dataset')
  await wait(()=>!!preparedDatasetSession.getSnapshot().prepared && !preparedDatasetSession.getSnapshot().busy,'Real feature preparation timed out',240000)
  const source=preparedDatasetSession.getSnapshot(),prepared=source.prepared
  console.log('Training workflow: shared prepared dataset available')
  assert(prepared.snapshot.embeddingDimension===1280,'Unexpected measured MobileNet dimensions')
  assert(getMemory().numTensors===baseline,'Preparation tensor leak')
  let testAccesses=0
  if(!keepModels)preparedDatasetSession.publish({...source,prepared:{...prepared,partitions:{train:prepared.partitions.train,validation:prepared.partitions.validation,get test(){testAccesses++;throw Error('Training read reserved test partition')}}}})
  location.hash='#/workspace/training';await pause(100)
  const training=document.querySelector('.training-prototype');training.querySelector('[aria-label="Advanced training mode"]').click();await pause(50)
  assert(training.innerText.includes('Ready. The prepared data'),'Prepared data was not shared with training')
  const setConfig=async(epochs,batch,rate)=>{
    set(training.querySelector('[aria-label="Epochs"]'),String(epochs));await pause(30)
    set(training.querySelector('[aria-label="Batch size"]'),String(batch));await pause(30)
    set(training.querySelector('[aria-label="Learning rate"]'),String(rate));await pause(30)
  }
  await setConfig(5,16,.003)
  click(training,'Start training')
  console.log('Training workflow: first run started')
  await wait(()=>trainingEngine.runs.getSnapshot().at(-1)?.status==='completed','First training failed or timed out')
  if(projectWorkspace.getSnapshot().opened)await projectWorkspace.flush()
  const first=trainingEngine.runs.getSnapshot().at(-1)
  assert(first.history.length===5,'Missing actual epoch metrics')
  assert(imageWorkflow.experimentHistory.getSnapshot().some(run=>run.id===first.id&&run.task==='image-classification'&&run.algorithmId==='mobilenet-v2-dense'&&run.history.length===5),'Shared experiment tracking missing actual run')
  assert(first.checkpoint.restored,'Best weights not restored')
  assert(first.architecture.trainableParameters===164355,'Incorrect parameter count')
  assert(first.selectedMetrics.validationLoss===Math.min(...first.history.map(m=>m.validationLoss)),'Not minimum validation checkpoint')
  assert(training.querySelectorAll('svg').length===2,'Live metric curves missing')
  assert([...training.querySelectorAll('section')].find(section=>section.querySelector('h2')?.textContent.includes('Actual epoch metrics')).querySelector('tbody').children.length===5,'Epoch table missing')
  assert(getMemory().numTensors===baseline+4,'Unaccounted tensors after retained first model')
  await setConfig(5,32,.001)
  click(training,'Start training')
  await wait(()=>trainingEngine.runs.getSnapshot().filter(run=>run.status==='completed').length===2,'Second run failed')
  if(projectWorkspace.getSnapshot().opened)await projectWorkspace.flush()
  const second=trainingEngine.runs.getSnapshot().at(-1)
  assert(first.id!==second.id && first.modelId!==second.modelId,'Runs overwrote each other')
  assert(trainingEngine.registry.list().length===2,'Previous model lost')
  assert(getMemory().numTensors===baseline+8,'Unaccounted tensors after two retained models')
  if(keepModels)return {baseline,models:[first.modelId,second.modelId],backbone,backboneChecksum:checksum,prepared,source,first,second}
  await setConfig(30,8,.001)
  click(training,'Start training')
  await wait(()=>trainingEngine.isActive && trainingEngine.runs.getSnapshot().at(-1).status==='training','Cancellation run did not start')
  click(training,'Cancel training')
  await wait(()=>trainingEngine.runs.getSnapshot().at(-1)?.status==='cancelled','Cancellation failed')
  const cancelled=trainingEngine.runs.getSnapshot().at(-1)
  assert(trainingEngine.registry.list().length===2,'Cancellation changed successful model retention')
  assert(getMemory().numTensors===baseline+8,'Cancellation leaked temporary tensors')
  for(let i=0;i<2;i++){
    click(training,'Remove model');await pause(30);click(training,'Confirm removal');await pause(30)
  }
  assert(trainingEngine.registry.list().length===0,'Explicit model removal failed')
  assert(getMemory().numTensors===baseline,'Explicit disposal did not return to MobileNet baseline')
  assert(await checksumBackbone()===checksum,'MobileNet weights changed during head training')
  location.hash='#/workspace/dataset';await pause(100)
  const classInput=dataset.querySelector('section:first-of-type form:nth-of-type(2) input')
  set(classInput,'Renamed after training');await pause(30);classInput.closest('form').requestSubmit();await pause(50)
  location.hash='#/workspace/training';await pause(100)
  const startButton=[...training.querySelectorAll('button')].find(button=>button.textContent==='Start training')
  assert(startButton.disabled && training.innerText.includes('outdated'),'Outdated preparation was not blocked')
  assert(first.snapshot.mapping[0].name==='Training fixture A','Historical class mapping changed')
  assert(testAccesses===0,'Reserved test data accessed')
  return {backend:getRuntimeState().backend,fixture:'90 synthetic PNGs, genuine MobileNet features; not a real-photo accuracy benchmark',preparationMs:prepared.durationMs,inputDimension:prepared.snapshot.embeddingDimension,parameters:first.architecture.trainableParameters,trainShape:[prepared.partitions.train.sampleCount,1280],validationShape:[prepared.partitions.validation.sampleCount,1280],firstRun:{durationMs:first.durationMs,history:first.history,checkpoint:first.checkpoint,memory:first.memory,warnings:first.warnings},secondRun:{durationMs:second.durationMs,checkpoint:second.checkpoint,memory:second.memory},cancelled:cancelled.status,memoryAfterCancellation:cancelled.memory,baseline,tensorsAfterRemoval:getMemory().numTensors,backboneWeightsUnchanged:true,reservedTestAccesses:testAccesses,historicalMappingPreserved:true,outdatedBlocked:true}
}
