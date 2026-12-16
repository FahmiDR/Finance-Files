<template>
  <div>
    <div class="page-header">
      <div>
        <h2>Budgets</h2>
        <p class="sub">Set limits per category</p>
      </div>
      <button
        class="btn btn-primary"
        :style="{ background: currentColor, color: '#0b0f1a' }"
        @click.stop="openEdit"
      >
        ✏️ Edit Budgets
      </button>
    </div>

    <!-- Overall — protected, no delete -->
    <div class="card" style="padding:20px;margin-bottom:16px;position:relative">
      <div style="display:flex;justify-content:space-between;margin-bottom:10px;align-items:flex-start">
        <div>
          <div style="font-weight:800;font-size:18px">Overall Budget</div>
          <div style="font-size:12px;color:var(--muted)">Total monthly spending limit</div>
        </div>
        <div style="text-align:right">
          <div :style="{ fontWeight: 800, fontSize: '22px', color: currentColor }">{{ fmt(monthlyTotal) }}</div>
          <div style="font-size:12px;color:var(--muted)">of {{ fmt(budgets.overall || 0) }}</div>
        </div>
      </div>
      <div class="progress-bar" style="height:10px">
        <div class="progress-fill" :style="{ width: overallPct + '%', background: monthlyTotal > (budgets.overall || 0) ? '#f87171' : currentColor }" />
      </div>
      <div style="font-size:12px;color:var(--muted);margin-top:6px">{{ Math.round(overallPct) }}% used</div>
    </div>

    <!-- Per category — with delete -->
    <div class="grid-2" style="margin-bottom:16px">
      <div class="card cat-card" v-for="cat in categories" :key="cat">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <span style="font-weight:700;font-size:14px">{{ cat }}</span>
          <div style="display:flex;align-items:center;gap:6px">
            <span class="tag" :style="isOver(cat) ? { background:'#f8717120', color:'#f87171' } : { background: currentColor+'20', color: currentColor }">
              {{ isOver(cat) ? 'Over!' : Math.round(catPct(cat)) + '%' }}
            </span>
            <button class="delete-cat-btn" @click="confirmDeleteCategory(cat)" title="Delete category">✕</button>
          </div>
        </div>
        <div style="font-size:12px;color:var(--muted);margin-bottom:8px">
          {{ fmt(spentByCategory[cat] || 0) }} / {{ fmt(budgets[cat] || 0) }}
        </div>
        <div class="progress-bar">
          <div class="progress-fill" :style="{ width: catPct(cat) + '%', background: isOver(cat) ? '#f87171' : currentColor }" />
        </div>
      </div>
    </div>

    <!-- Add custom category and optional local training examples -->
    <div class="card category-training">
      <div class="section-label">Add Custom Category</div>
      <form class="category-form" @submit.prevent="submitCategory">
        <label>Category name<input class="input" placeholder="e.g. Cats Expense" v-model="newCatName" required /></label>
        <label>Monthly budget (optional)<input class="input" placeholder="Rp 0" type="number" min="0" step="1" v-model="newCatBudget" /></label>
        <label>Teach AI (optional)<textarea class="input" rows="3" v-model="newCatExamples" placeholder="Cat food, cat toys, Whiskas, pasir kucing" /></label>
        <p class="sub">Separate examples with commas or new lines. The local AI remembers them for future FIS entries.</p>
        <button class="btn btn-primary" type="submit" :disabled="adding || !newCatName.trim()">{{ adding ? 'Adding…' : '+ Add category' }}</button>
      </form>
      <p v-if="addMessage" role="status" class="training-status">{{ addMessage }}</p>
    </div>
    <div class="card category-training">
      <div class="section-label">✦ Teach AI</div>
      <p class="sub">Add examples to any existing category without creating an expense. Saved locally and synchronized to your personal AI Memory when connected.</p>
      <form class="category-form" @submit.prevent="submitTeaching">
        <label>Category<select class="input" v-model="teachName" required><option value="" disabled>Select category</option><option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option></select></label>
        <label>Trip name examples<textarea class="input" rows="3" v-model="teachText" placeholder="Whiskas tuna, cat litter, cat toys" required /></label>
        <button class="btn btn-primary" type="submit" :disabled="teaching || !teachName || !teachText.trim()">{{ teaching ? 'Learning…' : 'Teach AI' }}</button>
      </form>
      <p v-if="teachMessage" role="status" class="training-status">{{ teachMessage }}</p>
    </div>

    <!-- Edit Budgets Modal -->
    <Teleport to="body">
      <Transition name="fade">
        <div class="modal-bg" v-if="showEdit" @click.self="showEdit = false">
          <div class="modal" @click.stop>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px">
              <h3 style="font-weight:800;font-size:18px">Edit Budgets</h3>
              <button class="btn btn-ghost" style="padding:6px 12px;font-size:18px" @click="showEdit = false">×</button>
            </div>
            <div class="form-stack">
              <!-- Overall always first, always there -->
              <div>
                <label class="field-label">🏠 Overall Monthly Budget (Rp)</label>
                <input class="input" type="number" v-model.number="tempBudgets.overall" />
              </div>
              <div style="height:1px;background:var(--border);margin:4px 0" />
              <div v-for="cat in categories" :key="cat">
                <label class="field-label">{{ cat }} (Rp)</label>
                <input
                  class="input"
                  type="number"
                  :value="tempBudgets[cat] || 0"
                  @input="tempBudgets[cat] = Number($event.target.value)"
                />
              </div>
              <div style="display:flex;gap:8px;margin-top:8px">
                <button
                  class="btn btn-primary"
                  :style="{ background: currentColor, color: '#0b0f1a', flex: 1, justifyContent: 'center' }"
                  @click="save"
                >
                  {{ saving ? 'Saving...' : 'Save Budgets' }}
                </button>
                <button class="btn btn-ghost" @click="showEdit = false">Cancel</button>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Confirm Delete Category Modal -->
    <Teleport to="body">
      <Transition name="fade">
        <div class="modal-bg" v-if="deleteTarget" @click.self="deleteTarget = null">
          <div class="modal" style="max-width:340px;text-align:center" @click.stop>
            <div style="font-size:40px;margin-bottom:12px">🗑️</div>
            <h3 style="font-weight:800;font-size:18px;margin-bottom:8px">Delete Category?</h3>
            <p style="color:var(--muted);font-size:13px;margin-bottom:20px">
              Delete <strong style="color:var(--text)">{{ deleteTarget }}</strong>?<br/>
              This removes the budget limit but won't affect existing expenses.
            </p>
            <div style="display:flex;gap:8px">
              <button class="btn btn-ghost" style="flex:1;justify-content:center" @click="deleteTarget = null">Cancel</button>
              <button
                class="btn btn-primary"
                style="flex:1;justify-content:center;background:#f87171;color:#fff"
                @click="executeDeleteCategory"
              >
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
import { ref, computed } from 'vue'

const props = defineProps(['budgets', 'categories', 'spentByCategory', 'monthlyTotal', 'currentColor', 'addCategory', 'teachCategory'])
const emit = defineEmits(['saveBudgets', 'deleteCategory'])

const showEdit = ref(false)
const saving = ref(false)
const tempBudgets = ref({})
const newCatName = ref('')
const newCatBudget = ref('')
const newCatExamples=ref(''), adding=ref(false), addMessage=ref('')
const teachName=ref(''), teachText=ref(''), teaching=ref(false), teachMessage=ref('')
const deleteTarget = ref(null)
const deleting = ref(false)

function fmt(v) { return 'Rp ' + Math.round(Number(v)).toLocaleString('id-ID') }

const overallPct = computed(() => {
  const overall = props.budgets?.overall || 0
  return overall ? Math.min(100, (props.monthlyTotal / overall) * 100) : 0
})

function catPct(cat) {
  const budget = props.budgets?.[cat] || 0
  return budget ? Math.min(100, ((props.spentByCategory[cat] || 0) / budget) * 100) : 0
}

function isOver(cat) {
  return (props.spentByCategory[cat] || 0) > (props.budgets?.[cat] || 0) && (props.budgets?.[cat] || 0) > 0
}

function openEdit() {
  tempBudgets.value = { ...(props.budgets || {}) }
  showEdit.value = true
}

async function save() {
  saving.value = true
  emit('saveBudgets', { ...tempBudgets.value })
  setTimeout(() => {
    saving.value = false
    showEdit.value = false
  }, 800)
}

async function submitCategory() {
  if (adding.value || !newCatName.value.trim()) return
  adding.value=true; addMessage.value=''
  try {
    addMessage.value=await props.addCategory({name:newCatName.value.trim(),amount:Number(newCatBudget.value || 0),examples:newCatExamples.value})
    teachName.value=newCatName.value.trim()
    newCatName.value='';newCatBudget.value='';newCatExamples.value=''
  } catch(e) { addMessage.value=e.message||'Unable to create category.' }
  finally { adding.value=false }
}
async function submitTeaching() {
  if(teaching.value||!teachName.value||!teachText.value.trim())return
  teaching.value=true;teachMessage.value=''
  try {
    const count=await props.teachCategory({name:teachName.value,examples:teachText.value})
    teachMessage.value=count?`Learned ${count} example(s) for ${teachName.value}.`:'No valid examples. Enter at least two characters per example.'
    if(count)teachText.value=''
  } catch(e) { teachMessage.value=e.message||'Unable to store AI examples.' }
  finally { teaching.value=false }
}

function confirmDeleteCategory(cat) {
  deleteTarget.value = cat
}

async function executeDeleteCategory() {
  if (!deleteTarget.value || deleting.value) return
  deleting.value = true
  emit('deleteCategory', deleteTarget.value)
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
.cat-card { padding: 16px; }
.field-label { font-size: 12px; color: var(--muted); display: block; margin-bottom: 5px; font-weight: 600; }
.form-stack { display: flex; flex-direction: column; gap: 12px; }
.delete-cat-btn {
  background: none;
  border: none;
  color: var(--muted);
  font-size: 13px;
  cursor: pointer;
  padding: 3px 6px;
  border-radius: 6px;
  transition: all 0.15s;
  line-height: 1;
  flex-shrink: 0;
}
.delete-cat-btn:hover { background: #f8717120; color: #f87171; }
.category-training{padding:18px;margin-bottom:16px}.category-form{display:grid;gap:10px;margin-top:12px}.category-form label{display:grid;gap:5px;font-size:12px;font-weight:600}.category-form textarea{resize:vertical;min-height:76px}.category-form button{justify-self:start}.training-status{margin-top:10px;font-size:13px;color:var(--text)}
</style>
