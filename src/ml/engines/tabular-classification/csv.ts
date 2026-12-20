import { TABULAR_LIMITS as L } from './types'
import type { TabularDataset, ColumnSchema, ColumnType } from './types'
import { hashBlob } from '../../../utils/hashing'
export function ensure(value:unknown,message:string):asserts value {if(!value)throw Error(message)}
export const missing=(s:string)=>s.trim()===''
export function numberValue(s:string,decimal:'.'|','):number {const text=s.trim();if(!/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE][+-]?\d+)?$/.test(text)||decimal==='.'&&text.includes(',')||decimal===','&&text.includes('.'))return NaN;return Number(decimal===','?text.replace(',','.'):text)}
// Strict RFC-style finite-state parser; quoted newlines are data, never split as records.
export function parseRecords(text:string,delimiter:string):string[][] {
 ensure([',',';','\t'].includes(delimiter),'Choose comma, semicolon or tab delimiter.');const records:string[][]=[];let row:string[]=[],cell='',quoted=false,closed=false
 const field=()=>{row.push(cell);ensure(row.length<=L.columns,'CSV exceeds 50 columns.');cell='';closed=false},record=()=>{field();if(row.some(s=>s!==''))records.push(row);ensure(records.length<=L.rows+1,'CSV exceeds 10,000 data rows.');row=[]}
 for(let i=0;i<text.length;i++){const ch=text[i];if(quoted){if(ch==='"'){if(text[i+1]==='"'){cell+='"';i++}else{quoted=false;closed=true}}else cell+=ch;continue}
  if(ch===delimiter){field();continue}if(ch==='\r'||ch==='\n'){record();if(ch==='\r'&&text[i+1]==='\n')i++;continue}if(ch==='"'){ensure(!cell&&!closed,'Unexpected quote in unquoted CSV field.');quoted=true;continue}ensure(!closed,'Unexpected content after closing CSV quote.');cell+=ch
 }ensure(!quoted,'Unclosed quoted CSV field.');if(cell||row.length||closed)record();return records
}
export function analyze(headers:readonly string[],rows:readonly (readonly string[])[],decimal:'.'|','):ColumnSchema[]{return headers.map((name,index)=>{const values=rows.map(row=>row[index]).filter(s=>!missing(s)),unique=[...new Set(values)],numbers=values.map(s=>numberValue(s,decimal)),warnings:string[]=[]
 let type:ColumnType=values.length&&numbers.every(Number.isFinite)?'number':unique.every(s=>/^(true|false|yes|no)$/i.test(s))&&unique.length>0?'boolean':'category'
 if(/(^id$|[_ -]id$|^id[_ -]|uuid|timestamp|date)/i.test(name)){warnings.push('Identifier/date: excluded by default.');type='unsupported'}
 if(values.some(s=>s.length>120)||unique.length>L.categories&&type!=='number'){warnings.push('High cardinality/free text: exclude or use a future text engine.');type='unsupported'}
 if(unique.length<=1)warnings.push('Constant or empty column.');if(unique.length>Math.max(20,rows.length*.8))warnings.push('High cardinality; check identifier leakage.');if(/outcome|result|prediction|label|target|surviv|churn/i.test(name))warnings.push('Check target/post-outcome leakage manually.')
 const base:ColumnSchema={name,type,missing:rows.length-values.length,unique:unique.length,warnings}
 if(numbers.length&&numbers.every(Number.isFinite)){const sorted=[...numbers].sort((a,b)=>a-b),n=sorted.length;base.min=sorted[0];base.max=sorted[n-1];base.mean=numbers.reduce((a,b)=>a+b,0)/n;base.median=(sorted[Math.floor((n-1)/2)]+sorted[Math.floor(n/2)])/2}
 else{const counts=new Map<string,number>();values.forEach(v=>counts.set(v,(counts.get(v)??0)+1));base.distribution=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,20)}return base})}
export async function importCSV(file:File,delimiter?:string,decimal:'.'|','='.',signal?:AbortSignal):Promise<TabularDataset>{ensure(!signal?.aborted,'CANCELLED: CSV import stopped.');const start=performance.now();ensure(file.size>0&&file.size<=L.bytes,'Use a nonempty CSV of at most 10 MB.');let text:string;try{text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()).replace(/^\uFEFF/,'')}catch{throw Error('Unsupported encoding. Save the CSV as UTF-8.')};ensure(!signal?.aborted,'CANCELLED: CSV import stopped.');ensure(!text.includes('\0'),'Binary/null content is not CSV.');let records:string[][]
 if(delimiter)records=parseRecords(text,delimiter);else{const candidates=[',',';','\t'].map(value=>{try{const data=parseRecords(text,value);return {value,data,valid:data.length>1&&data[0].length>1&&data.every(row=>row.length===data[0].length)}}catch{return {value,data:[],valid:false}}}).filter(row=>row.valid);ensure(candidates.length===1,'Delimiter ambiguous or malformed CSV. Choose a delimiter explicitly.');delimiter=candidates[0].value;records=candidates[0].data}
 ensure(records.length>=2,'CSV requires a header and at least one data row.');const headers=records[0].map(s=>s.trim());ensure(headers.every(s=>s.length>0&&s.length<=120)&&new Set(headers.map(s=>s.toLowerCase())).size===headers.length,'Provide nonempty unique column headers (at most 120 characters).');ensure(records.slice(1).every(row=>row.length===headers.length),'Inconsistent column count. Check delimiters and quoted fields.');ensure(headers.some(s=>!Number.isFinite(Number(s))),'Missing headers: first record appears numerical.');const rows=records.slice(1),parseMs=performance.now()-start,analysisStart=performance.now(),schema=analyze(headers,rows,decimal),analysisMs=performance.now()-analysisStart
 const hash=await hashBlob(file);ensure(!signal?.aborted,'CANCELLED: CSV import stopped.');return {id:crypto.randomUUID(),hash,filename:file.name,original:file,headers,rows,schema,delimiter,decimal,parseMs,analysisMs}
}
