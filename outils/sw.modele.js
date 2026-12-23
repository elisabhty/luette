/* Luette marche sans réseau : tout est gardé au premier passage, puis rafraîchi en arrière-plan. */
const V = 'luette-__VERSION__';
const BASE = __FICHIERS__;
/* Six à la fois, trois essais par fichier : un raté passager n'annule plus toute l'installation. Le code et les polices sont exigés, les voix peuvent arriver plus tard. */
const un = async (c, u) => { for (let i = 0; ; i++) { try { const r = await fetch(new Request(u, { cache: 'reload' })); if (!r.ok) throw new Error(r.status + ' ' + u); return await c.put(u, r); } catch (e) { if (i === 2) { if (u.startsWith('audio/')) return; throw e; } await new Promise((ok) => setTimeout(ok, 500 * (i + 1))); } } };
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => { const f = [...BASE]; return Promise.all(Array.from({ length: 6 }, async () => { while (f.length) await un(c, f.shift()); })); }).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('luette-') && x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).catch(() => caches.match('./'))); return; }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request).then((x) => { if (x.ok && x.status === 200) { const y = x.clone(); caches.open(V).then((c) => c.put(e.request, y)); } return x; })));
});
