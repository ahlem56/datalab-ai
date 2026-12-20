export const EXAMPLE_HTML=`<!doctype html>
<html lang="en"><meta charset="UTF-8"><title>DataLab model example</title>
<style>body{font:16px system-ui;max-width:800px;margin:40px auto;padding:16px}img{max-width:240px;max-height:200px}pre{white-space:pre-wrap}</style>
<h1>Independent local model inference</h1><p>The classification head needs its original MobileNet backbone. Model weights and images are processed locally.</p>
<input id="image" type="file" accept="image/jpeg,image/png,image/webp"><label>Abstention threshold <input id="threshold" type="number" min="0" max="1" step=".01" value=".7"></label><button id="predict" disabled>Predict</button><img id="preview" alt="Selected local image"><pre id="result">Loading pinned dependencies and model…</pre>
<script src="https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js"></script>
<script src="./inference.js"></script></html>`
// Trusted generated code, never evaluated by the archive importer.
export const EXAMPLE_JS=`'use strict';
(async()=>{
 const output=document.getElementById('result'),button=document.getElementById('predict'),input=document.getElementById('image'),preview=document.getElementById('preview'),threshold=document.getElementById('threshold');
 let image=null,url=null,last=null;
 const show=()=>{if(!last)return;const t=Number(threshold.value);if(!Number.isFinite(t)||t<0||t>1)throw Error('Threshold must be 0–1');output.textContent=JSON.stringify({...last,decision:last.scores[0].score>=t?last.scores[0].name:'Uncertain'},null,2)};
 try{
  const manifest=await(await fetch('../manifest.json')).json(),labels=await(await fetch('../labels.json')).json();
  if(manifest.formatVersion!=='1.0.0'||manifest.framework.version!=='4.22.0'||manifest.backbone.version!==2||manifest.backbone.alpha!==1||manifest.backbone.packageVersion!=='2.1.1'||manifest.preprocessing.version!=='mobilenet-2.1.1-rgb-native-api-v1')throw Error('Unsupported model/backbone/preprocessing');
  try{if(!await tf.setBackend('webgl'))await tf.setBackend('cpu')}catch{await tf.setBackend('cpu')}await tf.ready();
  const backbone=await mobilenet.load({version:2,alpha:1}),head=await tf.loadLayersModel('../model.json');
  output.textContent='Ready. Choose a local image.';
  input.onchange=async()=>{button.disabled=true;const file=input.files[0];if(!file)return;try{if(!file.size||file.size>10485760)throw Error('Image must be nonempty and at most 10 MiB');const b=new Uint8Array(await file.slice(0,12).arrayBuffer());const jpg=b[0]===255&&b[1]===216&&b[2]===255,png=[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v),webp=String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP';if(!jpg&&!png&&!webp)throw Error('Use JPG/PNG/WebP');if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(file);image=new Image();image.src=url;await image.decode();preview.src=url;button.disabled=false}catch(e){image=null;output.textContent=String(e)}};
  button.onclick=async()=>{if(!image)return;button.disabled=true;let embedding,prediction;try{const before=tf.memory().numTensors;embedding=tf.tidy(()=>backbone.infer(tf.browser.fromPixels(image,3),true));if(embedding.shape[1]!==manifest.classifier.inputDimension)throw Error('Feature/head mismatch');prediction=head.predict(embedding);const values=Array.from(await prediction.data());if(values.length!==labels.length||!values.every(Number.isFinite)||Math.abs(values.reduce((a,b)=>a+b,0)-1)>.001)throw Error('Invalid Softmax output');embedding.dispose();embedding=null;prediction.dispose();prediction=null;last={backend:tf.getBackend(),scores:labels.map(label=>({...label,score:values[label.index]})).sort((a,b)=>b.score-a.score||a.index-b.index),tensorsBefore:before,tensorsAfter:tf.memory().numTensors};window.datalabPrediction=last;show()}catch(e){output.textContent=String(e)}finally{if(embedding)embedding.dispose();if(prediction)prediction.dispose();button.disabled=false}};
  threshold.oninput=()=>{try{show()}catch(e){output.textContent=String(e)}};
  window.addEventListener('pagehide',()=>{if(url)URL.revokeObjectURL(url);head.dispose();if(backbone.model)backbone.model.dispose()},{once:true});
 }catch(e){output.textContent=String(e)}
})();`
export const EXAMPLE_README=`# DataLab portable model

This archive contains a real selected classification head, not MobileNet weights or source data. Serve the extracted directory over HTTP; do not open index.html as a file URL.

For example, with Node.js/npm installed, run: npx --yes http-server@14.1.1 . -p 8080
Then open http://localhost:8080/example/ . This is a local static server, not an ML backend.

The independent example uses pinned TensorFlow.js 4.22.0 and MobileNet package 2.1.1 from jsDelivr, plus the package's original MobileNet V2 alpha 1.0 TF Hub backbone. Internet access may be required; this archive is not claimed fully offline-capable. The head alone cannot accept raw images.

Image pixels remain local. labels.json fixes class order. Scores are not calibrated confidence and thresholding does not reliably identify unknown objects. No optimizer state or source images/embeddings are included. evaluation.json, if present, contains sanitized historical aggregates, not a newly verified local benchmark. Inspect licenses and Model Card; user licenses are not invented.

SHA-256 checksums detect corruption, not authenticity. DataLab never executes imported example code. Run external examples only after reviewing and trusting their origin. Re-exporting an imported record regenerates DataLab's own example rather than carrying forward uploaded scripts.
`
