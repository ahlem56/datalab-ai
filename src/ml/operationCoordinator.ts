export class OperationError extends Error { readonly code='BUSY' }
export class OperationCoordinator {
  private current:string | null=null
  private owner?:()=>void
  private listeners=new Set<()=>void>()
  getSnapshot=()=>this.current
  subscribe=(listener:()=>void)=>{this.listeners.add(listener);return()=>{this.listeners.delete(listener)}}
  acquire(kind:string):()=>void {
    if(this.current)throw new OperationError(`Wait for ${this.current} to finish or stop it first.`)
    this.current=kind;this.emit();let released=false
    const release=()=>{if(!released){released=true;this.current=null;this.owner=undefined;this.emit()}}
    this.owner=release;return release
  }
  owns(release:()=>void){return this.owner===release&&this.current!==null}
  private emit(){for(const listener of this.listeners)listener()}
}
export const mlOperations=new OperationCoordinator()
