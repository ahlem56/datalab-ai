import {useEffect,useId,useRef} from 'react'
import type {ButtonHTMLAttributes,HTMLAttributes,ReactNode} from 'react'
export function Button({variant='primary',className='',...props}:ButtonHTMLAttributes<HTMLButtonElement>&{variant?:'primary'|'secondary'|'danger'}){return <button type="button" {...props} className={`ui-button ${variant} ${className}`}/>}
export function Card({className='',...props}:HTMLAttributes<HTMLElement>){return <section className={`ui-card ${className}`} {...props}/>}
export function Badge({children}:{children:ReactNode}){return <span className="ui-badge">{children}</span>}
export function Alert({children,tone='info'}:{children:ReactNode;tone?:'info'|'success'|'error'}){return <div role={tone==='error'?'alert':'status'} className={`ui-alert ${tone}`}>{children}</div>}
export function EmptyState({title,children,action}:{title:string;children:ReactNode;action?:ReactNode}){return <Card className="empty-state"><h2>{title}</h2><p>{children}</p>{action}</Card>}
export function Progress({value,max=6,label}:{value:number;max?:number;label:string}){return <div className="ui-progress"><span>{label}</span><progress aria-label={label} value={value} max={max}/></div>}
export function DataTable({children,caption}:{children:ReactNode;caption:string}){return <div className="table-scroll" tabIndex={0} role="region" aria-label={caption}><table><caption>{caption}</caption>{children}</table></div>}
export function Field({label,hint,children}:{label:string;hint?:string;children:ReactNode}){return <label className="ui-field">{label}{children}{hint&&<small>{hint}</small>}</label>}
export function Dialog({title,children,onClose}:{title:string;children:ReactNode;onClose:()=>void}){
  const ref=useRef<HTMLDialogElement>(null),id=useId()
  useEffect(()=>{const previous=document.activeElement,dialog=ref.current;dialog?.showModal();return()=>{dialog?.close();if(previous instanceof HTMLElement&&previous.isConnected)previous.focus()}},[])
  return <dialog ref={ref} aria-labelledby={id} onCancel={event=>{event.preventDefault();onClose()}}><header><h2 id={id}>{title}</h2><Button variant="secondary" aria-label="Close dialog" onClick={onClose}>Close</Button></header>{children}</dialog>
}
