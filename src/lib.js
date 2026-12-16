// Shared helpers for the API, OAuth and MCP: responses, hashing, sessions, sign-in, validation.
import { SLOTS, DATE_RE, TF, MAX_SERVINGS, FOOD_GROUPS, cleanText, DEFAULT_GOALS, sleepHours, normGoals, recordGoalChange, goalsAt, applyGoals, cleanSleep, cleanMove, foodDone, sleepDone, moveDone, activeMinutes, doneFor, statusFor, REST_KEY, KINDS, addDays, cleanNv, cleanGs } from '../public/shared.js';

const COOKIE = 'pwf_s';
const SESSION_DAYS = 60;
// PBKDF2 cost is limited by the Workers free plan's per-request CPU budget.
/* PBKDF2 rounds for new hashes. Each person's own count is in users.pw_iter; hashes made with fewer are redone at sign-in. */
const PBKDF2_ITER = 100000;
const LEGACY_ITER = 25000;
const MAX_FAILS = 5, LOCK_MS = 5 * 60 * 1000;
const HANDLE_RE = /^[a-z0-9_]{3,20}$/i;

/* An error whose message is meant for the person (the API shows it as is; other errors become "Something went wrong"). */
class UserError extends Error { constructor(message, status = 400) { super(message); this.status = status; } }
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
async function hashPassword(password, salt, iterations = PBKDF2_ITER) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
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
/* Daily goals live in shared.js; goalsOf fills in the defaults for older accounts. */
const goalsOf = (u) => normGoals(JSON.parse(u.goals));
const hhmm = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
/* "22:30" or "10:30 pm" to minutes after midnight, or null. */
function parseTime(t) {
  const m = String(t ?? '').trim().toLowerCase().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
  if (!m) return null;
  let h = +m[1]; const min = +(m[2] || 0);
  if (m[3]) { if (h < 1 || h > 12) return null; h = (h % 12) + (m[3] === 'pm' ? 12 : 0); }
  return h <= 23 && min <= 59 ? h * 60 + min : null;
}
const visOf = (u) => { try { return JSON.parse(u.state).vis || 'followers'; } catch { return 'followers'; } };

async function readJSON(req, maxBytes = 64 * 1024) {
  const text = await req.text();
  if (text.length > maxBytes) throw new UserError('Request is too large.');
  try { return JSON.parse(text || '{}'); } catch { throw new UserError('Request body is not valid JSON.'); }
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
  const iter = user.pw_iter || LEGACY_ITER;
  const hash = await hashPassword(password, unb64(user.pw_salt), iter);
  if (!sameBytes(hash, unb64(user.pw_hash))) {
    const fails = user.fail_count + 1;
    await env.DB.prepare('UPDATE users SET fail_count = ?, locked_until = ? WHERE id = ?')
      .bind(fails >= MAX_FAILS ? 0 : fails, fails >= MAX_FAILS ? now() + LOCK_MS : 0, user.id).run();
    return wrong;
  }
  await env.DB.prepare('UPDATE users SET fail_count = 0, locked_until = 0 WHERE id = ?').bind(user.id).run();
  if (iter < PBKDF2_ITER) { // we have the password in hand: store it again, stronger
    const salt = crypto.getRandomValues(new Uint8Array(16));
    await env.DB.prepare('UPDATE users SET pw_hash = ?, pw_salt = ?, pw_iter = ? WHERE id = ?').bind(b64(await hashPassword(password, salt)), b64(salt), PBKDF2_ITER, user.id).run();
  }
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

/* ---------- Items inside meals ----------
   An item is {k, id, q, tf?, label?, in?, cf?, nv?}. cleanItems returns a tidy copy of a list of items, or throws a
   ItemError (a message people may see) if the list can't be made safe. Anything it doesn't know is dropped. */
class ItemError extends UserError {}
function cleanItems(items) {
  if (!Array.isArray(items) || items.length > 40) throw new ItemError('A meal can hold at most 40 items.');
  const num = (v, max) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.min(Math.round(n * 10) / 10, max) : 0; };
  const out = [], seen = new Set();
  for (const it of items) {
    if (!it || typeof it !== 'object' || Array.isArray(it)) throw new ItemError('That meal doesn’t look right.');
    const o = { k: 0, id: '', q: 0, tf: null };
    if (typeof it.id !== 'string' || !/^[a-z0-9_]{1,40}$/.test(it.id) || it.id in Object.prototype) throw new ItemError('A food in that meal has an odd id.');
    o.id = it.id;
    const q = typeof it.q === 'number' ? it.q : NaN;
    if (!(q > 0)) throw new ItemError('Servings have to be a number above 0.');
    o.q = Math.min(Math.round(q * 100) / 100, MAX_SERVINGS);
    // k: whole number. A repeat (older apps could make them) gets a fresh number; `in` keeps pointing at the first.
    if (!Number.isInteger(it.k) || it.k < 0 || it.k > 1e9) throw new ItemError('That meal doesn’t look right.');
    o.k = it.k;
    o._dup = seen.has(it.k); seen.add(it.k);
    if (typeof it.tf === 'string' && Object.hasOwn(TF, it.tf)) o.tf = it.tf; // otherwise null, as the app writes it
    if (it.label != null) { const l = cleanText(typeof it.label === 'string' ? it.label : '', 40); if (l) o.label = l; }
    if (it.in != null) o._in = it.in;
    if (it.nv && typeof it.nv === 'object') o.nv = cleanNv(it.nv);
    if (it.cf && typeof it.cf === 'object') { try { o.cf = cleanFood(it.cf); } catch { /* a bad copy is dropped; the food is looked up by id */ } }
    if (it.fd && typeof it.fd === 'object') {
      const name = cleanText(it.fd.name, 40);
      if (name) {
        o.fd = { name, serv: cleanText(it.fd.serv, 30) || '1 serving', kcal: num(it.fd.kcal, 5000), p: num(it.fd.p, 500), f: num(it.fd.f, 500), c: num(it.fd.c, 1000) };
        if (num(it.fd.gw, 5000) > 0) o.fd.gw = num(it.fd.gw, 5000);
        if (it.fd.gs && typeof it.fd.gs === 'object') {
          const gs = {};
          for (const k of ['fruit', 'veg', 'grain', 'protein', 'dairy']) { const n = Number(it.fd.gs[k]); if (n > 0 && n <= 10) gs[k] = Math.round(n * 100) / 100; }
          if (Object.keys(gs).length) o.fd.gs = gs;
        }
        if (it.fd.add && typeof it.fd.add === 'object') o.fd.add = { kcal: num(it.fd.add.kcal, 500), f: num(it.fd.add.f, 100) };
      }
    }
    out.push(o);
  }
  let next = Math.max(0, ...out.map((o) => o.k)) + 1;
  const byK = new Map();
  for (const o of out) { if (o._dup) o.k = next++; else byK.set(o.k, o); }
  const inside = new Set(out.filter((o) => o._in != null).map((o) => o.k));
  for (const o of out) {
    const host = byK.get(o._in);
    // `in` has to be a whole number naming another item that is not itself inside something (one level deep).
    if (o._in != null && Number.isInteger(o._in) && host && host !== o && !inside.has(host.k)) o.in = o._in;
  }
  for (const o of out) { delete o._in; delete o._dup; }
  return out;
}
/* Tidy copy of a meal: its items and whether it was eaten. */
function cleanMeal(m) {
  if (!m || typeof m !== 'object' || !Array.isArray(m.items)) throw new ItemError('That meal doesn’t look right.');
  return { items: cleanItems(m.items), eaten: !!m.eaten };
}

/* ---------- Sleep and exercise ----------
   A day can also carry  sleep: {h, bed, wake}  (hours slept the night before; bed and wake are minutes after midnight,
   and h follows from them. Entries made by hours alone have no bed or wake)
   and  move: {walk, other, what, lift, ex}  (see shared.js: minutes by kind of exercise; lift is the older strength-workout flag). */
/* Copy of a day with its sleep and exercise tidied; empty ones are dropped. */
function cleanDay(d) {
  if (!d || typeof d !== 'object') return d;
  const out = { ...d }, sl = cleanSleep(d.sleep), mv = cleanMove(d.move);
  for (const s of SLOTS) if (d[s] !== undefined) out[s] = cleanMeal(d[s]);
  if (sl) out.sleep = sl; else delete out.sleep;
  if (mv) out.move = mv; else delete out.move;
  return out;
}
const emptyDay = (d) => SLOTS.every((s) => !d[s] || !d[s].items.length) && !d.rest && !d.restSleep && !d.restMove && !d.sleep && !d.move;

async function canSee(env, viewer, owner) {
  if (viewer.id === owner.id) return true;
  if (await env.DB.prepare('SELECT 1 FROM blocks WHERE user_id = ? AND blocked_id = ?').bind(owner.id, viewer.id).first()) return false;
  const vis = visOf(owner);
  if (vis === 'public') return true;
  if (vis === 'me') return false;
  const f = await env.DB.prepare("SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = ? AND status = 'ok'").bind(viewer.id, owner.id).first();
  return !!f;
}

function cleanFood(b) {
  const num = (v, max) => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n * 10) / 10 : 0; };
  const name = cleanText(b.name, 40);
  if (!name) throw new UserError('Give the food a name.');
  const icon = cleanText(b.icon, 40);
  if (!/^[a-z0-9_]+(:[a-zA-Z]{1,3})?$/.test(icon)) throw new UserError('Pick an icon for the food.');
  const food = {
    name, icon,
    g: FOOD_GROUPS.includes(b.g) ? b.g : 'treat',
    serv: cleanText(b.serv, 30) || '1 serving',
    kcal: num(b.kcal, 5000), p: num(b.p, 500), f: num(b.f, 500), c: num(b.c, 1000),
  };
  // Optional: the food groups one serving counts toward (otherwise one serving of its group), and grams in a serving.
  const gs = cleanGs(b.gs); if (gs) food.gs = gs;
  if (num(b.gw, 5000) > 0) food.gw = num(b.gw, 5000);
  return food;
}

export { UserError, COOKIE, SESSION_DAYS, PBKDF2_ITER, LEGACY_ITER, DATE_RE, HANDLE_RE, SLOTS, enc, now, json, fail, b64, unb64, sha256, hashPassword, sameBytes, cookieValue, sessionCookie, startSession, currentUser, publicUser, ownUser, goalsOf, goalsAt, applyGoals, DEFAULT_GOALS, sleepHours, hhmm, parseTime, visOf, readJSON, cleanText, isoDaysAgo, checkLogin, validDay, cleanItems, cleanMeal, ItemError, MAX_SERVINGS, cleanDay, cleanSleep, cleanMove, emptyDay, foodDone, sleepDone, moveDone, activeMinutes, doneFor, statusFor, REST_KEY, addDays, KINDS, canSee, FOOD_GROUPS, cleanFood };
