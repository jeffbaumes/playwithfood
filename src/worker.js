// Play With Food API: a single Worker serving /api/* in front of static assets.
// Storage is D1. Auth is handle + password (PBKDF2) with an HttpOnly session cookie.

import { UserError, COOKIE, SESSION_DAYS, PBKDF2_ITER, DATE_RE, HANDLE_RE, SLOTS, enc, now, json, fail, b64, unb64, sha256, hashPassword, sameBytes, cookieValue, sessionCookie, startSession, currentUser, publicUser, ownUser, goalsOf, applyGoals, visOf, readJSON, cleanText, isoDaysAgo, checkLogin, validDay, cleanDay, cleanMeal, ItemError, emptyDay, canSee, FOOD_GROUPS, cleanFood } from './lib.js';
import { addressOf, checkLimit, countTry, listFollowers, approveFollower, removeFollower, blockPerson, followPerson, changePassword, signOutOthers, exportData, deleteAccount, sweepIfDue } from './account.js';
import { RuleError, needsBackfill, doneFor, goalsAt, REST_KEY, EARNED_KEY } from '../public/shared.js';
import { readDays, changeDay, applyOps, foodCtx, updatePastDays, MAX_DAY_BYTES } from './days.js';
import { settle, streaksNow, localToday } from './progress.js';
import { oauth, OAUTH_PATHS } from './oauth.js';
import { mcp } from './mcp.js';
import { catalogRoute, CatalogError } from './catalogdb.js';

/* ---------- Handlers ---------- */

async function signup(req, env) {
  await checkLimit(env, req, 'signup');
  const body = await readJSON(req);
  const handle = cleanText(body.handle, 20).toLowerCase();
  const name = cleanText(body.name, 40) || handle;
  const password = String(body.password || '');
  const avatar = cleanText(body.avatar, 40) || 'apple';
  if (!HANDLE_RE.test(handle)) return fail('Handles are 3 to 20 letters, numbers or underscores.');
  if (password.length < 8) return fail('Passwords need at least 8 characters.');
  if (password.length > 200) return fail('That password is too long.');
  const exists = await env.DB.prepare('SELECT 1 FROM users WHERE handle = ?').bind(handle).first();
  if (exists) return fail('That handle is taken. Try another.', 409);
  await countTry(env, req, 'signup');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await hashPassword(password, salt);
  const res = await env.DB.prepare(
    'INSERT INTO users (handle, name, pw_hash, pw_salt, pw_iter, avatar, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).bind(handle, name, b64(hash), b64(salt), PBKDF2_ITER, avatar, now()).run();
  const user = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(res.meta.last_row_id).first();
  return json({ user: ownUser(user) }, 201, { 'set-cookie': await startSession(env, user.id) });
}

async function login(req, env) {
  await checkLimit(env, req, 'login');
  const body = await readJSON(req);
  const r = await checkLogin(env, body.handle, body.password);
  if (r.error) { if (r.status === 401) await countTry(env, req, 'login'); return fail(r.error, r.status); }
  await env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND expires_at < ?').bind(r.user.id, now()).run();
  return json({ user: ownUser(r.user) }, 200, { 'set-cookie': await startSession(env, r.user.id) });
}

async function logout(req, env) {
  const token = cookieValue(req, COOKIE);
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(token)).run();
  return json({ ok: true }, 200, { 'set-cookie': sessionCookie('', 0) });
}

async function updateMe(req, env, me) {
  const body = await readJSON(req);
  const goals = goalsOf(me), state = JSON.parse(me.state);
  let name = me.name, avatar = me.avatar;
  if (body.name !== undefined) name = cleanText(body.name, 40) || me.handle;
  if (body.avatar !== undefined) avatar = cleanText(body.avatar, 40) || me.avatar;
  /* A goal change counts from the person's local date (goalsFrom); older days keep the goal they had. */
  const utc = new Date().toISOString().slice(0, 10), from = DATE_RE.test(body.goalsFrom || '') && !Number.isNaN(Date.parse(body.goalsFrom + 'T12:00:00Z')) ? body.goalsFrom : utc;
  applyGoals(goals, body.goals, from);
  if (body.state) {
    const s = body.state;
    if (['me', 'followers', 'public'].includes(s.vis)) state.vis = s.vis;
    if (typeof s.approve === 'boolean') state.approve = s.approve; // new followers wait for your OK
    // Rest days, best streaks, comebacks and badges belong to the server (see progress.js); anything the app sends for them is ignored.
    // Body details for the level-off weight on the day view. Private: only ownUser() returns state.
    if (Number.isInteger(s.height) && s.height >= 48 && s.height <= 90) state.height = s.height; // inches
    if (Number.isInteger(s.age) && s.age >= 13 && s.age <= 100) state.age = s.age;
    if (['m', 'f'].includes(s.sex)) state.sex = s.sex;
    if (['low', 'some', 'lots'].includes(s.act)) state.act = s.act;
    // For the goal calculator: weight and goal weight in pounds, and pounds a week to lose or gain. null clears one.
    for (const k of ['weight', 'goalWeight']) { if (s[k] === null) delete state[k]; else if (Number.isFinite(s[k]) && s[k] >= 60 && s[k] <= 1000) state[k] = Math.round(s[k] * 10) / 10; }
    if (Number.isFinite(s.rate) && s.rate >= 0.25 && s.rate <= 2) state.rate = Math.round(s.rate * 4) / 4;
  }
  await env.DB.prepare('UPDATE users SET name = ?, avatar = ?, goals = ?, state = ? WHERE id = ?')
    .bind(name, avatar, JSON.stringify(goals), JSON.stringify(state), me.id).run();
  const user = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(me.id).first();
  return json({ user: ownUser(user) });
}

async function myCounts(env, id) {
  const r = await env.DB.prepare(
    'SELECT (SELECT COUNT(*) FROM follows WHERE follower_id = ?1) AS following, (SELECT COUNT(*) FROM follows WHERE followee_id = ?1 AND status = \'ok\') AS followers, (SELECT COUNT(*) FROM follows WHERE followee_id = ?1 AND status = \'pending\') AS requests'
  ).bind(id).first();
  return r;
}

async function getDays(url, env, userId) {
  const from = url.searchParams.get('from'), to = url.searchParams.get('to');
  if (!DATE_RE.test(from || '') || !DATE_RE.test(to || '')) return fail('Use from and to dates like 2026-01-31.');
  return json({ days: await readDays(env, userId, from, to) });
}

/* Flags the server owns (rest days and the rewards for them). An older copy of the app still sends them; they are ignored. */
const SERVER_FLAGS = [...Object.values(REST_KEY), ...Object.values(EARNED_KEY), 'tokenGiven'];

/* The old way: the app sends the whole day. Kept so installed copies keep working until they update; the new app sends small changes. */
async function putDay(req, env, me, date) {
  if (!DATE_RE.test(date)) return fail('That date isn’t valid.');
  const body = await readJSON(req, MAX_DAY_BYTES);
  if (!validDay(body.data)) return fail('That day doesn’t look right.');
  const incoming = cleanDay(body.data);
  for (const k of SERVER_FLAGS) delete incoming[k];
  await changeDay(env, me.id, date, (d) => {
    const keep = Object.fromEntries(SERVER_FLAGS.filter((k) => d[k]).map((k) => [k, d[k]]));
    for (const k of Object.keys(d)) delete d[k];
    Object.assign(d, incoming, keep);
  });
  return json({ ok: true });
}

/* The new way: a change is a few small ops, applied to the stored day by the same code the app ran. */
async function postChange(req, env, me, date) {
  if (!DATE_RE.test(date) || Number.isNaN(Date.parse(date + 'T12:00:00Z'))) return fail('That date isn’t valid.');
  const body = await readJSON(req, 64 * 1024);
  const today = localToday(body.today);
  if (!Array.isArray(body.ops) || !body.ops.length || body.ops.length > 40) return fail('Send between 1 and 40 changes.');
  if (body.id !== undefined && !/^[A-Za-z0-9_-]{8,40}$/.test(String(body.id))) return fail('That change id isn’t valid.');
  const ctx = { ...(await foodCtx(env, me.id)), date, today };
  const r = await changeDay(env, me.id, date, applyOps(body.ops, ctx), { changeId: body.id });
  const g = goalsAt(goalsOf(me), date), became = {};
  if (date === today && !r.duplicate) for (const k of ['food', 'sleep', 'move', 'all']) became[k] = !doneFor(k, r.before, g) && doneFor(k, r.day, g);
  const out = await settle(env, me, today, { became });
  const days = { ...out.days, [date]: r.day };
  return json({ day: days[date], days, status: out.status, events: out.events });
}
async function postSettle(req, env, me) {
  const body = await readJSON(req);
  const out = await settle(env, me, localToday(body.today));
  return json(out);
}

async function listSaved(env, me) {
  const { results } = await env.DB.prepare('SELECT id, name, data, shared FROM saved WHERE user_id = ? ORDER BY created_at DESC LIMIT 100').bind(me.id).all();
  return json({ saved: results.map((r) => ({ id: r.id, name: r.name, m: JSON.parse(r.data), private: !r.shared })) });
}
async function addSaved(req, env, me) {
  const body = await readJSON(req, 24 * 1024);
  const name = cleanText(body.name, 60) || 'My meal';
  if (!body.m || !Array.isArray(body.m.items)) return fail('That meal doesn’t look right.');
  let meal;
  try { meal = cleanMeal(body.m); } catch (e) { if (e instanceof ItemError) return fail(e.message); throw e; }
  // Shared unless kept private: anyone signed in can find it in search (see sharedSearch).
  const res = await env.DB.prepare('INSERT INTO saved (user_id, name, data, created_at, shared) VALUES (?, ?, ?, ?, ?)')
    .bind(me.id, name, JSON.stringify({ items: meal.items }), now(), body.private === true ? 0 : 1).run();
  return json({ id: res.meta.last_row_id, private: body.private === true }, 201);
}

/* Rename a saved meal, change what's in it, or both. */
async function editSaved(req, env, me, id) {
  const body = await readJSON(req, 24 * 1024);
  const row = await env.DB.prepare('SELECT name, data, shared FROM saved WHERE id = ? AND user_id = ?').bind(id, me.id).first();
  if (!row) return fail('That saved meal is gone.', 404);
  let name = row.name, data = row.data, shared = row.shared;
  if (typeof body.private === 'boolean') shared = body.private ? 0 : 1;
  if (body.name !== undefined) { name = cleanText(body.name, 60); if (!name) return fail('Give the meal a name.'); }
  if (body.m !== undefined) {
    if (!body.m || !Array.isArray(body.m.items) || !body.m.items.length) return fail('A saved meal needs at least one food.');
    try { data = JSON.stringify({ items: cleanMeal(body.m).items }); } catch (e) { if (e instanceof ItemError) return fail(e.message); throw e; }
  }
  await env.DB.prepare('UPDATE saved SET name = ?, data = ?, shared = ? WHERE id = ? AND user_id = ?').bind(name, data, shared, id, me.id).run();
  return json({ ok: true, name, m: JSON.parse(data), private: !shared });
}

/* Foods and saved meals other people shared, by name. Not your own (those are already in the app), and nothing between people
   where one has blocked the other. */
async function sharedSearch(url, env, me) {
  const q = cleanText(url.searchParams.get('q'), 40).toLowerCase();
  if (q.length < 2) return json({ foods: [], meals: [] });
  const like = '%' + q.replace(/[\\%_]/g, (c) => '\\' + c) + '%';
  const notBlocked = (col) => `NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.user_id = ${col} AND b.blocked_id = ?1) OR (b.user_id = ?1 AND b.blocked_id = ${col}))`;
  const [foods, meals] = await Promise.all([
    env.DB.prepare(`SELECT c.id, c.data, u.handle FROM custom_foods c JOIN users u ON u.id = c.user_id
      WHERE c.shared = 1 AND c.user_id != ?1 AND lower(json_extract(c.data, '$.name')) LIKE ?2 ESCAPE '\\' AND ${notBlocked('c.user_id')}
      ORDER BY c.updated_at DESC LIMIT 24`).bind(me.id, like).all(),
    env.DB.prepare(`SELECT s.id, s.name, s.data, u.handle FROM saved s JOIN users u ON u.id = s.user_id
      WHERE s.shared = 1 AND s.user_id != ?1 AND lower(s.name) LIKE ?2 ESCAPE '\\' AND ${notBlocked('s.user_id')}
      ORDER BY s.created_at DESC LIMIT 12`).bind(me.id, like).all(),
  ]);
  return json({
    foods: foods.results.map((r) => ({ id: r.id, handle: r.handle, ...JSON.parse(r.data) })),
    meals: meals.results.map((r) => ({ id: r.id, handle: r.handle, name: r.name, m: JSON.parse(r.data) })),
  });
}

async function searchPeople(url, env, me) {
  const q = cleanText(url.searchParams.get('q'), 20).toLowerCase().replace(/[^a-z0-9_]/g, '');
  const { results } = await env.DB.prepare(
    `SELECT u.handle, u.name, u.avatar, EXISTS(SELECT 1 FROM follows f WHERE f.follower_id = ? AND f.followee_id = u.id) AS following
     FROM users u WHERE u.id != ? AND (u.handle LIKE ? OR u.name LIKE ?) ORDER BY u.handle LIMIT 20`
  ).bind(me.id, me.id, q + '%', '%' + q + '%').all();
  return json({ people: results.map((r) => ({ ...r, following: !!r.following })) });
}

async function getPerson(url, env, me, handle) {
  const owner = await env.DB.prepare('SELECT * FROM users WHERE handle = ?').bind(handle).first();
  if (!owner) return fail('No one has that handle.', 404);
  const counts = await myCounts(env, owner.id);
  const mineRow = await env.DB.prepare('SELECT status FROM follows WHERE follower_id = ? AND followee_id = ?').bind(me.id, owner.id).first();
  const following = !!mineRow, pending = !!mineRow && mineRow.status === 'pending';
  const visible = await canSee(env, me, owner);
  const today = localToday(url.searchParams.get('today'));
  let days = {}, streaks = null;
  if (visible) {
    days = await readDays(env, owner.id, isoDaysAgo(70), '9999-12-31');
    streaks = await streaksNow(env, owner, today); // from the full history, the same numbers the owner sees
  }
  const st = JSON.parse(owner.state), g = goalsOf(owner);
  return json({ person: { ...publicUser(owner), ...counts, following, followingCount: counts.following, pending, visible, days, streaks, goals: { bed: g.bed, wake: g.wake, sleep: g.sleep, move: g.move, hist: g.hist }, best: st.best || 0 } });
}

async function feed(env, me) {
  const since = isoDaysAgo(4);
  const { results } = await env.DB.prepare(
    `SELECT u.id AS uid, u.handle, u.name, u.avatar, d.date, d.data, d.updated_at
     FROM follows f JOIN users u ON u.id = f.followee_id JOIN days d ON d.user_id = u.id
     WHERE f.follower_id = ? AND f.status = 'ok' AND d.date >= ? AND COALESCE(json_extract(u.state, '$.vis'), 'followers') != 'me'
       AND NOT EXISTS (SELECT 1 FROM blocks b WHERE b.user_id = u.id AND b.blocked_id = f.follower_id)
     ORDER BY d.updated_at DESC LIMIT 60`
  ).bind(me.id, since).all();
  const owners = [...new Set(results.map((r) => r.uid))];
  const cheerMap = {};
  if (owners.length) {
    const { results: cs } = await env.DB.prepare(
      `SELECT owner_id, date, slot, COUNT(*) AS n, SUM(from_id = ?) AS mine FROM cheers
       WHERE date >= ? AND owner_id IN (${owners.map(() => '?').join(',')}) GROUP BY owner_id, date, slot`
    ).bind(me.id, since, ...owners).all();
    for (const c of cs) cheerMap[`${c.owner_id}|${c.date}|${c.slot}`] = { n: c.n, mine: !!c.mine };
  }
  const items = [];
  for (const r of results) {
    let day = JSON.parse(r.data);
    if (needsBackfill(day)) day = (await readDays(env, r.uid, r.date, r.date))[r.date] || day; // saved before meals kept food details
    for (const slot of SLOTS) {
      const m = day[slot];
      if (!m || !m.items || !m.items.length) continue;
      const c = cheerMap[`${r.uid}|${r.date}|${slot}`] || { n: 0, mine: false };
      items.push({ handle: r.handle, name: r.name, avatar: r.avatar, date: r.date, slot, m, eaten: !!m.eaten, cheers: c.n, cheered: c.mine, at: r.updated_at });
    }
  }
  const { results: back } = await env.DB.prepare(
    `SELECT u.handle FROM follows f JOIN users u ON u.id = f.followee_id WHERE f.follower_id = ? AND f.status = 'ok' ORDER BY u.handle`
  ).bind(me.id).all();
  return json({ items, following: back.map((r) => r.handle) });
}

async function cheer(req, env, me) {
  const body = await readJSON(req);
  const owner = await env.DB.prepare('SELECT * FROM users WHERE handle = ?').bind(cleanText(body.handle, 20)).first();
  if (!owner || !DATE_RE.test(body.date || '') || !SLOTS.includes(body.slot)) return fail('That meal couldn’t be found.', 404);
  if (!(await canSee(env, me, owner))) return fail('That meal isn’t shared with you.', 403);
  const key = [owner.id, body.date, body.slot, me.id];
  const had = await env.DB.prepare('SELECT 1 FROM cheers WHERE owner_id = ? AND date = ? AND slot = ? AND from_id = ?').bind(...key).first();
  if (had) await env.DB.prepare('DELETE FROM cheers WHERE owner_id = ? AND date = ? AND slot = ? AND from_id = ?').bind(...key).run();
  else await env.DB.prepare('INSERT INTO cheers (owner_id, date, slot, from_id, created_at) VALUES (?, ?, ?, ?, ?)').bind(...key, now()).run();
  return json({ cheered: !had });
}

async function cheersForMe(url, env, me) {
  const from = url.searchParams.get('from');
  if (!DATE_RE.test(from || '')) return fail('Use a from date like 2026-01-31.');
  const { results } = await env.DB.prepare(
    `SELECT c.date, c.slot, u.handle, u.avatar FROM cheers c JOIN users u ON u.id = c.from_id WHERE c.owner_id = ? AND c.date >= ? ORDER BY c.created_at DESC LIMIT 200`
  ).bind(me.id, from).all();
  return json({ cheers: results });
}


/* ---------- Custom foods ---------- */
async function listFoods(env, me) {
  const { results } = await env.DB.prepare('SELECT id, data, shared FROM custom_foods WHERE user_id = ? ORDER BY updated_at DESC LIMIT 300').bind(me.id).all();
  return json({ foods: results.map((r) => ({ id: r.id, ...JSON.parse(r.data), private: !r.shared })) });
}
async function saveFood(req, env, me, id) {
  const body = await readJSON(req);
  const food = cleanFood(body);
  if (id) {
    const priv = typeof body.private === 'boolean' ? (body.private ? 0 : 1) : null; // null: leave sharing as it was
    const r = await env.DB.prepare('UPDATE custom_foods SET data = ?, updated_at = ?, shared = COALESCE(?, shared) WHERE id = ? AND user_id = ?').bind(JSON.stringify(food), now(), priv, id, me.id).run();
    if (!r.meta.changes) return fail('That food couldn’t be found.', 404);
    const updated = body.updatePast === true ? await updatePastDays(env, me.id, id, food) : 0;
    const row = await env.DB.prepare('SELECT shared FROM custom_foods WHERE id = ?').bind(id).first();
    return json({ food: { id, ...food, private: !row.shared }, updated });
  }
  const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM custom_foods WHERE user_id = ?').bind(me.id).first();
  if (count.n >= 300) return fail('You’ve made 300 foods. Delete some to make room.');
  const r = await env.DB.prepare('INSERT INTO custom_foods (user_id, data, created_at, updated_at, shared) VALUES (?, ?, ?, ?, ?)').bind(me.id, JSON.stringify(food), now(), now(), body.private === true ? 0 : 1).run();
  return json({ food: { id: r.meta.last_row_id, ...food, private: body.private === true } }, 201);
}

/* ---------- Router ---------- */

async function api(req, env, url) {
  const { pathname: p } = url, m = req.method;
  if (m !== 'GET' && !(req.headers.get('content-type') || '').includes('application/json')) {
    return fail('Send requests as JSON.', 415);
  }
  if (p === '/api/signup' && m === 'POST') return signup(req, env);
  if (p === '/api/login' && m === 'POST') return login(req, env);
  if (p === '/api/logout' && m === 'POST') return logout(req, env);

  if (p === '/api/catalog' && m === 'GET') return catalogRoute(req, env, url, null);

  const me = await currentUser(req, env);
  if (!me) return fail('Please sign in.', 401);
  if (p.startsWith('/api/catalog/')) return catalogRoute(req, env, url, me);

  if (p === '/api/me' && m === 'GET') return json({ user: ownUser(me), counts: await myCounts(env, me.id) });
  if (p === '/api/me' && m === 'PUT') return updateMe(req, env, me);
  if (p === '/api/days' && m === 'GET') return getDays(url, env, me.id);
  let r;
  if ((r = p.match(/^\/api\/days\/([\d-]+)$/)) && m === 'PUT') return putDay(req, env, me, r[1]);
  if ((r = p.match(/^\/api\/days\/([\d-]+)\/changes$/)) && m === 'POST') return postChange(req, env, me, r[1]);
  if (p === '/api/settle' && m === 'POST') return postSettle(req, env, me);
  if (p === '/api/saved' && m === 'GET') return listSaved(env, me);
  if (p === '/api/saved' && m === 'POST') return addSaved(req, env, me);
  if ((r = p.match(/^\/api\/saved\/(\d+)$/)) && m === 'PATCH') return editSaved(req, env, me, Number(r[1]));
  if ((r = p.match(/^\/api\/saved\/(\d+)$/)) && m === 'DELETE') {
    await env.DB.prepare('DELETE FROM saved WHERE id = ? AND user_id = ?').bind(Number(r[1]), me.id).run();
    return json({ ok: true });
  }
  if (p === '/api/people' && m === 'GET') return searchPeople(url, env, me);
  if (p === '/api/shared' && m === 'GET') return sharedSearch(url, env, me);
  if ((r = p.match(/^\/api\/people\/([a-z0-9_]{3,20})$/i)) && m === 'GET') return getPerson(url, env, me, r[1]);
  if ((r = p.match(/^\/api\/follow\/([a-z0-9_]{3,20})$/i))) {
    if (m === 'POST') return followPerson(env, me, r[1], true);
    if (m === 'DELETE') return followPerson(env, me, r[1], false);
  }
  if (p === '/api/followers' && m === 'GET') return listFollowers(env, me);
  if ((r = p.match(/^\/api\/followers\/([a-z0-9_]{3,20})(\/approve|\/block)?$/i))) {
    if (m === 'POST' && r[2] === '/approve') return approveFollower(env, me, r[1]);
    if (m === 'POST' && r[2] === '/block') return blockPerson(env, me, r[1], true);
    if (m === 'DELETE' && !r[2]) return removeFollower(env, me, r[1]);
  }
  if ((r = p.match(/^\/api\/blocks\/([a-z0-9_]{3,20})$/i)) && m === 'DELETE') return blockPerson(env, me, r[1], false);
  if (p === '/api/account/password' && m === 'POST') return changePassword(req, env, me);
  if (p === '/api/account/sign-out-others' && m === 'POST') return signOutOthers(req, env, me);
  if (p === '/api/account/export' && m === 'GET') return exportData(env, me);
  if (p === '/api/account/delete' && m === 'POST') return deleteAccount(req, env, me);
  if (p === '/api/feed' && m === 'GET') return feed(env, me);
  if (p === '/api/foods' && m === 'GET') return listFoods(env, me);
  if (p === '/api/foods' && m === 'POST') return saveFood(req, env, me);
  if ((r = p.match(/^\/api\/foods\/(\d+)$/))) {
    if (m === 'PUT') return saveFood(req, env, me, Number(r[1]));
    if (m === 'DELETE') { await env.DB.prepare('DELETE FROM custom_foods WHERE id = ? AND user_id = ?').bind(Number(r[1]), me.id).run(); return json({ ok: true }); }
  }
  if (p === '/api/apps' && m === 'GET') {
    const { results } = await env.DB.prepare(
      `SELECT c.id, c.name, MAX(t.created_at) AS last FROM oauth_tokens t JOIN oauth_clients c ON c.id = t.client_id
       WHERE t.user_id = ? AND t.expires_at > ? GROUP BY c.id ORDER BY last DESC LIMIT 50`
    ).bind(me.id, now()).all();
    return json({ apps: results });
  }
  if ((r = p.match(/^\/api\/apps\/([A-Za-z0-9_-]{20,60})$/)) && m === 'DELETE') {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM oauth_tokens WHERE user_id = ? AND client_id = ?').bind(me.id, r[1]),
      env.DB.prepare('DELETE FROM oauth_codes WHERE user_id = ? AND client_id = ?').bind(me.id, r[1]),
    ]);
    return json({ ok: true });
  }
  if (p === '/api/cheer' && m === 'POST') return cheer(req, env, me);
  if (p === '/api/cheers' && m === 'GET') return cheersForMe(url, env, me);
  return fail('Not found.', 404);
}

/* The service worker is served by the Worker so its version always matches what is deployed: a hash of the app's files goes
   in front of public/sw-src.js. A new deploy means a new /sw.js, which is what makes installed apps update themselves. */
let swCache = { at: 0, body: '' };
async function serviceWorker(env, url) {
  if (!swCache.body || now() - swCache.at > 30000) {
    const paths = ['/', '/boot.js', '/shared.js', '/app.js', '/sprites.js', '/manifest.json', '/sw-src.js'];
    const bodies = await Promise.all(paths.map(async (p) => (await env.ASSETS.fetch(new Request(new URL(p, url)))).text()));
    swCache = { at: now(), body: `const BUILD = '${(await sha256(bodies.join('\0'))).slice(0, 16)}';\n` + bodies[bodies.length - 1] };
  }
  return new Response(swCache.body, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-cache', 'service-worker-allowed': '/', 'x-content-type-options': 'nosniff' } });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/sw.js' && req.method === 'GET') return serviceWorker(env, url);
    if (url.pathname === '/mcp' || OAUTH_PATHS.some((x) => url.pathname.startsWith(x))) {
      try {
        if (url.pathname === '/mcp' && req.method !== 'OPTIONS') return await mcp(req, env, url, { feed, cheer });
        const res = await oauth(req, env, url);
        if (res) return res;
      } catch (err) {
        console.error(err);
        return json({ error: 'server_error', error_description: 'Something went wrong. Try again.' }, 500, { 'access-control-allow-origin': '*' });
      }
      return fail('Not found.', 404);
    }
    if (url.pathname.startsWith('/api/')) {
      try {
        await sweepIfDue(env).catch((e) => console.error('sweep', e));
        return await api(req, env, url);
      } catch (err) {
        const userFacing = err instanceof UserError || err instanceof RuleError || err instanceof CatalogError;
        if (!userFacing) console.error(err);
        return fail(userFacing ? err.message : 'Something went wrong. Try again.', err instanceof RuleError ? 422 : err instanceof UserError ? err.status : userFacing ? 400 : 500);
      }
    }
    return env.ASSETS.fetch(req);
  },
};
