// NOOR service worker. Strategy:
//  - App shell + static assets: precached, served cache-first (offline shell works).
//  - Navigations: network-first, falling back to the cached shell (SPA, hash routing).
//  - Same-origin GET only. Cross-origin API calls (geocoding, Quran API, Supabase) are NEVER cached here.
//  - User/private data lives in IndexedDB, never in these caches. Authenticated API responses are not cached.
//  - Downloaded Quran audio uses its own cache ('noor-audio-v1'), managed by the app, not by this worker.
const VERSION = 'noor-shell-v1';
const BASE = new URL(self.registration.scope).pathname; // works at / and at a sub-path like /noor/
const abs = (p) => BASE + String(p).replace(/^\/+/, '');
const SHELL = ['', 'index.html', 'manifest.webmanifest', 'css/app.css', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon.svg', 'js/main.js'].map(abs);

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await cache.addAll(SHELL);
    // Precache all app modules listed in the generated manifest (see /js-manifest.json).
    try { const res = await fetch(abs('js-manifest.json'), { cache: 'no-store' }); if (res.ok) { const files = await res.json(); await cache.addAll(files.map(abs)); } } catch { /* first run in dev */ }
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('noor-shell-') && k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const req = e.request; const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname === abs('sw.js')) return;
  if (req.mode === 'navigate') {
    e.respondWith((async () => { try { const net = await fetch(req); return net; } catch { return (await caches.match(abs('index.html'))) || (await caches.match(abs(''))) || Response.error(); } })());
    return;
  }
  e.respondWith((async () => {
    const cached = await caches.match(req);
    if (cached) { e.waitUntil(refresh(req)); return cached; }
    try { const res = await fetch(req); if (res.ok && res.type === 'basic') { const c = await caches.open(VERSION); c.put(req, res.clone()); } return res; }
    catch { return new Response('Offline', { status: 503, statusText: 'Offline' }); }
  })());
});

async function refresh(req) { try { const res = await fetch(req); if (res.ok && res.type === 'basic') (await caches.open(VERSION)).put(req, res); } catch { /* offline */ } }

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => { const all = await clients.matchAll({ type: 'window' }); if (all[0]) return all[0].focus(); return clients.openWindow(BASE); })());
});
