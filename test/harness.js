// Runs the Worker in Node against an in-memory SQLite database with every migration applied, standing in for D1.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import worker from '../src/worker.js';

const MIGRATIONS = path.join(import.meta.dirname, '..', 'migrations');

export function makeDB(upTo) {
  const db = new DatabaseSync(':memory:');
  for (const f of fs.readdirSync(MIGRATIONS).filter((x) => x.endsWith('.sql')).sort()) {
    if (upTo && f > upTo) break;
    db.exec(fs.readFileSync(path.join(MIGRATIONS, f), 'utf8'));
  }
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => { const r = db.prepare(sql).run(...args); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: r.changes } }; },
  });
  return {
    raw: db,
    prepare: (sql) => stmt(sql),
    batch: async (list) => { const out = []; for (const s of list) out.push(await s.run()); return out; },
  };
}

export function makeApp(db = makeDB()) {
  const env = { DB: db, ASSETS: { fetch: async () => new Response('asset') } };
  let cookie = '';
  const headers = {}; // extra request headers, like cf-connecting-ip, which flint sets from the real address
  const call = async (method, p, body) => {
    const res = await worker.fetch(new Request('http://x' + p, { method, headers: { 'content-type': 'application/json', ...headers, ...(cookie ? { cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) }), env);
    const sc = res.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
    const text = await res.text(); let data; try { data = JSON.parse(text); } catch { data = text; }
    return { status: res.status, data };
  };
  return { env, db, call, headers, session: { get: () => cookie, set: (c) => { cookie = c; } }, get: (p) => call('GET', p), put: (p, b) => call('PUT', p, b), post: (p, b) => call('POST', p, b), del: (p) => call('DELETE', p) };
}
