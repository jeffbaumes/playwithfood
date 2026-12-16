/* Play With Food: the app. Talks to /api/* (see src/worker.js). Drawing is in sprites.js; the rules (streaks, meals, nutrition) are in shared.js, the same code the server runs. */
(() => {
const $ = id => document.getElementById(id);

/* ---------- API ---------- */
async function api(path, opt={}){
  const res = await fetch('/api'+path, { method: opt.method||'GET', headers: opt.body?{'content-type':'application/json'}:{}, body: opt.body?JSON.stringify(opt.body):undefined, credentials:'same-origin', keepalive: !!opt.keepalive });
  let data={}; try { data = await res.json(); } catch(e) {}
  if (!res.ok){ const err=new Error(data.error||'Something went wrong. Try again.'); err.status=res.status; throw err; }
  return data;
}

/* ---------- Dates ---------- */
const pad = n => String(n).padStart(2,'0');
const dateOf = o => { const d=new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()+o); return d; };
const keyOf = o => { const d=dateOf(o); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; };
const offsetOfKey = k => { const [y,m,d]=k.split('-').map(Number); const t=new Date(y,m-1,d,12); return Math.round((t-dateOf(0))/864e5); };
const wd = (o, len=3) => o===0?'Today':dateOf(o).toLocaleDateString('en-US',{weekday:'short'}).slice(0,len);
const whenLabel = k => { const o=offsetOfKey(k); return o===0?'today':o===-1?'yesterday':o===1?'tomorrow':dateOf(o).toLocaleDateString('en-US',{weekday:'long'}); };

/* Pixel art: CSS sizes icons as whole screen pixels per art pixel (--t1…--t6), which depends on the screen's pixel ratio.
   Browser zoom changes it too, so keep it current. */
function trackDpr(){ const r=devicePixelRatio||1; document.documentElement.style.setProperty('--dpr', r); queueFit(); matchMedia(`(resolution: ${r}dppx)`).addEventListener('change', trackDpr, {once:true}); }
trackDpr();
/* Meal pictures ask for a scale (data-k); when that's too big for their box, step down to the largest whole number of
   screen pixels per art pixel that fits, instead of letting CSS squeeze them unevenly. */
function fitPlates(root=document){
  const dpr=devicePixelRatio||1;
  root.querySelectorAll('img.px[data-k]').forEach(im=>{
    const box=im.parentElement, W=+im.dataset.w, H=+im.dataset.h, k0=+im.dataset.k, want=Math.max(1, k0>1?Math.ceil(k0*dpr-0.01):Math.round(k0*dpr));
    const bw=box.clientWidth, bh=getComputedStyle(box).aspectRatio!=='auto'?box.clientHeight:Infinity;
    const fit=bw?Math.floor(Math.min(bw/W, bh/H)*dpr):want, k=Math.max(1,Math.min(want,fit));
    im.style.width=W*k/dpr+'px'; im.style.height=H*k/dpr+'px'; });
}
var fitQueued=false;
function queueFit(){ if (fitQueued) return; fitQueued=true; requestAnimationFrame(()=>{ fitQueued=false; fitPlates(); }); }
addEventListener('resize', queueFit);
new MutationObserver(queueFit).observe(document.documentElement, {childList:true, subtree:true});

/* ---------- State ---------- */
/* Wide screens get the desktop layout (sidebar, columns) and bigger meal pictures. */
const WIDE = matchMedia('(min-width: 1000px)');
WIDE.addEventListener('change', ()=>{ if (ME && $('sheet').hidden) render(); });
let APPS=null, appsLoading=false;
/* AI apps connected through OAuth; loaded when the Me tab first needs them. */
async function loadApps(){ if (appsLoading) return; appsLoading=true; try { APPS=(await api('/apps')).apps; if (tab==='me' && $('sheet').hidden) render(); } catch(e){ APPS=[]; } finally { appsLoading=false; } }
let ME=null, COUNTS={following:0,followers:0}, DAYS={}, SAVED=[], MINE=[], tab='today', sel=0, wk=0, FEED=null;
/* Foods people make. In meals each one carries a copy of its definition (cf), so followers can draw it too. */
function makeFood(d, id){ return Rules.customFood(id, d); }
const cfOf = d => ({name:d.name, g:d.g, serv:d.serv, kcal:d.kcal, p:d.p, f:d.f, c:d.c, icon:d.icon});
function registerMine(d){ const id='c_'+d.id; F[id]=makeFood(d,id); delete SC[id+'|']; return id; }
/* Meals carry their own copy of any food people made (cf) and of catalog foods (fd), so there is nothing to look up for them. */
const learnFoods = () => {};
/* Your own stuff first: Recent, My foods, Saved, then the catalog groups. */
const BCATS = [CATS[0], ['mine','My foods'], ...CATS.filter(c=>c[0]==='saved'), ...CATS.slice(1).filter(c=>c[0]!=='saved')];
const blankMeal = Rules.blankMeal;
const blank = () => ({breakfast:blankMeal(),lunch:blankMeal(),dinner:blankMeal(),snacks:blankMeal()});
function day(o){ const k=keyOf(o); if (!DAYS[k]) DAYS[k]=blank(); const d=DAYS[k]; SLOTS.forEach(([s])=>{ if (!d[s]) d[s]=blankMeal(); }); return d; }
const peek = (days, k) => days[k] || null;
const mealsOfD = Rules.mealsOf, plannedD = Rules.planned, completeD = Rules.foodDone;
const isPlanned = o => plannedD(peek(DAYS,keyOf(o)));
const isComplete = o => completeD(peek(DAYS,keyOf(o)));
const isRest = o => !!(peek(DAYS,keyOf(o))||{}).rest;
/* Goals, what counts as done, and streaks are rules shared with the server (shared.js). Goal history means a change to the bedtime,
   wake-up time or exercise goal counts from the day it was made; goalsFor(o) is the goals for the day at offset o. */
const GOALS0 = Rules.normGoals, goalsAt = Rules.goalsAt, recordGoalChange = Rules.recordGoalChange;
const goalsFor = o => goalsAt(ME.goals, keyOf(o));
const fmtT = m => `${(Math.floor(m/60)%12)||12}:${pad(m%60)} ${m<720?'am':'pm'}`;
const hhmm = m => `${pad(Math.floor(m/60))}:${pad(m%60)}`;
const activeMin = Rules.activeMinutes, sleepD = Rules.sleepDone, moveD = Rules.moveDone;
/* A day is done for food (meals planned and eaten), sleep (goal hours), exercise (goal minutes, or a strength workout), or all three. */
const doneFor = (kind, d, g=GOALS0(ME&&ME.goals)) => Rules.doneFor(kind, d, g);
const {REST_KEY, TOKEN_KEY, EARNED_KEY, statusFor} = Rules, bestKey = Rules.BEST_KEY;
const STREAKS = [['food',null,'Food'],['sleep','moon','Sleep'],['move','shoe','Exercise'],['all','star','Everything']];
/* The server works streaks out from the whole history and says where they stood as of yesterday (STATUS); today is added here, so a
   tap shows at once. */
let STATUS=null;
const streak = (kind='food') => (STATUS?STATUS.streaks[kind].before:0) + (doneFor(kind,peek(DAYS,keyOf(0)),goalsFor(0))?1:0);
const bestOf = kind => Math.max(streak(kind), ME.state[bestKey[kind]]||0);
/* Exercise: calories burned come off what you ate (net calories). Weight is in pounds in About you. */
const kgOf = () => (ME && ME.state.weight ? ME.state.weight/2.20462 : 0);
const burnOfDay = d => Rules.burnOf(d && d.move, kgOf());
const EXL = Object.fromEntries(Rules.EXERCISES.map(([k,l])=>[k,l]));
const wtShort = f => Rules.weightText(f).replace(/ \(.*\)$/,'');
const viewOfItem = it => Rules.viewOf(it, RC);
const fmtH = h => Math.floor(h)+'h'+(h%1?' '+Math.round(h%1*60)+'m':'');
const hasHistory = () => Object.keys(DAYS).some(k=>offsetOfKey(k)<-1 && mealsOfD(DAYS[k]).some(m=>m.items.length));
const comeback = () => hasHistory() && !isComplete(-1) && !isRest(-1);

/* ---------- Changes ----------
   Every change to a day is a small op (see applyOp in shared.js). It is applied here at once, so taps feel instant, and queued to be
   sent to the server, which applies the same code to the stored day. Changes that couldn't be sent (no connection) wait, in order, and are
   tried again; each has an id, so one sent twice counts once. Two devices changing the same day both keep their changes. */
const QKEY='pwf-queue';
let OPQ=[]; try { OPQ=JSON.parse(localStorage.getItem(QKEY)||'[]'); } catch(e){}
const saveQueue=()=>{ try { localStorage.setItem(QKEY, JSON.stringify(OPQ)); } catch(e){} };
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(36).padStart(2,'0')).join('').slice(0,22);
let flushing=false, inflight=null, flushTimer=null, retryMs=0;
const queued = k => OPQ.some(c=>c.date===k);
const pendingWork = () => OPQ.length>0 || flushing;
const ctxFor = k => ({food:id=>F[id], date:k, today:keyOf(0)});
/* Change the day at offset o. Returns the day, or null if the change can't be made. */
function act(o, ...ops){
  const k=keyOf(o), copy=structuredClone(day(o)), wasPlanned=plannedD(copy);
  try { ops.forEach(op=>Rules.applyOp(copy, op, ctxFor(k))); } catch(e){ toast('mystery', e.message); return null; }
  DAYS[k]=copy;
  const last=OPQ[OPQ.length-1];
  if (last && last!==inflight && last.date===k && last.ops.length+ops.length<=40) last.ops.push(...ops);
  else OPQ.push({id:uid(), date:k, today:keyOf(0), ops:[...ops]});
  saveQueue(); clearTimeout(flushTimer); flushTimer=setTimeout(flush, 250);
  if (!wasPlanned && plannedD(copy) && o<=0) setTimeout(()=>celebrate('star','Fully planned. Now go enjoy it.'), 100);
  return copy;
}
async function flush(){
  if (flushing) return; flushing=true;
  try {
    while (OPQ.length){
      const ch=OPQ[0]; inflight=ch;
      try {
        const r=await api(`/days/${ch.date}/changes`,{method:'POST',body:{id:ch.id,today:ch.today,ops:ch.ops}});
        OPQ.shift(); inflight=null; saveQueue(); retryMs=0; takeServerDays(r.days); applyStatus(r.status, r.events);
      } catch(e){
        inflight=null;
        if (e.status>=400 && e.status<500 && e.status!==401 && e.status!==429){ // the server refused it: drop it and show what the server has
          OPQ.shift(); saveQueue(); toast('mystery', e.message); await reloadDay(ch.date);
        } else { retryMs=Math.min(30000, (retryMs||1000)*2); clearTimeout(flushTimer); flushTimer=setTimeout(flush, retryMs); break; }
      }
    }
  } finally { flushing=false; inflight=null; }
}
/* Days the server sent back replace ours, unless more changes to that day are still waiting to be sent. */
function takeServerDays(days){
  let changed=false;
  for (const [k,d] of Object.entries(days||{})){ if (queued(k)) continue; if (JSON.stringify(DAYS[k])!==JSON.stringify(d)){ DAYS[k]=d; changed=true; } }
  if (changed && ME && $('sheet').hidden) render();
}
async function reloadDay(k){ try { const r=await api(`/days?from=${k}&to=${k}`); DAYS[k]=r.days[k]||blank(); if ($('sheet').hidden) render(); } catch(e){} }
/* What the server worked out: streaks, rest days, best streaks, badges, and things worth a cheer. */
function applyStatus(st, events){
  if (!st || !ME) return;
  STATUS=st;
  ME.state={...ME.state, tokens:st.tokens.food, tokensSleep:st.tokens.sleep, tokensMove:st.tokens.move, best:st.best.food, bestSleep:st.best.sleep, bestMove:st.best.move, bestAll:st.best.all, comebacks:st.comebacks, badges:st.badges.filter(b=>b.got).map(b=>b.id)};
  (events||[]).forEach(handleEvent);
  renderHud(); if (ME && $('sheet').hidden && (tab==='me'||tab==='today')) render();
}
const KIND_NAME = {food:'food', sleep:'sleep', move:'exercise'};
function handleEvent(e){
  if (e.type==='complete' && e.kind==='food'){
    if (e.comeback) celebrate('star','Comeback complete. Fresh streak started.');
    else if (e.all) celebrate('star', `Everything done today. ${e.allStreak}-day streak.`);
    else celebrate('star', `Day complete. Streak: ${e.streak} day${e.streak===1?'':'s'}.`);
  }
  else if (e.type==='complete') celebrate('star', `Everything done today. ${e.streak}-day streak across food, sleep and exercise.`);
  else if (e.type==='goal') celebrate(e.kind==='sleep'?'moon':'shoe', e.kind==='sleep'?`Sleep goal met. ${e.streak}-day sleep streak.`:`Exercise goal met. ${e.streak}-day exercise streak.`);
  else if (e.type==='planned') celebrate('star', e.earned?'Planned ahead. You earned a rest day.':'Planned ahead. Your rest days are full.');
  else if (e.type==='rest') setTimeout(()=>toast('coffee',`Yesterday got away from you, so a rest day covered your ${KIND_NAME[e.kind]} streak${e.days>1?` (${e.days} days)`:''}. It’s safe.`),600);
  else if (e.type==='earned') setTimeout(()=>celebrate(e.kind==='sleep'?'moon':'shoe', `14 days in a row. You earned a ${KIND_NAME[e.kind]} rest day.`),300);
  else if (e.type==='badge'){ const b=STATUS&&STATUS.badges.find(x=>x.id===e.id); if (b){ rewardQueue.push(b); if ($('reward').hidden && $('sheet').hidden) showNextReward(); } }
}
/* Ask the server to bring progress up to date (spend rest days on missed days, earn them, record bests and badges). */
async function settleNow(){
  try { const r=await api('/settle',{method:'POST',body:{today:keyOf(0)}}); takeServerDays(r.days); applyStatus(r.status, r.events); } catch(e){}
}

/* Days outside what boot loaded get fetched as you page between weeks. */
let LOADED={from:0,to:0}; const daysPending=new Set();
async function ensureDays(from, to){
  if (from>=LOADED.from && to<=LOADED.to) return;
  const want=from+':'+to; if (daysPending.has(want)) return; daysPending.add(want);
  const a=Math.min(from, LOADED.from), b=Math.max(to, LOADED.to);
  const qf = from<LOADED.from ? a : LOADED.to+1, qt = to>LOADED.to ? b : LOADED.from-1;
  try {
    const got=(await api(`/days?from=${keyOf(qf)}&to=${keyOf(qt)}`)).days;
    Object.keys(got).forEach(k=>{ if (!queued(k)) DAYS[k]=got[k]; });
    learnFoods(got); LOADED={from:Math.min(qf,LOADED.from), to:Math.max(qt,LOADED.to)};
    if (tab==='today' && $('sheet').hidden) render();
  } catch(e){ toast('mystery','Couldn’t load that week. Check your connection.'); }
  finally { setTimeout(()=>daysPending.delete(want), 3000); }
}
let meTimer=null, mePatch={};
/* Settings changes send only what changed. patch.state and patch.goals hold the full new object; the difference from before is what goes. */
function saveMe(patch){
  const before={goals:ME.goals, state:ME.state}, send={};
  if (patch.name!==undefined) send.name=patch.name;
  if (patch.avatar!==undefined) send.avatar=patch.avatar;
  for (const key of ['goals','state']) if (patch[key]){
    const o={}; for (const [k,v] of Object.entries(patch[key])) if (k!=='hist' && JSON.stringify(v)!==JSON.stringify(before[key]&&before[key][k])) o[k]=v;
    if (Object.keys(o).length) send[key]=o;
  }
  Object.assign(ME, patch);
  for (const [k,v] of Object.entries(send)) mePatch[k]=(k==='goals'||k==='state')?{...mePatch[k],...v}:v;
  if (!Object.keys(mePatch).length) return;
  clearTimeout(meTimer);
  meTimer=setTimeout(()=>{ meTimer=null; const body={...mePatch, goalsFrom:keyOf(0)}; mePatch={}; api('/me',{method:'PUT',body}).catch(()=>toast('mystery','Couldn’t save your settings.')); }, 400);
}

function recents(){
  const count={};
  Object.keys(DAYS).forEach(k=>{ if (offsetOfKey(k)<-14) return; mealsOfD(DAYS[k]).forEach(m=>m.items.forEach(it=>{ if (F[it.id] && it.id!=='mystery') count[it.id]=(count[it.id]||0)+1; })); });
  const ids=Object.keys(count).sort((a,b)=>count[b]-count[a]);
  STARTER_RECENT.forEach(id=>{ if (!ids.includes(id)) ids.push(id); });
  return ids.slice(0,16).map(id=>F[id]);
}

/* ---------- Avatar ---------- */
const avatarIco = (id, cls='') => ico(F[id]?id:'apple', null, cls);
const ava = (id, cls='ava') => `<span class="${cls}">${avatarIco(id)}</span>`;

/* ---------- Auth screen ---------- */
let authMode='signup', authAvatar=AVATAR_CHOICES[Math.floor(Math.random()*8)];
function showAuth(msg=''){
  $('app').hidden=true; $('loading').hidden=true; const a=$('auth'); a.hidden=false;
  const su=authMode==='signup';
  a.innerHTML=`<div class="brand">play<span>with</span>food</div>
   <div class="auth-art">${['strawberry','avocado','egg','broccoli','blueberries','carrot','pancake','coffee'].map(id=>ico(id)).join('')}</div>
   <h1>${su?'Build your meals like little pixel plates.':'Welcome back.'}</h1>
   <p>${su?'Tap together what you eat, keep a cozy streak, and share meals with friends.':'Sign in to pick up your streak.'}</p>
   <form id="authForm" class="rowcard" novalidate>
     <label class="field">Handle<input id="fHandle" name="handle" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" placeholder="e.g. sunny_toast" required></label>
     ${su?`<label class="field">Name<input id="fName" name="name" autocomplete="name" maxlength="40" placeholder="What friends call you"></label>`:''}
     <label class="field">Password<input id="fPass" name="password" type="password" autocomplete="${su?'new-password':'current-password'}" minlength="8" maxlength="200" required></label>
     ${su?`<div class="field">Your food<div class="av-pick">${AVATAR_CHOICES.slice(0,10).map(id=>`<button type="button" class="${id===authAvatar?'on':''}" data-act="authav" data-id="${esc(id)}" aria-label="${esc(F[id].name)}">${ico(id)}</button>`).join('')}</div></div>`:''}
     <div class="auth-err" id="authErr" role="alert">${esc(msg)}</div>
     <button class="big-btn" id="authGo" type="submit">${su?'Create account':'Sign in'}</button>
   </form>
   <button class="linkbtn" data-act="authswap">${su?'I already have an account':'I’m new here'}</button>`;
  $('authForm').addEventListener('submit', async e=>{ e.preventDefault(); const btn=$('authGo'); btn.disabled=true; $('authErr').textContent='';
    try {
      const body={handle:$('fHandle').value.trim(), password:$('fPass').value};
      if (su){ body.name=$('fName').value.trim(); body.avatar=authAvatar; }
      await api(su?'/signup':'/login',{method:'POST',body}); await boot();
    } catch(err){ $('authErr').textContent=err.message; btn.disabled=false; } });
}

/* ---------- Boot ---------- */
let catalogVersion=window.__CATALOG__?window.__CATALOG__.version:-1;
async function loadCatalog(){
  try { const cat=await api('/catalog'); if (cat.version!==catalogVersion){ catalogVersion=cat.version; try { localStorage.setItem('pwf-catalog', JSON.stringify(cat)); } catch(e){} applyCatalog(cat); } } catch(e){}
}
async function boot(){
  try {
    const [me]=await Promise.all([api('/me'), loadCatalog()]); ME=me.user; COUNTS=me.counts;
  } catch(e){ if (e.status===401) return showAuth(); $('loading').textContent='Couldn’t reach the kitchen. Refresh to try again.'; return; }
  await flush(); // changes made offline go first, so what we load next includes them
  const [d,s,f]=await Promise.all([api(`/days?from=${keyOf(-70)}&to=${keyOf(7)}`), api('/saved'), api('/foods')]);
  LOADED={from:-70,to:7};
  MINE=f.foods; MINE.forEach(registerMine); APPS=null;
  DAYS=d.days; SAVED=s.saved;
  $('auth').hidden=true; $('loading').hidden=true; $('app').hidden=false;
  tab='today'; sel=0; wk=0; render();
  await settleNow();
}

/* ---------- Rendering ---------- */
function renderHud(){
  const all=[], eaten=[];
  mealsOfD(day(sel)).forEach(m=>{ all.push(...m.items); if (m.eaten) eaten.push(...m.items); });
  const A=nut(all), E=nut(eaten), burn=burnOfDay(day(sel));
  if (burn){ E.kcal-=burn; A.kcal-=burn; }   // exercise counts as negative calories, so a workout before eating leaves more room
  const bars=[[burn?'Net cal':'Cal','kcal',ME.goals.kcal,'--butter',''],['Protein','p',ME.goals.p,'--berry','g'],['Carbs','c',Rules.carbGoal(ME.goals),'--mint','g'],['Fat','f',Rules.fatGoal(ME.goals),'--sky','g']];
  /* 16 segments span the goal; once the day goes over, they span the total, a line marks the goal and the part past it turns checkered. */
  const segs=(e,a,t)=>{ const span=Math.max(t,a); let h='', crossed=false; for(let i=0;i<16;i++){ const cut=(i+.5)/16*span, x=cut>t&&a>=cut, gx=x&&!crossed; if (x) crossed=true; h+=`<i class="${e>=cut?'on':a>=cut?'plan':''}${x?' x':''}${gx?' gx':''}"></i>`; } return h; };
  const note=(e,a,t,u)=>{ const pl=a-e, plan=pl>=.5?`<span>+${fmt(pl)}${u} planned</span> · `:'';
    if (e>t+.5) return `<span class="over">▲ ${fmt(e-t)}${u} over goal</span>`;
    if (a>t+.5) return `${plan}<span class="over">▲ ${fmt(a-t)}${u} over</span>`;
    return `${plan}<span>${fmt(t-a)}${u} left</span>`; };
  const cb=comeback()&&!isComplete(0), today=peek(DAYS,keyOf(0));
  const pills=STREAKS.map(([k,ic,l])=>`<span class="sk ${doneFor(k,today)?'done':''} ${k==='food'&&cb?'cb':''}" title="${l} streak">${ic?spr(ic):`<span class="ava-mini">${avatarIco(ME.avatar)}</span>`}${streak(k)}</span>`).join('');
  $('hud').innerHTML = `
   <div class="hud-top"><div class="brand">play<span>with</span>food</div>
    <button class="streak" data-act="tab" data-tab="me" aria-label="Streaks in days: ${STREAKS.map(([k,,l])=>l.toLowerCase()+' '+streak(k)).join(', ')}">${pills}</button></div>
   <div class="bars">${bars.map(([l,k,t,c,u])=>`<div class="bar ${E[k]>t+.5?'over':''}" style="--c:var(${c})" title="${l}: ${fmt(E[k])}${u} eaten, ${fmt(A[k]-E[k])}${u} planned, goal ${fmt(t)}${u}${k==='kcal'&&burn?`, after ${fmt(burn)} burned by exercise`:''}"><div class="bar-h"><b>${l}</b><span><strong>${fmt(E[k])}</strong> of ${fmt(t)}${u}</span></div><div class="seg">${segs(E[k],A[k],t)}</div><div class="bar-n">${k==='kcal'&&burn?`<span>−${fmt(burn)} exercise</span> · `:''}${note(E[k],A[k],t,u)}</div></div>`).join('')}</div>
   <div class="groups">${pipsHTML(A.gs, E.gs)}</div>`;
}

function banner(){
  const o=sel, st=streak();
  if (o===0){
    if (comeback()){
      if (isComplete(0)) return `<div class="banner win">${spr('star')}<span>Comeback complete. That’s the hard day, and you did it.</span></div>`;
      return `<div class="banner cb">${spr('coffee')}<span>Yesterday slipped by, and that’s okay. Today is a comeback day: finish it for a comeback star.</span></div>`;
    }
    if (doneFor('all',peek(DAYS,keyOf(0)))) return `<div class="banner win">${spr('star')}<span>Everything done today: food, sleep and exercise. ${streak('all')}-day streak.</span></div>`;
    if (isComplete(0)) return `<div class="banner win">${spr('star')}<span>Day complete. ${st}-day streak${ME.state.best>st?`. Your best is ${ME.state.best}`:''}.</span></div>`;
    if (isPlanned(0)){ const left=SLOTS.filter(([s])=>day(0)[s].items.length&&!day(0)[s].eaten).map(([,l])=>l.toLowerCase()); return `<div class="banner">${spr('coffee')}<span>Fully planned. Check off ${left.join(' and ')} to make your streak ${st+1}.</span></div>`; }
    if (!hasHistory() && !mealsOfD(day(0)).some(m=>m.items.length)) return `<div class="banner">${spr('egg_fried')}<span>Welcome! Tap Breakfast to build your first meal. Check off breakfast, lunch and dinner to start a streak.</span></div>`;
    return `<div class="banner">${spr('egg_fried')}<span>Add breakfast, lunch and dinner to plan your day.</span></div>`;
  }
  if (o>0) return isPlanned(o) ? `<div class="banner win">${spr('star')}<span>${o===1?'Tomorrow':'This day'} is fully planned. That earned a rest day for your streak.</span></div>`
    : `<div class="banner">${spr('star')}<span>Planning ahead. Plan all three meals to earn a rest day (you have ${ME.state.tokens||0} of 2).</span></div>`;
  if (isRest(o)) return `<div class="banner cb">${spr('coffee')}<span>A rest day covered this one, so your streak kept going.</span></div>`;
  return isComplete(o) ? `<div class="banner">${spr('star')}<span>A complete day. Tap a meal to look back.</span></div>` : `<div class="banner">${spr('mystery')}<span>This day wasn’t finished. You can still fill it in.</span></div>`;
}

function vToday(){
  /* Weeks run Sunday to Saturday; wk counts weeks away from this one. */
  const s0=-dateOf(0).getDay()+7*wk, s1=s0+6, md=o=>dateOf(o).toLocaleDateString('en-US',{month:'short',day:'numeric'});
  ensureDays(s0, s1);
  let h=`<div class="wk-nav"><button class="wk-arrow" data-act="week" data-d="-1" aria-label="Previous week">‹</button>
    ${wk===0?`<b>${md(s0)} – ${md(s1)}</b>`:`<button class="wk-label" data-act="thisweek" aria-label="Back to this week"><b>${md(s0)} – ${md(s1)}</b><small>Back to today</small></button>`}
    <button class="wk-arrow" data-act="week" data-d="1" aria-label="Next week">›</button></div><div class="week">`;
  for (let o=s0;o<=s1;o++){ const stc=isComplete(o)?'complete':isRest(o)?'rest':isPlanned(o)?'planned':mealsOfD(peek(DAYS,keyOf(o))).some(m=>m.items.length)?'partial':'';
    h+=`<button class="dchip ${o===sel?'sel':''} ${o===0?'today':''}" data-act="day" data-o="${o}"><span>${wd(o)}</span><b>${dateOf(o).getDate()}</b><i class="st ${stc}"></i></button>`; }
  h+=`</div>`+banner();
  const d=day(sel);
  SLOTS.forEach(([s,l])=>{ const m=d[s], empty=!m.items.length, n=nut(m.items);
    h+=`<article class="meal ${empty?'empty':''} ${m.eaten&&!empty?'eaten':''}" data-act="open" data-slot="${s}" tabindex="0" aria-label="${l}, ${empty?'empty':fmt(n.kcal)+' calories'}. Press Enter to ${empty?'add food':'edit'}.">
      ${plate(m,'pl',WIDE.matches?3:2)}
      <div class="meal-b"><div class="meal-h"><h3>${l}</h3>${empty?'':`<span class="kcal">${fmt(n.kcal)} cal</span>`}</div>
      ${empty?`<span class="hint">+ Add ${l.toLowerCase()}</span>`:`<p class="meal-items">${esc(describe(m).join(', '))}</p>
      <p class="meal-mac"><span>${fmt(n.p)}g protein</span><span>${fmt(n.c)}g carbs</span><span>${fmt(n.f)}g fat</span></p>
      <div class="meal-a">${m.eaten?`<button class="chip go" data-act="eat" data-slot="${s}">Eaten ${mark('check')}</button>`:`<button class="chip" data-act="eat" data-slot="${s}">Ate it</button>`}<button class="chip soft" data-act="share" data-slot="${s}">Share</button></div>`}
      </div></article>`; });
  if (sel<=0) h+=trackCards(d);
  if (mealsOfD(d).some(m=>m.items.length)) h+=`<button class="linkbtn" data-act="shareday">Share this whole day</button>`;
  const kcal=nut(mealsOfD(d).flatMap(m=>m.items)).kcal-burnOfDay(d);
  if (kcal>0){ const S=ME.state;
    if (S.age && S.age<18) { /* Adult formula and adult BMI cut-off: not meaningful for a growing body, so nothing is shown. */ }
    else if (!(S.height&&S.age&&S.sex)) h+=`<p class="sub level-off">Add your height, age and sex on the Me tab to see the weight this day would level off at.</p>`;
    else { const lb=levelOffLb(kcal,S); if (lb) h+=`<p class="sub level-off" title="The weight where these calories match what your body burns (Mifflin-St Jeor, ${ACT[S.act||'low'][0].toLowerCase()} activity). A rough guide.">Eating like this every day, you’d level off around ${lb} lb.</p>`; } }
  return h;
}

/* Sleep and exercise cards: one tap on a quick value logs it; the steppers fine-tune. */
function trackCards(d){
  const g=goalsFor(sel), sl=d.sleep?d.sleep.h:0, mv=d.move||{}, mins=activeMin(d), sOk=sleepD(d,g), mOk=moveD(d,g);
  const step=(act,d1,val)=>`<div class="stepper"><button data-act="${act}" data-d="-${d1}" aria-label="Less">${mark('minus')}</button><span>${val}</span><button data-act="${act}" data-d="${d1}" aria-label="More">${mark('plus')}</button></div>`;
  const chips=(act,vals,cur,lbl)=>`<div class="tfs">${vals.map(v=>`<button class="tf ${cur===v?'on':''}" data-act="${act}" data-v="${v}">${lbl(v)}</button>`).join('')}</div>`;
  const sl_=d.sleep||{}, onTime=sl_.bed===g.bed&&sl_.wake===g.wake;
  return `<article class="track ${sOk?'done':''}"><div class="track-h">${spr('moon')}<h3>Sleep</h3><span class="kcal">${sl?fmtH(sl):'goal '+fmtH(g.sleep)}${sOk?mark('check'):''}</span></div>
    <p class="sub">Goal: bed by ${fmtT(g.bed)}, up at ${fmtT(g.wake)}.${sl&&sl_.bed==null?` Logged as ${fmtH(sl)} with no times.`:''}</p>
    <div class="track-row"><label class="tlabel">Went to bed<input type="time" data-time="bed" value="${sl_.bed!=null?hhmm(sl_.bed):''}" aria-label="Bedtime"></label><label class="tlabel">Woke up<input type="time" data-time="wake" value="${sl_.wake!=null?hhmm(sl_.wake):''}" aria-label="Wake-up time"></label></div>
    <div class="tfs"><button class="tf ${onTime?'on':''}" data-act="sched">On schedule${onTime?mark('check'):''}</button>${sl?`<button class="tf" data-act="sleepclear">Clear</button>`:''}</div></article>
    ${moveCard(d, g, mv, mins, mOk, chips)}`;
}
/* Exercise: walking has quick picks; each kind logged gets a stepper; more kinds are one tap away. Calories burned come off the day. */
let exMore=false;
function moveCard(d, g, mv, mins, mOk, chips){
  const list=Rules.exerciseList(mv).filter(([k])=>k!=='walk'), burn=burnOfDay(d);
  if (mv.lift && !(mv.ex&&mv.ex.weights)) list.unshift(['weights', 30, true]); // logged with the old "strength workout" button, without minutes
  const have=new Set(list.map(([k])=>k));
  const row=([k,min,old])=>`<div class="track-row"><b>${esc(EXL[k])}${k==='other'&&mv.what?` <span class="sub">(${esc(mv.what)})</span>`:''}</b><div class="stepper"><button data-act="exstep" data-k="${k}" data-d="-5" aria-label="Less ${esc(EXL[k].toLowerCase())}">${mark('minus')}</button><span>${old?'Done':min+' min'}</span><button data-act="exstep" data-k="${k}" data-d="5" aria-label="More ${esc(EXL[k].toLowerCase())}">${mark('plus')}</button></div></div>`;
  return `<article class="track ${mOk?'done':''}"><div class="track-h">${spr('shoe')}<h3>Exercise</h3><span class="kcal">${mins?mins+' min':'goal '+g.move+' min'}${burn?` · ${fmt(burn)} cal`:''}${mOk?mark('check'):''}</span></div>
    ${row(['walk', mv.walk||0])}
    ${chips('walk',[10,20,30,45,60],mv.walk,v=>v)}
    ${list.map(row).join('')}
    ${exMore?`<div class="field">Add exercise<div class="tfs">${Rules.EXERCISES.filter(([k])=>k!=='walk'&&!have.has(k)).map(([k,l])=>`<button class="tf" data-act="exadd" data-k="${k}">+ ${esc(l)}</button>`).join('')}</div></div>`:''}
    ${exMore?'':`<div class="tfs"><button class="tf" data-act="exmore">+ Run, bike, strength…</button></div>`}
    ${burn?`<p class="sub">About ${fmt(burn)} calories burned, taken off today’s calories.${ME.state.weight?'':' Add your weight on the Me tab for a closer number.'}</p>`:''}</article>`;
}
function exSet(d, k, v){
  if (k==='walk'||k==='other') return moveSet(d, k, v);
  const m={...(d.move||{})}, ex={...(m.ex||{})};
  if (k==='weights') delete m.lift; // minutes replace the old yes/no strength flag
  if (v>0) ex[k]=v; else delete ex[k];
  if (Object.keys(ex).length) m.ex=ex; else delete m.ex;
  if (Object.keys(m).length) d.move=m; else delete d.move;
}
/* Minutes of one kind. A day logged with the old strength flag and no minutes counts as 30 (as burnOf does), so changing it never
   quietly turns a finished day into a missed one. */
const exMin = (d, k) => { const m=d.move||{}; return (k==='walk'||k==='other' ? m[k] : m.ex&&m.ex[k]) || (k==='weights'&&m.lift?30:0); };
/* Change today's (or a past day's) sleep or exercise, save it, and celebrate when a goal is newly met. */
function setSleep(d, key, mins){
  const g=goalsFor(sel), s={...(d.sleep||{}), [key]:mins};
  if (s.bed==null) s.bed=g.bed; if (s.wake==null) s.wake=g.wake;   // fill in the other end from the goal
  if (s.bed===s.wake) return;
  d.sleep={h:Math.round(((s.wake-s.bed+1440)%1440)/60*100)/100, bed:s.bed, wake:s.wake};
}
/* Weight and goal weight on the Me tab. */
document.addEventListener('change', e=>{ const k=e.target.dataset&&e.target.dataset.state; if (!k) return;
  const v=parseFloat(e.target.value), st={...ME.state};
  if (Number.isFinite(v) && v>=60 && v<=1000) st[k]=Math.round(v*10)/10; else if (!e.target.value){ delete st[k]; } else { toast('mystery','Weights go from 60 to 1000 lb.'); return; }
  const patch={...st}; if (!e.target.value) patch[k]=null;
  saveMe({state:patch}); ME.state=st; render(); });
document.addEventListener('change', e=>{ const k=e.target.dataset&&e.target.dataset.time; if (!k||!e.target.value) return;
  const [h,m]=e.target.value.split(':').map(Number); track(d=>setSleep(d,k,h*60+m)); });
function moveSet(d, key, v){
  const m={...(d.move||{})}; if (v) m[key]=v; else delete m[key];
  if (key==='other' && !v) delete m.what;
  if (Object.keys(m).length) d.move=m; else delete d.move;
}
/* Sleep and exercise: `change` edits a copy of the day; whatever it changed is sent as ops. */
function track(change){
  const o=sel, d=day(o), copy=structuredClone(d); change(copy);
  const ops=[]; for (const [t,key] of [['sleep','sleep'],['move','move']]) if (JSON.stringify(copy[key]||null)!==JSON.stringify(d[key]||null)) ops.push({t, v:copy[key]||null});
  if (ops.length) act(o, ...ops);
  render();
}

/* The weight a day's calories would hold steady: solve Mifflin-St Jeor
   (kcal = activity × (10·kg + 6.25·cm − 5·age + 5 or −161)) for kg.
   Returns 0 when that weight is underweight for the person's height (BMI under 18.5): we never show those.
   Also 0 under age 18: the formula and the BMI cut-off are for adults. */
const ACT={low:['Low',1.2], some:['Some',1.375], lots:['Lots',1.55]};
function levelOffLb(kcal, {height, age, sex, act}){
  if (!(age>=18)) return 0;
  const cm=height*2.54, kg=(kcal/ACT[act||'low'][1] - 6.25*cm + 5*age - (sex==='m'?5:-161))/10;
  if (kg < 18.5*(cm/100)**2) return 0;
  return Math.round(kg*2.20462/5)*5; }

let peopleQ='', PEOPLE_RESULTS=null;
function vFeed(){
  let h=`<label class="search" style="margin:0">${spr('search')}<input id="peopleSearch" placeholder="Find friends by handle or name" autocomplete="off" autocapitalize="none" value="${esc(peopleQ)}"></label>`;
  if (peopleQ){
    h+=`<div class="people" id="peopleList">${peopleHTML()}</div>`;
    return h;
  }
  if (!FEED){ loadFeed(); return h+`<div class="empty-note">Loading what your friends are eating…</div>`; }
  h+=`<div class="sec-h"><h2>Following</h2><span>${COUNTS.following} following · ${COUNTS.followers} followers</span></div>`;
  if (!FEED.items.length){
    h+=`<div class="empty-note">${FEED.following.length?'Nobody you follow has added a meal in the last few days.':'You’re not following anyone yet. Search for a friend’s handle above, then tap Follow. Their meals show up here.'}<br><br>Your handle is <b>@${esc(ME.handle)}</b>. Share it so friends can find you.</div>`;
    return h;
  }
  FEED.items.forEach((p,idx)=>{ const n=nut(p.m.items);
    h+=`<article class="post"><button class="who" data-act="friend" data-who="${esc(p.handle)}">${ava(p.avatar)}<span><b>${esc(p.name)}</b><small>${SL[p.slot].toLowerCase()} · ${whenLabel(p.date)}${p.eaten?'':' · planned'}</small></span></button>
     <div class="post-body"><button class="plbtn" data-act="mealfoods" data-i="${idx}" aria-label="See the foods in this meal">${plate(p.m)}</button><div><p class="post-note">${esc(describe(p.m).join(', '))}</p><div class="mini-stats"><span>${fmt(n.kcal)} cal</span><span>${fmt(n.p)}g protein</span><span>${fmt(n.c)}g carbs</span><span>${fmt(n.f)}g fat</span></div><div class="mini-groups groups">${pipsHTML(n.gs)}</div></div></div>
     <div class="post-a"><button class="chip ${p.cheered?'cheered':''}" data-act="cheer" data-i="${idx}">${p.cheered?'Cheered':'Cheers'}</button><button class="chip soft" data-act="copy" data-i="${idx}">Add to my day</button><button class="chip soft" data-act="mealfoods" data-i="${idx}">Foods</button><span class="count">${p.cheers} cheer${p.cheers===1?'':'s'}</span></div></article>`; });
  return h;
}
function peopleHTML(){
  if (!PEOPLE_RESULTS) return `<div class="empty-note">Searching…</div>`;
  if (!PEOPLE_RESULTS.length) return `<div class="empty-note">No one matches “${esc(peopleQ)}”.</div>`;
  return PEOPLE_RESULTS.map(p=>`<div class="person"><button class="who" data-act="friend" data-who="${esc(p.handle)}">${ava(p.avatar)}<span><b>${esc(p.name)}</b><small>@${esc(p.handle)}</small></span></button><button class="chip ${p.following?'soft':'go'}" data-act="follow" data-who="${esc(p.handle)}">${p.following?'Following':'Follow'}</button></div>`).join('');
}
async function loadFeed(){ try { FEED=await api('/feed'); FEED.items.forEach(p=>learnFoods(p.m)); } catch(e){ FEED={items:[],following:[]}; toast('mystery',e.message); } if (tab==='feed') render(); }
let searchTimer;
function bindFeedSearch(){ const i=$('peopleSearch'); if (!i) return;
  i.addEventListener('input', ()=>{ peopleQ=i.value.trim(); clearTimeout(searchTimer);
    if (!peopleQ){ render(); $('peopleSearch').focus(); return; }
    searchTimer=setTimeout(async()=>{ try { PEOPLE_RESULTS=(await api('/people?q='+encodeURIComponent(peopleQ))).people; } catch(e){ PEOPLE_RESULTS=[]; }
      const l=$('peopleList'); if (l) l.innerHTML=peopleHTML(); else { render(); const s=$('peopleSearch'); s.focus(); s.setSelectionRange(s.value.length,s.value.length); } }, 250); });
}

/* The badge list comes from the server (names and goals are in shared.js, so everyone sees the same). */
const badges = () => (STATUS?STATUS.badges:[]);

/* Rewards: each badge pops up once, the moment the server says it was earned. */
const rewardQueue=[];
let rewardTap={t:0,x:0,y:0}; // a quick second tap on "Yay!" shouldn't land on whatever was under the reward
function showNextReward(){
  const b=rewardQueue.shift(), el=$('reward');
  if (!b){ el.hidden=true; return; }
  el.innerHTML=`<div class="reward-card" role="dialog" aria-label="Reward earned"><div class="reward-eyebrow">Reward earned</div><span class="medal">${F[b.icon]?ico(b.icon):spr(b.icon)}</span><h2>${esc(b.name)}</h2><p>${esc(b.desc)}</p><button class="big-btn" data-act="rewardok">${rewardQueue.length?'Next':'Yay!'}</button></div>`;
  el.hidden=false; celebrate(b.icon, `Reward earned: ${b.name}`); $('toast').hidden=true;
}

let calKind='all';
function vMe(){
  const st=streak(), today=peek(DAYS,keyOf(0));
  let h=`<div class="me-card"><button class="ava" data-act="avatar" aria-label="Change your food">${avatarIco(ME.avatar)}</button><div><div class="big">${st}<small> day food streak</small></div><div class="sub"><b>${esc(ME.name)}</b> · @${esc(ME.handle)}<br>Best ${bestOf('food')} days · ${COUNTS.following} following · ${COUNTS.followers} followers</div></div></div>
   <div class="sec-h"><h2>Streaks</h2><span>days in a row</span></div><div class="stiles">${STREAKS.map(([k,ic,l])=>`<div class="stile ${doneFor(k,today)?'done':''}"><span class="medal">${ic?spr(ic):avatarIco(ME.avatar)}</span><b>${streak(k)}</b><span>${l}</span><small>best ${bestOf(k)}</small></div>`).join('')}</div>
   <div class="rowcard"><div class="row">Your food<button class="chip" data-act="avatar">Change</button></div><div class="sub">Your food shows next to your streak and to everyone who follows you. Pick any food you like.</div>
   <div class="row">Name<button class="chip soft" data-act="rename">${esc(ME.name)}</button></div></div>`;
  const toks=k=>`<div class="tokens">${[0,1].map(i=>`<i class="${i<(ME.state[TOKEN_KEY[k]]||0)?'on':''}"></i>`).join('')}</div>`;
  h+=`<div class="sec-h"><h2>Rest days</h2><span>one set per streak</span></div><div class="rowcard"><div class="row">Food${toks('food')}</div>
    <div class="sub">Plan a day ahead to earn one, up to 2.</div>
    <div class="row">Sleep${toks('sleep')}</div><div class="row">Exercise${toks('move')}</div>
    <div class="sub">Sleep and exercise each earn one every 14 days in a row, up to 2. If you miss a day, a rest day from that streak covers it and the streak keeps going. With none left, a food slip makes the next day a comeback day, and the others start over.</div></div>`;
  h+=`<div class="sec-h"><h2>Last five weeks</h2><div class="seg-ctl">${[['all','All'],['food','Food'],['sleep','Sleep'],['move','Move']].map(([k,l])=>`<button class="${calKind===k?'on':''}" data-act="calkind" data-v="${k}">${l}</button>`).join('')}</div></div><div class="cal">`;
  for (let o=-34;o<=0;o++){ const d=peek(DAYS,keyOf(o)), sts=statusFor(calKind,d,goalsFor(o)), c=sts==='done'?'c':sts==='rest'?'r':calKind==='food'&&isPlanned(o)?'p':''; h+=`<i class="${c} ${o===0?'t':''}" title="${dateOf(o).toDateString()}"></i>`; }
  h+=`<small class="cal-key">complete · rest day</small>`;
  const B=badges();
  h+=`</div><div class="sec-h"><h2>Rewards</h2><span>${B.filter(b=>b.got).length} of ${B.length}</span></div><div class="badges">`;
  B.forEach(b=>{ h+=`<div class="badge ${b.got?'':'locked'}" title="${esc(b.desc)}"><span class="medal">${F[b.icon]?ico(b.icon):spr(b.icon)}</span>${esc(b.name)}<small>${b.got?'earned':b.v+' / '+b.t}</small></div>`; });
  h+=`</div><div class="sec-h"><h2>Goals</h2></div><div class="rowcard">
    <div class="row">Daily calories<div class="stepper"><button data-act="goal" data-k="kcal" data-d="-100" aria-label="Less">${mark('minus')}</button>${fmt(ME.goals.kcal)}<button data-act="goal" data-k="kcal" data-d="100" aria-label="More">${mark('plus')}</button></div></div>
    <div class="row">Protein<div class="stepper"><button data-act="goal" data-k="p" data-d="-10" aria-label="Less">${mark('minus')}</button>${ME.goals.p}g<button data-act="goal" data-k="p" data-d="10" aria-label="More">${mark('plus')}</button></div></div>
    <div class="row">Carbs<div class="stepper"><button data-act="goal" data-k="c" data-d="-5" aria-label="Less">${mark('minus')}</button>${Rules.carbGoal(ME.goals)}g<button data-act="goal" data-k="c" data-d="5" aria-label="More">${mark('plus')}</button></div></div>
    <div class="row">Fat<div class="stepper"><button data-act="goal" data-k="f" data-d="-5" aria-label="Less">${mark('minus')}</button>${Rules.fatGoal(ME.goals)}g<button data-act="goal" data-k="f" data-d="5" aria-label="More">${mark('plus')}</button></div></div>
    <div class="row">Calculator<button class="chip" data-act="calc">Work out my goals</button></div>
    <div class="row">Bedtime<div class="stepper"><button data-act="goal" data-k="bed" data-d="-15" aria-label="Earlier">${mark('minus')}</button>${fmtT(GOALS0(ME.goals).bed)}<button data-act="goal" data-k="bed" data-d="15" aria-label="Later">${mark('plus')}</button></div></div>
    <div class="row">Wake up<div class="stepper"><button data-act="goal" data-k="wake" data-d="-15" aria-label="Earlier">${mark('minus')}</button>${fmtT(GOALS0(ME.goals).wake)}<button data-act="goal" data-k="wake" data-d="15" aria-label="Later">${mark('plus')}</button></div></div>
    <div class="row">Sleep<span class="sub">${fmtH(GOALS0(ME.goals).sleep)} a night</span></div>
    <div class="row">Exercise<div class="stepper"><button data-act="goal" data-k="move" data-d="-5" aria-label="Less">${mark('minus')}</button>${GOALS0(ME.goals).move} min<button data-act="goal" data-k="move" data-d="5" aria-label="More">${mark('plus')}</button></div></div>
    <div class="row">Food groups<span class="sub">2 fruit · 3 veg · 6 grain · 5 protein · 3 dairy</span></div></div>`;
  const S=ME.state, stepper=(k,v,lbl)=>`<div class="stepper"><button data-act="body" data-k="${k}" data-d="-1" aria-label="Less">${mark('minus')}</button>${v}<button data-act="body" data-k="${k}" data-d="1" aria-label="More">${mark('plus')}</button></div>`;
  h+=`<div class="sec-h"><h2>About you</h2><span>just for you</span></div><div class="rowcard">
    <div class="row">Height${stepper('height', S.height?`${Math.floor(S.height/12)}′${S.height%12}″`:'—')}</div>
    <div class="row">Age${stepper('age', S.age||'—')}</div>
    <div class="row">Sex<div class="seg-ctl">${[['m','Male'],['f','Female']].map(([k,l])=>`<button class="${S.sex===k?'on':''}" data-act="sex" data-v="${k}">${l}</button>`).join('')}</div></div>
    <div class="row">Activity<div class="seg-ctl">${Object.entries(ACT).map(([k,[l]])=>`<button class="${(S.act||'low')===k?'on':''}" data-act="actlvl" data-v="${k}">${l}</button>`).join('')}</div></div>
    <div class="sub">Activity is your everyday life without workouts: exercise you log counts on its own.</div>
    <div class="row">Weight<label class="unit"><input type="number" inputmode="decimal" min="60" max="1000" step="0.1" data-state="weight" value="${S.weight||''}" placeholder="—" aria-label="Weight in pounds"> lb</label></div>
    <div class="row">Goal weight<label class="unit"><input type="number" inputmode="decimal" min="60" max="1000" step="0.1" data-state="goalWeight" value="${S.goalWeight||''}" placeholder="—" aria-label="Goal weight in pounds"> lb</label></div>
    ${S.goalWeight&&S.weight&&S.goalWeight!==S.weight?`<div class="row">${S.goalWeight<S.weight?'Lose':'Gain'} per week<div class="seg-ctl">${(S.goalWeight<S.weight?[0.5,1,1.5,2]:[0.25,0.5]).map(v=>`<button class="${(S.rate||(S.goalWeight<S.weight?1:0.5))===v?'on':''}" data-act="rate" data-v="${v}">${v} lb</button>`).join('')}</div></div>`:''}
    <div class="sub">${S.age&&S.age<18?'Under 18, the weight estimate and calculator stay off. They’re made for adults.':'Used to work out your goals, the calories exercise burns, and the weight each day’s calories would level off at (adults only).'} Nobody else sees these.</div></div>`;
  h+=installCard();
  h+=`<div class="sec-h"><h2>AI apps</h2><span>${APPS?APPS.length:''}</span></div><div class="rowcard">
    <div class="sub">Let an AI app like Claude log, plan and check off your meals. Add this address as a connector (an MCP server), then sign in when it asks.</div>
    <div class="row"><code class="mcp-url">${location.origin}/mcp</code><button class="chip" data-act="copymcp">Copy</button></div>`;
  if (APPS===null) loadApps();
  else APPS.forEach(a=>{ h+=`<div class="saved"><span class="plbox" style="width:36px">${spr('star')}</span><div><b>${esc(a.name)}</b><small>Last signed in ${new Date(a.last).toLocaleDateString('en-US',{month:'short',day:'numeric'})}</small></div><button class="linkbtn del" data-act="delapp" data-id="${esc(a.id)}">Disconnect</button></div>`; });
  h+=`</div><div class="sec-h"><h2>Who sees my meals</h2></div><div class="rowcard"><div class="row">My meals<div class="seg-ctl">${[['me','Just me'],['followers','Followers'],['public','Anyone']].map(([k,l])=>`<button class="${ME.state.vis===k?'on':''}" data-act="vis" data-v="${k}">${l}</button>`).join('')}</div></div><div class="sub">Followers see everything: your meals, calories, macros, sleep, exercise and history. They can add any of your meals to their own day.</div>
    <div class="row">New followers<div class="seg-ctl">${[[false,'Follow right away'],[true,'I approve each']].map(([k,l])=>`<button class="${!!ME.state.approve===k?'on':''}" data-act="approve" data-v="${k}">${l}</button>`).join('')}</div></div>
    <div class="row">Followers${COUNTS.requests?`<span class="sub">${COUNTS.requests} waiting</span>`:''}<button class="chip soft" data-act="followers">Manage</button></div></div>
   <div class="sec-h"><h2>Account</h2></div><div class="rowcard"><div class="row">Settings<button class="chip soft" data-act="account">Open</button></div><div class="sub">Change your password, sign out other devices, download your data or delete your account.</div></div>
   <button class="linkbtn" data-act="logout">Sign out</button>`;
  return h;
}

function vPantry(){
  let h='';
  h+=`<div class="sec-h"><h2>Saved meals</h2><span>${SAVED.length}</span></div><div class="rowcard"><button class="chip go" style="justify-self:start" data-act="newsaved">New saved meal</button>`;
  if (!SAVED.length) h+=`<div class="sub">Make a meal you eat often, or build one on a day and tap Save meal. Then add it to any day in one tap.</div>`;
  SAVED.forEach((s,i)=>{ const n=nut(s.m.items); h+=`<div class="saved">${plate(s.m,'',1)}<div><b>${esc(s.name)}</b><small>${fmt(n.kcal)} cal · ${fmt(n.p)}g P · ${fmt(n.c)}g C · ${fmt(n.f)}g F · ${s.m.items.length} food${s.m.items.length===1?'':'s'} · ${s.private?'private':'shared'}</small></div><button class="linkbtn" data-act="editsaved" data-i="${i}">Edit</button><button class="linkbtn del" data-act="delsaved" data-i="${i}">Delete</button></div>`; });
  h+=`</div><div class="sec-h"><h2>My foods</h2><span>${MINE.length}</span></div><div class="rowcard"><button class="chip go" style="justify-self:start" data-act="newfood">New food</button>`;
  if (!MINE.length) h+=`<div class="sub">Make foods that aren’t in the list, like a family recipe or a café order. Set the calories, protein, carbs and fat, and pick an icon.</div>`;
  MINE.forEach(d=>{ const w=d.gw?` (${fmt(d.gw)} ${d.g==='drink'?'ml':'g'})`:''; h+=`<div class="saved"><span class="plbox" style="width:36px">${iconImg(d.icon)}</span><div><b>${esc(d.name)}</b><small>${fmt(d.kcal)} cal · ${fmt(d.p)}g P · ${fmt(d.c)}g C · ${fmt(d.f)}g F · ${esc(d.serv)}${w} · ${d.private?'private':'shared'}</small></div><button class="linkbtn" data-act="editfood" data-id="${d.id}">Edit</button><button class="linkbtn del" data-act="delfood" data-id="${d.id}">Delete</button></div>`; });
  h+=`</div>`;
  return h;
}

function renderTabs(){
  const t=(k,l,inner)=>`<button class="tab ${tab===k?'on':''}" data-act="tab" data-tab="${k}">${inner}${l}</button>`;
  $('tabs').innerHTML = t('today','Today',spr('egg_fried'))+t('pantry','Pantry',iconImg('jar:tT'))+`<button class="plus" data-act="quickadd" aria-label="Add a meal">${mark('plus')}<span class="plus-l">Add a meal</span></button>`+t('feed','Friends',ico('cherries'))+t('me','Me',`<span class="ava-tab">${avatarIco(ME.avatar)}</span>`);
  $('tabs').querySelectorAll('.tab').forEach(b=>b.classList.toggle('on', b.dataset.tab===tab));
}
function render(){
  if (!ME) return;
  renderHud(); renderTabs();
  const v=$('view'); v.className='view v-'+(['feed','me','pantry'].includes(tab)?tab:'today');
  v.innerHTML = tab==='feed'?vFeed(): tab==='me'?`<div class="cols">${vMe()}</div>`: tab==='pantry'?`<div class="cols">${vPantry()}</div>`: vToday();
  /* Pair each section heading with its card so wide screens can lay sections out in columns. */
  v.querySelectorAll(':scope > .sec-h, :scope > .cols > .sec-h').forEach(hd=>{ const next=hd.nextElementSibling, sec=document.createElement('section'); sec.className='sec'; hd.before(sec); sec.append(hd); if (next && !next.matches('.sec-h, .post, .meal')) sec.append(next); });
  if (tab==='feed') bindFeedSearch();
  if (rewardQueue.length && $('reward').hidden && $('sheet').hidden) showNextReward(); // rewards wait until you're out of the meal builder
}

/* ---------- Sheets ---------- */
/* The goal calculator: shows its working from About you, and sets the goals only when you say so. */
function calcSheet(){
  const S=ME.state, r=Rules.planGoals(S), date=r.weeks?new Date(Date.now()+r.weeks*7*864e5).toLocaleDateString('en-US',{month:'long',year:'numeric'}):'';
  let body;
  if (r.missing) body=`<div class="empty-note">Add your ${r.missing.join(', ')} under About you on the Me tab, then come back.</div>`;
  else if (r.error) body=`<div class="empty-note">${esc(r.error)}</div>${r.maint?`<div class="rowcard"><div class="row">To stay where you are<b>${fmt(r.maint)} cal</b></div></div>`:''}`;
  else body=`<div class="rowcard">
      <div class="row">To stay where you are<b>${fmt(r.maint)} cal</b></div>
      <div class="sub">${S.weight} lb, ${Math.floor(S.height/12)}′${S.height%12}″, ${S.age}, ${S.sex==='m'?'male':'female'}, ${ACT[S.act||'low'][0].toLowerCase()} activity.</div>
      ${r.weeks?`<div class="row">${r.losing?'Losing':'Gaining'} ${r.rate} lb a week<span class="sub">${r.weeks} weeks, around ${esc(date)}</span></div>`:`<div class="sub">${S.goalWeight&&S.goalWeight!==S.weight?'':'Add a goal weight to aim for a change. '}These keep you where you are.</div>`}
    </div>
    <div class="rowcard calc-out">
      <div class="row">Calories<b>${fmt(r.kcal)} a day</b></div>
      <div class="row">Protein<b>${r.p}g</b></div>
      <div class="row">Carbs<b>${r.c}g</b></div>
      <div class="row">Fat<b>${r.f}g</b></div>
      <div class="sub">Protein is 0.8 g per pound of your goal weight, fat is 30% of calories, and carbs fill the rest. Exercise you log comes off what you eat, so active days leave room for more.</div>
      ${r.notes.map(n=>`<div class="sub"><b>${esc(n)}</b></div>`).join('')}
    </div>
    <button class="big-btn" data-act="usecalc">Use these goals</button>
    <p class="sub" style="margin:0">A starting point from the Mifflin-St Jeor formula, not medical advice. Your goals now: ${fmt(ME.goals.kcal)} cal, ${ME.goals.p}g protein.</p>`;
  openSheet(`<div class="s-head"><h2>Goal calculator</h2><button class="chip soft" data-act="close">Close</button></div><div class="s-body">${body}</div>`, true);
}
function accountSheet(){
  openSheet(`<div class="s-head"><h2>Account</h2><button class="chip soft" data-act="close">Close</button></div><div class="s-body">
   <div class="rowcard">
    <div class="row">Password<button class="chip soft" data-act="pwform">Change</button></div>
    <div class="row">Other devices<button class="chip soft" data-act="signoutothers">Sign them out</button></div>
    <div class="row">Your data<button class="chip soft" data-act="exportdata">Download</button></div></div>
   <div class="rowcard"><div class="sub">Deleting your account removes your meals, saved meals, foods and followers for good. It can’t be undone.</div><button class="linkbtn del" data-act="delform">Delete my account…</button></div></div>`, true);
}
function passwordSheet(){
  openSheet(`<div class="s-head"><h2>Change password</h2><button class="chip soft" data-act="account">Back</button></div><div class="s-body">
   <label class="field">Current password<input id="pwCur" type="password" autocomplete="current-password" maxlength="200"></label>
   <label class="field">New password<input id="pwNew" type="password" autocomplete="new-password" minlength="8" maxlength="200"></label>
   <div class="sub">At least 8 characters. Your other devices are signed out when you change it.</div>
   <div class="auth-err" id="pwErr" role="alert"></div><button class="big-btn" data-act="dopw">Change password</button></div>`, true);
}
function deleteAccountSheet(){
  openSheet(`<div class="s-head"><h2>Delete account</h2><button class="chip soft" data-act="account">Back</button></div><div class="s-body">
   <div class="sub">This removes everything: your days, saved meals, your foods, your followers and the AI apps you connected. You can download your data first.</div>
   <label class="field">Type your password to confirm<input id="delPw" type="password" autocomplete="current-password" maxlength="200"></label>
   <div class="auth-err" id="delErr" role="alert"></div><button class="big-btn danger" data-act="dodelete">Delete everything</button></div>`, true);
}
async function followersSheet(){
  let r; try { r=await api('/followers'); } catch(e){ toast('mystery', e.message); return; }
  const row=(p,btns)=>`<div class="saved"><span class="plbox" style="width:36px">${avatarIco(p.avatar)}</span><div><b>${esc(p.name)}</b><small>@${esc(p.handle)}${p.pending?' · waiting for you':''}</small></div><span class="row" style="gap:6px">${btns}</span></div>`;
  const b=(act,who,l,cls='soft')=>`<button class="chip ${cls}" data-act="${act}" data-who="${esc(who)}">${l}</button>`;
  openSheet(`<div class="s-head"><h2>Followers</h2><button class="chip soft" data-act="close">Close</button></div><div class="s-body">
   ${r.followers.length?r.followers.map(p=>row(p,(p.pending?b('fapprove',p.handle,'Approve','go'):'')+b('fremove',p.handle,'Remove')+b('fblock',p.handle,'Block'))).join(''):'<div class="empty-note">No one follows you yet.</div>'}
   ${r.blocked.length?`<div class="sec-h"><h2>Blocked</h2></div>`+r.blocked.map(p=>row(p,b('funblock',p.handle,'Unblock'))).join(''):''}</div>`, true);
}
function openSheet(html, tall){ const s=$('sheet'); s.className='sheet'+(tall?' tall':''); s.innerHTML=`<div class="grab"></div>`+html; s.hidden=false; $('scrim').hidden=false; }
function closeSheet(){ if (B && B.draft && JSON.stringify(B.draft.items)!==B.orig && !confirm('Throw away this saved meal’s changes?')) return; $('sheet').hidden=true; $('scrim').hidden=true; B=null; render(); }
function closeSheetIfOpen(){ if(!$('sheet').hidden){ $('sheet').hidden=true; $('scrim').hidden=true; B=null; } }

let B=null, lastBoxes=[];
function openBuilder(slot, keep){
  if (!keep) B={slot,sel:null,cat:'recent',q:'',hop:-1};
  openSheet(`<div class="s-head"><h2 id="bTitle"></h2><span id="bSave"></span></div>
   <div class="b-top"><div class="plbox" style="width:156px"><canvas class="px b-plate" id="bPlate" width="28" height="28"></canvas></div><div class="b-items" id="bItems"></div></div>
   <label class="search">${spr('search')}<input id="bSearch" placeholder="Search ${FOODS.length-1+MINE.length} foods" autocomplete="off" value="${esc(B.q)}"></label>
   <div class="cats" id="bCats"></div><div class="grid" id="bGrid"></div><div class="swipe-hint">swipe the grid to change category</div>
   <div class="b-foot" id="bFoot"></div>`, true);
  $('bSearch').addEventListener('input', e=>{ B.q=e.target.value.trim().toLowerCase(); renderGrid(); });
  let sx=0, sy=0; const g=$('bGrid');
  g.addEventListener('touchstart', e=>{ sx=e.touches[0].clientX; sy=e.touches[0].clientY; }, {passive:true});
  g.addEventListener('touchend', e=>{ const dx=e.changedTouches[0].clientX-sx, dy=e.changedTouches[0].clientY-sy;
    if (Math.abs(dx)>50 && Math.abs(dy)<40 && !B.q){ const i=BCATS.findIndex(c=>c[0]===B.cat); B.cat=BCATS[(i+(dx<0?1:-1)+BCATS.length)%BCATS.length][0]; renderCats(); renderGrid(); } });
  const cv=$('bPlate');
  cv.addEventListener('click', e=>{ const r=cv.getBoundingClientRect(), p=[(e.clientX-r.left)*cv.width/r.width, (e.clientY-r.top)*cv.height/r.height];
    let hit=null; for (let k=lastBoxes.length-1;k>=0;k--){ const b=lastBoxes[k]; if (p[0]>=b.x&&p[0]<b.x+b.w&&p[1]>=b.y&&p[1]<b.y+b.h){ hit=b; break; } }
    B.sel = hit ? (B.sel===hit.i?null:hit.i) : null; renderBuilder(); });
  renderBuilder(); renderCats(); renderGrid();
}
/* The builder edits a day's meal, or (B.draft) a saved meal on its own, which isn't on any day. */
const curMeal = () => B.draft || day(sel)[B.slot];
function bAct(...ops){
  if (!B.draft){ const d=act(sel, ...ops); return d && d[B.slot]; }
  const wrap={[B.slot]:structuredClone(B.draft)}, k=keyOf(0);
  try { ops.forEach(op=>Rules.applyOp(wrap, op, {food:id=>F[id], date:k, today:k})); } catch(e){ toast('mystery', e.message); return null; }
  return B.draft=wrap[B.slot];
}
const autoName = m => m.items.filter(i=>!isDrink(i)&&!hostOf(m,i)).slice(0,2).map(it=>foodOfItem(it).name).join(' & ')||'My meal';
function openSavedBuilder(i){
  const x=i==null?null:SAVED[i];
  B={slot:'lunch', sel:null, cat:'recent', q:'', hop:-1, draft:{items:x?structuredClone(x.m.items):[], eaten:false}, savedId:x?x.id:null, savedName:x?x.name:'', savedPrivate:x?!!x.private:false};
  B.orig=JSON.stringify(B.draft.items); openBuilder(B.slot, true);
}
/* Things people make are shared unless kept private: anyone can find them by name and add them, with your handle. */
const privateBox=(id, on, what)=>`<label class="check"><input type="checkbox" id="${id}"${on?' checked':''}> Keep this ${what} private<small>Otherwise anyone on Play With Food can find it by name and add it. They see your handle.</small></label>`;
function savedNameSheet(){
  const m=curMeal(), name=B.savedName||autoName(m);
  openSheet(`<div class="s-head"><h2>Name this meal</h2><button class="chip soft" data-act="nameback">Back</button></div><div class="s-body">
    <label class="field">Name<input id="savedNameInput" maxlength="60" value="${esc(name)}"></label>
    ${privateBox('savedPriv', B.savedPrivate, 'meal')}
    <p class="sub" style="margin:0">${fmt(nut(m.items).kcal)} cal · ${m.items.length} food${m.items.length===1?'':'s'}. Find it under Saved when you add food, and in the Pantry.</p>
    <button class="big-btn" data-act="dosavemeal">Save meal</button></div>`);
  setTimeout(()=>{ const n=$('savedNameInput'); if (!n) return; n.focus(); n.select(); n.addEventListener('keydown', e=>{ if (e.key==='Enter'){ e.preventDefault(); document.querySelector('[data-act="dosavemeal"]').click(); } }); },50);
}
async function saveNamedMeal(){
  const v=$('savedNameInput').value.trim().slice(0,60); if (!v){ $('savedNameInput').focus(); return; }
  const m=curMeal(), copy={items:m.items.map(i=>({...i}))};
  const priv=$('savedPriv').checked;
  if (B.savedId){ const r=await api('/saved/'+B.savedId,{method:'PATCH',body:{name:v,m:copy,private:priv}}); const x=SAVED.find(s=>s.id===B.savedId); if (x){ x.name=r.name; x.m=r.m; x.private=r.private; } }
  else { const r=await api('/saved',{method:'POST',body:{name:v,m:copy,private:priv}}); SAVED.unshift({id:r.id,name:v,m:copy,private:r.private}); }
  if (B.draft){ B.orig=JSON.stringify(m.items); closeSheet(); toast('star',`Saved “${v}”. Find it under Saved next time.`); return; }
  B.saved=JSON.stringify(m.items); openBuilder(B.slot,true); toast('star',`Saved “${v}”. Find it under Saved next time.`);
}
function editorHTML(m, i){
  const it=m.items[i], f=foodOfItem(it), ni=nut([it]), kids=kidsOf(m,it);
  const v=viewOfItem(it), wt=Rules.weightText(v, it.q);
  let h=`<div class="b-edit"><div class="b-edit-h"><button class="back" data-act="desel">${mark('back')}Back</button><button class="linkbtn" data-act="rm" style="padding:0">Remove</button></div>
    <div class="b-edit-h"><strong>${icoOf(it)} ${esc(itemName(it))}</strong></div>
    <div class="b-edit-h"><div class="stepper"><button data-act="qty" data-d="-0.5" aria-label="Less">${mark('minus')}</button><span>${qLabel(it.q)} ${esc(v.serv||f.serv)}</span><button data-act="qty" data-d="0.5" aria-label="More">${mark('plus')}</button></div>${wt?`<span class="wt">${esc(wt)}</span>`:''}</div>
    <button class="nutline" data-act="editnut" aria-label="Edit nutrition and food groups"><span>${fmt(ni.kcal)} cal</span><span>${fmt(ni.p)}g P</span><span>${fmt(ni.c)}g C</span><span>${fmt(ni.f)}g F</span><em>${it.nv?'Edited':'Edit'}</em></button>
    <div class="b-edit-h">${!f.custom||it.nv?`<button class="linkbtn" data-act="keepitem" style="padding:0">Save to My foods</button>`:''}</div>
    ${f.tf.length?`<div class="tfs">${['', ...f.tf].map(t=>`<button class="tf ${(it.tf||'')===t?'on':''}" data-act="tf" data-t="${t}">${ico(it.id,t||null)}${t?TF[t].l:'As is'}</button>`).join('')}</div>`:''}`;
  if (canHold(it)) h+=`<p class="arr-tip">Tap foods below to put them on the ${esc(itemName(it).toLowerCase())}.</p>${kids.length?`<div class="layers">On it: ${kids.map(o=>`<button class="it" data-act="pick" data-i="${o.i}">${ico(o.it.id,o.it.tf)}${esc(itemName(o.it))}</button>`).join('')}</div>`:''}`;
  /* Anything not holding food can itself go on a container (one level deep): beans into a rice bowl. */
  if (!isDrink(it) && !kids.length){ const hosts=m.items.map((x,j)=>({x,j})).filter(o=>o.j!==i && canHold(o.x));
    if (hosts.length) h+=`<div class="layers">On: <button class="tf ${it.in==null?'on':''}" data-act="puton" data-k="">Plate</button>${hosts.map(o=>`<button class="tf ${it.in===o.x.k?'on':''}" data-act="puton" data-k="${esc(o.x.k)}">${icoOf(o.x)}${esc(itemName(o.x))}</button>`).join('')}</div>`; }
  return h+`</div>`;
}
function chipsHTML(m){
  const chip=(it,i,host)=>`<button class="it ${B.sel===i?'sel':''} ${B.hop===i?'hop':''}" data-act="pick" data-i="${i}">${icoOf(it)}${it.q!==1?qLabel(it.q)+' ':''}${esc(itemName(it))}${host?` <span class="in">on ${esc(itemName(host).toLowerCase())}</span>`:''}</button>`;
  let h=''; m.items.forEach((it,i)=>{ if (hostOf(m,it)) return; h+=chip(it,i); kidsOf(m,it).forEach(o=>{ h+=chip(o.it,o.i,it); }); });
  return h;
}
function renderBuilder(){
  const m=curMeal(), n=nut(m.items);
  $('bTitle').textContent = B.draft ? (B.savedId?'Edit saved meal':'New saved meal') : SL[B.slot]+' · '+whenLabel(keyOf(sel));
  if (B.sel!=null && !m.items[B.sel]) B.sel=null;
  $('bItems').innerHTML = B.sel!=null ? editorHTML(m, B.sel) : m.items.length ? chipsHTML(m) : `<p class="b-empty">Tap foods below to add them. Tap a bowl, bread or egg first to put things on it.</p>`;
  const cv=$('bPlate'); lastBoxes=mealCanvas(m, {sel:B.sel}, cv).boxes; const k=Math.max(1, Math.min(3, Math.floor(Math.min(156/cv.width, 117/cv.height)))); cv.style.width=`calc(${cv.width} * var(--t${k}))`; cv.style.height=`calc(${cv.height} * var(--t${k}))`;
  if (B.hop>=0){ cv.classList.remove('bump'); void cv.offsetWidth; cv.classList.add('bump'); }
  /* Done sits where the thumb is; saving to Saved is a quieter, deliberate action up top. */
  $('bSave').innerHTML = B.draft ? `<button class="chip soft" data-act="close">Cancel</button>` : !m.items.length ? '' : B.saved===JSON.stringify(m.items)
    ? `<button class="chip soft" disabled>${mark('check')}Saved</button>`
    : `<button class="chip soft" data-act="savemeal" title="Keep this meal under Saved to reuse it">${mark('star')}Save meal</button>`;
  $('bFoot').innerHTML = `<span>${fmt(n.kcal)} cal · ${fmt(n.p)}g P · ${fmt(n.c)}g C · ${fmt(n.f)}g F</span>${B.draft?`<button class="chip go b-done" data-act="savedraft">Save meal</button>`:`<button class="chip go b-done" data-act="close">Done</button>`}`;
  B.hop=-1;
}
function renderCats(){ $('bCats').innerHTML = BCATS.map(([k,l])=>`<button class="cat ${B.cat===k&&!B.q?'on':''}" data-act="cat" data-c="${k}">${l}</button>`).join(''); const on=$('bCats').querySelector('.on'); if(on) on.scrollIntoView({block:'nearest',inline:'center'}); }
const tile = f => { const w=wtShort(f); return `<button class="tile" data-act="add" data-id="${esc(f.id)}">${ico(f.id)}${esc(f.name)}<small>${esc(f.serv)}${w?` · ${esc(w)}`:''}</small></button>`; };
function renderGrid(){
  const g=$('bGrid'); let list;
  if (B.q){ const q=B.q; list=[...mineFoods(), ...FOODS].filter(f=>f.id!=='mystery' && f.name.toLowerCase().includes(q)).sort((a,b)=>a.name.toLowerCase().indexOf(q)-b.name.toLowerCase().indexOf(q));
    let h=list.map(tile).join('')+sharedHTML(q);
    h+=`<button class="tile wide" data-act="newfood" data-name="${esc(B.q)}">${iconImg('dish:oO')}Make “${esc(B.q)}”<small>Create your own food with its own calories and icon.</small></button>`;
    g.innerHTML=h; renderCats(); return; }
  if (B.cat==='saved'){ g.innerHTML = SAVED.map((s,i)=>`<button class="tile wide" data-act="addsaved" data-i="${i}">${plate(s.m,'',1)}${esc(s.name)}<small>${fmt(nut(s.m.items).kcal)} cal</small></button>`).join('') || `<p class="b-empty">Saved meals show up here.</p>`; return; }
  if (B.cat==='mine'){ g.innerHTML = `<button class="tile" data-act="newfood">${iconImg('dish:oO')}New food<small>make your own</small></button>`+mineFoods().map(tile).join(''); return; }
  list = B.cat==='recent' ? recents() : FOODS.filter(f=>f.g===B.cat && f.id!=='mystery');
  g.innerHTML = list.map(tile).join('');
}
/* Foods and saved meals other people shared, found by name as you search. Their foods join F (as c_ ids, like your own) so adding
   one copies its details into the meal, the same as your own foods. */
let SHARED={q:'', foods:[], meals:[]}, sharedTimer=null;
function sharedHTML(q){
  if (q.length<2) return '';
  if (SHARED.q!==q){ clearTimeout(sharedTimer); sharedTimer=setTimeout(()=>loadShared(q), 250); return ''; }
  if (!SHARED.foods.length && !SHARED.meals.length) return '';
  return `<p class="grid-h">Shared by others</p>`
    + SHARED.foods.map((f,i)=>`<button class="tile" data-act="addshared" data-i="${i}">${iconImg(f.icon)}${esc(f.name)}<small>${esc(f.serv||'1 serving')}</small><span class="by">@${esc(f.handle)}</span></button>`).join('')
    + SHARED.meals.map((x,i)=>`<button class="tile wide" data-act="addsharedmeal" data-i="${i}">${plate(x.m,'',1)}${esc(x.name)}<small>${fmt(nut(x.m.items).kcal)} cal</small><span class="by">@${esc(x.handle)}</span></button>`).join('');
}
async function loadShared(q){
  let r; try { r=await api('/shared?q='+encodeURIComponent(q)); } catch(e){ return; }
  r.foods.forEach(f=>{ const id='c_'+f.id; if (!MINE.some(d=>d.id===f.id)) { F[id]=makeFood(f,id); delete SC[id+'|']; } });
  SHARED={q, foods:r.foods, meals:r.meals};
  if (B && B.q===q && $('bGrid')) renderGrid();
}
/* The op that adds a food, and where the item ended up (a new item, or servings added to one already there). */
function addOp(slot, n, host){
  const f=F[n.id], op={t:'add', slot, id:n.id, q:n.q, tf:n.tf||null, k:Rules.newK(curMeal())};
  if (n.label) op.label=n.label; if (host!=null) op.into=host; if (f&&f.custom) op.cf=Rules.cfOf(f);
  return op;
}
function locate(m, op){
  const i=m.items.findIndex(it=>it.k===op.k); if (i>=0) return i;
  return m.items.findIndex(it=>it.id===op.id && (it.tf||null)===(op.tf||null) && (it.in??null)===(op.into??null) && !it.label);
}
function addToBuilder(list){
  const m=curMeal(), s=B.sel!=null?m.items[B.sel]:null, host=s&&canHold(s)?s.k:null;
  const ops=list.map(n=>addOp(B.slot,n,host)), nm=bAct(...ops); if (!nm) return;
  const last=locate(nm, ops[ops.length-1]);
  if (host!=null && !isDrink(nm.items[last])) B.hop=last; else { B.sel=last; B.hop=last; }
  renderBuilder(); renderHud();
}
/* The op that puts a meal's items into another meal (a saved meal, a friend's meal, another day): they are added as the foods are now. */
function mergeOp(slot, src, replace, into=day(sel)[slot]){
  const items=src.items.map(({k,id,q,tf,label,in:host,cf,nv})=>({k,id,q,tf:tf||null,label,in:host,cf,nv}));
  return {t:'merge', slot, items, ks:items.map(()=>Rules.newK(into)), replace:!!replace};
}

/* Share: a picture to text, made from the same sprites */
function shareCanvas(kind, slot){
  const meals = kind==='day' ? SLOTS.map(([s,l])=>[l,day(sel)[s]]) : [[SL[slot], day(sel)[slot]]];
  const W=540, H=kind==='day'?700:640, c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d');
  x.fillStyle='#fff8ec'; x.fillRect(0,0,W,H);
  x.fillStyle='#f7e3e3'; for (let i=0;i<W;i+=30) for (let j=0;j<H;j+=30) if (((i+j)/30)%2===0) x.fillRect(i,j,15,15);
  x.fillStyle='#fff8ec'; x.strokeStyle='#4a3428'; x.lineWidth=6; x.beginPath(); x.roundRect(18,18,W-36,H-36,28); x.fill(); x.stroke();
  x.imageSmoothingEnabled=false;
  const disp="'Fredoka', ui-rounded, system-ui, sans-serif", body="'Nunito', system-ui, sans-serif", when=whenLabel(keyOf(sel));
  x.fillStyle='#4a3428'; x.font=`700 34px ${disp}`; x.textAlign='center';
  x.fillText(kind==='day'?`${ME.name}’s day, ${when}`:`${meals[0][0]}, ${when}`, W/2, 76);
  if (kind==='day'){
    meals.forEach(([l,m],k)=>{ const pc=mealCanvas(m).cv; const cx=k%2, cy=Math.floor(k/2), px=46+cx*232, py=104+cy*230;
      { const kk=Math.max(1, Math.min(3, Math.floor(Math.min(216/pc.width, 162/pc.height)))); x.drawImage(pc, px+108-pc.width*kk/2, py+81-pc.height*kk/2, pc.width*kk, pc.height*kk); }
      x.font=`600 22px ${disp}`; x.fillText(l, px+108, py+192); });
  } else {
    const pc=mealCanvas(meals[0][1]).cv; { const k=Math.max(1, Math.min(6, Math.floor(Math.min(416/pc.width, 312/pc.height)))); x.drawImage(pc, 270-pc.width*k/2, 252-pc.height*k/2, pc.width*k, pc.height*k); }
    x.font=`700 18px ${body}`; x.fillStyle='#8b6f5e';
    const names=describe(meals[0][1]); let line='', y=452; const lines=[];
    names.forEach(n=>{ const t=line?line+' · '+n:n; if (x.measureText(t).width>440){ lines.push(line); line=n; } else line=t; }); if(line) lines.push(line);
    lines.slice(0,3).forEach(l=>{ x.fillText(l, W/2, y); y+=26; });
  }
  const n=nut(meals.flatMap(([,m])=>m.items));
  x.fillStyle='#4a3428'; x.font=`700 22px ${body}`;
  x.fillText(`${fmt(n.kcal)} cal · ${fmt(n.p)}g protein · ${fmt(n.c)}g carbs · ${fmt(n.f)}g fat`, W/2, H-84);
  x.font=`700 24px ${disp}`; const bw=x.measureText('playwithfood').width;
  x.textAlign='left'; x.fillText('play', W/2-bw/2, H-46); x.fillStyle='#ec5f7a'; x.fillText('with', W/2-bw/2+x.measureText('play').width, H-46); x.fillStyle='#4a3428'; x.fillText('food', W/2-bw/2+x.measureText('playwith').width, H-46);
  return c;
}
let shareBlob=null;
function shareSheet(kind, slot){
  const c=shareCanvas(kind, slot); shareBlob=null; c.toBlob(b=>{ shareBlob=b; },'image/png');
  const canShare=!!navigator.share;
  openSheet(`<div class="s-head"><h2>Share ${kind==='day'?'your day':'this meal'}</h2><button class="chip soft" data-act="close">Close</button></div><div class="s-body">
    <img class="share-img" id="shareImg" src="${c.toDataURL('image/png')}" alt="Picture of the meal to share">
    <div class="share-btns">${canShare?`<button class="chip go" data-act="nativeshare">Share…</button>`:''}<button class="chip ${canShare?'':'go'}" data-act="copyimg">Copy image</button>${canShare?'':`<a class="chip" style="text-align:center;text-decoration:none" download="playwithfood.png" href="${c.toDataURL('image/png')}">Save image</a>`}</div>
    <p class="sub" style="margin:0">Your followers already see your meals in their feed${ME.state.vis==='me'?', but right now your meals are set to Just me. Change that on the Me tab.':'.'}</p></div>`);
}

async function friendSheet(handle){
  openSheet(`<div class="s-head"><h2>@${esc(handle)}</h2><button class="chip soft" data-act="close">Close</button></div><div class="s-body"><div class="empty-note">Loading…</div></div>`, true);
  let p; try { p=(await api('/people/'+encodeURIComponent(handle)+'?today='+keyOf(0))).person; } catch(e){ $('sheet').querySelector('.s-body').innerHTML=`<div class="empty-note">${esc(e.message)}</div>`; return; }
  const st=p.streaks?p.streaks.food:0;
  let cols=''; for (let o=-6;o<=0;o++){ const d=p.days[keyOf(o)]; cols+=`<div class="hcol"><span>${wd(o,2)}</span>${['breakfast','lunch','dinner'].map(s=>plate((d&&d[s])||blankMeal(),'',.7)).join('')}</div>`; }
  openSheet(`<div class="s-head"><h2>${esc(p.name)}</h2><button class="chip soft" data-act="close">Close</button></div><div class="s-body">
   <div class="me-card">${ava(p.avatar)}<div><div class="big">${p.visible?st:'–'}<small> day food streak</small></div><div class="sub">@${esc(p.handle)} · ${p.followers} followers · ${p.followingCount} following${p.visible?`<br>${STREAKS.slice(1).map(([k,,l])=>`${l} ${p.streaks?p.streaks[k]:0}`).join(' · ')}`:''}</div></div></div>
   ${p.handle.toLowerCase()===ME.handle.toLowerCase()?'':`<button class="chip ${p.following?'soft':'go'}" style="justify-self:start" data-act="follow" data-who="${esc(p.handle)}" data-sheet="1">${p.pending?'Requested':p.following?'Following':'Follow'}</button>`}
   ${p.visible?`<div class="sec-h"><h2>This week</h2><span>breakfast · lunch · dinner</span></div><div class="hist">${cols}</div>`:`<div class="empty-note">${esc(p.name)} shares meals with followers. Follow to see them.</div>`}
   </div>`, true);
}

function avatarSheet(){
  const groups=[['Fruit','fruit'],['Veg','veg'],['Grains','grain'],['Protein','protein'],['Dairy','dairy'],['Toppings','topping'],['Drinks','drink'],['Treats','treat']];
  openSheet(`<div class="s-head"><h2>Pick your food</h2><button class="chip soft" data-act="close">Done</button></div><div class="s-body">
    <p class="sub" style="margin:0">Any food can be you. It shows next to your streak and to your followers.</p>
    ${groups.map(([l,g])=>`<div class="sec-h"><h2>${l}</h2></div><div class="av-grid">${FOODS.filter(f=>f.g===g&&f.id!=='mystery').map(f=>`<button class="${f.id===ME.avatar?'on':''}" data-act="setav" data-id="${esc(f.id)}" aria-label="${esc(f.name)}" title="${esc(f.name)}">${ico(f.id)}</button>`).join('')}</div>`).join('')}</div>`, true);
}

/* ---------- Rewards ---------- */
let tt;
function toast(icon, msg, ms=2800, undo=false){ const t=$('toast'); t.innerHTML=(F[icon]?ico(icon):spr(icon))+`<span style="flex:1">${esc(msg)}</span>`+(undo?`<button class="chip soft" data-act="undo" style="flex-shrink:0">Undo</button>`:''); t.hidden=false; clearTimeout(tt); tt=setTimeout(()=>t.hidden=true, ms); }
/* Deleting something you made: it goes from the screen at once, but the server is only told after 6 seconds, so Undo is a real undo.
   Starting another delete, or leaving the page, makes the earlier one final. */
let UNDO=null;
function deferDelete({icon='star', msg, hide, restore, commit}){
  if (UNDO) UNDO.commit();
  hide(); render();
  const u={ done:false,
    commit(){ if (u.done) return; u.done=true; clearTimeout(u.t); if (UNDO===u) UNDO=null; Promise.resolve(commit()).catch(()=>{ restore(); render(); toast('mystery','Couldn’t delete that. It’s back.'); }); },
    undo(){ if (u.done) return; u.done=true; clearTimeout(u.t); UNDO=null; restore(); render(); $('toast').hidden=true; } };
  UNDO=u; u.t=setTimeout(u.commit, 6000); toast(icon, msg, 6000, true);
}
addEventListener('pagehide', ()=>{ if (UNDO) UNDO.commit(); });
function celebrate(icon, msg){
  toast(icon,msg);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c=$('confetti'), cols=['--berry','--butter','--mint','--sky','--oat'];
  c.innerHTML=Array.from({length:36},(_,i)=>`<i style="left:${Math.random()*100}%;background:var(${cols[i%5]});animation-delay:${Math.random()*.4}s"></i>`).join('');
  setTimeout(()=>c.innerHTML='', 2000);
}

/* ---------- Events ---------- */
function addMealToDay(slot, src, who){
  const d=day(sel);
  const target=d[slot].items.length ? (SLOTS.find(([s])=>!d[s].items.length)||['snacks'])[0] : slot;
  if (!act(sel, mergeOp(target, src))) return;
  toast(F[who]?who:'star', `Added to your ${SL[target].toLowerCase()} ${whenLabel(keyOf(sel))}.`);
}
document.addEventListener('click', async e=>{
  const el=e.target.closest('[data-act]'); if (!el) return;
  const card=el.closest('.meal'); if (card && card.dataset.swiped){ delete card.dataset.swiped; return; }
  const a=el.dataset.act, ds=el.dataset;
  if (a==='rewardok') rewardTap={t:Date.now(), x:e.clientX, y:e.clientY};
  else if (Date.now()-rewardTap.t<400 && Math.hypot(e.clientX-rewardTap.x, e.clientY-rewardTap.y)<40) return;
  try { switch(a){
    case 'authswap': authMode=authMode==='signup'?'login':'signup'; showAuth(); break;
    case 'authav': authAvatar=ds.id; document.querySelectorAll('.av-pick button').forEach(b=>b.classList.toggle('on',b===el)); break;
    case 'tab': { tab=ds.tab; if(tab==='today'){ sel=0; wk=0; } if (tab==='feed') FEED=null; } closeSheetIfOpen(); render(); $('view').scrollTop=0; break;
    case 'day': sel=+ds.o; render(); break;
    case 'week': wk+=+ds.d; sel+=7*+ds.d; render(); break;
    case 'thisweek': wk=0; sel=0; render(); break;
    case 'open': openBuilder(ds.slot); break;
    case 'quickadd': { const d=day(sel); const s=(SLOTS.find(([k])=>!d[k].items.length)||['snacks'])[0]; openBuilder(s); break; }
    case 'eat': { if (sel>0){ toast('coffee','That one is still in the future.'); break; } act(sel,{t:'eaten', slot:ds.slot, v:!day(sel)[ds.slot].eaten}); render(); break; }
    case 'close': closeSheet(); break;
    case 'add': addToBuilder([{id:ds.id,q:1}]); break;
    case 'addshared': { const f=SHARED.foods[+ds.i]; if (f) addToBuilder([{id:'c_'+f.id,q:1}]); break; }
    case 'addsharedmeal': { const x=SHARED.meals[+ds.i]; if (x && bAct(mergeOp(B.slot, x.m, false, curMeal()))){ B.sel=null; renderBuilder(); renderHud(); toast('star',`Added @${x.handle}’s ${x.name}.`); } break; }
    case 'addsaved': { if (bAct(mergeOp(B.slot, SAVED[+ds.i].m, false, curMeal()))){ B.sel=null; renderBuilder(); renderHud(); } break; }
    case 'mystery': addToBuilder([{id:'mystery',q:1,label:B.q.replace(/^./,c=>c.toUpperCase()).slice(0,40)}]); $('bSearch').value=''; B.q=''; renderGrid(); break;
    case 'cat': B.cat=ds.c; B.q=''; $('bSearch').value=''; renderCats(); renderGrid(); break;
    case 'pick': B.sel = B.sel===+ds.i ? null : +ds.i; renderBuilder(); break;
    case 'desel': B.sel=null; renderBuilder(); break;
    case 'qty': { const it=curMeal().items[B.sel]; bAct({t:'qty', slot:B.slot, k:it.k, q:Math.max(.5, it.q+(+ds.d))}); renderBuilder(); renderHud(); break; }
    case 'tf': { const it=curMeal().items[B.sel]; bAct({t:'tf', slot:B.slot, k:it.k, tf:ds.t||null}); renderBuilder(); renderHud(); break; }
    case 'puton': { const it=curMeal().items[B.sel]; bAct({t:'puton', slot:B.slot, k:it.k, into:ds.k===''?null:+ds.k}); renderBuilder(); break; }
    case 'rm': { const it=curMeal().items[B.sel]; bAct({t:'rm', slot:B.slot, k:it.k}); B.sel=null; renderBuilder(); renderHud(); break; }
    case 'savemeal': savedNameSheet(); break;
    case 'savedraft': if (!curMeal().items.length){ toast('mystery','Add a food first.'); break; } savedNameSheet(); break;
    case 'dosavemeal': await saveNamedMeal(); break;
    case 'nameback': openBuilder(B.slot,true); break;
    case 'newsaved': openSavedBuilder(null); break;
    case 'editsaved': openSavedBuilder(+ds.i); break;
    case 'delsaved': { const s=SAVED[+ds.i], at=+ds.i;
      deferDelete({msg:`Deleted “${s.name}”.`, hide:()=>SAVED.splice(at,1), restore:()=>SAVED.splice(at,0,s), commit:()=>api('/saved/'+s.id,{method:'DELETE',body:{},keepalive:true})}); break; }
    case 'undo': if (UNDO) UNDO.undo(); break;
    case 'share': shareSheet('meal', ds.slot); break;
    case 'shareday': shareSheet('day'); break;
    case 'nativeshare': { const blob=shareBlob||await new Promise(r=>$('shareImg')&&fetch($('shareImg').src).then(x=>x.blob()).then(r));
      const file=new File([blob],'playwithfood.png',{type:'image/png'});
      try { if (navigator.canShare && navigator.canShare({files:[file]})) await navigator.share({files:[file], title:'My meal'}); else await navigator.share({title:'Play With Food', url:location.origin}); } catch(err){} break; }
    case 'copyimg': { const fail=()=>{ el.textContent='Long-press the image'; };
      try { const blob=shareBlob||await (await fetch($('shareImg').src)).blob(); await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]); el.textContent='Copied'; } catch(err){ fail(); } break; }
    case 'copymcp': { try { await navigator.clipboard.writeText(location.origin+'/mcp'); toast('star','Copied. Paste it into your AI app’s connectors.'); } catch(e){ toast('mystery','Couldn’t copy. Select the address and copy it instead.'); } break; }
    case 'delapp': { const app=APPS.find(a=>a.id===ds.id); if (!confirm(`Disconnect ${app?app.name:'this app'}? It will stop working until you connect it again.`)) break; await api('/apps/'+ds.id,{method:'DELETE',body:{}}); APPS=APPS.filter(a=>a.id!==ds.id); toast('star','Disconnected. That app can’t use your account anymore.'); render(); break; }
    case 'vis': saveMe({state:{...ME.state,vis:ds.v}}); render(); break;
    case 'rate': saveMe({state:{...ME.state,rate:+ds.v}}); render(); break;
    case 'calc': calcSheet(); break;
    case 'usecalc': { const r=Rules.planGoals(ME.state); if (!r.kcal) break; saveMe({goals:{...ME.goals, kcal:r.kcal, p:r.p, c:r.c, f:r.f}}); closeSheet(); toast('star',`Goals set: ${fmt(r.kcal)} calories, ${r.p}g protein, ${r.c}g carbs, ${r.f}g fat.`); break; }
    case 'actlvl': saveMe({state:{...ME.state,act:ds.v}}); render(); break;
    case 'sex': saveMe({state:{...ME.state,sex:ds.v}}); render(); break;
    case 'body': { const [lo,hi,def]=ds.k==='height'?[48,90,67]:[13,100,35], cur=ME.state[ds.k];
      saveMe({state:{...ME.state,[ds.k]:cur?Math.max(lo,Math.min(hi,cur+(+ds.d))):def}}); render(); break; }
    case 'cheer': { const p=FEED.items[+ds.i]; const r=await api('/cheer',{method:'POST',body:{handle:p.handle,date:p.date,slot:p.slot}}); p.cheered=r.cheered; p.cheers+=r.cheered?1:-1; render(); break; }
    case 'copy': { const p=FEED.items[+ds.i]; tab='today'; addMealToDay(p.slot, p.m, p.avatar); render(); break; }
    case 'friend': friendSheet(ds.who); break;
    case 'follow': { const on=!['Following','Requested'].includes(el.textContent.trim()); const r=await api('/follow/'+encodeURIComponent(ds.who),{method:on?'POST':'DELETE',body:{}});
      COUNTS.following+=on?1:-1; FEED=null; if (PEOPLE_RESULTS){ const p=PEOPLE_RESULTS.find(x=>x.handle===ds.who); if (p) p.following=on; }
      if (ds.sheet) friendSheet(ds.who); else render(); toast('cherries', on?(r.pending?`Asked to follow @${ds.who}. They’ll see your request.`:`Following @${ds.who}.`):`Stopped following @${ds.who}.`); break; }
    case 'goal': { const cur=ME.goals[ds.k]??GOALS0(ME.goals)[ds.k], before={bed:ME.goals.bed, wake:ME.goals.wake, move:ME.goals.move};
      if (ds.k==='bed'||ds.k==='wake') ME.goals[ds.k]=((cur+(+ds.d))%1440+1440)%1440;   // times wrap around midnight
      else { const [lo,hi]={kcal:[1200,6000], p:[40,400], c:[20,900], f:[10,400], move:[5,300]}[ds.k], base=ds.k==='c'?Rules.carbGoal(ME.goals):ds.k==='f'?Rules.fatGoal(ME.goals):cur; ME.goals[ds.k]=Math.max(lo, Math.min(hi, base+(+ds.d))); }
      if (ds.k==='bed'||ds.k==='wake'||ds.k==='move'){ ME.goals.sleep=GOALS0(ME.goals).sleep;
        if (ME.goals.bed!==before.bed||ME.goals.wake!==before.wake||ME.goals.move!==before.move) recordGoalChange(ME.goals,before,keyOf(0)); }
      saveMe({goals:ME.goals}); render(); break; }
    case 'install': if (installEvt){ installEvt.prompt(); await installEvt.userChoice.catch(()=>{}); installEvt=null; render(); } break;
    case 'calkind': calKind=ds.v; render(); break;
    case 'sched': track(d=>{ const g=goalsFor(sel), s=d.sleep||{}; if (s.bed===g.bed&&s.wake===g.wake) delete d.sleep; else d.sleep={h:g.sleep,bed:g.bed,wake:g.wake}; }); break;
    case 'sleepclear': track(d=>{ delete d.sleep; }); break;
    case 'walk': track(d=>moveSet(d,'walk',(d.move&&d.move.walk)===+ds.v?0:+ds.v)); break;
    case 'walkstep': track(d=>moveSet(d,'walk',Math.max(0,Math.min(600,((d.move&&d.move.walk)||0)+(+ds.d))))); break;
    case 'exstep': track(d=>exSet(d, ds.k, Math.max(0,Math.min(600,exMin(d,ds.k)+(+ds.d))))); break;
    case 'exadd': exMore=false; track(d=>exSet(d, ds.k, exMin(d,ds.k)||15)); break;
    case 'exmore': exMore=true; render(); break;
    case 'otherstep': track(d=>moveSet(d,'other',Math.max(0,Math.min(600,((d.move&&d.move.other)||0)+(+ds.d))))); break;
    case 'avatar': avatarSheet(); break;
    case 'setav': saveMe({avatar:ds.id}); document.querySelectorAll('.av-grid button').forEach(b=>b.classList.toggle('on',b===el)); renderHud(); renderTabs(); if (tab==='me') $('view').innerHTML=vMe(); toast(ds.id, `You’re ${F[ds.id].name.toLowerCase()} now.`); break;
    case 'rename': renameSheet(); break;
    case 'newfood': openFoodEditor({name:(ds.name||'').replace(/^./,c=>c.toUpperCase()), g:'treat', serv:'1 serving', kcal:'', p:'', c:'', f:'', icon:'dish:oO'}, B?'builder':'me'); break;
    case 'editfood': { const d=MINE.find(x=>x.id===+ds.id); openFoodEditor({...d}, 'me'); break; }
    case 'delfood': { const d=MINE.find(x=>x.id===+ds.id), at=MINE.indexOf(d);
      deferDelete({msg:`Deleted ${d.name}. Days that used it keep their numbers.`, hide:()=>{ MINE=MINE.filter(x=>x!==d); }, restore:()=>{ MINE.splice(at,0,d); }, commit:()=>api('/foods/'+d.id,{method:'DELETE',body:{},keepalive:true})}); break; }
    case 'fg': readEditor(); EDIT.g=ds.g; renderFoodEditor(); break;
    case 'pickicon': readEditor(); openIconPicker(); break;
    case 'iconcolor': ICONCOLOR=ds.c; renderIconPicker(); break;
    case 'seticon': EDIT.icon=ds.spec; renderFoodEditor(); break;
    case 'iconback': renderFoodEditor(); break;
    case 'savefood': await saveFoodEditor(); break;
    case 'cancelfood': if (EDIT_FROM==='builder') openBuilder(B.slot,true); else closeSheet(); break;
    case 'editnut': openNutritionEditor(); break;
    case 'mealfoods': mealFoodsSheet(+ds.i); break;
    case 'rewardok': showNextReward(); break;
    case 'keepitem': await saveToMine(curMeal().items[B.sel]); break;
    case 'takefood': { const p=FEED.items[+ds.p], it=p.m.items[+ds.k]; addMealToDay(p.slot, {items:[{...it, in:undefined, k:1}]}, p.avatar); mealFoodsSheet(+ds.p); break; }
    case 'keepfood': { const p=FEED.items[+ds.p]; await saveToMine(p.m.items[+ds.k]); mealFoodsSheet(+ds.p); break; }
    case 'savenut': { const it=curMeal().items[B.sel], v=readNut(); if (v) bAct({t:'nv', slot:B.slot, k:it.k, v}); openBuilder(B.slot,true); renderHud(); break; }
    case 'resetnut': { bAct({t:'nv', slot:B.slot, k:curMeal().items[B.sel].k, v:null}); openBuilder(B.slot,true); renderHud(); break; }
    case 'nutback': openBuilder(B.slot,true); break;
    case 'savename': { const v=$('nameInput').value.trim(); if (v){ saveMe({name:v.slice(0,40)}); } closeSheet(); break; }
    case 'approve': { const v=ds.v==='true'; saveMe({state:{...ME.state, approve:v}}); render(); break; }
    case 'account': accountSheet(); break;
    case 'followers': await followersSheet(); break;
    case 'fapprove': case 'fremove': case 'fblock': case 'funblock': {
      const who=encodeURIComponent(ds.who);
      if (ds.act==='fremove' && !confirm(`Remove @${ds.who} as a follower? They stop seeing your meals.`)) break;
      if (ds.act==='fblock' && !confirm(`Block @${ds.who}? They stop following you and can’t see your meals or follow you again.`)) break;
      await api(ds.act==='fapprove'?`/followers/${who}/approve`:ds.act==='fremove'?`/followers/${who}`:ds.act==='fblock'?`/followers/${who}/block`:`/blocks/${who}`, {method:ds.act==='fremove'||ds.act==='funblock'?'DELETE':'POST', body:{}});
      await followersSheet(); try { const me=await api('/me'); COUNTS=me.counts; } catch(e){} break; }
    case 'pwform': passwordSheet(); break;
    case 'dopw': { const cur=$('pwCur').value, next=$('pwNew').value; $('pwErr').textContent='';
      try { await api('/account/password',{method:'POST',body:{current:cur,next}}); accountSheet(); toast('star','Password changed. Your other devices were signed out.'); } catch(e){ $('pwErr').textContent=e.message; } break; }
    case 'signoutothers': { const r=await api('/account/sign-out-others',{method:'POST',body:{}}); toast('star', r.signedOut?`Signed out of ${r.signedOut} other device${r.signedOut===1?'':'s'}.`:'No other devices were signed in.'); break; }
    case 'exportdata': { const r=await fetch('/api/account/export',{credentials:'same-origin'}); if (!r.ok){ toast('mystery','Couldn’t download your data.'); break; }
      const a=document.createElement('a'); a.href=URL.createObjectURL(await r.blob()); a.download='playwithfood-data.json'; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),5000); break; }
    case 'delform': deleteAccountSheet(); break;
    case 'dodelete': { $('delErr').textContent='';
      try { await api('/account/delete',{method:'POST',body:{password:$('delPw').value}}); OPQ=[]; saveQueue(); STATUS=null; ME=null; DAYS={}; SAVED=[]; MINE=[]; FEED=null; closeSheetIfOpen(); authMode='signup'; showAuth('Your account is deleted.'); } catch(e){ $('delErr').textContent=e.message; } break; }
    case 'logout': await flush(); await api('/logout',{method:'POST',body:{}}); OPQ=[]; saveQueue(); STATUS=null; ME=null; DAYS={}; SAVED=[]; FEED=null; closeSheetIfOpen(); authMode='login'; showAuth(); break;
  } } catch(err){ toast('mystery', err.message); }
});
/* ---------- Make your own food ---------- */
const iconImg = (spec, cls='') => `<img class="px ${cls}" src="${iconURLSpec(spec)}" alt="">`;
const mineFoods = () => MINE.map(d=>F['c_'+d.id]).filter(Boolean);
let EDIT=null, EDIT_FROM='me', ICONCOLOR='oO';
const GROUP_LABELS=[['fruit','Fruit'],['veg','Veg'],['grain','Grain'],['protein','Protein'],['dairy','Dairy'],['topping','Topping'],['drink','Drink'],['treat','Treat']];
function openFoodEditor(draft, from){ EDIT=draft; EDIT_FROM=from; renderFoodEditor(); }
const numField=(id,label,val,unit)=>`<label class="field">${label}<input id="${id}" type="number" inputmode="decimal" min="0" step="any" value="${val===''||val==null?'':val}" placeholder="0"> </label>`;
function renderFoodEditor(){
  const e=EDIT;
  openSheet(`<div class="s-head"><h2>${e.id?'Edit food':'New food'}</h2><button class="chip soft" data-act="cancelfood">Cancel</button></div><div class="s-body">
    <div class="row" style="justify-content:flex-start"><button class="ava" data-act="pickicon" aria-label="Pick an icon" style="width:64px;height:64px">${iconImg(e.icon)}</button><button class="chip" data-act="pickicon">Pick icon</button></div>
    <label class="field">Name<input id="eName" maxlength="40" value="${esc(e.name||'')}" placeholder="e.g. Grandma’s lasagna"></label>
    <div class="field">Food group<div class="tfs">${GROUP_LABELS.map(([g,l])=>`<button class="tf ${e.g===g?'on':''}" data-act="fg" data-g="${g}">${l}</button>`).join('')}</div></div>
    <div class="share-btns"><label class="field">Serving<input id="eServ" maxlength="30" value="${esc(e.serv||'')}" placeholder="1 serving"></label>${numField('eGw',e.g==='drink'?'Serving (ml)':'Serving weight (g)',e.gw)}</div>
    <div class="share-btns">${numField('eKcal','Calories',e.kcal)}${numField('eP','Protein (g)',e.p)}${numField('eC','Carbs (g)',e.c)}${numField('eF','Fat (g)',e.f)}</div>
    ${gsFields('e', e.gs||Rules.GS_FOR[e.g]||{})}
    ${privateBox('ePriv', e.private, 'food')}
    ${e.id?`<label class="check"><input type="checkbox" id="ePast"${e.past?' checked':''}> Also change past days that have this food<small>Normally days you already logged keep the numbers they had. Use this to fix a mistake.</small></label>`:''}
    <div class="auth-err" id="eErr" role="alert"></div>
    <button class="big-btn" data-act="savefood">${e.id?'Save food':EDIT_FROM==='builder'?'Save and add':'Save food'}</button></div>`, true);
}
function readEditor(){ if (!$('eName')) return; if ($('ePast')) EDIT.past=$('ePast').checked; EDIT.private=$('ePriv').checked; Object.assign(EDIT,{name:$('eName').value.trim(), serv:$('eServ').value.trim(), gw:$('eGw').value, kcal:$('eKcal').value, p:$('eP').value, c:$('eC').value, f:$('eF').value});
  const gs=readGs('e'); EDIT.gs = JSON.stringify(gs)===JSON.stringify(Rules.GS_FOR[EDIT.g]||{}) ? null : gs; }
/* Food group servings for one serving of a food (fruit, veg, grain, protein, dairy), as number fields. */
const GS_L=[['fruit','Fruit'],['veg','Veg'],['grain','Grain'],['protein','Protein'],['dairy','Dairy']];
const gsFields=(pre, gs)=>`<div class="field">Food groups in one serving<div class="gs-grid">${GS_L.map(([k,l])=>`<label>${l}<input id="${pre}Gs_${k}" type="number" inputmode="decimal" min="0" max="10" step="0.25" value="${gs[k]||''}" placeholder="0"></label>`).join('')}</div><small class="sub">Servings toward the food group dots, like 2 grain for a big sandwich roll.</small></div>`;
const readGs=pre=>{ const o={}; GS_L.forEach(([k])=>{ const el=$(pre+'Gs_'+k), n=el?parseFloat(el.value):0; if (n>0) o[k]=Math.min(10,Math.round(n*4)/4); }); return o; };
async function saveFoodEditor(){
  readEditor(); const e=EDIT;
  if (!e.name){ $('eErr').textContent='Give the food a name.'; return; }
  const body={name:e.name, g:e.g, serv:e.serv||'1 serving', kcal:+e.kcal||0, p:+e.p||0, c:+e.c||0, f:+e.f||0, icon:e.icon};
  if (+e.gw>0) body.gw=+e.gw; if (e.gs) body.gs=e.gs;
  body.private=!!e.private;
  if (e.id && e.past) body.updatePast=true;
  const r = e.id ? await api('/foods/'+e.id,{method:'PUT',body}) : await api('/foods',{method:'POST',body});
  const d=r.food; MINE=[d, ...MINE.filter(x=>x.id!==d.id)]; const id=registerMine(d);
  if (r.updated) await refresh();
  if (EDIT_FROM==='builder'){ openBuilder(B.slot,true); B.q=''; addToBuilder([{id,q:1}]); renderGrid(); toast('star',`Made ${d.name}.`); }
  else { closeSheet(); toast('star', e.id?`Saved ${d.name}.`:`Made ${d.name}. Find it under My foods.`); }
}
function openIconPicker(){ renderIconPicker(); }
function renderIconPicker(){
  const cell=spec=>`<button class="${spec===EDIT.icon?'on':''}" data-act="seticon" data-spec="${spec}">${iconImg(spec)}</button>`;
  openSheet(`<div class="s-head"><h2>Pick an icon</h2><button class="chip soft" data-act="iconback">Back</button></div><div class="s-body">
    <div class="sec-h"><h2>Dishes</h2></div><div class="av-grid">${ICON_DISHES.map(cell).join('')}</div>
    <div class="sec-h"><h2>Shapes</h2><span>pick a color</span></div>
    <div class="tfs">${ICON_COLORS.map(c=>`<button class="tf ${c===ICONCOLOR?'on':''}" data-act="iconcolor" data-c="${c}" aria-label="Color">${iconImg('pat:'+c)}</button>`).join('')}</div>
    <div class="av-grid">${ICON_SHAPES.map(sh=>cell(iconSpec(sh, ICONCOLOR))).join('')}</div>
    <div class="sec-h"><h2>Foods</h2></div><div class="av-grid">${LIB_FOOD_ICONS.map(cell).join('')}</div></div>`, true);
}
function openNutritionEditor(){
  const it=curMeal().items[B.sel], f=foodOfItem(it), v=viewOfItem(it);
  openSheet(`<div class="s-head"><h2>${esc(itemName(it))}</h2><button class="chip soft" data-act="nutback">Back</button></div><div class="s-body">
    <p class="sub" style="margin:0">Per ${esc(v.serv||f.serv)}. This changes it for this meal only.${f.custom?' To change it everywhere, edit the food under My foods.':''}</p>
    <div class="share-btns">${numField('nKcal','Calories',Math.round(v.kcal))}${numField('nP','Protein (g)',v.p)}${numField('nC','Carbs (g)',v.c)}${numField('nF','Fat (g)',v.f)}</div>
    ${numField('nGw', f.form==='drink'?'Serving (ml)':'Serving weight (g)', v.gw||'')}
    ${gsFields('n', v.gs||{})}
    <button class="big-btn" data-act="savenut">Save</button>${it.nv?`<button class="linkbtn" data-act="resetnut">Use the standard values</button>`:''}</div>`);
}
function readNut(){ const g=id=>Math.max(0,Math.min(5000,+$(id).value||0)); const o={kcal:g('nKcal'), p:g('nP'), c:g('nC'), f:g('nF'), gs:readGs('n')}; if (g('nGw')>0) o.gw=g('nGw'); return o; }

/* A friend's meal: take any one food, or keep it in My foods with its nutrition and icon. */
function perServing(it){ const n=nut([{...it, q:1}]); return {kcal:Math.round(n.kcal), p:Math.round(n.p*10)/10, c:Math.round(n.c*10)/10, f:Math.round(n.f*10)/10}; }
function iconOfItem(it){ const f=foodOfItem(it); if (f.form==='bowl') return 'mound:'+f.col; return resolve(it).sid; }
async function saveToMine(it){
  const f=foodOfItem(it), name=itemName(it).slice(0,40);
  if (MINE.some(d=>d.name.toLowerCase()===name.toLowerCase())) { toast('star', `${name} is already in My foods.`); return; }
  const v=viewOfItem(it), extra={}; if (v.gw) extra.gw=v.gw; if (v.gs && Object.keys(v.gs).length) extra.gs=v.gs;
  // A copy of someone else's food (or a catalog food you changed) stays private, so search doesn't fill up with copies.
  const r=await api('/foods',{method:'POST',body:{name, g:f.g, serv:v.serv||f.serv, ...perServing(it), ...extra, icon:iconOfItem(it), private:true}});
  MINE=[r.food, ...MINE]; registerMine(r.food); toast('star', `Saved ${name} to My foods.`);
}
function mealFoodsSheet(idx){
  const p=FEED.items[idx], m=p.m;
  const row=(it,i,host)=>{ const n=perServing(it); const kept=MINE.some(d=>d.name.toLowerCase()===itemName(it).toLowerCase());
    return `<div class="saved"><span class="plbox" style="width:36px">${icoOf(it)}</span><div><b>${esc(itemName(it))}</b><small>${host?`on ${esc(itemName(host).toLowerCase())} · `:''}${fmt(n.kcal)} cal · ${n.p}g P · ${n.c}g C · ${n.f}g F per ${esc(viewOfItem(it).serv)}${Rules.weightText(viewOfItem(it))?` (${esc(wtShort(viewOfItem(it)))})`:''}</small></div>
      <button class="chip soft" data-act="takefood" data-p="${idx}" data-k="${i}">Add</button><button class="chip ${kept?'soft':''}" data-act="keepfood" data-p="${idx}" data-k="${i}" ${kept?'disabled':''}>${kept?'Saved':'Save'}</button></div>`; };
  let rows=''; m.items.forEach((it,i)=>{ if (hostOf(m,it)) return; rows+=row(it,i); kidsOf(m,it).forEach(o=>{ rows+=row(o.it,o.i,it); }); });
  openSheet(`<div class="s-head"><h2>${esc(p.name)}’s ${SL[p.slot].toLowerCase()}</h2><button class="chip soft" data-act="close">Close</button></div><div class="s-body">
    <div class="plbox" style="width:100%;max-width:300px;justify-self:center;aspect-ratio:auto">${mealURL(m)&&`<img class="px" src="${mealURL(m).url}" data-w="${mealURL(m).W}" data-h="${mealURL(m).H}" data-k="3" style="width:calc(${mealURL(m).W} * var(--t3));height:calc(${mealURL(m).H} * var(--t3))" alt="">`}</div>
    <p class="sub" style="margin:0">Add one food to your day, or save it to My foods to reuse it later.</p>
    <div class="rowcard">${rows}</div></div>`, true);
}

function renameSheet(){
  openSheet(`<div class="s-head"><h2>Your name</h2><button class="chip soft" data-act="close">Cancel</button></div><div class="s-body">
    <label class="field">Name<input id="nameInput" maxlength="40" value="${esc(ME.name)}"></label><button class="big-btn" data-act="savename">Save</button></div>`);
  setTimeout(()=>$('nameInput').focus(),50);
}
$('scrim').addEventListener('click', closeSheet);
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('sheet').hidden) closeSheet(); });
/* A meal card is reachable with the keyboard: Enter or Space on the card itself opens it (its own buttons already work). */
document.addEventListener('keydown', e=>{ if ((e.key==='Enter'||e.key===' ') && e.target.matches && e.target.matches('.meal[data-act=open]')){ e.preventDefault(); e.target.click(); } });

/* Swipe a meal card right to check it off */
let sw=null;
$('view').addEventListener('pointerdown', e=>{ const m=e.target.closest('.meal:not(.empty)'); if(!m) return; sw={m,x:e.clientX,y:e.clientY}; });
$('view').addEventListener('pointermove', e=>{ if(!sw) return; const dx=e.clientX-sw.x; if (dx>0 && Math.abs(e.clientY-sw.y)<30) sw.m.style.transform=`translateX(${Math.min(dx,90)}px)`; });
$('view').addEventListener('pointerup', e=>{ if(!sw) return; const dx=e.clientX-sw.x, m=sw.m; m.style.transform=''; sw=null;
  if (dx>70){ m.dataset.swiped='1'; if (sel>0){ toast('coffee','That one is still in the future.'); return; } act(sel,{t:'eaten', slot:m.dataset.slot, v:true}); render(); } });
$('view').addEventListener('pointercancel', ()=>{ if(sw){ sw.m.style.transform=''; sw=null; } });

/* Days roll over at midnight: refresh if the page stays open overnight. */
let bootKey=keyOf(0);
document.addEventListener('visibilitychange', ()=>{ if (!document.hidden && ME && keyOf(0)!==bootKey){ bootKey=keyOf(0); boot(); } else if (!document.hidden && ME) refresh(); });
/* Coming back to the app picks up changes made elsewhere (another device, or an AI app through /mcp). */
let refreshing=false;
async function refresh(){
  if (refreshing || B || pendingWork() || meTimer) return; refreshing=true;
  try {
    const from=Math.max(-390,Math.min(-70,LOADED.from)), to=Math.max(7,LOADED.to); // everything paged in so far, not just the last 70 days
    const [d,s,f]=await Promise.all([api(`/days?from=${keyOf(from)}&to=${keyOf(to)}`), api('/saved'), api('/foods'), loadCatalog()]);
    if (B) return;
    LOADED={from,to};
    MINE=f.foods; MINE.forEach(registerMine); DAYS=d.days; SAVED=s.saved; learnFoods(DAYS); SAVED.forEach(x=>learnFoods(x.m));
    APPS=null; if ($('sheet').hidden) render();
    await settleNow();
  } catch(e){} finally { refreshing=false; }
}

/* ---------- PWA: install it, and reload when a new version is deployed ---------- */
/* The Worker serves /sw.js with a hash of the app in it, so each deploy gives browsers a new service worker. It takes over at once,
   and we reload the page, but only when nothing is open or unsaved. The first install doesn't reload. */
if ('serviceWorker' in navigator){
  const hadWorker=!!navigator.serviceWorker.controller; let reloading=false;
  const reloadWhenIdle=()=>{ if (reloading) return;
    if (!$('sheet').hidden || B || pendingWork() || meTimer) return void setTimeout(reloadWhenIdle, 2000);
    reloading=true; location.reload(); };
  navigator.serviceWorker.addEventListener('controllerchange', ()=>{ if (hadWorker) reloadWhenIdle(); });
  navigator.serviceWorker.register('/sw.js').then(reg=>{
    const check=()=>reg.update().catch(()=>{});
    document.addEventListener('visibilitychange', ()=>{ if (!document.hidden) check(); });
    setInterval(check, 30*60*1000);
  }).catch(()=>{});
}
/* Android and desktop Chrome offer an install prompt; iPhones need Share, then Add to Home Screen. */
let installEvt=null;
addEventListener('beforeinstallprompt', e=>{ e.preventDefault(); installEvt=e; if (ME && tab==='me' && $('sheet').hidden) render(); });
addEventListener('appinstalled', ()=>{ installEvt=null; if (ME && tab==='me' && $('sheet').hidden) render(); });
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone===true;
const onIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
function installCard(){
  if (installed()) return '';
  if (installEvt) return `<div class="sec-h"><h2>Install</h2></div><div class="rowcard"><div class="sub">Put Play With Food on your home screen so it opens like an app and keeps itself up to date.</div><div class="row">Install the app<button class="chip go" data-act="install">Install</button></div></div>`;
  if (onIOS()) return `<div class="sec-h"><h2>Install</h2></div><div class="rowcard"><div class="sub">To put Play With Food on your home screen, open it in Safari, tap the Share button, then tap Add to Home Screen. It opens like an app and keeps itself up to date.</div></div>`;
  return '';
}

boot();
})();
