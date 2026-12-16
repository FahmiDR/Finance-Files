<template>
  <div>
    <div class="page-header">
      <div>
        <h2>Recaps</h2>
        <p class="sub">Monthly & yearly summaries</p>
      </div>
      <div style="display:flex;gap:6px">
        <button v-for="r in ['monthly','yearly']" :key="r" class="nav-btn" :class="{ active: activeRecap === r }" :style="activeRecap === r ? { '--c': currentColor } : {}" @click="activeRecap = r" style="text-transform:capitalize">{{ r }}</button>
      </div>
    </div>

    <!-- Monthly -->
    <template v-if="activeRecap === 'monthly'">
      <div style="margin-bottom:16px">
        <input type="month" class="input" style="width:auto" :value="filterMonth" @change="$emit('updateMonth', $event.target.value)" />
      </div>

      <div class="grid-3" style="margin-bottom:16px">
        <div class="card stat-card" v-for="s in monthlyStats" :key="s.label">
          <div class="stat-icon">{{ s.icon }}</div>
          <div class="stat-val" :style="{ color: currentColor }">{{ s.val }}</div>
          <div class="stat-label">{{ s.label }}</div>
        </div>
      </div>

      <div class="card" style="padding:18px;margin-bottom:14px">
        <div class="section-label">Category Breakdown</div>
        <div v-for="cat in categoriesWithSpend" :key="cat" style="margin-bottom:12px">
          <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:5px">
            <span style="font-weight:600">{{ cat }}</span>
            <span :style="{ color: currentColor, fontWeight: 700 }">{{ fmt(spentByCategory[cat]) }}</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" :style="{ width: catPct(cat) + '%', background: currentColor }" />
          </div>
        </div>
        <div v-if="!categoriesWithSpend.length" style="color:var(--muted);font-size:13px">No expenses this month.</div>
      </div>

      <div class="card" style="padding:18px">
        <div class="section-label">Member Breakdown</div>
        <div v-for="m in members" :key="m" style="margin-bottom:12px">
          <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:5px">
            <span style="font-weight:600">{{ memberAvatars[m] }} {{ m }}</span>
            <span :style="{ color: memberColors[m], fontWeight: 700 }">{{ fmt(spentByMember[m] || 0) }}</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" :style="{ width: memberPct(m) + '%', background: memberColors[m] }" />
          </div>
        </div>
      </div>
    </template>

    <!-- Yearly -->
    <template v-if="activeRecap === 'yearly'">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px"><label for="report-year">Report year</label><input id="report-year" class="input" style="width:130px" type="number" min="1900" max="2100" :value="filterMonth.slice(0,4)" @change="changeYear($event.target.value)"/></div>
      <div class="card" style="padding:18px;margin-bottom:14px">
        <div class="section-label">Monthly Spending — {{ filterMonth.slice(0,4) }}</div>
        <div class="bar-chart">
          <div v-for="(mo, i) in months" :key="mo" class="bar-col">
            <div class="bar-label-top">{{ monthVal(i) > 0 ? 'Rp ' + Math.round(monthVal(i)).toLocaleString('id-ID') : '' }}</div>
            <div class="bar-wrap">
              <div class="bar-fill" :style="{ height: barHeight(i) + '%', background: currentColor }" />
            </div>
            <div class="bar-label-bot">{{ mo }}</div>
          </div>
        </div>
      </div>

      <div class="card" style="padding:18px">
        <div class="section-label">Yearly Total</div>
        <div :style="{ fontWeight: 800, fontSize: '36px', color: currentColor, fontFamily: 'Syne, sans-serif' }">{{ fmt(yearlyTotal) }}</div>
        <div style="font-size:13px;color:var(--muted);margin-top:6px">across {{ trips.length }} trips and {{ allExpenses.length }} expenses</div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
const props = defineProps(['trips','allExpenses','categories','members','memberColors','memberAvatars','currentColor','filterMonth'])
const emit=defineEmits(['updateMonth'])
function changeYear(y){if(/^\d{4}$/.test(y)&&Number(y)>=1900&&Number(y)<=2100)emit('updateMonth',y+props.filterMonth.slice(4))}

const activeRecap = ref('monthly')
const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

function fmt(v) { return 'Rp ' + Math.round(Number(v)).toLocaleString('id-ID') }

const monthlyExpenses = computed(() => props.allExpenses.filter(e => e.date.startsWith(props.filterMonth)))
const monthlyTotal = computed(() => monthlyExpenses.value.reduce((s,e) => s + Number(e.amount), 0))
const spentByCategory = computed(() => { const m={}; monthlyExpenses.value.forEach(e => { m[e.category]=(m[e.category]||0)+Number(e.amount) }); return m })
const spentByMember = computed(() => { const m={}; monthlyExpenses.value.forEach(e => { m[e.member]=(m[e.member]||0)+Number(e.amount) }); return m })
const categoriesWithSpend = computed(() => props.categories.filter(c => spentByCategory.value[c]))
const yearlyTotal = computed(() => props.allExpenses.filter(e => e.date?.startsWith(props.filterMonth.slice(0,4))).reduce((s,e) => s + Number(e.amount), 0))

function catPct(cat) { return monthlyTotal.value ? Math.min(100, ((spentByCategory.value[cat]||0) / monthlyTotal.value) * 100) : 0 }
function memberPct(m) { return monthlyTotal.value ? Math.min(100, ((spentByMember.value[m]||0) / monthlyTotal.value) * 100) : 0 }

function monthVal(i) {
  const key = `${props.filterMonth.slice(0,4)}-${String(i+1).padStart(2,'0')}`
  return props.allExpenses.filter(e => e.date.startsWith(key)).reduce((s,e) => s + Number(e.amount), 0)
}
const maxMonthVal = computed(() => Math.max(...months.map((_,i) => monthVal(i)), 1))
function barHeight(i) { const v = monthVal(i); return v ? Math.max(4, (v / maxMonthVal.value) * 100) : 2 }

const monthlyStats = computed(() => [
  { label: 'Total Spent', val: fmt(monthlyTotal.value), icon: '💸' },
  { label: 'Trips', val: props.trips.filter(t => t.date.startsWith(props.filterMonth)).length, icon: '🛒' },
  { label: 'Expenses', val: monthlyExpenses.value.length, icon: '🧾' },
])
</script>

<style scoped>
.page-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }
h2 { font-size: 26px; font-weight: 800; }
.sub { color: var(--muted); font-size: 13px; }
.nav-btn { cursor: pointer; background: none; border: none; font-family: 'DM Sans', sans-serif; padding: 8px 14px; border-radius: 10px; font-size: 13px; font-weight: 600; color: var(--muted); transition: all 0.15s; }
.nav-btn.active { background: color-mix(in srgb, var(--c) 15%, transparent); color: var(--c); }
.nav-btn:hover { color: var(--text); }
.stat-card { padding: 18px; }
.stat-icon { font-size: 24px; margin-bottom: 8px; }
.stat-val { font-size: 22px; font-weight: 800; font-family: 'Syne', sans-serif; }
.stat-label { font-size: 11px; color: var(--muted); margin-top: 3px; text-transform: uppercase; letter-spacing: 0.5px; }

.bar-chart { display: flex; gap: 6px; align-items: flex-end; height: 160px; padding-bottom: 24px; position: relative; }
.bar-col { flex: 1; display: flex; flex-direction: column; align-items: center; height: 100%; }
.bar-label-top { font-size: 8px; color: var(--muted); font-weight: 700; height: 16px; display: flex; align-items: flex-end; }
.bar-wrap { flex: 1; width: 100%; display: flex; align-items: flex-end; background: var(--surface2); border-radius: 4px 4px 0 0; overflow: hidden; }
.bar-fill { width: 100%; border-radius: 4px 4px 0 0; transition: height 0.5s ease; }
.bar-label-bot { font-size: 9px; color: var(--muted); margin-top: 4px; position: absolute; bottom: 0; }
</style>
