// Change VERSION à chaque mise à jour du jeu pour que les iPhone téléchargent la nouvelle version.
const VERSION = 'fuma-manga-secure-3';
const FILES = ['./', './index.html', './game.bin', './manifest.webmanifest', './icons/apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== VERSION).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(caches.match('./index.html').then(hit => hit || fetch(request)));
    return;
  }
  event.respondWith(caches.match(url.pathname.endsWith('/game.bin') ? './game.bin' : request).then(hit => hit || fetch(request)));
});
