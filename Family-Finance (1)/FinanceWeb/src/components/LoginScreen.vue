<template>
  <div class="login-screen">

    <!-- ===== SPLASH SCREEN ===== -->
    <Transition name="splash-fade">
      <div v-if="phase === 'splash'" class="splash">
        <div class="splash-logo" :class="{ animate: splashAnimating }"><img src="/fw.svg" alt="FW" width="76" height="76"/></div>
        <div class="splash-name" :class="{ animate: splashAnimating }">FinanceWeb</div>
        <div class="splash-bar">
          <div class="splash-bar-fill" :style="{ width: splashProgress + '%' }" />
        </div>
      </div>
    </Transition>

    <!-- ===== LANDING PAGE ===== -->
    <Transition name="page-slide">
      <div v-if="phase === 'landing'" class="landing">
        <div class="landing-top">
          <div class="landing-logo"><img src="/fw.svg" alt="FW" width="76" height="76"/></div>
          <h1 class="landing-title">FinanceWeb</h1>
          <p class="landing-tagline">Spend thoughtfully.<br/>Plan better, together.</p>
        </div>

        <div class="features">
          <div class="feature-card" v-for="f in features" :key="f.icon">
            <span class="feature-icon">{{ f.icon }}</span>
            <div>
              <div class="feature-title">{{ f.title }}</div>
              <div class="feature-desc">{{ f.desc }}</div>
            </div>
          </div>
        </div>

        <div class="landing-bottom">
          <button class="get-started-btn" @click="phase = 'pick'">
            Get Started →
          </button>
          <p class="landing-note">Your shared family workspace.</p>
        </div>
      </div>
    </Transition>

    <!-- ===== PICK MEMBER ===== -->
    <Transition name="page-slide">
      <div v-if="phase === 'pick'" class="login-card">
        <button class="back-btn" @click="phase = 'landing'">← Back</button>
        <div class="logo"><img src="/fw.svg" alt="FW" width="76" height="76"/></div>
        <h1>Who's logging in?</h1>
        <p class="subtitle">Select your profile</p>
        <div class="members">
          <button
            v-for="m in members"
            :key="m"
            class="member-btn"
            :style="{ '--c': colors[m] }"
            @click="selectMember(m)"
          >
            <span class="avatar">{{ avatars[m] }}</span>
            <span class="name">{{ m }}</span>
          </button>
        </div>
      </div>
    </Transition>

    <!-- ===== PIN ENTRY ===== -->
    <Transition name="page-slide">
      <div v-if="phase === 'pin'" class="login-card">
        <button class="back-btn" @click="phase = 'pick'; error = ''; password = ''">← Back</button>
        <div class="avatar-big">{{ avatars[selected] }}</div>
        <h2>Hey, {{ selected }}!</h2>
        <p class="subtitle">Sign in with your account password</p>
        <form class="password-form" @submit.prevent="signIn">
          <label for="account-password">Password</label>
          <div class="password-row"><input id="account-password" v-model="password" :type="showPassword ? 'text' : 'password'" autocomplete="current-password" required placeholder="Enter your password"/><button type="button" @click="showPassword=!showPassword">{{showPassword?'Hide':'Show'}}</button></div>
          <button class="get-started-btn" type="submit" :disabled="loading">{{loading?'Signing in…':'Sign in →'}}</button>
        </form>
        <div class="error" role="alert" v-if="error">{{error}}</div>
      </div>
    </Transition>

  </div>
</template>

<script setup>
import { ref } from 'vue'
import { supabase } from '../supabase.js'

const emit = defineEmits(['login'])

const members = ['Rikku', 'Mum', 'Dad']
const colors = { Rikku: '#38bdf8', Mum: '#f472b6', Dad: '#34d399' }
const avatars = { Rikku: '🦈', Mum: '🌸', Dad: '🌿' }

const features = [
  { icon: '🛒', title: 'Trip Grouping', desc: 'Group expenses by store visit' },
  { icon: '💬', title: 'Comments', desc: 'Leave notes on any expense' },
  { icon: '🎯', title: 'Budgets', desc: 'Set limits per category' },
  { icon: '📅', title: 'Recaps', desc: 'Monthly & yearly summaries' },
]

const EMAILS = {
  Rikku: 'rikku@family.local',
  Mum: 'mum@family.local',
  Dad: 'dad@family.local',
}


const phase = ref('landing')
const splashAnimating = ref(false)
const splashProgress = ref(0)
const selected = ref(null)
const password=ref('')
const showPassword=ref(false)
const error = ref('')
const loading = ref(false)
const attempts = ref(0)
const lockoutUntil = ref(0)



function selectMember(m) {
  selected.value = m
  password.value = ''
  error.value = ''
  showPassword.value=false
  phase.value = 'pin'
}

async function signIn(){
  if(loading.value||!password.value)return
  loading.value=true;error.value=''
  try{
    const {error:authError}=await supabase.auth.signInWithPassword({email:EMAILS[selected.value],password:password.value})
    if(authError){error.value='Unable to sign in. Check your password and connection.';return}
    password.value='';emit('login',selected.value)
  }catch(e){error.value='Connection failed. Please try again.'}finally{loading.value=false}
}
</script>
<style scoped>
.login-screen {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(ellipse at 50% 0%, #0d1f3c 0%, #0b0f1a 70%);
  overflow: hidden;
  position: relative;
}

/* ===== SPLASH ===== */
.splash {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
}
.splash-logo {
  font-size: 80px;
  opacity: 0;
  transform: scale(0.5);
  transition: all 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.splash-logo.animate { opacity: 1; transform: scale(1); }
.splash-name {
  font-family: 'Syne', sans-serif;
  font-size: 32px;
  font-weight: 800;
  color: #e8f0fe;
  letter-spacing: -1px;
  opacity: 0;
  transform: translateY(16px);
  transition: all 0.5s ease 0.3s;
}
.splash-name.animate { opacity: 1; transform: translateY(0); }
.splash-bar {
  width: 120px;
  height: 3px;
  background: #1e2d45;
  border-radius: 2px;
  overflow: hidden;
  margin-top: 32px;
}
.splash-bar-fill {
  height: 100%;
  background: #38bdf8;
  border-radius: 2px;
  transition: width 0.06s linear;
}

/* ===== LANDING ===== */
.landing {
  width: 100%;
  max-width: 400px;
  padding: 40px 24px;
  display: flex;
  flex-direction: column;
  gap: 32px;
  min-height: 100dvh;
  justify-content: center;
}
.landing-top { text-align: center; }
.landing-logo { font-size: 60px; margin-bottom: 12px; }
.landing-title {
  font-family: 'Syne', sans-serif;
  font-size: 36px;
  font-weight: 800;
  color: #e8f0fe;
  letter-spacing: -1px;
  margin-bottom: 10px;
}
.landing-tagline {
  color: #4a6080;
  font-size: 16px;
  line-height: 1.6;
}

.features { display: flex; flex-direction: column; gap: 12px; }
.feature-card {
  background: rgba(255,255,255,0.04);
  border: 1px solid #1e2d45;
  border-radius: 14px;
  padding: 14px 16px;
  display: flex;
  align-items: center;
  gap: 14px;
}
.feature-icon { font-size: 28px; flex-shrink: 0; }
.feature-title { font-weight: 700; font-size: 14px; color: #e8f0fe; margin-bottom: 2px; }
.feature-desc { font-size: 12px; color: #4a6080; }

.landing-bottom { text-align: center; }
.get-started-btn {
  width: 100%;
  padding: 16px;
  background: linear-gradient(135deg, #38bdf8, #0ea5e9);
  border: none;
  border-radius: 14px;
  color: #0b0f1a;
  font-family: 'Syne', sans-serif;
  font-size: 18px;
  font-weight: 800;
  cursor: pointer;
  transition: all 0.2s;
  margin-bottom: 12px;
  letter-spacing: -0.3px;
}
.get-started-btn:active { transform: scale(0.97); opacity: 0.9; }
.landing-note { color: #2a3f5f; font-size: 12px; }

/* ===== LOGIN CARD (pick + pin) ===== */
.login-card {
  text-align: center;
  width: 100%;
  max-width: 360px;
  padding: 24px;
}
.logo { font-size: 48px; margin-bottom: 8px; }
h1 { font-family: 'Syne', sans-serif; font-size: 26px; font-weight: 800; color: #e8f0fe; letter-spacing: -0.5px; }
h2 { font-family: 'Syne', sans-serif; font-size: 24px; font-weight: 800; color: #e8f0fe; margin-bottom: 6px; }
.subtitle { color: #4a6080; font-size: 13px; margin: 6px 0 28px; }

.back-btn {
  background: none; border: none; color: #4a6080;
  font-family: 'DM Sans', sans-serif; font-size: 13px;
  cursor: pointer; margin-bottom: 16px; display: block;
  transition: color 0.15s; -webkit-tap-highlight-color: transparent;
}
.back-btn:active { color: #e8f0fe; }

.members { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; margin-top: 8px; }
.member-btn {
  background: rgba(255,255,255,0.04);
  border: 2px solid color-mix(in srgb, var(--c) 30%, transparent);
  border-radius: 20px; padding: 20px 22px; cursor: pointer;
  transition: all 0.15s; color: #e8f0fe;
  font-family: 'DM Sans', sans-serif;
  display: flex; flex-direction: column; align-items: center; gap: 8px;
  min-width: 90px; -webkit-tap-highlight-color: transparent;
}
.member-btn:active {
  background: color-mix(in srgb, var(--c) 15%, transparent);
  border-color: var(--c); transform: scale(0.95);
}
.avatar { font-size: 34px; }
.name { font-weight: 700; font-size: 14px; }
.avatar-big { font-size: 56px; margin-bottom: 10px; }

.pin-dots { display: flex; gap: 16px; justify-content: center; margin: 20px 0 28px; }
.dot {
  width: 18px; height: 18px; border-radius: 50%;
  background: #1e2d45; border: 2px solid #2a3f5f; transition: all 0.15s;
}
.dot.filled { border-color: transparent; transform: scale(1.15); }

.numpad {
  display: grid; grid-template-columns: repeat(3, 1fr);
  gap: 12px; max-width: 280px; margin: 0 auto 16px;
}
.numpad-btn {
  background: #131929; border: 1px solid #1e2d45; border-radius: 16px;
  color: #e8f0fe; font-family: 'Syne', sans-serif;
  font-size: 24px; font-weight: 700; padding: 20px;
  cursor: pointer; transition: all 0.1s;
  -webkit-tap-highlight-color: transparent;
}
.numpad-btn:active { transform: scale(0.91); background: #1e2d45; }
.numpad-btn:disabled { opacity: 0; pointer-events: none; }

.error { color: #f87171; font-size: 13px; margin-top: 6px; font-weight: 600; }
.pin-loading { display: flex; align-items: center; justify-content: center; gap: 10px; margin-top: 14px; color: #4a6080; font-size: 13px; }
.spinner { width: 20px; height: 20px; border: 2px solid #1e2d45; border-top-color: #38bdf8; border-radius: 50%; animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

/* ===== TRANSITIONS ===== */
.splash-fade-leave-active { transition: opacity 0.5s ease; }
.splash-fade-leave-to { opacity: 0; }

.page-slide-enter-active { transition: all 0.4s cubic-bezier(0.34, 1.1, 0.64, 1); }
.page-slide-leave-active { transition: all 0.25s ease; }
.page-slide-enter-from { opacity: 0; transform: translateY(24px); }
.page-slide-leave-to { opacity: 0; transform: translateY(-12px); }

@media (max-width: 380px) {
  .landing-title { font-size: 30px; }
  .numpad-btn { padding: 16px; font-size: 20px; }
  .landing { padding: 28px 16px; gap: 24px; }
}
.login-screen{background:#142e2a;color:#f7faf6;overflow:auto;padding:24px}.landing{min-height:auto;max-width:460px;gap:24px}.landing-title,.splash-name,h1,h2{font-family:'DM Sans',system-ui,sans-serif;color:#f7faf6}.landing-tagline,.feature-desc,.subtitle,.back-btn,.landing-note{color:#b2c8bd}.feature-card{background:#ffffff08;border-color:#ffffff20}.get-started-btn{background:#a7e889;color:#142e2a;font-family:inherit}.login-card{max-width:430px;border:1px solid #ffffff20;border-radius:24px;background:#ffffff08;padding:30px 20px}.members{gap:8px}.member-btn{min-width:76px;padding:15px 12px}.numpad-btn{background:#ffffff0c;border-color:#ffffff20;color:#f7faf6;font-family:inherit}.numpad-btn:active{background:#ffffff20}.dot{background:#ffffff15;border-color:#ffffff35}.landing-logo img,.logo img{border:1px solid #ffffff30;border-radius:22px}.feature-title{color:#f7faf6}.landing-title{font-size:42px;letter-spacing:-2px}@media(max-width:400px){.login-screen{padding:12px}.landing{padding:16px 6px}.landing-title{font-size:34px}}
.password-form{text-align:left;display:grid;gap:12px}.password-form label{font-size:13px;color:#b2c8bd}.password-row{display:flex;border:1px solid #ffffff40;border-radius:12px;background:#ffffff0c;overflow:hidden}.password-row input{min-width:0;flex:1;background:none;border:0;color:white;padding:13px;outline:none}.password-row button{background:none;border:0;color:#a7e889;padding:12px;cursor:pointer}.password-form .get-started-btn{margin:8px 0 0}.password-form button:disabled{opacity:.6;cursor:wait}
</style>
