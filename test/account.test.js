import test from 'node:test';
import assert from 'node:assert/strict';
import { makeApp, makeDB } from './harness.js';
import { resetSweep } from '../src/account.js';
import { hashPassword, b64, PBKDF2_ITER, LEGACY_ITER } from '../src/lib.js';

const PW = 'correct horse battery';
const signup = (app, handle, extra = {}) => app.post('/api/signup', { handle, name: handle, password: PW, avatar: 'apple', ...extra });
const user = (app, handle) => app.db.raw.prepare('SELECT * FROM users WHERE handle = ?').get(handle);
/* Several people on one database: each has their own cookie. */
function people(db = makeDB()) {
  const apps = {};
  const as = (h) => { if (!apps[h]) apps[h] = makeApp(db); return apps[h]; };
  return { db, as };
}

test('an old password hash still works, and is made stronger at the next sign-in', async () => {
  const app = makeApp(); await signup(app, 'oldtimer');
  const salt = new Uint8Array(16).fill(3);
  app.db.raw.prepare('UPDATE users SET pw_hash = ?, pw_salt = ?, pw_iter = ? WHERE handle = ?').run(b64(await hashPassword(PW, salt, LEGACY_ITER)), b64(salt), LEGACY_ITER, 'oldtimer');
  const r = await app.post('/api/login', { handle: 'oldtimer', password: PW });
  assert.equal(r.status, 200);
  assert.equal(user(app, 'oldtimer').pw_iter, PBKDF2_ITER);
  assert.equal((await app.post('/api/login', { handle: 'oldtimer', password: PW })).status, 200);
  assert.equal((await app.post('/api/login', { handle: 'oldtimer', password: 'wrong password' })).status, 401);
});
test('new accounts are stored with the current strength', async () => {
  const app = makeApp(); await signup(app, 'newcomer');
  assert.equal(user(app, 'newcomer').pw_iter, PBKDF2_ITER);
  assert.ok(PBKDF2_ITER > LEGACY_ITER);
});

test('sign-ups from one address are limited; other addresses are not', async () => {
  const app = makeApp(); app.headers['cf-connecting-ip'] = '203.0.113.9';
  for (let i = 0; i < 6; i++) assert.equal((await signup(app, 'person' + i)).status, 201);
  const r = await signup(app, 'person7'); assert.equal(r.status, 429);
  app.headers['cf-connecting-ip'] = '203.0.113.10';
  assert.equal((await signup(app, 'person8')).status, 201);
});
test('failed sign-ins from one address are limited, even across different handles', async () => {
  const app = makeApp(); await signup(app, 'victim'); app.headers['cf-connecting-ip'] = '198.51.100.7';
  for (let i = 0; i < 25; i++) assert.equal((await app.post('/api/login', { handle: 'nobody' + i, password: 'guess number ' + i })).status, 401);
  assert.equal((await app.post('/api/login', { handle: 'victim', password: PW })).status, 429);
  app.headers['cf-connecting-ip'] = '198.51.100.8';
  assert.equal((await app.post('/api/login', { handle: 'victim', password: PW })).status, 200);
});

test('followers: approval, removing, and blocking', async () => {
  const { as, db } = people();
  await signup(as('owner'), 'owner'); await signup(as('fan'), 'fan'); await signup(as('pest'), 'pest');
  const put = (h, b) => as(h).put('/api/me', b);
  await put('owner', { state: { approve: true, vis: 'followers' } });
  await as('owner').post(`/api/days/${new Date().toISOString().slice(0, 10)}/changes`, { id: 'owner-chg-1', today: new Date().toISOString().slice(0, 10), ops: [{ t: 'add', slot: 'lunch', id: 'apple', k: 5, q: 1 }] });
  // the fan asks to follow: pending, and sees nothing yet
  const f = await as('fan').post('/api/follow/owner', {}); assert.equal(f.data.pending, true);
  assert.equal((await as('fan').get('/api/people/owner')).data.person.visible, false);
  assert.equal((await as('fan').get('/api/feed')).data.items.length, 0);
  const list = (await as('owner').get('/api/followers')).data; assert.equal(list.followers.length, 1); assert.equal(list.followers[0].pending, true);
  assert.equal((await as('owner').get('/api/me')).data.counts.followers, 0);
  // approved: sees the meal
  await as('owner').post('/api/followers/fan/approve', {});
  assert.equal((await as('fan').get('/api/people/owner')).data.person.visible, true);
  assert.ok((await as('fan').get('/api/feed')).data.items.length > 0);
  assert.equal((await as('owner').get('/api/me')).data.counts.followers, 1);
  // removed: gone
  await as('owner').del('/api/followers/fan');
  assert.equal((await as('fan').get('/api/people/owner')).data.person.visible, false);
  // blocked: can't follow again, and can't see even a public profile
  await put('owner', { state: { approve: false, vis: 'public' } });
  assert.equal((await as('pest').get('/api/people/owner')).data.person.visible, true);
  await as('owner').post('/api/followers/pest/block', {});
  assert.equal((await as('pest').post('/api/follow/owner', {})).status, 403);
  assert.equal((await as('pest').get('/api/people/owner')).data.person.visible, false);
  assert.equal((await as('owner').get('/api/followers')).data.blocked[0].handle, 'pest');
  await as('owner').del('/api/blocks/pest');
  assert.equal((await as('pest').post('/api/follow/owner', {})).status, 200);
});

test('changing the password signs out other devices and keeps this one', async () => {
  const db = makeDB(); const a = makeApp(db), b = makeApp(db);
  await signup(a, 'twodevices'); await b.post('/api/login', { handle: 'twodevices', password: PW });
  assert.equal((await b.get('/api/me')).status, 200);
  assert.equal((await a.post('/api/account/password', { current: 'not it at all', next: 'a brand new password' })).status, 403);
  assert.equal((await a.post('/api/account/password', { current: PW, next: 'a brand new password' })).status, 200);
  assert.equal((await a.get('/api/me')).status, 200);
  assert.equal((await b.get('/api/me')).status, 401);
  assert.equal((await makeApp(db).post('/api/login', { handle: 'twodevices', password: PW })).status, 401);
  assert.equal((await makeApp(db).post('/api/login', { handle: 'twodevices', password: 'a brand new password' })).status, 200);
  assert.equal((await a.post('/api/account/password', { current: 'a brand new password', next: 'short' })).status, 400);
});
test('sign out other devices', async () => {
  const db = makeDB(); const a = makeApp(db), b = makeApp(db);
  await signup(a, 'phoneandlaptop'); await b.post('/api/login', { handle: 'phoneandlaptop', password: PW });
  const r = await a.post('/api/account/sign-out-others', {}); assert.equal(r.data.signedOut, 1);
  assert.equal((await a.get('/api/me')).status, 200); assert.equal((await b.get('/api/me')).status, 401);
});

test('download your data, and delete your account', async () => {
  const { as, db } = people(); const today = new Date().toISOString().slice(0, 10);
  await signup(as('gone'), 'gone'); await signup(as('stay'), 'stay');
  await as('gone').post(`/api/days/${today}/changes`, { id: 'gone-chg-0001', today, ops: [{ t: 'add', slot: 'lunch', id: 'apple', k: 1, q: 1 }] });
  await as('gone').post('/api/foods', { name: 'Mine', g: 'treat', serv: '1', kcal: 100, p: 1, c: 1, f: 1, icon: 'dish:x' });
  await as('stay').post('/api/follow/gone', {}); await as('gone').post('/api/follow/stay', {});
  const res = await as('gone').get('/api/account/export');
  assert.equal(res.status, 200); assert.ok(res.data.days[today].lunch.items.length); assert.equal(res.data.myFoods.length, 1); assert.deepEqual(res.data.following, ['stay']);
  assert.ok(!JSON.stringify(res.data).includes('pw_hash'));
  assert.equal((await as('gone').post('/api/account/delete', { password: 'wrong wrong wrong' })).status, 403);
  assert.equal((await as('gone').post('/api/account/delete', { password: PW })).status, 200);
  assert.equal(db.raw.prepare("SELECT count(*) n FROM users WHERE handle = 'gone'").get().n, 0);
  for (const [t, c] of [['days', 'user_id'], ['custom_foods', 'user_id'], ['sessions', 'user_id']]) assert.equal(db.raw.prepare(`SELECT count(*) n FROM ${t} WHERE ${c} = 1`).get().n, 0, t);
  assert.equal(db.raw.prepare('SELECT count(*) n FROM follows').get().n, 0);
  assert.equal((await as('stay').get('/api/me')).data.counts.following, 0);
});

test('old rows are cleaned up, and live ones are kept', async () => {
  const app = makeApp(); await signup(app, 'tidy');
  const raw = app.db.raw, t = Date.now();
  raw.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, 1, ?)').run('old-session', t - 1000);
  raw.prepare('INSERT INTO oauth_clients (id, name, redirect_uris, created_at) VALUES (?, ?, ?, ?)').run('unused-client', 'x', '[]', t - 3 * 864e5);
  raw.prepare('INSERT INTO oauth_clients (id, name, redirect_uris, created_at) VALUES (?, ?, ?, ?)').run('fresh-client', 'x', '[]', t - 1000);
  raw.prepare('INSERT INTO oauth_clients (id, name, redirect_uris, created_at) VALUES (?, ?, ?, ?)').run('used-client', 'x', '[]', t - 3 * 864e5);
  raw.prepare('INSERT INTO oauth_tokens (token_hash, kind, client_id, user_id, expires_at, created_at) VALUES (?, ?, ?, 1, ?, ?)').run('tok', 'access', 'used-client', t + 1e6, t);
  resetSweep(); await app.get('/api/me'); // any request starts the sweep, at most once an hour
  const ids = raw.prepare('SELECT id FROM oauth_clients').all().map((r) => r.id).sort();
  assert.deepEqual(ids, ['fresh-client', 'used-client']);
  assert.equal(raw.prepare("SELECT count(*) n FROM sessions WHERE token_hash = 'old-session'").get().n, 0);
  assert.equal((await app.get('/api/me')).status, 200);
});
