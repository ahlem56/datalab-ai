import {browserRedesign,browserRedesignAfter} from './browser-redesign.mjs'
import {browserPlayground,browserPlaygroundAfter} from './browser-playground.mjs'
import {browserEvaluationStudio,browserEvaluationStudioAfter} from './browser-evaluation-studio.mjs'
import {browserTrainingStudio,browserTrainingStudioAfter} from './browser-training-studio.mjs'
import {browserDatasetStudio,browserDatasetStudioAfter} from './browser-dataset-studio.mjs'
import {browserPlatformBefore,browserPlatformAfter} from './browser-platform-workflow.mjs'
import {browserClusteringProduction} from './browser-clustering-production.mjs'
import {browserClusteringBenchmark} from './browser-clustering-benchmark.mjs'
import {browserClusteringRecovery} from './browser-clustering-recovery.mjs'
import {browserClusteringBefore,browserClusteringAfter} from './browser-clustering-workflow.mjs'
import {clusteringCSV} from './clustering-fixtures.mjs'
import {browserNLPProduction} from './browser-nlp-production.mjs'
import {browserNLPRecovery} from './browser-nlp-recovery.mjs'
import {browserNLPBenchmark} from './browser-nlp-benchmark.mjs'
import {browserNLPBefore,browserNLPAfter} from './browser-nlp-workflow.mjs'
import {textCSV} from './nlp-fixtures.mjs'
import {browserRegressionRecovery} from './browser-regression-recovery.mjs'
import {browserRegressionProduction} from './browser-regression-production.mjs'
import {browserRegressionBenchmark} from './browser-regression-benchmark.mjs'
import {browserRegressionBefore,browserRegressionAfter} from './browser-regression-workflow.mjs'
import {linearCSV} from './regression-fixtures.mjs'
import {browserTabularProduction} from './browser-tabular-production.mjs'
import {browserTabularBenchmark} from './browser-tabular-benchmark.mjs'
import {browserTabularRecovery} from './browser-tabular-recovery.mjs'
import {browserTabularBeforeReload,browserTabularAfterReload} from './browser-tabular-workflow.mjs'
import {mixedCSV,benchmarkCSV} from './tabular-fixtures.mjs'
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, readFile, access, rm } from 'node:fs/promises'
import { join, resolve, sep } from 'node:path'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { browserTrainingWorkflow } from './browser-training-workflow.mjs'
import { browserEvaluationWorkflow } from './browser-evaluation-workflow.mjs'
import { browserPersistenceBeforeReload,browserPersistenceAfterReload,browserDatasetBenchmark } from './browser-persistence-workflow.mjs'
import { browserStartupBenchmark } from './browser-startup-workflow.mjs'
import { browserArchitectureBeforeReload,browserArchitectureAfterReload } from './browser-architecture-workflow.mjs'
import { browserProjectsBeforeReload,browserProjectsAfterReload } from './browser-projects-workflow.mjs'
import { createServer } from 'node:http'
import { unzipSync } from 'fflate'
import { writeFile } from 'node:fs/promises'

// Optional local Chrome/Edge harness, using the browser's native DevTools protocol.
// Run Vite first. Set DATALAB_BROWSER / DATALAB_URL to override Windows defaults.
const candidates=[process.env.DATALAB_BROWSER,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].filter(Boolean)
let executable
for(const candidate of candidates) { try { await access(candidate);executable=candidate;break } catch { /* Next browser. */ } }
if(!executable) throw Error('No local Chromium browser found. Set DATALAB_BROWSER.')
await mkdir(join(process.cwd(),'node_modules/.tmp'),{recursive:true})
const profile=await mkdtemp(join(process.cwd(),'node_modules/.tmp/dataset-browser-'))
const landingMode=process.argv.includes('--landing')
const redesignMode=process.argv.includes('--redesign')
const playgroundMode=process.argv.includes('--playground')
const evaluationStudioMode=process.argv.includes('--evaluation-studio')
const trainingStudioMode=process.argv.includes('--training-studio')
const datasetStudioMode=process.argv.includes('--dataset-studio')
const datasetStudioFixtures=[{task:'tabular-classification',selector:'.tabular-studio',csv:mixedCSV(),target:'churn',features:['age','income','plan','active'],prepare:'Generate partitions & prepare',train:'Train tabular model'},{task:'regression',selector:'.regression-studio',csv:linearCSV(),target:'target',features:['x1','x2'],prepare:'Prepare regression dataset',train:'Train regression model'},{task:'text-classification',selector:'.nlp-studio',csv:textCSV(),features:['text'],prepare:'Prepare text dataset',train:'Train text model'},{task:'clustering',selector:'.clustering-studio',csv:clusteringCSV(),features:['x','y'],prepare:'Prepare clustering dataset',train:'Train K-Means'}]
const platformMode=process.argv.includes('--platform')
const clusteringProductionMode=process.argv.includes('--clustering-production')
const clusteringBenchmarkMode=process.argv.includes('--clustering-benchmark')
const clusteringMode=process.argv.includes('--clustering')
const clusteringFixtures=[{name:'Separated Blobs',csv:clusteringCSV(),features:['x','y']},{name:'Controlled Customers',csv:clusteringCSV(150,{customers:true,mixed:true}),features:['age','income','spending','plan']},{name:'Held-out Blobs',csv:clusteringCSV(),features:['x','y'],heldout:true},{name:'Public Iris',csv:await readFile('scripts/fixtures/iris.csv','utf8'),features:['sepal_length','sepal_width','petal_length','petal_width']}]
const nlpProductionMode=process.argv.includes('--nlp-production')
const nlpBenchmarkMode=process.argv.includes('--nlp-benchmark')
const nlpMode=process.argv.includes('--nlp')
const nlpFixtures=[{name:'Controlled Spam',csv:textCSV(),input:'win free cash prize urgent',label:'spam'},{name:'Controlled Sentiment',csv:textCSV(150,{sentiment:true,multilingual:true}),input:'excellent wonderful good purchase',label:'positive'},{name:'Controlled Multiclass',csv:textCSV(150,{multiclass:true}),input:'computer software code chip',label:'technology'}]
const regressionProductionMode=process.argv.includes('--regression-production')
const regressionBenchmarkMode=process.argv.includes('--regression-benchmark')
const regressionMode=process.argv.includes('--regression')
const regressionFixtures=[{name:'Exact Linear',csv:linearCSV()},{name:'Correlated Linear',csv:linearCSV(150,{correlated:true})},{name:'Nonlinear Mixed',csv:linearCSV(150,{nonlinear:true,mixed:true}),mixed:true}]
const tabularProductionMode=process.argv.includes('--tabular-production')
const tabularBenchmarkMode=process.argv.includes('--tabular-benchmark')
const tabularMode=process.argv.includes('--tabular')
const tabularIris=(tabularMode||tabularProductionMode)?await readFile('scripts/fixtures/iris.csv','utf8'):''
const architectureMode=process.argv.includes('--architecture')
const projectsMode=process.argv.includes('--projects')
const uiMode=process.argv.includes('--ui'), cpuMode=process.argv.includes('--cpu'), trainingMode=process.argv.includes('--training'),evaluationMode=process.argv.includes('--evaluation'),persistenceMode=process.argv.includes('--persistence')||architectureMode,datasetBenchmarkMode=process.argv.includes('--benchmark'),startupMode=process.argv.includes('--startup')
const browser=spawn(executable,['--headless=new','--no-first-run','--no-default-browser-check',...(projectsMode?['--disable-popup-blocking']:[]),'--remote-debugging-port=0',`--user-data-dir=${profile}`,...(cpuMode?['--disable-webgl']:['--use-angle=swiftshader','--enable-unsafe-swiftshader']),'about:blank'],{windowsHide:true,stdio:'ignore'})
console.log('Launching browser',browser.pid)
browser.on('error',error=>console.error('Browser launch error',error))
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
let ws,standaloneServer,completed=false
try {
 let port
 for(let attempt=0;attempt<300;attempt++) {
  try { port=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break } catch { await pause(100) }
 }
 if(!port) throw Error(`Browser debugging did not start (exit ${browser.exitCode}).`)
 console.log('Connecting to debugging port',port)
 const targets=await(await fetch(`http://127.0.0.1:${port}/json`,{signal:AbortSignal.timeout(5000)})).json()
 ws=new WebSocket(targets.find(target=>target.type==='page').webSocketDebuggerUrl)
 await once(ws,'open')
 let sequence=0
 const requests=new Map()
 ws.addEventListener('close',()=>{for(const pending of requests.values())pending({error:{message:'Browser connection closed'}});requests.clear()})
 const writes=[]
 const sourceRequests=[]
 const payloads=[],destinations=new Set(),externalAfterReady=[]
 let privacyDataPhase=false
 let networkRequests=0
 ws.addEventListener('message',event=>{
  const message=JSON.parse(event.data)
  if(message.id) { requests.get(message.id)?.(message);requests.delete(message.id) }
  if(uiMode&&message.method==='Page.javascriptDialogOpening'&&message.params.message.startsWith('Delete this class?'))void send('Page.handleJavaScriptDialog',{accept:true})
  if(message.method==='Runtime.consoleAPICalled') {const value=message.params.args.map(arg=>arg.value ?? arg.description).join(' ');if(value.includes('PUBLIC_DEPENDENCY_PHASE_STARTED'))privacyDataPhase=false;if(value.includes('PRIVACY_DATA_PHASE_STARTED'))privacyDataPhase=true;console.log('Browser:',value)}
  if(message.method==='Network.requestWillBeSent') {
   networkRequests++;if(new URL(message.params.request.url).pathname.startsWith('/src/'))sourceRequests.push(message.params.request.url)
   const request=message.params.request,url=new URL(request.url)
   if(['http:','https:'].includes(url.protocol)){
    destinations.add(url.hostname)
    if(request.hasPostData||request.postData)payloads.push({host:url.hostname,bytes:request.postData?.length ?? 0})
    if(privacyDataPhase&&!['127.0.0.1','localhost'].includes(url.hostname))externalAfterReady.push(url.hostname)
    if(request.url.includes('unseen-datalab-private-fixture')||request.url.includes('data:image')||request.url.includes('base64,'))payloads.push({host:url.hostname,unexpectedImageUrl:true})
   }
   if(!['GET','OPTIONS'].includes(message.params.request.method)) writes.push(message.params.request.method)
  }
 })
 const send=(method,params={})=>new Promise((resolve,reject)=>{
  const id=++sequence
  const timeout=setTimeout(()=>{requests.delete(id);reject(Error(`${method} timed out`))},600000)
  requests.set(id,message=>{clearTimeout(timeout);if(message.error) reject(Error(JSON.stringify(message.error)));else resolve(message.result)})
  ws.send(JSON.stringify({id,method,params}))
 })
 await send('Runtime.enable')
 await send('Page.enable')
 await send('Network.enable')
 if(cpuMode) await send('Page.addScriptToEvaluateOnNewDocument',{source:`{
   globalThis.__datasetContextOverride=true;
   const original=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...args){
     if(['webgl','webgl2','experimental-webgl'].includes(type))return null;
     return original.call(this,type,...args);
   };
   if(typeof OffscreenCanvas!=='undefined'){
     const offscreen=OffscreenCanvas.prototype.getContext;
     OffscreenCanvas.prototype.getContext=function(type,...args){
       if(['webgl','webgl2','experimental-webgl'].includes(type))return null;
       return offscreen.call(this,type,...args);
     };
   }
 }`,runImmediately:true})
 if(uiMode) {
  await send('Network.setCacheDisabled',{cacheDisabled:true})
  await send('Network.setBlockedURLs',{urls:['*tfhub.dev*','*kaggle.com*','*storage.googleapis.com*']})
 }
 let legacyFixture,legacyFixtureArchive
 if(architectureMode){
  legacyFixture=JSON.parse(await readFile(join(process.cwd(),'scripts/fixtures/phase1e-record.json'),'utf8'))
  legacyFixtureArchive=Buffer.from(await readFile(join(process.cwd(),'scripts/fixtures/phase1e-head.zip'))).toString('base64')
  const seed=`(()=>{if(!['127.0.0.1','localhost'].includes(location.hostname)||sessionStorage.getItem('phase1f-seeded'))return;window.__legacyDatabaseSeed=new Promise((resolve,reject)=>{const fixture=${JSON.stringify(legacyFixture)},request=indexedDB.open('datalab-ai-models',10);request.onupgradeneeded=()=>{const db=request.result,models=db.createObjectStore('models',{keyPath:'id'});for(const key of ['name','createdAt','source'])models.createIndex(key,key);db.createObjectStore('weights',{keyPath:'id'})};request.onerror=()=>reject(request.error);request.onsuccess=()=>{const db=request.result,tx=db.transaction(['models','weights'],'readwrite');tx.objectStore('models').put(fixture.record);tx.objectStore('weights').put({id:fixture.record.id,data:Uint8Array.from(atob(fixture.weightsBase64),c=>c.charCodeAt(0)).buffer});tx.oncomplete=()=>{sessionStorage.setItem('phase1f-seeded','true');db.close();resolve(true)};tx.onerror=()=>{db.close();reject(tx.error)}}})})()`
  await send('Page.addScriptToEvaluateOnNewDocument',{source:seed})
 }
 if(evaluationStudioMode||tabularProductionMode||regressionProductionMode||nlpProductionMode||clusteringProductionMode||clusteringMode){await mkdir(join(profile,'downloads'));await send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:join(profile,'downloads')})}
 await send('Page.navigate',{url:process.env.DATALAB_URL ?? (tabularProductionMode||regressionProductionMode||nlpProductionMode||clusteringProductionMode?'http://127.0.0.1:5174/':'http://127.0.0.1:5173/')})
 for(let i=0;i<100;i++) {
  const result=await send('Runtime.evaluate',{expression:landingMode?"!!document.querySelector('.product-showcase')":"!!document.querySelector('.dataset-prototype') && !document.querySelector('.project-status[aria-busy=true]')",returnByValue:true})
  if(result.result.value===true) break
  await pause(200)
 }
 if(uiMode||process.argv.length===2){await send('Runtime.evaluate',{expression:"location.hash='#/workspace/dataset'"});for(let i=0;i<100;i++){const ready=await send('Runtime.evaluate',{returnByValue:true,expression:"!!document.querySelector('.dataset-prototype')"});if(ready.result.value)break;await pause(100)}}
 if(platformMode)await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
 const evaluation=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:landingMode ? 'true' : redesignMode ? `(${browserRedesign.toString()})(${JSON.stringify(datasetStudioFixtures)})` : playgroundMode ? `(${browserPlayground.toString()})(${JSON.stringify(datasetStudioFixtures)},${browserTrainingWorkflow.toString()})` : evaluationStudioMode ? `(${browserEvaluationStudio.toString()})(${JSON.stringify(datasetStudioFixtures)},${browserTrainingWorkflow.toString()})` : trainingStudioMode ? `(${browserTrainingStudio.toString()})(${JSON.stringify(datasetStudioFixtures)},${browserTrainingWorkflow.toString()})` : datasetStudioMode ? `(${browserDatasetStudio.toString()})(${JSON.stringify(datasetStudioFixtures)})` : platformMode ? `(${browserPlatformBefore.toString()})()` : clusteringProductionMode ? `(${browserClusteringProduction.toString()})(${JSON.stringify(clusteringCSV())})` : clusteringBenchmarkMode ? `(${browserClusteringBenchmark.toString()})(${clusteringCSV.toString()})` : clusteringMode ? `(${browserClusteringBefore.toString()})(${JSON.stringify(clusteringFixtures)})` : nlpProductionMode ? `(${browserNLPProduction.toString()})(${JSON.stringify(textCSV())})` : nlpBenchmarkMode ? `(${browserNLPBenchmark.toString()})(${textCSV.toString()})` : nlpMode ? `(${browserNLPBefore.toString()})(${JSON.stringify(nlpFixtures)})` : regressionProductionMode ? `(${browserRegressionProduction.toString()})(${JSON.stringify(linearCSV())})` : regressionBenchmarkMode ? `(${browserRegressionBenchmark.toString()})(${linearCSV.toString()})` : regressionMode ? `(${browserRegressionBefore.toString()})(${JSON.stringify(regressionFixtures)})` : tabularProductionMode ? `(${browserTabularProduction.toString()})(${JSON.stringify(tabularIris)})` : tabularBenchmarkMode ? `(${browserTabularBenchmark.toString()})(${benchmarkCSV.toString()})` : tabularMode ? `(${browserTabularBeforeReload.toString()})(${JSON.stringify(tabularIris)},${JSON.stringify(mixedCSV())})` : projectsMode ? `(${browserProjectsBeforeReload.toString()})(${browserTrainingWorkflow.toString()})` : architectureMode ? `(${browserArchitectureBeforeReload.toString()})(${browserTrainingWorkflow.toString()},${browserPersistenceBeforeReload.toString()},${JSON.stringify(legacyFixture)},${JSON.stringify(legacyFixtureArchive)})` : startupMode ? `(${browserStartupBenchmark.toString()})()` : datasetBenchmarkMode ? `(${browserDatasetBenchmark.toString()})(${browserTrainingWorkflow.toString()})` : persistenceMode ? `(${browserPersistenceBeforeReload.toString()})(${browserTrainingWorkflow.toString()})` : evaluationMode ? `(${browserEvaluationWorkflow.toString()})(${browserTrainingWorkflow.toString()})` : trainingMode ? `(${browserTrainingWorkflow.toString()})()` : uiMode ? `(async()=>{
   const assert=(condition,message)=>{if(!condition)throw Error(message)};
   const pause=ms=>new Promise(r=>setTimeout(r,ms));
   const wait=async(check)=>{for(let i=0;i<200;i++){if(check())return;await pause(50)}throw Error('UI wait timed out')};
   const root=document.querySelector('.dataset-prototype');
   const click=text=>{const button=[...root.querySelectorAll('button')].find(b=>b.textContent.replace(/[\u2197\u2192+]/g,'').trim()===text);assert(button,'Missing button '+text);button.click()};
   const set=(input,value)=>{Object.getOwnPropertyDescriptor(input instanceof HTMLSelectElement?HTMLSelectElement.prototype:HTMLInputElement.prototype,'value').set.call(input,value);input.dispatchEvent(new Event(input instanceof HTMLSelectElement?'change':'input',{bubbles:true}))};
   location.hash='#/workspace/features';await pause(100);
   for(const name of ['UI Alpha','UI Beta','UI Gamma']){
     set(root.querySelector('section form input'),name);await pause(30);root.querySelector('section form').requestSubmit();await pause(30);
   }
   assert(root.querySelectorAll('section:first-of-type form').length===4,'Class creation failed');
   set(root.querySelector('section form input'),'ui alpha');await pause(30);root.querySelector('section form').requestSubmit();await pause(30);
   assert(root.innerText.includes('already exists'),'Duplicate class name accepted');
   location.hash='#/workspace/dataset';await pause(100);
   const canvas=document.createElement('canvas');canvas.width=32;canvas.height=32;const ctx=canvas.getContext('2d');
   let first;
   for(let c=0;c<3;c++){
     const target=root.querySelector('section:nth-of-type(2) select');set(target,target.options[c+1].value);await pause(30);
     const transfer=new DataTransfer();
     for(let i=0;i<3;i++){ctx.fillStyle='rgb('+(c*80)+','+(i*60)+',20)';ctx.fillRect(0,0,32,32);const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));const file=new File([blob],'ui-'+c+'-'+i+'.png',{type:'image/png'});if(!first)first=file;transfer.items.add(file)}
     root.querySelector('.drop-area').dispatchEvent(new DragEvent('drop',{bubbles:true,dataTransfer:transfer}));
     await wait(()=>root.querySelectorAll('.sample-card').length===(c+1)*3 && root.innerText.includes('Import finished')&&!root.querySelector('fieldset').disabled);
   }
   const transfer=new DataTransfer();transfer.items.add(first);transfer.items.add(new File(['text'],'invalid.png'));
   root.querySelector('.drop-area').dispatchEvent(new DragEvent('drop',{bubbles:true,dataTransfer:transfer}));
   await wait(()=>root.querySelectorAll('.sample-card').length===10 && root.innerText.includes('1 rejected'));
   location.hash='#/workspace/quality';await pause(100);
   assert(root.innerText.includes('conflicting duplicate sets'),'Quality section missing');
   assert(root.innerText.includes('Resolve labels before preparation'),'Conflicting duplicate warning missing');
   location.hash='#/workspace/explorer';await pause(100);
   const duplicate=root.querySelectorAll('.sample-card select')[9];const firstClass=root.querySelector('.sample-card select').value;set(duplicate,firstClass);await pause(50);
   location.hash='#/workspace/preparation';await pause(100);
   click('Generate split');await pause(50);assert(root.innerText.includes('Leakage validation: Passed'),'Visible split failed');
   const prepare=[...root.querySelectorAll('button')].find(b=>b.textContent==='Prepare dataset');assert(prepare.disabled,'Undersized dataset became ready');
   location.hash='#/workspace/features';await pause(100);
   const before=root.querySelectorAll('.sample-card').length;root.querySelector('section:first-of-type form:nth-of-type(2) button[type=button]').click();await pause(50);
   assert(root.querySelectorAll('.sample-card').length===before,'Deleting class removed images');location.hash='#/workspace/quality';await pause(100);assert(root.innerText.includes('4 unlabeled'),'Deleted class images were not unlabeled');
   const {loadBackbone,getBackboneState}=await import('/src/ml/backbone.ts');const {getRuntimeState}=await import('/src/ml/runtime.ts');
   let failed=false;try{await loadBackbone()}catch{failed=true};assert(failed && getBackboneState().status==='error','Blocked download did not fail gracefully');
   return {rendered:true,dragDropImported:10,invalidRejected:1,duplicateConflictDetected:true,classDeletionPreservedImages:true,undersizedPreparationBlocked:true,splitLeakagePassed:true,backend:getRuntimeState().backend,contextOverride:globalThis.__datasetContextOverride ?? false,modelDownloadErrorHandled:failed};
 })()` : `(async()=>{
   const assert=(condition,message)=>{if(!condition)throw Error(message)};
   assert(document.querySelector('.dataset-prototype'),'Dataset UI did not render');
   const {addClass}=await import('/src/ml/dataset/classes.ts');
   const {importImages}=await import('/src/ml/dataset/imageImporter.ts');
   const {splitDataset}=await import('/src/ml/dataset/datasetSplitter.ts');
   const {buildDataset,isPreparationCurrent}=await import('/src/ml/dataset/datasetBuilder.ts');
   const {EmbeddingCache}=await import('/src/ml/dataset/featureExtractor.ts');
   const {getMemory,initializeTensorFlow,getRuntimeState}=await import('/src/ml/runtime.ts');
   const {getBackboneState,loadBackbone}=await import('/src/ml/backbone.ts');
   const {prepareImage}=await import('/src/ml/preprocessing.ts');
   const {extractEmbedding}=await import('/src/ml/embeddings.ts');
   let classes=[]; for(const name of ['Fixture A','Fixture B','Fixture C'])classes=addClass(classes,name);
   const canvas=document.createElement('canvas');canvas.width=32;canvas.height=32;
   const ctx=canvas.getContext('2d'),samples=[];
   for(let c=0;c<3;c++) {
    const files=[];
    for(let i=0;i<30;i++) {
     ctx.fillStyle='rgb('+(c*80)+','+(i*8)+','+((i*17)%255)+')';ctx.fillRect(0,0,32,32);
     ctx.fillStyle='white';ctx.fillRect(i%24,(i*3)%24,4+c,4);
     const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
     files.push(new File([blob],'fixture-'+c+'-'+i+'.png',{type:'image/png'}));
    }
    const result=await importImages(files,samples.length,classes[c].id);
    assert(result.summary.imported===30,'Import failed');samples.push(...result.samples);
   }
   const invalid=await importImages([new File(['text'],'fake.png'),new File([],'empty.png'),new File([new Uint8Array(10485761)],'big.png'),new File([new Uint8Array([137,80,78,71,13,10,26,10])],'corrupt.png')],samples.length,null);
   assert(invalid.summary.rejected===4,'Invalid files not rejected');
   await initializeTensorFlow();await loadBackbone();
   const baseline=getMemory().numTensors;
   const split=splitDataset(classes,samples),cache=new EmbeddingCache();
   console.log('Starting 90-image real browser extraction, backend',getRuntimeState().backend);
   const prepared=await buildDataset('browser-fixture',classes,samples,split,{cache,onProgress:p=>{if(p.processed%15===0)console.log('Extraction progress',p.processed,p.total,p.elapsedMs)}});
   assert(prepared.snapshot.embeddingDimension>0,'No embedding');
   assert(getMemory().numTensors===baseline,'Tensor growth after first preparation');
   const again=await buildDataset('browser-fixture',classes,samples,split,{cache});
   assert(again.progress.cacheHits===90 && again.progress.cacheMisses===0,'Cache reuse failed');
   assert(getMemory().numTensors===baseline,'Tensor growth after cached preparation');
   const image=await prepareImage(samples[0].file);
   try{for(let i=0;i<20;i++)await extractEmbedding(image)}finally{image.dispose()}
   assert(getMemory().numTensors===baseline,'Tensor growth after repeated extraction');
   const abort=new AbortController();
   let cancelled=false;try{await buildDataset('cancel',classes,samples,split,{cache,signal:abort.signal,onProgress:p=>{if(p.processed===1)abort.abort()}})}catch(error){cancelled=error.code==='CANCELLED'}
   assert(cancelled,'Cancellation failed');
   assert(!isPreparationCurrent(prepared,classes.map((c,i)=>i?c:{...c,name:'Renamed'}),samples),'Snapshot not invalidated');
   return {backend:getRuntimeState().backend,modelLoadMs:getBackboneState().durationMs,imported:samples.length,rejected:invalid.summary.rejected,dimension:prepared.snapshot.embeddingDimension,shapes:Object.fromEntries(Object.entries(prepared.partitions).map(([k,p])=>[k,{x:[p.sampleCount,p.embeddingDimension],y:[p.sampleCount,p.classCount]}])),preparationMs:prepared.durationMs,cacheMs:again.durationMs,hits:again.progress.cacheHits,baseline,tensorsAfter:getMemory().numTensors,firstValues:Array.from(prepared.partitions.train.features.slice(0,8)),cancelled};
 })()`})
 if(evaluation.exceptionDetails) throw Error(JSON.stringify(evaluation.exceptionDetails))
 assert.ok(evaluation.result.value)
 if(nlpProductionMode){const files={},results=[];assert.equal(sourceRequests.length,0,'Production used source imports');for(const [index,item]of evaluation.result.value.models.entries()){let archive;for(let i=0;i<600;i++){try{archive=await readFile(join(profile,'downloads',item.algorithm+'.zip'));break}catch{await pause(50)}}assert.ok(archive,'NLP ZIP not downloaded');for(const [path,bytes]of Object.entries(unzipSync(archive)))files[index+'/'+path]=bytes;results.push({...item,archiveBytes:archive.byteLength})}standaloneServer=createServer((request,response)=>{const path=decodeURIComponent(new URL(request.url,'http://127.0.0.1').pathname).slice(1),key=path.endsWith('/')?path+'index.html':path,bytes=files[key];if(!bytes){response.writeHead(404);response.end();return}response.setHeader('Content-Type',key.endsWith('.js')?'text/javascript':key.endsWith('.html')?'text/html':'application/json');response.end(bytes)});await new Promise(resolve=>standaloneServer.listen(0,'127.0.0.1',resolve));const models=[];for(const [index,item]of results.entries()){await send('Page.navigate',{url:'http://127.0.0.1:'+standaloneServer.address().port+'/'+index+'/example/'});let ready=false;for(let i=0;i<600;i++){const check=await send('Runtime.evaluate',{expression:"location.pathname==='/"+index+"/example/'&&typeof window.predictText==='function'",returnByValue:true});if(check.result.value===true){ready=true;break}await pause(25)}assert.ok(ready,'Production text standalone failed');const predicted=await send('Runtime.evaluate',{returnByValue:true,expression:'window.predictText('+JSON.stringify(item.input)+')'});if(predicted.exceptionDetails)throw Error(JSON.stringify(predicted.exceptionDetails));const maxDifference=Math.max(...predicted.result.value.scores.map((v,i)=>Math.abs(v-item.reference.scores[i])));assert.ok(maxDifference<=.001);assert.equal(predicted.result.value.label,item.reference.label);models.push({algorithm:item.algorithm,archiveBytes:item.archiveBytes,maxDifference,classEquivalent:true})}const result={compiledUI:true,noSourceImports:true,models};await writeFile('node_modules/.tmp/phase1i-production-results.json',JSON.stringify(result,null,2));console.log('NLP_PRODUCTION_RESULT',JSON.stringify(result))}
 if(clusteringProductionMode){
  assert.equal(sourceRequests.length,0,'Production used source modules');let archive;for(let i=0;i<600;i++){try{archive=await readFile(join(profile,'downloads/k-means.zip'));break}catch{await pause(50)}}assert.ok(archive,'Clustering ZIP missing');const csv=await readFile(join(profile,'downloads/clustered-data.csv'),'utf8');assert.equal(csv.trim().split('\n').length,151);const files=unzipSync(archive);standaloneServer=createServer((request,response)=>{const path=decodeURIComponent(new URL(request.url,'http://127.0.0.1').pathname).slice(1),key=path.endsWith('/')?path+'index.html':path,bytes=files[key];if(!bytes){response.writeHead(404);response.end();return}response.setHeader('Content-Type',key.endsWith('.js')?'text/javascript':key.endsWith('.html')?'text/html':'application/json');response.end(bytes)});await new Promise(resolve=>standaloneServer.listen(0,'127.0.0.1',resolve));await send('Page.navigate',{url:'http://127.0.0.1:'+standaloneServer.address().port+'/example/'});let ready=false;for(let i=0;i<600;i++){const check=await send('Runtime.evaluate',{expression:"location.pathname==='/example/'&&typeof window.predictCluster==='function'",returnByValue:true});if(check.result.value===true){ready=true;break}await pause(25)}assert.ok(ready,'Cluster standalone missing');const predicted=await send('Runtime.evaluate',{returnByValue:true,expression:'window.predictCluster('+JSON.stringify(evaluation.result.value.input)+')'});if(predicted.exceptionDetails)throw Error(JSON.stringify(predicted.exceptionDetails));const reference=evaluation.result.value.reference,maxDifference=Math.max(...predicted.result.value.distances.map((v,i)=>Math.abs(v-reference.distances[i])));for(const [i,v]of predicted.result.value.distances.entries())assert.ok(Math.abs(v-reference.distances[i])<=1e-9+1e-10*Math.abs(reference.distances[i]));assert.equal(predicted.result.value.cluster,reference.cluster);const result={compiledUI:true,noSourceImports:true,csvRows:150,archiveBytes:archive.byteLength,standaloneMaxDifference:maxDifference,clusterEquivalent:true};await writeFile('node_modules/.tmp/phase1j-production-results.json',JSON.stringify(result,null,2));console.log('CLUSTERING_PRODUCTION_RESULT',JSON.stringify(result))
 }
 if(clusteringMode){
  const {archive,input,reference,portable,...beforeReload}=evaluation.result.value;let csv;for(let i=0;i<600;i++){try{csv=await readFile(join(profile,'downloads/clustered-data.csv'),'utf8');break}catch{await pause(50)}}assert.ok(csv,'Clustered CSV not downloaded');assert.equal(csv.split(/\r?\n/).length,151);assert.ok(!csv.split(/\r?\n/)[0].includes('row_id'),'Metadata exported without explicit selection');console.log('CLUSTERING_BEFORE_RELOAD',JSON.stringify(beforeReload));privacyDataPhase=false;await send('Page.reload',{ignoreCache:true});await pause(1000);const restored=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(${browserClusteringAfter.toString()})()`});if(restored.exceptionDetails)throw Error(JSON.stringify(restored.exceptionDetails));const recovery=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(${browserClusteringRecovery.toString()})(${JSON.stringify({iris:await readFile('scripts/fixtures/iris.csv','utf8'),regression:linearCSV(),nlp:textCSV()})})`});if(recovery.exceptionDetails)throw Error(JSON.stringify(recovery.exceptionDetails));const files=unzipSync(Buffer.from(archive,'base64'));for(const [index,item]of portable.entries())for(const [path,bytes]of Object.entries(unzipSync(Buffer.from(item.archive,'base64'))))files[`portable/${index}/${path}`]=bytes;standaloneServer=createServer((request,response)=>{const path=decodeURIComponent(new URL(request.url,'http://127.0.0.1').pathname).slice(1),key=path.endsWith('/')?path+'index.html':path,bytes=files[key];if(!bytes){response.writeHead(404);response.end();return}response.setHeader('Content-Type',key.endsWith('.js')?'text/javascript':key.endsWith('.html')?'text/html':'application/json');response.end(bytes)});await new Promise(resolve=>standaloneServer.listen(0,'127.0.0.1',resolve));const portability=[];for(const [index,item]of [{scenario:'Separated Blobs',algorithm:'k-means',input,reference},...portable].entries()){const prefix=index===0?'':`portable/${index-1}/`;await send('Page.navigate',{url:`http://127.0.0.1:${standaloneServer.address().port}/${prefix}example/`});let ready=false;for(let i=0;i<600;i++){const check=await send('Runtime.evaluate',{expression:`location.pathname===${JSON.stringify('/'+prefix+'example/')}&&typeof window.predictCluster==='function'`,returnByValue:true});if(check.result.value===true){ready=true;break}await pause(25)}assert.ok(ready,'NLP standalone not ready');const predicted=await send('Runtime.evaluate',{returnByValue:true,expression:`window.predictCluster(${JSON.stringify(item.input)})`});if(predicted.exceptionDetails)throw Error(JSON.stringify(predicted.exceptionDetails));const difference=Math.max(...predicted.result.value.distances.map((v,i)=>Math.abs(v-item.reference.distances[i]))),relative=difference/Math.max(...item.reference.distances,1e-300);assert.ok(difference<=1e-9+1e-10*Math.max(...item.reference.distances));assert.equal(predicted.result.value.cluster,item.reference.cluster);portability.push({scenario:item.scenario,algorithm:item.algorithm,absoluteDifference:difference,relativeDifference:relative})}const result={beforeReload,afterReload:restored.result.value,recovery:recovery.result.value,standalone:portability};await writeFile('node_modules/.tmp/phase1j-browser-results.json',JSON.stringify(result,null,2));console.log('CLUSTERING_RESULT',JSON.stringify(result))
 }
 if(nlpMode){
  const {archive,input,reference,portable,...beforeReload}=evaluation.result.value;console.log('NLP_BEFORE_RELOAD',JSON.stringify(beforeReload));privacyDataPhase=false;await send('Page.reload',{ignoreCache:true});await pause(1000);const restored=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(${browserNLPAfter.toString()})()`});if(restored.exceptionDetails)throw Error(JSON.stringify(restored.exceptionDetails));const recovery=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(${browserNLPRecovery.toString()})()`});if(recovery.exceptionDetails)throw Error(JSON.stringify(recovery.exceptionDetails));const files=unzipSync(Buffer.from(archive,'base64'));for(const [index,item]of portable.entries())for(const [path,bytes]of Object.entries(unzipSync(Buffer.from(item.archive,'base64'))))files[`portable/${index}/${path}`]=bytes;standaloneServer=createServer((request,response)=>{const path=decodeURIComponent(new URL(request.url,'http://127.0.0.1').pathname).slice(1),key=path.endsWith('/')?path+'index.html':path,bytes=files[key];if(!bytes){response.writeHead(404);response.end();return}response.setHeader('Content-Type',key.endsWith('.js')?'text/javascript':key.endsWith('.html')?'text/html':'application/json');response.end(bytes)});await new Promise(resolve=>standaloneServer.listen(0,'127.0.0.1',resolve));const portability=[];for(const [index,item]of [{scenario:'Controlled Spam',algorithm:'tfidf-naive-bayes',input,reference},...portable].entries()){const prefix=index===0?'':`portable/${index-1}/`;await send('Page.navigate',{url:`http://127.0.0.1:${standaloneServer.address().port}/${prefix}example/`});let ready=false;for(let i=0;i<600;i++){const check=await send('Runtime.evaluate',{expression:`location.pathname===${JSON.stringify('/'+prefix+'example/')}&&typeof window.predictText==='function'`,returnByValue:true});if(check.result.value===true){ready=true;break}await pause(25)}assert.ok(ready,'NLP standalone not ready');const predicted=await send('Runtime.evaluate',{returnByValue:true,expression:`window.predictText(${JSON.stringify(item.input)})`});if(predicted.exceptionDetails)throw Error(JSON.stringify(predicted.exceptionDetails));const difference=Math.max(...predicted.result.value.scores.map((v,i)=>Math.abs(v-item.reference.scores[i]))),relative=0;assert.ok(difference<=.001);assert.equal(predicted.result.value.label,item.reference.label);portability.push({scenario:item.scenario,algorithm:item.algorithm,absoluteDifference:difference,relativeDifference:relative})}const result={beforeReload,afterReload:restored.result.value,recovery:recovery.result.value,standalone:portability};await writeFile('node_modules/.tmp/phase1i-browser-results.json',JSON.stringify(result,null,2));console.log('NLP_RESULT',JSON.stringify(result))
 }
 if(regressionMode){
  const {archive,input,reference,portable,...beforeReload}=evaluation.result.value;console.log('REGRESSION_BEFORE_RELOAD',JSON.stringify(beforeReload));privacyDataPhase=false;await send('Page.reload',{ignoreCache:true});await pause(1000);const restored=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(${browserRegressionAfter.toString()})()`});if(restored.exceptionDetails)throw Error(JSON.stringify(restored.exceptionDetails));const recovery=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(${browserRegressionRecovery.toString()})()`});if(recovery.exceptionDetails)throw Error(JSON.stringify(recovery.exceptionDetails));const files=unzipSync(Buffer.from(archive,'base64'));for(const [index,item]of portable.entries())for(const [path,bytes]of Object.entries(unzipSync(Buffer.from(item.archive,'base64'))))files[`portable/${index}/${path}`]=bytes;standaloneServer=createServer((request,response)=>{const path=decodeURIComponent(new URL(request.url,'http://127.0.0.1').pathname).slice(1),key=path.endsWith('/')?path+'index.html':path,bytes=files[key];if(!bytes){response.writeHead(404);response.end();return}response.setHeader('Content-Type',key.endsWith('.js')?'text/javascript':key.endsWith('.html')?'text/html':'application/json');response.end(bytes)});await new Promise(resolve=>standaloneServer.listen(0,'127.0.0.1',resolve));const portability=[];for(const [index,item]of [{scenario:'Exact Linear',algorithm:'linear-regression',input,reference},...portable].entries()){const prefix=index===0?'':`portable/${index-1}/`;await send('Page.navigate',{url:`http://127.0.0.1:${standaloneServer.address().port}/${prefix}example/`});let ready=false;for(let i=0;i<600;i++){const check=await send('Runtime.evaluate',{expression:'typeof window.predictRegression',returnByValue:true});if(check.result.value==='function'){ready=true;break}await pause(25)}assert.ok(ready,'Regression standalone not ready');const predicted=await send('Runtime.evaluate',{returnByValue:true,expression:`window.predictRegression(${JSON.stringify(item.input)})`});if(predicted.exceptionDetails)throw Error(JSON.stringify(predicted.exceptionDetails));const difference=Math.abs(predicted.result.value.value-item.reference.value),relative=difference/Math.max(Math.abs(item.reference.value),1e-300);assert.ok(difference<=1e-8+1e-10*Math.abs(item.reference.value));assert.equal(predicted.result.value.unit,item.reference.unit);portability.push({scenario:item.scenario,algorithm:item.algorithm,absoluteDifference:difference,relativeDifference:relative})}const result={beforeReload,afterReload:restored.result.value,recovery:recovery.result.value,standalone:portability};await writeFile('node_modules/.tmp/phase1h-browser-results.json',JSON.stringify(result,null,2));console.log('REGRESSION_RESULT',JSON.stringify(result))
 }
 if(regressionProductionMode){
  let archive;for(let i=0;i<600;i++){try{archive=await readFile(join(profile,'downloads/linear-regression.zip'));break}catch{await pause(50)}}assert.ok(archive,'Production ZIP not downloaded');assert.equal(sourceRequests.length,0,'Source modules used instead of production bundle')
  const files=unzipSync(archive);standaloneServer=createServer((request,response)=>{const path=decodeURIComponent(new URL(request.url,'http://127.0.0.1').pathname).slice(1),key=path.endsWith('/')?path+'index.html':path,bytes=files[key];if(!bytes){response.writeHead(404);response.end();return}response.setHeader('Content-Type',key.endsWith('.js')?'text/javascript':key.endsWith('.html')?'text/html':'application/json');response.end(bytes)});await new Promise(resolve=>standaloneServer.listen(0,'127.0.0.1',resolve));await send('Page.navigate',{url:`http://127.0.0.1:${standaloneServer.address().port}/example/`});let ready=false;for(let i=0;i<600;i++){const check=await send('Runtime.evaluate',{expression:'typeof window.predictRegression',returnByValue:true});if(check.result.value==='function'){ready=true;break}await pause(25)}assert.ok(ready,'Production standalone failed');const predicted=await send('Runtime.evaluate',{returnByValue:true,expression:`window.predictRegression(${JSON.stringify(evaluation.result.value.input)})`});if(predicted.exceptionDetails)throw Error(JSON.stringify(predicted.exceptionDetails));const reference=evaluation.result.value.reference,difference=Math.abs(predicted.result.value.value-reference.value);assert.ok(difference<=1e-8+1e-10*Math.abs(reference.value));assert.equal(predicted.result.value.unit,reference.unit);const result={compiledUI:true,noSourceImports:true,archiveBytes:archive.byteLength,standaloneMaxDifference:difference,unitEquivalent:true};await writeFile('node_modules/.tmp/phase1h-production-results.json',JSON.stringify(result,null,2));console.log('PRODUCTION_RESULT',JSON.stringify(result))
 }
 if(tabularProductionMode){
  let archive;for(let i=0;i<600;i++){try{archive=await readFile(join(profile,'downloads/logistic-regression.zip'));break}catch{await pause(50)}}assert.ok(archive,'Production ZIP not downloaded');assert.equal(sourceRequests.length,0,'Source modules used instead of production bundle')
  const files=unzipSync(archive);standaloneServer=createServer((request,response)=>{const path=decodeURIComponent(new URL(request.url,'http://127.0.0.1').pathname).slice(1),key=path.endsWith('/')?path+'index.html':path,bytes=files[key];if(!bytes){response.writeHead(404);response.end();return}response.setHeader('Content-Type',key.endsWith('.js')?'text/javascript':key.endsWith('.html')?'text/html':'application/json');response.end(bytes)});await new Promise(resolve=>standaloneServer.listen(0,'127.0.0.1',resolve));await send('Page.navigate',{url:`http://127.0.0.1:${standaloneServer.address().port}/example/`});let ready=false;for(let i=0;i<600;i++){const check=await send('Runtime.evaluate',{expression:'typeof window.predictTabular',returnByValue:true});if(check.result.value==='function'){ready=true;break}await pause(25)}assert.ok(ready,'Production standalone failed');const predicted=await send('Runtime.evaluate',{returnByValue:true,expression:`window.predictTabular(${JSON.stringify(evaluation.result.value.input)})`});if(predicted.exceptionDetails)throw Error(JSON.stringify(predicted.exceptionDetails));const reference=evaluation.result.value.reference,difference=Math.max(...predicted.result.value.scores.map((v,i)=>Math.abs(v-reference.scores[i])));assert.ok(difference<=.001);assert.equal(predicted.result.value.label,reference.label);const result={compiledUI:true,noSourceImports:true,archiveBytes:archive.byteLength,standaloneMaxDifference:difference,classEquivalent:true};await writeFile('node_modules/.tmp/phase1g-production-results.json',JSON.stringify(result,null,2));console.log('PRODUCTION_RESULT',JSON.stringify(result))
 }
 if(tabularMode){
  const {archive,input,reference,portable,...beforeReload}=evaluation.result.value
  console.log('TABULAR_BEFORE_RELOAD',JSON.stringify(beforeReload))
  privacyDataPhase=false
  await send('Page.reload',{ignoreCache:true});await pause(1000)
  const restored=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(${browserTabularAfterReload.toString()})()`});if(restored.exceptionDetails)throw Error(JSON.stringify(restored.exceptionDetails))
  const recovery=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(${browserTabularRecovery.toString()})()`});if(recovery.exceptionDetails)throw Error(JSON.stringify(recovery.exceptionDetails))
  const files=unzipSync(Buffer.from(archive,'base64'));for(const [index,item]of portable.entries())for(const [path,bytes]of Object.entries(unzipSync(Buffer.from(item.archive,'base64'))))files[`portable/${index}/${path}`]=bytes
  standaloneServer=createServer((request,response)=>{const path=decodeURIComponent(new URL(request.url,'http://127.0.0.1').pathname).slice(1),key=path.endsWith('/')?path+'index.html':path,bytes=files[key];if(!bytes){response.writeHead(404);response.end();return}response.setHeader('Content-Type',key.endsWith('.js')?'text/javascript':key.endsWith('.html')?'text/html':'application/json');response.end(bytes)})
  await new Promise(resolve=>standaloneServer.listen(0,'127.0.0.1',resolve));await send('Page.navigate',{url:`http://127.0.0.1:${standaloneServer.address().port}/example/`})
  let ready=false;for(let i=0;i<600;i++){const check=await send('Runtime.evaluate',{expression:'typeof window.predictTabular',returnByValue:true});if(check.result.value==='function'){ready=true;break}await pause(50)}assert.ok(ready,'Standalone tabular failed to load')
  const prediction=await send('Runtime.evaluate',{returnByValue:true,expression:`window.predictTabular(${JSON.stringify(input)})`});if(prediction.exceptionDetails)throw Error(JSON.stringify(prediction.exceptionDetails))
  const maxDifference=Math.max(...prediction.result.value.scores.map((v,i)=>Math.abs(v-reference.scores[i])));assert.ok(maxDifference<=.001);assert.equal(prediction.result.value.label,reference.label)
  const portableResults=[];for(const [index,item]of portable.entries()){await send('Page.navigate',{url:`http://127.0.0.1:${standaloneServer.address().port}/portable/${index}/example/`});let ready=false;for(let i=0;i<600;i++){const check=await send('Runtime.evaluate',{expression:'typeof window.predictTabular',returnByValue:true});if(check.result.value==='function'){ready=true;break}await pause(25)}assert.ok(ready,'Tree standalone failed');const predicted=await send('Runtime.evaluate',{returnByValue:true,expression:`window.predictTabular(${JSON.stringify(item.input)})`});if(predicted.exceptionDetails)throw Error(JSON.stringify(predicted.exceptionDetails));const difference=Math.max(...predicted.result.value.scores.map((v,i)=>Math.abs(v-item.reference.scores[i])));assert.ok(difference<=.001);assert.equal(predicted.result.value.label,item.reference.label);portableResults.push({name:item.name,algorithm:item.algorithm,maxDifference:difference,classEquivalent:true})}
  const result={beforeReload,afterReload:restored.result.value,recovery:recovery.result.value,standalone:{...prediction.result.value,maxDifference},portable:portableResults};await writeFile('node_modules/.tmp/phase1g-browser-results.json',JSON.stringify(result,null,2));console.log('TABULAR_RESULT',JSON.stringify(result))
 }
 if(projectsMode){
  console.log('PROJECTS_BEFORE_RELOAD',JSON.stringify(evaluation.result.value))
  privacyDataPhase=false
  await send('Page.reload',{ignoreCache:true});await pause(1000)
  const restored=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,userGesture:true,expression:`(${browserProjectsAfterReload.toString()})()`})
  if(restored.exceptionDetails)throw Error(JSON.stringify(restored.exceptionDetails))
  console.log('PROJECTS_AFTER_RELOAD',JSON.stringify(restored.result.value,null,2))
  await writeFile(join(process.cwd(),'node_modules/.tmp/phase1f1-browser-results.json'),JSON.stringify({beforeReload:evaluation.result.value,afterReload:restored.result.value},null,2))
 }
 if(persistenceMode){
  const initial=evaluation.result.value,{archive,envelopeArchive,fileURL,reference,...summary}=initial
  console.log('PERSISTENCE_BEFORE_RELOAD',JSON.stringify(summary,null,2))
  privacyDataPhase=false
  await send('Page.reload',{ignoreCache:true});await pause(1500)
  const reloaded=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:projectsMode ? `(${browserProjectsBeforeReload.toString()})(${browserTrainingWorkflow.toString()})` : architectureMode ? `(${browserArchitectureAfterReload.toString()})(${browserPersistenceAfterReload.toString()})` : `(${browserPersistenceAfterReload.toString()})()`})
  if(reloaded.exceptionDetails)throw Error(JSON.stringify(reloaded.exceptionDetails))
  console.log('PERSISTENCE_AFTER_RELOAD',JSON.stringify(reloaded.result.value,null,2))
  // This is the bundle generated in this test by our own trusted exporter, not uploaded scripts.
  const files=unzipSync(Buffer.from(archive,'base64'))
  if(envelopeArchive)for(const [path,bytes] of Object.entries(unzipSync(Buffer.from(envelopeArchive,'base64'))))files['envelope/'+path]=bytes
  standaloneServer=createServer((request,response)=>{const path=decodeURIComponent(new URL(request.url,'http://127.0.0.1').pathname).slice(1),key=path.endsWith('/')?path+'index.html':path,bytes=files[key];if(!bytes){response.writeHead(404);response.end();return}response.setHeader('Content-Type',key.endsWith('.js')?'text/javascript':key.endsWith('.html')?'text/html':key.endsWith('.json')?'application/json':'application/octet-stream');response.end(bytes)})
  await new Promise(resolve=>standaloneServer.listen(0,'127.0.0.1',resolve))
  privacyDataPhase=false
  await send('Page.navigate',{url:`http://127.0.0.1:${standaloneServer.address().port}/example/`})
  let ready=false
  for(let i=0;i<600;i++){const check=await send('Runtime.evaluate',{expression:"document.getElementById('result')?.textContent",returnByValue:true});if(check.result.value?.includes('Ready.')){ready=true;break}await pause(100)}
  assert.ok(ready,'Standalone dependencies/model failed to load')
  const standalone=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{
   console.log('PRIVACY_DATA_PHASE_STARTED');const file=new File([await(await fetch(${JSON.stringify(fileURL)})).blob()],'unseen-datalab-private-fixture.png',{type:'image/png'}),input=document.getElementById('image'),transfer=new DataTransfer();transfer.items.add(file);input.files=transfer.files;input.dispatchEvent(new Event('change'));for(let i=0;i<300&&document.getElementById('predict').disabled;i++)await new Promise(r=>setTimeout(r,20));document.getElementById('predict').click();for(let i=0;i<600&&!window.datalabPrediction;i++)await new Promise(r=>setTimeout(r,20));if(!window.datalabPrediction)throw Error(document.getElementById('result').textContent);return {prediction:window.datalabPrediction,reactPresent:!!document.getElementById('root')}
  })()`})
  if(standalone.exceptionDetails)throw Error(JSON.stringify(standalone.exceptionDetails))
  const standaloneResult=standalone.result.value,maxDifference=Math.max(...standaloneResult.prediction.scores.map(row=>Math.abs(row.score-reference.find(item=>item.index===row.index).score)))
  assert.ok(maxDifference<=.001,'Standalone prediction differs');assert.equal(standaloneResult.reactPresent,false)
  console.log('STANDALONE_RESULT',JSON.stringify({...standaloneResult,maxDifference}))
  let envelopeStandalone
  if(envelopeArchive){
   privacyDataPhase=false
   await send('Page.navigate',{url:`http://127.0.0.1:${standaloneServer.address().port}/envelope/example/`})
   let envelopeReady=false
   for(let i=0;i<600;i++){const check=await send('Runtime.evaluate',{expression:"document.getElementById('result')?.textContent",returnByValue:true});if(check.result.value?.includes('Ready.')){envelopeReady=true;break}await pause(100)}
   assert.ok(envelopeReady,'Common envelope standalone failed to load')
   const predicted=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{console.log('PRIVACY_DATA_PHASE_STARTED');const transfer=new DataTransfer();transfer.items.add(new File([await(await fetch(${JSON.stringify(fileURL)})).blob()],'unseen-datalab-private-fixture.png',{type:'image/png'}));const input=document.getElementById('image');input.files=transfer.files;input.dispatchEvent(new Event('change'));for(let i=0;i<300&&document.getElementById('predict').disabled;i++)await new Promise(r=>setTimeout(r,20));document.getElementById('predict').click();for(let i=0;i<600&&!window.datalabPrediction;i++)await new Promise(r=>setTimeout(r,20));if(!window.datalabPrediction)throw Error(document.getElementById('result').textContent);return window.datalabPrediction})()`})
   if(predicted.exceptionDetails)throw Error(JSON.stringify(predicted.exceptionDetails))
   const difference=Math.max(...predicted.result.value.scores.map(row=>Math.abs(row.score-reference.find(item=>item.index===row.index).score)))
   assert.ok(difference<=.001,'Common envelope standalone scores differ');envelopeStandalone={...predicted.result.value,maxDifference:difference}
   console.log('ENVELOPE_STANDALONE_RESULT',JSON.stringify(envelopeStandalone))
  }
  await writeFile(join(process.cwd(),architectureMode?'node_modules/.tmp/phase1f-browser-result.json':'node_modules/.tmp/phase1e-browser-result.json'),JSON.stringify({beforeReload:summary,afterReload:reloaded.result.value,standalone:{...standaloneResult,maxDifference},...(envelopeStandalone?{envelopeStandalone}:{})},null,2))
 }else if(!clusteringMode&&!nlpMode&&!nlpProductionMode&&!tabularMode&&!tabularProductionMode&&!regressionProductionMode&&!regressionMode)console.log('BROWSER_RESULT',JSON.stringify(evaluation.result.value,null,2))
 if(evaluationStudioMode){const before=evaluation.result.value;await send('Runtime.evaluate',{expression:"console.log('PUBLIC_DEPENDENCY_PHASE_STARTED')"});await send('Page.reload',{ignoreCache:true});await pause(1000);const after=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(${browserEvaluationStudioAfter.toString()})()`});if(after.exceptionDetails)throw Error(JSON.stringify(after.exceptionDetails));await writeFile('node_modules/.tmp/phase5-browser-results.json',JSON.stringify({before,after:after.result.value},null,2));for(const [label,width,height]of [['desktop',1440,1000],['mobile',390,844]]){await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:label==='mobile'});await send('Runtime.evaluate',{expression:"document.querySelector('[data-testid=evaluation-studio]').scrollIntoView()"});await pause(100);const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(`node_modules/.tmp/phase5-evaluation-${label}.png`,Buffer.from(shot.data,'base64'))}console.log('EVALUATION_STUDIO_RESULT',JSON.stringify({before,after:after.result.value}));}
 if(trainingStudioMode){const before=evaluation.result.value;await send('Runtime.evaluate',{expression:"console.log('PUBLIC_DEPENDENCY_PHASE_STARTED')"});await send('Page.reload',{ignoreCache:true});await pause(1000);const after=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(${browserTrainingStudioAfter.toString()})()`});if(after.exceptionDetails)throw Error(JSON.stringify(after.exceptionDetails));await writeFile('node_modules/.tmp/phase4-browser-results.json',JSON.stringify({before,after:after.result.value},null,2));for(const [label,width,height] of [['desktop',1440,1000],['mobile',390,844]]){await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:label==='mobile'});await send('Runtime.evaluate',{expression:'window.scrollTo(0,0)'});await pause(100);const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(`node_modules/.tmp/phase4-training-${label}.png`,Buffer.from(shot.data,'base64'))}console.log('TRAINING_STUDIO_RESULT',JSON.stringify({before,after:after.result.value}));}
 if(datasetStudioMode){const before=evaluation.result.value;await send('Page.reload',{ignoreCache:true});await pause(1000);const after=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(${browserDatasetStudioAfter.toString()})()`});if(after.exceptionDetails)throw Error(JSON.stringify(after.exceptionDetails));await writeFile('node_modules/.tmp/phase3-browser-results.json',JSON.stringify({before,after:after.result.value},null,2));await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});await send('Runtime.evaluate',{expression:'window.scrollTo(0,0)'});await pause(100);const desktop=await send('Page.captureScreenshot',{format:'png'});await writeFile('node_modules/.tmp/phase3-dataset-desktop.png',Buffer.from(desktop.data,'base64'));await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await pause(100);const mobile=await send('Page.captureScreenshot',{format:'png'});await writeFile('node_modules/.tmp/phase3-dataset-mobile.png',Buffer.from(mobile.data,'base64'));console.log('DATASET_STUDIO_RESULT',JSON.stringify({before,after:after.result.value}));}
 if(platformMode){await send('Runtime.evaluate',{expression:'window.scrollTo(0,0)'});const desktop=await send('Page.captureScreenshot',{format:'png'});await writeFile('node_modules/.tmp/phase2-desktop.png',Buffer.from(desktop.data,'base64'));const before=evaluation.result.value;await send('Page.reload',{ignoreCache:true});await pause(800);await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});const after=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(${browserPlatformAfter.toString()})()`});if(after.exceptionDetails)throw Error(JSON.stringify(after.exceptionDetails));await writeFile('node_modules/.tmp/phase2-browser-results.json',JSON.stringify({before,after:after.result.value},null,2));await send('Runtime.evaluate',{expression:'window.scrollTo(0,0)'});const mobile=await send('Page.captureScreenshot',{format:'png'});await writeFile('node_modules/.tmp/phase2-mobile.png',Buffer.from(mobile.data,'base64'));console.log('PLATFORM_RESULT',JSON.stringify({before,after:after.result.value}));}
 if(landingMode){
  await mkdir('docs/landing-refinement',{recursive:true});const results=[];
  for(const [label,width,height]of [['desktop',1440,1000],['tablet',1024,850],['mobile',390,844]]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:label==='mobile'});
   const check=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{await document.fonts.ready;for(const image of document.querySelectorAll('.landing-page img')){image.scrollIntoView({behavior:'instant'});for(let attempt=0;attempt<200&&!image.complete;attempt++)await new Promise(r=>setTimeout(r,25));if(!image.naturalWidth)throw Error('Broken image '+image.src);await image.decode()}window.scrollTo({top:0,behavior:'instant'});const root=document.querySelector('.landing-page');if(!root.querySelector('h1').textContent.includes('Build your own AI.'))throw Error('Headline changed');if(root.querySelector('img[src*="hero-data-transformation"]'))throw Error('Abstract hero retained');if(root.querySelectorAll('.process-product-preview').length!==3)throw Error('Process previews missing');if(root.querySelectorAll('.capability-card .engine-illustration').length!==5)throw Error('Engine illustrations changed');if(root.querySelectorAll('.use-case-grid img').length!==4)throw Error('Use case photos changed');if(!root.querySelector('.showcase-evaluation').textContent.includes('91.7'))throw Error('Recorded validation score missing');return {overflow:document.documentElement.scrollWidth>innerWidth+1,brokenImages:[...root.querySelectorAll('img')].filter(i=>!i.naturalWidth).length,productPreview:true,demonstrationsLabelled:root.querySelector('.showcase-disclaimer').textContent.includes('separate'),internalStateUntouched:true}})()`});if(check.exceptionDetails)throw Error(JSON.stringify(check.exceptionDetails));assert.equal(check.result.value.overflow,false,'Landing overflow '+label);assert.equal(check.result.value.brokenImages,0,'Broken landing image');results.push({viewport:label,...check.result.value});await pause(700);const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile('docs/landing-refinement/'+label+'.png',Buffer.from(shot.data,'base64'));
  }
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});const reduced=await send('Runtime.evaluate',{returnByValue:true,expression:"getComputedStyle(document.querySelector('.product-showcase')).animationName"});assert.equal(reduced.result.value,'none');
  const anchor=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:"(async()=>{document.querySelector('a[href=\"#landing-features\"]').click();await new Promise(r=>setTimeout(r,100));return location.hash===''||location.hash==='#/home'})()"});assert.equal(anchor.result.value,true,'Landing anchor changed route');
  await send('Runtime.evaluate',{expression:"document.querySelector('.hero-copy a[href=\"#/projects\"]').click()"});await pause(400);const destination=await send('Runtime.evaluate',{returnByValue:true,expression:"location.hash==='#/projects'&&!!document.querySelector('.my-projects')"});assert.equal(destination.result.value,true,'Get Started destination broken');await writeFile('docs/landing-refinement/smoke.json',JSON.stringify({viewports:results,reducedMotion:true,anchorPreservesRoute:true,getStarted:true},null,2));console.log('LANDING_RESULT',JSON.stringify(results));
 }
 if(redesignMode){
  const reviews=[];await mkdir('docs/phase-061-screenshots',{recursive:true});
  for(const [label,width,height]of [['desktop',1440,1000],['tablet',1024,850],['mobile',390,844]]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:label==='mobile'});
   for(const [name,hash]of [['landing','home'],['projects','projects'],['dataset','workspace/explorer'],['training','workspace/training'],['evaluation','workspace/evaluation'],['playground','workspace/playground'],['library','library'],['settings','settings']]){
    await send('Runtime.evaluate',{expression:'location.hash='+JSON.stringify('#/'+hash)});await pause(280);await send('Runtime.evaluate',{awaitPromise:true,expression:'document.fonts.ready.then(()=>window.scrollTo(0,0))'});if(['dataset','training','evaluation','playground'].includes(name)){const target={dataset:'.dataset-explorer',training:'.training-studio',evaluation:'.evaluation-studio',playground:'.model-playground'}[name];await send('Runtime.evaluate',{expression:`document.querySelector(${JSON.stringify(target)})?.scrollIntoView({block:'start'});window.scrollBy(0,-100)`});await pause(100)}
    const review=await send('Runtime.evaluate',{returnByValue:true,expression:JSON.stringify(name)+'&&({overflow:document.documentElement.scrollWidth>innerWidth+1,brokenImages:[...document.images].filter(i=>i.getClientRects().length&&i.complete&&!i.naturalWidth).length,background:getComputedStyle(document.body).backgroundColor})'});assert.equal(review.result.value.overflow,false,'Page overflow: '+name+' '+label);assert.equal(review.result.value.brokenImages,0,'Broken local image');reviews.push({page:name,viewport:label,...review.result.value});const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile('docs/phase-061-screenshots/'+name+'-'+label+'.png',Buffer.from(shot.data,'base64'));
   }
   await send('Runtime.evaluate',{expression:"location.hash='#/projects'"});await pause(200);await send('Runtime.evaluate',{expression:"[...document.querySelectorAll('.my-projects button')].find(b=>b.textContent.startsWith('New Project')).click()"});await pause(200);const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile('docs/phase-061-screenshots/onboarding-'+label+'.png',Buffer.from(shot.data,'base64'));await send('Runtime.evaluate',{expression:"document.querySelector('dialog[open]').dispatchEvent(new Event('cancel',{cancelable:true}))"});
  }
  await send('Runtime.evaluate',{expression:"location.hash='#/workspace/training'; console.log('PUBLIC_DEPENDENCY_PHASE_STARTED')"});await pause(200);await send('Page.reload',{ignoreCache:true});await pause(1000);const after=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(${browserRedesignAfter.toString()})()`});if(after.exceptionDetails)throw Error(JSON.stringify(after.exceptionDetails));await writeFile('docs/phase-061-browser-review.json',JSON.stringify({before:evaluation.result.value,after:after.result.value,viewports:reviews},null,2));console.log('REDESIGN_RESULT',JSON.stringify({before:evaluation.result.value,after:after.result.value,reviewedPages:reviews.length}));
 }
 if(playgroundMode){await send('Runtime.evaluate',{expression:"console.log('PUBLIC_DEPENDENCY_PHASE_STARTED')"});await send('Page.reload',{ignoreCache:true});await pause(1200);const after=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(${browserPlaygroundAfter.toString()})()`});if(after.exceptionDetails)throw Error(JSON.stringify(after.exceptionDetails));const proof={before:evaluation.result.value,after:after.result.value};await writeFile('node_modules/.tmp/phase6-browser-results.json',JSON.stringify(proof,null,2));console.log('PLAYGROUND_RESULT',JSON.stringify(proof));for(const [label,width,height]of [['desktop',1440,1000],['mobile',390,844]]){await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:label==='mobile'});const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(`node_modules/.tmp/phase6-playground-${label}.png`,Buffer.from(shot.data,'base64'))}}
 if(clusteringBenchmarkMode)await writeFile('node_modules/.tmp/phase1j-benchmarks.json',JSON.stringify(evaluation.result.value,null,2))
 if(nlpBenchmarkMode)await writeFile('node_modules/.tmp/phase1i-benchmarks.json',JSON.stringify(evaluation.result.value,null,2))
 if(regressionBenchmarkMode)await writeFile('node_modules/.tmp/phase1h-benchmarks.json',JSON.stringify(evaluation.result.value,null,2))
 if(tabularBenchmarkMode)await writeFile('node_modules/.tmp/phase1g-benchmarks.json',JSON.stringify(evaluation.result.value,null,2))
 if(startupMode)await writeFile(join(process.cwd(),'node_modules/.tmp/phase1e-startup-benchmark.json'),JSON.stringify(evaluation.result.value,null,2))
 if(datasetBenchmarkMode)await writeFile(join(process.cwd(),'node_modules/.tmp/phase1e-dataset-benchmark.json'),JSON.stringify(evaluation.result.value,null,2))
 if(cpuMode) assert.equal(evaluation.result.value.backend,'cpu')
 if(uiMode) {
  await send('Network.setBlockedURLs',{urls:[]})
  const retry=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{const {loadBackbone,getBackboneState}=await import('/src/ml/backbone.ts');await loadBackbone();return getBackboneState()})()`})
  if(retry.exceptionDetails) throw Error(JSON.stringify(retry.exceptionDetails))
  assert.equal(retry.result.value.status,'ready')
  console.log('MODEL_RETRY_RESULT',JSON.stringify(retry.result.value))
  const formats=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{
    const {prepareImage}=await import('/src/ml/preprocessing.ts');
    const {extractEmbedding}=await import('/src/ml/embeddings.ts');
    const {getMemory}=await import('/src/ml/runtime.ts');
    const baseline=getMemory().numTensors, results=[];
    const canvas=document.createElement('canvas');canvas.width=32;canvas.height=32;canvas.getContext('2d').fillRect(0,0,32,32);
    for(const mime of ['image/jpeg','image/png','image/webp']){
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,mime));
      const image=await prepareImage(new File([blob],'format-fixture',{type:mime}));
      try{const result=await extractEmbedding(image);if(!result.values.every(Number.isFinite))throw Error('Nonfinite values');results.push({mime,width:image.width,height:image.height,dimension:result.dimension,durationMs:result.durationMs})}finally{image.dispose()}
    }
    if(getMemory().numTensors!==baseline)throw Error('Tensor growth in format test');
    return {results,baseline,tensorsAfter:getMemory().numTensors};
  })()`})
  if(formats.exceptionDetails) throw Error(JSON.stringify(formats.exceptionDetails))
  assert.equal(formats.result.value.results.length,3)
  console.log('IMAGE_FORMAT_RESULT',JSON.stringify(formats.result.value))
 }
 assert.equal(writes.length,0,'Unexpected non-read network request during synthetic local data tests')
 assert.equal(payloads.length,0,'Unexpected request payload/image in URL')
 assert.equal(externalAfterReady.length,0,'External request during private evaluation/inference phase')
 for(const hostname of destinations)assert.ok(['127.0.0.1','localhost','tfhub.dev','www.kaggle.com','kaggle.com','storage.googleapis.com','cdn.jsdelivr.net'].includes(hostname),`Unexpected request destination ${hostname}`)
 console.log('NETWORK_RESULT',JSON.stringify({requests:networkRequests,nonReadRequests:writes.length,payloadRequests:payloads.length,destinations:[...destinations],externalDuringPrivatePhase:externalAfterReady.length}))
 completed=true
 await send('Browser.close').catch(()=>{/* Chrome may close the socket before acknowledging shutdown. */})
} finally { standaloneServer?.close();ws?.close();browser.kill();if(completed&&process.env.DATALAB_KEEP_TEST_PROFILE!=='1'){const root=resolve(process.cwd(),'node_modules/.tmp'),target=resolve(profile);assert.ok(target.startsWith(root+sep)&&target.slice(root.length+1).startsWith('dataset-browser-'),'Unsafe temporary profile path');await pause(500);await rm(target,{recursive:true,force:true,maxRetries:3,retryDelay:300}).catch(error=>console.log('Temporary profile retained:',error.code))} }
