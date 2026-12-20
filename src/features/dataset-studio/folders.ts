import {addClass} from '../../ml/dataset/classes'
import type {DatasetClass} from '../../ml/dataset/types'
export function folderGroups(files:readonly File[]){
 if(!files.length||files.length>500)throw Error('Select a nonempty folder with at most 500 files. Existing image limits still apply.')
 const groups=new Map<string,File[]>()
 for(const file of files){const parts=file.webkitRelativePath.split('/').filter(Boolean);if(parts.length<3)throw Error('Choose a root folder containing one subfolder per class, or import files and label them manually.');const label=parts.at(-2)!;const rows=groups.get(label)??[];rows.push(file);groups.set(label,rows)}
 return [...groups].map(([name,files])=>({name,files}))
}
export function confirmedFolderPlan(groups:readonly {name:string;files:readonly File[]}[],classes:readonly DatasetClass[],choices:Readonly<Record<string,string>>){
 let next=[...classes];const batches=groups.map(group=>{const name=(choices[group.name]??group.name).trim().normalize('NFKC');let target=next.find(c=>c.name.toLowerCase()===name.toLowerCase());if(!target){next=addClass(next,name);target=next.at(-1)!}return {classId:target.id,files:group.files}})
 return {classes:next,batches}
}
