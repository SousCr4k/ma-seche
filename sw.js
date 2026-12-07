/* Service worker : l'app fonctionne hors connexion (magasin), et les photos Open Food Facts restent en cache.
 * V5.2 (contre-audit N4-11) :
 *  • JS, CSS et manifeste passent d'abord par le RÉSEAU (le cache ne sert qu'hors connexion ou si le réseau traîne
 *    plus de 3 s) : après une mise en ligne, l'iPhone ne mélange plus jamais d'anciens et de nouveaux fichiers,
 *    même si le numéro de version ci-dessous n'a pas été changé ;
 *  • le cache des photos Open Food Facts est limité aux 300 dernières images (comme les tuiles de carte). */
const VERSION = 'ma-seche-v5.8.0';
const LIB_CACHE = 'ma-seche-lib';
const TILE_CACHE = 'ma-seche-tiles-osm-v42'; // V4.2 : nouveau cache → l'ancien (tuiles grises « API key required ») est supprimé
const IMG_CACHE = 'ma-seche-img';
const IMG_MAX = 300;
async function trim(cache, max) { const k = await cache.keys(); if (k.length > max) await Promise.all(k.slice(0, k.length - max).map(r => cache.delete(r))); }
const ASSETS = [
  './', './index.html', './styles.css', './manifest.webmanifest',
  './js/catalogue.js', './js/catalogue-extra.js', './js/recipes.js', './js/shelf.js', './js/engine.js', './js/stock.js', './js/sport.js', './js/schedule.js', './js/progress.js', './js/exercises.js', './js/scanner.js', './js/scan-worker.js', './js/device.js', './js/activity.js', './js/foodsdb.js', './js/coach.js', './js/foods5.js', './js/app/1-core.js', './js/app/2-aujourdhui.js', './js/app/3-journal.js', './js/app/4-plan.js', './js/app/5-sport.js', './js/app/6-marche.js', './js/app/7-moi.js', './js/app/9-stock.js', './js/app/10-budget.js', './js/app/8-main.js',
  './assets/keepawake.mp4', './scriptable/ma-seche-widget.js',
  './icons/apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== IMG_CACHE && k !== TILE_CACHE && k !== LIB_CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Photos Open Food Facts : cache d'abord (affichage hors ligne en magasin)
  if (/openfoodfacts\.(org|net)$/.test(url.hostname) && (e.request.destination === 'image' || /\.(jpg|jpeg|png|webp)$/i.test(url.pathname))) {
    e.respondWith(caches.open(IMG_CACHE).then(async cache => {
      const hit = await cache.match(e.request.url);
      if (hit) return hit;
      try { const res = await fetch(e.request.url, { mode: 'no-cors' }); await cache.put(e.request.url, res.clone()); trim(cache, IMG_MAX); return res; }
      catch (err) { return new Response('', { status: 504 }); }
    }));
    return;
  }
  // Fond de carte OpenStreetMap : cache d'abord → les zones déjà vues restent visibles hors ligne
  if (/(^|\.)tile\.openstreetmap\.org$/.test(url.hostname)) {
    e.respondWith(caches.open(TILE_CACHE).then(async cache => {
      const hit = await cache.match(e.request.url);
      if (hit) return hit;
      try {
        // requête CORS (OSM l'autorise) : on voit le vrai statut → on ne met jamais en cache une tuile d'erreur
        let res = null;
        try { res = await fetch(e.request.url, { mode: 'cors', credentials: 'omit', referrerPolicy: 'strict-origin-when-cross-origin' }); } catch (x) { res = null; }
        if (!res) return fetch(e.request);
        if (res.ok && /^image\//.test(res.headers.get('content-type') || 'image/')) {
          cache.put(e.request.url, res.clone());
          if (Math.random() < 0.02) cache.keys().then(k => { if (k.length > 1500) k.slice(0, k.length - 1200).forEach(r => cache.delete(r)); });
        }
        return res;
      } catch (err) { return new Response('', { status: 504 }); }
    }));
    return;
  }
  // Leaflet (CDN) : mis en cache au 1er chargement → la carte fonctionne ensuite hors ligne
  if ((url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'unpkg.com') && /leaflet@/.test(url.pathname)) {
    e.respondWith(caches.open(LIB_CACHE).then(async cache => {
      const hit = await cache.match(e.request.url); if (hit) return hit;
      const res = await fetch(e.request); if (res && res.ok) cache.put(e.request.url, res.clone()); return res;
    }));
    return;
  }
  if (url.origin !== location.origin) return; // API Open Food Facts, itinéraires, altitudes : réseau direct
  // V4.4 : la page (index.html) passe TOUJOURS d'abord par le réseau → les balises plein écran à jour
  // sont celles qu'iOS lit quand tu ajoutes l'icône ; le cache ne sert qu'hors ligne.
  if (e.request.mode === 'navigate' || /\/(index\.html)?$/.test(url.pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(VERSION);
      try {
        const res = await Promise.race([fetch(e.request, { cache: 'no-store' }), new Promise((_, rej) => setTimeout(() => rej(new Error('lent')), 4000))]);
        if (res && res.ok) { cache.put('./index.html', res.clone()); return res; }
        throw new Error('HTTP');
      } catch (x) { return (await cache.match('./index.html')) || (await cache.match(e.request, { ignoreSearch: true })) || Response.error(); }
    })());
    return;
  }
  // Code de l'app (JS, CSS, manifeste) : réseau d'abord, cache en secours
  if (/\.(js|css|webmanifest)$/.test(url.pathname)) {
    e.respondWith(caches.open(VERSION).then(async cache => {
      try {
        const res = await Promise.race([fetch(e.request, { cache: 'no-cache' }), new Promise((_, rej) => setTimeout(() => rej(new Error('lent')), 3000))]);
        if (res && res.ok) { cache.put(e.request, res.clone()); return res; }
        throw new Error('HTTP');
      } catch (x) { return (await cache.match(e.request, { ignoreSearch: true })) || Response.error(); }
    }));
    return;
  }
  // Images, vidéo, icônes : cache d'abord (rapide), mis à jour en arrière-plan
  e.respondWith(caches.open(VERSION).then(async cache => {
    const cached = await cache.match(e.request, { ignoreSearch: true });
    const network = fetch(e.request).then(res => { if (res && res.ok) cache.put(e.request, res.clone()); return res; }).catch(() => null);
    return cached || (await network) || cache.match('./index.html');
  }));
});
