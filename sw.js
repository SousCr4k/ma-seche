/* Service worker : l'app marche hors connexion (utile en magasin).
 * Stratégie : réponse immédiate depuis le cache, mise à jour en arrière-plan. */
const VERSION = 'ma-seche-v1.1.0';
const ASSETS = [
  './', './index.html', './styles.css', './manifest.webmanifest',
  './js/catalogue.js', './js/recipes.js', './js/engine.js', './js/app.js',
  './icons/apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // Open Food Facts : réseau direct
  e.respondWith(caches.open(VERSION).then(async cache => {
    const cached = await cache.match(e.request, { ignoreSearch: true });
    const network = fetch(e.request).then(res => { if (res && res.ok) cache.put(e.request, res.clone()); return res; }).catch(() => null);
    return cached || (await network) || cache.match('./index.html');
  }));
});
