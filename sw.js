// Fonctionnement hors ligne : l'app est gardée en entier, les tuiles déjà vues aussi.
const V = 'sous-bois-v5', TUILES = 'sous-bois-tuiles', ZONES = 'sous-bois-zones', MAX_TUILES = 1400;
const APP = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'lib/leaflet.css', 'lib/leaflet.js', 'js/app.js', 'js/alertes.js', 'js/base.js', 'js/biotope.js', 'js/carnet.js', 'js/carte.js', 'js/controle.js', 'js/dessins.js', 'js/especes.js', 'js/fiches.js', 'js/gpx.js', 'js/infos.js', 'js/lieu.js', 'js/outils.js', 'js/sources.js', 'js/zones.js', 'fonts/alegreya-latin-wght-normal.woff2', 'fonts/alegreya-latin-wght-italic.woff2', 'fonts/figtree-latin-wght-normal.woff2', 'icons/icone-192.png'];

self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(APP.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('sous-bois-v') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));

// Le SCAN 25 de l'IGN a sa propre licence : il n'est jamais mis en cache ici.
const estTuile = u => (u.hostname === 'data.geopf.fr' && u.pathname === '/wmts') || (u.hostname === 's3.amazonaws.com' && u.pathname.includes('/terrarium/')) || (u.hostname === 'geoservices.brgm.fr' && /GetMap/.test(u.search));
let compteur = 0;
async function tuile(requete) {
  const garde = await caches.match(requete.url, { cacheName: ZONES }) || await caches.match(requete.url, { cacheName: TUILES });
  if (garde) return garde;
  const r = await fetch(requete);
  if (r.ok && r.type === 'cors') {
    const copie = r.clone(), c = await caches.open(TUILES); await c.put(requete.url, copie);
    if (++compteur % 60 === 0) { const l = await c.keys(); for (const k of l.slice(0, Math.max(0, l.length - MAX_TUILES))) await c.delete(k); }
  }
  return r;
}
/** L'app : toujours la copie locale, pour démarrer tout de suite même sans réseau. Une nouvelle version change V. */
async function app(requete) {
  const c = await caches.open(V), garde = await c.match(requete.mode === 'navigate' ? 'index.html' : requete, { ignoreSearch: true });
  return garde || fetch(requete);
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (estTuile(u)) e.respondWith(tuile(e.request));
  else if (u.origin === location.origin) e.respondWith(app(e.request));
});
