import test from 'node:test';
import assert from 'node:assert/strict';
import { SLOTS, addDays, goalsAt, normGoals, applyGoals, doneFor, statusFor, streakOf, streakBefore, restPlan, nutOf, itemName, addItem, mergeItems, applyOp, snapshot, canHold, RuleError, badgeList } from '../public/shared.js';

const FOODS = {
  apple: { id: 'apple', name: 'Apple', g: 'fruit', serv: '1 medium', kcal: 95, p: 0.5, f: 0.3, c: 25, gs: { fruit: 1 }, tf: ['sliced', 'chopped'], form: 'piece' },
  chicken: { id: 'chicken', name: 'Chicken', g: 'protein', serv: '3 oz', kcal: 140, p: 26, f: 3, c: 0, gs: { protein: 1 }, tf: ['grilled', 'fried'], form: 'piece' },
  bread: { id: 'bread', name: 'Bread', g: 'grain', serv: '1 slice', kcal: 80, p: 3, f: 1, c: 14, gs: { grain: 1 }, tf: ['toasted'], form: 'piece', holds: 'slice' },
  tea: { id: 'tea', name: 'Tea', g: 'drink', serv: '1 cup', kcal: 2, p: 0, f: 0, c: 0, gs: {}, tf: [], form: 'drink' },
};
const ctx = { food: (id) => FOODS[id], date: '2026-12-15', today: '2026-12-15' };
const meal = () => ({ items: [], eaten: false });

/* A complete food day, and helpers for building histories. */
const fullDay = () => Object.fromEntries(SLOTS.map((s) => [s, { items: [{ k: 1, id: 'apple', q: 1, tf: null }], eaten: true }]));
const history = (days) => (d) => days[d] || null;
const G = normGoals({});

test('nutrition totals use the details saved with the item, not the food as it is now', () => {
  const m = meal();
  addItem(m, { id: 'apple', q: 2 }, ctx);
  FOODS.apple = { ...FOODS.apple, kcal: 500, name: 'Giant apple' }; // someone edits the food later
  try {
    assert.equal(nutOf(m.items, ctx).kcal, 190);
    assert.equal(itemName(m.items[0], ctx), 'Apple');
    // adding the same food again after the edit is a separate item, so it doesn't pick up the old numbers
    addItem(m, { id: 'apple', q: 1 }, ctx);
    assert.equal(m.items.length, 2);
    assert.equal(nutOf(m.items, ctx).kcal, 190 + 500);
  } finally { FOODS.apple = { id: 'apple', name: 'Apple', g: 'fruit', serv: '1 medium', kcal: 95, p: 0.5, f: 0.3, c: 25, gs: { fruit: 1 }, tf: ['sliced', 'chopped'], form: 'piece' }; }
});
test('the same food, preparation and place adds servings; preparations that add calories are saved with the item', () => {
  const m = meal();
  addItem(m, { id: 'chicken', q: 1, tf: 'fried' }, ctx);
  addItem(m, { id: 'chicken', q: 1, tf: 'fried' }, ctx);
  addItem(m, { id: 'chicken', q: 1, tf: 'grilled' }, ctx);
  assert.equal(m.items.length, 2);
  assert.equal(m.items[0].q, 2);
  assert.deepEqual(m.items[0].fd.add, { kcal: 45, f: 5 });
  assert.equal(nutOf([m.items[0]], ctx).kcal, 2 * (140 + 45));
});
test('nutrition set by hand wins over the saved details and the preparation', () => {
  const m = meal();
  const it = addItem(m, { id: 'chicken', q: 1, tf: 'fried' }, ctx);
  it.nv = { kcal: 100, p: 1, c: 2, f: 3 };
  assert.deepEqual(nutOf(m.items, ctx), { kcal: 100, p: 1, f: 3, c: 2, gs: { protein: 1 } });
});
test('foods that can hold others, and drinks that cannot be held', () => {
  const day = {};
  applyOp(day, { t: 'add', slot: 'lunch', id: 'bread', k: 10 }, ctx);
  applyOp(day, { t: 'add', slot: 'lunch', id: 'chicken', k: 11, into: 10 }, ctx);
  applyOp(day, { t: 'add', slot: 'lunch', id: 'tea', k: 12, into: 10 }, ctx);
  assert.equal(day.lunch.items.find((i) => i.k === 11).in, 10);
  assert.equal(day.lunch.items.find((i) => i.k === 12).in, undefined);
  assert.throws(() => applyOp(day, { t: 'puton', slot: 'lunch', k: 10, into: 11 }, ctx), RuleError);
  applyOp(day, { t: 'rm', slot: 'lunch', k: 10 }, ctx);
  assert.equal(day.lunch.items.find((i) => i.k === 11).in, undefined); // what it held is let go
});
test('ops: servings, eaten, future days, and unknown items', () => {
  const day = {};
  applyOp(day, { t: 'add', slot: 'breakfast', id: 'apple', k: 1 }, ctx);
  applyOp(day, { t: 'qty', slot: 'breakfast', k: 1, q: 3 }, ctx);
  assert.equal(day.breakfast.items[0].q, 3);
  applyOp(day, { t: 'eaten', slot: 'breakfast', v: true }, ctx);
  assert.equal(day.breakfast.eaten, true);
  assert.throws(() => applyOp(day, { t: 'eaten', slot: 'lunch', v: true }, ctx), RuleError); // nothing in it
  assert.throws(() => applyOp(day, { t: 'qty', slot: 'breakfast', k: 99, q: 1 }, ctx), RuleError);
  assert.throws(() => applyOp(day, { t: 'add', slot: 'breakfast', id: 'nothing_like_it', k: 2 }, ctx), RuleError);
  assert.throws(() => applyOp({}, { t: 'eaten', slot: 'breakfast', v: true }, { ...ctx, date: '2026-12-20' }), RuleError);
  const future = {};
  applyOp(future, { t: 'add', slot: 'dinner', id: 'apple', k: 1 }, { ...ctx, date: '2026-12-20' });
  assert.equal(future.dinner.eaten, false);
});
test('copying a meal uses the foods as they are now and merges what is already there', () => {
  const m = meal();
  addItem(m, { id: 'apple', q: 1 }, ctx);
  const src = [{ k: 5, id: 'apple', q: 2, tf: null, fd: { name: 'Old apple', serv: '1', kcal: 1, p: 0, f: 0, c: 0 } }, { k: 6, id: 'chicken', q: 1, tf: 'grilled' }, { k: 7, id: 'gone', q: 1 }];
  mergeItems(m, src, [101, 102], ctx);
  assert.equal(m.items.length, 2); // apple merged, chicken added, the missing food skipped
  assert.equal(m.items[0].q, 3);
  assert.equal(m.items[1].k, 101);
});

test('streaks count the full history, not just 70 days', () => {
  const days = {};
  for (let i = 1; i <= 150; i++) days[addDays('2026-12-15', -i)] = fullDay();
  const r = streakBefore(history(days), 'food', G, '2026-12-15', 400);
  assert.deepEqual(r, { n: 150, open: false });
  assert.equal(streakOf(history(days), 'food', G, '2026-12-15'), 150);
  days['2026-12-15'] = fullDay();
  assert.equal(streakOf(history(days), 'food', G, '2026-12-15'), 151);
  assert.equal(streakBefore(history(days), 'food', G, '2026-12-15', 100).open, true); // ran out of days to look at
});
test('goals are judged as they were on each day', () => {
  const g = normGoals({}); applyGoals(g, { move: 60 }, '2026-12-10');
  const d = { move: { walk: 40 } };
  assert.equal(doneFor('move', d, goalsAt(g, '2026-12-09')), true);
  assert.equal(doneFor('move', d, goalsAt(g, '2026-12-11')), false);
});
test('a rest day covers exactly one missed day', () => {
  const days = {};
  for (let i = 4; i <= 10; i++) days[addDays('2026-12-15', -i)] = fullDay();
  const today = '2026-12-15';
  // 3 days missed (yesterday back to 3 days ago), 2 rest days: not enough to save the streak, so none are spent
  assert.deepEqual(restPlan(history(days), 'food', G, today, 2), []);
  // 1 rest day, 1 missed day
  days[addDays(today, -2)] = fullDay(); days[addDays(today, -3)] = fullDay(); days[addDays(today, -4)] = fullDay();
  assert.deepEqual(restPlan(history(days), 'food', G, today, 1), [addDays(today, -1)]);
  // 2 rest days, 2 missed days: both are covered, one rest day each
  delete days[addDays(today, -2)];
  assert.deepEqual(restPlan(history(days), 'food', G, today, 2), [addDays(today, -1), addDays(today, -2)]);
  // 2 rest days but only 1 missed day: only one is spent
  days[addDays(today, -2)] = fullDay();
  assert.deepEqual(restPlan(history(days), 'food', G, today, 2), [addDays(today, -1)]);
  // nothing to save when there was no streak
  assert.deepEqual(restPlan(history({}), 'food', G, today, 2), []);
  // a covered day keeps the streak going without adding to it
  days[addDays(today, -1)] = { rest: true };
  assert.equal(streakBefore(history(days), 'food', G, today).n, 9);
  assert.equal(statusFor('food', days[addDays(today, -1)], G), 'rest');
});
test('badges', () => {
  const list = badgeList({ anyMeal: true, best: { food: 9, sleep: 0, move: 0, all: 0 } });
  assert.equal(list.find((b) => b.id === 'streak7').v, 7);
  assert.equal(list.find((b) => b.id === 'streak30').v, 9);
});
