import assert from 'node:assert/strict'
import {createPersistentMemory,mergeMemory,sanitizeMemory} from '../src/utils/persistentMemory.js'
import {classifyTrip} from '../src/utils/smartCategory.js'
const cache=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}}
const remote=new Map();let online=true,calls=0
const rpc=async({p_user_id,p_changes,p_seed})=>{calls++;if(!online)return {error:{message:'Network unavailable'}};const old=remote.get(p_user_id)||{};const next=mergeMemory({...p_seed,...old},p_changes);if(Object.keys(p_changes).length||Object.keys(p_seed).length)remote.set(p_user_id,next);return {data:next}}
let aState,bState
const sa=cache(),sb=cache()
const a=createPersistentMemory({userId:'A',storage:sa,legacy:{'Petshop Oren':'Cats Expense'},rpc,onChange:s=>aState=s})
assert.equal(a.snapshot()['petshop oren'],'Cats Expense')
assert.equal(await a.sync(),true)
assert.equal(aState.status,'synced')
assert.equal(remote.size,1)
const b=createPersistentMemory({userId:'A',storage:sb,rpc,onChange:s=>bState=s})
await b.sync();assert.deepEqual(b.snapshot(),a.snapshot())
assert.equal(classifyTrip('Petshop Oren',['Cats Expense','Other'],b.snapshot()).category,'Cats Expense')
a.change({'Rental Studio':'Anime'});b.change({'Whiskas Tuna':'Cats Expense'})
await Promise.all([a.sync(),b.sync()]);await a.sync();assert.deepEqual(a.snapshot(),{'petshop oren':'Cats Expense','rental studio':'Anime','whiskas tuna':'Cats Expense'})
assert.equal(remote.size,1)
// Exact same name corrections are last server write wins.
b.change({'rental studio':'Shopping'});await b.sync();await a.sync();assert.equal(a.snapshot()['rental studio'],'Shopping')
// Offline edit survives a complete client restart; reconnect sends only pending patch.
online=false;a.change({'Nasgor Nopal':'Food'});assert.equal(await a.sync(),false);assert.equal(aState.status,'offline');assert.equal(aState.pending,1);a.dispose()
const restored=createPersistentMemory({userId:'A',storage:sa,legacy:{'Petshop Oren':'Cats Expense'},rpc,onChange:s=>aState=s})
assert.equal(restored.snapshot()['nasgor nopal'],'Food');assert.equal(remote.get('A')['nasgor nopal'],undefined)
online=true;assert.equal(await restored.sync(),true);assert.equal(aState.pending,0);assert.equal(remote.get('A')['nasgor nopal'],'Food')
// Delete and re-open without re-importing old browser vocabulary.
restored.change({'petshop oren':null});await restored.sync();await b.sync();assert.equal(b.snapshot()['petshop oren'],undefined);restored.dispose()
const reopened=createPersistentMemory({userId:'A',storage:sa,legacy:{'Petshop Oren':'Cats Expense'},rpc});await reopened.sync();assert.equal(reopened.snapshot()['petshop oren'],undefined)
// Member isolation, no empty row on read.
const c=createPersistentMemory({userId:'B',storage:sa,rpc});await c.sync();assert.deepEqual(c.snapshot(),{});assert.equal(remote.size,1)
// Incoming legacy seed never replaces a cloud correction.
const fresh=createPersistentMemory({userId:'A',storage:cache(),legacy:{'Rental Studio':'Anime','cat toy':'Cats Expense'},rpc});await fresh.sync();assert.equal(fresh.snapshot()['rental studio'],'Shopping');assert.equal(fresh.snapshot()['cat toy'],'Cats Expense')
// Changes while request in-flight remain queued.
let release;let count=0
const delayed=async args=>{if(++count===1)await new Promise(r=>release=r);return rpc(args)}
const d=createPersistentMemory({userId:'C',storage:cache(),rpc:delayed});d.change({shop:'Food'});const first=d.sync();await Promise.resolve();d.change({shop:'Anime',bensin:'Transport'});release();await first;assert.deepEqual(remote.get('C'),{shop:'Anime',bensin:'Transport'});assert.equal(count,2)
// No request per prediction; client still handles unknowns and invalid values safely.
const before=calls;for(let i=0;i<10;i++)classifyTrip('cat toy',['Cats Expense','Other'],fresh.snapshot());assert.equal(calls,before)
assert.deepEqual(sanitizeMemory({' Foo! ':'Food','': 'Food',bad:{},x:null},true),{foo:'Food',x:null})
assert.deepEqual(mergeMemory({x:'Food'},{x:null}),{})
// Local storage unavailable is reported, rather than pretending changes are durable.
let blockedState;const blocked=createPersistentMemory({userId:'D',storage:{getItem(){throw Error()},setItem(){throw Error()}},rpc,onChange:s=>blockedState=s});blocked.change({foo:'Food'});assert.equal(blockedState.durable,false);await blocked.sync();assert.equal(blockedState.status,'synced');assert.equal(remote.get('D').foo,'Food')
console.log('Persistent memory: offline restart, cross-device merge, conflict handling, isolation, legacy migration, forget, in-flight edits and storage failure passed')
