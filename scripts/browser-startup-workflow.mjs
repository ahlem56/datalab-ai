export async function browserStartupBenchmark(){
 const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 const source=await(await fetch('/src/features/benchmark-prototype/BenchmarkPrototype.tsx')).text(),url=[...source.matchAll(/from\s+["']([^"']+)["']/g)].find(row=>row[1].split('?')[0]==='/src/ml/benchmark/benchmarkReport.ts')[1],{benchmarkLedger}=await import(url)
 void (location.hash='#/workspace/benchmark');await pause(100)
 const button=[...document.querySelectorAll('button')].find(item=>item.textContent==='Measure runtime & backbone initialization');if(!button||button.disabled)throw Error('Startup button unavailable');button.click()
 for(let i=0;i<1800;i++){const record=benchmarkLedger.getSnapshot().find(row=>row.operation==='runtime-backbone-initialization');if(record){if(record.status!=='measured')throw Error(record.error);if(!(record.data.pageRuntimeInitializationMs>=0)||!(record.data.pageBackboneLoadMs>0))throw Error('Missing original page initialization timings');return record}await pause(50)}
 throw Error('Startup benchmark timed out')
}
