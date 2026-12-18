/* MasrMap service worker — cache-first, versioned. */
const CACHE = 'masrmap-v1';
const CORE = [
  './',
  './index.html',
  './styles.css',
  './data.js',
  './places.js',
  './cities.js',
  './metro.js',
  './metro_geo.js',
  './roads.js',
  './art.js',
  './audio.js',
  './progress.js',
  './hooks.js',
  './app.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      // addAll fails wholesale if any URL 404s; use individual puts so one
      // missing asset never breaks the install.
      Promise.allSettled(CORE.map((u) => c.add(new Request(u, { cache: 'reload' }))))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // never touch cross-origin

  e.respondWith(
    caches.match(req, { ignoreSearch: url.pathname.endsWith('.html') }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
