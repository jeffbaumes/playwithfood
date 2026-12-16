// Days on the server: reading them, and changing them without losing anyone's work.
// A day is one row of JSON. A change reads the row, changes it and writes it back only if nobody wrote it in between (the version number);
// if someone did, it reads again and redoes the change. Each change from the app has an id, so one sent twice is applied once.

import { now, fail, DATE_RE, SLOTS, cleanDay, emptyDay, ItemError } from './lib.js';
import { customFood, cfOf, applyOp, backfill, needsBackfill, RuleError } from '../public/shared.js';
import { getCatalog } from './catalogdb.js';

export const MAX_DAY_BYTES = 96 * 1024;

/* The foods a rule can look up: the shared catalog, plus the person's own foods (ids like c_12). */
export async function foodCtx(env, userId) {
  const cat = await getCatalog(env);
  const { results } = await env.DB.prepare('SELECT id, data FROM custom_foods WHERE user_id = ? LIMIT 300').bind(userId).all();
  const mine = new Map(results.map((r) => ['c_' + r.id, customFood('c_' + r.id, JSON.parse(r.data))]));
  return { food: (id) => mine.get(id) || cat.F[id], mine, cat };
}

/* Days in a date range, oldest first. Days saved before meals kept their food details get them now (once), using the foods as they are. */
export async function readDays(env, userId, from, to, { limit = 400, ctx, fill = true } = {}) {
  const { results } = await env.DB.prepare('SELECT date, data, version FROM days WHERE user_id = ? AND date >= ? AND date <= ? ORDER BY date LIMIT ?').bind(userId, from, to, limit).all();
  const days = {};
  let c = ctx;
  for (const r of results) {
    const d = JSON.parse(r.data);
    if (fill && needsBackfill(d)) {
      c = c || await foodCtx(env, userId);
      if (backfill(d, c)) {
        await env.DB.prepare('UPDATE days SET data = ?, version = version + 1 WHERE user_id = ? AND date = ? AND version = ?').bind(JSON.stringify(d), userId, r.date, r.version).run();
      }
    }
    days[r.date] = d;
  }
  return days;
}

const ensureSlots = (d) => { for (const s of SLOTS) if (!d[s] || !Array.isArray(d[s].items)) d[s] = { items: [], eaten: false }; return d; };

/* Reads a day, runs mutate(day) on it, and saves the result, retrying if another change got in first. mutate may throw RuleError/ItemError.
   Returns {day, before, duplicate}. */
export async function changeDay(env, userId, date, mutate, { changeId } = {}) {
  if (!DATE_RE.test(date)) throw new RuleError('That date isn’t valid.');
  for (let attempt = 0; attempt < 6; attempt++) {
    const row = await env.DB.prepare('SELECT data, version FROM days WHERE user_id = ? AND date = ?').bind(userId, date).first();
    if (changeId) {
      const seen = await env.DB.prepare('SELECT 1 FROM applied_changes WHERE user_id = ? AND id = ?').bind(userId, changeId).first();
      if (seen) { const cur = row ? JSON.parse(row.data) : {}; return { day: ensureSlots(cur), before: ensureSlots(structuredClone(cur)), duplicate: true }; }
    }
    const cur = ensureSlots(row ? JSON.parse(row.data) : {});
    const before = structuredClone(cur);
    const next = structuredClone(cur);
    await mutate(next);
    const data = cleanDay(next);
    const text = JSON.stringify(data);
    if (text.length > MAX_DAY_BYTES) throw new RuleError('That day has too much in it.');
    const stmts = [];
    if (emptyDay(data)) {
      if (!row) return { day: ensureSlots(data), before };
      stmts.push(env.DB.prepare('DELETE FROM days WHERE user_id = ? AND date = ? AND version = ?').bind(userId, date, row.version));
    } else if (row) {
      stmts.push(env.DB.prepare('UPDATE days SET data = ?, updated_at = ?, version = version + 1 WHERE user_id = ? AND date = ? AND version = ?').bind(text, now(), userId, date, row.version));
    } else {
      stmts.push(env.DB.prepare('INSERT OR IGNORE INTO days (user_id, date, data, updated_at, version) VALUES (?, ?, ?, ?, 1)').bind(userId, date, text, now()));
    }
    if (changeId) stmts.push(env.DB.prepare('INSERT OR IGNORE INTO applied_changes (user_id, id, at) SELECT ?, ?, ? WHERE changes() > 0').bind(userId, changeId, now()));
    const res = await env.DB.batch(stmts);
    if (res[0].meta.changes > 0) {
      if (changeId && Math.random() < 0.02) await env.DB.prepare('DELETE FROM applied_changes WHERE at < ?').bind(now() - 7 * 864e5).run();
      return { day: ensureSlots(data), before };
    }
  }
  throw new RuleError('That day is changing a lot right now. Try again in a moment.');
}

/* Change the food in every past day that has it (only when the person asks: normally old days keep the food as it was when logged). */
export async function updatePastDays(env, userId, id, food) {
  const key = 'c_' + id;
  const { results } = await env.DB.prepare('SELECT date FROM days WHERE user_id = ? AND data LIKE ? LIMIT 800').bind(userId, `%"id":"${key}"%`).all();
  for (const r of results) {
    await changeDay(env, userId, r.date, (d) => { for (const s of SLOTS) for (const it of (d[s] && d[s].items) || []) if (it.id === key) it.cf = cfOf(customFood(key, food)); });
  }
  return results.length;
}
/* The ops of one change from the app. */
export const applyOps = (ops, ctx) => (day) => { for (const op of ops) applyOp(day, op, ctx); };

export { RuleError, ItemError };
