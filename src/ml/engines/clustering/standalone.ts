import {FEATURE_STANDALONE_RUNTIME} from '../../tabular/standalone'
export const CLUSTER_STANDALONE_RUNTIME=FEATURE_STANDALONE_RUNTIME+String.raw`
function portableClusterPredict(model,input){const transformed=portableTransform(model.fitted,input),squared=model.learned.centroids.map(center=>{let sum=0;for(let j=0;j<center.length;j++){const d=transformed.values[j]-center[j];sum+=d*d}if(!Number.isFinite(sum))throw Error('Distance overflow; use finite scaled values.');return sum}),cluster=squared.indexOf(Math.min(...squared)),distances=squared.map(Math.sqrt);return {cluster,name:model.names[cluster],distance:distances[cluster],distances,warnings:[...transformed.warnings,'Centroid distances are not probabilities; cluster IDs belong to this fitted model.']};}
`
