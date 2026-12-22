/* Luette marche sans réseau : tout est gardé au premier passage, puis rafraîchi en arrière-plan. */
const V = 'luette-__VERSION__';
const BASE = __FICHIERS__;
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('luette-') && x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).catch(() => caches.match('./'))); return; }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request).then((x) => { if (x.ok && x.status === 200) { const y = x.clone(); caches.open(V).then((c) => c.put(e.request, y)); } return x; })));
});
