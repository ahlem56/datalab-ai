import {useSyncExternalStore} from 'react'
import {interfacePreference} from '../app/interfacePreference'
export function InterfaceMode(){const mode=useSyncExternalStore(interfacePreference.subscribe,interfacePreference.getSnapshot);return <label className="interface-mode"><span>Interface</span><select aria-label="Interface mode" value={mode} onChange={e=>interfacePreference.set(e.target.value==='expert'?'expert':'beginner')}><option value="beginner">Beginner Mode</option><option value="expert">Expert Mode</option></select></label>}
