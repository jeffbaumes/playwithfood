// The shared food catalog: every food and food sprite lives in D1 (tables catalog_foods and catalog_sprites), edited by admins through the
// API and the admin tools. Interface icons and the mystery food stay in code (shared.js). Also validation and PNG previews of sprites.

import { json, fail, now, readJSON } from './lib.js';
import { TF, PAL, CORE_SPR, HOLD_SHAPES, FOOD_GROUPS, MYSTERY, cleanText } from '../public/shared.js';

const GROUPS = FOOD_GROUPS;
const GS_KEYS = ['fruit', 'veg', 'grain', 'protein', 'dairy'];
export const SHAPES = HOLD_SHAPES;
const FORMS = ['piece', 'drink', 'bowl'];
const ID_RE = /^[a-z][a-z0-9_]{1,40}$/;
const SPRITE_RE = /^[a-z][a-z0-9_]{1,30}$/;
const SPEC_RE = /^([a-z][a-z0-9_]{1,30})(?::([a-zA-Z]{1,3}))?$/;
const PAL_KEYS = Object.keys(PAL).join('');
const BUILTIN_SPR = CORE_SPR;
const MAX_SIDE = 16;

export class CatalogError extends Error {}
const bad = (m) => { throw new CatalogError(m); };

/* ---------- Loading, with a short per-isolate cache ----------
   Rows are never deleted (a deleted food is stored as hidden), so the newest updated_at only goes up and works as the catalog version. */

let cache = null;
const TTL = 15 * 1000;
export const invalidateCatalog = () => { cache = null; };

export async function getCatalog(env) {
  if (cache && cache.at > now() - TTL) return cache;
  const [{ results: foods }, { results: sprites }] = await Promise.all([
    env.DB.prepare('SELECT id, data, updated_at FROM catalog_foods ORDER BY sort, updated_at, id').all(),
    env.DB.prepare('SELECT name, grid, updated_at FROM catalog_sprites ORDER BY name').all(),
  ]);
  const SPR = { ...CORE_SPR }, drawn = {};
  for (const s of sprites) { SPR[s.name] = s.grid; drawn[s.name] = s.grid; }
  const all = foods.map((r) => ({ id: r.id, ...JSON.parse(r.data) }));
  const F = Object.fromEntries(all.map((f) => [f.id, f]));
  F.mystery = MYSTERY;
  const list = all.filter((f) => !f.hidden);
  list.push(MYSTERY);
  const version = Math.max(0, ...foods.map((r) => r.updated_at), ...sprites.map((r) => r.updated_at));
  cache = { at: now(), version, F, FOODS: list, SPR, SPRITES: Object.keys(SPR), payload: { version, foods: all, sprites: drawn } };
  return cache;
}
/* The next version number: always above the current one, even if the clock stands still. */
const nextVersion = async (env) => { const cat = await getCatalog(env); return Math.max(now(), cat.version + 1); };

/* ---------- Validation ---------- */

export function cleanGrid(input) {
  const rows = (Array.isArray(input) ? input.map(String) : String(input || '').split('\n')).map((r) => r.trim());
  while (rows.length && !rows[0].length) rows.shift();
  while (rows.length && !rows[rows.length - 1].length) rows.pop();
  for (let i = 0; i < rows.length; i++) if (!rows[i]) rows[i] = '.';
  if (!rows.length) bad('The grid is empty.');
  if (rows.length > MAX_SIDE || rows.some((r) => r.length > MAX_SIDE)) bad(`Sprites are at most ${MAX_SIDE}×${MAX_SIDE}. Most are 12×12.`);
  const allowed = new RegExp(`^[.123${PAL_KEYS}]*$`);
  const badRow = rows.findIndex((r) => !allowed.test(r));
  if (badRow >= 0) bad(`Row ${badRow + 1} has a character that isn’t a palette letter, ".", 1, 2 or 3.`);
  if (!rows.some((r) => /[^.]/.test(r))) bad('The grid has no pixels.');
  return rows.join('\n');
}

function spriteSpec(v, SPR, field) {
  const m = String(v || '').match(SPEC_RE);
  if (!m || !SPR[m[1]]) bad(`${field} must be a sprite name (optionally with :colors, like "fruit:rR") that exists.`);
  return v;
}
const palLetters = (v, n, field) => {
  const s = String(v || '');
  if (!new RegExp(`^[${PAL_KEYS}]{1,${n}}$`).test(s)) bad(`${field} is 1 to ${n} palette letters.`);
  return s;
};
const num = (v, max, field) => {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > max) bad(`${field} must be a number from 0 to ${max}.`);
  return Math.round(n * 10) / 10;
};

/* Merge a change into the existing food (or a new one) and check every field. */
export function buildFood(id, body, existing, SPR) {
  if (!ID_RE.test(id) || id.startsWith('c_')) bad('Food ids are lowercase letters, numbers and underscores, like "chicken_wings".');
  const base = existing ? { ...existing } : { id, tf: [], form: 'piece', col: 'tT', gs: {} };
  delete base.hidden;
  const b = { ...body };
  if (b.protein !== undefined) b.p = b.protein;
  if (b.fat !== undefined) b.f = b.fat;
  if (b.carbs !== undefined) b.c = b.carbs;
  if (b.group !== undefined) b.g = b.group;
  if (b.serving !== undefined) b.serv = b.serving;
  if (b.food_groups !== undefined) b.gs = b.food_groups;
  if (b.preparations !== undefined) b.tf = b.preparations;
  if (b.sprite !== undefined) b.spr = b.sprite;
  const f = { ...base };
  if (b.name !== undefined) f.name = cleanText(b.name, 40);
  if (!f.name) bad('Give the food a name.');
  if (b.g !== undefined) f.g = b.g;
  if (!GROUPS.includes(f.g)) bad(`group is one of ${GROUPS.join(', ')}.`);
  if (b.serv !== undefined) f.serv = cleanText(b.serv, 30);
  f.serv = f.serv || '1 serving';
  for (const [k, max, label] of [['kcal', 5000, 'kcal'], ['p', 500, 'protein'], ['f', 500, 'fat'], ['c', 1000, 'carbs']]) {
    if (b[k] !== undefined) f[k] = num(b[k], max, label);
    if (f[k] === undefined) bad(`Give the ${label} per serving.`);
  }
  if (b.gs !== undefined) {
    if (!b.gs || typeof b.gs !== 'object') bad('food_groups is an object like {"protein": 2}.');
    f.gs = {};
    for (const [k, v] of Object.entries(b.gs)) { if (!GS_KEYS.includes(k)) bad(`food_groups keys are ${GS_KEYS.join(', ')}.`); f.gs[k] = num(v, 10, `food_groups.${k}`); }
  }
  if (b.weight_grams !== undefined) b.gw = b.weight_grams;
  if (b.gw !== undefined) { if (!b.gw) delete f.gw; else f.gw = num(b.gw, 5000, 'weight_grams'); }
  if (b.form !== undefined) f.form = b.form;
  if (!FORMS.includes(f.form)) bad(`form is one of ${FORMS.join(', ')}.`);
  if (b.tf !== undefined) {
    if (!Array.isArray(b.tf) || b.tf.some((t) => !TF[t])) bad(`preparations come from: ${Object.keys(TF).join(', ')}.`);
    f.tf = [...new Set(b.tf)];
  }
  if (b.col !== undefined) f.col = palLetters(b.col, 3, 'col');
  if (b.spr !== undefined) { if (b.spr === null || b.spr === '') delete f.spr; else f.spr = spriteSpec(b.spr, SPR, 'sprite'); }
  if (b.holds !== undefined) { if (!b.holds) delete f.holds; else if (!SHAPES.includes(b.holds)) bad(`holds is one of ${SHAPES.join(', ')}.`); else f.holds = b.holds; }
  if (b.fill !== undefined) { if (!b.fill) delete f.fill; else { if (!Array.isArray(b.fill) || b.fill.length !== 3) bad('fill is three palette letters, like ["w","W","c"].'); f.fill = b.fill.map((c) => palLetters(c, 1, 'fill')); } }
  for (const k of ['hf', 'hb']) if (b[k] !== undefined) { if (!b[k]) delete f[k]; else f[k] = k === 'hb' ? palLetters(b[k], 1, k) : (Array.isArray(b[k]) && b[k].length === 3 ? b[k].map((c) => palLetters(c, 1, k)) : bad('hf is three palette letters.')); }
  if (b.v !== undefined) {
    if (!b.v) delete f.v;
    else { f.v = {}; for (const [t, s] of Object.entries(b.v)) { if (!TF[t]) bad(`v keys are preparations.`); f.v[t] = spriteSpec(s, SPR, `v.${t}`); } }
  }
  if (b.smooth !== undefined) { if (b.smooth) f.smooth = 1; else delete f.smooth; }
  for (const k of ['starter', 'avatar']) if (b[k] !== undefined) { if (!b[k]) delete f[k]; else if (Number.isInteger(b[k]) && b[k] > 0 && b[k] < 1000) f[k] = b[k]; else bad(`${k} is a whole number from 1 (its place in the list), or 0 to leave it out.`); }
  if (b.hbt !== undefined) {
    if (!b.hbt) delete f.hbt;
    else { f.hbt = {}; for (const [t, shape] of Object.entries(b.hbt)) { if (t && !TF[t]) bad('hbt keys are preparations (or "" for plain).'); if (!HOLD_SHAPES.includes(shape)) bad(`hbt values are one of ${HOLD_SHAPES.join(', ')}.`); f.hbt[t] = shape; } }
  }
  if (f.form === 'bowl' && !f.holds) f.holds = 'bowl';
  if (f.form === 'bowl' && !f.fill) bad('Bowl foods need fill: three palette letters for what is in the bowl.');
  if (f.form !== 'bowl' && !f.holds && !f.hbt && !SPR[(f.spr || f.id).split(':')[0]]) bad('Give the food a sprite (or draw one named after its id first).');
  f.id = id;
  return f;
}

/* ---------- Drawing sprites (for previews) ---------- */

export function resolveGrid(spec, SPR) {
  const m = String(spec).match(SPEC_RE);
  if (!m || !SPR[m[1]]) bad(`No sprite named "${spec}".`);
  const sw = m[2] || '';
  const rows = SPR[m[1]].trim().split('\n').map((r) => r.trim());
  const w = Math.max(...rows.map((r) => r.length));
  return rows.map((r) => r.padEnd(w, '.').split('').map((c) => c === '1' ? (sw[0] || 't') : c === '2' ? (sw[1] || sw[0] || 'T') : c === '3' ? (sw[2] || sw[1] || sw[0] || 'T') : c));
}

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
async function deflate(data) {
  const cs = new CompressionStream('deflate');
  const w = cs.writable.getWriter(); w.write(data); w.close();
  return new Uint8Array(await new Response(cs.readable).arrayBuffer());
}
/* A PNG of a resolved grid, scaled up with crisp pixels, on a cream background. */
export async function gridPNG(grid, scale = 12, pad = 1) {
  const gw = Math.max(...grid.map((r) => r.length)), gh = grid.length;
  const W = (gw + pad * 2) * scale, H = (gh + pad * 2) * scale;
  const raw = new Uint8Array((W * 3 + 1) * H);
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const bg = [255, 248, 236];
  for (let y = 0; y < H; y++) {
    raw[y * (W * 3 + 1)] = 0;
    for (let x = 0; x < W; x++) {
      const gx = Math.floor(x / scale) - pad, gy = Math.floor(y / scale) - pad;
      const ch = grid[gy] && grid[gy][gx];
      const rgb = ch && ch !== '.' && PAL[ch] ? hex(PAL[ch]) : bg;
      raw.set(rgb, y * (W * 3 + 1) + 1 + x * 3);
    }
  }
  const chunk = (type, data) => {
    const out = new Uint8Array(12 + data.length), dv = new DataView(out.buffer);
    dv.setUint32(0, data.length); out.set(new TextEncoder().encode(type), 4); out.set(data, 8);
    dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
    return out;
  };
  const ihdr = new Uint8Array(13), dv = new DataView(ihdr.buffer);
  dv.setUint32(0, W); dv.setUint32(4, H); ihdr.set([8, 2, 0, 0, 0], 8);
  const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', await deflate(raw)), chunk('IEND', new Uint8Array())];
  const png = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0; for (const p of parts) { png.set(p, o); o += p.length; }
  return png;
}
export const b64png = (png) => { let s = ''; for (let i = 0; i < png.length; i += 0x8000) s += String.fromCharCode(...png.subarray(i, i + 0x8000)); return btoa(s); };

/* ---------- Writes (admin only; callers check) ---------- */

/* Each change keeps what was there before it, so the last change can be undone. */
const remember = (env, kind, key, data, at) => env.DB.prepare('INSERT INTO catalog_history (kind, key, data, at) VALUES (?, ?, ?, ?)').bind(kind, key, data, at);
async function writeSprite(env, name, grid) {
  const at = await nextVersion(env);
  const before = await env.DB.prepare('SELECT grid FROM catalog_sprites WHERE name = ?').bind(name).first();
  await env.DB.batch([
    remember(env, 'sprite', name, before ? before.grid : null, at),
    env.DB.prepare('INSERT INTO catalog_sprites (name, grid, updated_at) VALUES (?, ?, ?) ON CONFLICT(name) DO UPDATE SET grid = excluded.grid, updated_at = excluded.updated_at').bind(name, grid, at),
  ]);
  invalidateCatalog();
}
async function writeFood(env, id, data) {
  const at = await nextVersion(env);
  const before = await env.DB.prepare('SELECT data FROM catalog_foods WHERE id = ?').bind(id).first();
  await env.DB.batch([
    remember(env, 'food', id, before ? before.data : null, at),
    env.DB.prepare('INSERT INTO catalog_foods (id, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at').bind(id, JSON.stringify(data), at),
  ]);
  invalidateCatalog();
}
const lastChange = (env, kind, key) => env.DB.prepare('SELECT id, data FROM catalog_history WHERE kind = ? AND key = ? ORDER BY id DESC LIMIT 1').bind(kind, key).first();

export async function saveSprite(env, name, grid) {
  if (!SPRITE_RE.test(name)) bad('Sprite names are lowercase letters, numbers and underscores.');
  const g = cleanGrid(grid);
  await writeSprite(env, name, g);
  return g;
}
/* Puts a sprite back to the drawing it had before its last change. */
export async function resetSprite(env, name) {
  const last = await lastChange(env, 'sprite', name);
  if (!last || last.data == null) bad('That sprite has no earlier drawing to go back to.');
  const cat = await getCatalog(env);
  if (!cat.SPR[name]) bad('No sprite has that name.');
  await writeSprite(env, name, last.data);
  return { name, now: 'the drawing it had before its last change' };
}
export async function saveFood(env, id, body) {
  const cat = await getCatalog(env);
  const f = buildFood(id, body, cat.F[id], cat.SPR);
  const { id: _, ...data } = f;
  await writeFood(env, id, data);
  return f;
}
/* delete: take it out of the catalog for everyone (stored as hidden, so meals that already have it still draw it).
   reset: undo the food's last change (a deleted food comes back; a food that was just added goes hidden). */
export async function removeFood(env, id, mode = 'delete') {
  if (id === 'mystery') bad('The mystery food has to stay.');
  if (mode === 'hide') mode = 'delete';
  if (!['delete', 'reset'].includes(mode)) bad('mode is "delete" or "reset".');
  const cat = await getCatalog(env);
  if (!cat.F[id]) bad(id.startsWith('c_') ? 'That is someone’s own food, not a catalog food.' : 'No catalog food has that id.');
  if (mode === 'reset') {
    const last = await lastChange(env, 'food', id);
    if (!last) bad('That food has no changes to undo.');
    const data = last.data == null ? { ...cat.F[id], hidden: true } : JSON.parse(last.data);
    delete data.id;
    await writeFood(env, id, data);
    return { id, done: last.data == null ? 'taken back out of the catalog (it was added by the last change)' : 'put back to how it was before its last change' };
  }
  if (cat.F[id].hidden) bad('That food is already deleted. Use mode "reset" to bring it back.');
  const { id: _, hidden, ...data } = cat.F[id];
  await writeFood(env, id, { ...data, hidden: true });
  return { id, done: 'deleted from the catalog for everyone; meals that already have it still show it. Use mode "reset" to bring it back.' };
}

/* ---------- HTTP: GET /api/catalog (public) and admin writes ---------- */

export async function catalogRoute(req, env, url, me) {
  const p = url.pathname, m = req.method;
  if (p === '/api/catalog' && m === 'GET') {
    const cat = await getCatalog(env);
    const etag = `"c2-${cat.version}"`;
    if (req.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers: { etag } });
    return json(cat.payload, 200, { etag, 'cache-control': 'no-cache' });
  }
  if (!me) return fail('Please sign in.', 401);
  if (!me.is_admin) return fail('Only admins can change the catalog.', 403);
  let r;
  try {
    if ((r = p.match(/^\/api\/catalog\/foods\/([a-z0-9_]+)$/))) {
      if (m === 'PUT') return json({ food: await saveFood(env, r[1], await readJSON(req)) });
      if (m === 'DELETE') return json(await removeFood(env, r[1], url.searchParams.get('mode') || 'delete'));
    }
    if ((r = p.match(/^\/api\/catalog\/sprites\/([a-z0-9_]+)$/))) {
      if (m === 'PUT') { const b = await readJSON(req); return json({ name: r[1], grid: await saveSprite(env, r[1], b.grid) }); }
      if (m === 'DELETE') return json(await resetSprite(env, r[1]));
      if (m === 'GET') { const cat = await getCatalog(env); if (!cat.SPR[r[1]]) return fail('No sprite has that name.', 404); return json({ name: r[1], grid: cat.SPR[r[1]].trim() }); }
    }
    if ((r = p.match(/^\/api\/catalog\/preview\/([a-zA-Z0-9_:]+)\.png$/)) && m === 'GET') {
      const cat = await getCatalog(env);
      return new Response(await gridPNG(resolveGrid(r[1], cat.SPR)), { headers: { 'content-type': 'image/png', 'cache-control': 'no-store' } });
    }
  } catch (e) {
    if (e instanceof CatalogError) return fail(e.message);
    throw e;
  }
  return fail('Not found.', 404);
}
