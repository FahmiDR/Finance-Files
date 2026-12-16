<template>
  <section class="card fis" aria-label="Fast Input Shopping">
    <div class="fis-head"><div class="fis-icon" aria-hidden="true">ϟ</div><div><h2>Fast Input Shopping <span>FIS</span></h2><p>Two fields. On-device AI. Done.</p></div><time>{{ today }}</time></div>
    <form class="fis-form" @submit.prevent="submit">
      <label>Trip name<input ref="nameInput" class="input" v-model="name" placeholder="e.g. Mie ayam, bensin" required maxlength="200" :disabled="busy"/></label>
      <label>Amount (Rp)<input class="input" v-model="amount" placeholder="e.g. 25000" inputmode="numeric" type="number" min="1" max="9007199254740991" step="1" required :disabled="busy"/></label>
      <button class="btn btn-primary fis-save" :disabled="busy || !name.trim() || !validAmount || !selectedCategory">{{ busy ? 'Saving…' : '+ Save expense' }}</button>
      <div v-if="name.trim()" class="smart-category">
        <span class="smart-icon" aria-hidden="true">✦</span>
        <div class="smart-description"><strong>{{ manualCategory ? 'Category selected' : prediction.kind === 'learned' ? 'Remembered category' : prediction.kind === 'model' ? 'Local AI suggestion' : prediction.kind === 'unknown' ? 'Category not recognized' : 'Smart category' }}</strong><small>{{ categoryHint }}</small></div>
        <select class="input smart-select" aria-label="Expense category (automatic, editable)" :value="selectedCategory" @change="changeCategory($event.target.value)" :disabled="busy">
          <option value="" disabled>Select category</option><option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
        </select>
        <button v-if="manualCategory" type="button" class="smart-reset" @click="manualCategory=''" :disabled="busy">Auto</button>
      </div>
    </form>
    <p v-if="memoryStatus === 'offline' || memoryStatus === 'pending'" class="fis-note">AI memory: {{ memoryStatus === 'offline' ? 'Sync unavailable — check AI Memory for details.' : 'Waiting to sync.' }}</p>
    <p class="fis-note" role="status" :class="{error:failed}">{{ message || 'Date, time and your profile are filled in automatically.' }}</p>
  </section>
</template>
<script setup>
import { computed, ref, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { classifyTrip } from '../utils/smartCategory.js'
const props=defineProps({save:{type:Function,required:true},categories:{type:Array,default:()=>[]},learned:{type:Object,default:()=>({})},memoryStatus:{type:String,default:'local'}})
const name=ref(''),amount=ref(''),busy=ref(false),message=ref(''),failed=ref(false),nameInput=ref(null)
const dateLabel=()=>new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
const today=ref(dateLabel())
let timer
onMounted(()=>{timer=setInterval(()=>{today.value=dateLabel()},1000)})
onUnmounted(()=>clearInterval(timer))
const manualCategory=ref('')
watch(name,()=>{manualCategory.value=''})
const prediction=computed(()=>classifyTrip(name.value,props.categories,props.learned))
const selectedCategory=computed(()=>props.categories.includes(manualCategory.value)?manualCategory.value:prediction.value.category)
const categoryHint=computed(()=>{
  if(manualCategory.value)return 'This correction trains your local category model.'
  if(prediction.value.kind==='learned')return 'Based on your previous correction.'
  if(prediction.value.kind==='model')return 'Suggested by on-device AI. Change if needed.'
  if(prediction.value.kind==='missing')return `${prediction.value.label} is not in your categories. ${selectedCategory.value?'Using '+selectedCategory.value+'.':'Choose a category.'} Add it in Budgets if needed.`
  if(prediction.value.kind==='unknown')return selectedCategory.value?'Not recognized — Other selected. Choose the correct category to teach the AI.':'Not recognized — choose a category to teach the AI.'
  return 'Suggested from the trip name. Change if needed.'
})
function changeCategory(value){manualCategory.value=value}
const validAmount=computed(()=>Number.isSafeInteger(Number(amount.value))&&Number(amount.value)>0)
async function submit(){
  if(busy.value||!name.value.trim()||!validAmount.value||!selectedCategory.value)return
  busy.value=true;message.value='';failed.value=false
  try{
    const chosen=selectedCategory.value, tripName=name.value.trim(), correction=!!manualCategory.value
    const result=await props.save({name:tripName,amount:Number(amount.value),category:chosen,correction})
    name.value='';amount.value='';manualCategory.value='';message.value=result||`Expense saved · ${chosen}.`
  }
  catch(e){failed.value=true;message.value=e.message||'Unable to save. Please check your connection.'}
  finally{busy.value=false;today.value=dateLabel();await nextTick();if(!failed.value)nameInput.value?.focus()}
}
</script>
<style scoped>
.fis{padding:20px;margin-bottom:20px;border:1px solid #9ac6ad}.fis-head{display:flex;align-items:center;gap:12px;margin-bottom:16px}.fis-icon{display:grid;place-items:center;width:42px;height:42px;border-radius:12px;background:#142e2a;color:#a7e889;font-size:30px;font-weight:700;flex-shrink:0}.fis-head h2{font-size:17px;letter-spacing:-.4px}.fis-head h2 span{font-size:10px;background:#e1eee5;color:#185d43;padding:3px 6px;border-radius:5px;vertical-align:middle}.fis-head p,.fis-note,.fis-head time{font-size:12px;color:var(--muted)}.fis-head time{margin-left:auto;white-space:nowrap}.fis-form{display:grid;grid-template-columns:1.5fr 1fr auto;gap:12px;align-items:end}.fis-form label{display:grid;gap:6px;font-size:12px;font-weight:600;min-width:0}.fis-save{background:#237b59;white-space:nowrap;justify-content:center;min-height:46px}.fis-note{margin-top:10px}.fis-note.error{color:#b83d3d}@media(max-width:650px){.fis-form{grid-template-columns:1fr}.fis-head{flex-wrap:wrap}.fis-head time{margin-left:auto}.fis-save{width:100%}}
.smart-category{grid-column:1/-1;display:flex;align-items:center;gap:10px;padding:10px 12px;background:#edf6ef;border:1px solid #d4e8d9;border-radius:10px;flex-wrap:wrap}.smart-icon{font-size:21px;color:#237b59}.smart-description{flex:1;min-width:120px;display:grid;gap:3px}.smart-description strong{font-size:12px;color:#185d43}.smart-description small{font-size:11px;color:#456a58}.smart-select{width:auto;max-width:100%;min-width:125px;font-size:13px}.smart-reset{border:0;background:transparent;color:#237b59;font-weight:700;font-size:12px;cursor:pointer;padding:8px}@media(max-width:650px){.smart-select{flex:1}}
</style>
