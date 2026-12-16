import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanItems, cleanMeal, cleanDay, ItemError } from '../src/lib.js';

const ok = (o = {}) => ({ k: 1, id: 'apple', q: 1, ...o });
const bad = (items) => assert.throws(() => cleanItems(items), ItemError);

test('a normal meal passes through unchanged', () => {
  const items = [ok(), { k: 2, id: 'c_12', q: 1.5, tf: 'fried', in: 1, nv: { kcal: 10, p: 1, c: 2, f: 3 }, cf: { name: 'Mine', icon: 'apple', g: 'fruit', serv: '1', kcal: 1, p: 1, f: 1, c: 1 } }];
  const out = cleanItems(items);
  assert.equal(out[1].in, 1); assert.equal(out[1].tf, 'fried'); assert.equal(out[1].cf.name, 'Mine');
  assert.deepEqual(out[0], { ...ok(), tf: null });
});
test('HTML in servings, ids and item numbers is rejected', () => {
  bad([ok({ q: '<img src=x onerror=alert(1)>' })]);
  bad([ok({ id: '"><script>' })]);
  bad([ok({ k: '1"><b>' })]);
  bad([ok({ id: 'constructor' })]);
  bad([ok({ q: 0 })]); bad([ok({ q: -1 })]); bad([ok({ q: NaN })]);
});
test('unknown preparation and unknown fields are dropped; servings are capped', () => {
  const [o] = cleanItems([ok({ tf: '<x>', evil: '<x>', q: 5000 })]);
  assert.equal(o.tf, null); assert.equal(o.evil, undefined); assert.equal(o.q, 100);
});
test('nv keeps only numbers; a bad cf is dropped', () => {
  const [o] = cleanItems([ok({ nv: { kcal: '<x>', p: 5, name: '<x>' }, cf: { name: '<x>', icon: '"><x>' } })]);
  assert.deepEqual(o.nv, { kcal: 0, p: 5, c: 0, f: 0 }); assert.equal(o.cf, undefined);
});
test('`in` must name another outer item in the same meal', () => {
  const [a, b, c] = cleanItems([ok({ k: 1 }), ok({ k: 2, in: 1 }), ok({ k: 3, in: 2 })]);
  assert.equal(b.in, 1); assert.equal(c.in, undefined);
  assert.equal(cleanItems([ok({ k: 1, in: 1 })])[0].in, undefined);
  assert.equal(cleanItems([ok({ k: 1, in: 99 })])[0].in, undefined);
});
test('repeated item numbers get a fresh one', () => {
  const out = cleanItems([ok({ k: 1 }), ok({ k: 1, id: 'pear' })]);
  assert.notEqual(out[0].k, out[1].k);
});
test('more than 40 items is rejected', () => bad(Array.from({ length: 41 }, (_, i) => ok({ k: i }))));
test('days keep their flags and clean every meal', () => {
  const d = cleanDay({ rest: true, restSleep: true, tokenGiven: 1, gotRestMove: true, breakfast: { eaten: true, items: [ok()] } });
  assert.equal(d.rest, true); assert.equal(d.tokenGiven, 1); assert.equal(d.breakfast.eaten, true);
  assert.throws(() => cleanDay({ lunch: { items: [ok({ q: '<x>' })] } }), ItemError);
  assert.throws(() => cleanMeal({ items: 'x' }), ItemError);
});
