import {ensure} from '../tabular-classification/csv'
export function squaredDistance(a:ArrayLike<number>,b:ArrayLike<number>):number{ensure(a.length>0&&a.length===b.length,'Distance requires matching nonempty vectors.');let sum=0;for(let i=0;i<a.length;i++){ensure(Number.isFinite(a[i])&&Number.isFinite(b[i]),'Distance inputs must be finite.');const difference=a[i]-b[i];sum+=difference*difference}ensure(Number.isFinite(sum),'Distance overflow. Scale feature magnitudes.');return sum}
export const euclideanDistance=(a:ArrayLike<number>,b:ArrayLike<number>)=>Math.sqrt(squaredDistance(a,b))
/** Validated matrices/centroids use this allocation-free inner loop. */
export function rowDistance(x:Float64Array,offset:number,centroid:readonly number[]){let sum=0;for(let j=0;j<centroid.length;j++){const delta=x[offset+j]-centroid[j];sum+=delta*delta}ensure(Number.isFinite(sum),'Distance overflow. Use scaled finite features.');return sum}
