// Serialized into Chromium. All fixture data is synthetic; this does not exercise the user's TrashNet files.
export async function browserArchitectureBeforeReload(train, persistence, fixture, legacyArchive){
 const assert=(value,message)=>{if(!value)throw Error(message)}
 await window.__legacyDatabaseSeed
 const source=await(await fetch('/src/features/project-type-prototype/ProjectTypeSelector.tsx')).text(),url=[...source.matchAll(/from\s+["']([^"']+)["']/g)].find(row=>row[1].split('?')[0]==='/src/ml/engines/registry.ts')[1],{engineRegistry,imageWorkflow}=await import(url)
 assert(engineRegistry.discover().filter(item=>item.status==='available').length===5,'Planned engines became operational')
 assert(engineRegistry.discover().every(item=>item.status==='available'),'An implemented engine is unavailable')
 const repo=imageWorkflow.repository,registry=imageWorkflow.registry,{canonicalJSON}=await import('/src/ml/core/serialization/json.ts'),{predictHead}=await import('/src/ml/inference/headPrediction.ts')
 await repo.refresh();const original=await repo.database.models.get(fixture.record.id)
 assert(canonicalJSON(original)===canonicalJSON(fixture.record),'Schema upgrade changed old record')
 assert(repo.database.verno===7&&repo.database.backendDB().version===70,'Additive database upgrade failed')
 const first=await imageWorkflow.persistence.restore(fixture.record.id),lease=registry.acquire(first.id)
 const scores=(await predictHead(lease.model,new Float32Array(fixture.reference),1,fixture.reference.length,fixture.scores.length)).scores[0];lease.release()
 const maximum=Math.max(...scores.map((value,index)=>Math.abs(value-fixture.scores[index])));assert(maximum<=.001,'Legacy record prediction changed')
 assert(registry.resolveMetadata(first.id).training.history.length===5&&registry.resolveMetadata(first.id).evaluations.length===1,'Legacy histories lost');registry.clear()
 const blob=new Blob([Uint8Array.from(atob(legacyArchive),char=>char.charCodeAt(0))]),imported=await imageWorkflow.persistence.import(blob),second=await imageWorkflow.persistence.restore(imported.recordId),other=registry.acquire(second.id)
 const zipScores=(await predictHead(other.model,new Float32Array(fixture.reference),1,fixture.reference.length,fixture.scores.length)).scores[0];other.release();const zipDifference=Math.max(...zipScores.map((value,index)=>Math.abs(value-scores[index])));assert(zipDifference<=.001,'Old ZIP changed decisions');registry.clear();await repo.delete(imported.recordId)
 // Test the generic serializer registry too, independently of the legacy repository facade.
 const wrapped=await imageWorkflow.serialization.wrap(await repo.get(fixture.record.id)),decoded=await imageWorkflow.serializers.restore(wrapped),temporary=registry.acquire(decoded.id)
 const envelopeScores=(await predictHead(temporary.model,new Float32Array(fixture.reference),1,fixture.reference.length,fixture.scores.length)).scores[0];temporary.release();registry.clear();assert(Math.max(...envelopeScores.map((v,i)=>Math.abs(v-scores[i])))<=.001,'Envelope adapter changed old head')
 const recordHash=canonicalJSON(original);sessionStorage.setItem('phase1f-legacy-record',JSON.stringify({id:fixture.record.id,recordHash}))
 const result=await persistence(train)
 const {exportModelArchive}=await import('/src/ml/export/modelArchive.ts'),envelope=await imageWorkflow.serialization.serialize(imageWorkflow.handle(result.equivalence.modelId)),bytes=new Uint8Array(await(await exportModelArchive(envelope)).arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return {...result,envelopeArchive:btoa(binary),legacyCompatibility:{schemaNativeBefore:10,schemaNativeAfter:70,originalRecordUnchanged:canonicalJSON(await repo.database.models.get(fixture.record.id))===recordHash,legacyRecordMaximumDifference:maximum,legacyZIPMaximumDifference:zipDifference,legacyHistoriesPreserved:true,fixtureKind:'Phase 1E actual CPU head; synthetic numerical embeddings, not real-photo equivalence'},projectSelector:{tasks:5,available:5,planned:0}}
}
export async function browserArchitectureAfterReload(persistence){
 const result=await persistence(),state=JSON.parse(sessionStorage.getItem('phase1f-legacy-record'))
 const source=await(await fetch('/src/features/persistence-prototype/SavedModels.tsx')).text(),url=[...source.matchAll(/from\s+["']([^"']+)["']/g)].find(row=>row[1].split('?')[0]==='/src/ml/engines/registry.ts')[1],{imageWorkflow}=await import(url),{canonicalJSON}=await import('/src/ml/core/serialization/json.ts')
 const original=await imageWorkflow.repository.database.models.get(state.id)
 if(canonicalJSON(original)!==state.recordHash)throw Error('Original Phase 1E record was changed by later workflow')
 // Explicit test cleanup, after asserting migration/import/unload did not alter or delete this record.
 await imageWorkflow.repository.delete(state.id);sessionStorage.removeItem('phase1f-legacy-record')
 return {...result,legacyRecordSurvivedCompleteWorkflow:true,legacyCopyRemovedOnlyByExplicitTestCleanup:true}
}
