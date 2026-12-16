// Account care: limits on guessing, who may follow you, changing your password, downloading or deleting your data, and tidying old rows.
import { now, json, fail, sha256, b64, unb64, sameBytes, hashPassword, readJSON, cookieValue, COOKIE, PBKDF2_ITER, LEGACY_ITER, UserError, ownUser, cleanText } from './lib.js';

/* ---------- Limits on guessing ---------- */
/* The address comes from flint (or Cloudflare), which replaces anything the client sends. With no address (local tests) there is no limit. */
export function addressOf(req) {
  const a = req.headers.get('cf-connecting-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  return a || null;
}
const LIMITS = {
  signup: { max: 6, window: 3600e3, msg: 'Too many new accounts from here. Try again in an hour.' },
  login: { max: 25, window: 900e3, msg: 'Too many sign-in tries from here. Wait a few minutes and try again.' },
  password: { max: 10, window: 900e3, msg: 'Too many tries. Wait a few minutes and try again.' },
};
const keyFor = async (kind, req) => { const a = addressOf(req); return a ? `${kind}:${(await sha256('addr:' + a)).slice(0, 32)}` : null; };
/* Throws if this address has used up its tries for this kind of thing. Does not count the try. */
export async function checkLimit(env, req, kind) {
  const key = await keyFor(kind, req); if (!key) return;
  const L = LIMITS[kind], row = await env.DB.prepare('SELECT count, start FROM auth_attempts WHERE key = ?').bind(key).first();
  if (row && now() - row.start < L.window && row.count >= L.max) throw new UserError(L.msg, 429);
}
/* Counts one try (a new window starts when the last one has run out). */
export async function countTry(env, req, kind) {
  const key = await keyFor(kind, req); if (!key) return;
  const L = LIMITS[kind], t = now();
  await env.DB.prepare(
    `INSERT INTO auth_attempts (key, count, start) VALUES (?1, 1, ?2)
     ON CONFLICT(key) DO UPDATE SET count = CASE WHEN ?2 - start >= ?3 THEN 1 ELSE count + 1 END, start = CASE WHEN ?2 - start >= ?3 THEN ?2 ELSE start END`
  ).bind(key, t, L.window).run();
}
export async function clearTries(env, req, kind) { const key = await keyFor(kind, req); if (key) await env.DB.prepare('DELETE FROM auth_attempts WHERE key = ?').bind(key).run(); }

/* ---------- Followers ---------- */
const personRow = (r) => ({ handle: r.handle, name: r.name, avatar: r.avatar });
async function userByHandle(env, handle) {
  const u = await env.DB.prepare('SELECT id, handle, name, avatar FROM users WHERE handle = ?').bind(String(handle).toLowerCase()).first();
  if (!u) throw new UserError('No one has that handle.', 404);
  return u;
}
export async function listFollowers(env, me) {
  const [followers, blocked] = await Promise.all([
    env.DB.prepare('SELECT u.handle, u.name, u.avatar, f.status FROM follows f JOIN users u ON u.id = f.follower_id WHERE f.followee_id = ? ORDER BY f.status DESC, u.handle').bind(me.id).all(),
    env.DB.prepare('SELECT u.handle, u.name, u.avatar FROM blocks b JOIN users u ON u.id = b.blocked_id WHERE b.user_id = ? ORDER BY u.handle').bind(me.id).all(),
  ]);
  return json({ followers: followers.results.map((r) => ({ ...personRow(r), pending: r.status === 'pending' })), blocked: blocked.results.map(personRow) });
}
export async function approveFollower(env, me, handle) {
  const u = await userByHandle(env, handle);
  await env.DB.prepare("UPDATE follows SET status = 'ok' WHERE follower_id = ? AND followee_id = ?").bind(u.id, me.id).run();
  return json({ ok: true });
}
export async function removeFollower(env, me, handle) {
  const u = await userByHandle(env, handle);
  await env.DB.prepare('DELETE FROM follows WHERE follower_id = ? AND followee_id = ?').bind(u.id, me.id).run();
  return json({ ok: true });
}
export async function blockPerson(env, me, handle, on) {
  const u = await userByHandle(env, handle);
  if (u.id === me.id) throw new UserError('You can’t block yourself.');
  if (on) await env.DB.batch([
    env.DB.prepare('INSERT OR IGNORE INTO blocks (user_id, blocked_id, created_at) VALUES (?, ?, ?)').bind(me.id, u.id, now()),
    env.DB.prepare('DELETE FROM follows WHERE follower_id = ? AND followee_id = ?').bind(u.id, me.id),
  ]);
  else await env.DB.prepare('DELETE FROM blocks WHERE user_id = ? AND blocked_id = ?').bind(me.id, u.id).run();
  return json({ ok: true, blocked: on });
}
/* Following someone: refused if they blocked you; waits for approval if they ask for that. */
export async function followPerson(env, me, handle, on) {
  const other = await env.DB.prepare('SELECT id, state FROM users WHERE handle = ?').bind(String(handle).toLowerCase()).first();
  if (!other) throw new UserError('No one has that handle.', 404);
  if (other.id === me.id) throw new UserError('You can’t follow yourself.');
  if (!on) { await env.DB.prepare('DELETE FROM follows WHERE follower_id = ? AND followee_id = ?').bind(me.id, other.id).run(); return json({ ok: true, following: false }); }
  const blocked = await env.DB.prepare('SELECT 1 FROM blocks WHERE user_id = ? AND blocked_id = ?').bind(other.id, me.id).first();
  if (blocked) throw new UserError('You can’t follow this person.', 403);
  let st = {}; try { st = JSON.parse(other.state); } catch { /* fall through */ }
  const status = st.approve ? 'pending' : 'ok';
  await env.DB.prepare('INSERT OR IGNORE INTO follows (follower_id, followee_id, created_at, status) VALUES (?, ?, ?, ?)').bind(me.id, other.id, now(), status).run();
  const mine = await env.DB.prepare('SELECT status FROM follows WHERE follower_id = ? AND followee_id = ?').bind(me.id, other.id).first();
  return json({ ok: true, following: true, pending: !!mine && mine.status === 'pending' });
}
export const isBlocked = async (env, ownerId, viewerId) => !!(await env.DB.prepare('SELECT 1 FROM blocks WHERE user_id = ? AND blocked_id = ?').bind(ownerId, viewerId).first());

/* ---------- Your account ---------- */
async function checkPassword(env, me, password) {
  const hash = await hashPassword(String(password || '').slice(0, 200), unb64(me.pw_salt), me.pw_iter || LEGACY_ITER);
  return sameBytes(hash, unb64(me.pw_hash));
}
const mySession = async (req) => { const t = cookieValue(req, COOKIE); return t ? sha256(t) : null; };
/* Change your password. Other devices are signed out (this one stays). */
export async function changePassword(req, env, me) {
  await checkLimit(env, req, 'password');
  const body = await readJSON(req);
  const next = String(body.next || '');
  if (next.length < 8) throw new UserError('Passwords need at least 8 characters.');
  if (next.length > 200) throw new UserError('That password is too long.');
  if (!(await checkPassword(env, me, body.current))) { await countTry(env, req, 'password'); throw new UserError('That isn’t your current password.', 403); }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  await env.DB.batch([
    env.DB.prepare('UPDATE users SET pw_hash = ?, pw_salt = ?, pw_iter = ?, fail_count = 0, locked_until = 0 WHERE id = ?').bind(b64(await hashPassword(next, salt)), b64(salt), PBKDF2_ITER, me.id),
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').bind(me.id, (await mySession(req)) || ''),
  ]);
  return json({ ok: true });
}
export async function signOutOthers(req, env, me) {
  const r = await env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').bind(me.id, (await mySession(req)) || '').run();
  return json({ ok: true, signedOut: r.meta.changes || 0 });
}
/* Everything the app keeps about you, as one file. No password data. */
export async function exportData(env, me) {
  const q = (sql, ...a) => env.DB.prepare(sql).bind(...a).all().then((r) => r.results);
  const [days, saved, foods, following, followers, cheersGiven, cheersGot, apps] = await Promise.all([
    q('SELECT date, data FROM days WHERE user_id = ? ORDER BY date', me.id),
    q('SELECT name, data, created_at FROM saved WHERE user_id = ? ORDER BY id', me.id),
    q('SELECT id, data, created_at FROM custom_foods WHERE user_id = ? ORDER BY id', me.id),
    q('SELECT u.handle FROM follows f JOIN users u ON u.id = f.followee_id WHERE f.follower_id = ? ORDER BY u.handle', me.id),
    q("SELECT u.handle FROM follows f JOIN users u ON u.id = f.follower_id WHERE f.followee_id = ? AND f.status = 'ok' ORDER BY u.handle", me.id),
    q('SELECT owner_id, date, slot, created_at FROM cheers WHERE from_id = ?', me.id),
    q('SELECT date, slot, created_at FROM cheers WHERE owner_id = ?', me.id),
    q('SELECT DISTINCT c.name FROM oauth_tokens t JOIN oauth_clients c ON c.id = t.client_id WHERE t.user_id = ?', me.id),
  ]);
  const parse = (s) => { try { return JSON.parse(s); } catch { return s; } };
  const out = {
    exportedAt: new Date().toISOString(), app: 'Play With Food',
    account: { ...ownUser(me), createdAt: new Date(me.created_at).toISOString() },
    days: Object.fromEntries(days.map((r) => [r.date, parse(r.data)])),
    savedMeals: saved.map((r) => ({ name: r.name, meal: parse(r.data) })),
    myFoods: foods.map((r) => ({ id: 'c_' + r.id, ...parse(r.data) })),
    following: following.map((r) => r.handle), followers: followers.map((r) => r.handle),
    cheersSent: cheersGiven.length, cheersReceived: cheersGot.length, connectedApps: apps.map((r) => r.name),
  };
  return new Response(JSON.stringify(out, null, 1), { headers: { 'content-type': 'application/json; charset=utf-8', 'content-disposition': 'attachment; filename="playwithfood-data.json"', 'cache-control': 'no-store' } });
}
/* Delete the account and everything in it. Needs the password. */
export async function deleteAccount(req, env, me) {
  await checkLimit(env, req, 'password');
  const body = await readJSON(req);
  if (!(await checkPassword(env, me, body.password))) { await countTry(env, req, 'password'); throw new UserError('That isn’t your password.', 403); }
  const id = me.id, ids = [id];
  await env.DB.batch([
    ...['sessions', 'days', 'saved', 'custom_foods', 'oauth_codes', 'oauth_tokens', 'applied_changes'].map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE user_id = ?`).bind(id)),
    env.DB.prepare('DELETE FROM follows WHERE follower_id = ?1 OR followee_id = ?1').bind(id),
    env.DB.prepare('DELETE FROM cheers WHERE owner_id = ?1 OR from_id = ?1').bind(id),
    env.DB.prepare('DELETE FROM blocks WHERE user_id = ?1 OR blocked_id = ?1').bind(id),
    env.DB.prepare('DELETE FROM users WHERE id = ?').bind(id),
  ]);
  return json({ ok: true }, 200, { 'set-cookie': `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` });
}

/* ---------- Tidying ---------- */
/* There is no timer to run this, so a request does it now and then (at most once an hour per running copy). */
let lastSweep = 0;
export const resetSweep = () => { lastSweep = 0; }; // for tests
export async function sweepIfDue(env) {
  if (now() - lastSweep < 3600e3) return; lastSweep = now();
  const t = now();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(t),
    env.DB.prepare('DELETE FROM oauth_codes WHERE expires_at < ?').bind(t),
    env.DB.prepare('DELETE FROM oauth_tokens WHERE expires_at < ?').bind(t),
    // AI apps that registered themselves but nobody ever approved (no code and no token) after a day
    env.DB.prepare('DELETE FROM oauth_clients WHERE created_at < ? AND id NOT IN (SELECT client_id FROM oauth_tokens) AND id NOT IN (SELECT client_id FROM oauth_codes)').bind(t - 864e5),
    env.DB.prepare('DELETE FROM applied_changes WHERE at < ?').bind(t - 7 * 864e5),
    env.DB.prepare('DELETE FROM auth_attempts WHERE start < ?').bind(t - 86400e3),
  ]);
}
