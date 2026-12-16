<template>
  <section class="memory-page">
    <header class="memory-header"><div><p class="section-label">Personal AI</p><h1>AI Memory</h1><p>Teach once. Remember across devices.</p></div><button class="btn btn-primary" @click="retry" :disabled="memory.status==='syncing'">{{memory.status==='syncing'?'Syncing…':'Sync now'}}</button></header>
    <div class="card memory-summary"><div><small>Learned examples</small><strong>{{ entries.length.toLocaleString() }}</strong></div><div><small>Vocabulary size</small><strong>{{ size }} KB</strong></div><div><small>Sync status</small><strong class="memory-status">{{ statusLabel }}</strong></div></div>
    <p class="memory-notice" role="status">{{memory.pending ? `${memory.pending} queued change(s). ` : ''}}{{memory.error ? 'Sync issue: '+memory.error+' — check connection and run the AI memory SQL migration if needed.' : 'Classification runs on your device. Only learned names and category labels are synchronized.'}} <span v-if="!memory.durable">Browser storage is unavailable; unsynced edits may be lost when this page closes.</span></p>
    <div class="card memory-panel">
      <div class="memory-actions"><input class="input" v-model="search" placeholder="Search learned names or categories" aria-label="Search AI memory"/><button class="btn btn-ghost" @click="exportMemory">Export JSON</button><label class="btn btn-ghost import-btn">Import JSON<input type="file" accept="application/json,.json" @change="importMemory"/></label></div>
      <form class="memory-form" @submit.prevent="add"><input class="input" v-model="example" maxlength="200" placeholder="New example, e.g. Whiskas" aria-label="New example" required/><select class="input" v-model="category" aria-label="Category" required><option value="" disabled>Select category</option><option v-for="c in categories" :key="c">{{c}}</option></select><button class="btn btn-primary" :disabled="!example.trim()||!category">Teach AI</button></form>
      <p v-if="message" class="memory-notice" role="status">{{message}}</p>
      <p v-if="!filtered.length" class="memory-notice">{{entries.length?'No matching examples.':'No learned examples yet. Correct a FIS category or teach one above.'}}</p>
      <div v-for="[name,label] in visible" :key="name" class="memory-row"><div><strong>{{name}}</strong><small v-if="!categories.includes(label)">Category unavailable — select a current one</small></div><select class="input" :value="label" :aria-label="'Category for '+name" @change="update(name,$event.target.value)"><option v-if="!categories.includes(label)" :value="label" disabled>{{label}}</option><option v-for="c in categories" :key="c">{{c}}</option></select><button class="btn btn-ghost" :aria-label="'Forget '+name" @click="forget(name)">Forget</button></div>
      <button v-if="visible.length<filtered.length" class="btn btn-ghost more" @click="limit+=50">Show more ({{filtered.length-visible.length}} remaining)</button>
    </div>
  </section>
</template>
<script setup>
import {computed,ref,watch} from 'vue'
import {normalize} from '../utils/smartCategory.js'
import {sanitizeMemory,MEMORY_LIMIT} from '../utils/persistentMemory.js'
const props=defineProps({memory:{type:Object,required:true},categories:{type:Array,required:true},edit:{type:Function,required:true},sync:{type:Function,required:true}})
const search=ref(''),example=ref(''),category=ref(''),message=ref(''),limit=ref(50)
const entries=computed(()=>Object.entries(props.memory.words).sort(([a],[b])=>a.localeCompare(b)))
const filtered=computed(()=>entries.value.filter(([n,c])=>`${n} ${c}`.toLowerCase().includes(search.value.trim().toLowerCase())))
const visible=computed(()=>filtered.value.slice(0,limit.value))
watch(search,()=>limit.value=50)
const size=computed(()=>(new TextEncoder().encode(JSON.stringify(props.memory.words)).length/1024).toFixed(2))
const statusLabel=computed(()=>({local:'Local cache',pending:'Pending',syncing:'Syncing…',synced:'Synced',offline:'Not synced'}[props.memory.status]||'Local'))
function change(patch){try{props.edit(patch);message.value='Memory updated. Check sync status above.';return true}catch(e){message.value=e.message;return false}}
function update(name,category){change({[name]:category})}
function forget(name){if(window.confirm(`Forget “${name}” from your personal AI memory?`))change({[name]:null})}
function add(){const name=normalize(example.value);if(name&&category.value&&change({[name]:category.value}))example.value=''}
async function retry(){message.value=await props.sync()?'Memory synchronized.':'Unable to sync; check the status above.'}
function exportMemory(){const blob=new Blob([JSON.stringify({version:1,vocabulary:props.memory.words},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='financeweb-ai-memory.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
async function importMemory(event){const file=event.target.files?.[0];event.target.value='';if(!file)return;try{if(file.size>MEMORY_LIMIT*3)throw Error('Backup is too large.');const data=JSON.parse(await file.text());const valid=sanitizeMemory(data.vocabulary??data);const patch=Object.fromEntries(Object.entries(valid).filter(([,c])=>props.categories.includes(c)));const count=Object.keys(patch).length;if(!count)throw Error('No examples match your current categories.');if(!window.confirm(`Merge ${count} examples into your AI memory? Existing matching names will be updated.`))return;if(change(patch))message.value=`Imported ${count} examples; ${Object.keys(valid).length-count} skipped (missing category).` }catch(e){message.value=e.message}}
</script>
<style scoped>
.memory-page{display:grid;gap:16px}.memory-header{display:flex;justify-content:space-between;align-items:center;gap:12px}.memory-header h1{font-size:30px;letter-spacing:-1px}.memory-header p:not(.section-label),.memory-notice{color:var(--muted);font-size:13px;line-height:1.5}.memory-summary{display:grid;grid-template-columns:repeat(3,1fr);padding:20px;gap:12px}.memory-summary div{display:grid;gap:8px}.memory-summary small,.memory-row small{color:var(--muted);font-size:12px}.memory-summary strong{font-size:22px}.memory-summary .memory-status{font-size:17px;color:var(--accent)}.memory-panel{padding:20px;display:grid;gap:16px}.memory-actions,.memory-form{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.memory-actions .input,.memory-form .input{flex:1;min-width:140px}.memory-actions .btn,.memory-form .btn{white-space:nowrap}.import-btn{cursor:pointer}.import-btn input{display:none}.memory-row{border-top:1px solid var(--border);padding-top:12px;display:grid;grid-template-columns:minmax(0,1fr) minmax(110px,200px) auto;gap:10px;align-items:center}.memory-row strong{overflow-wrap:anywhere;font-size:14px}.memory-row small{display:block}.memory-row .input{font-size:13px}.more{justify-content:center}.btn-primary{background:var(--accent);color:white;justify-content:center}@media(max-width:600px){.memory-summary{padding:14px;grid-template-columns:1fr 1fr}.memory-summary div:last-child{grid-column:1/-1}.memory-panel{padding:14px}.memory-row{grid-template-columns:minmax(0,1fr) auto}.memory-row>div{grid-column:1/-1}.memory-form .input{flex-basis:100%}}
</style>
