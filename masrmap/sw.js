/* MasrMap service worker — HTML is network-first so deploys are visible
   immediately; static assets are cache-first with a per-deploy cache name
   (the CI workflows rewrite CACHE below with a build timestamp). */
const CACHE = 'masrmap-v3';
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

  const isPage = req.mode === 'navigate' || /\.html?$/.test(url.pathname) || url.pathname === '/';

  if (isPage) {
    // network-first for pages: a new deploy is visible on the next load,
    // and the cache is only a fallback when offline
    e.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then((hit) => {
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
