import test from 'node:test'
import assert from 'node:assert/strict'
import {createHmac} from 'node:crypto'
import {openDB,loadWorker} from './node-server.mjs'

test('Беларусь · привязка, серверные крутки, старые карты, разные аккаунты, срок',async t=>{
 let now=Date.parse('2027-01-02T18:00:00+03:00')
 t.mock.method(Date,'now',()=>now)
 t.mock.method(globalThis,'fetch',async()=>new Response('{"ok":false}'))
 const DB=openDB(':memory:'),env={DB,TEST:'1',DEV:'1',NO_RARE:'1',BOT_TOKEN:'test-only'}
 const worker=await loadWorker()
 const end=now+7*86400000,nonce='aa'.repeat(16),start='bzr27_'+end+'_'+nonce
 const key=createHmac('sha256',nonce).update('bzr27:103:'+end).digest('hex')
 const post=async(path,body,headers={})=>{
  const r=await worker.fetch(new Request('https://localhost'+path,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)}),env)
  return r.json()
 }
 const state=()=>post('/api/bzr27',{key})
 const act=(a,p={},tag='',id=103)=>post('/api',{a,p},{'X-Dev-User':String(id),'X-Dev-Start':tag})
 assert.equal((await post('/api/bzr27',{probe:true})).ready,true)
 assert.equal((await post('/api/bzr27',{key:'bad'})).ok,false)
 assert.equal((await post('/api',{a:'sync',p:{start}})).ok,false)
 assert.ok((await act('sync')).ok)
 assert.ok((await act('open')).ok)
 assert.equal((await state()).joined,0)
 assert.ok((await act('sync',{},start,104)).ok)
 assert.ok((await act('open',{},start,104)).ok)
 assert.equal((await state()).joined,0)
 assert.ok((await act('sync',{},start)).ok)
 assert.equal((await state()).joined,now)
 assert.equal((await state()).spins,0)
 const edit=patch=>DB.raw.prepare('UPDATE users SET state=json_patch(state,?),gift_spins=0 WHERE id=103').run(JSON.stringify(patch))
 edit({spins:2,refillAt:now+3600000})
 const few=await act('open_multi',{n:10})
 assert.equal(few.res.cards.length,2)
 assert.equal((await state()).spins,2)
 assert.equal((await act('open')).ok,false)
 assert.equal((await state()).spins,2)
 now+=10000
 await act('sync',{},start)
 assert.equal((await state()).spins,2)
 edit({spins:30,subGot2:1,chatGot:1})
 for(const n of [10,7])assert.equal((await act('open_multi',{n})).res.cards.length,n)
 assert.equal((await state()).spins,19)
 assert.ok((await act('open')).ok)
 assert.deepEqual(await state(),{campaign:'bzr27',ready:true,goal:20,joined:now-10000,end,spins:20,completed:now})
 now+=10000
 assert.ok((await act('open')).ok)
 assert.equal((await state()).completed,now-10000)
 now=end
 await act('sync',{},start,105)
 assert.equal(DB.raw.prepare('SELECT count(*) n FROM bzr27_spins WHERE uid=105').get().n,0)
 assert.ok((await act('open',{},start,104)).ok)
 assert.equal(DB.raw.prepare('SELECT n FROM bzr27_spins WHERE uid=104').get().n,1)
})
