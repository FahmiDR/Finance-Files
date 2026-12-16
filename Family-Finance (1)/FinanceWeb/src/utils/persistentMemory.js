import { normalize } from './smartCategory.js'
export const MEMORY_LIMIT = 2 * 1024 * 1024
const own = (obj,key) => Object.hasOwn(obj,key)
export function sanitizeMemory(input, allowDelete=false) {
  if(!input || typeof input!=='object' || Array.isArray(input))return {}
  return Object.fromEntries(Object.entries(input).flatMap(([name,category])=>{
    const key=normalize(name)
    if(!key || key.length>200)return []
    if(category===null && allowDelete)return [[key,null]]
    if(typeof category!=='string'||!category.trim()||category.length>200)return []
    return [[key,category]]
  }))
}
export function mergeMemory(base, changes) {
  return Object.fromEntries(Object.entries({...base,...changes}).filter(([,v])=>v!==null))
}
export function createPersistentMemory({userId,legacy={},storage,rpc,onChange=()=>{}}) {
  if(!storage){try{storage=globalThis.localStorage}catch{}}
  const key=`financeweb:ai-memory:v2:${userId}`
  let saved=null
  try { saved=JSON.parse(storage.getItem(key)||'null') } catch {}
  let base=sanitizeMemory(saved?.base), pending=sanitizeMemory(saved?.pending,true)
  let seed=sanitizeMemory(saved?.seed??legacy), status='local', error='', durable=true, running=null, closed=false
  const snapshot=()=>mergeMemory({...seed,...base},pending)
  const hasWork=()=>Object.keys(pending).length>0||Object.keys(seed).length>0
  function persist(){
    try {storage.setItem(key,JSON.stringify({base,pending,seed}));durable=true} catch {durable=false}
  }
  function emit(){if(!closed)onChange({words:snapshot(),status,error,durable,pending:Object.keys(pending).length+Object.keys(seed).length})}
  function change(patch){
    if(closed)throw new Error('Sign in again to teach AI.')
    const clean=sanitizeMemory(patch,true)
    const next={...pending,...clean}
    if(new TextEncoder().encode(JSON.stringify(mergeMemory({...seed,...base},next))).length>MEMORY_LIMIT)throw new Error('AI memory is full. Export and remove unused examples first.')
    pending=next;status='pending';error='';persist();emit()
  }
  function sync(){
    if(closed)return Promise.resolve(false)
    if(running)return running
    const task=async()=>{
      status='syncing';error='';emit()
      try {
        do {
          const sent={...pending}, seeded={...seed}
          const result=await rpc({p_user_id:userId,p_changes:sent,p_seed:seeded})
          if(result.error)throw result.error
          if(!result.data||typeof result.data!=='object'||Array.isArray(result.data))throw new Error('Invalid memory response')
          base=sanitizeMemory(result.data);seed={}
          // New edits made while the request was in flight stay queued.
          pending=Object.fromEntries(Object.entries(pending).filter(([k,v])=>!own(sent,k)||sent[k]!==v))
          persist()
          if(closed)return false
        } while(hasWork())
        status='synced';emit();return true
      } catch(e){status='offline';error=e?.message||'Unable to sync AI memory';persist();emit();return false}
    }
    running=Promise.resolve().then(task).finally(()=>{running=null})
    return running
  }
  function dispose(){closed=true}
  persist();emit()
  return {snapshot,change,sync,dispose}
}
