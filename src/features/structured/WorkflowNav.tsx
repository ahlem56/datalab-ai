import {navigateTo} from '../../app/navigation'
import type {ReactNode} from 'react'
import {useSyncExternalStore} from 'react'
import {interfacePreference} from '../../app/interfacePreference'

const steps = [
  {label:'Add your data', keys:['overview','dataset','explorer','quality'], help:'Add your data, then check that the rows, text or images look right.'},
  {label:'Prepare your data', keys:['features','preprocessing','preparation','vocabulary'], help:'Choose the inputs the model can use. A target or label is the answer you want it to learn. Scaling puts numbers on comparable ranges.'},
  {label:'Train your AI', keys:['training','comparison','count'], help:'Training learns patterns from your examples. Start with the default settings; advanced options are optional.'},
  {label:'Check your results', keys:['evaluation','errors','residuals','visualization','profiles'], help:'Check how well the model works. Validation data helps you compare choices; test data checks performance on examples kept out of training.'},
  {label:'Use your AI', keys:['playground','inference','saved'], help:'Try a new example, predict a batch or keep a reusable model ZIP. Predictions are estimates, not guaranteed answers. Model ZIPs do not contain your original dataset.'},
]

export function TechnicalDetails({children}:{children:ReactNode}) {
  const mode=useSyncExternalStore(interfacePreference.subscribe,interfacePreference.getSnapshot)
  return <details className="technical-details" data-interface-controlled open={mode==='expert'?true:undefined}><summary>Technical details &amp; recorded results</summary><pre>{children}</pre></details>
}

export function WorkflowNav({tabs,active,onSelect,busy=false,modelReady=false,prepared,loadedModels=0,hasData=false,evaluated=false}:{tabs:readonly (readonly string[])[];active:string;onSelect:(key:string)=>void;busy?:boolean;modelReady?:boolean;prepared?:boolean;loadedModels?:number;hasData?:boolean;evaluated?:boolean}) {
  const select=(key:string)=>{onSelect(key);navigateTo({page:'workspace',step:key})}
  const clustering=tabs.some(([key])=>key==='count')
  const available=steps.map(step=>({...step,tabs:tabs.filter(([key])=>step.keys.includes(key))})).filter(step=>step.tabs.length)
  const index=available.findIndex(step=>step.tabs.some(([key])=>key===active)),current=available[index]
  const next=available[index+1],destination=next?.tabs[0],nextLabel=next?.label
  const completed=[hasData,!!prepared,modelReady,evaluated,false],ready=index===0?hasData:index===1?!!prepared:modelReady
  const advanced=tabs.filter(([key])=>!steps.some(step=>step.keys.includes(key)))
  return <div className="workflow-navigation" data-testid="guided-workflow">
    <nav className="workflow-steps" aria-label="Learning workflow">{available.map((step,i)=><button key={step.label} title={step.help} type="button" disabled={busy} data-complete={completed[i]?'true':'false'} aria-current={index===i?'step':undefined} onClick={()=>select(step.tabs[0][0])}><span className="step-number">{completed[i]?'✓':i+1}</span><span>{step.label}<small>{index===i?'CURRENT STEP':completed[i]?'COMPLETED':'UP NEXT'}</small></span></button>)}</nav>
    {current&&<><div className="workflow-guidance"><div><strong>{clustering&&current.label==='Train your AI'?'Fit clusters':clustering&&current.label==='Use your AI'?'Assign a group':current.label}</strong><p>{clustering?current.label==='Prepare your data'?'Choose the columns used to compare records. There is no target or correct-answer column. Scaling keeps large numerical units from dominating distances.':current.label==='Train your AI'?'K-Means fits centers to groups of similar records. Start with the defaults, then compare K (the number of groups).':current.label==='Check your results'?'Inspect group sizes, distances and silhouette (how separated the groups are). This is cluster analysis, not classification accuracy.':current.label==='Use your AI'?'Assign a new record to its nearest fitted center. Distances are not confidence scores.':current.help:current.help}</p><small>{busy?'Working on your request. Please wait; cancellation remains available below.':current.label==='Train your AI'&&modelReady?(evaluated?'Model loaded; evaluation recorded. Continue to inspect the results.':'Model loaded; not evaluated on the current snapshot yet.'):destination?`When you finish here, continue to ${nextLabel?.toLowerCase()}.`:'Keep your ZIP somewhere safe. You can return to any step at any time.'}</small></div>{destination&&<button type="button" className="next-step" disabled={busy||!ready} title={!ready?'Complete the prerequisite shown below before continuing.':undefined} onClick={()=>select(destination[0])}>Next step: {nextLabel} →</button>}</div><nav hidden={current.tabs.length===1} className="workflow-tabs" aria-label={`${current.label} sections`}>{current.tabs.map(([key,label])=><button type="button" key={key} aria-pressed={active===key} disabled={busy} onClick={()=>select(key)}>{label}</button>)}</nav></>}
    {!!advanced.length&&<details className="workflow-advanced"><summary>Advanced tools &amp; diagnostics</summary><nav aria-label="Advanced tools">{advanced.map(([key,label])=><button key={key} type="button" disabled={busy} aria-pressed={active===key} onClick={()=>select(key)}>{label}</button>)}</nav></details>}
    {current?.label==='Train your AI'&&prepared===false&&<p className="prerequisite-note">Training is unavailable until you prepare the current dataset. Return to Prepare Data, select the inputs, then prepare.</p>}
    {loadedModels>=3&&<p className="prerequisite-note">All three model slots are in use. Unload a runtime model in Saved Models / Export before training or restoring another. Saved copies are retained.</p>}
    {current?.label==='Use your AI'&&!modelReady&&<p className="prerequisite-note">Select a trained or restored model to enable prediction and model export. You can restore a saved copy without retraining.</p>}
    <details className="workflow-glossary"><summary>New to machine learning? Quick glossary</summary><dl><dt>Dataset</dt><dd>Your collection of examples.</dd><dt>Feature</dt><dd>An input used to compare examples or learn a pattern.</dd><dt>Label / target</dt><dd>The answer to learn from, such as a category or price. Clustering does not need one.</dd><dt>Training / fitting</dt><dd>Learning model parameters from examples.</dd><dt>Validation / test</dt><dd>Examples kept separate to compare choices or assess predictions. Repeatedly tuning on them can overstate performance.</dd><dt>Prediction</dt><dd>Applying a trained model to a new example.</dd></dl></details>
    {busy&&<p role="status" className="ui-status">Processing… Your current step will update when it is ready.</p>}
  </div>
}
