// Change VERSION à chaque mise à jour.
const VERSION = 'c11';
const FILES = ['./', './index.html', './game.bin', './manifest.webmanifest', './icons/apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'];
const FRESH = ['./index.html', './game.bin'];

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

// Page et jeu : on demande d'abord au serveur s'il y a une version plus récente
// (réponse 304 très légère si rien n'a changé), sinon on sert le cache (hors ligne, réseau lent).
const stamp = r => r && (r.headers.get('etag') || r.headers.get('last-modified') || r.headers.get('content-length'));
async function fresh(key) {
  const cache = await caches.open(VERSION);
  const cached = await cache.match(key);
  const network = fetch(new Request(key, { cache: 'no-cache' })).then(async res => {
    if (!res.ok) throw new Error('HTTP ' + res.status);
    if (!cached || stamp(res) !== stamp(cached)) await cache.put(key, res.clone());
    return res;
  });
  if (!cached) return network;
  const timeout = new Promise(resolve => setTimeout(() => resolve(null), key.endsWith('.bin') ? 8000 : 3500));
  try {
    return (await Promise.race([network, timeout])) || cached;
  } catch {
    return cached;
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(fresh('./index.html'));
    return;
  }
  if (url.pathname.endsWith('/game.bin')) {
    event.respondWith(fresh('./game.bin'));
    return;
  }
  event.respondWith(caches.match(request).then(hit => hit || fetch(request)));
});
