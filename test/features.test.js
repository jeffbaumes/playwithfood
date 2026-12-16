import test from 'node:test';
import assert from 'node:assert/strict';
import { makeApp } from './harness.js';
import { weightText, snapshot, burnOf, cleanMove, activeMinutes, moveDone, nutOf, applyOp, customFood, planGoals, applyGoals, carbGoal, fatGoal, normGoals } from '../public/shared.js';

const FOODS = {
  bread: { id: 'bread', name: 'Bread', g: 'grain', serv: '1 slice', gw: 28, kcal: 80, p: 3, f: 1, c: 14, gs: { grain: 1 }, tf: [], form: 'piece' },
  soda: { id: 'soda', name: 'Soda', g: 'drink', serv: '1 can', gw: 355, kcal: 150, p: 0, f: 0, c: 39, gs: {}, tf: [], form: 'drink' },
};
const ctx = { food: (id) => FOODS[id], date: '2026-12-15', today: '2026-12-15' };

test('weights: grams for food, ml for drinks, scaled by servings, and nothing when the serving already says', () => {
  assert.equal(weightText(FOODS.bread), '28 g (1 oz)');
  assert.equal(weightText(FOODS.bread, 3), '84 g (3 oz)');
  assert.equal(weightText(FOODS.soda), '355 ml (12 fl oz)');
  assert.equal(weightText({ ...FOODS.bread, serv: '1 slice (21 g)' }), '');
  assert.equal(weightText({ ...FOODS.bread, gw: undefined }), '');
  assert.equal(snapshot(FOODS.bread).gw, 28); // a day remembers the weight too
});

test('exercise: more kinds count toward minutes and burn calories by weight', () => {
  const mv = cleanMove({ walk: 20, ex: { run: 15, bike: 0, nope: 30 }, lift: true });
  assert.deepEqual(mv, { walk: 20, lift: true, ex: { run: 15 } });
  assert.equal(activeMinutes({ move: mv }), 35);
  assert.equal(moveDone({ move: { ex: { swim: 30 } } }, normGoals({})), true);
  // (3.5−1)·80·20/60 + (9−1)·80·15/60 + 30 minutes of weights (5−1)·80·0.5 for the workout logged without minutes
  assert.equal(burnOf(mv, 80), Math.round(2.5 * 80 * 20 / 60 + 8 * 80 * 15 / 60 + 4 * 80 * 0.5));
  assert.equal(burnOf({ walk: 60 }, 0), Math.round(2.5 * 70)); // no weight: 70 kg
  assert.equal(burnOf(null, 80), 0);
});

test('food groups and weight can be set by hand on an item and on your own foods', () => {
  const day = { breakfast: { items: [], eaten: false } };
  applyOp(day, { t: 'add', slot: 'breakfast', id: 'bread', k: 1 }, ctx);
  applyOp(day, { t: 'nv', slot: 'breakfast', k: 1, v: { kcal: 160, p: 6, c: 28, f: 2, gs: { grain: 2, veg: 0.5, junk: 3 }, gw: 56 } }, ctx);
  const it = day.breakfast.items[0];
  assert.deepEqual(it.nv, { kcal: 160, p: 6, c: 28, f: 2, gs: { veg: 0.5, grain: 2 }, gw: 56 });
  assert.deepEqual(nutOf([it], ctx).gs, { veg: 0.5, grain: 2 });
  const mine = customFood('c_1', { name: 'Big roll', g: 'grain', kcal: 300, gs: { grain: 3 }, gw: 120, icon: 'bun' });
  assert.deepEqual(mine.gs, { grain: 3 });
  assert.equal(mine.gw, 120);
  assert.deepEqual(customFood('c_2', { name: 'Roll', g: 'grain', kcal: 100, icon: 'bun' }).gs, { grain: 1 });
});

test('carb and fat goals are optional and can be cleared', () => {
  const g = normGoals({ kcal: 2000 });
  assert.equal(carbGoal(g), 250); assert.equal(fatGoal(g), 67);
  applyGoals(g, { c: 180, f: 60 });
  assert.equal(carbGoal(g), 180); assert.equal(fatGoal(g), 60);
  applyGoals(g, { c: 5, f: 9999 }); // out of range: ignored
  assert.equal(g.c, 180); assert.equal(g.f, 60);
  applyGoals(g, { c: null, f: null });
  assert.equal(carbGoal(g), 250);
});

test('goal calculator: works it out, but refuses children, underweight goals and crash diets', () => {
  const base = { height: 70, age: 40, sex: 'm', weight: 200, act: 'low' };
  assert.deepEqual(planGoals({ age: 40 }).missing, ['height', 'sex', 'weight']);
  assert.match(planGoals({ ...base, age: 16 }).error, /adults/);
  const keep = planGoals(base);
  assert.equal(keep.kcal, Math.round(keep.maint / 10) * 10); assert.equal(keep.weeks, 0);
  const lose = planGoals({ ...base, goalWeight: 180, rate: 1 });
  assert.equal(lose.kcal, Math.round((lose.maint - 500) / 10) * 10);
  assert.equal(lose.weeks, 20);
  assert.equal(lose.p, 145); // 0.8 g per pound of goal weight
  assert.ok(Math.abs(lose.p * 4 + lose.c * 4 + lose.f * 9 - lose.kcal) < 20);
  assert.match(planGoals({ ...base, goalWeight: 110 }).error, /healthy weight/);
  const small = planGoals({ height: 62, age: 30, sex: 'f', weight: 130, goalWeight: 120, rate: 2, act: 'low' });
  assert.ok(small.kcal >= 1200);
  assert.ok(small.rate <= 1.3); // at most 1% of body weight a week
  assert.ok(small.notes.length);
  assert.equal(planGoals({ ...base, goalWeight: 220, rate: 2 }).rate, 0.5); // gaining is slowed down
});

/* ---------- Through the API ---------- */
const signup = async (app) => {
  const r = await app.post('/api/signup', { handle: 'feat', name: 'F', password: 'correct horse battery', avatar: 'apple' });
  assert.equal(r.status, 201, JSON.stringify(r.data));
};
const TODAY = new Date().toISOString().slice(0, 10);

test('the catalog has serving weights, and days remember them', async () => {
  const app = makeApp(); await signup(app);
  const cat = (await app.get('/api/catalog')).data;
  const by = Object.fromEntries(cat.foods.map((f) => [f.id, f]));
  assert.equal(by.bread.gw, 28); assert.equal(by.soda.gw, 355);
  const missing = cat.foods.filter((f) => f.id !== 'mystery' && !f.gw && !f.hidden).map((f) => f.id);
  assert.deepEqual(missing, []);
  const r = await app.post(`/api/days/${TODAY}/changes`, { id: 'feat-change-1', today: TODAY, ops: [{ t: 'add', slot: 'lunch', id: 'bread', k: 7 }] });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.day.lunch.items[0].fd.gw, 28);
});

test('saved meals can be made on their own, renamed and changed', async () => {
  const app = makeApp(); await signup(app);
  const m = { items: [{ k: 1, id: 'bread', q: 2, tf: null }] };
  const made = await app.post('/api/saved', { name: 'Toast', m });
  assert.equal(made.status, 201);
  const ch = await app.call('PATCH', '/api/saved/' + made.data.id, { name: 'Two toasts and a soda', m: { items: [...m.items, { k: 2, id: 'soda', q: 1, tf: null }] } });
  assert.equal(ch.status, 200, JSON.stringify(ch.data));
  const list = (await app.get('/api/saved')).data.saved;
  assert.equal(list[0].name, 'Two toasts and a soda');
  assert.deepEqual(list[0].m.items.map((i) => i.id), ['bread', 'soda']);
  assert.equal((await app.call('PATCH', '/api/saved/' + made.data.id, { m: { items: [] } })).status, 400);
  assert.equal((await app.call('PATCH', '/api/saved/' + made.data.id, { name: 'Just a rename' })).data.m.items.length, 2);
});

test('own foods keep food groups and weight; settings keep weight, goal weight and pace; exercise kinds are saved', async () => {
  const app = makeApp(); await signup(app);
  const f = await app.post('/api/foods', { name: 'Big roll', g: 'grain', kcal: 300, p: 9, c: 55, f: 4, gs: { grain: 3, nope: 1 }, gw: 120, icon: 'bun' });
  assert.equal(f.status, 201, JSON.stringify(f.data));
  assert.deepEqual(f.data.food.gs, { grain: 3 }); assert.equal(f.data.food.gw, 120);
  const me = await app.put('/api/me', { state: { weight: 182.4, goalWeight: 170, rate: 1 }, goals: { c: 200, f: 60 } });
  assert.equal(me.status, 200);
  assert.equal(me.data.user.state.weight, 182.4); assert.equal(me.data.user.state.goalWeight, 170); assert.equal(me.data.user.state.rate, 1);
  assert.equal(me.data.user.goals.c, 200); assert.equal(me.data.user.goals.f, 60);
  const cleared = await app.put('/api/me', { state: { goalWeight: null, weight: 5 } });
  assert.equal(cleared.data.user.state.goalWeight, undefined); assert.equal(cleared.data.user.state.weight, 182.4);
  const r = await app.post(`/api/days/${TODAY}/changes`, { id: 'feat-change-2', today: TODAY, ops: [{ t: 'move', v: { walk: 10, ex: { run: 20, swim: 15 } } }] });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.deepEqual(r.data.day.move, { walk: 10, ex: { run: 20, swim: 15 } });
  assert.equal(r.data.status.streaks.move.done, true);
});

test('MCP: exercise kinds, calories burned, carb and fat goals, food weights and groups', async () => {
  const { sha256 } = await import('../src/lib.js');
  const app = makeApp(); await signup(app);
  await app.put('/api/me', { state: { weight: 176 } });
  const token = 'mcp-test-token-' + 'x'.repeat(24);
  app.db.prepare("INSERT INTO oauth_tokens (token_hash, kind, client_id, user_id, expires_at, created_at) VALUES (?, 'access', 'c', 1, ?, 0)").bind(await sha256(token), Date.now() + 1e6).run();
  app.headers.authorization = 'Bearer ' + token;
  let n = 0;
  const tool = async (name, args) => {
    const r = await app.post('/mcp', { jsonrpc: '2.0', id: ++n, method: 'tools/call', params: { name, arguments: args } });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.ok(!r.data.result.isError, JSON.stringify(r.data.result));
    return JSON.parse(r.data.result.content[0].text);
  };
  const ex = await tool('log_exercise', { date: TODAY, walk_minutes: 20, activities: { run: 30 } });
  assert.deepEqual(ex.exercise.activities, { walk: 20, run: 30 });
  assert.equal(ex.exercise.kcal_burned, Math.round((2.5 * 20 / 60 + 8 * 30 / 60) * 176 / 2.20462));
  const st = await tool('log_exercise', { date: TODAY, strength: true });
  assert.equal(st.exercise.activities.weights, 30); assert.equal(st.exercise.strength_workout, true);
  const st2 = await tool('log_exercise', { date: TODAY, activities: { weights: 45 } });
  assert.equal(st2.exercise.activities.weights, 45); assert.equal(st2.exercise.active_minutes, 95);
  const g = await tool('set_goals', { carbs: 180, fat: 55 });
  assert.equal(g.goals.carbs, 180); assert.equal(g.goals.fat, 55);
  const f = await tool('create_my_food', { name: 'Burrito bowl', group: 'grain', kcal: 650, protein: 30, fat: 20, carbs: 80, weight_grams: 450, food_groups: { grain: 2, protein: 2, veg: 1 } });
  assert.ok(JSON.stringify(f).includes('Burrito bowl'));
  const found = await tool('search_foods', { query: 'white bread' });
  assert.ok(JSON.stringify(found).includes('28 g'), JSON.stringify(found).slice(0, 300));
});
