// Genuine complete browser pipeline. The camera provider below is a synthetic local stream.
export async function browserEvaluationWorkflow(trainWorkflow){
  const assert=(condition,message)=>{if(!condition)throw Error(message)}
  const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  const wait=async(check,message,limit=120000)=>{const start=performance.now();while(performance.now()-start<limit){if(check())return;await pause(40)}throw Error(message)}
  const click=(root,text)=>{const destination={"My Projects":"projects","Project types":"engines","Dataset preparation":"workspace/dataset","Model training":"workspace/training","Model evaluation":"workspace/evaluation","ML foundation":"workspace/ml","Benchmark":"workspace/benchmark","Dataset Import":"workspace/dataset","Dataset Explorer":"workspace/explorer","Text Dataset Explorer":"workspace/explorer","Features & Target":"workspace/features","Features & Numerical Target":"workspace/features","Feature Selection":"workspace/features","Text & Target Selection":"workspace/features","Dataset Preparation":"workspace/preparation","Data Preparation":"workspace/preparation","Text Preprocessing":"workspace/preprocessing","Vocabulary & TF-IDF":"workspace/vocabulary","Training Studio":"workspace/training","Evaluation":"workspace/evaluation","Residual Analysis":"workspace/residuals","Error Analysis":"workspace/errors","Model Comparison":"workspace/comparison","Cluster Count Analysis":"workspace/count","Cluster Visualization":"workspace/visualization","Cluster Profiles":"workspace/profiles","Saved Models / Export":"workspace/saved"}[text]??(text==='Model Playground'?(document.querySelector('.tabular-studio,.regression-studio,.nlp-studio,.clustering-studio')?'workspace/playground':'workspace/inference'):undefined);if(destination){location.hash='#/'+destination;return}const button=[...root.querySelectorAll('button')].find(item=>item.textContent.replace(/[\u2197\u2192+]/g,'').trim()===text);assert(button&&!button.disabled,`Unavailable button ${text}`);button.click()}
  const set=(input,value)=>{Object.getOwnPropertyDescriptor(input instanceof HTMLSelectElement?HTMLSelectElement.prototype:HTMLInputElement.prototype,'value').set.call(input,value);input.dispatchEvent(new Event(input instanceof HTMLSelectElement?'change':'input',{bubbles:true}))}
  const setup=await trainWorkflow(true)
  console.log('PRIVACY_DATA_PHASE_STARTED')
  const source=await(await fetch('/src/features/evaluation-prototype/EvaluationPrototype.tsx')).text()
  const load=async(path)=>{const match=[...source.matchAll(/from\s+["']([^"']+)["']/g)].find(item=>item[1].split('?')[0]===path);assert(match,`No shared module ${path}`);return import(match[1])}
  const {evaluator}=await load('/src/ml/evaluation/evaluator.ts'),{evaluationRegistry}=await load('/src/ml/evaluation/evaluationRegistry.ts'),{modelRegistry}=await load('/src/ml/training/modelRegistry.ts')
  const inferenceSource=await(await fetch('/src/features/inference-prototype/InferencePrototype.tsx')).text()+'\n'+await(await fetch('/src/ml/engines/image-classification/engine.ts')).text()
  const loadInference=async(path)=>{const match=[...inferenceSource.matchAll(/from\s+["']([^"']+)["']/g)].find(item=>item[1].split('?')[0]===path);assert(match,`No inference module ${path}`);return import(match[1])}
  const {predictor}=await loadInference('/src/ml/inference/predictor.ts')
  const {getMemory}=await import('/src/ml/runtime.ts')
  async function digestHead(id){const lease=modelRegistry.acquire(id);try{const hashes=[];for(const weight of lease.model.getWeights()){const values=await weight.data();hashes.push(Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',values.buffer.slice(values.byteOffset,values.byteOffset+values.byteLength))),value=>value.toString(16).padStart(2,'0')).join(''))}return hashes.join(':')}finally{lease.release()}}
  const modelId=setup.models[0],beforeWeights=await digestHead(modelId),baseline=getMemory().numTensors
  const nav=document.querySelector('.prototype-nav')
  click(nav,'Model evaluation');await pause(50)
  const evaluation=document.querySelector('.evaluation-prototype')
  set(evaluation.querySelector('[aria-label="Trained model"]'),modelId);await pause(40)
  click(evaluation,'Evaluate model')
  await wait(()=>evaluationRegistry.list().some(item=>item.modelId===modelId),'Evaluation timed out')
  const result=evaluationRegistry.list().find(item=>item.modelId===modelId)
  assert(result.report.metrics.total===setup.prepared.partitions.test.sampleCount,'Wrong original test count')
  assert(result.matrix.counts.flat().reduce((sum,value)=>sum+value,0)===result.report.metrics.total,'Matrix does not cover test samples')
  assert(result.predictions.every(item=>setup.prepared.snapshot.split.assignments.test.includes(item.sampleId)),'Evaluated different snapshot')
  assert(result.errors.every(item=>item.actual!==item.predicted),'Error records incorrect')
  assert(evaluation.querySelector('[aria-label="Classification report"]'),'Report missing')
  const matrixButton=evaluation.querySelector('button[aria-label^="Actual "]');matrixButton.click();await pause(40)
  assert(evaluation.querySelector('[aria-label="Evaluation actual class"]').value==='0'&&evaluation.querySelector('[aria-label="Evaluation predicted class"]').value==='0','Confusion-cell drilldown failed')
  const repeat=await evaluator.evaluate(modelId);assert(repeat.id===result.id,'Repeated evaluation was not reused')
  const exploratory=await evaluator.evaluate(setup.models[1]);assert(exploratory.mode==='exploratory','Multiple-model test reuse not labeled exploratory')
  assert(await digestHead(modelId)===beforeWeights,'Evaluation modified head weights')
  assert(getMemory().numTensors===baseline,'Evaluation tensor leak')
  click(nav,'Model Playground');await pause(40)
  const playground=document.querySelector('.inference-prototype')
  set(playground.querySelector('[aria-label="Trained model"]'),modelId);await pause(80)
  const canvas=document.createElement('canvas');canvas.width=48;canvas.height=40;const context=canvas.getContext('2d');context.fillStyle='#2abc84';context.fillRect(0,0,48,40);context.fillStyle='white';context.fillRect(10,7,14,8)
  const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png')),file=new File([png],'unseen-datalab-private-fixture.png',{type:'image/png'})
  const transfer=new DataTransfer();transfer.items.add(file);playground.querySelector('.drop-area').dispatchEvent(new DragEvent('drop',{bubbles:true,dataTransfer:transfer}));await pause(150)
  click(playground,'Predict image');await wait(()=>playground.innerText.includes('Prediction available'),'Image prediction missing')
  assert(playground.querySelectorAll('.score-list li').length===3,'Frozen class scores missing')
  const firstUi=playground.querySelector('.score-list').innerText
  const topScore=playground.querySelector('.score-list meter').value
  set(playground.querySelector('[aria-label="Abstention threshold"]'),'1');await pause(40)
  assert(topScore>=1?!playground.innerText.includes('Decision: Uncertain'):playground.innerText.includes('Decision: Uncertain'),'Threshold decision does not match the recorded top score')
  set(playground.querySelector('[aria-label="Abstention threshold"]'),'0');await pause(40)
  assert(!playground.innerText.includes('Decision: Uncertain'),'Zero threshold did not accept')
  assert(playground.querySelector('.score-list').innerText===firstUi,'Threshold recomputed or altered stored scores')
  const formats=[]
  for(const mime of ['image/jpeg','image/png','image/webp']){
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,mime));const output=await predictor.predict(new File([blob],`unseen-private-${mime.split('/')[1]}`,{type:mime}),modelId)
    assert(output.scores.every(item=>Number.isFinite(item.score)),'Nonfinite score');assert(output.top1.name===modelRegistry.list().find(item=>item.id===modelId).mapping[output.top1.index].name,'Wrong class decoding');formats.push(output)
  }
  for(let i=0;i<10;i++)await predictor.predict(file,modelId)
  assert(getMemory().numTensors===baseline,'Repeated inference tensor leak')
  click(playground,'Benchmark image (1 warm-up + 5 measured)');await wait(()=>playground.innerText.includes('5 measured predictions'),'Benchmark timed out')
  const {benchmarkImage}=await loadInference('/src/ml/inference/inferenceBenchmark.ts')
  const benchmark=await benchmarkImage(file,modelId,5,1,predictor)
  set(playground.querySelector('[aria-label="Trained model"]'),setup.models[1]);await pause(100)
  const switched=await predictor.predict(file,setup.models[1]);assert(switched.modelId===setup.models[1],'Model switch failed')
  const nativeMedia=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices),streams=[]
  try{
    navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Controlled permission denial','NotAllowedError')}
    click(playground,'Start camera');await wait(()=>playground.innerText.includes('NotAllowedError'),'Permission error not shown')
    navigator.mediaDevices.getUserMedia=async constraints=>{
      assert(constraints.audio===false,'Unnecessary audio requested');const stream=canvas.captureStream(0),track=stream.getVideoTracks()[0]
      let frame=0
      const frames=setInterval(()=>{if(track.readyState==='ended')clearInterval(frames);else{context.fillStyle=frame++%2?'#2abc84':'#2abd84';context.fillRect(0,0,1,1);track.requestFrame()}},100)
      streams.push(stream);return stream
    }
    click(playground,'Start camera');await wait(()=>playground.innerText.includes('Status running')&&Number(playground.innerText.match(/(\d+) frames predicted/)?.[1])>=2,'Synthetic camera inference did not run')
    click(playground,'Stop camera');await wait(()=>playground.innerText.includes('Status stopped'),'Camera stop did not complete')
    assert(streams.at(-1).getTracks().every(track=>track.readyState==='ended'),'Camera tracks not stopped')
    click(playground,'Start camera');await wait(()=>playground.innerText.includes('Status running'),'Camera restart failed')
    set(playground.querySelector('[aria-label="Trained model"]'),modelId);await wait(()=>playground.innerText.includes('Status stopped'),'Model switch did not stop camera')
    assert(streams.at(-1).getTracks().every(track=>track.readyState==='ended'),'Model switch leaked camera track')
    click(playground,'Start camera');await wait(()=>playground.innerText.includes('Status running'),'Navigation camera failed')
    click(nav,'Model evaluation');await wait(()=>playground.innerText.includes('Status stopped'),'Navigation did not stop camera')
    assert(streams.at(-1).getTracks().every(track=>track.readyState==='ended'),'Navigation leaked camera track')
  }finally{navigator.mediaDevices.getUserMedia=nativeMedia;streams.forEach(stream=>stream.getTracks().forEach(track=>track.stop()))}
  await pause(100)
  assert(getMemory().numTensors===baseline,'Camera cleanup leaked tensors')
  assert(await digestHead(modelId)===beforeWeights,'Inference modified head weights')
  const backboneHashes=[]
  for(const tensor of Object.values(setup.backbone.model.weights).flat()){const values=await tensor.data();backboneHashes.push(Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',values.buffer.slice(values.byteOffset,values.byteOffset+values.byteLength))),value=>value.toString(16).padStart(2,'0')).join(''))}
  assert(JSON.stringify(backboneHashes)===setup.backboneChecksum,'Backbone weights changed')
  const saved=JSON.stringify(result)
  modelRegistry.remove(modelId);modelRegistry.remove(setup.models[1])
  assert(JSON.stringify(result)===saved,'Disposal changed historical evaluation')
  assert(getMemory().numTensors===setup.baseline,'Final registry disposal did not return to MobileNet baseline')
  return {environment:'Headless Chrome / SwiftShader software WebGL; synthetic images, actual pretrained features and real training; synthetic canvas camera, no physical camera',testAccuracy:result.report.metrics.accuracy,testLoss:result.report.metrics.loss,classificationReport:result.report.metrics.perClass,macroF1:result.report.metrics.macroF1,weightedF1:result.report.metrics.weightedF1,confusionMatrix:result.matrix.counts,errors:result.errors,mode:result.mode,secondMode:exploratory.mode,evaluationMs:result.durationMs,headTiming:result.headTiming,prediction:formats.map(item=>({top1:item.top1,scores:item.scores,timing:item.timing})),benchmark,tensorsWithTwoModels:baseline,tensorsAfterDisposal:getMemory().numTensors,headWeightsUnchanged:true,backboneWeightsUnchanged:true,camera:'Controlled denial + real synthetic MediaStream predictions, stop, model switch and navigation cleanup passed',cameraSessions:streams.length,historyRecords:evaluationRegistry.list().length}
}
