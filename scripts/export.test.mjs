import { test } from 'node:test'
import assert from 'node:assert/strict'
import { zipSync, unzipSync } from 'fflate'
import { makeTrainedFixture } from './ml-fixtures.mjs'
import { serializeModel } from '../src/ml/persistence/modelSerializer.ts'
import { exportArtifact } from '../src/ml/export/modelExporter.ts'
import { validateArchive } from '../src/ml/export/archiveValidator.ts'
import { sha256 } from '../src/ml/persistence/integrityValidator.ts'
import { deserializeModel } from '../src/ml/persistence/modelDeserializer.ts'
import { predictHead } from '../src/ml/inference/headPrediction.ts'
const details={name:'Portable fixture',description:'',intendedUse:'Test',datasetProvenance:'Synthetic',license:'Unknown'}
test('ZIP actual weights and complete portable bundle round-trip, corruption and traversal rejected',async()=>{
 const f=await makeTrainedFixture()
 try{
  const a=await serializeModel(f.result.artifact.id,details,f.registry),out=await exportArtifact(a),restored=(await validateArchive(out.blob)).artifact
  assert.equal(out.files.length,14);assert.deepEqual(restored.weightData,a.weightData);assert.deepEqual(restored.manifest.classes,a.manifest.classes)
  const model=await deserializeModel(restored),lease=f.registry.acquire(f.result.artifact.id)
  try{const x=new Float32Array([2,0,0]),before=await predictHead(lease.model,x,1,3,3),after=await predictHead(model,x,1,3,3);assert.deepEqual(before.scores,after.scores)}finally{lease.release();model.dispose()}
  const files=unzipSync(new Uint8Array(await out.blob.arrayBuffer()));assert.ok(new TextDecoder().decode(files['model-card.md']).includes('Unknown'))
  files['weights.bin'][0]^=1;await assert.rejects(validateArchive(new Blob([zipSync(files)])))
  await assert.rejects(validateArchive(new Blob([zipSync({'../evil.js':new Uint8Array([1])})])))
  await assert.rejects(validateArchive(new Blob([new Uint8Array(16*1024*1024+1)])))
 }finally{f.registry.clear()}
})
test('untrusted archive scripts stay inert; duplicate paths and dishonest expansion are rejected',async()=>{
 const f=await makeTrainedFixture()
 try{
  const a=await serializeModel(f.result.artifact.id,details,f.registry),out=await exportArtifact(a),files=unzipSync(new Uint8Array(await out.blob.arrayBuffer()))
  files['example/inference.js']=new TextEncoder().encode('globalThis.__archiveExecuted=true;throw Error("executed")')
  const checks=JSON.parse(new TextDecoder().decode(files['checksums.json']));checks.files['example/inference.js']=await sha256(files['example/inference.js']);files['checksums.json']=new TextEncoder().encode(JSON.stringify(checks))
  const inspected=await validateArchive(new Blob([zipSync(files)]));assert.equal(globalThis.__archiveExecuted,undefined)
  const regenerated=unzipSync(new Uint8Array(await(await exportArtifact(inspected.artifact)).blob.arrayBuffer()));assert.ok(!new TextDecoder().decode(regenerated['example/inference.js']).includes('__archiveExecuted'))
  // Forge a duplicate path in BOTH local and central headers, preserving path length.
  const duplicate=zipSync(files),needle=new TextEncoder().encode('manifest.json'),replacement=new TextEncoder().encode('metadata.json')
  for(let i=0;i<duplicate.length-needle.length;i++)if(needle.every((v,j)=>duplicate[i+j]===v))duplicate.set(replacement,i)
  await assert.rejects(validateArchive(new Blob([duplicate])))
  files['example/inference.js']=new Uint8Array(3*1024*1024)
  await assert.rejects(validateArchive(new Blob([zipSync(files,{level:9})])),/limits/)
  // A supported path with a small declared size but compressed output >2 MiB.
  const bomb=zipSync(files,{level:9}),view=new DataView(bomb.buffer,bomb.byteOffset,bomb.byteLength)
  for(let i=0;i<bomb.length-46;i++){const signature=view.getUint32(i,true);if(signature===0x04034b50||signature===0x02014b50){const local=signature===0x04034b50,nameAt=i+(local?30:46),length=view.getUint16(i+(local?26:28),true),name=new TextDecoder().decode(bomb.subarray(nameAt,nameAt+length));if(name==='example/inference.js')view.setUint32(i+(local?22:24),10,true)}}
  await assert.rejects(validateArchive(new Blob([bomb])),/size|exceeded/)
 }finally{f.registry.clear()}
})
