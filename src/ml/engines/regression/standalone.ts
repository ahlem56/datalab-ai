import {FEATURE_STANDALONE_RUNTIME} from '../../tabular/standalone'
export const REGRESSION_STANDALONE_RUNTIME=FEATURE_STANDALONE_RUNTIME+String.raw`
function portableRegressionPredict(model,input){
 const {values,warnings}=portableTransform(model.fitted,input);let value;
 if(model.learned.kind==='random-forest-regressor'){
  value=0;for(const root of model.learned.roots){let node=root;while(node.feature!==undefined)node=values[node.feature]<=node.threshold?node.left:node.right;value+=node.value/model.learned.roots.length}
 }else value=model.learned.coefficients.reduce((sum,w,i)=>sum+w*values[i],model.learned.intercept);
 value=value*model.targetTransform.scale+model.targetTransform.center;if(!Number.isFinite(value))throw Error('Numerical prediction overflow.');return {value,unit:model.target.unit,warnings};
}
`
