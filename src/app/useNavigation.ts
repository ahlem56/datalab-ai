import {useEffect,useSyncExternalStore} from 'react'
import {parseRoute} from './navigation'
const subscribe=(listener:()=>void)=>{window.addEventListener('hashchange',listener);return()=>window.removeEventListener('hashchange',listener)}
export function useNavigation(){
  const hash=useSyncExternalStore(subscribe,()=>location.hash,()=> '#/home')
  useEffect(()=>{document.getElementById('main-content')?.focus({preventScroll:true})},[hash])
  return parseRoute(hash)
}
