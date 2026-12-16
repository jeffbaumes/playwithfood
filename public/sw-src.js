/* Play With Food service worker. Don't load this file directly: the Worker serves it as /sw.js with
   `const BUILD = '<hash of the app files>';` in front (see serviceWorker() in src/worker.js). Every deploy that changes the app
   changes BUILD, so browsers see a new worker, install it right away, and the page reloads itself (see the PWA section of app.js).

   Strategy: network first, so you always get the newest app when online; the cached copy is only for when you're offline.
   The API, MCP and sign-in pages are never touched. */
const CACHE = 'pwf-' + BUILD;
const SHELL = ['/', '/boot.js', '/shared.js', '/app.js', '/sprites.js', '/manifest.json', '/icon-192.png'];
const SKIP = /^\/(api|mcp|oauth|\.well-known)(\/|$)|^\/sw\.js$/;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.allSettled(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('pwf-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || SKIP.test(u.pathname)) return;
  e.respondWith(fresh(r));
});
async function fresh(r) {
  const key = r.mode === 'navigate' ? '/' : r;
  try {
    const res = await fetch(r, { cache: 'no-cache' });
    if (res.ok) { const c = await caches.open(CACHE); await c.put(key, res.clone()); }
    return res;
  } catch (err) {
    const hit = await (await caches.open(CACHE)).match(key);
    return hit || Response.error();
  }
}
