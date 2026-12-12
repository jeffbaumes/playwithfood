// Play With Food API: a single Worker serving /api/* in front of static assets.
// Storage is D1. Auth is handle + password (PBKDF2) with an HttpOnly session cookie.

import { COOKIE, SESSION_DAYS, PBKDF2_ITER, DATE_RE, HANDLE_RE, SLOTS, enc, now, json, fail, b64, unb64, sha256, hashPassword, sameBytes, cookieValue, sessionCookie, startSession, currentUser, publicUser, ownUser, goalsOf, applyGoals, visOf, readJSON, cleanText, isoDaysAgo, checkLogin, validDay, cleanDay, emptyDay, canSee, FOOD_GROUPS, cleanFood } from './lib.js';
import { oauth, OAUTH_PATHS } from './oauth.js';
import { mcp } from './mcp.js';
import { catalogRoute, CatalogError } from './catalogdb.js';

/* ---------- Handlers ---------- */

async function signup(req, env) {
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
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await hashPassword(password, salt);
  const res = await env.DB.prepare(
    'INSERT INTO users (handle, name, pw_hash, pw_salt, avatar, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).bind(handle, name, b64(hash), b64(salt), avatar, now()).run();
  const user = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(res.meta.last_row_id).first();
  return json({ user: ownUser(user) }, 201, { 'set-cookie': await startSession(env, user.id) });
}

async function login(req, env) {
  const body = await readJSON(req);
  const r = await checkLogin(env, body.handle, body.password);
  if (r.error) return fail(r.error, r.status);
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
    for (const k of ['tokens', 'tokensSleep', 'tokensMove', 'best', 'bestSleep', 'bestMove', 'bestAll', 'comebacks']) {
      if (Number.isInteger(s[k]) && s[k] >= 0 && s[k] < 100000) state[k] = s[k];
    }
    for (const k of ['tokens', 'tokensSleep', 'tokensMove']) if (state[k] !== undefined) state[k] = Math.min(2, state[k]);
    // Body details for the level-off weight on the day view. Private: only ownUser() returns state.
    if (Number.isInteger(s.height) && s.height >= 48 && s.height <= 90) state.height = s.height; // inches
    if (Number.isInteger(s.age) && s.age >= 13 && s.age <= 100) state.age = s.age;
    if (['m', 'f'].includes(s.sex)) state.sex = s.sex;
    if (['low', 'some', 'lots'].includes(s.act)) state.act = s.act;
    if (Array.isArray(s.badges)) state.badges = [...new Set(s.badges.filter((b) => typeof b === 'string' && /^[a-z0-9]{1,20}$/.test(b)))].slice(0, 50);
  }
  await env.DB.prepare('UPDATE users SET name = ?, avatar = ?, goals = ?, state = ? WHERE id = ?')
    .bind(name, avatar, JSON.stringify(goals), JSON.stringify(state), me.id).run();
  const user = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(me.id).first();
  return json({ user: ownUser(user) });
}

async function myCounts(env, id) {
  const r = await env.DB.prepare(
    'SELECT (SELECT COUNT(*) FROM follows WHERE follower_id = ?1) AS following, (SELECT COUNT(*) FROM follows WHERE followee_id = ?1) AS followers'
  ).bind(id).first();
  return r;
}

async function getDays(url, env, userId) {
  const from = url.searchParams.get('from'), to = url.searchParams.get('to');
  if (!DATE_RE.test(from || '') || !DATE_RE.test(to || '')) return fail('Use from and to dates like 2026-01-31.');
  const { results } = await env.DB.prepare(
    'SELECT date, data FROM days WHERE user_id = ? AND date >= ? AND date <= ? ORDER BY date LIMIT 400'
  ).bind(userId, from, to).all();
  const days = {};
  for (const r of results) days[r.date] = JSON.parse(r.data);
  return json({ days });
}

async function putDay(req, env, me, date) {
  if (!DATE_RE.test(date)) return fail('That date isn’t valid.');
  const body = await readJSON(req, 48 * 1024);
  if (!validDay(body.data)) return fail('That day doesn’t look right.');
  const data = cleanDay(body.data);
  if (emptyDay(data)) {
    await env.DB.prepare('DELETE FROM days WHERE user_id = ? AND date = ?').bind(me.id, date).run();
  } else {
    await env.DB.prepare(
      'INSERT INTO days (user_id, date, data, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, date) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at'
    ).bind(me.id, date, JSON.stringify(data), now()).run();
  }
  return json({ ok: true });
}

async function listSaved(env, me) {
  const { results } = await env.DB.prepare('SELECT id, name, data FROM saved WHERE user_id = ? ORDER BY created_at DESC LIMIT 100').bind(me.id).all();
  return json({ saved: results.map((r) => ({ id: r.id, name: r.name, m: JSON.parse(r.data) })) });
}
async function addSaved(req, env, me) {
  const body = await readJSON(req, 24 * 1024);
  const name = cleanText(body.name, 60) || 'My meal';
  if (!body.m || !Array.isArray(body.m.items)) return fail('That meal doesn’t look right.');
  const res = await env.DB.prepare('INSERT INTO saved (user_id, name, data, created_at) VALUES (?, ?, ?, ?)')
    .bind(me.id, name, JSON.stringify({ items: body.m.items }), now()).run();
  return json({ id: res.meta.last_row_id }, 201);
}

async function searchPeople(url, env, me) {
  const q = cleanText(url.searchParams.get('q'), 20).toLowerCase().replace(/[^a-z0-9_]/g, '');
  const { results } = await env.DB.prepare(
    `SELECT u.handle, u.name, u.avatar, EXISTS(SELECT 1 FROM follows f WHERE f.follower_id = ? AND f.followee_id = u.id) AS following
     FROM users u WHERE u.id != ? AND (u.handle LIKE ? OR u.name LIKE ?) ORDER BY u.handle LIMIT 20`
  ).bind(me.id, me.id, q + '%', '%' + q + '%').all();
  return json({ people: results.map((r) => ({ ...r, following: !!r.following })) });
}

async function getPerson(env, me, handle) {
  const owner = await env.DB.prepare('SELECT * FROM users WHERE handle = ?').bind(handle).first();
  if (!owner) return fail('No one has that handle.', 404);
  const counts = await myCounts(env, owner.id);
  const following = !!(await env.DB.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = ?').bind(me.id, owner.id).first());
  const visible = await canSee(env, me, owner);
  let days = {};
  if (visible) {
    const { results } = await env.DB.prepare('SELECT date, data FROM days WHERE user_id = ? AND date >= ? ORDER BY date').bind(owner.id, isoDaysAgo(70)).all();
    for (const r of results) days[r.date] = JSON.parse(r.data);
  }
  const st = JSON.parse(owner.state), g = goalsOf(owner);
  return json({ person: { ...publicUser(owner), ...counts, following, visible, days, goals: { bed: g.bed, wake: g.wake, sleep: g.sleep, move: g.move, hist: g.hist }, best: st.best || 0 } });
}

async function follow(env, me, handle, on) {
  const other = await env.DB.prepare('SELECT id FROM users WHERE handle = ?').bind(handle).first();
  if (!other) return fail('No one has that handle.', 404);
  if (other.id === me.id) return fail('You can’t follow yourself.');
  if (on) await env.DB.prepare('INSERT OR IGNORE INTO follows (follower_id, followee_id, created_at) VALUES (?, ?, ?)').bind(me.id, other.id, now()).run();
  else await env.DB.prepare('DELETE FROM follows WHERE follower_id = ? AND followee_id = ?').bind(me.id, other.id).run();
  return json({ ok: true, following: on });
}

async function feed(env, me) {
  const since = isoDaysAgo(4);
  const { results } = await env.DB.prepare(
    `SELECT u.id AS uid, u.handle, u.name, u.avatar, d.date, d.data, d.updated_at
     FROM follows f JOIN users u ON u.id = f.followee_id JOIN days d ON d.user_id = u.id
     WHERE f.follower_id = ? AND d.date >= ? AND COALESCE(json_extract(u.state, '$.vis'), 'followers') != 'me'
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
    const day = JSON.parse(r.data);
    for (const slot of SLOTS) {
      const m = day[slot];
      if (!m || !m.items || !m.items.length) continue;
      const c = cheerMap[`${r.uid}|${r.date}|${slot}`] || { n: 0, mine: false };
      items.push({ handle: r.handle, name: r.name, avatar: r.avatar, date: r.date, slot, m, eaten: !!m.eaten, cheers: c.n, cheered: c.mine, at: r.updated_at });
    }
  }
  const { results: back } = await env.DB.prepare(
    `SELECT u.handle FROM follows f JOIN users u ON u.id = f.followee_id WHERE f.follower_id = ? ORDER BY u.handle`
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
  const { results } = await env.DB.prepare('SELECT id, data FROM custom_foods WHERE user_id = ? ORDER BY updated_at DESC LIMIT 300').bind(me.id).all();
  return json({ foods: results.map((r) => ({ id: r.id, ...JSON.parse(r.data) })) });
}
async function saveFood(req, env, me, id) {
  const food = cleanFood(await readJSON(req));
  if (id) {
    const r = await env.DB.prepare('UPDATE custom_foods SET data = ?, updated_at = ? WHERE id = ? AND user_id = ?').bind(JSON.stringify(food), now(), id, me.id).run();
    if (!r.meta.changes) return fail('That food couldn’t be found.', 404);
    return json({ food: { id, ...food } });
  }
  const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM custom_foods WHERE user_id = ?').bind(me.id).first();
  if (count.n >= 300) return fail('You’ve made 300 foods. Delete some to make room.');
  const r = await env.DB.prepare('INSERT INTO custom_foods (user_id, data, created_at, updated_at) VALUES (?, ?, ?, ?)').bind(me.id, JSON.stringify(food), now(), now()).run();
  return json({ food: { id: r.meta.last_row_id, ...food } }, 201);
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
  if (p === '/api/saved' && m === 'GET') return listSaved(env, me);
  if (p === '/api/saved' && m === 'POST') return addSaved(req, env, me);
  if ((r = p.match(/^\/api\/saved\/(\d+)$/)) && m === 'PATCH') {
    const name = cleanText((await readJSON(req)).name, 60);
    if (!name) return fail('Give the meal a name.');
    const res = await env.DB.prepare('UPDATE saved SET name = ? WHERE id = ? AND user_id = ?').bind(name, Number(r[1]), me.id).run();
    if (!res.meta.changes) return fail('That saved meal is gone.', 404);
    return json({ ok: true, name });
  }
  if ((r = p.match(/^\/api\/saved\/(\d+)$/)) && m === 'DELETE') {
    await env.DB.prepare('DELETE FROM saved WHERE id = ? AND user_id = ?').bind(Number(r[1]), me.id).run();
    return json({ ok: true });
  }
  if (p === '/api/people' && m === 'GET') return searchPeople(url, env, me);
  if ((r = p.match(/^\/api\/people\/([a-z0-9_]{3,20})$/i)) && m === 'GET') return getPerson(env, me, r[1]);
  if ((r = p.match(/^\/api\/follow\/([a-z0-9_]{3,20})$/i))) {
    if (m === 'POST') return follow(env, me, r[1], true);
    if (m === 'DELETE') return follow(env, me, r[1], false);
  }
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
    const paths = ['/', '/app.js', '/sprites.js', '/manifest.json', '/sw-src.js'];
    const bodies = await Promise.all(paths.map(async (p) => (await env.ASSETS.fetch(new Request(new URL(p, url)))).text()));
    swCache = { at: now(), body: `const BUILD = '${(await sha256(bodies.join('\0'))).slice(0, 16)}';\n` + bodies[4] };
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
        return await api(req, env, url);
      } catch (err) {
        const userFacing = /^(Give|Pick|Request|That|Use)/.test(err.message || '');
        if (!userFacing) console.error(err);
        return fail(userFacing ? err.message : 'Something went wrong. Try again.', userFacing ? 400 : 500);
      }
    }
    return env.ASSETS.fetch(req);
  },
};
