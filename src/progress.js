// What follows from a change to a day: streaks, rest days, best streaks, comebacks and badges. The server works these out from the full
// history and is the only place that spends or earns rest days. The app asks (POST /api/settle) and shows what comes back.

import { now, goalsOf } from './lib.js';
import { addDays, KINDS, REST_KEY, TOKEN_KEY, EARNED_KEY, BEST_KEY, GROUPS, statusFor, doneFor, foodDone, planned, goalsAt, streakBefore, restPlan, badgeList, nutOf, validDate } from '../public/shared.js';
import { readDays, foodCtx, changeDay } from './days.js';

const WINDOWS = [120, 500, 2000, 6000];
const loadWindow = (env, userId, today, size) => readDays(env, userId, addDays(today, -size), today, { limit: size + 8, fill: false });

/* Streaks as of the day before `today` (so they don't depend on today still being open), from as much history as it takes. */
export async function streaksBefore(env, userId, goals, today) {
  for (let i = 0; i < WINDOWS.length; i++) {
    const size = WINDOWS[i], days = await loadWindow(env, userId, today, size), dayAt = (d) => days[d] || null;
    const before = {}; let open = false;
    for (const k of KINDS) { const r = streakBefore(dayAt, k, goals, today, size); before[k] = r.n; open = open || r.open; }
    if (!open || i === WINDOWS.length - 1) return { before, days, dayAt, size };
  }
}
const tally = (w, goals, today) => { const before = {}; for (const k of KINDS) before[k] = streakBefore(w.dayAt, k, goals, today, w.size).n; return before; };

/* The longest run of each streak in all the person's history (once, to fix best streaks that stopped at 70). */
async function bestsFromHistory(env, userId, goals) {
  const { results } = await env.DB.prepare('SELECT MIN(date) AS a, MAX(date) AS b FROM days WHERE user_id = ?').bind(userId).all();
  const { a, b } = results[0] || {};
  const best = { food: 0, sleep: 0, move: 0, all: 0 };
  if (!a) return best;
  const days = await readDays(env, userId, a, b, { limit: 6000, fill: false });
  const run = { food: 0, sleep: 0, move: 0, all: 0 };
  for (let date = a, n = 0; date <= b && n < 6000; date = addDays(date, 1), n++) {
    for (const k of KINDS) {
      const st = statusFor(k, days[date] || null, goalsAt(goals, date));
      if (st === 'done') run[k]++; else if (st === 'miss') run[k] = 0;
      best[k] = Math.max(best[k], run[k]);
    }
  }
  return best;
}

const counts = (env, id) => env.DB.prepare('SELECT (SELECT COUNT(*) FROM follows WHERE follower_id = ?1) AS following, (SELECT COUNT(*) FROM follows WHERE followee_id = ?1 AND status = \'ok\') AS followers').bind(id).first();

/* Brings a person's progress up to date for `today` (their local date): spends rest days on missed days, earns rest days, records best
   streaks, comebacks and badges, and says what happened. hint.became says which of today's goals this very change completed. */
export async function settle(env, me, today, hint = {}) {
  const goals = goalsOf(me);
  const fresh = await env.DB.prepare('SELECT state FROM users WHERE id = ?').bind(me.id).first();
  const st = JSON.parse(fresh ? fresh.state : me.state);
  const events = [], changed = {};
  const tok = { food: st.tokens || 0, sleep: st.tokensSleep || 0, move: st.tokensMove || 0 };
  const w = await streaksBefore(env, me.id, goals, today);
  const flag = async (date, key) => { const r = await changeDay(env, me.id, date, (d) => { d[key] = true; }); w.days[date] = r.day; changed[date] = r.day; };

  // Rest days: each one covers one missed day.
  for (const kind of ['food', 'sleep', 'move']) {
    const plan = restPlan(w.dayAt, kind, goals, today, tok[kind]);
    for (const date of plan) await flag(date, REST_KEY[kind]);
    if (plan.length) { tok[kind] -= plan.length; events.push({ type: 'rest', kind, days: plan.length }); }
  }
  // Sleep and exercise rest days are earned at every 14-day streak, up to 2. Looks back a week so a milestone logged elsewhere still counts.
  for (const kind of ['sleep', 'move']) {
    for (let i = 0; i <= 6; i++) {
      const date = addDays(today, -i), d = w.dayAt(date);
      if (d && !d[EARNED_KEY[kind]] && doneFor(kind, d, goalsAt(goals, date)) && (streakBefore(w.dayAt, kind, goals, date, w.size - 8).n + 1) % 14 === 0) {
        await flag(date, EARNED_KEY[kind]);
        tok[kind] = Math.min(2, tok[kind] + 1); events.push({ type: 'earned', kind });
      }
    }
  }
  // Planning a day ahead earns a food rest day (once per day).
  const future = await readDays(env, me.id, addDays(today, 1), addDays(today, 60), { limit: 60, fill: false });
  let plannedAhead = false;
  for (const [date, d] of Object.entries(future)) {
    if (!planned(d)) continue;
    plannedAhead = true;
    if (!d.tokenGiven) { await flag(date, 'tokenGiven'); const had = tok.food; tok.food = Math.min(2, tok.food + 1); events.push({ type: 'planned', earned: had < 2 }); }
  }

  const before = tally(w, goals, today), todayDay = w.dayAt(today), g = goalsAt(goals, today);
  const done = Object.fromEntries(KINDS.map((k) => [k, doneFor(k, todayDay, g)]));
  const current = Object.fromEntries(KINDS.map((k) => [k, before[k] + (done[k] ? 1 : 0)]));
  const best = {};
  const scan = st.bestScan ? null : await bestsFromHistory(env, me.id, goals);
  for (const k of KINDS) best[k] = Math.max(st[BEST_KEY[k]] || 0, current[k], scan ? scan[k] : 0);

  // What this change completed today.
  const became = hint.became || {};
  let comebacks = st.comebacks || 0;
  if (became.food) {
    const y = addDays(today, -1), yd = w.dayAt(y);
    const old = await env.DB.prepare("SELECT 1 FROM days WHERE user_id = ? AND date < ? AND data LIKE '%\"items\":[{%' LIMIT 1").bind(me.id, y).first();
    const comeback = !!old && !foodDone(yd) && !(yd && yd.rest);
    if (comeback) comebacks++;
    events.push({ type: 'complete', kind: 'food', streak: current.food, comeback, all: done.all, allStreak: current.all });
  } else if (became.all) events.push({ type: 'complete', kind: 'all', streak: current.all });
  else if (became.sleep) events.push({ type: 'goal', kind: 'sleep', streak: current.sleep });
  else if (became.move) events.push({ type: 'goal', kind: 'move', streak: current.move });

  // Badges.
  const [c, anyMeal] = await Promise.all([counts(env, me.id), env.DB.prepare("SELECT 1 AS x FROM days WHERE user_id = ? AND data LIKE '%\"items\":[{%' LIMIT 1").bind(me.id).first()]);
  let rainbow = false;
  if (todayDay && Object.values(todayDay).some((m) => m && m.items && m.items.length)) {
    const ctx = await foodCtx(env, me.id), gs = nutOf(['breakfast', 'lunch', 'dinner', 'snacks'].flatMap((s) => (todayDay[s] ? todayDay[s].items : [])), ctx).gs;
    rainbow = GROUPS.every((x) => (gs[x.k] || 0) >= x.t);
  }
  const list = badgeList({ anyMeal: !!anyMeal || (todayDay && Object.values(todayDay).some((m) => m && m.items && m.items.length)), best, plannedAhead, rainbow, comebacks, following: c.following, followers: c.followers });
  const earned = new Set(Array.isArray(st.badges) ? st.badges : []);
  const fresh2 = list.filter((b) => b.v >= b.t && !earned.has(b.id));
  if (Array.isArray(st.badges)) for (const b of fresh2) events.push({ type: 'badge', id: b.id });
  const badges = [...new Set([...earned, ...list.filter((b) => b.v >= b.t).map((b) => b.id)])];

  const patch = { tokens: tok.food, tokensSleep: tok.sleep, tokensMove: tok.move, comebacks, badges, bestScan: 1 };
  for (const k of KINDS) patch[BEST_KEY[k]] = best[k];
  const same = Object.keys(patch).every((k) => JSON.stringify(patch[k]) === JSON.stringify(st[k]));
  if (!same) await env.DB.prepare('UPDATE users SET state = json_patch(state, ?) WHERE id = ?').bind(JSON.stringify(patch), me.id).run();

  const status = {
    today,
    streaks: Object.fromEntries(KINDS.map((k) => [k, { before: before[k], current: current[k], done: done[k] }])),
    tokens: { food: tok.food, sleep: tok.sleep, move: tok.move }, best, comebacks,
    badges: list.map((b) => ({ ...b, got: badges.includes(b.id) })),
  };
  return { status, events, days: changed };
}

/* Streaks to show on someone's profile (read only): as of today, from the full history. */
export async function streaksNow(env, user, today) {
  const goals = goalsOf(user), w = await streaksBefore(env, user.id, goals, today), g = goalsAt(goals, today), d = w.dayAt(today);
  return Object.fromEntries(KINDS.map((k) => [k, w.before[k] + (doneFor(k, d, g) ? 1 : 0)]));
}

/* The person's own local date, from the app. Only a day either side of the server's date is believed (time zones differ by under a day). */
export function localToday(value) {
  const utc = new Date(now()).toISOString().slice(0, 10);
  if (!validDate(value)) return utc;
  const off = Math.abs(Date.parse(value + 'T12:00:00Z') - Date.parse(utc + 'T12:00:00Z')) / 864e5;
  return off <= 1 ? value : utc;
}
