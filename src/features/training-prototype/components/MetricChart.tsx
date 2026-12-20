import type { TrainingHistory } from '../../../ml/training/types'
export function MetricChart({history,kind}:{history:TrainingHistory;kind:'accuracy'|'loss'}) {
  if(!history.length)return <p>No {kind} measurements yet.</p>
  const train=history.map((metric)=>kind==='accuracy'?metric.accuracy:metric.loss)
  const validation=history.map((metric)=>kind==='accuracy'?metric.validationAccuracy:metric.validationLoss)
  const max=kind==='accuracy'?1:Math.max(.01,...train,...validation)*1.05
  const points=(values:number[])=>values.map((value,index)=>`${40+index/Math.max(1,values.length-1)*500},${200-value/max*170}`).join(' ')
  return <figure><figcaption>{kind==='accuracy'?'Accuracy (0–1)':'Loss'} · <span className="train-legend">Training</span> / <span className="validation-legend">Validation</span></figcaption>
    <svg viewBox="0 0 570 235" role="img" aria-label={`${kind} by completed epoch; exact values are in the metrics table`}>
      <path d="M40 20 V200 H550" fill="none" stroke="var(--line-strong,#48484e)" />
      <text x="4" y="30">{max.toFixed(2)}</text><text x="18" y="203">0</text><text x="40" y="225">Epoch 1</text><text x="460" y="225">Epoch {history.length}</text>
      <polyline points={points(train)} fill="none" stroke="var(--accent,#8ba5f5)" strokeWidth="3" />
      <polyline points={points(validation)} fill="none" stroke="var(--warning,#e7be7c)" strokeWidth="3" strokeDasharray="6 3" />
      {train.map((value,index)=><circle key={index} cx={40+index/Math.max(1,train.length-1)*500} cy={200-value/max*170} r="3" fill="var(--accent,#8ba5f5)"><title>{`Epoch ${index+1}: training ${kind} ${value.toFixed(4)}`}</title></circle>)}
      {validation.map((value,index)=><circle key={index} cx={40+index/Math.max(1,validation.length-1)*500} cy={200-value/max*170} r="3" fill="var(--warning,#e7be7c)"><title>{`Epoch ${index+1}: validation ${kind} ${value.toFixed(4)}`}</title></circle>)}
    </svg>
    <p className="hint">Measured after each completed epoch. Training uses the learning examples; validation uses the held-out validation partition. Exact values remain in the metrics table.</p>
  </figure>
}
