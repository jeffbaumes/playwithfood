import test from 'node:test';
import assert from 'node:assert/strict';
import { makeApp } from './harness.js';
import { addDays, SLOTS } from '../public/shared.js';

const today = new Date().toISOString().slice(0, 10);
const signup = async (app, handle = 'tester') => { const r = await app.post('/api/signup', { handle, name: 'T', password: 'correct horse battery', avatar: 'apple' }); assert.equal(r.status, 201); };
const full = () => Object.fromEntries(SLOTS.map((s) => [s, { items: [{ k: 1, id: 'apple', q: 1, tf: null }], eaten: true }]));
const put = (app, date, day, version = 1) => app.db.raw.prepare('INSERT OR REPLACE INTO days (user_id, date, data, updated_at, version) VALUES (1, ?, ?, 0, ?)').run(date, JSON.stringify(day), version);
const change = (app, date, ops, id) => app.post(`/api/days/${date}/changes`, { id, today, ops });
const state = (app) => JSON.parse(app.db.raw.prepare('SELECT state FROM users WHERE id = 1').get().state);

test('a change adds a food, remembers its details, and answers with the day and the streaks', async () => {
  const app = makeApp(); await signup(app);
  const r = await change(app, today, [{ t: 'add', slot: 'breakfast', id: 'apple', k: 7, q: 1 }], 'change-0001');
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.day.breakfast.items[0].fd.name, 'Apple');
  assert.equal(r.data.status.streaks.food.before, 0);
  assert.equal(r.data.status.tokens.food, 1);
});
test('a change sent twice is applied once', async () => {
  const app = makeApp(); await signup(app);
  const ops = [{ t: 'add', slot: 'lunch', id: 'banana', k: 5, q: 1 }];
  await change(app, today, ops, 'same-change-1');
  const again = await change(app, today, ops, 'same-change-1');
  assert.equal(again.status, 200);
  assert.equal(again.data.day.lunch.items.length, 1);
  assert.equal(again.data.day.lunch.items[0].q, 1);
});
test('changes from two devices at the same moment both stay', async () => {
  const app = makeApp(); await signup(app);
  const mk = (n) => change(app, today, [{ t: 'add', slot: 'dinner', id: 'apple', k: n, q: 1 }, { t: 'add', slot: 'snacks', id: 'banana', k: n + 1000, q: 1 }], 'device-change-' + n);
  await Promise.all([mk(1), mk(2), mk(3), mk(4)]);
  const d = (await app.get(`/api/days?from=${today}&to=${today}`)).data.days[today];
  assert.equal(d.dinner.items[0].q, 4); // the same food and place, four taps
  assert.equal(d.snacks.items[0].q, 4);
});
test('two devices adding different foods to one meal keep both', async () => {
  const app = makeApp(); await signup(app);
  await Promise.all(['apple', 'banana', 'orange', 'avocado'].map((id, i) => change(app, today, [{ t: 'add', slot: 'lunch', id, k: 100 + i, q: 1 }], 'multi-change-' + i)));
  const d = (await app.get(`/api/days?from=${today}&to=${today}`)).data.days[today];
  assert.deepEqual(d.lunch.items.map((i) => i.id).sort(), ['apple', 'avocado', 'banana', 'orange']);
});
test('bad changes are refused and leave the day alone', async () => {
  const app = makeApp(); await signup(app);
  await change(app, today, [{ t: 'add', slot: 'lunch', id: 'apple', k: 1 }], 'good-change-1');
  for (const ops of [[{ t: 'qty', slot: 'lunch', k: 1, q: '<img>' }], [{ t: 'add', slot: 'lunch', id: '"><x>', k: 2 }], [{ t: 'nope' }], [{ t: 'rm', slot: 'lunch', k: 999 }]]) {
    const r = await change(app, today, ops);
    assert.ok(r.status === 422 || r.status === 400, JSON.stringify(r));
  }
  const d = (await app.get(`/api/days?from=${today}&to=${today}`)).data.days[today];
  assert.equal(d.lunch.items.length, 1);
});
test('streaks come from the whole history', async () => {
  const app = makeApp(); await signup(app);
  for (let i = 1; i <= 150; i++) put(app, addDays(today, -i), full());
  const r = await app.post('/api/settle', { today });
  assert.equal(r.data.status.streaks.food.before, 150);
  assert.equal(r.data.status.best.food, 150);
});
test('best streaks that stopped counting at 70 are fixed from the history', async () => {
  const app = makeApp(); await signup(app);
  for (let i = 30; i <= 130; i++) put(app, addDays(today, -i), full()); // an old run of 101 days
  app.db.raw.prepare("UPDATE users SET state = json_set(state, '$.best', 71)").run();
  const r = await app.post('/api/settle', { today });
  assert.equal(r.data.status.best.food, 101);
  assert.equal(state(app).bestScan, 1);
});
test('a rest day is spent on a missed day, one day for one rest day', async () => {
  const app = makeApp(); await signup(app);
  for (let i = 2; i <= 6; i++) put(app, addDays(today, -i), full());
  const r = await app.post('/api/settle', { today });
  assert.equal(r.data.status.streaks.food.before, 5);
  assert.equal(r.data.status.tokens.food, 0);
  assert.deepEqual(r.data.events.filter((e) => e.type === 'rest'), [{ type: 'rest', kind: 'food', days: 1 }]);
  assert.equal(r.data.days[addDays(today, -1)].rest, true);
  const again = await app.post('/api/settle', { today });
  assert.equal(again.data.status.tokens.food, 0); // not spent twice
  assert.deepEqual(again.data.events.filter((e) => e.type === 'rest'), []);
});
test('with two rest days and two missed days both are covered; with one it is not enough', async () => {
  const two = makeApp(); await signup(two);
  for (let i = 3; i <= 6; i++) put(two, addDays(today, -i), full());
  two.db.raw.prepare("UPDATE users SET state = json_set(state, '$.tokens', 2)").run();
  const r = await two.post('/api/settle', { today });
  assert.equal(r.data.status.tokens.food, 0);
  assert.equal(r.data.status.streaks.food.before, 4);
  const one = makeApp(); await signup(one);
  for (let i = 3; i <= 6; i++) put(one, addDays(today, -i), full());
  const r1 = await one.post('/api/settle', { today });
  assert.equal(r1.data.status.tokens.food, 1); // one rest day can't save two missed days, so it is kept
  assert.equal(r1.data.status.streaks.food.before, 0);
});
test('planning a day ahead earns a rest day once', async () => {
  const app = makeApp(); await signup(app);
  app.db.raw.prepare("UPDATE users SET state = json_set(state, '$.tokens', 0)").run();
  const tomorrow = addDays(today, 1);
  const r = await change(app, tomorrow, ['breakfast', 'lunch', 'dinner'].map((slot, i) => ({ t: 'add', slot, id: 'apple', k: 10 + i })), 'plan-ahead-1');
  assert.equal(r.data.status.tokens.food, 1);
  assert.ok(r.data.events.some((e) => e.type === 'planned'));
  const again = await app.post('/api/settle', { today });
  assert.equal(again.data.status.tokens.food, 1);
});
test('completing today gives a complete event and a badge', async () => {
  const app = makeApp(); await signup(app);
  await app.post('/api/settle', { today }); // badges are recorded quietly the first time
  await change(app, today, ['breakfast', 'lunch', 'dinner'].map((slot, i) => ({ t: 'add', slot, id: 'apple', k: 20 + i })), 'meals-added-1');
  const r = await change(app, today, ['breakfast', 'lunch', 'dinner'].map((slot) => ({ t: 'eaten', slot, v: true })), 'meals-eaten-1');
  const e = r.data.events.find((x) => x.type === 'complete');
  assert.ok(e && e.streak === 1 && e.kind === 'food', JSON.stringify(r.data.events));
  assert.ok(r.data.status.badges.find((b) => b.id === 'first').got);
});
test('old copies of the app cannot give themselves rest days, badges or best streaks', async () => {
  const app = makeApp(); await signup(app);
  const r = await app.put('/api/me', { state: { tokens: 2, best: 999, comebacks: 5, badges: ['streak30'], vis: 'public' } });
  assert.equal(r.status, 200);
  const st = state(app);
  assert.equal(st.vis, 'public'); assert.equal(st.tokens, 1); assert.equal(st.best, 0); assert.equal(st.comebacks, 0); assert.equal(st.badges, undefined);
});
test('updating one of your foods can also update past days, but only when asked', async () => {
  const app = makeApp(); await signup(app);
  const f = (await app.post('/api/foods', { name: 'Bar', icon: 'bar:tT', g: 'treat', serv: '1 bar', kcal: 200, p: 5, f: 5, c: 30 })).data.food;
  await change(app, today, [{ t: 'add', slot: 'snacks', id: 'c_' + f.id, k: 1 }], 'custom-add-1');
  await app.put('/api/foods/' + f.id, { name: 'Bar', icon: 'bar:tT', g: 'treat', serv: '1 bar', kcal: 250, p: 5, f: 5, c: 30 });
  let d = (await app.get(`/api/days?from=${today}&to=${today}`)).data.days[today];
  assert.equal(d.snacks.items[0].cf.kcal, 200); // old days keep the numbers they were logged with
  await app.put('/api/foods/' + f.id, { name: 'Bar', icon: 'bar:tT', g: 'treat', serv: '1 bar', kcal: 250, p: 5, f: 5, c: 30, updatePast: true });
  d = (await app.get(`/api/days?from=${today}&to=${today}`)).data.days[today];
  assert.equal(d.snacks.items[0].cf.kcal, 250);
});
test('a friend sees the same streak the owner does', async () => {
  const app = makeApp(); await signup(app);
  for (let i = 1; i <= 100; i++) put(app, addDays(today, -i), full());
  const r = await app.get(`/api/people/tester?today=${today}`);
  assert.equal(r.data.person.streaks.food, 100);
});
test('the catalog comes from the database and has the built-in foods in order', async () => {
  const app = makeApp();
  const r = await app.get('/api/catalog');
  assert.equal(r.status, 200);
  assert.equal(r.data.foods[0].id, 'apple');
  assert.ok(r.data.foods.length > 200);
  assert.ok(r.data.sprites.banana);
  assert.ok(!r.data.sprites.star); // interface icons stay in code
  assert.equal(r.data.foods.find((f) => f.id === 'veg_soup').smooth, 1);
  assert.deepEqual(r.data.foods.find((f) => f.id === 'egg').hbt.fried, 'fried');
});
