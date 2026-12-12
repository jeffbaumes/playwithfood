/* Play With Food: the app. Talks to /api/* (see src/worker.js). Drawing and the food catalog live in sprites.js. */
(() => {
const $ = id => document.getElementById(id);
const AVATAR_CHOICES = ['apple','strawberry','avocado','carrot','broccoli','blueberries','banana','pear','cherries','pineapple','watermelon','kiwi','egg','salmon','peas','corn','mushroom','lemon','green_apple','peach'];

/* ---------- API ---------- */
async function api(path, opt={}){
  const res = await fetch('/api'+path, { method: opt.method||'GET', headers: opt.body?{'content-type':'application/json'}:{}, body: opt.body?JSON.stringify(opt.body):undefined, credentials:'same-origin' });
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
const GS_FOR = {fruit:{fruit:1},veg:{veg:1},grain:{grain:1},protein:{protein:1},dairy:{dairy:1}};
function makeFood(d, id){ return {id, name:d.name, g:d.g, serv:d.serv||'1 serving', kcal:+d.kcal||0, p:+d.p||0, f:+d.f||0, c:+d.c||0, gs:GS_FOR[d.g]||{}, tf:[], form:d.g==='drink'?'drink':'piece', col:'tT', spr:d.icon, custom:true}; }
const cfOf = d => ({name:d.name, g:d.g, serv:d.serv, kcal:d.kcal, p:d.p, f:d.f, c:d.c, icon:d.icon});
function registerMine(d){ const id='c_'+d.id; F[id]=makeFood(d,id); delete SC[id+'|']; return id; }
function learnFoods(...things){
  const visit=m=>{ if (m && Array.isArray(m.items)) m.items.forEach(it=>{ if (!F[it.id]) F[it.id] = it.cf ? makeFood(it.cf, it.id) : {...F.mystery, id:it.id, name:'Unknown food'}; }); };
  things.forEach(t=>{ if (!t) return; if (Array.isArray(t.items)) visit(t); else Object.values(t).forEach(v=>{ if (v && Array.isArray(v.items)) visit(v); else if (v && typeof v==='object') SLOTS.forEach(([s])=>visit(v[s])); else if (v && v.m) visit(v.m); }); });
}
/* Your own stuff first: Recent, My foods, Saved, then the catalog groups. */
const BCATS = [CATS[0], ['mine','My foods'], ...CATS.filter(c=>c[0]==='saved'), ...CATS.slice(1).filter(c=>c[0]!=='saved')];
const blankMeal = () => ({items:[],eaten:false});
const blank = () => ({breakfast:blankMeal(),lunch:blankMeal(),dinner:blankMeal(),snacks:blankMeal()});
function day(o){ const k=keyOf(o); if (!DAYS[k]) DAYS[k]=blank(); const d=DAYS[k]; SLOTS.forEach(([s])=>{ if (!d[s]) d[s]=blankMeal(); }); return d; }
const peek = (days, k) => days[k] || null;
const mealsOfD = d => d ? SLOTS.map(([s])=>d[s]||blankMeal()) : [];
const plannedD = d => !!d && ['breakfast','lunch','dinner'].every(s=>d[s]&&d[s].items.length);
const completeD = d => plannedD(d) && mealsOfD(d).every(m=>!m.items.length || m.eaten);
const isPlanned = o => plannedD(peek(DAYS,keyOf(o)));
const isComplete = o => completeD(peek(DAYS,keyOf(o)));
const isRest = o => !!(peek(DAYS,keyOf(o))||{}).rest;
/* Sleep and exercise live in the day too: d.sleep={h} (hours slept the night before) and d.move={walk,other,what,lift}
   (minutes walked, minutes of anything else, its name, strength workout done). The rules match src/lib.js. */
/* Goals: bed and wake are minutes after midnight (default 11 pm to 7 am); the sleep goal in hours follows from them. */
const GOALS0 = g => { const bed=g&&g.bed!=null?g.bed:1380, wake=g&&g.wake!=null?g.wake:420; return {bed, wake, sleep:((wake-bed+1440)%1440)/60, move:(g&&g.move)||30}; };
/* Goal history, so changing a goal doesn't rewrite past days: ME.goals.hist is [{from,bed,wake,move}] (see src/lib.js). A day is judged by
   the entry in force on its date; a change counts from the day it was made. goalsFor(o) = the goals for the day at offset o. */
function goalsAt(goals, key){ let e=null; for (const x of (goals&&goals.hist)||[]){ if (x.from<=key) e=x; else break; } return GOALS0(e||goals); }
const goalsFor = o => goalsAt(ME.goals, keyOf(o));
function recordGoalChange(goals, before, from){
  let h=(goals.hist||[]).filter(e=>e.from!==from);
  if (!h.length) h.push({from:'0000-00-00', bed:before.bed, wake:before.wake, move:before.move});
  h.push({from, bed:goals.bed, wake:goals.wake, move:goals.move});
  h.sort((a,b)=>a.from<b.from?-1:a.from>b.from?1:0);
  if (h.length>40){ h=h.slice(-40); h[0]={...h[0], from:'0000-00-00'}; }
  goals.hist=h;
}
const fmtT = m => `${(Math.floor(m/60)%12)||12}:${pad(m%60)} ${m<720?'am':'pm'}`;
const hhmm = m => `${pad(Math.floor(m/60))}:${pad(m%60)}`;
/* In bed by the goal bedtime and asleep about the goal length, each with 30 minutes of slack. Entries with hours only skip the bedtime check. */
const afterNoon = m => (m-720+1440)%1440;
const activeMin = d => d&&d.move ? (d.move.walk||0)+(d.move.other||0) : 0;
const sleepD = (d,g) => !!(d&&d.sleep&&d.sleep.h*60>=g.sleep*60-30&&(d.sleep.bed==null||afterNoon(d.sleep.bed)<=afterNoon(g.bed)+30));
const moveD = (d,g) => !!(d&&d.move&&(d.move.lift||activeMin(d)>=g.move));
/* A day is done for food (meals planned and eaten), sleep (goal hours), exercise (goal minutes, or a strength workout), or all three. */
function doneFor(kind, d, g=GOALS0(ME&&ME.goals)){
  return kind==='food'?completeD(d) : kind==='sleep'?sleepD(d,g) : kind==='move'?moveD(d,g) : completeD(d)&&sleepD(d,g)&&moveD(d,g);
}
/* Rest days are per streak: d.rest covers food, d.restSleep sleep, d.restMove exercise. A day is 'done', 'rest' (covered) or 'miss'.
   For everything, each part must be done or covered. */
const REST_KEY = {food:'rest', sleep:'restSleep', move:'restMove'}, TOKEN_KEY = {food:'tokens', sleep:'tokensSleep', move:'tokensMove'}, EARNED_KEY = {sleep:'gotRestSleep', move:'gotRestMove'};
function statusFor(kind, d, g){
  if (kind==='all'){ const ps=['food','sleep','move'].map(k=>statusFor(k,d,g)); return ps.every(x=>x==='done')?'done':ps.every(x=>x!=='miss')?'rest':'miss'; }
  return doneFor(kind,d,g)?'done':(d&&d[REST_KEY[kind]])?'rest':'miss';
}
const STREAKS = [['food',null,'Food'],['sleep','moon','Sleep'],['move','shoe','Exercise'],['all','star','Everything']];
const bestKey = {food:'best', sleep:'bestSleep', move:'bestMove', all:'bestAll'};
/* Streak: complete days in a row ending today (or yesterday); rest days keep it going without adding to it. */
function streakOf(days, today=0, kind='food', goals=ME&&ME.goals){
  let n=0; for (let o=today-1;o>=today-400;o--){ const st=statusFor(kind,peek(days,keyOf(o)),goalsAt(goals,keyOf(o))); if (st==='done') n++; else if (st==='rest') continue; else break; }
  if (doneFor(kind,peek(days,keyOf(today)),goalsAt(goals,keyOf(today)))) n++; return n;
}
const streak = (kind='food') => streakOf(DAYS,0,kind);
const bestOf = kind => Math.max(streak(kind), ME.state[bestKey[kind]]||0);
const fmtH = h => Math.floor(h)+'h'+(h%1?' '+Math.round(h%1*60)+'m':'');
const hasHistory = () => Object.keys(DAYS).some(k=>offsetOfKey(k)<-1 && mealsOfD(DAYS[k]).some(m=>m.items.length));
const comeback = () => hasHistory() && !isComplete(-1) && !isRest(-1);

const saveTimers={};
function saveDay(o){
  const k=keyOf(o); clearTimeout(saveTimers[k]);
  saveTimers[k]=setTimeout(()=>{ saveTimers[k]=null; api('/days/'+k,{method:'PUT',body:{data:DAYS[k]||blank()}}).catch(e=>toast('mystery','Couldn’t save that. Check your connection.')); }, 500);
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
    Object.keys(got).forEach(k=>{ if (!saveTimers[k]) DAYS[k]=got[k]; });
    learnFoods(got); LOADED={from:Math.min(qf,LOADED.from), to:Math.max(qt,LOADED.to)};
    if (tab==='today' && $('sheet').hidden) render();
  } catch(e){ toast('mystery','Couldn’t load that week. Check your connection.'); }
  finally { setTimeout(()=>daysPending.delete(want), 3000); }
}
let meTimer;
function saveMe(patch){ Object.assign(ME, patch); clearTimeout(meTimer); meTimer=setTimeout(()=>{ api('/me',{method:'PUT',body:{name:ME.name,avatar:ME.avatar,goals:ME.goals,goalsFrom:keyOf(0),state:ME.state}}).catch(()=>toast('mystery','Couldn’t save your settings.')); }, 400); }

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
     ${su?`<div class="field">Your food<div class="av-pick">${AVATAR_CHOICES.slice(0,10).map(id=>`<button type="button" class="${id===authAvatar?'on':''}" data-act="authav" data-id="${id}" aria-label="${F[id].name}">${ico(id)}</button>`).join('')}</div></div>`:''}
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
let catalogVersion=-1;
async function loadCatalog(){
  try { const cat=await api('/catalog'); if (cat.version!==catalogVersion){ catalogVersion=cat.version; applyCatalog(cat); } } catch(e){}
}
async function boot(){
  try {
    const [me]=await Promise.all([api('/me'), loadCatalog()]); ME=me.user; COUNTS=me.counts;
  } catch(e){ if (e.status===401) return showAuth(); $('loading').textContent='Couldn’t reach the kitchen. Refresh to try again.'; return; }
  const [d,s,f]=await Promise.all([api(`/days?from=${keyOf(-70)}&to=${keyOf(7)}`), api('/saved'), api('/foods')]);
  LOADED={from:-70,to:7};
  MINE=f.foods; MINE.forEach(registerMine); APPS=null;
  DAYS=d.days; SAVED=s.saved; learnFoods(DAYS); SAVED.forEach(x=>learnFoods(x.m));
  spendRestDay();
  $('auth').hidden=true; $('loading').hidden=true; $('app').hidden=false;
  tab='today'; sel=0; wk=0; render();
}
/* A missed yesterday spends a rest day from that streak's own pool, if it has one and the streak was going
   (sleep and exercise only if you track them). Food keeps its old rule: a rest the day before also counts as going. */
const KIND_NAME = {food:'food', sleep:'sleep', move:'exercise'};
function spendRestDay(){
  const y=peek(DAYS,keyOf(-1)), st={...ME.state}, spent=[];
  ['food','sleep','move'].forEach(k=>{
    if (!st[TOKEN_KEY[k]] || statusFor(k,y,goalsFor(-1))!=='miss') return;
    if (!(streakOf(DAYS,-1,k)>0 || (k==='food' && isRest(-2)))) return;
    day(-1)[REST_KEY[k]]=true; st[TOKEN_KEY[k]]--; spent.push(KIND_NAME[k]);
  });
  if (!spent.length) return;
  saveDay(-1); saveMe({state:st});
  setTimeout(()=>toast('coffee',`Yesterday got away from you, so a rest day covered your ${spent.join(' and ')} streak${spent.length>1?'s':''}. ${spent.length>1?'They’re':'It’s'} safe.`),600);
}
/* Sleep and exercise rest days are earned at every 14-day streak, up to 2. Looks back a week so a milestone logged elsewhere (the AI app) still counts. */
function earnRests(){
  const st={...ME.state}; let got=null;
  ['sleep','move'].forEach(k=>{
    for (let o=-6;o<=0;o++){ const d=peek(DAYS,keyOf(o));
      if (d && !d[EARNED_KEY[k]] && doneFor(k,d,goalsFor(o)) && streakOf(DAYS,o,k)%14===0){
        day(o)[EARNED_KEY[k]]=true; saveDay(o); st[TOKEN_KEY[k]]=Math.min(2,(st[TOKEN_KEY[k]]||0)+1); got=k; } }
  });
  if (!got) return;
  saveMe({state:st});
  setTimeout(()=>celebrate(got==='sleep'?'moon':'shoe', `14 days in a row. You earned a ${KIND_NAME[got]} rest day.`),300);
}

/* ---------- Rendering ---------- */
function renderHud(){
  const all=[], eaten=[];
  mealsOfD(day(sel)).forEach(m=>{ all.push(...m.items); if (m.eaten) eaten.push(...m.items); });
  const A=nut(all), E=nut(eaten);
  const bars=[['Cal','kcal',ME.goals.kcal,'--butter',''],['Protein','p',ME.goals.p,'--berry','g'],['Carbs','c',Math.round(ME.goals.kcal*.5/4),'--mint','g'],['Fat','f',Math.round(ME.goals.kcal*.3/9),'--sky','g']];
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
   <div class="bars">${bars.map(([l,k,t,c,u])=>`<div class="bar ${E[k]>t+.5?'over':''}" style="--c:var(${c})" title="${l}: ${fmt(E[k])}${u} eaten, ${fmt(A[k]-E[k])}${u} planned, goal ${fmt(t)}${u}"><div class="bar-h"><b>${l}</b><span><strong>${fmt(E[k])}</strong> of ${fmt(t)}${u}</span></div><div class="seg">${segs(E[k],A[k],t)}</div><div class="bar-n">${note(E[k],A[k],t,u)}</div></div>`).join('')}</div>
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
    h+=`<article class="meal ${empty?'empty':''} ${m.eaten&&!empty?'eaten':''}" data-act="open" data-slot="${s}">
      ${plate(m,'pl',WIDE.matches?3:2)}
      <div class="meal-b"><div class="meal-h"><h3>${l}</h3>${empty?'':`<span class="kcal">${fmt(n.kcal)} cal</span>`}</div>
      ${empty?`<span class="hint">+ Add ${l.toLowerCase()}</span>`:`<p class="meal-items">${esc(describe(m).join(', '))}</p>
      <div class="meal-a">${m.eaten?`<button class="chip go" data-act="eat" data-slot="${s}">Eaten ${mark('check')}</button>`:`<button class="chip" data-act="eat" data-slot="${s}">Ate it</button>`}<button class="chip soft" data-act="share" data-slot="${s}">Share</button></div>`}
      </div></article>`; });
  if (sel<=0) h+=trackCards(d);
  if (mealsOfD(d).some(m=>m.items.length)) h+=`<button class="linkbtn" data-act="shareday">Share this whole day</button>`;
  const kcal=nut(mealsOfD(d).flatMap(m=>m.items)).kcal;
  if (kcal>0){ const S=ME.state;
    if (!(S.height&&S.age&&S.sex)) h+=`<p class="sub level-off">Add your height, age and sex on the Me tab to see the weight this day would level off at.</p>`;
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
    <article class="track ${mOk?'done':''}"><div class="track-h">${spr('shoe')}<h3>Exercise</h3><span class="kcal">${mins?mins+' min':'goal '+g.move+' min'}${mOk?mark('check'):''}</span></div>
    <div class="track-row"><b>Walk</b>${step('walkstep',5,(mv.walk||0)+' min')}</div>
    ${chips('walk',[10,20,30,45,60],mv.walk,v=>v)}
    <div class="track-row"><b>Other${mv.what?` <span class="sub">(${esc(mv.what)})</span>`:''}</b>${step('otherstep',5,(mv.other||0)+' min')}</div>
    <div class="tfs"><button class="tf ${mv.lift?'on':''}" data-act="lift">Strength workout${mv.lift?mark('check'):''}</button></div></article>`;
}
/* Change today's (or a past day's) sleep or exercise, save it, and celebrate when a goal is newly met. */
function setSleep(d, key, mins){
  const g=goalsFor(sel), s={...(d.sleep||{}), [key]:mins};
  if (s.bed==null) s.bed=g.bed; if (s.wake==null) s.wake=g.wake;   // fill in the other end from the goal
  if (s.bed===s.wake) return;
  d.sleep={h:Math.round(((s.wake-s.bed+1440)%1440)/60*100)/100, bed:s.bed, wake:s.wake};
}
document.addEventListener('change', e=>{ const k=e.target.dataset&&e.target.dataset.time; if (!k||!e.target.value) return;
  const [h,m]=e.target.value.split(':').map(Number); track(d=>setSleep(d,k,h*60+m)); });
function moveSet(d, key, v){
  const m={...(d.move||{})}; if (v) m[key]=v; else delete m[key];
  if (key==='other' && !v) delete m.what;
  if (Object.keys(m).length) d.move=m; else delete d.move;
}
function track(change){
  const o=sel, d=day(o), g=goalsFor(o), was={sleep:sleepD(d,g), move:moveD(d,g), all:doneFor('all',d,g)};
  change(d); saveDay(o); render();
  if (o!==0) return;
  const n=k=>`${streak(k)}-day`;
  if (!was.all && doneFor('all',d,g)) celebrate('star', `Everything done today. ${n('all')} streak across food, sleep and exercise.`);
  else if (!was.sleep && sleepD(d,g)) celebrate('moon', `Sleep goal met. ${n('sleep')} sleep streak.`);
  else if (!was.move && moveD(d,g)) celebrate('shoe', `Exercise goal met. ${n('move')} exercise streak.`);
}

/* The weight a day's calories would hold steady: solve Mifflin-St Jeor
   (kcal = activity × (10·kg + 6.25·cm − 5·age + 5 or −161)) for kg.
   Returns 0 when that weight is underweight for the person's height (BMI under 18.5): we never show those. */
const ACT={low:['Low',1.2], some:['Some',1.375], lots:['Lots',1.55]};
function levelOffLb(kcal, {height, age, sex, act}){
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

function badges(){ const st=streak(), rainbow=GROUPS.every(g=>(nut(mealsOfD(day(0)).flatMap(m=>m.items)).gs[g.k]||0)>=g.t);
  const anyMeal=Object.values(DAYS).some(d=>mealsOfD(d).some(m=>m.items.length));
  const best=Math.max(st,ME.state.best||0), got=new Set(ME.state.badges||[]);
  const planned=Object.keys(DAYS).some(k=>offsetOfKey(k)>0 && plannedD(DAYS[k]));
  const bS=bestOf('sleep'), bM=bestOf('move'), bA=bestOf('all');
  return [
    ['first','egg_fried','First meal','You added your first meal. Welcome to the table.',anyMeal?1:0,1],
    ['streak7','coffee','7-day streak','Seven complete days in a row.',Math.min(best,7),7],
    ['streak30','star','30-day streak','A whole month of complete days.',Math.min(best,30),30],
    ['planner','pancake','Planner','You planned a whole day ahead of time.',planned?1:0,1],
    ['rainbow','strawberry','Rainbow day','Every food group filled in one day.',rainbow?1:0,1],
    ['comeback','tea','Comeback','You came back after a missed day and finished it.',Math.min(ME.state.comebacks||0,1),1],
    ['follow1','cherries','First follow','You followed your first friend.',COUNTS.following?1:0,1],
    ['followers5','blueberries','5 followers','Five people are following your meals.',Math.min(COUNTS.followers,5),5],
    ['sleep7','moon','Good sleeper','Seven nights in a row at your sleep goal.',Math.min(bS,7),7],
    ['move7','shoe','Mover','Seven days in a row at your exercise goal.',Math.min(bM,7),7],
    ['fullday','kiwi','Full day','Food, sleep and exercise all done in one day.',Math.min(bA,1),1],
    ['all7','pineapple','Everything streak','Seven days in a row with food, sleep and exercise all done.',Math.min(bA,7),7]
  ].map(([id,icon,name,desc,v,t])=>({id,icon,name,desc,v,t,got:got.has(id)||v>=t})); }

/* Rewards: each badge pops up once, the moment it's earned. Badges earned before this existed are recorded quietly. */
const rewardQueue=[];
function checkRewards(){
  if (!ME) return;
  earnRests();
  /* The food best is recorded when a day completes (afterChange); the others are recorded here. */
  const up={}; ['sleep','move','all'].forEach(k=>{ const n=streak(k); if (n>(ME.state[bestKey[k]]||0)) up[bestKey[k]]=n; });
  if (Object.keys(up).length) saveMe({state:{...ME.state,...up}});
  const now=badges().filter(b=>b.v>=b.t).map(b=>b.id);
  if (!Array.isArray(ME.state.badges)){ saveMe({state:{...ME.state, badges:now}}); return; }
  const fresh=now.filter(id=>!ME.state.badges.includes(id));
  if (!fresh.length) return;
  saveMe({state:{...ME.state, badges:[...ME.state.badges, ...fresh]}});
  const all=badges(); fresh.forEach(id=>rewardQueue.push(all.find(b=>b.id===id)));
  if ($('reward').hidden) showNextReward();
}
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
    <div class="sub">Used to show the weight each day’s calories would level off at. Nobody else sees these.</div></div>`;
  h+=installCard();
  h+=`<div class="sec-h"><h2>AI apps</h2><span>${APPS?APPS.length:''}</span></div><div class="rowcard">
    <div class="sub">Let an AI app like Claude log, plan and check off your meals. Add this address as a connector (an MCP server), then sign in when it asks.</div>
    <div class="row"><code class="mcp-url">${location.origin}/mcp</code><button class="chip" data-act="copymcp">Copy</button></div>`;
  if (APPS===null) loadApps();
  else APPS.forEach(a=>{ h+=`<div class="saved"><span class="plbox" style="width:36px">${spr('star')}</span><div><b>${esc(a.name)}</b><small>Last signed in ${new Date(a.last).toLocaleDateString('en-US',{month:'short',day:'numeric'})}</small></div><button class="linkbtn del" data-act="delapp" data-id="${esc(a.id)}">Disconnect</button></div>`; });
  h+=`</div><div class="sec-h"><h2>Who sees my meals</h2></div><div class="rowcard"><div class="row">My meals<div class="seg-ctl">${[['me','Just me'],['followers','Followers'],['public','Anyone']].map(([k,l])=>`<button class="${ME.state.vis===k?'on':''}" data-act="vis" data-v="${k}">${l}</button>`).join('')}</div></div><div class="sub">Followers see everything: your meals, calories, macros, sleep, exercise and history. They can add any of your meals to their own day.</div></div>
   <button class="linkbtn" data-act="logout">Sign out</button>`;
  return h;
}

function vPantry(){
  let h='';
  h+=`<div class="sec-h"><h2>Saved meals</h2><span>${SAVED.length}</span></div><div class="rowcard">`;
  if (!SAVED.length) h+=`<div class="sub">Build a meal, then tap Save meal to reuse it here.</div>`;
  SAVED.forEach((s,i)=>{ h+=`<div class="saved">${plate(s.m,'',1)}<div><b>${esc(s.name)}</b><small>${fmt(nut(s.m.items).kcal)} cal · ${s.m.items.length} food${s.m.items.length===1?'':'s'}</small></div><button class="linkbtn" data-act="renamesaved" data-i="${i}">Rename</button><button class="linkbtn del" data-act="delsaved" data-i="${i}">Delete</button></div>`; });
  h+=`</div><div class="sec-h"><h2>My foods</h2><span>${MINE.length}</span></div><div class="rowcard"><button class="chip go" style="justify-self:start" data-act="newfood">New food</button>`;
  if (!MINE.length) h+=`<div class="sub">Make foods that aren’t in the list, like a family recipe or a café order. Set the calories, protein, carbs and fat, and pick an icon.</div>`;
  MINE.forEach(d=>{ h+=`<div class="saved"><span class="plbox" style="width:36px">${iconImg(d.icon)}</span><div><b>${esc(d.name)}</b><small>${fmt(d.kcal)} cal · ${fmt(d.p)}g P · ${fmt(d.c)}g C · ${fmt(d.f)}g F · ${esc(d.serv)}</small></div><button class="linkbtn" data-act="editfood" data-id="${d.id}">Edit</button><button class="linkbtn del" data-act="delfood" data-id="${d.id}">Delete</button></div>`; });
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
  checkRewards();
}

/* ---------- Sheets ---------- */
function openSheet(html, tall){ const s=$('sheet'); s.className='sheet'+(tall?' tall':''); s.innerHTML=`<div class="grab"></div>`+html; s.hidden=false; $('scrim').hidden=false; }
function closeSheet(){ $('sheet').hidden=true; $('scrim').hidden=true; if (B) saveDay(sel); B=null; render(); }
function closeSheetIfOpen(){ if(!$('sheet').hidden){ $('sheet').hidden=true; $('scrim').hidden=true; if (B) saveDay(sel); B=null; } }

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
const curMeal = () => day(sel)[B.slot];
function editorHTML(m, i){
  const it=m.items[i], f=F[it.id], ni=nut([it]), kids=kidsOf(m,it);
  let h=`<div class="b-edit"><div class="b-edit-h"><button class="back" data-act="desel">${mark('back')}Back</button><button class="linkbtn" data-act="rm" style="padding:0">Remove</button></div>
    <div class="b-edit-h"><strong>${ico(it.id,it.tf)} ${esc(itemName(it))}</strong><span class="kcal">${fmt(ni.kcal)} cal · ${fmt(ni.p)}g protein</span></div>
    <div class="b-edit-h"><div class="stepper"><button data-act="qty" data-d="-0.5" aria-label="Less">${mark('minus')}</button><span>${qLabel(it.q)} ${esc(f.serv)}</span><button data-act="qty" data-d="0.5" aria-label="More">${mark('plus')}</button></div><button class="linkbtn" data-act="editnut" style="padding:0">${it.nv?'Edited nutrition':'Edit nutrition'}</button>${!f.custom||it.nv?`<button class="linkbtn" data-act="keepitem" style="padding:0">Save to My foods</button>`:''}</div>
    ${f.tf.length?`<div class="tfs">${['', ...f.tf].map(t=>`<button class="tf ${(it.tf||'')===t?'on':''}" data-act="tf" data-t="${t}">${ico(it.id,t||null)}${t?TF[t].l:'As is'}</button>`).join('')}</div>`:''}`;
  if (canHold(it)) h+=`<p class="arr-tip">Tap foods below to put them on the ${esc(itemName(it).toLowerCase())}.</p>${kids.length?`<div class="layers">On it: ${kids.map(o=>`<button class="it" data-act="pick" data-i="${o.i}">${ico(o.it.id,o.it.tf)}${esc(itemName(o.it))}</button>`).join('')}</div>`:''}`;
  /* Anything not holding food can itself go on a container (one level deep): beans into a rice bowl. */
  if (!isDrink(it) && !kids.length){ const hosts=m.items.map((x,j)=>({x,j})).filter(o=>o.j!==i && canHold(o.x));
    if (hosts.length) h+=`<div class="layers">On: <button class="tf ${it.in==null?'on':''}" data-act="puton" data-k="">Plate</button>${hosts.map(o=>`<button class="tf ${it.in===o.x.k?'on':''}" data-act="puton" data-k="${o.x.k}">${ico(o.x.id,o.x.tf)}${esc(itemName(o.x))}</button>`).join('')}</div>`; }
  return h+`</div>`;
}
function chipsHTML(m){
  const chip=(it,i,host)=>`<button class="it ${B.sel===i?'sel':''} ${B.hop===i?'hop':''}" data-act="pick" data-i="${i}">${ico(it.id,it.tf)}${it.q!==1?qLabel(it.q)+' ':''}${esc(itemName(it))}${host?` <span class="in">on ${esc(itemName(host).toLowerCase())}</span>`:''}</button>`;
  let h=''; m.items.forEach((it,i)=>{ if (hostOf(m,it)) return; h+=chip(it,i); kidsOf(m,it).forEach(o=>{ h+=chip(o.it,o.i,it); }); });
  return h;
}
function renderBuilder(){
  const m=curMeal(), n=nut(m.items);
  $('bTitle').textContent = SL[B.slot]+' · '+whenLabel(keyOf(sel));
  if (B.sel!=null && !m.items[B.sel]) B.sel=null;
  $('bItems').innerHTML = B.sel!=null ? editorHTML(m, B.sel) : m.items.length ? chipsHTML(m) : `<p class="b-empty">Tap foods below to add them. Tap a bowl, bread or egg first to put things on it.</p>`;
  const cv=$('bPlate'); lastBoxes=mealCanvas(m, {sel:B.sel}, cv).boxes; const k=Math.max(1, Math.min(3, Math.floor(Math.min(156/cv.width, 117/cv.height)))); cv.style.width=`calc(${cv.width} * var(--t${k}))`; cv.style.height=`calc(${cv.height} * var(--t${k}))`;
  if (B.hop>=0){ cv.classList.remove('bump'); void cv.offsetWidth; cv.classList.add('bump'); }
  /* Done sits where the thumb is; saving to Saved is a quieter, deliberate action up top. */
  $('bSave').innerHTML = !m.items.length ? '' : B.saved===JSON.stringify(m.items)
    ? `<button class="chip soft" disabled>${mark('check')}Saved</button>`
    : `<button class="chip soft" data-act="savemeal" title="Keep this meal under Saved to reuse it">${mark('star')}Save meal</button>`;
  $('bFoot').innerHTML = `<span>${fmt(n.kcal)} cal · ${fmt(n.p)}g P · ${fmt(n.c)}g C · ${fmt(n.f)}g F</span><button class="chip go b-done" data-act="close">Done</button>`;
  B.hop=-1;
}
function renderCats(){ $('bCats').innerHTML = BCATS.map(([k,l])=>`<button class="cat ${B.cat===k&&!B.q?'on':''}" data-act="cat" data-c="${k}">${l}</button>`).join(''); const on=$('bCats').querySelector('.on'); if(on) on.scrollIntoView({block:'nearest',inline:'center'}); }
const tile = f => `<button class="tile" data-act="add" data-id="${f.id}">${ico(f.id)}${esc(f.name)}<small>${esc(f.serv)}</small></button>`;
function renderGrid(){
  const g=$('bGrid'); let list;
  if (B.q){ const q=B.q; list=[...mineFoods(), ...FOODS].filter(f=>f.id!=='mystery' && f.name.toLowerCase().includes(q)).sort((a,b)=>a.name.toLowerCase().indexOf(q)-b.name.toLowerCase().indexOf(q));
    let h=list.map(tile).join('');
    h+=`<button class="tile wide" data-act="newfood" data-name="${esc(B.q)}">${iconImg('dish:oO')}Make “${esc(B.q)}”<small>Create your own food with its own calories and icon.</small></button>`;
    g.innerHTML=h; renderCats(); return; }
  if (B.cat==='saved'){ g.innerHTML = SAVED.map((s,i)=>`<button class="tile wide" data-act="addsaved" data-i="${i}">${plate(s.m,'',1)}${esc(s.name)}<small>${fmt(nut(s.m.items).kcal)} cal</small></button>`).join('') || `<p class="b-empty">Saved meals show up here.</p>`; return; }
  if (B.cat==='mine'){ g.innerHTML = `<button class="tile" data-act="newfood">${iconImg('dish:oO')}New food<small>make your own</small></button>`+mineFoods().map(tile).join(''); return; }
  list = B.cat==='recent' ? recents() : FOODS.filter(f=>f.g===B.cat && f.id!=='mystery');
  g.innerHTML = list.map(tile).join('');
}
function addToBuilder(list){
  const m=curMeal(), s=B.sel!=null?m.items[B.sel]:null, host=s&&canHold(s)?s.k:null; let last=-1;
  list.forEach(n=>{ last=addFood(m, n.id, n.q, n.tf||null, n.label, host); const f=F[n.id]; if (f.custom) m.items[last].cf={name:f.name,g:f.g,serv:f.serv,kcal:f.kcal,p:f.p,f:f.f,c:f.c,icon:f.spr}; });
  if (sel>0) m.eaten=false;
  if (host!=null && !isDrink(m.items[last])) B.hop=last; else { B.sel=last; B.hop=last; }
  afterChange(); renderBuilder(); renderHud(); saveDay(sel); checkRewards();
}
function mergeInto(target, src){ const map={};
  [...src.items].sort((a,b)=>(a.in!=null)-(b.in!=null)).forEach(it=>{ if (!F[it.id]) return; const i=addFood(target, it.id, it.q, it.tf, it.label, it.in!=null?map[it.in]??null:null); const t=target.items[i]; if (it.cf) t.cf=it.cf; if (it.nv) t.nv=it.nv; map[it.k]=t.k; }); }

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
  let p; try { p=(await api('/people/'+encodeURIComponent(handle))).person; learnFoods(p.days); } catch(e){ $('sheet').querySelector('.s-body').innerHTML=`<div class="empty-note">${esc(e.message)}</div>`; return; }
  const st=streakOf(p.days,0,'food',p.goals);
  let cols=''; for (let o=-6;o<=0;o++){ const d=p.days[keyOf(o)]; cols+=`<div class="hcol"><span>${wd(o,2)}</span>${['breakfast','lunch','dinner'].map(s=>plate((d&&d[s])||blankMeal(),'',.7)).join('')}</div>`; }
  openSheet(`<div class="s-head"><h2>${esc(p.name)}</h2><button class="chip soft" data-act="close">Close</button></div><div class="s-body">
   <div class="me-card">${ava(p.avatar)}<div><div class="big">${p.visible?st:'–'}<small> day food streak</small></div><div class="sub">@${esc(p.handle)} · ${p.followers} followers · ${p.following} following${p.visible?`<br>${STREAKS.slice(1).map(([k,,l])=>`${l} ${streakOf(p.days,0,k,p.goals)}`).join(' · ')}`:''}</div></div></div>
   ${p.handle.toLowerCase()===ME.handle.toLowerCase()?'':`<button class="chip ${p.following?'soft':'go'}" style="justify-self:start" data-act="follow" data-who="${esc(p.handle)}" data-sheet="1">${p.following?'Following':'Follow'}</button>`}
   ${p.visible?`<div class="sec-h"><h2>This week</h2><span>breakfast · lunch · dinner</span></div><div class="hist">${cols}</div>`:`<div class="empty-note">${esc(p.name)} shares meals with followers. Follow to see them.</div>`}
   </div>`, true);
}

function avatarSheet(){
  const groups=[['Fruit','fruit'],['Veg','veg'],['Grains','grain'],['Protein','protein'],['Dairy','dairy'],['Toppings','topping'],['Drinks','drink'],['Treats','treat']];
  openSheet(`<div class="s-head"><h2>Pick your food</h2><button class="chip soft" data-act="close">Done</button></div><div class="s-body">
    <p class="sub" style="margin:0">Any food can be you. It shows next to your streak and to your followers.</p>
    ${groups.map(([l,g])=>`<div class="sec-h"><h2>${l}</h2></div><div class="av-grid">${FOODS.filter(f=>f.g===g&&f.id!=='mystery').map(f=>`<button class="${f.id===ME.avatar?'on':''}" data-act="setav" data-id="${f.id}" aria-label="${esc(f.name)}" title="${esc(f.name)}">${ico(f.id)}</button>`).join('')}</div>`).join('')}</div>`, true);
}

/* ---------- Rewards ---------- */
let snap=null;
function before(){ snap={p:isPlanned(sel),c:isComplete(sel),o:sel}; }
function afterChange(){
  if (!snap || snap.o!==sel) return; const o=sel, p=isPlanned(o), c=isComplete(o);
  const st=ME.state;
  if (o===0 && c && !snap.c){
    const s=streak(), patch={...st, best:Math.max(st.best||0,s)};
    if (comeback()){ patch.comebacks=(st.comebacks||0)+1; celebrate('star','Comeback complete. Fresh streak started.'); }
    else if (doneFor('all',day(0))) celebrate('star', `Everything done today. ${streak('all')}-day streak.`);
    else celebrate('star', `Day complete. Streak: ${s} day${s===1?'':'s'}.`);
    saveMe({state:patch});
  } else if (p && !snap.p){
    if (o>0 && !day(o).tokenGiven){ day(o).tokenGiven=true; const had=st.tokens||0; saveMe({state:{...st,tokens:Math.min(2,had+1)}}); celebrate('star', had<2?'Planned ahead. You earned a rest day.':'Planned ahead. Your rest days are full.'); }
    else if (o<=0) celebrate('star','Fully planned. Now go enjoy it.');
  }
  snap={p,c,o};
}
let tt;
function toast(icon, msg){ const t=$('toast'); t.innerHTML=(F[icon]?ico(icon):spr(icon))+`<span>${esc(msg)}</span>`; t.hidden=false; clearTimeout(tt); tt=setTimeout(()=>t.hidden=true, 2800); }
function celebrate(icon, msg){
  toast(icon,msg);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c=$('confetti'), cols=['--berry','--butter','--mint','--sky','--oat'];
  c.innerHTML=Array.from({length:36},(_,i)=>`<i style="left:${Math.random()*100}%;background:var(${cols[i%5]});animation-delay:${Math.random()*.4}s"></i>`).join('');
  setTimeout(()=>c.innerHTML='', 2000);
}

/* ---------- Events ---------- */
function addMealToDay(slot, src, who){
  const d=day(sel); before();
  const target=d[slot].items.length ? (SLOTS.find(([s])=>!d[s].items.length)||['snacks'])[0] : slot;
  mergeInto(d[target], src); d[target].eaten=false; afterChange(); saveDay(sel);
  toast(F[who]?who:'star', `Added to your ${SL[target].toLowerCase()} ${whenLabel(keyOf(sel))}.`);
}
document.addEventListener('click', async e=>{
  const el=e.target.closest('[data-act]'); if (!el) return;
  const card=el.closest('.meal'); if (card && card.dataset.swiped){ delete card.dataset.swiped; return; }
  const a=el.dataset.act, ds=el.dataset;
  try { switch(a){
    case 'authswap': authMode=authMode==='signup'?'login':'signup'; showAuth(); break;
    case 'authav': authAvatar=ds.id; document.querySelectorAll('.av-pick button').forEach(b=>b.classList.toggle('on',b===el)); break;
    case 'tab': { tab=ds.tab; if(tab==='today'){ sel=0; wk=0; } if (tab==='feed') FEED=null; } closeSheetIfOpen(); render(); $('view').scrollTop=0; break;
    case 'day': sel=+ds.o; render(); break;
    case 'week': wk+=+ds.d; sel+=7*+ds.d; render(); break;
    case 'thisweek': wk=0; sel=0; render(); break;
    case 'open': before(); openBuilder(ds.slot); break;
    case 'quickadd': { before(); const d=day(sel); const s=(SLOTS.find(([k])=>!d[k].items.length)||['snacks'])[0]; openBuilder(s); break; }
    case 'eat': { if (sel>0){ toast('coffee','That one is still in the future.'); break; } before(); const m=day(sel)[ds.slot]; m.eaten=!m.eaten; afterChange(); saveDay(sel); render(); break; }
    case 'close': closeSheet(); break;
    case 'add': addToBuilder([{id:ds.id,q:1}]); break;
    case 'addsaved': { const m=curMeal(); mergeInto(m, SAVED[+ds.i].m); B.sel=null; afterChange(); renderBuilder(); renderHud(); saveDay(sel); break; }
    case 'mystery': addToBuilder([{id:'mystery',q:1,label:B.q.replace(/^./,c=>c.toUpperCase()).slice(0,40)}]); $('bSearch').value=''; B.q=''; renderGrid(); break;
    case 'cat': B.cat=ds.c; B.q=''; $('bSearch').value=''; renderCats(); renderGrid(); break;
    case 'pick': B.sel = B.sel===+ds.i ? null : +ds.i; renderBuilder(); break;
    case 'desel': B.sel=null; renderBuilder(); break;
    case 'qty': { const it=curMeal().items[B.sel]; it.q=Math.max(.5, it.q+(+ds.d)); renderBuilder(); renderHud(); saveDay(sel); break; }
    case 'tf': { const m=curMeal(), it=m.items[B.sel]; it.tf=ds.t||null; if (!canHold(it)) release(m,it); renderBuilder(); renderHud(); saveDay(sel); break; }
    case 'puton': { const m=curMeal(), it=m.items[B.sel]; if (ds.k==='') delete it.in; else it.in=+ds.k; renderBuilder(); saveDay(sel); break; }
    case 'rm': { const m=curMeal(); release(m, m.items[B.sel]); m.items.splice(B.sel,1); if(!m.items.length) m.eaten=false; B.sel=null; renderBuilder(); renderHud(); saveDay(sel); break; }
    case 'savemeal': { const m=curMeal(); const nm=m.items.filter(i=>!isDrink(i)&&!hostOf(m,i)).slice(0,2).map(it=>F[it.id].name).join(' & ')||'My meal';
      const copy={items:m.items.map(i=>({...i}))}; const r=await api('/saved',{method:'POST',body:{name:nm,m:copy}}); SAVED.unshift({id:r.id,name:nm,m:copy}); B.saved=JSON.stringify(m.items); renderBuilder(); toast('star','Saved. Find it under Saved next time.'); break; }
    case 'delsaved': { const s=SAVED[+ds.i]; await api('/saved/'+s.id,{method:'DELETE',body:{}}); SAVED.splice(+ds.i,1); render(); break; }
    case 'share': shareSheet('meal', ds.slot); break;
    case 'shareday': shareSheet('day'); break;
    case 'nativeshare': { const blob=shareBlob||await new Promise(r=>$('shareImg')&&fetch($('shareImg').src).then(x=>x.blob()).then(r));
      const file=new File([blob],'playwithfood.png',{type:'image/png'});
      try { if (navigator.canShare && navigator.canShare({files:[file]})) await navigator.share({files:[file], title:'My meal'}); else await navigator.share({title:'Play With Food', url:location.origin}); } catch(err){} break; }
    case 'copyimg': { const fail=()=>{ el.textContent='Long-press the image'; };
      try { const blob=shareBlob||await (await fetch($('shareImg').src)).blob(); await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]); el.textContent='Copied'; } catch(err){ fail(); } break; }
    case 'copymcp': { try { await navigator.clipboard.writeText(location.origin+'/mcp'); toast('star','Copied. Paste it into your AI app’s connectors.'); } catch(e){ toast('mystery','Couldn’t copy. Select the address and copy it instead.'); } break; }
    case 'delapp': { await api('/apps/'+ds.id,{method:'DELETE',body:{}}); APPS=APPS.filter(a=>a.id!==ds.id); toast('star','Disconnected. That app can’t use your account anymore.'); render(); break; }
    case 'vis': saveMe({state:{...ME.state,vis:ds.v}}); render(); break;
    case 'actlvl': saveMe({state:{...ME.state,act:ds.v}}); render(); break;
    case 'sex': saveMe({state:{...ME.state,sex:ds.v}}); render(); break;
    case 'body': { const [lo,hi,def]=ds.k==='height'?[48,90,67]:[13,100,35], cur=ME.state[ds.k];
      saveMe({state:{...ME.state,[ds.k]:cur?Math.max(lo,Math.min(hi,cur+(+ds.d))):def}}); render(); break; }
    case 'cheer': { const p=FEED.items[+ds.i]; const r=await api('/cheer',{method:'POST',body:{handle:p.handle,date:p.date,slot:p.slot}}); p.cheered=r.cheered; p.cheers+=r.cheered?1:-1; render(); break; }
    case 'copy': { const p=FEED.items[+ds.i]; tab='today'; addMealToDay(p.slot, p.m, p.avatar); render(); break; }
    case 'friend': friendSheet(ds.who); break;
    case 'follow': { const on=el.textContent.trim()!=='Following'; await api('/follow/'+encodeURIComponent(ds.who),{method:on?'POST':'DELETE',body:{}});
      COUNTS.following+=on?1:-1; FEED=null; if (PEOPLE_RESULTS){ const p=PEOPLE_RESULTS.find(x=>x.handle===ds.who); if (p) p.following=on; }
      if (ds.sheet) friendSheet(ds.who); else render(); toast('cherries', on?`Following @${ds.who}.`:`Stopped following @${ds.who}.`); break; }
    case 'goal': { const cur=ME.goals[ds.k]??GOALS0(ME.goals)[ds.k], before={bed:ME.goals.bed, wake:ME.goals.wake, move:ME.goals.move};
      if (ds.k==='bed'||ds.k==='wake') ME.goals[ds.k]=((cur+(+ds.d))%1440+1440)%1440;   // times wrap around midnight
      else { const [lo,hi]={kcal:[1200,6000], p:[40,400], move:[5,300]}[ds.k]; ME.goals[ds.k]=Math.max(lo, Math.min(hi, cur+(+ds.d))); }
      if (ds.k==='bed'||ds.k==='wake'||ds.k==='move'){ ME.goals.sleep=GOALS0(ME.goals).sleep;
        if (ME.goals.bed!==before.bed||ME.goals.wake!==before.wake||ME.goals.move!==before.move) recordGoalChange(ME.goals,before,keyOf(0)); }
      saveMe({goals:ME.goals}); render(); break; }
    case 'install': if (installEvt){ installEvt.prompt(); await installEvt.userChoice.catch(()=>{}); installEvt=null; render(); } break;
    case 'calkind': calKind=ds.v; render(); break;
    case 'sched': track(d=>{ const g=goalsFor(sel), s=d.sleep||{}; if (s.bed===g.bed&&s.wake===g.wake) delete d.sleep; else d.sleep={h:g.sleep,bed:g.bed,wake:g.wake}; }); break;
    case 'sleepclear': track(d=>{ delete d.sleep; }); break;
    case 'walk': track(d=>moveSet(d,'walk',(d.move&&d.move.walk)===+ds.v?0:+ds.v)); break;
    case 'walkstep': track(d=>moveSet(d,'walk',Math.max(0,Math.min(600,((d.move&&d.move.walk)||0)+(+ds.d))))); break;
    case 'otherstep': track(d=>moveSet(d,'other',Math.max(0,Math.min(600,((d.move&&d.move.other)||0)+(+ds.d))))); break;
    case 'lift': track(d=>moveSet(d,'lift',!(d.move&&d.move.lift))); break;
    case 'avatar': avatarSheet(); break;
    case 'setav': saveMe({avatar:ds.id}); document.querySelectorAll('.av-grid button').forEach(b=>b.classList.toggle('on',b===el)); renderHud(); renderTabs(); if (tab==='me') $('view').innerHTML=vMe(); toast(ds.id, `You’re ${F[ds.id].name.toLowerCase()} now.`); break;
    case 'rename': renameSheet(); break;
    case 'renamesaved': renameSavedSheet(+ds.i); break;
    case 'savesavedname': { const i=+ds.i, x=SAVED[i], v=$('savedNameInput').value.trim().slice(0,60); if (!v){ $('savedNameInput').focus(); break; }
      if (v!==x.name){ const r=await api('/saved/'+x.id,{method:'PATCH',body:{name:v}}); x.name=r.name; toast('star',`Renamed to ${r.name}.`); } closeSheet(); break; }
    case 'newfood': openFoodEditor({name:(ds.name||'').replace(/^./,c=>c.toUpperCase()), g:'treat', serv:'1 serving', kcal:'', p:'', c:'', f:'', icon:'dish:oO'}, B?'builder':'me'); break;
    case 'editfood': { const d=MINE.find(x=>x.id===+ds.id); openFoodEditor({...d}, 'me'); break; }
    case 'delfood': { const d=MINE.find(x=>x.id===+ds.id); await api('/foods/'+d.id,{method:'DELETE',body:{}}); MINE=MINE.filter(x=>x!==d); toast('star',`Deleted ${d.name}.`); render(); break; }
    case 'fg': EDIT.g=ds.g; readEditor(); renderFoodEditor(); break;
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
    case 'savenut': { const it=curMeal().items[B.sel], v=readNut(); if (v) { it.nv=v; saveDay(sel); } openBuilder(B.slot,true); renderHud(); break; }
    case 'resetnut': { delete curMeal().items[B.sel].nv; saveDay(sel); openBuilder(B.slot,true); renderHud(); break; }
    case 'nutback': openBuilder(B.slot,true); break;
    case 'savename': { const v=$('nameInput').value.trim(); if (v){ saveMe({name:v.slice(0,40)}); } closeSheet(); break; }
    case 'logout': await api('/logout',{method:'POST',body:{}}); ME=null; DAYS={}; SAVED=[]; FEED=null; closeSheetIfOpen(); authMode='login'; showAuth(); break;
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
    <label class="field">Serving<input id="eServ" maxlength="30" value="${esc(e.serv||'')}" placeholder="1 serving"></label>
    <div class="share-btns">${numField('eKcal','Calories',e.kcal)}${numField('eP','Protein (g)',e.p)}${numField('eC','Carbs (g)',e.c)}${numField('eF','Fat (g)',e.f)}</div>
    <div class="auth-err" id="eErr" role="alert"></div>
    <button class="big-btn" data-act="savefood">${e.id?'Save food':EDIT_FROM==='builder'?'Save and add':'Save food'}</button></div>`, true);
}
function readEditor(){ if (!$('eName')) return; Object.assign(EDIT,{name:$('eName').value.trim(), serv:$('eServ').value.trim(), kcal:$('eKcal').value, p:$('eP').value, c:$('eC').value, f:$('eF').value}); }
async function saveFoodEditor(){
  readEditor(); const e=EDIT;
  if (!e.name){ $('eErr').textContent='Give the food a name.'; return; }
  const body={name:e.name, g:e.g, serv:e.serv||'1 serving', kcal:+e.kcal||0, p:+e.p||0, c:+e.c||0, f:+e.f||0, icon:e.icon};
  const r = e.id ? await api('/foods/'+e.id,{method:'PUT',body}) : await api('/foods',{method:'POST',body});
  const d=r.food; MINE=[d, ...MINE.filter(x=>x.id!==d.id)]; const id=registerMine(d);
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
  const it=curMeal().items[B.sel], f=F[it.id], v=it.nv||f;
  openSheet(`<div class="s-head"><h2>${esc(itemName(it))}</h2><button class="chip soft" data-act="nutback">Back</button></div><div class="s-body">
    <p class="sub" style="margin:0">Per ${esc(f.serv)}. This changes it for this meal only.${f.custom?' To change it everywhere, edit the food under My foods.':''}</p>
    <div class="share-btns">${numField('nKcal','Calories',Math.round(v.kcal))}${numField('nP','Protein (g)',v.p)}${numField('nC','Carbs (g)',v.c)}${numField('nF','Fat (g)',v.f)}</div>
    <button class="big-btn" data-act="savenut">Save</button>${it.nv?`<button class="linkbtn" data-act="resetnut">Use the standard values</button>`:''}</div>`);
}
function readNut(){ const g=id=>Math.max(0,Math.min(5000,+$(id).value||0)); return {kcal:g('nKcal'), p:g('nP'), c:g('nC'), f:g('nF')}; }

/* A friend's meal: take any one food, or keep it in My foods with its nutrition and icon. */
function perServing(it){ const n=nut([{...it, q:1}]); return {kcal:Math.round(n.kcal), p:Math.round(n.p*10)/10, c:Math.round(n.c*10)/10, f:Math.round(n.f*10)/10}; }
function iconOfItem(it){ const f=F[it.id]; if (f.form==='bowl') return 'mound:'+f.col; return resolve(it).sid; }
async function saveToMine(it){
  const f=F[it.id], name=itemName(it).slice(0,40);
  if (MINE.some(d=>d.name.toLowerCase()===name.toLowerCase())) { toast('star', `${name} is already in My foods.`); return; }
  const r=await api('/foods',{method:'POST',body:{name, g:f.g, serv:f.serv, ...perServing(it), icon:iconOfItem(it)}});
  MINE=[r.food, ...MINE]; registerMine(r.food); toast('star', `Saved ${name} to My foods.`);
}
function mealFoodsSheet(idx){
  const p=FEED.items[idx], m=p.m;
  const row=(it,i,host)=>{ const n=perServing(it); const kept=MINE.some(d=>d.name.toLowerCase()===itemName(it).toLowerCase());
    return `<div class="saved"><span class="plbox" style="width:36px">${ico(it.id,it.tf)}</span><div><b>${esc(itemName(it))}</b><small>${host?`on ${esc(itemName(host).toLowerCase())} · `:''}${fmt(n.kcal)} cal · ${n.p}g P · ${n.c}g C · ${n.f}g F per ${esc(F[it.id].serv)}</small></div>
      <button class="chip soft" data-act="takefood" data-p="${idx}" data-k="${i}">Add</button><button class="chip ${kept?'soft':''}" data-act="keepfood" data-p="${idx}" data-k="${i}" ${kept?'disabled':''}>${kept?'Saved':'Save'}</button></div>`; };
  let rows=''; m.items.forEach((it,i)=>{ if (hostOf(m,it)) return; rows+=row(it,i); kidsOf(m,it).forEach(o=>{ rows+=row(o.it,o.i,it); }); });
  openSheet(`<div class="s-head"><h2>${esc(p.name)}’s ${SL[p.slot].toLowerCase()}</h2><button class="chip soft" data-act="close">Close</button></div><div class="s-body">
    <div class="plbox" style="width:100%;max-width:300px;justify-self:center;aspect-ratio:auto">${mealURL(m)&&`<img class="px" src="${mealURL(m).url}" data-w="${mealURL(m).W}" data-h="${mealURL(m).H}" data-k="3" style="width:calc(${mealURL(m).W} * var(--t3));height:calc(${mealURL(m).H} * var(--t3))" alt="">`}</div>
    <p class="sub" style="margin:0">Add one food to your day, or save it to My foods to reuse it later.</p>
    <div class="rowcard">${rows}</div></div>`, true);
}

function renameSavedSheet(i){
  const x=SAVED[i];
  openSheet(`<div class="s-head"><h2>Rename meal</h2><button class="chip soft" data-act="close">Cancel</button></div><div class="s-body">
    <label class="field">Name<input id="savedNameInput" maxlength="60" value="${esc(x.name)}"></label><button class="big-btn" data-act="savesavedname" data-i="${i}">Save</button></div>`);
  setTimeout(()=>{ const n=$('savedNameInput'); n.focus(); n.select(); n.addEventListener('keydown', e=>{ if (e.key==='Enter'){ e.preventDefault(); document.querySelector('[data-act="savesavedname"]').click(); } }); },50);
}
function renameSheet(){
  openSheet(`<div class="s-head"><h2>Your name</h2><button class="chip soft" data-act="close">Cancel</button></div><div class="s-body">
    <label class="field">Name<input id="nameInput" maxlength="40" value="${esc(ME.name)}"></label><button class="big-btn" data-act="savename">Save</button></div>`);
  setTimeout(()=>$('nameInput').focus(),50);
}
$('scrim').addEventListener('click', closeSheet);
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('sheet').hidden) closeSheet(); });

/* Swipe a meal card right to check it off */
let sw=null;
$('view').addEventListener('pointerdown', e=>{ const m=e.target.closest('.meal:not(.empty)'); if(!m) return; sw={m,x:e.clientX,y:e.clientY}; });
$('view').addEventListener('pointermove', e=>{ if(!sw) return; const dx=e.clientX-sw.x; if (dx>0 && Math.abs(e.clientY-sw.y)<30) sw.m.style.transform=`translateX(${Math.min(dx,90)}px)`; });
$('view').addEventListener('pointerup', e=>{ if(!sw) return; const dx=e.clientX-sw.x, m=sw.m; m.style.transform=''; sw=null;
  if (dx>70){ m.dataset.swiped='1'; if (sel>0){ toast('coffee','That one is still in the future.'); return; } before(); day(sel)[m.dataset.slot].eaten=true; afterChange(); saveDay(sel); render(); } });
$('view').addEventListener('pointercancel', ()=>{ if(sw){ sw.m.style.transform=''; sw=null; } });

/* Days roll over at midnight: refresh if the page stays open overnight. */
let bootKey=keyOf(0);
document.addEventListener('visibilitychange', ()=>{ if (!document.hidden && ME && keyOf(0)!==bootKey){ bootKey=keyOf(0); boot(); } else if (!document.hidden && ME) refresh(); });
/* Coming back to the app picks up changes made elsewhere (another device, or an AI app through /mcp). */
let refreshing=false;
async function refresh(){
  if (refreshing || B || Object.keys(saveTimers).some(k=>saveTimers[k])) return; refreshing=true;
  try {
    const [d,s,f]=await Promise.all([api(`/days?from=${keyOf(-70)}&to=${keyOf(7)}`), api('/saved'), api('/foods'), loadCatalog()]);
    if (B) return;
    MINE=f.foods; MINE.forEach(registerMine); DAYS=d.days; SAVED=s.saved; learnFoods(DAYS); SAVED.forEach(x=>learnFoods(x.m));
    APPS=null; if ($('sheet').hidden) render();
  } catch(e){} finally { refreshing=false; }
}

/* ---------- PWA: install it, and reload when a new version is deployed ---------- */
/* The Worker serves /sw.js with a hash of the app in it, so each deploy gives browsers a new service worker. It takes over at once,
   and we reload the page, but only when nothing is open or unsaved. The first install doesn't reload. */
if ('serviceWorker' in navigator){
  const hadWorker=!!navigator.serviceWorker.controller; let reloading=false;
  const reloadWhenIdle=()=>{ if (reloading) return;
    if (!$('sheet').hidden || B || Object.values(saveTimers).some(Boolean) || meTimer) return void setTimeout(reloadWhenIdle, 2000);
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
