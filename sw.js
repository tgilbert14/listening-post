/* THE LISTENING POST — service worker. Cache the receiver and comms portraits, serve
   it, refresh it in the background. The receiver works with the wire cut. */
const CACHE = 'listening-post-v8';
const PAGES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './operator-comms.png',
  './codec-cast.png',
  './operator-comms-crunch.png',
  './codec-cast-crunch.png',
  './field-scenes-crunch.png',
  './og-card.jpg',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PAGES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* cache-first, refresh behind: the set turns on instantly, and picks up new
   builds on the next lighting */
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then((hit) => {
      const refresh = fetch(e.request)
        .then((res) => {
          if (res && res.ok) caches.open(CACHE).then((c) => c.put(e.request, res.clone()));
          return res;
        })
        .catch(() => hit);
      return hit || refresh;
    })
  );
});
