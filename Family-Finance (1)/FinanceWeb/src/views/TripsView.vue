<template>
  <div>
    <div class="page-header">
      <div>
        <h2>Shopping Trips</h2>
        <p class="sub">{{ trips.length }} trips logged</p>
      </div>
      <div class="trip-actions">
        <button type="button" class="btn fis-toggle" :class="{ 'fis-active': showFIS }" :aria-expanded="showFIS" aria-controls="trip-fis-panel" title="Fast Input Shopping" @click="toggleFIS">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m13 2-9 12h7l-1 8 10-12h-7l1-8z"/></svg>
          FIS <span class="fis-chevron" aria-hidden="true">{{ showFIS ? '▴' : '▾' }}</span>
        </button>
        <button type="button" class="btn btn-primary" :style="{ background: currentColor, color: '#0b0f1a' }" @click="showAddTrip = true">+ New Trip</button>
      </div>
    </div>

    <!-- Keep the form mounted while collapsed so unfinished input is preserved. -->
    <div v-show="showFIS" id="trip-fis-panel" ref="fisPanel">
      <slot name="fast-shopping" />
    </div>

    <div class="trip-tools"><input class="input" v-model="search" placeholder="Search trips, stores or categories" aria-label="Search trips"/><select class="input" v-model="categoryFilter" aria-label="Filter category"><option value="">All categories</option><option v-for="c in categories" :key="c">{{c}}</option></select></div>
    <div v-if="!filteredTrips.length" class="card" style="padding:32px;text-align:center;color:var(--muted)">No matching trips. Create a trip or change your filters.</div>
    <div v-for="trip in filteredTrips" :key="trip.id" class="trip-card">
      <!-- Trip Header -->
      <div class="trip-header">
        <div class="trip-info" @click="$emit('expand', expandedTrip === trip.id ? null : trip.id)">
          <div class="trip-title-row">
            <span class="trip-name">{{ trip.name }}</span>
            <span class="tag" :style="{ background: currentColor + '20', color: currentColor }">{{ trip.category }}</span>
          </div>
          <div class="trip-meta">
            🏪 {{ trip.store }} &nbsp;·&nbsp; 📅 {{ fmtDate(trip.date) }} {{ trip.time }} &nbsp;·&nbsp; {{ memberAvatars[trip.member] }} {{ trip.member }}
          </div>
        </div>
        <div class="trip-right">
          <div :style="{ color: currentColor, fontWeight: 800, fontSize: '18px' }">{{ fmt(tripTotal(trip)) }}</div>
          <div style="font-size:11px;color:var(--muted);margin-bottom:6px">{{ (trip.expenses || []).length }} items · {{ expandedTrip === trip.id ? '▲' : '▼' }}</div>
          <button class="delete-btn" @click.stop="confirmDeleteTrip(trip)">🗑 Delete Trip</button>
        </div>
      </div>

      <!-- Correct a category even after saving (including Other). -->
      <div class="category-edit" v-if="expandedTrip === trip.id">
        <label :for="'trip-category-'+trip.id">Category</label>
        <select class="input" :id="'trip-category-'+trip.id" :value="trip.category" :disabled="categoryBusy === trip.id" @change="changeTripCategory(trip, $event)">
          <option v-if="!categories.includes(trip.category)" :value="trip.category" disabled>{{ trip.category }}</option>
          <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
        </select>
        <small v-if="categoryNotice.id === trip.id" role="status">{{ categoryNotice.text }}</small>
        <small v-else>Change the category to teach your local AI.</small>
      </div>
      <!-- Expenses -->
      <template v-if="expandedTrip === trip.id">
        <div class="expenses-list">
          <div v-for="exp in trip.expenses" :key="exp.id" class="expense-block">
            <div class="expense-row">
              <div style="flex:1">
                <div style="font-weight:600;font-size:14px">{{ exp.name }}</div>
                <div style="font-size:11px;color:var(--muted)">{{ memberAvatars[exp.member] }} {{ exp.member }}</div>
              </div>
              <div style="display:flex;align-items:center;gap:12px">
                <div :style="{ color: currentColor, fontWeight: 700, fontSize: '15px' }">{{ fmt(exp.amount) }}</div>
                <button class="delete-exp-btn" @click.stop="confirmDeleteExpense(trip, exp)" title="Delete expense">✕</button>
              </div>
            </div>
            <!-- Comments -->
            <div class="comments-section">
              <div v-for="(c, i) in exp.comments" :key="i" class="comment">
                <span :style="{ color: memberColors[c.author], fontWeight: 700, fontSize: '12px' }">{{ memberAvatars[c.author] }} {{ c.author }}</span>
                <span style="color:var(--muted);font-size:10px;margin-left:6px">{{ c.time || fmtTime(c.created_at) }}</span>
                <div style="color:var(--text);font-size:13px;margin-top:3px">{{ c.text }}</div>
              </div>
              <div class="comment-input-row">
                <input class="input" style="font-size:12px;padding:7px 10px" placeholder="Add a comment..." v-model="commentDraft[`${trip.id}-${exp.id}`]" @keydown.enter="submitComment(trip.id, exp.id)" />
                <button class="btn" :style="{ background: currentColor, color: '#0b0f1a', padding: '7px 14px', fontSize: '12px', flexShrink: 0 }" @click="submitComment(trip.id, exp.id)">Send</button>
              </div>
            </div>
          </div>
        </div>

        <!-- Add expense -->
        <div class="add-expense-section">
          <template v-if="showAddExpense === trip.id">
            <div class="add-expense-form">
              <div style="display:grid;grid-template-columns:1fr 110px;gap:8px;margin-bottom:8px">
                <input class="input" placeholder="Item name" v-model="newExpense.name" />
                <input class="input" placeholder="Amount (Rp)" type="number" v-model="newExpense.amount" />
              </div>
              <select class="input" style="margin-bottom:8px" v-model="newExpense.member">
                <option v-for="m in members" :key="m">{{ m }}</option>
              </select>
              <div style="display:flex;gap:8px">
                <button class="btn btn-primary" :style="{ background: currentColor, color: '#0b0f1a', flex: 1 }" @click="submitExpense(trip.id)">Add Item</button>
                <button class="btn btn-ghost" @click="showAddExpense = null">Cancel</button>
              </div>
            </div>
          </template>
          <button v-else class="btn btn-ghost" style="width:100%" @click="showAddExpense = trip.id; newExpense.member = currentUser">+ Add Item to Trip</button>
        </div>
      </template>
    </div>

    <!-- Add Trip Modal -->
    <Teleport to="body">
      <Transition name="fade">
        <div class="modal-bg" v-if="showAddTrip" @click.self="showAddTrip = false">
          <div class="modal">
            <h3 style="font-weight:800;font-size:18px;margin-bottom:18px">New Shopping Trip</h3>
            <div class="form-stack">
              <input class="input" placeholder="Trip name (e.g. Weekly Groceries)" v-model="newTrip.name" />
              <input class="input" placeholder="Store / Location" v-model="newTrip.store" />
              <select class="input" v-model="newTrip.category">
                <option v-for="c in categories" :key="c">{{ c }}</option>
              </select>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
                <input class="input" type="date" v-model="newTrip.date" />
                <input class="input" type="time" v-model="newTrip.time" />
              </div>
              <div style="display:flex;gap:8px;margin-top:4px">
                <button class="btn btn-primary" :style="{ background: currentColor, color: '#0b0f1a', flex: 1 }" @click="submitTrip">Create Trip</button>
                <button class="btn btn-ghost" @click="showAddTrip = false">Cancel</button>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Confirm Delete Modal -->
    <Teleport to="body">
      <Transition name="fade">
        <div class="modal-bg" v-if="deleteTarget" @click.self="deleteTarget = null">
          <div class="modal" style="max-width:340px;text-align:center">
            <div style="font-size:40px;margin-bottom:12px">🗑️</div>
            <h3 style="font-weight:800;font-size:18px;margin-bottom:8px">
              {{ deleteTarget.type === 'trip' ? 'Delete Trip?' : 'Delete Expense?' }}
            </h3>
            <p style="color:var(--muted);font-size:13px;margin-bottom:20px">
              <strong style="color:var(--text)">{{ deleteTarget.name }}</strong>
              <br/>
              {{ deleteTarget.type === 'trip' ? 'This will also delete all expenses and comments inside.' : 'This will also delete all comments on this expense.' }}
            </p>
            <div style="display:flex;gap:8px">
              <button class="btn btn-ghost" style="flex:1;justify-content:center" @click="deleteTarget = null">Cancel</button>
              <button class="btn btn-primary" style="flex:1;justify-content:center;background:#f87171;color:#fff" @click="executeDelete">
                {{ deleting ? 'Deleting...' : 'Yes, Delete' }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
const props = defineProps(['trips','categories','members','memberColors','memberAvatars','currentUser','currentColor','expandedTrip','updateCategory'])
const emit = defineEmits(['addTrip','addExpense','addComment','expand','deleteTrip','deleteExpense'])

function fmt(v) { return 'Rp ' + Math.round(Number(v)).toLocaleString('id-ID') }
function fmtDate(d) { return new Date(d).toLocaleDateString('en-MY', { day:'numeric', month:'short' }) }
function fmtTime(ts) { return ts ? new Date(ts).toTimeString().slice(0,5) : '' }
function tripTotal(t) { return (t.expenses || []).reduce((s,e) => s + Number(e.amount), 0) }

const categoryBusy=ref(null)
const categoryNotice=ref({id:null,text:''})
async function changeTripCategory(trip,event) {
  const chosen=event.target.value
  if (chosen===trip.category || categoryBusy.value!==null) {event.target.value=trip.category;return}
  categoryBusy.value=trip.id;categoryNotice.value={id:trip.id,text:'Saving…'}
  try {await props.updateCategory(trip.id,chosen);categoryNotice.value={id:trip.id,text:'Category updated and remembered.'}}
  catch(e){event.target.value=trip.category;categoryNotice.value={id:trip.id,text:e.message||'Could not update category.'}}
  finally{categoryBusy.value=null}
}

const showFIS = ref(false)
const fisPanel = ref(null)
async function toggleFIS() {
  showFIS.value = !showFIS.value
  if (showFIS.value) {
    await nextTick()
    fisPanel.value?.querySelector('input:not(:disabled)')?.focus()
  }
}

const search=ref('')
const categoryFilter=ref('')
const filteredTrips=computed(()=>props.trips.filter(t=>(!categoryFilter.value||t.category===categoryFilter.value)&&[t.name,t.store,t.category].some(v=>String(v||'').toLowerCase().includes(search.value.toLowerCase().trim()))))
const showAddTrip = ref(false)
const showAddExpense = ref(null)
const commentDraft = ref({})
const deleteTarget = ref(null)
const deleting = ref(false)

const newTrip = ref({ name:'', store:'', category:'Groceries', date: new Date().toISOString().slice(0,10), time: new Date().toTimeString().slice(0,5) })
const newExpense = ref({ name:'', amount:'', member:'' })

function submitTrip() {
  if (!newTrip.value.name || !newTrip.value.store) return
  emit('addTrip', { ...newTrip.value })
  newTrip.value = { name:'', store:'', category:'Groceries', date: new Date().toISOString().slice(0,10), time: new Date().toTimeString().slice(0,5) }
  showAddTrip.value = false
}

function submitExpense(tripId) {
  if (!newExpense.value.name.trim() || !Number.isFinite(Number(newExpense.value.amount)) || Number(newExpense.value.amount) <= 0) return
  emit('addExpense', { tripId, expense: { name: newExpense.value.name, amount: Number(newExpense.value.amount), member: newExpense.value.member || props.currentUser } })
  newExpense.value = { name:'', amount:'', member:'' }
  showAddExpense.value = null
}

function submitComment(tripId, expId) {
  const key = `${tripId}-${expId}`
  const text = commentDraft.value[key]?.trim()
  if (!text) return
  emit('addComment', { tripId, expId, text })
  commentDraft.value[key] = ''
}

function confirmDeleteTrip(trip) {
  deleteTarget.value = { type: 'trip', id: trip.id, name: trip.name }
}

function confirmDeleteExpense(trip, exp) {
  deleteTarget.value = { type: 'expense', id: exp.id, tripId: trip.id, name: exp.name }
}

async function executeDelete() {
  if (!deleteTarget.value || deleting.value) return
  deleting.value = true
  if (deleteTarget.value.type === 'trip') {
    emit('deleteTrip', deleteTarget.value.id)
  } else {
    emit('deleteExpense', { tripId: deleteTarget.value.tripId, expId: deleteTarget.value.id })
  }
  setTimeout(() => {
    deleting.value = false
    deleteTarget.value = null
  }, 400)
}
</script>

<style scoped>
.page-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }
h2 { font-size: 26px; font-weight: 800; }
.sub { color: var(--muted); font-size: 13px; }
.trip-actions { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
.trip-actions .btn { min-height:42px; white-space:nowrap; justify-content:center; }
.fis-toggle { background:var(--surface); color:#237b59; border:1px solid #9ac6ad; padding:10px 14px; font-size:14px; }
.fis-toggle.fis-active { background:#e1eee5; color:#185d43; border-color:#73b99b; }
.fis-chevron { font-size:12px; }
@media(max-width:480px) { .trip-actions { width:100%; } .trip-actions .btn-primary { flex:1; } }

.trip-card { background: var(--surface); border: 1px solid var(--border); border-radius: 16px; margin-bottom: 12px; overflow: hidden; transition: border-color 0.2s; }
.trip-card:hover { border-color: var(--subtle); }
.trip-header { padding: 16px 18px; display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
.trip-info { flex: 1; cursor: pointer; }
.trip-title-row { display: flex; align-items: center; gap: 8px; margin-bottom: 5px; flex-wrap: wrap; }
.trip-name { font-weight: 700; font-size: 15px; }
.trip-meta { font-size: 12px; color: var(--muted); }
.trip-right { text-align: right; flex-shrink: 0; display: flex; flex-direction: column; align-items: flex-end; }

.delete-btn { background: none; border: 1px solid #f8717140; color: #f87171; border-radius: 8px; padding: 4px 10px; font-size: 11px; font-family: 'DM Sans', sans-serif; cursor: pointer; transition: all 0.15s; font-weight: 600; }
.delete-btn:hover { background: #f8717120; border-color: #f87171; }

.delete-exp-btn { background: none; border: none; color: var(--muted); font-size: 14px; cursor: pointer; padding: 4px 6px; border-radius: 6px; transition: all 0.15s; line-height: 1; }
.delete-exp-btn:hover { background: #f8717120; color: #f87171; }

.expenses-list { border-top: 1px solid var(--border); }
.expense-block { border-bottom: 1px solid var(--bg); }
.expense-block:last-child { border-bottom: none; }
.expense-row { padding: 12px 18px; display: flex; justify-content: space-between; align-items: center; }
.comments-section { padding: 0 18px 12px; background: color-mix(in srgb, var(--bg) 60%, transparent); }
.comment { background: var(--bg); border-radius: 8px; padding: 8px 12px; margin-bottom: 6px; }
.comment-input-row { display: flex; gap: 6px; margin-top: 6px; }
.add-expense-section { padding: 12px 18px; border-top: 1px solid var(--border); background: var(--surface2); }
.form-stack { display: flex; flex-direction: column; gap: 10px; }
.trip-tools{display:grid;grid-template-columns:2fr 1fr;gap:10px;margin-bottom:18px}@media(max-width:500px){.trip-tools{grid-template-columns:1fr}}
.category-edit{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 16px;border-top:1px solid var(--border);font-size:12px}.category-edit .input{width:auto;min-width:125px;flex:1}.category-edit small{color:var(--muted);flex-basis:100%}</style>
