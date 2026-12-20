import { useEffect, useRef } from 'react'
export function BlobPreview({blob,alt}:{blob:Blob;alt:string}){
  const ref=useRef<HTMLImageElement>(null)
  useEffect(()=>{const url=URL.createObjectURL(blob);if(ref.current)ref.current.src=url;return()=>URL.revokeObjectURL(url)},[blob])
  return <img ref={ref} alt={alt} loading="lazy" className="diagnostic-preview" />
}
