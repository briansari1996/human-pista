// Service worker de Human · Pista. armar_app.py pone la versión y la lista de archivos.
const VERSION = '1.5.1-1b371d390d';
const CACHE = 'human-pista-' + VERSION;
const ARCHIVOS = ["./", "iconos/icono-180.png", "iconos/icono-192.png", "iconos/icono-512.png", "iconos/icono-mascara-512.png", "index.html", "manifest.webmanifest", "modelos/lobo-glb.json", "modelos/nino-anims.json", "modelos/nino-glb.json", "vendor/cannon-0.6.2.min.js", "vendor/cannon-es-0.20.0.js", "vendor/three-0.149.0.min.js"];
const FUENTES = 'human-pista-fuentes';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' })))));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE && k !== FUENTES) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => {
  if (e.data === 'actualizar') self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // version.json siempre se pide a la red, para saber si hay algo nuevo
  if (url.origin === location.origin && url.pathname.endsWith('/version.json')) {
    e.respondWith(fetch(e.request, { cache: 'no-store' }).catch(() => caches.match(e.request)));
    return;
  }
  // Fuentes de Google: se guardan la primera vez para jugar sin internet
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.open(FUENTES).then(async c => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const r = await fetch(e.request);
      if (r.ok || r.type === 'opaque') c.put(e.request, r.clone());
      return r;
    }).catch(() => caches.match(e.request)));
    return;
  }
  if (url.origin !== location.origin) return;
  if (url.pathname.endsWith('.apk')) return;   // el APK se descarga directo, no pasa por la app
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    if (e.request.mode === 'navigate') {
      const inicio = await c.match('./');
      if (inicio) return inicio;
    }
    return fetch(e.request);
  })());
});
