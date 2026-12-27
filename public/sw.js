/** Offline cache. The build fills in the version and the list of files. */
const CACHE = 'gxdly-' + '__VERSION__';
const FILES = ['__FILES__'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('gxdly-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/** Saved copy first: the app opens at once, computer on or off. The browser looks for a new sw.js by itself. */
async function page(request) {
  return (await caches.match('./')) ?? fetch(request);
}

// Built files never change under the same name: cache first.
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  if (request.mode === 'navigate') {
    e.respondWith(page(request));
    return;
  }
  e.respondWith(caches.match(request).then((hit) => hit ?? fetch(request)));
});
