/* Command Center Service Worker (static PWA) */
const CACHE = 'command-center-cache-v3';
const CORE = [
  './',
  './index.html',
  './manifest.json',
  './sw.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map(k => (k !== CACHE ? caches.delete(k) : Promise.resolve())));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if(event?.data?.type === 'SKIP_WAITING'){
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if(req.method !== 'GET') return;

  // Cache-first for same-origin navigation & assets
  event.respondWith((async () => {
    const url = new URL(req.url);
    const sameOrigin = url.origin === self.location.origin;

    if(!sameOrigin){
      return fetch(req);
    }

    const cached = await caches.match(req, { ignoreSearch: true });
    if(cached) return cached;

    try{
      const fresh = await fetch(req);
      const cache = await caches.open(CACHE);
      cache.put(req, fresh.clone());
      return fresh;
    }catch(e){
      // Fallback to root for navigation when offline
      if(req.mode === 'navigate'){
        const fallback = await caches.match('./index.html');
        if(fallback) return fallback;
      }
      throw e;
    }
  })());
});
