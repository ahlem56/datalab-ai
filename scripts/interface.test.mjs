import test from 'node:test'
import assert from 'node:assert/strict'
import {InterfacePreference} from '../src/app/interfacePreference.ts'
const storage=()=>{const data=new Map();return {data,getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)}}
test('interface defaults to beginner without a saved preference',()=>{assert.equal(new InterfacePreference().getSnapshot(),'beginner');assert.equal(new InterfacePreference(storage()).getSnapshot(),'beginner')})
test('expert preference survives a new store instance',()=>{const s=storage(),p=new InterfacePreference(s);p.set('expert');assert.equal(new InterfacePreference(s).getSnapshot(),'expert')})
test('switching back to beginner persists the actual choice',()=>{const s=storage(),p=new InterfacePreference(s);p.set('expert');p.set('beginner');assert.equal(new InterfacePreference(s).getSnapshot(),'beginner')})
test('unrecognized stored modes do not activate expert controls',()=>{const s=storage();s.setItem('datalab-interface-mode-v1','unexpected');assert.equal(new InterfacePreference(s).getSnapshot(),'beginner')})
test('storage denial does not block session preference',()=>{const p=new InterfacePreference({getItem:()=>{throw Error('denied')},setItem:()=>{throw Error('quota')}});p.set('expert');assert.equal(p.getSnapshot(),'expert')})
test('subscribers are notified and can unsubscribe',()=>{const p=new InterfacePreference(),seen=[],off=p.subscribe(()=>seen.push(p.getSnapshot()));p.set('expert');off();p.set('beginner');assert.deepEqual(seen,['expert'])})
test('cross-window changes and preference deletion synchronize presentation',()=>{const p=new InterfacePreference();p.sync('expert');assert.equal(p.getSnapshot(),'expert');p.sync(null);assert.equal(p.getSnapshot(),'beginner')})
test('only the preference key is written; unrelated storage is preserved',()=>{const s=storage();s.setItem('private-project','unchanged');const p=new InterfacePreference(s);p.set('expert');assert.equal(s.getItem('private-project'),'unchanged');assert.deepEqual([...s.data.keys()].sort(),['datalab-interface-mode-v1','private-project']);p.set('invalid');assert.equal(p.getSnapshot(),'expert')})
