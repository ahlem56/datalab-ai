import {taskGoals} from '../../app/taskGoals'
import { useSyncExternalStore } from 'react'
import { engineRegistry } from '../../ml/engines/registry'
import { experiments } from '../../ml/core/lifecycle/experiments'
import type { MLTask } from '../../ml/core/types/domain'
import {TaskArt} from '../../components/Visuals'
export function ProjectTypeSelector({ onOpen }: { onOpen: (task: MLTask) => void }) {
  const records = useSyncExternalStore(experiments.subscribe, experiments.getSnapshot)
  return <main className="project-type-prototype"><p className="eyebrow">FIVE ENGINES / ONE WORKSPACE</p><h1>What would you like your AI to do?</h1><p>Start with your goal. Each engine works locally with your own examples, and every project follows the same guided workflow.</p>
    <div className="engine-catalog">{engineRegistry.discover().map(entry => <section key={entry.task} data-task={entry.task}><TaskArt task={entry.task}/><span className="ui-badge">{entry.name}</span><h2>{taskGoals[entry.task].goal}</h2><p>{taskGoals[entry.task].example}</p><p className="hint">{entry.inputFormats.join(' / ')} · {entry.paradigm}</p>
      <button className="ui-button primary" disabled={entry.status!=='available'} onClick={()=>{try{sessionStorage.setItem('datalab-create-task',entry.task)}catch{/* Optional selection hint. */}engineRegistry.require(entry.task);onOpen(entry.task)}}>Create a project <span aria-hidden="true">↗</span></button>
      {entry.engine && <details data-expert><summary>Engine capabilities and hyperparameters</summary><p>{entry.description}</p><p>Algorithms: {entry.algorithms.map(algorithm=>algorithm.name).join(', ')}</p><pre>{JSON.stringify({ engineId: entry.engine.id, capabilities: entry.engine.capabilities, algorithms: entry.algorithms }, null, 2)}</pre></details>}
      <details data-expert><summary>Original engine access</summary><button disabled={entry.status !== 'available'} onClick={() => { engineRegistry.require(entry.task); onOpen(entry.task) }}>{entry.status === 'available' ? entry.task==='tabular-classification'||entry.task==='regression'||entry.task==='text-classification'||entry.task==='clustering'?'Open My Projects':'Open existing workflow' : 'Engine unavailable'}</button></details>
    </section>)}</div>
    <details data-expert><summary>Shared experiment tracking</summary><p>{records.length} actual run records. Metrics remain specific to their task; accuracy, R² and silhouette are not comparable.</p><table><thead><tr><th>Run</th><th>Task / algorithm</th><th>State</th><th>Snapshot</th><th>Duration</th></tr></thead><tbody>{records.map(run => <tr key={run.id}><td>{run.id}</td><td>{run.task} / {run.algorithmId}</td><td>{run.state}</td><td>{run.snapshotId ?? 'Unavailable'}</td><td>{run.durationMs.toFixed(1)} ms</td></tr>)}</tbody></table></details>
  </main>
}
