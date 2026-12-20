import {FEATURE_STANDALONE_RUNTIME} from '../../tabular/standalone'
// Trusted literal source: production minification must never rename its helper references.
// Imported archive scripts are ignored; every export regenerates this implementation.
export const TABULAR_STANDALONE_RUNTIME=FEATURE_STANDALONE_RUNTIME+String.raw`
function portablePredict(model,input){
 const ensure=(value,message)=>{if(!value)throw Error(message)};
 const fitted=model.fitted,{values,warnings}=portableTransform(fitted,input);
 let scores;
 if(model.learned.kind==='logistic-regression'){
  const logits=model.learned.bias.map((bias,c)=>values.reduce((sum,v,d)=>sum+v*model.learned.weights[c*values.length+d],bias));
  ensure(logits.every(Number.isFinite),'Numerical score overflow.');const maximum=Math.max(...logits),exps=logits.map(z=>Math.exp(z-maximum)),sum=exps.reduce((a,b)=>a+b,0);scores=exps.map(v=>v/sum);
 }else{
  scores=Array(model.classes).fill(0);
  for(const root of model.learned.roots){let node=root;while(node.feature!==undefined)node=values[node.feature]<=node.threshold?node.left:node.right;const total=node.counts.reduce((a,b)=>a+b,0);node.counts.forEach((n,c)=>scores[c]+=n/total)}
  scores=scores.map(v=>v/model.learned.roots.length);
 }
 const index=scores.indexOf(Math.max(...scores));return {index,label:fitted.labels[index],scores,warnings};
}
`
