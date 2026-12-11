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
  return { ...publicUser(u), goals: JSON.parse(u.goals), state: JSON.parse(u.state), admin: !!u.is_admin };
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
const emptyDay = (d) => SLOTS.every((s) => !d[s] || !d[s].items.length) && !d.rest;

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

export { COOKIE, SESSION_DAYS, PBKDF2_ITER, DATE_RE, HANDLE_RE, SLOTS, enc, now, json, fail, b64, unb64, sha256, hashPassword, sameBytes, cookieValue, sessionCookie, startSession, currentUser, publicUser, ownUser, visOf, readJSON, cleanText, isoDaysAgo, checkLogin, validDay, emptyDay, canSee, FOOD_GROUPS, cleanFood };
