// Serves the app for browser tests: the real Worker code against an in-memory SQLite database, with public/ as the static files.
// node test/serve.js [port]   (the database starts empty, with every migration applied)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { makeDB } from './harness.js';
import worker from '../src/worker.js';

const PUBLIC = path.join(import.meta.dirname, '..', 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css' };

export function assets() {
  return { fetch: async (req) => {
    let p = decodeURIComponent(new URL(req.url).pathname);
    if (p.endsWith('/')) p += 'index.html';
    let file = path.join(PUBLIC, p);
    if (!file.startsWith(PUBLIC) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(PUBLIC, 'index.html');
    return new Response(fs.readFileSync(file), { headers: { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' } });
  } };
}

export function startServer({ db = makeDB(), port = 0 } = {}) {
  const env = { DB: db, ASSETS: assets() };
  const server = http.createServer(async (req, res) => {
    const chunks = []; for await (const c of req) chunks.push(c);
    const url = new URL(req.url, `http://${req.headers.host}`);
    const r = new Request(url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) });
    let out;
    try {
      out = await worker.fetch(r, env);
    } catch (e) { console.error(e); out = new Response('error', { status: 500 }); }
    const headers = {}; out.headers.forEach((v, k) => { headers[k] = v; });
    const cookies = out.headers.getSetCookie ? out.headers.getSetCookie() : [];
    if (cookies.length) headers['set-cookie'] = cookies;
    res.writeHead(out.status, headers); res.end(Buffer.from(await out.arrayBuffer()));
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok({ server, db, env, url: `http://127.0.0.1:${server.address().port}` })));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { url } = await startServer({ port: Number(process.argv[2]) || 8801 });
  console.log('serving', url);
}
