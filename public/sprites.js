/* Play With Food: pixel art and meal drawing. The rules for foods and meals are in shared.js (loaded as Rules), the food catalog is
   loaded from the server by boot.js (window.__CATALOG__) and applied by applyCatalog() at the end of this file. */
const {PAL, TF} = Rules;
/* Sprites. The interface icons and drawing templates are in shared.js; everything else comes with the catalog. */
const SPR = {...Rules.CORE_SPR};
function hexMix(a, b, t){ const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)); const A=p(a),B=p(b); return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join(''); }

const FOODS = [], F = {};
const GROUPS = Rules.GROUPS;
const CATS = [['recent','Recent'],['fruit','Fruit'],['veg','Veg'],['grain','Grains'],['protein','Protein'],['dairy','Dairy'],['topping','Toppings'],['drink','Drinks'],['treat','Treats'],['saved','Saved']];
let STARTER_RECENT = [], AVATAR_CHOICES = [];
const SLOTS = [['breakfast','Breakfast'],['lunch','Lunch'],['dinner','Dinner'],['snacks','Snacks']];
const SL = Object.fromEntries(SLOTS);

/* ---------- Sprite resolution ---------- */
const CUTS = ['chopped','grated','sliced'];
/* The rules that need to look up foods get them from here. */
const RC = { food: id => F[id] };
/* The food an item is: its own saved copy for foods people made themselves, else the catalog. */
const foodOfItem = it => Rules.foodOf(it, RC);
function resolve(it){
  const f=foodOfItem(it); let sid=f.spr||f.id, tf=it.tf;
  /* Loose foods (beans, rice…) sitting in or on something are a lumpy pile; smooth ones stay a mound. */
  if (f.form==='bowl' || !SPR[sid.split(':')[0]]) return {sid:(f.smooth?'mound:':'lumpy:')+f.col, tf:null};
  if (it.tf){
    if (f.v && f.v[it.tf]) { sid=f.v[it.tf]; tf=null; }
    else if (it.tf==='grated') { sid='shreds:'+f.col; tf=null; }
    else if (CUTS.includes(it.tf)) { sid='dice:'+f.col; tf=null; }
    else if (it.tf==='mashed') { sid='mound:'+f.col; tf=null; }
  }
  return {sid, tf};
}
const GC = {};
function grid(sid, tf){
  const key=sid+'|'+(tf||''); if (GC[key]) return GC[key];
  let name=sid, sw=null; if (sid.includes(':')) { [name, sw]=sid.split(':'); }
  const rows=SPR[name].trim().split('\n').map(r=>r.trim());
  const w=Math.max(...rows.map(r=>r.length));
  let g=rows.map(r=>r.padEnd(w,'.').split('').map(c=> sw && c==='1'?sw[0] : sw && c==='2'?(sw[1]||sw[0]) : sw && c==='3'?(sw[2]||sw[1]||sw[0]) : c));
  if (tf && TF[tf] && TF[tf].grill) g=g.map((r,y)=>r.map((c,x)=>(c!=='.'&&c!=='k'&&(x+y)%4===0)?'B':c));
  return GC[key]=to12(g);
}
/* Every sprite is a 12x12 square: trim empty edges, then center. */
function to12(g){
  const rows=g.map((r,y)=>r.some(c=>c!=='.')?y:-1).filter(y=>y>=0), cols=[...Array(g[0].length).keys()].filter(x=>g.some(r=>r[x]!=='.'));
  if (!rows.length) return Array.from({length:12},()=>Array(12).fill('.'));
  const t=g.slice(rows[0],rows[rows.length-1]+1).map(r=>r.slice(cols[0],cols[cols.length-1]+1));
  const h=t.length, w=t[0].length, S=Math.max(12,w,h), top=Math.floor((S-h)/2), left=Math.floor((S-w)/2);
  return Array.from({length:S},(_,y)=>Array.from({length:S},(_,x)=>{ const r=t[y-top]; return r&&r[x-left]!==undefined?r[x-left]:'.'; }));
}
function colorOf(c, tf){ let col=PAL[c]; const t=tf&&TF[tf]&&TF[tf].tint; if (t && c!=='k') col=hexMix(col,t[0],t[1]); return col; }
function drawGrid(ctx, g, tf, ox, oy){ g.forEach((r,y)=>r.forEach((c,x)=>{ if(c==='.') return; ctx.fillStyle=colorOf(c,tf); ctx.fillRect(ox+x,oy+y,1,1); })); }
const hash=(x,y)=>(((x*73856093)^(y*19349663))>>>0);
function drawBowl(ctx, cx, cy, fill){
  for (let oy=-10;oy<=10;oy++) for (let ox=-10;ox<=10;ox++){
    const d=Math.hypot(ox,oy); let c=null;
    if (d<=9.6){ if (d>8.6) c='#4a3428'; else if (d>7.1) c=(oy<-3&&ox<-2)?'#e6f4fd':PAL.u; else if (d>6.3) c=PAL.U;
      else { const h=hash(ox+20,oy+20)%9; c=PAL[h===0?fill[1]:h===1?fill[2]:fill[0]]; } }
    else if (d<=10.4 && oy>2) c='rgba(74,52,40,0.2)';
    if (c){ ctx.fillStyle=c; ctx.fillRect(cx+ox,cy+oy,1,1); }
  }
}
const SC = {};
function iconURL(id, tf, f0){
  const f=f0||F[id], key=(f0&&f0.custom?'cf:'+f0.spr:id)+'|'+(tf||''); if (SC[key]) return SC[key];
  const c=document.createElement('canvas'), x=c.getContext('2d');
  const it={id,tf}; if (f0&&f0.custom) it.cf=Rules.cfOf(f0);
  if (f.form==='bowl'){ c.width=c.height=12; drawShape(x,6,5,5,it); }
  else if (f.holds && !SPR[(f.spr||f.id).split(':')[0]]){ c.width=c.height=12; drawShape(x,6,5,5,it); }
  else { const r=resolve(it), g=grid(r.sid,r.tf); c.width=g[0].length; c.height=g.length; drawGrid(x,g,r.tf,0,0); }
  return SC[key]=c.toDataURL();
}
function sprURL(sid){ const key='s|'+sid; if (SC[key]) return SC[key]; const g=grid(sid), c=document.createElement('canvas'); c.width=g[0].length; c.height=g.length; drawGrid(c.getContext('2d'),g,null,0,0); return SC[key]=c.toDataURL(); }
const spr = (sid, cls='') => `<img class="px ${cls}" src="${sprURL(sid)}" alt="">`;
/* Small interface marks (plus, minus, check, back) are drawn at their own size instead of padded to 12x12,
   so an odd-sized mark can be centered exactly. CSS scales them by whole pixels using --w and --h. */
const MK = {};
function mark(sid){
  const m = MK[sid] || (MK[sid] = (()=>{ const rows=SPR[sid].trim().split('\n').map(r=>r.trim()), w=Math.max(...rows.map(r=>r.length)), c=document.createElement('canvas');
    c.width=w; c.height=rows.length; drawGrid(c.getContext('2d'), rows.map(r=>r.padEnd(w,'.').split('')), null, 0, 0); return {url:c.toDataURL(), w, h:rows.length}; })());
  return `<img class="px mark" src="${m.url}" style="--w:${m.w};--h:${m.h}" alt="">`;
}
const ico = (id, tf, cls='', f) => `<img class="px ${cls}" src="${iconURL(id,tf,f)}" alt="">`;
/* The picture for an item in a meal (custom foods use their own saved icon). */
const icoOf = (it, cls='') => ico(it.id, it.tf, cls, it.cf ? foodOfItem(it) : undefined);

/* ---------- Meal layout: no plate. Containers hold foods (one level deep), everything packs tightly,
   drinks line up in a column, and the whole picture scales up to fill its frame. ---------- */
const isDrink = it => Rules.isDrink(it, RC);
/* The shape a food takes when it holds other foods, or null if it can't hold anything here. */
const canHold = it => Rules.canHold(it, RC);
const kidsOf = (m, it) => it.k==null ? [] : m.items.map((x,i)=>({it:x,i})).filter(o=>o.it.in===it.k);
const hostOf = Rules.hostOf, release = Rules.release;
/* Adds a food to a meal (or servings to the same item already there) and returns its index. */
function addFood(m, id, q=1, tf=null, label, into=null, cf){
  const it=Rules.addItem(m, {id, q, tf, label, into, cf}, RC); return m.items.indexOf(it);
}
function describe(m){
  return m.items.filter(it=>!hostOf(m,it)).map(it=>{ const ks=kidsOf(m,it).map(o=>itemName(o.it).toLowerCase());
    return (it.q!==1?qLabel(it.q)+' ':'')+itemName(it).toLowerCase()+(ks.length?' with '+ks.join(' & '):''); });
}

/* Containers are drawn in code so they can grow to fit what they hold. */
const SHAPES = {
  bowl:     f=>({bands:['k','u','U'], fill:f.fill, hl:'#e6f4fd'}),
  slice:    f=>({square:1, bands:['k',f.hb||'T',f.hb||'T'], fill:f.hf||['t','t','c']}),
  bun:      f=>({bands:['k',f.hb||'T'], fill:f.hf||['t','T','c']}),
  tortilla: f=>({wob:.04, bands:['k',f.hb||'t'], fill:f.hf||['c','T','c']}),
  pizza:    f=>({bands:['k','T','T'], fill:['y','r','y']}),
  pancake:  f=>({wob:.03, bands:['k','O','T'], fill:['t','c','t']}),
  waffle:   f=>({square:1, bands:['k','T'], fill:['t','t','t'], grid:1}),
  bagel:    f=>({bands:['k','T'], fill:['T','t','c'], hole:.22}),
  spud:     f=>({ell:.78, wob:.04, bands:['k',f.id==='sweet_potato'?'O':'T'], fill:f.id==='sweet_potato'?['o','O','s']:['t','T','c']}),
  mash:     f=>({wob:.1, bands:['k','W'], fill:['c','w','c']}),
  blob:     f=>({wob:.1, bands:['k','Y'], fill:['y','c','y']}),
  fried:    f=>({wob:.1, bands:['k','W'], fill:['w','w','W'], yolk:1})
};
function drawShape(ctx, cx, cy, R, it){
  const f=foodOfItem(it), sh=SHAPES[canHold(it)](f), tf=(f.id==='egg'||f.id==='potato')?null:it.tf;
  if (R<=7 && sh.bands.length>2) sh.bands=sh.bands.slice(0,2); /* small icons: a thin rim so the food shows */
  const inside=(ox,oy)=>{
    if (sh.square){ const a=Math.abs(ox), b=Math.abs(oy); return a<=R && b<=R*.9 && a+b<=R*1.7; }
    const th=Math.atan2(oy,ox), rr=R*(1+(sh.wob||0)*(Math.sin(5*th)+.6*Math.cos(3*th))), d=Math.hypot(ox, oy/(sh.ell||1));
    return d<=rr+.3 && !(sh.hole && Math.hypot(ox,oy)<R*sh.hole); };
  const yr=Math.max(2,R*.35), yx=-R*.25, yy=-R*.2;
  for (let oy=-R-2;oy<=R+3;oy++) for (let ox=-R-2;ox<=R+2;ox++){
    let col=null;
    if (!inside(ox,oy)){ if (oy>0 && inside(ox,oy-2) && !(sh.hole && Math.hypot(ox,oy)<R*sh.hole+1)) col='rgba(74,52,40,0.18)'; }
    else {
      let e=0; while (e<sh.bands.length && [[1,0],[-1,0],[0,1],[0,-1]].every(([a,b])=>inside(ox+a*(e+1),oy+b*(e+1)))) e++;
      let c; if (e<sh.bands.length) c=sh.bands[e];
      else if (sh.grid) c=((ox+40)%3===0||(oy+40)%3===0)?'T':'t';
      else { const h=hash(ox+40,oy+40)%7; c=h===0?sh.fill[1]:h===1?sh.fill[2]:sh.fill[0]; }
      col=colorOf(c,tf);
      if (sh.hl && e>=1 && e<sh.bands.length-1 && oy<-R*.3 && ox<-R*.2) col=sh.hl;
      if (sh.yolk){ const d=Math.hypot(ox-yx,oy-yy); if (d<=yr) col = d>yr-1?PAL.k: (ox-yx<-yr*.3&&oy-yy<-yr*.3)?PAL.c:PAL.y; }
    }
    if (col){ ctx.fillStyle=col; ctx.fillRect(cx+ox,cy+oy,1,1); }
  }
  return sh.bands.length;
}
/* Every leaf food gets the same 12x12 square (on a 13px grid), so all of them are the same size and equally easy to tap.
   A container's size and arrangement depend only on how many foods it holds. */
const CELL=13, MAX_KIDS=7, MAX_LEAVES=12, MAX_DRINKS=6;
const HOST_SIZE=[13,22,32,34,36,40,42,46];
const HOST_SLOTS=[[],[[0,0]],[[-7,0],[7,0]],[[0,-6],[-7,5],[7,5]],[[-7,-7],[7,-7],[-7,7],[7,7]],
  [[0,0],[-9,-8],[9,-8],[-9,8],[9,8]],[[-12,-6],[0,-6],[12,-6],[-12,6],[0,6],[12,6]],
  [[0,0],[12,0],[6,10],[-6,10],[-12,0],[-6,-10],[6,-10]]];
function drawLeaf(ctx, o, x, y, boxes){
  const f=foodOfItem(o.it);
  if (canHold(o.it) && (f.form==='bowl' || !SPR[(f.spr||f.id).split(':')[0]])){ drawShape(ctx, x+6, y+6, 6, o.it); boxes.push({i:o.i,x,y,w:CELL,h:CELL}); return; }
  const r=resolve(o.it), g=grid(r.sid,r.tf), w=g[0].length, h=g.length, two=o.it.q>1;
  const bx=x+Math.floor((CELL-w)/2), by=y+Math.floor((CELL-h)/2);
  if (two) drawGrid(ctx,g,r.tf,bx-1,by-2);
  drawGrid(ctx,g,r.tf,bx+(two?1:0),by+(two?1:0));
  boxes.push({i:o.i,x,y,w:CELL,h:CELL});
}
function drawHost(ctx, m, o, x, y, boxes){
  const kids=kidsOf(m,o.it).slice(0,MAX_KIDS), S=HOST_SIZE[kids.length], cx=x+Math.floor(S/2), cy=y+Math.floor(S/2);
  drawShape(ctx, cx, cy, Math.floor(S/2)-1, o.it); boxes.push({i:o.i,x,y,w:S,h:S});
  HOST_SLOTS[kids.length].forEach(([dx,dy],j)=>drawLeaf(ctx,kids[j],cx+dx-6,cy+dy-6,boxes));
}
/* Layout: containers with food on them in a row, then a grid of single foods, then a column of drinks. */
function layoutMeal(m){
  const all=m.items.map((it,i)=>({it,i}));
  const top=all.filter(o=>!isDrink(o.it) && !hostOf(m,o.it));
  const hosts=top.filter(o=>canHold(o.it) && kidsOf(m,o.it).length).sort((a,b)=>kidsOf(m,b.it).length-kidsOf(m,a.it).length);
  const leaves=top.filter(o=>!hosts.includes(o)).slice(0,MAX_LEAVES), drinks=all.filter(o=>isDrink(o.it)).slice(0,MAX_DRINKS);
  const sizes=hosts.map(o=>HOST_SIZE[Math.min(MAX_KIDS,kidsOf(m,o.it).length)]);
  const hostH=Math.max(0,...sizes);
  const rows = hostH ? Math.max(1,Math.floor(hostH/CELL)) : (leaves.length+drinks.length<=4 ? 1 : 2);
  const Hc = Math.max(hostH, Math.min(rows, Math.max(leaves.length, drinks.length, 1))*CELL);
  const out=[]; let x=2;
  hosts.forEach((o,j)=>{ out.push({o,x,y:2+Math.floor((Hc-sizes[j])/2),host:true}); x+=sizes[j]+2; });
  const place=(list)=>{ if (!list.length) return; const r=Math.min(rows,list.length), cols=Math.ceil(list.length/r), y0=2+Math.floor((Hc-r*CELL)/2);
    list.forEach((o,j)=>out.push({o,x:x+Math.floor(j/r)*CELL,y:y0+(j%r)*CELL,host:!!canHold(o.it)})); x+=cols*CELL+2; };
  place(leaves); const dx0=x; if (drinks.length) x+=2; const dstart=out.length; place(drinks);
  if (!out.length) return {W:28,H:28,items:[],empty:true};
  return {W:x+2, H:Hc+6, items:out};
}
function drawMeal(ctx, m, opt={}){
  const L=opt.layout||layoutMeal(m), boxes=[];
  ctx.clearRect(0,0,L.W,L.H);
  if (L.empty){ ctx.fillStyle='rgba(74,52,40,0.25)'; for (let a=0;a<64;a+=2){ const t=a/64*Math.PI*2; ctx.fillRect(Math.round(14+Math.cos(t)*11),Math.round(14+Math.sin(t)*11),1,1); } }
  L.items.forEach(({o,x,y,host})=> host ? drawHost(ctx,m,o,x,y,boxes) : drawLeaf(ctx,o,x,y,boxes));
  if (opt.sel!=null){ const bs=boxes.filter(b=>b.i===opt.sel); if (bs.length){
    const b=bs[0], x0=b.x-1, y0=b.y-1, x1=b.x+b.w, y1=b.y+b.h;
    ctx.fillStyle='#ec5f7a'; for(let x=x0;x<=x1;x+=2){ ctx.fillRect(x,y0,1,1); ctx.fillRect(x,y1,1,1); } for(let y=y0;y<=y1;y+=2){ ctx.fillRect(x0,y,1,1); ctx.fillRect(x1,y,1,1); } } }
  return boxes;
}
function mealCanvas(m, opt={}, cv){ const L=layoutMeal(m); cv=cv||document.createElement('canvas'); cv.width=L.W; cv.height=L.H; const boxes=drawMeal(cv.getContext('2d'), m, {...opt, layout:L}); return {cv, boxes}; }
const PC = {};
function mealURL(m){ const key=JSON.stringify(m.items); if (PC[key]) return PC[key]; const c=mealCanvas(m).cv; return PC[key]={url:c.toDataURL(),W:c.width,H:c.height}; }
/* Meal pictures: fixed pixel scale k; they only shrink when they would not fit their box. */
const plate = (m, cls='pl', k=2) => { const r=mealURL(m); return `<span class="plbox ${cls}"><img class="px" src="${r.url}" data-w="${r.W}" data-h="${r.H}" data-k="${k}" style="width:calc(${r.W} * var(--t${k}));height:calc(${r.H} * var(--t${k}))" alt=""></span>`; };

/* ---------- Nutrition ---------- */
const itemName = it => Rules.itemName(it, RC);
const nut = items => Rules.nutOf(items, RC);
const fmt = n => Math.round(n).toLocaleString('en-US');
const qLabel = q => esc((q===.5?'½':q%1? Math.floor(q)+'½' : q)+'×');
const esc = s => String(s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function pipsHTML(gs, eatenGs){ return GROUPS.map(g=>{ const e=(eatenGs||gs)[g.k]||0, a=gs[g.k]||0; let p=''; for(let i=0;i<g.t;i++) p+=`<i class="${e>=i+.5?'on':a>=i+.5?'plan':''}"></i>`; return `<div class="grp" title="${g.l}: ${Math.round(e*10)/10} of ${g.t} servings">${spr(g.icon)}<div class="pips">${p}</div></div>`; }).join(''); }

/* ---------- Icon library (for foods people create) ---------- */
const ICON_DISHES = Rules.ICON_DISHES;
const ICON_SHAPES = ['fruit','pear','cluster','cherries','wedge','pepper','onion','mushroom:bcT','coin','stalk','leaf','croissant','cracker','pretzel','bacon','sausage','fillet','shrimp','dollop','bottle','seeds','pat','dice','mound','lumpy','spread','glass','mug','can','bar','cake','donut','chips','cone','soup','dish','jar','skewer','muffin'];
const ICON_COLORS = ['rR','oO','yY','lG','gG','uU','mB','pP','sO','tT','bB','wW','cy','BB'];
function iconSpec(shape, color){ const [n,p]=shape.split(':'); return p ? n+':'+(color||p) : (/[123]/.test(SPR[n]) ? n+':'+(color||'tT') : n); }
function iconURLSpec(spec){ const key='i|'+spec; if (SC[key]) return SC[key]; const g=grid(spec), c=document.createElement('canvas'); c.width=g[0].length; c.height=g.length; drawGrid(c.getContext('2d'),g,null,0,0); return SC[key]=c.toDataURL(); }
const LIB_FOOD_ICONS = [];
const BUILTIN_SPR = new Set(Object.keys(Rules.CORE_SPR));

/* The catalog: foods in their order, and the sprites that are not built into the app. Hidden foods leave the lists but stay in F,
   so meals that already have them still draw. Called with the catalog the server sent (also again when it changes). */
function applyCatalog(cat){
  if (!cat) return;
  for (const n in SPR) if (!BUILTIN_SPR.has(n)) delete SPR[n];
  for (const [n,g] of Object.entries(cat.sprites||{})) SPR[n]=g;
  for (const k in F) delete F[k];
  FOODS.length=0;
  for (const d of cat.foods||[]){
    const food={tf:[],form:'piece',col:'tT',gs:{},...d}; F[food.id]=food;
    if (!food.hidden) FOODS.push(food);
  }
  F.mystery={...Rules.MYSTERY}; FOODS.push(F.mystery);
  const ranked=key=>FOODS.filter(f=>f[key]).sort((a,b)=>a[key]-b[key]).map(f=>f.id);
  STARTER_RECENT=ranked('starter'); AVATAR_CHOICES=ranked('avatar');
  for (const k in GC) delete GC[k]; for (const k in SC) delete SC[k]; for (const k in PC) delete PC[k];
  LIB_FOOD_ICONS.length=0;
  LIB_FOOD_ICONS.push(...new Set(FOODS.filter(f=>f.id!=='mystery' && f.form!=='bowl' && SPR[(f.spr||f.id).split(':')[0]]).map(f=>f.spr||f.id)));
  for (const n in SPR) if (!BUILTIN_SPR.has(n) && !LIB_FOOD_ICONS.some(x=>x.split(':')[0]===n) && !ICON_SHAPES.includes(n)) LIB_FOOD_ICONS.push(/[123]/.test(SPR[n])?n+':tT':n);
}
applyCatalog(window.__CATALOG__);
