// Rules shared by the app and the Worker. The browser loads this as a module (see boot.js) and the Worker imports it, so every rule
// is written once. It has no access to globals: the foods a rule needs come in through `ctx` ({ food(id) } returns a food or undefined).

export const SLOTS = ['breakfast', 'lunch', 'dinner', 'snacks'];
export const SLOT_LABELS = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snacks: 'Snacks' };
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const MAX_ITEMS = 40, MAX_SERVINGS = 100;

/* Colors for pixel art, and preparations (how a food was cooked or cut: its label, look, and any calories it adds). */
export const PAL = {"k":"#4a3428","r":"#ec5a5a","R":"#b83c46","o":"#f59a3c","O":"#d1702a","y":"#f8d65a","Y":"#d6a53a","g":"#78c850","G":"#3f8f45","l":"#b8e07c","b":"#a66a3f","B":"#6e4228","w":"#fffaf0","W":"#e3dbcc","p":"#f6a7bb","P":"#de7d98","t":"#ecc58e","T":"#c9935a","u":"#86c3ea","U":"#5a97c6","m":"#8b62c9","s":"#f4876a","c":"#fff0c4"};
export const TF = {"chopped": {"l": "Chopped"}, "sliced": {"l": "Sliced"}, "grated": {"l": "Grated"}, "mashed": {"l": "Mashed"}, "grilled": {"l": "Grilled", "grill": 1, "tint": ["#6e4228", 0.12]}, "fried": {"l": "Fried", "tint": ["#e09a3a", 0.38], "add": {"kcal": 45, "f": 5}}, "roasted": {"l": "Roasted", "tint": ["#a8662e", 0.28], "add": {"kcal": 40, "f": 4.5}}, "steamed": {"l": "Steamed", "tint": ["#ffffff", 0.18]}, "boiled": {"l": "Boiled", "tint": ["#ffffff", 0.14]}, "toasted": {"l": "Toasted", "tint": ["#a0602e", 0.3]}, "scrambled": {"l": "Scrambled", "add": {"kcal": 20, "f": 2}}};
/* Icons offered when someone makes their own food. */
export const ICON_DISHES = ["sandwich","burger","soup:oO","burrito:c","taco:y","sushi","dumplings","takeout","dish:oO","hotdog","skewer:rb","jar:tT","bar:tT","muffin:tum","cake:tpw","pat:tT"];
/* The shapes a food can take when it holds other foods (drawn by the app). */
export const HOLD_SHAPES = ['bowl', 'slice', 'bun', 'tortilla', 'pizza', 'pancake', 'waffle', 'bagel', 'spud', 'mash', 'blob', 'fried'];
export const GROUPS = [
  { k: 'fruit', l: 'Fruit', icon: 'apple', t: 2 }, { k: 'veg', l: 'Veg', icon: 'broccoli', t: 3 }, { k: 'grain', l: 'Grain', icon: 'bread:cT', t: 6 },
  { k: 'protein', l: 'Protein', icon: 'chicken', t: 5 }, { k: 'dairy', l: 'Dairy', icon: 'cheese_slice', t: 3 },
];
export const FOOD_GROUPS = ['fruit', 'veg', 'grain', 'protein', 'dairy', 'topping', 'drink', 'treat'];
export const GS_FOR = { fruit: { fruit: 1 }, veg: { veg: 1 }, grain: { grain: 1 }, protein: { protein: 1 }, dairy: { dairy: 1 } };
/* The food that stands in for ones that can't be found. */
export const MYSTERY = { id: 'mystery', name: 'Mystery food', g: 'treat', serv: '1 serving', kcal: 150, p: 5, f: 5, c: 20, gs: {}, tf: [], form: 'piece', col: 'tT' };
/* Sprites that stay in code: interface icons, the mystery food and the drawing templates that resolve() names. Everything else is in the catalog. */
export const CORE_SPR = {
  star: `
.....kk.....
....kwyk....
....kyyk....
...kyyyyk...
kkkkyyyykkkk
kywyyyyyyyYk
.kyyyyyyyYk.
..kyyyyyYk..
..kyyyyyYk..
.kyyYkkyYYk.
.kyYk..kYYk.
.kkk....kkk.`,
  moon: `
...kkkk.....
..kyyyyk....
.kywyyyk....
kywyyykk....
kywyyk......
kyyyyk......
kyyyyk......
kyyyyYk...k.
.kyyyYYkkkk.
.kyyyYYYYYk.
..kyyYYYYk..
...kkkkkk...`,
  shoe: `
.kkkk.......
kRrrrk......
kRrrrk......
kRrrrkkk....
kRrrrwrrkk..
kRrrrrwrrrkk
kRrrrrrrrrrk
kkkkkkkkkkkk
kwwwwwwwwwwk
kWWWWWWWWWWk
.kkkkkkkkkk.`,
  plus: `
..k..
..k..
kkkkk
..k..
..k..`,
  minus: `
kkkkk`,
  search: `
..kkkk......
.kuuuuk.....
kuwwuuUk....
kuwuuuUk....
kuuuuuUk....
kuuuUUUk....
.kUUUUkk....
..kkkkbBk...
......kbBk..
.......kbBk.
........kbBk
.........kk.`,
  check: `
....k
...k.
k.k..
.k...`,
  back: `
..k..
.k...
kkkkk
.k...
..k..`,
  mystery: `
.....kk.....
....kWWk....
..kkkkkkkk..
.kwwwwwwWWk.
kwwwwwwwwWWk
kwcwwwwwwWWk
kwcwwwwwwWWk
kkkkkkkkkkkk
kWWWWWWWWWWk
.kkkkkkkkkk.`,
  dice: `
.kkk...kkk.
k112k.k112k
k122k.k122k
.kkkkkk.kk.
...k112k...
.kkk122kkk.
k112kkk112k
k122k.k122k
.kkk...kkk.`,
  lumpy: `
...kk.kkk...
..k1wk1w1k..
.kk12k212kk.
k1w1kk1k1w1k
k1221w12k12k
k2k1122k1w2k
.k12k2k2122k
..kkkkkkkkk.`,
  mound: `
....kkkk....
..kk1111kk..
.k11w11111k.
k1111111112k
k1111111222k
.kk222222kk.
...kkkkkk...`,
  shreds: `
.......kk...
..kk..k1k.k.
.k11kk12kk1k
..kk21kk112k
.kk1k122kkk.
k112kk1k21k.
.kk.k21kk12k
..kk12k.kkk.
.k1122kk....
..kkkk......`
};

export class RuleError extends Error {}
export const cleanText = (s, max) => String(s ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, max);
const isInt = (v) => Number.isInteger(v);

/* ---------- Dates ---------- */
export const addDays = (date, n) => new Date(Date.parse(date + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const validDate = (s) => typeof s === 'string' && DATE_RE.test(s) && !Number.isNaN(Date.parse(s + 'T12:00:00Z'));

/* ---------- Goals ----------
   Times are minutes after midnight. The sleep goal is a bedtime and a wake-up time; goals.sleep (hours) follows from them.
   Changing the bedtime, wake-up time or exercise goal must not rewrite past days, so each change is recorded as
   goals.hist = [{from, bed, wake, move}, ...] (oldest first, the first with from '0000-00-00'). A day is judged by the entry in force on its date. */
export const DEFAULT_GOALS = { kcal: 2000, p: 100, bed: 23 * 60, wake: 7 * 60, move: 30 };
export const sleepHours = (bed, wake) => ((wake - bed + 1440) % 1440) / 60;
export const normGoals = (g) => { const o = { ...DEFAULT_GOALS, ...(g || {}) }; if (o.bed == null) o.bed = DEFAULT_GOALS.bed; if (o.wake == null) o.wake = DEFAULT_GOALS.wake; if (!o.move) o.move = DEFAULT_GOALS.move; o.sleep = sleepHours(o.bed, o.wake); return o; };
const NO_DATE = '0000-00-00';
export function recordGoalChange(goals, before, from) {
  let h = (goals.hist || []).filter((e) => e.from !== from);
  if (!h.length) h.push({ from: NO_DATE, bed: before.bed, wake: before.wake, move: before.move });
  h.push({ from, bed: goals.bed, wake: goals.wake, move: goals.move });
  h.sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0));
  if (h.length > 40) { h = h.slice(-40); h[0] = { ...h[0], from: NO_DATE }; }
  goals.hist = h;
}
export function goalsAt(g, date) {
  let e = null;
  for (const x of (g && g.hist) || []) { if (x.from <= date) e = x; else break; }
  return normGoals(e ? { ...g, bed: e.bed, wake: e.wake, move: e.move } : g);
}
export const carbGoal = (g) => g.c || Math.round((g.kcal || DEFAULT_GOALS.kcal) * 0.5 / 4);
export const fatGoal = (g) => g.f || Math.round((g.kcal || DEFAULT_GOALS.kcal) * 0.3 / 9);
/* Applies goal changes in place, ignoring anything out of range. `from` is the local date the change is made, for the history. */
export function applyGoals(goals, g, from) {
  if (!g || typeof g !== 'object') return goals;
  const before = { bed: goals.bed ?? DEFAULT_GOALS.bed, wake: goals.wake ?? DEFAULT_GOALS.wake, move: goals.move ?? DEFAULT_GOALS.move };
  const k = Number(g.kcal), p = Number(g.p), bed = Number(g.bed), wake = Number(g.wake), m = Number(g.move), c = Number(g.c), f = Number(g.f);
  if (k >= 1000 && k <= 6000) goals.kcal = Math.round(k);
  if (p >= 20 && p <= 400) goals.p = Math.round(p);
  // Carbs and fat goals are optional: without them the app uses half and a third of the calories. null clears them.
  if (g.c === null) delete goals.c; else if (c >= 20 && c <= 900) goals.c = Math.round(c);
  if (g.f === null) delete goals.f; else if (f >= 10 && f <= 400) goals.f = Math.round(f);
  if (g.bed != null && bed >= 0 && bed < 1440) goals.bed = Math.round(bed / 5) * 5 % 1440;
  if (g.wake != null && wake >= 0 && wake < 1440) goals.wake = Math.round(wake / 5) * 5 % 1440;
  if (m >= 5 && m <= 300) goals.move = Math.round(m / 5) * 5;
  goals.sleep = sleepHours(goals.bed ?? DEFAULT_GOALS.bed, goals.wake ?? DEFAULT_GOALS.wake);
  if (from && DATE_RE.test(from) && ((goals.bed ?? before.bed) !== before.bed || (goals.wake ?? before.wake) !== before.wake || (goals.move ?? before.move) !== before.move)) {
    goals.bed ??= before.bed; goals.wake ??= before.wake; goals.move ??= before.move;
    recordGoalChange(goals, before, from);
  }
  return goals;
}

/* ---------- Sleep and exercise ----------
   A day can carry  sleep: {h, bed, wake}  (hours slept the night before; bed and wake are minutes after midnight, h follows from them;
   entries made by hours alone have no bed or wake)  and  move: {walk, other, what, lift, ex}: walking minutes, other minutes with an
   optional name, and ex, minutes of other kinds of exercise by kind ({run: 20, weights: 30}). Strength is one of those kinds
   (weights). lift is the older "did a strength workout" flag: days that have it still count as done, but new entries log minutes. */
/* Kinds of exercise: [id, label, MET]. walk and other sit at the top of move (older days have them); the rest go in move.ex.
   MET is how many times resting energy the activity burns (Compendium of Physical Activities, middling effort). */
export const EXERCISES = [['walk', 'Walk', 3.5], ['run', 'Run', 9], ['bike', 'Bike', 7], ['swim', 'Swim', 7], ['hike', 'Hike', 6], ['weights', 'Strength', 5],
  ['yoga', 'Yoga', 3], ['dance', 'Dance', 5], ['sports', 'Sports', 7], ['cardio', 'Cardio machine', 7], ['chores', 'Yard or housework', 3.5], ['other', 'Other', 4]];
export const EX_KEYS = EXERCISES.map((e) => e[0]).filter((k) => k !== 'walk' && k !== 'other');
const MET = Object.fromEntries(EXERCISES.map((e) => [e[0], e[2]]));
/* Minutes of each kind of exercise in a move entry, as [[kind, minutes], ...]. */
export function exerciseList(mv) {
  if (!mv) return [];
  const o = [];
  if (mv.walk) o.push(['walk', mv.walk]);
  for (const k of EX_KEYS) if (mv.ex && mv.ex[k]) o.push([k, mv.ex[k]]);
  if (mv.other) o.push(['other', mv.other]);
  return o;
}
/* Calories exercise burns above resting (so they can come off what was eaten): (MET − 1) × kg × hours. A strength workout logged
   without minutes counts as 30 minutes of weights. kg defaults to 70 when the person hasn't given their weight. */
export function burnOf(mv, kg) {
  if (!mv) return 0;
  const w = kg > 0 ? kg : 70, list = exerciseList(mv);
  if (mv.lift && !(mv.ex && mv.ex.weights)) list.push(['weights', 30]);
  return Math.round(list.reduce((t, [k, min]) => t + (MET[k] - 1) * w * min / 60, 0));
}
const mins = (v) => { const n = Math.round(Number(v)); return n > 0 ? Math.min(n, 600) : 0; };
export function cleanSleep(s) {
  if (!s || typeof s !== 'object') return null;
  const t = (v) => (v != null && Number.isInteger(+v) && +v >= 0 && +v < 1440 ? +v : null), bed = t(s.bed), wake = t(s.wake);
  if (bed != null && wake != null && bed !== wake) return { h: Math.round(sleepHours(bed, wake) * 100) / 100, bed, wake };
  const h = Math.round(Number(s.h) * 4) / 4;
  return h > 0 && h <= 16 ? { h } : null;
}
export function cleanMove(m) {
  if (!m || typeof m !== 'object') return null;
  const o = {};
  if (mins(m.walk)) o.walk = mins(m.walk);
  if (mins(m.other)) { o.other = mins(m.other); const what = cleanText(m.what, 30); if (what) o.what = what; }
  if (m.lift) o.lift = true;
  if (m.ex && typeof m.ex === 'object') { const ex = {}; for (const k of EX_KEYS) if (mins(m.ex[k])) ex[k] = mins(m.ex[k]); if (Object.keys(ex).length) o.ex = ex; }
  return Object.keys(o).length ? o : null;
}

/* ---------- What counts as done ----------
   Food: breakfast, lunch and dinner planned and every planned meal eaten. Sleep: at least the sleep goal (30 minutes of slack on length
   and on bedtime). Exercise: a strength workout, or walking plus other minutes reaching the goal. */
export const KINDS = ['food', 'sleep', 'move', 'all'];
export const REST_KEY = { food: 'rest', sleep: 'restSleep', move: 'restMove' };
export const TOKEN_KEY = { food: 'tokens', sleep: 'tokensSleep', move: 'tokensMove' };
export const EARNED_KEY = { sleep: 'gotRestSleep', move: 'gotRestMove' };
export const BEST_KEY = { food: 'best', sleep: 'bestSleep', move: 'bestMove', all: 'bestAll' };
export const blankMeal = () => ({ items: [], eaten: false });
export const mealsOf = (d) => SLOTS.map((s) => (d && d[s]) || blankMeal());
export const planned = (d) => !!d && ['breakfast', 'lunch', 'dinner'].every((s) => d[s] && d[s].items.length);
export const foodDone = (d) => planned(d) && mealsOf(d).every((m) => !m.items.length || m.eaten);
const afterNoon = (m) => (m - 720 + 1440) % 1440;
const GRACE = 30;
export const sleepDone = (d, g) => !!(d && d.sleep && d.sleep.h * 60 >= g.sleep * 60 - GRACE && (d.sleep.bed == null || afterNoon(d.sleep.bed) <= afterNoon(g.bed) + GRACE));
export const activeMinutes = (d) => (d && d.move ? exerciseList(d.move).reduce((t, [, m]) => t + m, 0) : 0);
export const moveDone = (d, g) => !!(d && d.move && (d.move.lift || activeMinutes(d) >= g.move));
export function doneFor(kind, d, g) {
  if (kind === 'food') return foodDone(d);
  if (kind === 'sleep') return sleepDone(d, g);
  if (kind === 'move') return moveDone(d, g);
  return foodDone(d) && sleepDone(d, g) && moveDone(d, g);
}
/* A day is 'done', 'rest' (covered by a rest day) or 'miss'. For everything, each part must be done or covered. */
export function statusFor(kind, d, g) {
  if (kind === 'all') {
    const ps = ['food', 'sleep', 'move'].map((k) => statusFor(k, d, g));
    return ps.every((x) => x === 'done') ? 'done' : ps.every((x) => x !== 'miss') ? 'rest' : 'miss';
  }
  return doneFor(kind, d, g) ? 'done' : d && d[REST_KEY[kind]] ? 'rest' : 'miss';
}

/* ---------- Streaks and rest days ----------
   dayAt(date) gives a day (or null). A streak is the complete days in a row before `today`; rest days keep it going without adding to it.
   streakBefore says whether it ended (open: false) or ran out of days to look at (open: true), so a caller can load more and ask again. */
export function streakBefore(dayAt, kind, goals, today, limit = 400) {
  let n = 0;
  for (let i = 1; i <= limit; i++) {
    const date = addDays(today, -i), st = statusFor(kind, dayAt(date), goalsAt(goals, date));
    if (st === 'done') n++; else if (st !== 'rest') return { n, open: false };
  }
  return { n, open: true };
}
export const streakOf = (dayAt, kind, goals, today, limit) => streakBefore(dayAt, kind, goals, today, limit).n + (doneFor(kind, dayAt(today), goalsAt(goals, today)) ? 1 : 0);
/* The missed days a rest day should cover: one rest day covers one day. If someone misses several days in a row, each missed day
   takes a rest day, but only when there are enough of them to save the streak (and there is a streak to save). */
export function restPlan(dayAt, kind, goals, today, tokens) {
  if (!(tokens > 0)) return [];
  const miss = (i) => { const date = addDays(today, -i); return statusFor(kind, dayAt(date), goalsAt(goals, date)) === 'miss'; };
  let n = 0;
  while (n <= tokens && miss(n + 1)) n++;
  return n >= 1 && n <= tokens ? Array.from({ length: n }, (_, i) => addDays(today, -(i + 1))) : [];
}

/* ---------- Badges ---------- */
export const BADGES = [
  ['first', 'egg_fried', 'First meal', 'You added your first meal. Welcome to the table.', 1, (s) => (s.anyMeal ? 1 : 0)],
  ['streak7', 'coffee', '7-day streak', 'Seven complete days in a row.', 7, (s) => s.best.food],
  ['streak30', 'star', '30-day streak', 'A whole month of complete days.', 30, (s) => s.best.food],
  ['planner', 'pancake', 'Planner', 'You planned a whole day ahead of time.', 1, (s) => (s.plannedAhead ? 1 : 0)],
  ['rainbow', 'strawberry', 'Rainbow day', 'Every food group filled in one day.', 1, (s) => (s.rainbow ? 1 : 0)],
  ['comeback', 'tea', 'Comeback', 'You came back after a missed day and finished it.', 1, (s) => s.comebacks || 0],
  ['follow1', 'cherries', 'First follow', 'You followed your first friend.', 1, (s) => s.following || 0],
  ['followers5', 'blueberries', '5 followers', 'Five people are following your meals.', 5, (s) => s.followers || 0],
  ['sleep7', 'moon', 'Good sleeper', 'Seven nights in a row at your sleep goal.', 7, (s) => s.best.sleep],
  ['move7', 'shoe', 'Mover', 'Seven days in a row at your exercise goal.', 7, (s) => s.best.move],
  ['fullday', 'kiwi', 'Full day', 'Food, sleep and exercise all done in one day.', 1, (s) => s.best.all],
  ['all7', 'pineapple', 'Everything streak', 'Seven days in a row with food, sleep and exercise all done.', 7, (s) => s.best.all],
];
/* stats: {anyMeal, best:{food,sleep,move,all}, plannedAhead, rainbow, comebacks, following, followers} */
export const badgeList = (stats) => BADGES.map(([id, icon, name, desc, t, val]) => ({ id, icon, name, desc, t, v: Math.min(Number(val(stats)) || 0, t) }));

/* ---------- Foods and the items in meals ----------
   An item is {k, id, q, tf, label?, in?, fd?, cf?, nv?}: k is its number in the meal (unique, chosen by whoever adds it), `in` the k of a
   container it sits in (one level deep), fd the details of the food when it was added (so editing a food later doesn't change old days),
   cf the same for foods people made themselves, nv nutrition set by hand for this item. ctx.food(id) looks up a catalog food. */
/* Food groups a serving counts toward: {fruit: 1, grain: 2}. Own foods without them count one serving of their group. */
export const GS_KEYS = ['fruit', 'veg', 'grain', 'protein', 'dairy'];
export function cleanGs(gs) {
  if (!gs || typeof gs !== 'object') return null;
  const o = {};
  for (const k of GS_KEYS) { const n = Number(gs[k]); if (n > 0 && n <= 10) o[k] = Math.round(n * 4) / 4; }
  return o;
}
export const customFood = (id, d) => {
  const f = { id, name: d.name, g: d.g, serv: d.serv || '1 serving', kcal: +d.kcal || 0, p: +d.p || 0, f: +d.f || 0, c: +d.c || 0, gs: (d.gs && cleanGs(d.gs)) || GS_FOR[d.g] || {}, tf: [], form: d.g === 'drink' ? 'drink' : 'piece', col: 'tT', spr: d.icon, icon: d.icon, custom: true };
  if (+d.gw > 0) f.gw = +d.gw;
  return f;
};
export const cfOf = (f) => { const o = { name: f.name, g: f.g, serv: f.serv, kcal: f.kcal, p: f.p, f: f.f, c: f.c, icon: f.icon || f.spr }; if (f.gs) o.gs = { ...f.gs }; if (f.gw) o.gw = f.gw; return o; };
/* How much one serving weighs, as text: "28 g", or "240 ml" for drinks. Empty when unknown, or when the serving already says. */
export function weightText(f, q = 1) {
  if (!(f && f.gw > 0) || /\d\s*(g|ml)\b/i.test(f.serv || '')) return '';
  const n = f.gw * q, drink = f.form === 'drink' || f.g === 'drink', oz = Math.round(n / (drink ? 29.57 : 28.35) * 10) / 10;
  const r = n >= 100 ? Math.round(n / 5) * 5 : Math.round(n);
  return `${r} ${drink ? 'ml' : 'g'}${oz >= 1 ? ` (${oz} ${drink ? 'fl oz' : 'oz'})` : ''}`;
}
/* The food an item is, as it stands in the catalog (for how it is drawn and what it can hold). */
export const foodOf = (it, ctx) => (it.cf ? customFood(it.id, it.cf) : ctx.food(it.id) || { ...MYSTERY, id: it.id, name: 'Unknown food' });
/* What a meal remembers about a catalog food when it is added. */
export function snapshot(def, tf) {
  const fd = { name: def.name, serv: def.serv, kcal: def.kcal, p: def.p, f: def.f, c: def.c };
  if (def.gw > 0) fd.gw = def.gw;
  if (def.gs && Object.keys(def.gs).length) fd.gs = { ...def.gs };
  const add = tf && TF[tf] && TF[tf].add;
  if (add) fd.add = { ...add };
  return fd;
}
/* The food as the item remembers it: details, name and nutrition for totals and labels. */
export function viewOf(it, ctx) {
  const def = foodOf(it, ctx), v = it.fd ? { ...def, ...it.fd, gs: it.fd.gs || {} } : { ...def };
  return it.nv ? { ...v, ...it.nv } : v;
}
const addOf = (it) => (it.nv ? {} : it.fd ? it.fd.add || {} : (it.tf && TF[it.tf] && TF[it.tf].add) || {});
export function nutOf(items, ctx) {
  const o = { kcal: 0, p: 0, f: 0, c: 0, gs: {} };
  for (const it of items) {
    const v = viewOf(it, ctx), a = addOf(it), q = it.q;
    o.kcal += (v.kcal + (a.kcal || 0)) * q; o.p += v.p * q; o.f += (v.f + (a.f || 0)) * q; o.c += v.c * q;
    for (const k in v.gs) o.gs[k] = (o.gs[k] || 0) + v.gs[k] * q;
  }
  return o;
}
/* Labels only name mystery items; every other food shows its name, with its preparation in front. */
export function itemName(it, ctx) {
  if (it.id === 'mystery' && it.label) return it.label;
  const name = viewOf(it, ctx).name;
  return it.tf && TF[it.tf] ? TF[it.tf].l + ' ' + name.toLowerCase() : name;
}
export const isDrink = (it, ctx) => foodOf(it, ctx).form === 'drink';
/* The shape a food takes when it holds other foods, or null if it can't hold anything here. */
export function canHold(it, ctx) {
  if (it.in != null || isDrink(it, ctx)) return null;
  const f = foodOf(it, ctx);
  if (f.hbt) return f.hbt[it.tf || ''] || null;
  return f.holds || null;
}
export const hostOf = (m, it) => (it.in == null ? null : m.items.find((x) => x.k === it.in) || null);
export const kidsOf = (m, it) => (it.k == null ? [] : m.items.filter((x) => x.in === it.k));
export function release(m, it) { for (const x of m.items) if (x.in === it.k) delete x.in; }
/* A number for a new item that nothing in the meal uses. Random, so two devices adding at once never pick the same one. */
export function newK(m) {
  const used = new Set(m.items.map((i) => i.k));
  for (;;) { const k = 1 + Math.floor(Math.random() * 1e9); if (!used.has(k)) return k; }
}
const sameFd = (a, b) => !a || JSON.stringify(a) === JSON.stringify(b);

/* Adds a food to a meal, or adds servings to the same item already there (same food, preparation and place, with the details it
   was added with still the food's details). spec: {id, q, tf, label, into, k, cf}. Returns the item. */
export function addItem(m, spec, ctx) {
  const cf = spec.cf && typeof spec.cf === 'object' ? spec.cf : null;
  const probe = { id: spec.id, cf };
  const def = foodOf(probe, ctx);
  if (!cf && !ctx.food(spec.id)) throw new RuleError('That food isn’t in the catalog.');
  if (!cf && def.hidden) throw new RuleError(`${def.name} was removed from the catalog.`);
  const tf = spec.tf && TF[spec.tf] && (def.custom || (def.tf || []).includes(spec.tf)) ? spec.tf : null;
  const q = Math.max(0.5, Math.min(MAX_SERVINGS, Number(spec.q) || 1));
  const into = def.form === 'drink' ? null : spec.into ?? null;
  const fd = def.custom ? null : snapshot(def, tf);
  const same = !spec.label && m.items.find((it) => it.id === spec.id && (it.tf || null) === tf && !it.label && !it.nv && (it.in ?? null) === into
    && (def.custom ? !it.cf || JSON.stringify(it.cf) === JSON.stringify(cf) : sameFd(it.fd, fd)));
  if (same) { same.q = Math.min(MAX_SERVINGS, same.q + q); return same; }
  if (m.items.length >= MAX_ITEMS) throw new RuleError(`A meal can hold at most ${MAX_ITEMS} items.`);
  const it = { k: isInt(spec.k) ? spec.k : newK(m), id: spec.id, q, tf };
  if (spec.label) it.label = cleanText(spec.label, 40);
  if (into != null) it.in = into;
  if (def.custom) it.cf = cfOf(def); else it.fd = fd;
  m.items.push(it);
  return it;
}
/* Puts copies of another meal's items into this one (a saved meal, a friend's meal, another day). The foods are added as they are now,
   since the meal is being eaten again. ks: a number for each new item, in order, so every device picks the same ones. */
export function mergeItems(target, src, ks, ctx) {
  const map = {};
  const order = src.map((it, i) => ({ it, i })).sort((a, b) => (a.it.in != null) - (b.it.in != null) || a.i - b.i);
  let used = 0;
  for (const { it } of order) {
    const known = it.cf || ctx.food(it.id);
    if (!known || (!it.cf && known.hidden)) continue;
    const into = it.in != null ? map[it.in] ?? null : null, had = target.items.length;
    const t = addItem(target, { id: it.id, q: it.q, tf: it.tf, label: it.label, into, cf: it.cf, k: ks && ks[used] }, ctx);
    if (target.items.length > had) used++; // a number is used up only by an item that is really new
    if (it.nv && !t.nv && t.q === Math.max(0.5, Math.min(MAX_SERVINGS, Number(it.q) || 1))) t.nv = it.nv;
    map[it.k] = t.k;
  }
  return map;
}

/* ---------- Changes ----------
   A change to a day is a small op. The app applies it at once, the server applies the same code to the stored day, so two devices
   changing the same day both keep their changes. ctx: {food(id), date, today}. Throws RuleError when an op can't be applied. */
const meal = (day, slot) => { if (!SLOTS.includes(slot)) throw new RuleError('That meal isn’t one of breakfast, lunch, dinner or snacks.'); if (!day[slot] || !Array.isArray(day[slot].items)) day[slot] = blankMeal(); return day[slot]; };
const itemAt = (m, k) => { const it = isInt(k) ? m.items.find((x) => x.k === k) : null; if (!it) throw new RuleError('That item is gone. Reload to see the latest.'); return it; };
const future = (ctx) => !!(ctx.date && ctx.today && ctx.date > ctx.today);
export const OP_TYPES = ['add', 'merge', 'qty', 'tf', 'puton', 'rm', 'eaten', 'clear', 'nv', 'sleep', 'move'];
export function applyOp(day, op, ctx) {
  if (!op || typeof op !== 'object' || !OP_TYPES.includes(op.t)) throw new RuleError('That change isn’t something the server knows.');
  switch (op.t) {
    case 'sleep': { const s = cleanSleep(op.v); if (s) day.sleep = s; else delete day.sleep; return; }
    case 'move': { const m = cleanMove(op.v); if (m) day.move = m; else delete day.move; return; }
  }
  const m = meal(day, op.slot);
  switch (op.t) {
    case 'add': {
      const it = addItem(m, { id: op.id, q: op.q, tf: op.tf, label: op.label, into: isInt(op.into) ? op.into : null, cf: op.cf, k: op.k }, ctx);
      if (it.in != null && !itemAtOrNull(m, it.in)) delete it.in;
      if (future(ctx)) m.eaten = false;
      return;
    }
    case 'merge': {
      if (!Array.isArray(op.items) || op.items.length > MAX_ITEMS) throw new RuleError('That meal doesn’t look right.');
      if (op.replace) m.items = [];
      mergeItems(m, op.items, Array.isArray(op.ks) ? op.ks : [], ctx);
      m.eaten = false;
      return;
    }
    case 'qty': { const it = itemAt(m, op.k), q = Number(op.q); if (!(q > 0)) throw new RuleError('Servings have to be above 0.'); it.q = Math.max(0.5, Math.min(MAX_SERVINGS, Math.round(q * 2) / 2)); return; }
    case 'tf': {
      const it = itemAt(m, op.k), def = foodOf(it, ctx), tf = op.tf || null;
      if (tf && !(TF[tf] && (def.tf || []).includes(tf))) throw new RuleError(`${def.name} can’t be ${tf}.`);
      it.tf = tf;
      if (it.fd) { const add = tf && TF[tf] && TF[tf].add; if (add) it.fd.add = { ...add }; else delete it.fd.add; }
      if (!canHold(it, ctx)) release(m, it);
      return;
    }
    case 'puton': {
      const it = itemAt(m, op.k);
      if (op.into == null) { delete it.in; return; }
      const host = itemAt(m, op.into);
      if (host === it) throw new RuleError('An item can’t go inside itself.');
      if (m.items.some((x) => x.in === it.k)) throw new RuleError('That item holds other foods, so it can’t go in a container.');
      if (isDrink(it, ctx)) throw new RuleError('Drinks stay on their own.');
      if (!canHold(host, ctx)) throw new RuleError(`${itemName(host, ctx)} can’t hold other foods.`);
      it.in = host.k; return;
    }
    case 'rm': {
      const it = itemAt(m, op.k);
      m.items = m.items.filter((x) => x !== it && !(op.contents && x.in === it.k));
      release(m, it);
      if (!m.items.length) m.eaten = false;
      return;
    }
    case 'eaten': {
      const v = !!op.v;
      if (v && !m.items.length) throw new RuleError(`${SLOT_LABELS[op.slot]} has nothing in it yet.`);
      if (v && future(ctx)) throw new RuleError('That one is still in the future.');
      m.eaten = v; return;
    }
    case 'clear': day[op.slot] = blankMeal(); return;
    case 'nv': {
      const it = itemAt(m, op.k);
      if (!op.v) { delete it.nv; return; }
      const n = (x, max) => { x = Number(x); return Number.isFinite(x) && x >= 0 ? Math.min(Math.round(x * 10) / 10, max) : 0; };
      it.nv = cleanNv(op.v); return;
    }
  }
}
/* Nutrition set by hand for one item: per serving, with optional food groups (gs) and weight (gw). */
export function cleanNv(v) {
  const n = (x, max) => { x = Number(x); return Number.isFinite(x) && x >= 0 ? Math.min(Math.round(x * 10) / 10, max) : 0; };
  const o = { kcal: n(v.kcal, 5000), p: n(v.p, 500), c: n(v.c, 1000), f: n(v.f, 500) };
  const gs = cleanGs(v.gs); if (gs) o.gs = gs;
  if (n(v.gw, 5000) > 0) o.gw = n(v.gw, 5000);
  return o;
}
const itemAtOrNull = (m, k) => m.items.find((x) => x.k === k) || null;

/* Whether any item lacks the details it should remember (cheap, so readers only look up foods when they must). */
export const needsBackfill = (day) => SLOTS.some((s) => day[s] && Array.isArray(day[s].items) && day[s].items.some((it) => !it.fd && !it.cf));

/* Fills in what an item remembers about its food, for items saved before meals kept that. Returns whether anything changed. */
export function backfill(day, ctx) {
  let changed = false;
  for (const s of SLOTS) {
    const m = day[s];
    if (!m || !Array.isArray(m.items)) continue;
    for (const it of m.items) {
      if (it.fd || it.cf) continue;
      const def = ctx.food(it.id);
      if (!def) continue;
      if (def.custom) it.cf = cfOf(def); else it.fd = snapshot(def, it.tf);
      changed = true;
    }
  }
  return changed;
}

/* ---------- Goal calculator ----------
   From the About you details: calories to maintain (Mifflin-St Jeor times activity), a daily target that loses or gains `rate` pounds a
   week (3500 kcal a pound), and protein, carbs and fat for it. Logged exercise comes off what you eat on top of this, so the activity
   level should leave workouts out. Adults only. Returns {missing: [...]} or {error} when it can't give numbers. */
export const ACTIVITY = { low: ['Low', 1.2], some: ['Some', 1.375], lots: ['Lots', 1.55] };
export function planGoals(s) {
  const missing = [['height', 'height'], ['age', 'age'], ['sex', 'sex'], ['weight', 'weight']].filter(([k]) => !s[k]).map(([, l]) => l);
  if (missing.length) return { missing };
  if (s.age < 18) return { error: 'The calculator is made for adults. Growing bodies need more, so ask a doctor what fits you.' };
  const kg = s.weight / 2.20462, cm = s.height * 2.54, m = cm / 100;
  const bmr = 10 * kg + 6.25 * cm - 5 * s.age + (s.sex === 'm' ? 5 : -161), maint = Math.round(bmr * (ACTIVITY[s.act || 'low'] || ACTIVITY.low)[1]);
  const lowLb = Math.ceil(18.5 * m * m * 2.20462), goalW = s.goalWeight || s.weight, notes = [];
  let rate = s.goalWeight && s.goalWeight !== s.weight ? Math.abs(Number(s.rate) || 1) : 0;
  const losing = goalW < s.weight;
  if (losing && goalW < lowLb) return { error: `${goalW} lb is under a healthy weight for your height (about ${lowLb} lb and up). Pick a goal at or above that.`, maint, lowLb };
  if (losing && rate > s.weight * 0.01) { rate = Math.floor(s.weight * 0.01 * 4) / 4; notes.push(`Losing more than 1% of your weight a week is hard to keep up, so this uses ${rate} lb a week.`); }
  if (!losing && rate > 0.5) { rate = 0.5; notes.push('Gaining is slowed to half a pound a week, so most of it is muscle, not fat.'); }
  const floor = s.sex === 'm' ? 1500 : 1200;
  let kcal = Math.round((maint + (losing ? -1 : 1) * rate * 500) / 10) * 10;
  if (kcal < floor) { kcal = floor; rate = Math.max(0, Math.round((maint - floor) / 500 * 10) / 10); notes.push(`It won’t go below ${floor.toLocaleString('en-US')} calories a day, so you’d lose about ${rate} lb a week.`); }
  const p = Math.max(50, Math.min(250, Math.round(Math.max(goalW, lowLb) * 0.8 / 5) * 5));
  const f = Math.round(kcal * 0.3 / 9), c = Math.max(50, Math.round((kcal - p * 4 - f * 9) / 4));
  const weeks = rate > 0 ? Math.ceil(Math.abs(s.weight - goalW) / rate) : 0;
  return { maint, kcal, p, c, f, rate, weeks, lowLb, losing, notes };
}
