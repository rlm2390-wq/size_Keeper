/* SizeKeeper service worker — offline support.
   Serves the app from cache when offline and updates itself when online. */
const VERSION = 'sizekeeper-v3';
const CORE = [
  './', './index.html', './manifest.json', './sizekeeper-privacy.html',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
  // Fonts are stored with the app so the installed app keeps its look offline
  './fonts/fonts.css',
  './fonts/barlow-condensed-latin-400-normal.woff2',
  './fonts/barlow-condensed-latin-600-normal.woff2',
  './fonts/barlow-condensed-latin-700-normal.woff2',
  './fonts/barlow-condensed-latin-800-normal.woff2',
  './fonts/barlow-condensed-latin-ext-400-normal.woff2',
  './fonts/barlow-condensed-latin-ext-600-normal.woff2',
  './fonts/barlow-condensed-latin-ext-700-normal.woff2',
  './fonts/barlow-condensed-latin-ext-800-normal.woff2',
  './fonts/dm-mono-latin-400-normal.woff2',
  './fonts/dm-mono-latin-500-normal.woff2',
  './fonts/dm-mono-latin-ext-400-normal.woff2',
  './fonts/dm-mono-latin-ext-500-normal.woff2',
  './fonts/dm-sans-latin-ext-wght-normal.woff2',
  './fonts/dm-sans-latin-wght-normal.woff2',
  './fonts/fraunces-latin-ext-wght-italic.woff2',
  './fonts/fraunces-latin-ext-wght-normal.woff2',
  './fonts/fraunces-latin-wght-italic.woff2',
  './fonts/fraunces-latin-wght-normal.woff2',
  './fonts/inter-latin-ext-wght-normal.woff2',
  './fonts/inter-latin-wght-normal.woff2',
  './fonts/manrope-latin-ext-wght-normal.woff2',
  './fonts/manrope-latin-wght-normal.woff2',
  './fonts/outfit-latin-ext-wght-normal.woff2',
  './fonts/outfit-latin-wght-normal.woff2',
  './fonts/playfair-display-latin-ext-wght-normal.woff2',
  './fonts/playfair-display-latin-wght-normal.woff2',
  './fonts/space-grotesk-latin-ext-wght-normal.woff2',
  './fonts/space-grotesk-latin-wght-normal.woff2'
];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(VERSION)
      .then(cache => Promise.all(CORE.map(url => cache.add(url).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('sizekeeper-') && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Page loads: network first (so updates arrive), cached app when offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true })
          .then(hit => hit || caches.match('./index.html'))
          .then(hit => hit || caches.match('./')))
    );
    return;
  }

  // Own files + Google Fonts: cache first, refreshed in the background.
  if (url.origin === self.location.origin || FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.open(VERSION).then(cache =>
        cache.match(req).then(cached => {
          const refresh = fetch(req).then(res => {
            if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
            return res;
          }).catch(() => cached || Response.error());
          return cached || refresh;
        })
      )
    );
  }
});
