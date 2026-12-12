// Shared helpers for the API, OAuth and MCP: responses, hashing, sessions, sign-in, validation.

const COOKIE = 'pwf_s';
const SESSION_DAYS = 60;
// PBKDF2 cost is limited by the Workers free plan's per-request CPU budget.
const PBKDF2_ITER = 25000;
const MAX_FAILS = 5, LOCK_MS = 5 * 60 * 1000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const HANDLE_RE = /^[a-z0-9_]{3,20}$/i;
const SLOTS = ['breakfast', 'lunch', 'dinner', 'snacks'];

const enc = new TextEncoder();
const now = () => Date.now();

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      ...headers,
    },
  });
}
const fail = (message, status = 400) => json({ error: message }, status);

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function sha256(s) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ITER }, key, 256);
  return new Uint8Array(bits);
}
function sameBytes(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

function cookieValue(req, name) {
  const raw = req.headers.get('cookie') || '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}
function sessionCookie(token, maxAge) {
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

export const randomToken = () => b64(crypto.getRandomValues(new Uint8Array(32))).replace(/[+/=]/g, (c) => ({ '+': '-', '/': '_', '=': '' }[c]));

async function startSession(env, userId) {
  const token = randomToken();
  await env.DB.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .bind(await sha256(token), userId, now() + SESSION_DAYS * 864e5).run();
  return sessionCookie(token, SESSION_DAYS * 86400);
}

async function currentUser(req, env) {
  const token = cookieValue(req, COOKIE);
  if (!token) return null;
  const row = await env.DB.prepare(
    'SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?'
  ).bind(await sha256(token), now()).first();
  return row || null;
}

function publicUser(u) {
  return { handle: u.handle, name: u.name, avatar: u.avatar };
}
function ownUser(u) {
  return { ...publicUser(u), goals: goalsOf(u), state: JSON.parse(u.state), admin: !!u.is_admin };
}
/* Daily goals. Sleep (hours) and exercise (minutes) have defaults, so older accounts need no migration. */
/* Times are minutes after midnight. The sleep goal is a bedtime and a wake-up time; goals.sleep (hours) follows from them. */
const DEFAULT_GOALS = { kcal: 2000, p: 100, bed: 23 * 60, wake: 7 * 60, move: 30 };
const sleepHours = (bed, wake) => ((wake - bed + 1440) % 1440) / 60;
const goalsOf = (u) => { const g = { ...DEFAULT_GOALS, ...JSON.parse(u.goals) }; g.sleep = sleepHours(g.bed, g.wake); return g; };
const hhmm = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
/* "22:30" or "10:30 pm" to minutes after midnight, or null. */
function parseTime(t) {
  const m = String(t ?? '').trim().toLowerCase().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
  if (!m) return null;
  let h = +m[1]; const min = +(m[2] || 0);
  if (m[3]) { if (h < 1 || h > 12) return null; h = (h % 12) + (m[3] === 'pm' ? 12 : 0); }
  return h <= 23 && min <= 59 ? h * 60 + min : null;
}
/* Goal history. Changing the bedtime, wake-up time or exercise goal must not rewrite past days, so each change is recorded as
   goals.hist = [{from: 'YYYY-MM-DD', bed, wake, move}, ...] (oldest first). The first entry has from '0000-00-00' and holds the goal
   before the first change. A day is judged by the entry in force on its date (goalsAt); a change takes effect from the date it was made. */
const NO_DATE = '0000-00-00';
function recordGoalChange(goals, before, from) {
  let h = (goals.hist || []).filter((e) => e.from !== from);
  if (!h.length) h.push({ from: NO_DATE, bed: before.bed, wake: before.wake, move: before.move });
  h.push({ from, bed: goals.bed, wake: goals.wake, move: goals.move });
  h.sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0));
  if (h.length > 40) { h = h.slice(-40); h[0] = { ...h[0], from: NO_DATE }; }
  goals.hist = h;
}
/* The goals in force on a date. */
function goalsAt(g, date) {
  let e = null;
  for (const x of (g && g.hist) || []) { if (x.from <= date) e = x; else break; }
  return e ? { ...g, bed: e.bed, wake: e.wake, move: e.move, sleep: sleepHours(e.bed, e.wake) } : g;
}
/* Applies goal changes in place, ignoring anything out of range. `from` is the local date the change is made, for the history. Returns the goals. */
function applyGoals(goals, g, from) {
  if (!g || typeof g !== 'object') return goals;
  const before = { bed: goals.bed, wake: goals.wake, move: goals.move };
  const k = Number(g.kcal), p = Number(g.p), bed = Number(g.bed), wake = Number(g.wake), m = Number(g.move);
  if (k >= 1000 && k <= 6000) goals.kcal = Math.round(k);
  if (p >= 20 && p <= 400) goals.p = Math.round(p);
  if (g.bed != null && bed >= 0 && bed < 1440) goals.bed = Math.round(bed / 5) * 5 % 1440;
  if (g.wake != null && wake >= 0 && wake < 1440) goals.wake = Math.round(wake / 5) * 5 % 1440;
  if (m >= 5 && m <= 300) goals.move = Math.round(m / 5) * 5;
  goals.sleep = sleepHours(goals.bed ?? DEFAULT_GOALS.bed, goals.wake ?? DEFAULT_GOALS.wake);
  if (from && DATE_RE.test(from) && (goals.bed !== before.bed || goals.wake !== before.wake || goals.move !== before.move)) recordGoalChange(goals, before, from);
  return goals;
}
const visOf = (u) => { try { return JSON.parse(u.state).vis || 'followers'; } catch { return 'followers'; } };

async function readJSON(req, maxBytes = 64 * 1024) {
  const text = await req.text();
  if (text.length > maxBytes) throw new Error('Request is too large.');
  try { return JSON.parse(text || '{}'); } catch { throw new Error('Request body is not valid JSON.'); }
}
function cleanText(s, max) {
  return String(s ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, max);
}
const isoDaysAgo = (n) => new Date(now() - n * 864e5).toISOString().slice(0, 10);

/* Checks a handle and password, with the same lockout as the app's sign-in. Returns {user} or {error, status}. */
async function checkLogin(env, handleIn, passwordIn) {
  const handle = cleanText(handleIn, 20).toLowerCase();
  const password = String(passwordIn || '').slice(0, 200);
  const user = await env.DB.prepare('SELECT * FROM users WHERE handle = ?').bind(handle).first();
  const wrong = { error: 'That handle and password don’t match.', status: 401 };
  if (!user) { await hashPassword(password, new Uint8Array(16)); return wrong; }
  if (user.locked_until > now()) return { error: 'Too many tries. Wait a few minutes and try again.', status: 429 };
  const hash = await hashPassword(password, unb64(user.pw_salt));
  if (!sameBytes(hash, unb64(user.pw_hash))) {
    const fails = user.fail_count + 1;
    await env.DB.prepare('UPDATE users SET fail_count = ?, locked_until = ? WHERE id = ?')
      .bind(fails >= MAX_FAILS ? 0 : fails, fails >= MAX_FAILS ? now() + LOCK_MS : 0, user.id).run();
    return wrong;
  }
  await env.DB.prepare('UPDATE users SET fail_count = 0, locked_until = 0 WHERE id = ?').bind(user.id).run();
  return { user };
}

function validDay(d) {
  if (!d || typeof d !== 'object') return false;
  for (const s of SLOTS) {
    const m = d[s];
    if (m === undefined) continue;
    if (!m || !Array.isArray(m.items) || m.items.length > 40) return false;
  }
  return true;
}

/* ---------- Sleep and exercise ----------
   A day can also carry  sleep: {h, bed, wake}  (hours slept the night before; bed and wake are minutes after midnight,
   and h follows from them. Entries made by hours alone have no bed or wake)
   and  move: {walk, other, what, lift}  (walking minutes, other minutes with an optional name, strength workout done). */
const mins = (v) => { const n = Math.round(Number(v)); return n > 0 ? Math.min(n, 600) : 0; };
function cleanSleep(s) {
  if (!s || typeof s !== 'object') return null;
  const t = (v) => (v != null && Number.isInteger(+v) && +v >= 0 && +v < 1440 ? +v : null), bed = t(s.bed), wake = t(s.wake);
  if (bed != null && wake != null && bed !== wake) return { h: Math.round(sleepHours(bed, wake) * 100) / 100, bed, wake };
  const h = Math.round(Number(s.h) * 4) / 4;
  return h > 0 && h <= 16 ? { h } : null;
}
function cleanMove(m) {
  if (!m || typeof m !== 'object') return null;
  const o = {};
  if (mins(m.walk)) o.walk = mins(m.walk);
  if (mins(m.other)) { o.other = mins(m.other); const what = cleanText(m.what, 30); if (what) o.what = what; }
  if (m.lift) o.lift = true;
  return Object.keys(o).length ? o : null;
}
/* Copy of a day with its sleep and exercise tidied; empty ones are dropped. */
function cleanDay(d) {
  if (!d || typeof d !== 'object') return d;
  const out = { ...d }, sl = cleanSleep(d.sleep), mv = cleanMove(d.move);
  if (sl) out.sleep = sl; else delete out.sleep;
  if (mv) out.move = mv; else delete out.move;
  return out;
}
const emptyDay = (d) => SLOTS.every((s) => !d[s] || !d[s].items.length) && !d.rest && !d.restSleep && !d.restMove && !d.sleep && !d.move;

/* What counts as done. Food: breakfast, lunch and dinner planned and every planned meal eaten.
   Sleep: at least the sleep goal. Exercise: a strength workout, or walking plus other minutes reaching the goal. */
const foodDone = (d) => !!d && ['breakfast', 'lunch', 'dinner'].every((s) => d[s] && d[s].items.length)
  && SLOTS.every((s) => !d[s] || !d[s].items.length || d[s].eaten);
/* Minutes after noon, so bedtimes either side of midnight compare in order (23:00 is before 01:00). */
const afterNoon = (m) => (m - 720 + 1440) % 1440;
const GRACE = 30; // minutes of slack on bedtime and on sleep length
const sleepDone = (d, g) => !!(d && d.sleep && d.sleep.h * 60 >= g.sleep * 60 - GRACE
  && (d.sleep.bed == null || afterNoon(d.sleep.bed) <= afterNoon(g.bed) + GRACE));
const activeMinutes = (d) => (d && d.move ? (d.move.walk || 0) + (d.move.other || 0) : 0);
const moveDone = (d, g) => !!(d && d.move && (d.move.lift || activeMinutes(d) >= g.move));
const KINDS = ['food', 'sleep', 'move', 'all'];
function doneFor(kind, d, g) {
  if (kind === 'food') return foodDone(d);
  if (kind === 'sleep') return sleepDone(d, g);
  if (kind === 'move') return moveDone(d, g);
  return foodDone(d) && sleepDone(d, g) && moveDone(d, g);
}
/* Rest days are per streak: d.rest covers food, d.restSleep covers sleep, d.restMove covers exercise.
   A day is 'done', 'rest' (covered by a rest day) or 'miss'. For everything, each part must be done or covered. */
const REST_KEY = { food: 'rest', sleep: 'restSleep', move: 'restMove' };
function statusFor(kind, d, g) {
  if (kind === 'all') {
    const ps = ['food', 'sleep', 'move'].map((k) => statusFor(k, d, g));
    return ps.every((x) => x === 'done') ? 'done' : ps.every((x) => x !== 'miss') ? 'rest' : 'miss';
  }
  return doneFor(kind, d, g) ? 'done' : d && d[REST_KEY[kind]] ? 'rest' : 'miss';
}
const addDays = (date, n) => new Date(Date.parse(date + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
/* Complete days in a row ending today (or yesterday), each judged by the goals in force on its date. Rest days keep a streak going without adding to it. */
function streakOf(days, kind, g, today) {
  let n = 0;
  for (let i = 1; i <= 400; i++) {
    const date = addDays(today, -i), st = statusFor(kind, days[date], goalsAt(g, date));
    if (st === 'done') n++; else if (st === 'rest') continue; else break;
  }
  return n + (doneFor(kind, days[today], goalsAt(g, today)) ? 1 : 0);
}

async function canSee(env, viewer, owner) {
  if (viewer.id === owner.id) return true;
  const vis = visOf(owner);
  if (vis === 'public') return true;
  if (vis === 'me') return false;
  const f = await env.DB.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = ?').bind(viewer.id, owner.id).first();
  return !!f;
}

const FOOD_GROUPS = ['fruit','veg','grain','protein','dairy','topping','drink','treat'];
function cleanFood(b) {
  const num = (v, max) => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n * 10) / 10 : 0; };
  const name = cleanText(b.name, 40);
  if (!name) throw new Error('Give the food a name.');
  const icon = cleanText(b.icon, 40);
  if (!/^[a-z0-9_]+(:[a-zA-Z]{1,3})?$/.test(icon)) throw new Error('Pick an icon for the food.');
  return {
    name, icon,
    g: FOOD_GROUPS.includes(b.g) ? b.g : 'treat',
    serv: cleanText(b.serv, 30) || '1 serving',
    kcal: num(b.kcal, 5000), p: num(b.p, 500), f: num(b.f, 500), c: num(b.c, 1000),
  };
}

export { COOKIE, SESSION_DAYS, PBKDF2_ITER, DATE_RE, HANDLE_RE, SLOTS, enc, now, json, fail, b64, unb64, sha256, hashPassword, sameBytes, cookieValue, sessionCookie, startSession, currentUser, publicUser, ownUser, goalsOf, goalsAt, applyGoals, DEFAULT_GOALS, sleepHours, hhmm, parseTime, visOf, readJSON, cleanText, isoDaysAgo, checkLogin, validDay, cleanDay, cleanSleep, cleanMove, emptyDay, foodDone, sleepDone, moveDone, activeMinutes, doneFor, statusFor, REST_KEY, streakOf, addDays, KINDS, canSee, FOOD_GROUPS, cleanFood };
