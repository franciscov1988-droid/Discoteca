/* Service Worker — Discoteca PWA
   Estrategia:
   - Navegaciones (abrir la app): primero la red (para traer siempre la última
     versión), con respaldo al caché cuando no hay conexión.
   - Recursos propios (íconos, manifiesto): caché primero.
   - Todo lo de otros dominios (Google Fonts, GIS/OAuth, iTunes, Deezer,
     MusicBrainz, Last.fm, Google Drive) NO se intercepta: pasa directo a la red.
*/
const CACHE = 'discoteca-v10';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './favicon-64.png'
];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).catch(() => {}));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // deja pasar fuentes, OAuth y APIs

  // Navegaciones: red primero, caché de respaldo
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return r; })
        .catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
    );
    return;
  }

  // Recursos propios: caché primero, con actualización en segundo plano
  e.respondWith(
    caches.match(req).then(cached => cached || fetch(req).then(resp => {
      if (resp && resp.ok) { const cp = resp.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
      return resp;
    }))
  );
});
