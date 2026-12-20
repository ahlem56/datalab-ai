export type TrainingTask='image-classification'|'tabular-classification'|'regression'|'text-classification'|'clustering'
export interface TrainingStudioState {advanced?:boolean;selected?:string;compared?:readonly string[];names?:Readonly<Record<string,string>>}
export interface DatasetFacts {samples:number;dimensions:number;classes?:number;imbalanced?:boolean;categorical?:number;numeric?:number;averageTextLength?:number}
export interface AlgorithmGuide {id:string;name:string;description:string;use:string;advantage:string;limitation:string;complexity:string;parameters:string}
const guide=(id:string,name:string,description:string,use:string,advantage:string,limitation:string,complexity:string,parameters:string):AlgorithmGuide=>({id,name,description,use,advantage,limitation,complexity,parameters})
export const ALGORITHMS:Record<TrainingTask,readonly AlgorithmGuide[]>={
 'image-classification':[guide('mobilenet-head','MobileNet V2 + classification head','Learns your image categories using frozen visual features.','Labeled image collections.','Reuses pretrained visual features.','The visual backbone stays frozen; unfamiliar images can be difficult.','Higher','Epochs, batch size, learning rate, initialization seed. Head width 128 and dropout 0.2 are fixed.')],
 'tabular-classification':[
 guide('logistic-regression','Logistic Regression','A simple weighted combination of your inputs predicts a category.','A first spreadsheet baseline.','Compact and relatively easy to inspect.','Can miss complex relationships.','Lower','Learning rate, maximum iterations, L2 regularization, convergence tolerance.'),
 guide('decision-tree','Decision Tree','Learns a sequence of if/then decisions.','Exploring thresholds and interactions.','Captures nonlinear relationships.','A deep tree can memorize the training rows.','Medium','Maximum depth, minimum split samples, minimum leaf samples.'),
 guide('random-forest','Random Forest','Combines several decision trees.','Exploring complex spreadsheet relationships.','Can capture varied interactions.','Uses more memory and computation than one tree.','Higher','Tree count, depth, leaf/split samples, features per split, seed.')],
 regression:[guide('linear-regression','Linear Regression','Predicts a number using weighted inputs.','A first numerical baseline.','Fast direct fit; no artificial epochs.','Linear relationships may be too simple; correlated inputs can be unstable.','Lower','Fit intercept and numerical rank tolerance.'),guide('ridge-regression','Ridge Regression','A linear model that limits very large weights.','Many or correlated encoded inputs.','Regularization can stabilize a linear fit.','The amount of regularization needs validation.','Lower','Ridge alpha, fit intercept, rank tolerance.'),guide('random-forest-regressor','Random Forest Regression','Averages predictions from decision trees.','Exploring nonlinear numerical relationships.','Handles interactions without a linear assumption.','More expensive; poor at extrapolating beyond observed targets.','Higher','Tree count, depth, leaf/split samples, features per split, seed.')],
 'text-classification':[guide('tfidf-naive-bayes','Multinomial Naive Bayes','Uses the words in a document to predict a category.','An efficient first text baseline.','Fits sparse word counts efficiently.','Word independence is an approximation; scores are not calibrated.','Lower','Smoothing alpha and empirical or uniform class prior.'),guide('tfidf-logistic-regression','Logistic Regression','Learns category weights for the existing TF-IDF vocabulary.','Comparing another sparse text baseline.','Learns discriminative word weights.','More optimizer work; vocabulary and language coverage still matter.','Medium','Learning rate, maximum iterations, L2 regularization, tolerance.')],
 clustering:[guide('k-means','K-Means','Groups similar rows without correct-answer labels.','Exploring compact groups in scaled numerical space.','Simple distance-based assignments.','Requires K; sensitive to scaling, outliers and non-spherical groups.','Medium','K, initializations, iteration limit, centroid tolerance, seed.')]
}
export function recommend(task:TrainingTask,facts:DatasetFacts){
 let id=ALGORITHMS[task][0].id,reason=task==='image-classification'?'This is the supported image architecture; only the head is fitted.':task==='text-classification'?'Naive Bayes is an efficient starting point for the existing sparse vocabulary.':task==='clustering'?'K-Means is the supported grouping algorithm. Review scaling and compare a few K values.':task==='regression'?'Start with a simple linear numerical baseline.':'Start with a simple category baseline before trying more complex trees.'
 if(task==='regression'&&facts.dimensions>=Math.max(10,facts.samples/5)){id='ridge-regression';reason='There are many encoded inputs relative to training rows. Ridge adds regularization; compare validation errors before choosing.'}
 if(task==='tabular-classification'&&facts.samples>=1000&&facts.dimensions>=12){id='random-forest';reason='This larger table has many encoded inputs. A forest is worth exploring for interactions; retain a simple logistic baseline too.'}
 const observations:string[]=[]
 if(facts.samples<100)observations.push('Fewer than 100 fitting samples: validation may be sensitive to the split. Consider more independent data.')
 if(facts.imbalanced)observations.push('Class counts are uneven. Inspect macro F1 and minority recall alongside accuracy.')
 if(facts.classes&&facts.classes>5)observations.push('Several categories need sufficient examples in every partition.')
 if(facts.categorical)observations.push(`${facts.categorical} categorical inputs expand into encoded features; review the prepared dimension.`)
 if(facts.averageTextLength!==undefined&&facts.averageTextLength<30)observations.push('Short documents may have limited word coverage. Review representative texts and vocabulary.')
 return {id,reason,observations}
}
export interface ExperimentView {id:string;algorithm:string;status:string;startedAt:string;durationMs:number;snapshot:string;compatibility:string;config:Readonly<Record<string,unknown>>;metrics:Readonly<Record<string,number|null|undefined>>;baseline?:Readonly<Record<string,number|null|undefined>>;bytes?:number;available:boolean;saved:boolean;error?:string;history?:readonly {step:number;value:number}[];historyLabel?:string;converged?:boolean;limitReached?:boolean;bestEpoch?:number;gap?:number;clusterSizes?:readonly number[];selectionMetric?:string;direction?:'min'|'max'}
export function comparison(runs:readonly ExperimentView[]){
 if(runs.length<2)return {compatible:false,reason:'Select at least two completed experiments.',ranked:[] as ExperimentView[]}
 if(runs.some(r=>r.status!=='completed'))return {compatible:false,reason:'Only completed experiments can be compared.',ranked:[] as ExperimentView[]}
 if(runs.some(r=>!r.compatibility||r.compatibility!==runs[0].compatibility))return {compatible:false,reason:'Different data, preprocessing, partitions or protocol. Results are shown for inspection only; no ranking.',ranked:[] as ExperimentView[]}
 const metric=runs[0].selectionMetric,direction=runs[0].direction
 if(!metric||!direction||runs.some(r=>r.selectionMetric!==metric||r.direction!==direction||!Number.isFinite(r.metrics[metric])))return {compatible:true,reason:'Compatible provenance. No shared validation selection metric is available; no ranking.',ranked:[] as ExperimentView[]}
 return {compatible:true,reason:`Same frozen data and protocol. Ordered by validation ${metric}; differences are descriptive, not statistically significant.`,ranked:[...runs].sort((a,b)=>(Number(a.metrics[metric])-Number(b.metrics[metric]))*(direction==='min'?1:-1))}
}
export interface Diagnostic {observed:string;meaning:string;next:string}
export function diagnostics(run:ExperimentView):Diagnostic[]{
 const result:Diagnostic[]=[]
 if(run.gap!==undefined&&run.gap>.15)result.push({observed:`Training accuracy exceeds validation by ${(100*run.gap).toFixed(1)} percentage points.`,meaning:'This can indicate overfitting or a distribution difference.',next:'Review independent data and compare a simpler configuration on validation.'})
 if(run.limitReached||run.converged===false)result.push({observed:'The recorded fit reached its iteration limit or did not converge.',meaning:'The solver may need a different setting; this is not a proven cause of poor results.',next:'Review scaling and tolerance, then compare a bounded iteration change.'})
 const accuracy=run.metrics.accuracy,base=run.baseline?.accuracy,rmse=run.metrics.RMSE,baseRMSE=run.baseline?.RMSE
 if(typeof accuracy==='number'&&typeof base==='number'&&accuracy<=base||typeof rmse==='number'&&typeof baseRMSE==='number'&&rmse>=baseRMSE)result.push({observed:'Validation did not improve on the recorded baseline.',meaning:'The chosen inputs or model may not add useful signal on this split.',next:'Review features, labels and coverage before trying more complexity.'})
 if(typeof accuracy==='number'&&accuracy<.5)result.push({observed:'Validation accuracy is below 50%.',meaning:'This value needs class counts and the baseline for context; it alone does not prove underfitting.',next:'Inspect macro F1, class coverage and representative inputs.'})
 if(typeof run.metrics.silhouette==='number'&&run.metrics.silhouette<.2)result.push({observed:`Silhouette is ${run.metrics.silhouette.toFixed(3)}.`,meaning:'Groups may overlap in this feature space.',next:'Review scaling, input choice and a small K exploration; groups need domain review.'})
 return result
}
export function progressPercent(completed?:number,total?:number){return typeof completed==='number'&&Number.isFinite(completed)&&typeof total==='number'&&Number.isFinite(total)&&total>0?Math.min(100,Math.max(0,100*completed/total)):undefined}
export async function sequentialCompare<T>(configs:readonly T[],options:{signal:AbortSignal;identity:()=>string;capacity:()=>number;run:(config:T)=>Promise<void>;progress:(done:number,total:number)=>void}){
 if(configs.length<2||configs.length>3)throw Error('Quick Compare requires two or three experiments.')
 if(options.capacity()<configs.length)throw Error('Not enough model capacity for this comparison. Save and unload models first.')
 const identity=options.identity();if(!identity)throw Error('Prepare a current frozen snapshot first.')
 for(let i=0;i<configs.length;i++){if(options.signal.aborted)throw Error('Quick Compare cancelled; completed runs remain available.');if(options.identity()!==identity)throw Error('Prepared data changed; comparison stopped.');await options.run(configs[i]);options.progress(i+1,configs.length)}
}
