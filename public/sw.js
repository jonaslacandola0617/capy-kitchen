/* Offline play: pages come from the network first, everything else from the cache first and is refreshed behind the scenes. */
const CACHE = 'capy-kitchen-v2';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE && k.startsWith('capy-kitchen-')) await caches.delete(k);
  await self.clients.claim();
})()));
/** One copy per file: a new ?v= replaces the old one. */
async function keep(cache, request, response) {
  if (request.mode !== 'navigate' && new URL(request.url).search) await cache.delete(request, { ignoreSearch: true });
  await cache.put(request, response);
}
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const net = fetch(request).then((r) => { if (r.ok && r.status === 200) keep(cache, request, r.clone()).catch(() => {}); return r; });
    if (request.mode === 'navigate') return net.catch(async () => (await cache.match(request, { ignoreSearch: true })) ?? Response.error());
    const hit = await cache.match(request);
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  })());
});
