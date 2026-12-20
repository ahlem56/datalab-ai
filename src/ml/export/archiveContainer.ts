import { Unzip, UnzipInflate } from 'fflate'
import { MLError as PersistenceError } from '../core/errors/MLError'
import { ARTIFACT_LIMITS as STORAGE_POLICY } from '../core/serialization/limits'
function requireValue(condition: unknown, message: string): asserts condition { if (!condition) throw new PersistenceError('ZIP_SCHEMA', message) }
export const ARCHIVE_PATHS=Object.freeze(['model.json','weights.bin','manifest.json','metadata.json','labels.json','preprocessing.json','backbone.json','checksums.json','training-history.json','evaluation.json','model-card.md','README.md','example/index.html','example/inference.js'])
const u16=(view:DataView,at:number)=>view.getUint16(at,true),u32=(view:DataView,at:number)=>view.getUint32(at,true)
const crcTable=Array.from({length:256},(_,n)=>{let value=n;for(let bit=0;bit<8;bit++)value=value&1?0xedb88320^(value>>>1):value>>>1;return value>>>0})
export function crc32(bytes:Uint8Array){let value=0xffffffff;for(const byte of bytes)value=crcTable[(value^byte)&255]^(value>>>8);return (value^0xffffffff)>>>0}
interface ZipEntry {name:string;size:number;compressed:number;offset:number;crc:number;start:number;end:number}
export interface ArchivePolicy { readonly allowed: (path: string) => boolean; readonly required: readonly string[] }
export const legacyImagePolicy: ArchivePolicy = { allowed: path => ARCHIVE_PATHS.includes(path), required: ARCHIVE_PATHS }
export function inspectZipDirectory(bytes:Uint8Array, policy:ArchivePolicy=legacyImagePolicy):readonly ZipEntry[]{
  if(bytes.length<22||bytes.length>STORAGE_POLICY.maxArchiveBytes)throw new PersistenceError('ZIP_SIZE','ZIP must be nonempty and at most 16 MiB compressed.')
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let end=-1
  for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(u32(view,i)===0x06054b50&&i+22+u16(view,i+20)===bytes.length){end=i;break}
  requireValue(end>=0,'ZIP end directory is missing or trailing data is present.')
  requireValue(u16(view,end+4)===0&&u16(view,end+6)===0,'Split/multidisk ZIPs are not supported.')
  const count=u16(view,end+10),directorySize=u32(view,end+12),directoryOffset=u32(view,end+16)
  requireValue(count>0&&count<=STORAGE_POLICY.maxEntries&&u16(view,end+8)===count&&directoryOffset+directorySize===end,'ZIP directory size or entry budget is invalid; ZIP64 is unsupported.')
  const entries:ZipEntry[]=[],seen=new Set<string>();let cursor=directoryOffset,total=0
  for(let i=0;i<count;i++){
    requireValue(cursor+46<=end&&u32(view,cursor)===0x02014b50,'Invalid central directory.')
    const flags=u16(view,cursor+8),method=u16(view,cursor+10),crc=u32(view,cursor+16),compressed=u32(view,cursor+20),size=u32(view,cursor+24),nameLength=u16(view,cursor+28),extraLength=u16(view,cursor+30),commentLength=u16(view,cursor+32),offset=u32(view,cursor+42)
    requireValue((flags&~0x800)===0&&[0,8].includes(method)&&u16(view,cursor+34)===0,'Encrypted, descriptor or unsupported ZIP entries are not accepted.')
    requireValue(cursor+46+nameLength+extraLength+commentLength<=end,'Truncated directory entry.')
    const name=new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(cursor+46,cursor+46+nameLength))
    requireValue(policy.allowed(name)&&!seen.has(name),'Unexpected, duplicate, absolute or traversing archive path.');seen.add(name)
    const unixType=(u32(view,cursor+38)>>>16)&0xf000;requireValue(unixType!==0xa000,'Symbolic links are not supported.')
    const budget=name==='weights.bin'?STORAGE_POLICY.maxWeightBytes:STORAGE_POLICY.maxJsonBytes
    requireValue(size<=budget&&compressed<=STORAGE_POLICY.maxArchiveBytes&&offset+30<=directoryOffset,'Entry exceeds declared safety limits.')
    requireValue(u32(view,offset)===0x04034b50&&u16(view,offset+6)===flags&&u16(view,offset+8)===method&&u32(view,offset+14)===crc&&u32(view,offset+18)===compressed&&u32(view,offset+22)===size,'Local ZIP header disagrees with its directory.')
    const localNameLength=u16(view,offset+26),localExtra=u16(view,offset+28),start=offset+30+localNameLength+localExtra
    requireValue(start+compressed<=directoryOffset&&new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(offset+30,offset+30+localNameLength))===name,'Invalid local entry path/range.')
    total+=size;requireValue(total<=STORAGE_POLICY.maxExpandedBytes,'Declared expanded archive exceeds 24 MiB.')
    entries.push({name,size,compressed,offset,crc,start,end:start+compressed});cursor+=46+nameLength+extraLength+commentLength
  }
  requireValue(cursor===end&&policy.required.every(name=>seen.has(name)),'Required archive files are missing.')
  const ranges=[...entries].sort((a,b)=>a.offset-b.offset)
  requireValue(ranges[0].offset===0,'Leading archive data is unsupported.')
  for(let i=1;i<ranges.length;i++)requireValue(ranges[i-1].end===ranges[i].offset,'ZIP entry ranges overlap or contain hidden entries.')
  requireValue(ranges.at(-1)!.end===directoryOffset,'Hidden data before central directory.')
  return entries
}
export async function extractBounded(bytes:Uint8Array, policy:ArchivePolicy=legacyImagePolicy):Promise<Record<string,Uint8Array>>{
  const entries=inspectZipDirectory(bytes,policy),expected=new Map(entries.map(entry=>[entry.name,entry])),files:Record<string,Uint8Array>=Object.create(null),seen=new Set<string>()
  let total=0,failure:unknown
  const unzip=new Unzip(file=>{
    const entry=expected.get(file.name)
    if(!entry||seen.has(file.name)){failure=new PersistenceError('ZIP_PATH','Unexpected local archive entry.');return}
    seen.add(file.name);let count=0;const chunks:Uint8Array[]=[]
    file.ondata=(error,chunk,final)=>{
      if(error){failure=error;file.terminate();return}
      count+=chunk.length;total+=chunk.length
      if(count>entry.size||total>STORAGE_POLICY.maxExpandedBytes){failure=new PersistenceError('ZIP_EXPANSION','Actual decompression exceeded its declared/bounded size.');file.terminate();return}
      if(chunk.length)chunks.push(chunk.slice())
      if(final){if(count!==entry.size){failure=new PersistenceError('ZIP_TRUNCATED','Extracted size mismatch.');return}const data=new Uint8Array(count);let offset=0;for(const part of chunks){data.set(part,offset);offset+=part.length}if(crc32(data)!==entry.crc){failure=new PersistenceError('ZIP_CRC','Archive CRC mismatch.');return}files[file.name]=data}
    }
    file.start()
  })
  unzip.register(UnzipInflate)
  // Bounded compressed pushes avoid asking an inflater for an unrestricted full-entry output.
  for(let offset=0;offset<bytes.length;offset+=1024){unzip.push(bytes.subarray(offset,Math.min(bytes.length,offset+1024)),offset+1024>=bytes.length);if(failure)throw failure;if(offset%32768===0)await new Promise<void>(resolve=>setTimeout(resolve,0))}
  if(failure)throw failure
  requireValue(Object.keys(files).length===entries.length,'Incomplete archive extraction.')
  return files
}
