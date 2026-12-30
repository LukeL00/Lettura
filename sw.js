// Keeps Lettura working offline. App files are cached on install; dictionaries, books, fonts,
// the PDF reader and the voice engine are cached the first time they load.
const CACHE = 'lettura-v4', BIG = 'lettura-data-2';
const APP = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'voice-worker.js', 'voice-worker.js?v=3', 'library/index.js?v=2'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(APP)).then(() => self.skipWaiting()));
});
// Only clear Lettura's own old caches: other apps share this address.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('lettura-') && k !== CACHE && k !== BIG).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const keep = (name, req, r) => { if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(name).then(c => c.put(req, copy)).catch(() => {}); } return r; };
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const versioned = url.origin === location.origin && url.searchParams.has('v');
  if (versioned || /fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net/.test(url.host)) {
    // These never change under the same address: cache first. The voice worker stores its own large files.
    const big = /\.(wasm|data)$/.test(url.pathname);
    e.respondWith(caches.match(req).then(m => m || fetch(req).then(r => big ? r : keep(BIG, req, r))));
    return;
  }
  // App files: network first so updates arrive, cache when offline.
  if (url.origin === location.origin)
    e.respondWith(fetch(req).then(r => keep(CACHE, req, r)).catch(() => caches.match(req).then(m => m || caches.match('index.html'))));
});
