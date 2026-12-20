import type {MLTask} from '../ml/core/types/domain'
export const taskPresentation:Record<MLTask,{name:string;example:string;input:string;output:string;formats:string}>={
  'image-classification':{name:'Image Classification',example:'Identify objects in photographs.',input:'Labeled groups of images',output:'A predicted category and scores',formats:'JPEG, PNG, WebP'},
  'tabular-classification':{name:'Tabular Classification',example:'Predict a category from spreadsheet data.',input:'Rows with a category to learn',output:'A predicted category and scores',formats:'UTF-8 CSV'},
  regression:{name:'Regression',example:'Estimate a price, quantity or other number.',input:'Rows with a numerical answer',output:'A numerical estimate',formats:'UTF-8 CSV'},
  'text-classification':{name:'Text Classification',example:'Categorize messages, reviews or documents.',input:'Text with category labels',output:'A predicted category and scores',formats:'UTF-8 CSV or manual text'},
  clustering:{name:'Clustering',example:'Discover groups of similar records.',input:'Numerical or categorical rows; no labels needed',output:'A group assignment and centroid distances',formats:'UTF-8 CSV'},
}
export function formatDate(value:string|null){if(!value)return 'Not opened yet';const date=new Date(value);return Number.isNaN(date.valueOf())?'Date unavailable':date.toLocaleString()}
export function formatBytes(value:number|null){return value===null?'Unavailable':value<1024?`${value} B`:`${(value/1024**(value<1048576?1:2)).toFixed(1)} ${value<1048576?'KB':'MB'}`}
export function projectProgress(items:number,experiments:number,models:number){return models?'Saved model available':experiments?'Experiments recorded':items?'Data imported':'Add your first dataset'}
