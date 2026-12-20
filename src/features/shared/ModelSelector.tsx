import { useSyncExternalStore } from 'react'
import { modelRegistry } from '../../ml/training/modelRegistry'
export function ModelSelector({value,onChange,disabled=false}:{value:string;onChange:(value:string)=>void;disabled?:boolean}){
  useSyncExternalStore(modelRegistry.subscribe,modelRegistry.getSnapshot)
  const models=modelRegistry.list(),artifact=models.find(item=>item.id===value)
  return <>{artifact?.origin&&<p>{artifact.origin.kind==='imported'?'Imported':'Restored'} head · persistent copy {artifact.origin.recordId} · original model {artifact.origin.originalModelId}. Historical metrics describe the original experiment.</p>}<label>Trained model<select aria-label="Trained model" value={value} disabled={disabled||!models.length} onChange={event=>onChange(event.target.value)}>
    {!models.length&&<option value="">Train a model first</option>}{models.map(item=><option key={item.id} value={item.id}>Run {item.runId.slice(0,8)} · epoch {item.checkpoint.epoch} · validation {(item.checkpoint.metrics.validationAccuracy*100).toFixed(1)}%</option>)}
  </select></label>{artifact&&<div className="hint"><p>Run {artifact.runId} · {artifact.training?.startedAt ?? 'Date not recorded'} · snapshot {artifact.snapshotId}</p><p>Frozen classes: {artifact.mapping.map(entry=>entry.name).join(', ')} · checkpoint {artifact.checkpoint.epoch} · validation loss {artifact.checkpoint.metrics.validationLoss.toFixed(6)}</p>{artifact.training&&<p>{artifact.training.config.epochs} epochs / batch {artifact.training.config.batchSize} / LR {artifact.training.config.learningRate}</p>}</div>}</>
}
