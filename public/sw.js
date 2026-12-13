// Custom Chess: keeps a copy of the game on the device.
// The newest version is used when the site answers within 3 seconds; otherwise the saved copy opens,
// so the game still starts (and can explain why) when the site is blocked.
const CACHE = 'custom-chess-v1';
const SAVE = (url) => url.origin === location.origin || url.hostname === 'cdn.jsdelivr.net';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!SAVE(url)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const net = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; });
    const wait = new Promise((r) => setTimeout(r, 3000));
    try { const first = await Promise.race([net, wait]); if (first) return first; } catch (err) {}
    const saved = (await cache.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' && (await cache.match('./', { ignoreSearch: true })));
    return saved || net;
  })());
});
