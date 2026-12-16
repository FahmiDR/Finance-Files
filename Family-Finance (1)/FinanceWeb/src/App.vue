<template>
  <div id="app">

    <!-- ============================== -->
    <!-- MAINTENANCE MODE               -->
    <!-- Change IS_MAINTENANCE to true  -->
    <!-- to show this page              -->
    <!-- ============================== -->
    <div v-if="IS_MAINTENANCE" class="maintenance-screen">
      <div class="maintenance-card">
        <div class="maintenance-icon">🔧</div>
        <h1>We'll be right back!</h1>
        <p>FinanceWeb is currently under maintenance.<br/>Please check back in a few minutes.</p>
        <div class="maintenance-footer">— The Family 💙</div>
      </div>
    </div>

    <!-- ============================== -->
    <!-- NORMAL APP                     -->
    <!-- ============================== -->
    <template v-else>
      <div v-if="loading" class="loading-screen">
        <div class="spinner" />
        <p>Loading...</p>
      </div>

      <LoginScreen v-else-if="!currentUser" @login="handleLogin" />

      <template v-else>
        <NavBar
          :currentUser="currentUser"
          :page="page"
          :memberColors="MEMBER_COLORS"
          :memberAvatars="MEMBER_AVATARS"
          @changePage="page = $event"
          @logout="handleLogout"
        />
        <div class="container">
          <div v-if="dataLoading" class="data-loading"><div class="spinner" /></div>
          <div v-else-if="loadError" class="card" style="padding:24px" role="alert"><h2>Unable to load your finances</h2><p style="margin:12px 0;color:var(--muted)">{{loadError}}</p><button class="btn btn-primary" style="background:var(--accent)" @click="loadAll">Try again</button></div>
          <template v-else>
            <DashboardView
              v-if="page === 'dashboard'"
              :trips="trips"
              :budgets="budgetsMap"
              :categories="categoryNames"
              :filterMonth="filterMonth"
              :memberColors="MEMBER_COLORS"
              :memberAvatars="MEMBER_AVATARS"
              :members="MEMBERS"
              :currentColor="currentColor"
              :currentUser="currentUser"
              @updateMonth="filterMonth = $event"
              @goToTrips="goToTrip"
              @navigate="page = $event"
            >
              <template #fast-shopping>
                <FastShopping :save="saveFastShopping" :categories="categoryNames" :learned="memory.words" :memoryStatus="memory.status" />
              </template>
            </DashboardView>
            <TripsView
              v-if="page === 'trips'"
              :trips="trips"
              :categories="categoryNames"
              :members="MEMBERS"
              :memberColors="MEMBER_COLORS"
              :memberAvatars="MEMBER_AVATARS"
              :currentUser="currentUser"
              :currentColor="currentColor"
              :expandedTrip="expandedTrip"
              :updateCategory="updateTripCategory"
              @addTrip="addTrip"
              @addExpense="addExpense"
              @addComment="addComment"
              @expand="expandedTrip = $event"
              @deleteTrip="deleteTrip"
              @deleteExpense="deleteExpense"
            >
              <template #fast-shopping>
                <FastShopping :save="saveFastShopping" :categories="categoryNames" :learned="memory.words" :memoryStatus="memory.status" />
              </template>
            </TripsView>
            <BudgetsView
              v-if="page === 'budgets'"
              :budgets="budgetsMap"
              :categories="categoryNames"
              :spentByCategory="spentByCategory"
              :monthlyTotal="monthlyTotal"
              :currentColor="currentColor"
              @saveBudgets="saveBudgets"
              :addCategory="addCategory"
              :teachCategory="teachCategory"
              @deleteCategory="deleteCategory"
            />
            <MemoryView v-if="page === 'memory'" :memory="memory" :categories="categoryNames" :edit="editMemory" :sync="syncMemory" />
            <RecapsView
              v-if="page === 'recap'"
              :trips="trips"
              :allExpenses="allExpenses"
              :categories="categoryNames"
              :members="MEMBERS"
              :memberColors="MEMBER_COLORS"
              :memberAvatars="MEMBER_AVATARS"
              :currentColor="currentColor"
              :filterMonth="filterMonth"
              @updateMonth="filterMonth = $event"
            />
          </template>
        </div>
      </template>
    </template>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { supabase } from './supabase.js'
import { loadCorrections, parseExamples } from './utils/categoryLearning.js'
import { normalize } from './utils/smartCategory.js'
import { createPersistentMemory } from './utils/persistentMemory.js'
import MemoryView from './views/MemoryView.vue'
import LoginScreen from './components/LoginScreen.vue'
import NavBar from './components/NavBar.vue'
import FastShopping from './components/FastShopping.vue'
import DashboardView from './views/DashboardView.vue'
import TripsView from './views/TripsView.vue'
import BudgetsView from './views/BudgetsView.vue'
import RecapsView from './views/RecapsView.vue'

// ============================================
// MAINTENANCE MODE — set to true to enable
// ============================================
const IS_MAINTENANCE = false

const MEMBERS = ['Rikku', 'Mum', 'Dad']
const MEMBER_COLORS = { Rikku: '#407db5', Mum: '#a94e78', Dad: '#237b59' }
const MEMBER_AVATARS = { Rikku: '🦈', Mum: '🌸', Dad: '🌿' }

const EMAIL_TO_MEMBER = {
  'rikku@family.local': 'Rikku',
  'mum@family.local': 'Mum',
  'dad@family.local': 'Dad',
}

const currentUser = ref(null)
const page = ref('dashboard')
const expandedTrip = ref(null)
const filterMonth = ref(new Date().toLocaleDateString('sv-SE').slice(0, 7))
const loading = ref(true)
const dataLoading = ref(false)
const loadError=ref('')

const currentColor = computed(() => '#237b59')

const emptyMemory = () => ({words:{},status:'local',error:'',pending:0,durable:true})
const memory = ref(emptyMemory())
let memoryStore = null, lastSync = 0
function stopMemory(){memoryStore?.dispose();memoryStore=null;memory.value=emptyMemory();lastSync=0}
function startMemory(userId,member){
  stopMemory()
  memoryStore=createPersistentMemory({userId,legacy:loadCorrections(member),rpc:args=>supabase.rpc('sync_ai_memory',args),onChange:state=>{memory.value=state}})
  void syncMemory()
}
async function syncMemory(){lastSync=Date.now();return memoryStore ? memoryStore.sync() : false}
function resumeMemory(){if(Date.now()-lastSync>30000 || memory.value.status==='offline')void syncMemory()}
function editMemory(patch){
  if(!memoryStore)throw new Error('AI memory unavailable. Sign out and sign in again.')
  for(const category of Object.values(patch))if(category!==null&&!categoryNames.value.includes(category))throw new Error('Select an existing category.')
  memoryStore.change(patch)
  void syncMemory()
}
function learnName(name,category){const key=normalize(name);if(key)editMemory({[key]:category})}

const trips = ref([])
const budgets = ref([])
const categories = ref([])

const budgetsMap = computed(() => {
  const m = { overall: 0 }
  budgets.value.forEach(b => { m[b.category] = b.amount })
  return m
})
const categoryNames = computed(() => categories.value.map(c => c.name))
const allExpenses = computed(() =>
  trips.value.flatMap(t =>
    (t.expenses || []).map(e => ({ ...e, tripId: t.id, date: t.date, category: t.category }))
  )
)
const monthlyExpenses = computed(() =>
  allExpenses.value.filter(e => e.date?.startsWith(filterMonth.value))
)
const monthlyTotal = computed(() =>
  monthlyExpenses.value.reduce((s, e) => s + Number(e.amount), 0)
)
const spentByCategory = computed(() => {
  const m = {}
  monthlyExpenses.value.forEach(e => { m[e.category] = (m[e.category] || 0) + Number(e.amount) })
  return m
})

onMounted(async () => {
  window.addEventListener('online',resumeMemory)
  window.addEventListener('focus',resumeMemory)
  const { data: { session } } = await supabase.auth.getSession()
  if (session?.user) {
    const member = EMAIL_TO_MEMBER[session.user.email]
    if (member) {
      currentUser.value = member
      startMemory(session.user.id,member)
      await loadAll()
    }
  }
  loading.value = false
})

onUnmounted(()=>{window.removeEventListener('online',resumeMemory);window.removeEventListener('focus',resumeMemory);stopMemory()})

async function loadAll() {
  dataLoading.value = true
  loadError.value=''
  try { await Promise.all([loadTrips(), loadBudgets(), loadCategories()]) }
  catch(e){loadError.value='Check your connection and Supabase project, then try again.'}
  finally { dataLoading.value = false }
}

async function loadTrips() {
  const { data, error } = await supabase
    .from('trips')
    .select('*, expenses(*, comments(*))')
    .order('date', { ascending: false })
  if(error) throw error
  trips.value = data || []
}

async function loadBudgets() {
  const { data,error } = await supabase.from('budgets').select('*')
  if(error) throw error
  budgets.value = data || []
}

async function loadCategories() {
  const { data,error } = await supabase.from('categories').select('*').order('name')
  if(error) throw error
  if (!data || data.length === 0) {
    const defaults = ['Food', 'Transport', 'Groceries', 'Entertainment', 'Anime', 'Health', 'Utilities', 'Shopping', 'Other']
    const { data: inserted,error: insertError } = await supabase.from('categories').insert(defaults.map(name => ({ name }))).select()
    if(insertError) throw insertError
    categories.value = inserted || []
  } else {
    categories.value = data
  }
}

async function handleLogin(member) {
  const {data:{session}}=await supabase.auth.getSession()
  if(!session?.user || EMAIL_TO_MEMBER[session.user.email]!==member)return
  currentUser.value = member
  startMemory(session.user.id,member)
  await loadAll()
}

async function handleLogout() {
  stopMemory()
  await supabase.auth.signOut()
  currentUser.value = null
  trips.value = []
  budgets.value = []
  categories.value = []
  page.value = 'dashboard'
}

// FIS uses the same tables and totals as detailed shopping trips.
async function saveFastShopping({ name, amount, category, correction }) {
  const member = currentUser.value, learningStore = memoryStore
  if (!member || !name.trim() || !Number.isSafeInteger(amount) || amount <= 0) throw new Error('Enter a valid trip name and amount.')
  const now = new Date()
  const date = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`
  const time = now.toTimeString().slice(0,5)
  if (!categoryNames.value.includes(category)) throw new Error('Select an existing category before saving.')
  const {data:trip,error:tripError} = await supabase.from('trips').insert({name,store:'Not specified',category,date,time,member}).select().single()
  if (tripError || !trip) throw new Error('Could not create trip. Check your shopping list before retrying.')
  const {data:expense,error:expenseError} = await supabase.from('expenses').insert({trip_id:trip.id,name,amount,member}).select().single()
  if (expenseError || !expense) {
    // Do not blindly retry: check whether the expense actually exists.
    try { await loadTrips() } catch {}
    throw new Error('Trip was created, but the amount could not be confirmed. Open Shopping Trips to check or complete it before retrying.')
  }
  trips.value.unshift({...trip,expenses:[{...expense,comments:[]}]})
  filterMonth.value = date.slice(0,7)
  if(correction && memoryStore===learningStore && currentUser.value===member){try{learnName(name,category)}catch(e){return `Expense saved · ${category}. AI memory not updated: ${e.message}`}}
  return `Expense saved · ${category}.`
}

async function addTrip(tripData) {
  const { data } = await supabase
    .from('trips')
    .insert([{ ...tripData, member: currentUser.value }])
    .select()
    .single()
  if (data) trips.value.unshift({ ...data, expenses: [] })
}

async function addExpense({ tripId, expense }) {
  const { data } = await supabase
    .from('expenses')
    .insert([{ trip_id: tripId, name: expense.name, amount: expense.amount, member: expense.member }])
    .select()
    .single()
  if (data) {
    const trip = trips.value.find(t => t.id === tripId)
    if (trip) {
      if (!trip.expenses) trip.expenses = []
      trip.expenses.push({ ...data, comments: [] })
    }
  }
}

async function addComment({ tripId, expId, text }) {
  const { data } = await supabase
    .from('comments')
    .insert([{ expense_id: expId, author: currentUser.value, text }])
    .select()
    .single()
  if (data) {
    const trip = trips.value.find(t => t.id === tripId)
    const exp = trip?.expenses?.find(e => e.id === expId)
    if (exp) {
      if (!exp.comments) exp.comments = []
      exp.comments.push(data)
    }
  }
}

async function saveBudgets(newBudgets) {
  const entries = Object.entries(newBudgets)
  for (const [category, amount] of entries) {
    await supabase
      .from('budgets')
      .upsert([{ category, amount }], { onConflict: 'category' })
  }
  await loadBudgets()
}

async function teachCategory({ name, examples }) {
  if (!currentUser.value || !categoryNames.value.includes(name)) throw new Error('Choose an existing category.')
  const words=parseExamples(examples)
  if(words.length)editMemory(Object.fromEntries(words.map(word=>[word,name])))
  return words.length
}

async function addCategory({ name, amount, examples }) {
  if (!currentUser.value) throw new Error('Sign in first.')
  name=String(name).trim()
  if (!name || name.length>200 || name.toLowerCase()==='overall' || categoryNames.value.some(c=>c.toLowerCase()===name.toLowerCase())) throw new Error('Choose a unique category name (not Overall).')
  if (!Number.isSafeInteger(amount)||amount<0) throw new Error('Budget must be a non-negative whole Rupiah amount.')
  const {data,error}=await supabase.from('categories').insert([{name}]).select().single()
  if(error||!data) throw new Error('Could not create category. Check your connection and permissions.')
  categories.value=[...categories.value,data].sort((a,b)=>a.name.localeCompare(b.name))
  const warnings=[]
  const {error:budgetError}=await supabase.from('budgets').upsert([{category:name,amount}],{onConflict:'category'})
  if(budgetError) warnings.push('Budget not saved; edit it in Budgets.')
  else { try { await loadBudgets() } catch { warnings.push('Budget saved but could not refresh.') } }
  if(parseExamples(examples).length){
    try { await teachCategory({name,examples}) } catch { warnings.push('AI examples not saved; use Teach AI below to retry.') }
  }
  return `Category ${name} created. ${warnings.join(' ')}`.trim()
}

// Correct a saved trip without deleting its expenses or comments.
async function updateTripCategory(tripId, category) {
  const trip = trips.value.find(t => t.id === tripId), learningStore=memoryStore
  if (!currentUser.value || !trip || !categoryNames.value.includes(category)) throw new Error('Choose an existing category.')
  const {data,error} = await supabase.from('trips').update({category}).eq('id',tripId).select('id, category').single()
  if (error || !data) throw new Error('Could not change the category. Check your connection and permissions.')
  trip.category = data.category
  try{if(memoryStore===learningStore)learnName(trip.name,data.category)}catch(e){memory.value={...memory.value,error:`Category saved; AI could not learn it: ${e.message}`}}
}

async function deleteTrip(tripId) {
  await supabase.from('trips').delete().eq('id', tripId)
  trips.value = trips.value.filter(t => t.id !== tripId)
}

async function deleteExpense({ tripId, expId }) {
  await supabase.from('expenses').delete().eq('id', expId)
  const trip = trips.value.find(t => t.id === tripId)
  if (trip) trip.expenses = trip.expenses.filter(e => e.id !== expId)
}

async function deleteCategory(name) {
  await supabase.from('budgets').delete().eq('category', name)
  await supabase.from('categories').delete().eq('name', name)
  await Promise.all([loadCategories(), loadBudgets()])
}

function goToTrip(tripId) {
  page.value = 'trips'
  expandedTrip.value = tripId
}
</script>

<style>
@import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=DM+Sans:wght@300;400;500;600&display=swap');
:root { --bg:#f4f6f2; --surface:#fff; --surface2:#eff3ef; --border:#e0e6e0; --text:#192e28; --muted:#64756d; --subtle:#65776d; --accent:#237b59; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: var(--bg); color: var(--text); font-family: 'DM Sans', sans-serif; min-height: 100vh; }
h1, h2, h3, h4 { font-family: 'DM Sans', system-ui, sans-serif; }
::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: var(--surface); } ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 2px; }

/* Container — extra bottom padding on mobile for bottom nav */
.container { margin-left:244px; max-width: 1600px; padding:36px clamp(24px,4vw,64px) 48px; }
@media (max-width: 760px) {
  .container { margin-left:0; padding: 22px 16px 100px; }
}

.card { background: var(--surface); border: 1px solid var(--border); border-radius: 16px; }
.btn { cursor: pointer; border: none; font-family: 'DM Sans', sans-serif; font-weight: 600; border-radius: 10px; transition: all 0.15s; display: inline-flex; align-items: center; gap: 6px; }
.btn:hover { opacity: 0.85; transform: translateY(-1px); }
.btn-primary { padding: 10px 20px; font-size: 14px; }
.btn-ghost { background: var(--surface2); color: var(--muted); padding: 8px 16px; font-size: 13px; }
.input { background: var(--bg); border: 1px solid var(--border); border-radius: 10px; padding: 10px 14px; color: var(--text); font-size: 16px; font-family: 'DM Sans', sans-serif; width: 100%; outline: none; transition: border-color 0.15s; }
.input:focus { border-color: #38bdf8; }
.tag { display: inline-block; padding: 3px 10px; border-radius: 20px; font-size: 11px; font-weight: 700; }
.progress-bar { height: 5px; background: var(--border); border-radius: 3px; overflow: hidden; }
.progress-fill { height: 100%; border-radius: 3px; transition: width 0.5s ease; }
.section-label { font-size: 11px; font-weight: 700; letter-spacing: 1.5px; color: var(--muted); text-transform: uppercase; margin-bottom: 14px; }

/* Grids — stack on mobile */
.grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
@media (max-width: 640px) {
  .grid-2 { grid-template-columns: 1fr; }
  .grid-3 { grid-template-columns: 1fr 1fr; }
}

.modal-bg { position: fixed; inset: 0; background: rgba(0,0,0,0.75); display: flex; align-items: flex-end; justify-content: center; z-index: 200; padding: 0; backdrop-filter: blur(4px); }
.modal { background: var(--surface); border: 1px solid var(--border); border-radius: 20px 20px 0 0; padding: 24px; width: 100%; max-width: 480px; max-height: 92vh; overflow-y: auto; }
@media (min-width: 641px) {
  .modal-bg { align-items: center; padding: 16px; }
  .modal { border-radius: 20px; }
}

.fade-enter-active, .fade-leave-active { transition: opacity 0.2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
.loading-screen { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; color: var(--muted); font-size: 14px; }
.data-loading { display: flex; justify-content: center; padding: 60px; }
.spinner { width: 28px; height: 28px; border: 3px solid var(--border); border-top-color: #38bdf8; border-radius: 50%; animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

/* Maintenance page */
.maintenance-screen { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: radial-gradient(ellipse at 50% 0%, #0d1f3c 0%, #0b0f1a 70%); padding: 20px; }
.maintenance-card { text-align: center; max-width: 420px; }
.maintenance-icon { font-size: 72px; margin-bottom: 20px; animation: wobble 2s ease-in-out infinite; }
.maintenance-card h1 { font-size: 32px; font-weight: 800; color: #e8f0fe; margin-bottom: 14px; letter-spacing: -0.5px; }
.maintenance-card p { color: #4a6080; font-size: 15px; line-height: 1.7; }
.maintenance-footer { margin-top: 32px; color: #2a3f5f; font-size: 13px; }
@keyframes wobble { 0%, 100% { transform: rotate(-5deg); } 50% { transform: rotate(5deg); } }

body{font-family:'DM Sans',system-ui,sans-serif;font-size:15px}button,input,select{font:inherit}button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #73b99b;outline-offset:3px}.card{box-shadow:0 2px 4px #172d2105}.btn-primary{min-height:42px;color:white!important}.btn-ghost{border:1px solid var(--border);color:var(--text)}.input{background:var(--surface);min-height:42px}.input:focus{border-color:var(--accent)}.section-label{color:var(--text);font-size:13px;letter-spacing:0;text-transform:none}.progress-bar{height:8px}.modal-bg{background:#142e2a66}.modal{box-shadow:0 24px 80px #142e2a33}.page-header{flex-wrap:wrap;gap:12px}.nav-btn{border:0;background:var(--surface2);color:var(--muted);padding:10px 15px;border-radius:9px;cursor:pointer;font-weight:600}.nav-btn.active{background:#e1eee5;color:#185d43}.stat-val{font-variant-numeric:tabular-nums;word-break:normal!important;overflow-wrap:anywhere}.trip-card{box-shadow:0 2px 4px #172d2105}.btn:disabled{opacity:.5;cursor:not-allowed}@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;transition-duration:.01ms!important}}
</style>
