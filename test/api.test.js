import test from 'node:test';
import assert from 'node:assert/strict';
import { makeApp, makeDB } from './harness.js';

const signup = async (app, handle = 'tester') => {
  const r = await app.post('/api/signup', { handle, name: 'T', password: 'correct horse battery', avatar: 'apple' });
  assert.equal(r.status, 201, JSON.stringify(r.data));
};
const day = (items) => ({ data: { breakfast: { items, eaten: false } } });
const item = (o = {}) => ({ k: 1, id: 'apple', q: 1, tf: null, ...o });

test('every migration applies to an empty database', () => { makeDB(); });

test('PUT /api/days rejects HTML in an item and keeps the stored day', async () => {
  const app = makeApp(); await signup(app);
  assert.equal((await app.put('/api/days/2026-12-15', day([item()]))).status, 200);
  for (const bad of [item({ q: '<img src=x onerror=alert(1)>' }), item({ id: '"><script>' }), item({ k: '<b>' })]) {
    const r = await app.put('/api/days/2026-12-15', day([bad]));
    assert.equal(r.status, 400, JSON.stringify(r.data));
  }
  const got = await app.get('/api/days?from=2026-12-15&to=2026-12-15');
  assert.equal(got.data.days['2026-12-15'].breakfast.items[0].q, 1);
});

test('PUT /api/days cleans unknown fields and preparations, and keeps day flags', async () => {
  const app = makeApp(); await signup(app);
  const r = await app.put('/api/days/2026-12-15', { data: { rest: true, tokenGiven: 1, breakfast: { eaten: true, items: [item({ tf: '<b>', evil: 'x' })] } } });
  assert.equal(r.status, 200);
  const d = (await app.get('/api/days?from=2026-12-15&to=2026-12-15')).data.days['2026-12-15'];
  const { fd, ...rest } = d.breakfast.items[0];
  assert.deepEqual(rest, item()); // meals remember the food's details (fd)
  assert.equal(d.breakfast.items[0].fd.name, 'Apple');
  assert.equal(d.rest, undefined); assert.equal(d.tokenGiven, undefined); // rest days belong to the server, not the app
  assert.equal(d.breakfast.eaten, true);
});

test('POST /api/saved rejects and cleans', async () => {
  const app = makeApp(); await signup(app);
  assert.equal((await app.post('/api/saved', { name: 'x', m: { items: [item({ q: '<x>' })] } })).status, 400);
  assert.equal((await app.post('/api/saved', { name: 'x', m: { items: [item({ junk: '<x>' })] } })).status, 201);
  assert.deepEqual((await app.get('/api/saved')).data.saved[0].m.items, [item()]);
});

test('a day already stored with old-style items still loads and saves back', async () => {
  const app = makeApp(); await signup(app);
  const old = { breakfast: { items: [{ k: 1, id: 'c_1', q: 0.5, tf: null, cf: { name: 'Mine', g: 'grain', serv: '10', kcal: 88, p: 1.3, f: 3.8, c: 13, icon: 'cracker:tT' } }, { k: 2, id: 'apple', q: 1, tf: 'chopped', in: 1 }], eaten: true } };
  app.db.raw.prepare('INSERT INTO days (user_id, date, data, updated_at) VALUES (1, ?, ?, 0)').run('2026-12-14', JSON.stringify(old));
  const got = (await app.get('/api/days?from=2026-12-14&to=2026-12-14')).data.days['2026-12-14'];
  assert.equal((await app.put('/api/days/2026-12-14', { data: got })).status, 200);
  const again = (await app.get('/api/days?from=2026-12-14&to=2026-12-14')).data.days['2026-12-14'];
  const expected = old.breakfast.items.map((i) => (i.cf ? { ...i, cf: { name: 'Mine', icon: 'cracker:tT', g: 'grain', serv: '10', kcal: 88, p: 1.3, f: 3.8, c: 13 } } : i));
  assert.deepEqual(again.breakfast.items.map(({ fd, ...rest }) => rest), expected);
  assert.equal(again.breakfast.items[1].fd.name, 'Apple'); // filled in from the catalog the first time the day was read
});
