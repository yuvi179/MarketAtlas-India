// Keeps a copy of the site so it opens without a connection. The network always comes first, so the
// daily update shows as soon as it is live.
const CACHE = 'marketatlas-2';
const FILES = [
  './',
  'css/style.css',
  'js/core.js',
  'js/company.js',
  'js/search.js',
  'js/signals.js',
  'js/views.js',
  'js/app.js',
  'data.json',
  'companies.json',
  'listed.json',
];
const FONTS = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith('marketatlas-') && k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  const { origin } = new URL(e.request.url);
  if (e.request.method !== 'GET' || (origin !== location.origin && !FONTS.includes(origin))) return;
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      try {
        const fresh = await fetch(e.request);
        if (fresh.ok) e.waitUntil(cache.put(e.request, fresh.clone()));
        return fresh;
      } catch (err) {
        const kept = await cache.match(e.request, { ignoreSearch: true });
        if (kept) return kept;
        throw err;
      }
    }),
  );
});
