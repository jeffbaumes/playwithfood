// MCP server (Streamable HTTP, stateless JSON responses) at /mcp.
// AI apps sign in with OAuth (see oauth.js) and then read and change the person's meals with these tools.

import { json, now, DATE_RE, SLOTS, validDay, emptyDay, cleanFood, cleanText, visOf, goalsOf, goalsAt, applyGoals, hhmm, parseTime, cleanSleep, cleanMove, sleepDone, moveDone, activeMinutes, doneFor, streakOf, addDays, KINDS } from './lib.js';
import { cors, bearerUser } from './oauth.js';
import { TF, ICON_DISHES, HOLD_BY_TF, PAL } from './catalog.js';
import { getCatalog, saveFood as saveCatalogFood, removeFood, saveSprite, resetSprite, resolveGrid, gridPNG, b64png, cleanGrid, CatalogError, SHAPES } from './catalogdb.js';

const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26'];
/* The live catalog (built-in plus admin changes), refreshed at the start of every tool call. */
let F = {}, FOODS = [], SPRITES = [], SPR = {};
const GS_FOR = { fruit: { fruit: 1 }, veg: { veg: 1 }, grain: { grain: 1 }, protein: { protein: 1 }, dairy: { dairy: 1 } };
const GROUP_TARGETS = { fruit: 2, veg: 3, grain: 6, protein: 5, dairy: 3 };
const MAX_ITEMS = 40;

class ToolError extends Error {}
const r1 = (n) => Math.round(n * 10) / 10;

/* ---------- Foods ---------- */

const customDef = (id, d) => ({ id, name: d.name, g: d.g, serv: d.serv || '1 serving', kcal: +d.kcal || 0, p: +d.p || 0, f: +d.f || 0, c: +d.c || 0, gs: GS_FOR[d.g] || {}, tf: [], form: d.g === 'drink' ? 'drink' : 'piece', custom: true, icon: d.icon });

async function loadMine(env, me) {
  const { results } = await env.DB.prepare('SELECT id, data FROM custom_foods WHERE user_id = ? ORDER BY updated_at DESC LIMIT 300').bind(me.id).all();
  return results.map((r) => customDef('c_' + r.id, JSON.parse(r.data)));
}
const defOf = (it, mine) => F[it.id] || mine.find((f) => f.id === it.id) || (it.cf ? customDef(it.id, it.cf) : { ...F.mystery, id: it.id, name: 'Unknown food' });

function foodSummary(f) {
  const o = { id: f.id, name: f.name, group: f.g, serving: f.serv, kcal: f.kcal, protein: f.p, fat: f.f, carbs: f.c };
  if (f.tf && f.tf.length) o.preparations = f.tf;
  if (HOLD_BY_TF[f.id]) o.can_hold = 'when ' + Object.keys(HOLD_BY_TF[f.id]).map((k) => k || 'plain').join(', ');
  else if (f.holds) o.can_hold = true;
  if (f.form === 'drink') o.drink = true;
  o.source = f.custom ? 'mine' : 'catalog';
  return o;
}

const norm = (s) => String(s || '').toLowerCase().replace(/[_-]/g, ' ').replace(/\s+/g, ' ').trim();
function searchFoods(mine, query, group, limit = 20) {
  const all = [...mine, ...FOODS.filter((f) => f.id !== 'mystery')];
  const q = norm(query);
  const scored = [];
  for (const f of all) {
    if (group && (group === 'mine' ? !f.custom : f.g !== group)) continue;
    if (!q) { scored.push([f.custom ? 0 : 1, f]); continue; }
    const n = norm(f.name), id = norm(f.id);
    let s = -1;
    if (n === q || id === q) s = 0;
    else if (n.startsWith(q) || id.startsWith(q)) s = 1;
    else if (n.split(' ').some((w) => w.startsWith(q))) s = 2;
    else if (n.includes(q)) s = 3;
    else if (q.split(' ').every((w) => n.includes(w.replace(/s$/, '')))) s = 4;
    if (s >= 0) scored.push([s, f]);
  }
  return scored.sort((a, b) => a[0] - b[0]).slice(0, limit).map((x) => x[1]);
}
function findFood(mine, ref) {
  const s = String(ref || '').trim();
  if (!s) throw new ToolError('Each food needs a food id or name.');
  const hit = (F[s] && !F[s].hidden ? F[s] : null) || mine.find((f) => f.id === s) || [...mine, ...FOODS].find((f) => norm(f.name) === norm(s));
  if (hit) return hit;
  const near = searchFoods(mine, s, null, 5).map((f) => `${f.name} (${f.id})`);
  throw new ToolError(`No food matches "${s}".` + (near.length ? ` Close matches: ${near.join(', ')}.` : ' Use search_foods, or create_my_food to make the person their own.'));
}

/* ---------- Meals: items are {k, id, q, tf, label?, in?, cf?, nv?}; `in` points at a container's k (one level deep) ---------- */

const isDrink = (it, mine) => defOf(it, mine).form === 'drink';
function canHold(it, mine) {
  if (it.in != null || isDrink(it, mine)) return null;
  const f = defOf(it, mine);
  if (HOLD_BY_TF[f.id]) return HOLD_BY_TF[f.id][it.tf || ''] || null;
  return f.holds || null;
}
const nextK = (m) => Math.max(0, ...m.items.map((i) => i.k || 0)) + 1;
/* Labels only name mystery items (typed in the app); everything else always shows its standard name. */
const itemName = (it, f) => (it.id === 'mystery' && it.label) || (it.tf && TF[it.tf] ? TF[it.tf].l + ' ' + f.name.toLowerCase() : f.name);

function nutOf(items, mine) {
  const o = { kcal: 0, p: 0, f: 0, c: 0, gs: {} };
  for (const it of items) {
    const f0 = defOf(it, mine), f = it.nv ? { ...f0, ...it.nv } : f0, a = (!it.nv && it.tf && TF[it.tf] && TF[it.tf].add) || {};
    o.kcal += (f.kcal + (a.kcal || 0)) * it.q; o.p += f.p * it.q; o.f += (f.f + (a.f || 0)) * it.q; o.c += f.c * it.q;
    for (const k in f.gs) o.gs[k] = (o.gs[k] || 0) + f.gs[k] * it.q;
  }
  return o;
}
const totals = (n) => ({ kcal: Math.round(n.kcal), protein: r1(n.p), fat: r1(n.f), carbs: r1(n.c), food_groups: Object.fromEntries(Object.entries(n.gs).map(([k, v]) => [k, r1(v)])) });

function describeMeal(m, mine) {
  const items = m.items.map((it) => {
    const f = defOf(it, mine), o = { item: it.k, food: it.id, name: itemName(it, f), servings: it.q };
    if (it.tf) o.preparation = it.tf;
    if (it.in != null) o.in_item = it.in;
    const kids = m.items.filter((x) => x.in === it.k).map((x) => x.k);
    if (kids.length) o.holds_items = kids;
    else if (canHold(it, mine)) o.can_hold = true;
    if (it.nv) o.custom_nutrition = true;
    return o;
  });
  return { eaten: !!m.eaten, items, totals: totals(nutOf(m.items, mine)) };
}

const blankMeal = () => ({ items: [], eaten: false });
async function loadDay(env, me, date) {
  if (!DATE_RE.test(date || '')) throw new ToolError('Dates look like 2026-01-31 (the person’s local date).');
  const row = await env.DB.prepare('SELECT data FROM days WHERE user_id = ? AND date = ?').bind(me.id, date).first();
  const d = row ? JSON.parse(row.data) : {};
  for (const s of SLOTS) if (!d[s]) d[s] = blankMeal();
  return d;
}
async function saveDay(env, me, date, d) {
  if (!validDay(d)) throw new ToolError(`A meal can hold at most ${MAX_ITEMS} items.`);
  if (emptyDay(d)) await env.DB.prepare('DELETE FROM days WHERE user_id = ? AND date = ?').bind(me.id, date).run();
  else await env.DB.prepare('INSERT INTO days (user_id, date, data, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, date) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at')
    .bind(me.id, date, JSON.stringify(d), now()).run();
}
const planned = (d) => ['breakfast', 'lunch', 'dinner'].every((s) => d[s] && d[s].items.length);
const complete = (d) => planned(d) && SLOTS.every((s) => !d[s] || !d[s].items.length || d[s].eaten);
function describeDay(date, d, mine, allGoals) {
  const goals = goalsAt(allGoals, date); // sleep and exercise goals as they were on that date
  const meals = {};
  const all = [], eaten = [];
  for (const s of SLOTS) {
    const m = d[s] || blankMeal();
    meals[s] = describeMeal(m, mine);
    all.push(...m.items); if (m.eaten) eaten.push(...m.items);
  }
  return {
    date, meals,
    totals: totals(nutOf(all, mine)),
    eaten_totals: totals(nutOf(eaten, mine)),
    goals: { kcal: goals.kcal, protein: goals.p, bed_time: hhmm(goals.bed), wake_time: hhmm(goals.wake), sleep_hours: goals.sleep, exercise_minutes: goals.move, food_groups: GROUP_TARGETS },
    fully_planned: planned(d), complete: complete(d), rest_day: !!d.rest,
    sleep: sleepOut(d, goals), exercise: exerciseOut(d, goals),
    everything_complete: complete(d) && sleepDone(d, goals) && moveDone(d, goals),
  };
}
function sleepOut(d, g) {
  const s = d.sleep || {};
  return { rest_day: !!d.restSleep, hours: s.h || 0, bed_time: s.bed != null ? hhmm(s.bed) : undefined, wake_time: s.wake != null ? hhmm(s.wake) : undefined, goal_bed_time: hhmm(g.bed), goal_wake_time: hhmm(g.wake), goal_hours: g.sleep, goal_met: sleepDone(d, g) };
}
function exerciseOut(d, g) {
  const m = d.move || {};
  return { rest_day: !!d.restMove, walk_minutes: m.walk || 0, other_minutes: m.other || 0, other_activity: m.what, strength_workout: !!m.lift, active_minutes: activeMinutes(d), goal_minutes: g.move, goal_met: moveDone(d, g) };
}
function slotOf(s) {
  if (!SLOTS.includes(s)) throw new ToolError('meal is one of breakfast, lunch, dinner or snacks.');
  return s;
}
const itemOf = (m, k) => {
  const it = m.items.find((x) => x.k === Number(k));
  if (!it) throw new ToolError(`There’s no item ${k} in that meal. Use get_day to see item numbers.`);
  return it;
};
function checkPrep(f, tf) {
  if (tf == null || tf === '') return null;
  if (!(f.tf || []).includes(tf)) throw new ToolError(`${f.name} can’t be ${tf}.` + ((f.tf || []).length ? ` Try: ${f.tf.join(', ')}.` : ' It has no preparations.'));
  return tf;
}
function servings(q) {
  const n = q == null ? 1 : Number(q);
  if (!Number.isFinite(n) || n <= 0 || n > 20) throw new ToolError('Servings are between 0.5 and 20.');
  return Math.max(0.5, Math.round(n * 2) / 2);
}

function addItem(m, f, q, tf, into) {
  if (f.form === 'drink') into = null;
  const same = f.id !== 'mystery' && m.items.find((it) => it.id === f.id && (it.tf || null) === tf && (it.in ?? null) === into && !it.nv);
  if (same) { same.q += q; return same; }
  const it = { k: nextK(m), id: f.id, q, tf };
  if (into != null) it.in = into;
  if (f.custom) it.cf = { name: f.name, g: f.g, serv: f.serv, kcal: f.kcal, p: f.p, f: f.f, c: f.c, icon: f.icon };
  m.items.push(it);
  return it;
}
function addEntries(m, entries, mine, into = null) {
  for (const e of entries) {
    const f = findFood(mine, e.food), tf = checkPrep(f, e.preparation);
    let host = into;
    if (e.into != null && into == null) {
      const h = itemOf(m, e.into);
      if (!canHold(h, mine)) throw new ToolError(`Item ${h.k} (${itemName(h, defOf(h, mine))}) can’t hold other foods.`);
      host = h.k;
    }
    const it = addItem(m, f, servings(e.servings), tf, host);
    if (Array.isArray(e.contents) && e.contents.length) {
      if (into != null) throw new ToolError('Containers go one level deep: foods inside a container can’t hold more foods.');
      if (!canHold(it, mine)) throw new ToolError(`${itemName(it, f)} can’t hold other foods. Add them to the meal on their own instead.`);
      addEntries(m, e.contents, mine, it.k);
    }
  }
  if (m.items.length > MAX_ITEMS) throw new ToolError(`A meal can hold at most ${MAX_ITEMS} items.`);
}
function copyItems(src, target) {
  const map = {};
  [...src.items].sort((a, b) => (a.in != null) - (b.in != null)).forEach((it) => {
    const into = it.in != null ? map[it.in] ?? null : null;
    const same = it.id !== 'mystery' && !it.nv && target.items.find((x) => x.id === it.id && (x.tf || null) === (it.tf || null) && !x.nv && (x.in ?? null) === into);
    if (same) { same.q += it.q; map[it.k] = same.k; return; }
    const t = { k: nextK(target), id: it.id, q: it.q, tf: it.tf || null };
    for (const key of ['cf', 'nv']) if (it[key]) t[key] = it[key];
    if (it.id === 'mystery' && it.label) t.label = it.label;
    if (into != null) t.in = into;
    target.items.push(t); map[it.k] = t.k;
  });
  if (target.items.length > MAX_ITEMS) throw new ToolError(`A meal can hold at most ${MAX_ITEMS} items.`);
}

/* ---------- Tools ---------- */

const DATE = { type: 'string', description: 'The person’s local calendar date, YYYY-MM-DD.' };
const MEAL = { type: 'string', enum: SLOTS };
const FOOD_ENTRY = {
  type: 'object',
  properties: {
    food: { type: 'string', description: 'Food id from search_foods (best), or its exact name.' },
    servings: { type: 'number', description: 'Servings in half steps (0.5, 1, 1.5…). Default 1. See the food’s serving size.' },
    preparation: { type: 'string', description: 'Optional, one of the food’s preparations (e.g. sliced, grilled, fried).' },
    into: { type: 'integer', description: 'Optional item number of a container already in the meal to put this food in.' },
    contents: { type: 'array', description: 'Foods that go in or on this one, if it can hold things (a bowl, bread, tortilla, pizza…). Same fields, one level deep.', items: { type: 'object' } },
  },
  required: ['food'],
};

const TOOLS = [
  { name: 'get_profile', title: 'Get profile', description: 'The signed-in person: handle, name, avatar food, daily goals (kcal, protein, sleep hours, exercise minutes, food-group servings), best streaks, rest days and friend counts.', inputSchema: { type: 'object', properties: {} }, annotations: { readOnlyHint: true } },
  { name: 'search_foods', title: 'Search foods', description: 'Find foods by name in the shared catalog and the person’s own foods (source: "catalog" or "mine"). Returns ids, serving sizes, nutrition per serving, allowed preparations and whether the food can hold other foods.', inputSchema: { type: 'object', properties: { query: { type: 'string', description: 'Words to look for, e.g. "rice" or "peanut butter". Empty lists foods in the group.' }, group: { type: 'string', enum: ['fruit', 'veg', 'grain', 'protein', 'dairy', 'topping', 'drink', 'treat', 'mine'] }, limit: { type: 'integer', minimum: 1, maximum: 60 } } }, annotations: { readOnlyHint: true } },
  { name: 'get_days', title: 'Get days', description: 'One day or a range (up to 31 days): meals (every item with its number, servings and preparation, what each container holds, whether each meal was eaten, totals against goals), plus sleep and exercise. A day is "complete" for food when breakfast, lunch and dinner are planned and every planned meal is eaten; sleep and exercise are complete when they reach the goals; everything_complete needs all three. Complete days build streaks. A day marked rest_day (for food, sleep or exercise) was covered by a rest day for that streak.', inputSchema: { type: 'object', properties: { from: DATE, to: { ...DATE, description: 'Optional last date of the range (inclusive).' } }, required: ['from'] }, annotations: { readOnlyHint: true } },
  { name: 'add_to_meal', title: 'Add foods to a meal', description: 'Add foods to a meal. A food that can hold things (bowl, bread, tortilla, pizza, plate dishes, salad…) takes `contents`, one level deep, e.g. a rice bowl with beans and salsa. Drinks are kept separate. Adding the same food again raises its servings. Returns the updated meal.', inputSchema: { type: 'object', properties: { date: DATE, meal: MEAL, foods: { type: 'array', items: FOOD_ENTRY, minItems: 1 } }, required: ['date', 'meal', 'foods'] } },
  { name: 'update_item', title: 'Change an item', description: 'Change one item in a meal: servings, preparation, or move it into or out of a container (into: item number, or 0 to take it out).', inputSchema: { type: 'object', properties: { date: DATE, meal: MEAL, item: { type: 'integer' }, servings: { type: 'number' }, preparation: { type: 'string', description: 'A preparation, or "" for plain.' }, into: { type: 'integer', description: 'Container item number, or 0 to take it out.' } }, required: ['date', 'meal', 'item'] } },
  { name: 'remove_item', title: 'Remove an item', description: 'Remove one item from a meal. Foods it held stay in the meal on their own unless with_contents is true.', inputSchema: { type: 'object', properties: { date: DATE, meal: MEAL, item: { type: 'integer' }, with_contents: { type: 'boolean' } }, required: ['date', 'meal', 'item'] }, annotations: { destructiveHint: true } },
  { name: 'clear_meal', title: 'Clear a meal', description: 'Remove everything from a meal.', inputSchema: { type: 'object', properties: { date: DATE, meal: MEAL }, required: ['date', 'meal'] }, annotations: { destructiveHint: true } },
  { name: 'set_eaten', title: 'Mark eaten', description: 'Mark a meal (or "all" planned meals that day) as eaten or not eaten. Eating every planned meal, with breakfast, lunch and dinner planned, completes the day.', inputSchema: { type: 'object', properties: { date: DATE, meal: { type: 'string', enum: [...SLOTS, 'all'] }, eaten: { type: 'boolean' } }, required: ['date', 'meal', 'eaten'] } },
  { name: 'copy_meal', title: 'Copy a meal', description: 'Copy a meal from one day and slot to another, e.g. the same breakfast as yesterday. Adds to what is there unless replace is true. The copy starts not eaten.', inputSchema: { type: 'object', properties: { from_date: DATE, from_meal: MEAL, to_date: DATE, to_meal: MEAL, replace: { type: 'boolean' } }, required: ['from_date', 'from_meal', 'to_date', 'to_meal'] } },
  { name: 'list_saved_meals', title: 'List saved meals', description: 'The person’s saved meals, with what is in each.', inputSchema: { type: 'object', properties: {} }, annotations: { readOnlyHint: true } },
  { name: 'save_meal', title: 'Save a meal', description: 'Save a meal from a day so it can be added again later.', inputSchema: { type: 'object', properties: { date: DATE, meal: MEAL, name: { type: 'string' } }, required: ['date', 'meal', 'name'] } },
  { name: 'add_saved_meal', title: 'Add a saved meal', description: 'Add a saved meal to a day’s meal.', inputSchema: { type: 'object', properties: { saved_id: { type: 'integer' }, date: DATE, meal: MEAL }, required: ['saved_id', 'date', 'meal'] } },
  { name: 'create_my_food', title: 'Create one of my foods', description: 'Make a personal food that only this person can pick (it shows under My foods in the app; followers can see it in their meals). Nutrition is per serving. Use it when search_foods has nothing close. This never changes the shared catalog.', inputSchema: { type: 'object', properties: { name: { type: 'string' }, group: { type: 'string', enum: ['fruit', 'veg', 'grain', 'protein', 'dairy', 'topping', 'drink', 'treat'] }, serving: { type: 'string', description: 'e.g. "1 bowl", "1 cup".' }, kcal: { type: 'number' }, protein: { type: 'number' }, fat: { type: 'number' }, carbs: { type: 'number' }, icon: { type: 'string', description: `Pixel icon: a catalog food id to borrow its look (e.g. "banana"), or a generic dish: ${ICON_DISHES.map((d) => d.split(':')[0]).join(', ')}. Default picks one by group.` } }, required: ['name', 'group', 'kcal', 'protein', 'fat', 'carbs'] } },
  { name: 'list_my_foods', title: 'List my foods', description: 'The person’s own foods (ids start with c_), with nutrition per serving.', inputSchema: { type: 'object', properties: {} }, annotations: { readOnlyHint: true } },
  { name: 'update_my_food', title: 'Change one of my foods', description: 'Change one of the person’s own foods (id starts with c_). Only the fields you give change. Meals already logged keep the nutrition they were logged with.', inputSchema: { type: 'object', properties: { id: { type: 'string', description: 'e.g. "c_12"' }, name: { type: 'string' }, group: { type: 'string', enum: ['fruit', 'veg', 'grain', 'protein', 'dairy', 'topping', 'drink', 'treat'] }, serving: { type: 'string', description: 'e.g. "1 bowl", "1 cup".' }, kcal: { type: 'number' }, protein: { type: 'number' }, fat: { type: 'number' }, carbs: { type: 'number' }, icon: { type: 'string', description: `Pixel icon: a catalog food id to borrow its look (e.g. "banana"), or a generic dish: ${ICON_DISHES.map((d) => d.split(':')[0]).join(', ')}. Default picks one by group.` } }, required: ['id'] } },
  { name: 'delete_my_food', title: 'Delete one of my foods', description: 'Delete one of the person’s own foods (id starts with c_). Meals that already have it still show it.', inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] }, annotations: { destructiveHint: true } },
  { name: 'log_sleep', title: 'Log sleep', description: 'Record a night’s sleep, filed under the date the person woke up. Best: give bed_time and wake_time (24-hour "HH:MM", e.g. "23:15" and "06:40"); hours follow from them. If they only know the length, give hours. Replaces what was there; hours 0 clears it. The sleep goal is a bedtime and wake-up time (set_goals, default 23:00 and 07:00). A night counts when they were in bed by the goal bedtime and slept about the goal length, each with 30 minutes of slack, and that builds the sleep streak.', inputSchema: { type: 'object', properties: { date: { ...DATE, description: 'The local date they woke up, YYYY-MM-DD.' }, bed_time: { type: 'string', description: 'When they went to bed, "HH:MM" 24-hour.' }, wake_time: { type: 'string', description: 'When they woke up, "HH:MM" 24-hour.' }, hours: { type: 'number', description: 'Hours slept, e.g. 7.5, when bed and wake times are not known. 0 clears the night.' } }, required: ['date'] } },
  { name: 'log_exercise', title: 'Log exercise', description: 'Record exercise for a day. Only the fields you give change, and they replace what was logged, so to add 15 minutes to a 20-minute walk send walk_minutes 35 (get_days shows what is there). Walking plus other minutes reaching the exercise goal (default 30) completes the day’s exercise, and so does a strength workout. Send 0 or false to clear a field.', inputSchema: { type: 'object', properties: { date: DATE, walk_minutes: { type: 'number', description: 'Total minutes walked that day.' }, other_minutes: { type: 'number', description: 'Total minutes of anything else active (bike, swim, hike, sport).' }, other_activity: { type: 'string', description: 'Name for the other activity, e.g. "bike".' }, strength: { type: 'boolean', description: 'Whether a strength workout was done.' } }, required: ['date'] } },
  { name: 'get_streaks', title: 'Get streaks', description: 'Current and best streaks for food, sleep, exercise and everything (a day where all three are complete), and whether each is done today. Needs today’s local date because the server does not know the person’s time zone.', inputSchema: { type: 'object', properties: { today: { ...DATE, description: 'Today’s local date, YYYY-MM-DD.' } }, required: ['today'] }, annotations: { readOnlyHint: true } },
  { name: 'set_goals', title: 'Set goals', description: 'Change the person’s daily goals. Only the ones you give change. A new bedtime, wake-up time or exercise goal counts from today on: earlier days keep the goal they had, so streaks are not rewritten.', inputSchema: { type: 'object', properties: { today: { ...DATE, description: 'Optional: today’s local date, so the change starts on the right day. Defaults to the server’s UTC date.' }, kcal: { type: 'number', description: '1000 to 6000.' }, protein: { type: 'number', description: 'Grams, 20 to 400.' }, bed_time: { type: 'string', description: 'Goal bedtime, "HH:MM" 24-hour, e.g. "23:00".' }, wake_time: { type: 'string', description: 'Goal wake-up time, "HH:MM" 24-hour, e.g. "07:00". The sleep goal in hours is the time between the two.' }, exercise_minutes: { type: 'number', description: 'Walking and other active minutes, 5 to 300, in fives.' } } } },
  { name: 'get_friends_meals', title: 'Friends’ meals', description: 'Recent meals (last few days) from people the person follows, with cheer counts.', inputSchema: { type: 'object', properties: {} }, annotations: { readOnlyHint: true } },
  { name: 'cheer_meal', title: 'Cheer a meal', description: 'Cheer a friend’s meal, or take the cheer back if it was already cheered.', inputSchema: { type: 'object', properties: { handle: { type: 'string' }, date: DATE, meal: MEAL }, required: ['handle', 'date', 'meal'] } },
];

const DEFAULT_ICON = { fruit: 'apple', veg: 'broccoli', grain: 'bread:cT', protein: 'dish:oO', dairy: 'cheese_slice', topping: 'jar:tT', drink: 'glass:uU', treat: 'cake:tpw' };
function iconFor(icon, group) {
  const want = String(icon || '').trim().toLowerCase();
  if (want) {
    const f = F[want], spr = f && (f.spr || f.id);
    if (f && f.form !== 'bowl' && SPRITES.includes(spr.split(':')[0])) return spr;
    const dish = ICON_DISHES.find((d) => d.split(':')[0] === want);
    if (dish) return dish;
  }
  return DEFAULT_ICON[group] || 'dish:oO';
}

async function callTool(name, a, env, me, h) {
  ({ F, FOODS, SPRITES, SPR } = await getCatalog(env));
  if (ADMIN_TOOLS.some((t) => t.name === name)) {
    if (!me.is_admin) throw new ToolError('Only admins can change the shared catalog.');
    try { return await adminTool(name, a, env); } catch (e) { if (e instanceof CatalogError) throw new ToolError(e.message); throw e; }
  }
  const mine = await loadMine(env, me);
  const goals = goalsOf(me);
  const dayOut = async (date) => describeDay(date, await loadDay(env, me, date), mine, goals);
  switch (name) {
    case 'get_profile': {
      const st = JSON.parse(me.state);
      const c = await env.DB.prepare('SELECT (SELECT COUNT(*) FROM follows WHERE follower_id = ?1) AS following, (SELECT COUNT(*) FROM follows WHERE followee_id = ?1) AS followers').bind(me.id).first();
      return { handle: me.handle, name: me.name, avatar_food: me.avatar, goals: { kcal: goals.kcal, protein: goals.p, bed_time: hhmm(goals.bed), wake_time: hhmm(goals.wake), sleep_hours: goals.sleep, exercise_minutes: goals.move, food_groups: GROUP_TARGETS }, best_streak: st.best || 0, best_streaks: { food: st.best || 0, sleep: st.bestSleep || 0, exercise: st.bestMove || 0, everything: st.bestAll || 0 }, rest_days: { food: st.tokens || 0, sleep: st.tokensSleep || 0, exercise: st.tokensMove || 0 }, comebacks: st.comebacks || 0, badges: st.badges || [], meals_visible_to: visOf(me), ...c, admin: !!me.is_admin, role: me.is_admin ? 'admin: can also change the shared food catalog and pixel art with the admin_ tools' : 'member: can log meals and make their own foods', app: 'https://food.io27.com' };
    }
    case 'search_foods':
      return { foods: searchFoods(mine, a.query, a.group, Math.min(60, a.limit || 20)).map(foodSummary) };
    case 'get_days': {
      const from = a.from, to = a.to || a.from;
      if (!DATE_RE.test(from || '') || !DATE_RE.test(to)) throw new ToolError('Dates look like 2026-01-31.');
      const span = (Date.parse(to) - Date.parse(from)) / 864e5;
      if (span < 0 || span > 30) throw new ToolError('Ask for up to 31 days at a time, with from before to.');
      const { results } = await env.DB.prepare('SELECT date, data FROM days WHERE user_id = ? AND date >= ? AND date <= ? ORDER BY date').bind(me.id, from, to).all();
      const days = results.map((r) => { const d = JSON.parse(r.data); for (const s of SLOTS) if (!d[s]) d[s] = blankMeal(); return describeDay(r.date, d, mine, goals); });
      return { days, note: days.length ? undefined : 'Nothing logged in that range.' };
    }
    case 'add_to_meal': {
      const s = slotOf(a.meal), d = await loadDay(env, me, a.date);
      if (!Array.isArray(a.foods) || !a.foods.length) throw new ToolError('Give at least one food.');
      addEntries(d[s], a.foods, mine);
      await saveDay(env, me, a.date, d);
      return { date: a.date, meal: s, ...describeMeal(d[s], mine) };
    }
    case 'update_item': {
      const s = slotOf(a.meal), d = await loadDay(env, me, a.date), m = d[s], it = itemOf(m, a.item), f = defOf(it, mine);
      if (a.servings != null) it.q = servings(a.servings);
      if (a.preparation !== undefined) {
        it.tf = checkPrep(f, a.preparation || null);
        if (!canHold(it, mine)) m.items.forEach((x) => { if (x.in === it.k) delete x.in; });
      }
      if (a.into !== undefined) {
        if (!a.into) delete it.in;
        else {
          const host = itemOf(m, a.into);
          if (host === it) throw new ToolError('An item can’t go inside itself.');
          if (m.items.some((x) => x.in === it.k)) throw new ToolError('That item holds other foods, so it can’t go in a container.');
          if (isDrink(it, mine)) throw new ToolError('Drinks stay on their own.');
          if (!canHold(host, mine)) throw new ToolError(`Item ${host.k} can’t hold other foods.`);
          it.in = host.k;
        }
      }
      await saveDay(env, me, a.date, d);
      return { date: a.date, meal: s, ...describeMeal(m, mine) };
    }
    case 'remove_item': {
      const s = slotOf(a.meal), d = await loadDay(env, me, a.date), m = d[s], it = itemOf(m, a.item);
      m.items = m.items.filter((x) => x !== it && !(a.with_contents && x.in === it.k));
      m.items.forEach((x) => { if (x.in === it.k) delete x.in; });
      if (!m.items.length) m.eaten = false;
      await saveDay(env, me, a.date, d);
      return { date: a.date, meal: s, ...describeMeal(m, mine) };
    }
    case 'clear_meal': {
      const s = slotOf(a.meal), d = await loadDay(env, me, a.date);
      d[s] = blankMeal();
      await saveDay(env, me, a.date, d);
      return { date: a.date, meal: s, cleared: true };
    }
    case 'set_eaten': {
      const d = await loadDay(env, me, a.date);
      const slots = a.meal === 'all' ? SLOTS.filter((s) => d[s].items.length) : [slotOf(a.meal)];
      for (const s of slots) {
        if (!d[s].items.length && a.eaten) throw new ToolError(`${s} has nothing in it yet.`);
        d[s].eaten = !!a.eaten;
      }
      await saveDay(env, me, a.date, d);
      return describeDay(a.date, d, mine, goals);
    }
    case 'copy_meal': {
      const src = (await loadDay(env, me, a.from_date))[slotOf(a.from_meal)];
      if (!src.items.length) throw new ToolError('That meal is empty.');
      const d = await loadDay(env, me, a.to_date), s = slotOf(a.to_meal);
      if (a.replace) d[s] = blankMeal();
      copyItems(src, d[s]);
      await saveDay(env, me, a.to_date, d);
      return { date: a.to_date, meal: s, ...describeMeal(d[s], mine) };
    }
    case 'list_saved_meals': {
      const { results } = await env.DB.prepare('SELECT id, name, data FROM saved WHERE user_id = ? ORDER BY created_at DESC LIMIT 100').bind(me.id).all();
      return { saved: results.map((r) => { const m = JSON.parse(r.data); return { saved_id: r.id, name: r.name, ...describeMeal({ items: m.items }, mine), eaten: undefined }; }) };
    }
    case 'save_meal': {
      const m = (await loadDay(env, me, a.date))[slotOf(a.meal)];
      if (!m.items.length) throw new ToolError('That meal is empty.');
      const name = cleanText(a.name, 60) || 'My meal';
      const r = await env.DB.prepare('INSERT INTO saved (user_id, name, data, created_at) VALUES (?, ?, ?, ?)').bind(me.id, name, JSON.stringify({ items: m.items }), now()).run();
      return { saved_id: r.meta.last_row_id, name };
    }
    case 'add_saved_meal': {
      const row = await env.DB.prepare('SELECT data FROM saved WHERE id = ? AND user_id = ?').bind(Number(a.saved_id), me.id).first();
      if (!row) throw new ToolError('No saved meal has that id. Use list_saved_meals.');
      const d = await loadDay(env, me, a.date), s = slotOf(a.meal);
      copyItems(JSON.parse(row.data), d[s]);
      await saveDay(env, me, a.date, d);
      return { date: a.date, meal: s, ...describeMeal(d[s], mine) };
    }
    case 'create_my_food': {
      let food;
      try { food = cleanFood({ name: a.name, g: a.group, serv: a.serving, kcal: a.kcal, p: a.protein, f: a.fat, c: a.carbs, icon: iconFor(a.icon, a.group) }); }
      catch (e) { throw new ToolError(e.message); }
      const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM custom_foods WHERE user_id = ?').bind(me.id).first();
      if (n.n >= 300) throw new ToolError('The person has 300 foods already. They can delete some in the app.');
      const r = await env.DB.prepare('INSERT INTO custom_foods (user_id, data, created_at, updated_at) VALUES (?, ?, ?, ?)').bind(me.id, JSON.stringify(food), now(), now()).run();
      return { created: foodSummary(customDef('c_' + r.meta.last_row_id, food)) };
    }
    case 'list_my_foods':
      return { foods: mine.map(foodSummary), note: mine.length ? undefined : 'No foods of their own yet.' };
    case 'update_my_food': case 'delete_my_food': {
      const m = String(a.id || '').match(/^c_(\d+)$/);
      if (!m) throw new ToolError('Own foods have ids like "c_12". Catalog foods can’t be changed with this tool.');
      const row = await env.DB.prepare('SELECT data FROM custom_foods WHERE id = ? AND user_id = ?').bind(Number(m[1]), me.id).first();
      if (!row) throw new ToolError('None of the person’s foods has that id. Use list_my_foods.');
      if (name === 'delete_my_food') {
        await env.DB.prepare('DELETE FROM custom_foods WHERE id = ? AND user_id = ?').bind(Number(m[1]), me.id).run();
        return { deleted: a.id };
      }
      const d = JSON.parse(row.data);
      let food;
      try { food = cleanFood({ name: a.name ?? d.name, g: a.group ?? d.g, serv: a.serving ?? d.serv, kcal: a.kcal ?? d.kcal, p: a.protein ?? d.p, f: a.fat ?? d.f, c: a.carbs ?? d.c, icon: a.icon !== undefined ? iconFor(a.icon, a.group ?? d.g) : d.icon }); }
      catch (e) { throw new ToolError(e.message); }
      await env.DB.prepare('UPDATE custom_foods SET data = ?, updated_at = ? WHERE id = ? AND user_id = ?').bind(JSON.stringify(food), now(), Number(m[1]), me.id).run();
      return { updated: foodSummary(customDef(a.id, food)) };
    }
    case 'log_sleep': {
      const d = await loadDay(env, me, a.date);
      let sl;
      if (a.bed_time != null || a.wake_time != null) {
        const bed = parseTime(a.bed_time), wake = parseTime(a.wake_time);
        if (bed == null || wake == null) throw new ToolError('Give both bed_time and wake_time as 24-hour "HH:MM", e.g. "23:15" and "06:40".');
        if (bed === wake) throw new ToolError('Bed time and wake time are the same.');
        sl = cleanSleep({ bed, wake });
        if (sl.h > 16) throw new ToolError('That is over 16 hours of sleep. Check the times.');
      } else {
        const h = Number(a.hours);
        if (a.hours == null || !Number.isFinite(h) || h < 0 || h > 16) throw new ToolError('Give bed_time and wake_time, or hours between 0 and 16 (0 clears the night).');
        sl = cleanSleep({ h });
      }
      if (sl) d.sleep = sl; else delete d.sleep;
      await saveDay(env, me, a.date, d);
      const gd = goalsAt(goals, a.date);
      return { date: a.date, sleep: sleepOut(d, gd), everything_complete: complete(d) && sleepDone(d, gd) && moveDone(d, gd) };
    }
    case 'log_exercise': {
      const d = await loadDay(env, me, a.date), mv = { ...(d.move || {}) };
      const minutes = (v, what) => { const n = Number(v); if (v === null || !Number.isFinite(n) || n < 0 || n > 600) throw new ToolError(`${what} is between 0 and 600 minutes.`); return n; };
      let any = false;
      if (a.walk_minutes !== undefined) { mv.walk = minutes(a.walk_minutes, 'Walking'); any = true; }
      if (a.other_minutes !== undefined) { mv.other = minutes(a.other_minutes, 'Other activity'); any = true; }
      if (a.other_activity !== undefined) { mv.what = a.other_activity; any = true; }
      if (a.strength !== undefined) { mv.lift = a.strength === true; any = true; }
      if (!any) throw new ToolError('Give at least one of walk_minutes, other_minutes, other_activity or strength.');
      const clean = cleanMove(mv);
      if (clean) d.move = clean; else delete d.move;
      await saveDay(env, me, a.date, d);
      const gd = goalsAt(goals, a.date);
      return { date: a.date, exercise: exerciseOut(d, gd), everything_complete: complete(d) && sleepDone(d, gd) && moveDone(d, gd) };
    }
    case 'get_streaks': {
      const today = a.today;
      if (!DATE_RE.test(today || '') || Number.isNaN(Date.parse(today + 'T12:00:00Z'))) throw new ToolError('today looks like 2026-01-31.');
      const { results } = await env.DB.prepare('SELECT date, data FROM days WHERE user_id = ? AND date >= ? AND date <= ?').bind(me.id, addDays(today, -70), today).all();
      const days = {};
      for (const r of results) days[r.date] = JSON.parse(r.data);
      const st = JSON.parse(me.state), best = { food: st.best, sleep: st.bestSleep, move: st.bestMove, all: st.bestAll };
      const name = { food: 'food', sleep: 'sleep', move: 'exercise', all: 'everything' }, out = {};
      for (const k of KINDS) {
        const current = streakOf(days, k, goals, today);
        out[name[k]] = { current, best: Math.max(current, best[k] || 0), done_today: doneFor(k, days[today], goalsAt(goals, today)) };
      }
      return { today, streaks: out, goals: { bed_time: hhmm(goals.bed), wake_time: hhmm(goals.wake), sleep_hours: goals.sleep, exercise_minutes: goals.move }, rest_days: { food: st.tokens || 0, sleep: st.tokensSleep || 0, exercise: st.tokensMove || 0 }, note: 'Streaks count complete days in a row, looking back up to 70 days. A rest day keeps one streak going without adding to it. Each streak has its own rest days (up to 2): food earns one by planning a day ahead, sleep and exercise earn one at every 14-day streak.' };
    }
    case 'set_goals': {
      const range = { kcal: [1000, 6000], protein: [20, 400], exercise_minutes: [5, 300] };
      for (const [k, [lo, hi]] of Object.entries(range)) if (a[k] !== undefined && !(Number(a[k]) >= lo && Number(a[k]) <= hi)) throw new ToolError(`${k} is between ${lo} and ${hi}.`);
      const g = goalsOf(me), bed = a.bed_time === undefined ? undefined : parseTime(a.bed_time), wake = a.wake_time === undefined ? undefined : parseTime(a.wake_time);
      if (bed === null || wake === null) throw new ToolError('Times look like "23:00" (24-hour).');
      if ((bed ?? g.bed) === (wake ?? g.wake)) throw new ToolError('Bedtime and wake-up time can’t be the same.');
      const today = DATE_RE.test(a.today || '') && !Number.isNaN(Date.parse(a.today + 'T12:00:00Z')) ? a.today : new Date().toISOString().slice(0, 10);
      applyGoals(g, { kcal: a.kcal, p: a.protein, bed, wake, move: a.exercise_minutes }, today);
      await env.DB.prepare('UPDATE users SET goals = ? WHERE id = ?').bind(JSON.stringify(g), me.id).run();
      return { goals: { kcal: g.kcal, protein: g.p, bed_time: hhmm(g.bed), wake_time: hhmm(g.wake), sleep_hours: g.sleep, exercise_minutes: g.move } };
    }
    case 'get_friends_meals': {
      const data = await (await h.feed(env, me)).json();
      return {
        following: data.following,
        meals: data.items.map((x) => ({ handle: x.handle, name: x.name, date: x.date, meal: x.slot, eaten: x.eaten, cheers: x.cheers, you_cheered: x.cheered, foods: describeMeal(x.m, mine).items.map((i) => (i.servings !== 1 ? i.servings + '× ' : '') + i.name + (i.in_item ? ` (in item ${i.in_item})` : '')) })),
      };
    }
    case 'cheer_meal': {
      const req = new Request('https://mcp.local/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: a.handle, date: a.date, slot: a.meal }) });
      const res = await h.cheer(req, env, me), data = await res.json();
      if (!res.ok) throw new ToolError(data.error || 'That didn’t work.');
      return data;
    }
  }
  throw new ToolError(`Unknown tool ${name}.`);
}


/* ---------- Admin tools: change the shared catalog and pixel art without a redeploy ---------- */

const PALETTE_NAMES = { k: 'outline (dark brown)', r: 'red', R: 'dark red', o: 'orange', O: 'dark orange', y: 'yellow', Y: 'dark yellow', g: 'green', G: 'dark green', l: 'light green', b: 'brown', B: 'dark brown', w: 'white / highlight', W: 'light grey', p: 'pink', P: 'dark pink', t: 'tan', T: 'dark tan', u: 'light blue', U: 'blue', m: 'purple', s: 'salmon', c: 'cream' };
const PALETTE_TEXT = Object.entries(PALETTE_NAMES).map(([k, v]) => `${k}=${v} ${PAL[k]}`).join(', ');
const SPRITE_RULES = `Sprites are text grids, one row per line, at most 16×16 (12×12 is the house size; the app trims and centers them). "." is transparent. Letters are palette colors: ${PALETTE_TEXT}. Digits 1, 2, 3 make a template: they are filled from a color spec when used, e.g. "fruit:rR" fills 1 with r and 2 with R. House style: a 1-pixel "k" outline around every shape, a "w" highlight near the top-left, a darker shade on the bottom-right.`;

const ADMIN_TOOLS = [
  { name: 'admin_get_sprite', title: 'Get a sprite', description: 'Admin only, shared catalog. The text grid of a sprite and a picture of it. With colors (e.g. "fruit:rR") the picture shows a template filled in. Use it to study the house style before drawing.', inputSchema: { type: 'object', properties: { sprite: { type: 'string', description: 'Sprite name, optionally with :colors.' } }, required: ['sprite'] }, annotations: { readOnlyHint: true } },
  { name: 'admin_list_sprites', title: 'List sprites', description: 'Admin only, shared catalog. Every sprite name, marking templates (which take colors) and which foods use each.', inputSchema: { type: 'object', properties: {} }, annotations: { readOnlyHint: true } },
  { name: 'admin_draw_sprite', title: 'Draw a sprite', description: `Admin only, shared catalog. Create or redraw a sprite in the shared catalog, live for everyone (no redeploy). Returns a picture so you can check it. Set save to false to only preview. ${SPRITE_RULES}`, inputSchema: { type: 'object', properties: { name: { type: 'string', description: 'Lowercase name, e.g. "wing". Reusing a built-in name redraws it.' }, grid: { type: 'string', description: 'The rows, separated by newlines.' }, preview_colors: { type: 'string', description: 'For templates: colors to fill 1/2/3 in the preview, e.g. "oO".' }, save: { type: 'boolean', description: 'Default true.' } }, required: ['name', 'grid'] } },
  { name: 'admin_reset_sprite', title: 'Reset a sprite', description: 'Admin only, shared catalog. Undo admin changes to a sprite: built-in sprites go back to how they shipped; added sprites are deleted (only when no food uses them).', inputSchema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] }, annotations: { destructiveHint: true } },
  { name: 'admin_save_catalog_food', title: 'Add or change a catalog food', description: `Admin only, shared catalog. Add a food to the shared catalog that every user picks from, or change one (only the fields you give change). Live for everyone at once. For a food just for this person, use create_my_food instead. Nutrition is per serving; use real reference values (e.g. USDA). food_groups counts servings toward the daily targets (fruit 2, veg 3, grain 6, protein 5, dairy 3). sprite is a sprite name with optional colors ("wing:oO"); without one the food uses the sprite named like its id. form "bowl" foods are drawn as a bowl with fill colors and hold other foods. holds lets a food hold others: ${SHAPES.join(', ')}. preparations from: ${Object.keys(TF).join(', ')}. col is the food's 2-3 main palette letters (used for chopped/mashed looks).`, inputSchema: { type: 'object', properties: { id: { type: 'string', description: 'Lowercase id, e.g. "chicken_wings".' }, name: { type: 'string' }, group: { type: 'string', enum: ['fruit', 'veg', 'grain', 'protein', 'dairy', 'topping', 'drink', 'treat'] }, serving: { type: 'string' }, kcal: { type: 'number' }, protein: { type: 'number' }, fat: { type: 'number' }, carbs: { type: 'number' }, food_groups: { type: 'object' }, sprite: { type: 'string' }, col: { type: 'string' }, form: { type: 'string', enum: ['piece', 'drink', 'bowl'] }, holds: { type: 'string' }, fill: { type: 'array', items: { type: 'string' } }, preparations: { type: 'array', items: { type: 'string' } }, v: { type: 'object', description: 'Optional sprite per preparation, e.g. {"sliced": "banana_coins"}.' } }, required: ['id'] } },
  { name: 'admin_delete_catalog_food', title: 'Delete a catalog food', description: 'Admin only, shared catalog. mode "delete" (default) removes a food from the shared catalog for everyone: it leaves the lists and search, and meals that already have it still show it. mode "reset" undoes admin changes instead: a built-in food goes back to how it shipped (and comes back if it was deleted); an added food is removed. For the person’s own foods use delete_my_food.', inputSchema: { type: 'object', properties: { id: { type: 'string' }, mode: { type: 'string', enum: ['delete', 'reset'] } }, required: ['id'] }, annotations: { destructiveHint: true } },
];

async function adminTool(name, a, env) {
  switch (name) {
    case 'admin_get_sprite': {
      const [n] = String(a.sprite || '').split(':');
      if (!SPR[n]) throw new ToolError(`No sprite named "${n}". Use admin_list_sprites.`);
      const grid = SPR[n].trim().split('\n').map((r) => r.trim());
      return { sprite: n, template: /[123]/.test(SPR[n]), grid: grid.join('\n'), __image: b64png(await gridPNG(resolveGrid(a.sprite, SPR))) };
    }
    case 'admin_list_sprites': {
      const used = {};
      for (const f of Object.values(F)) { if (f.hidden) continue; const n = (f.spr || f.id).split(':')[0]; if (SPR[n]) (used[n] = used[n] || []).push(f.id); }
      return { sprites: SPRITES.map((n) => ({ name: n, template: /[123]/.test(SPR[n]), used_by: (used[n] || []).slice(0, 8) })) };
    }
    case 'admin_draw_sprite': {
      const grid = cleanGrid(a.grid);
      const preview = resolveGrid(String(a.name || 'x').replace(/[^a-z0-9_]/g, '') + (a.preview_colors ? ':' + a.preview_colors : ''), { ...SPR, [String(a.name || 'x').replace(/[^a-z0-9_]/g, '')]: grid });
      const saved = a.save === false ? null : await saveSprite(env, a.name, grid);
      const rows = grid.split('\n');
      return { name: a.name, saved: !!saved, size: `${Math.max(...rows.map((r) => r.length))}×${rows.length}`, template: /[123]/.test(grid), __image: b64png(await gridPNG(preview)) };
    }
    case 'admin_reset_sprite':
      return resetSprite(env, String(a.name || ''));
    case 'admin_save_catalog_food': {
      const { id, ...rest } = a;
      const f = await saveCatalogFood(env, String(id || ''), rest);
      const out = { saved: foodSummary(f), sprite: f.form === 'bowl' ? 'drawn as a bowl' : (f.spr || f.id) };
      if (f.form !== 'bowl') { try { out.__image = b64png(await gridPNG(resolveGrid(f.spr || f.id, (await getCatalog(env)).SPR))); } catch {} }
      return out;
    }
    case 'admin_delete_catalog_food':
      return removeFood(env, String(a.id || ''), a.mode || 'delete');
  }
  throw new ToolError(`Unknown tool ${name}.`);
}

const INSTRUCTIONS = `Play With Food is a cozy pixel-art food tracker. Each day has four meals: breakfast, lunch, dinner and snacks.
Dates are the person's local calendar dates (YYYY-MM-DD); use today's date from your own context.
To log food: search_foods to get ids, then add_to_meal. Foods that can hold things (bowls, bread, tortillas, pizza, salads, plates of pasta…) take other foods as contents, one level deep. Drinks sit on their own.
Planning ahead is encouraged: a day with breakfast, lunch and dinner planned is "fully planned", and marking every planned meal eaten (set_eaten) completes it and grows the food streak.
The app also tracks sleep and exercise. log_sleep records bedtime and wake-up time (or just hours), filed under the date the person woke up. log_exercise records walking minutes, other active minutes and whether they did a strength workout. Meeting the sleep goal (a goal bedtime and wake-up time) and the exercise goal (set_goals changes them) completes those parts of the day. There are four streaks: food, sleep, exercise, and everything (all three complete the same day). get_streaks shows them; get_days shows each day's sleep and exercise.
Friends see meals as pixel pictures. Foods always show their standard names. Never invent nutrition for catalog foods.
Two kinds of foods: the shared catalog everyone picks from, and each person's own foods (ids start with c_). create_my_food, update_my_food and delete_my_food only touch the person's own foods.`;
const ADMIN_NOTE = `\nThis person is an admin. The admin_ tools change the shared catalog and its pixel art for every user, live. Use them only when the person asks to change the catalog for everyone; for a food just for them, use create_my_food.`;

async function handle(msg, env, me, h) {
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return { jsonrpc: '2.0', id: msg?.id ?? null, error: { code: -32600, message: 'Invalid request' } };
  if (msg.id === undefined) return null; // notification
  const ok = (result) => ({ jsonrpc: '2.0', id: msg.id, result });
  switch (msg.method) {
    case 'initialize': {
      const want = msg.params?.protocolVersion;
      return ok({ protocolVersion: VERSIONS.includes(want) ? want : VERSIONS[0], capabilities: { tools: { listChanged: false } }, serverInfo: { name: 'playwithfood', title: 'Play With Food', version: '1.0.0', websiteUrl: 'https://food.io27.com' }, instructions: INSTRUCTIONS + (me.is_admin ? ADMIN_NOTE : '') });
    }
    case 'ping': return ok({});
    case 'tools/list': return ok({ tools: me.is_admin ? [...TOOLS, ...ADMIN_TOOLS] : TOOLS });
    case 'tools/call': {
      const name = msg.params?.name, args = msg.params?.arguments || {};
      if (![...TOOLS, ...ADMIN_TOOLS].some((t) => t.name === name)) return { jsonrpc: '2.0', id: msg.id, error: { code: -32602, message: `Unknown tool: ${name}` } };
      try {
        const out = await callTool(name, args, env, me, h);
        if (out && out.__image) {
          const { __image, ...rest } = out;
          return ok({ content: [{ type: 'text', text: JSON.stringify(rest) }, { type: 'image', data: __image, mimeType: 'image/png' }], structuredContent: rest });
        }
        return ok({ content: [{ type: 'text', text: JSON.stringify(out) }], structuredContent: out });
      } catch (e) {
        if (!(e instanceof ToolError)) console.error(e);
        return ok({ content: [{ type: 'text', text: e instanceof ToolError ? e.message : 'Something went wrong on the server. Try again.' }], isError: true });
      }
    }
    case 'resources/list': return ok({ resources: [] });
    case 'prompts/list': return ok({ prompts: [] });
    default: return { jsonrpc: '2.0', id: msg.id, error: { code: -32601, message: `Method not found: ${msg.method}` } };
  }
}

export async function mcp(req, env, url, h) {
  if (req.method !== 'POST') return cors(new Response(null, { status: 405, headers: { allow: 'POST, OPTIONS' } }));
  const me = await bearerUser(req, env);
  if (!me) {
    return cors(json({ error: 'invalid_token', error_description: 'Sign in to Play With Food to use these tools.' }, 401, {
      'www-authenticate': `Bearer realm="playwithfood", resource_metadata="${url.origin}/.well-known/oauth-protected-resource", scope="meals"`,
    }));
  }
  let body;
  try { const text = await req.text(); if (text.length > 256 * 1024) throw 0; body = JSON.parse(text); }
  catch { return cors(json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, 400)); }
  const batch = Array.isArray(body);
  const out = [];
  for (const msg of batch ? body.slice(0, 20) : [body]) { const r = await handle(msg, env, me, h); if (r) out.push(r); }
  if (!out.length) return cors(new Response(null, { status: 202 }));
  return cors(json(batch ? out : out[0]));
}
