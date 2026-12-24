// Toutes les données viennent de services publics et gratuits, sans compte ni clé personnelle :
// IGN (cartes, altitudes, lieux), BRGM (géologie), Open-Meteo (météo), iNaturalist et GBIF (relevés), geo.api.gouv.fr (communes).

import { PEUPLEMENTS, ROCHES, relief, roche, minutesSoleil, jourDeLAnnee } from './biotope.js';
import { ESPECES, especeDepuisNom } from './especes.js';

const IGN = 'https://data.geopf.fr';
export const wmts = (couche, format, prive) =>
  `${IGN}/${prive ? 'private/' : ''}wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${couche}&STYLE=normal&FORMAT=${format}&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}${prive ? '&apikey=ign_scan_ws' : ''}`;
export const URL_PLAN = wmts('GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', 'image/png');
export const URL_FORET = wmts('LANDCOVER.FORESTINVENTORY.V2', 'image/png');
export const URL_RELIEF = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
const remplir = (u, z, x, y) => u.replace('{z}', z).replace('{x}', x).replace('{y}', y);

async function lireJson(url, delai = 12000, essais = 2) {
  for (let i = 0; ; i++) {
    const stop = new AbortController(), minuteur = setTimeout(() => stop.abort(), delai);
    try {
      const r = await fetch(url, { signal: stop.signal });
      if (r.ok) return await r.json();
      if (r.status !== 429 && r.status < 500) throw new Error('réponse ' + r.status);
    } catch (e) { if (i + 1 >= essais) throw e; }
    finally { clearTimeout(minuteur); }
    if (i + 1 >= essais) throw new Error('service indisponible');
    await new Promise(r => setTimeout(r, 900 * (i + 1)));
  }
}

// ---------- Mémoire locale courte (météo, relevés) ----------
const memoire = new Map();
async function garder(cle, dureeMin, faire) {
  const m = memoire.get(cle);
  if (m && Date.now() - m.t < dureeMin * 6e4) return m.v;
  try {
    const s = JSON.parse(localStorage.getItem('sb:' + cle) || 'null');
    if (s && Date.now() - s.t < dureeMin * 6e4) { memoire.set(cle, s); return s.v; }
  } catch { /* stockage indisponible */ }
  const v = await faire(), o = { t: Date.now(), v };
  memoire.set(cle, o);
  try { localStorage.setItem('sb:' + cle, JSON.stringify(o)); } catch { nettoyer(); }
  return v;
}
/** Oublie les réponses de plus de deux semaines. */
setTimeout(() => { try { for (const k of Object.keys(localStorage)) if (k.startsWith('sb:') && !(Date.now() - JSON.parse(localStorage.getItem(k)).t < 14 * 864e5)) localStorage.removeItem(k); } catch { /* rien */ } }, 9000);
function nettoyer() { try { Object.keys(localStorage).filter(k => k.startsWith('sb:')).forEach(k => localStorage.removeItem(k)); } catch { /* rien */ } }

// ---------- Tuiles lues pixel par pixel ----------
const N = 256;
const cacheTuiles = new Map();
function memoTuile(cle, faire) {
  if (cacheTuiles.has(cle)) { const v = cacheTuiles.get(cle); cacheTuiles.delete(cle); cacheTuiles.set(cle, v); return v; }
  const p = faire().catch(e => { cacheTuiles.delete(cle); throw e; });
  cacheTuiles.set(cle, p);
  if (cacheTuiles.size > 140) cacheTuiles.delete(cacheTuiles.keys().next().value);
  return p;
}
async function pixels(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout?.(12000) }); // un réseau de fond de vallée ne doit pas bloquer la fiche
  if (!r.ok) throw new Error('tuile ' + r.status);
  const image = await createImageBitmap(await r.blob()), c = document.createElement('canvas');
  c.width = c.height = N;
  const k = c.getContext('2d', { willReadFrequently: true });
  k.drawImage(image, 0, 0, N, N); image.close?.();
  return k.getImageData(0, 0, N, N).data;
}
function classeur(liste) {
  const teintes = liste.map((e, i) => e.couleur && [i, parseInt(e.couleur.slice(0, 2), 16), parseInt(e.couleur.slice(2, 4), 16), parseInt(e.couleur.slice(4), 16)]).filter(Boolean), vus = new Map();
  return (r, v, b) => {
    const cle = r << 16 | v << 8 | b; let i = vus.get(cle);
    if (i === undefined) {
      let d = 1e9; i = 0;
      for (const [k, x, y, z] of teintes) { const e = (x - r) ** 2 + (y - v) ** 2 + (z - b) ** 2; if (e < d) { d = e; i = k; } }
      vus.set(cle, i);
    }
    return i;
  };
}
const classerForet = classeur(PEUPLEMENTS), classerRoche = classeur(ROCHES);
const classes = (d, classer) => { const s = new Uint8Array(N * N); for (let i = 0, j = 0; i < s.length; i++, j += 4) s[i] = d[j + 3] < 100 ? 0 : classer(d[j], d[j + 1], d[j + 2]); return s; };

/** Indices dans PEUPLEMENTS, 256 x 256. */
export const tuileForet = (z, x, y) => memoTuile(`f${z}/${x}/${y}`, async () => classes(await pixels(remplir(URL_FORET, z, x, y)), classerForet));
/** Altitudes en mètres, 256 x 256. */
export const tuileRelief = (z, x, y) => memoTuile(`r${z}/${x}/${y}`, async () => {
  const d = await pixels(remplir(URL_RELIEF, z, x, y)), s = new Float32Array(N * N);
  for (let i = 0, j = 0; i < s.length; i++, j += 4) s[i] = d[j] * 256 + d[j + 1] + d[j + 2] / 256 - 32768;
  return s;
});
const DEMI = 20037508.342789244;
const urlRoche = (z, x, y) => { const c = 2 * DEMI / 2 ** z; return `https://geoservices.brgm.fr/geologie?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=LITHO_1M_SIMPLIFIEE&STYLES=&CRS=EPSG:3857&BBOX=${-DEMI + x * c},${DEMI - (y + 1) * c},${-DEMI + (x + 1) * c},${DEMI - y * c}&WIDTH=256&HEIGHT=256&FORMAT=image/png&TRANSPARENT=true`; };
/** Indices dans ROCHES, 256 x 256. */
export const tuileRoche = (z, x, y) => memoTuile(`g${z}/${x}/${y}`, async () => classes(await pixels(urlRoche(z, x, y)), classerRoche));

export function position(lat, lon, z) {
  const n = 2 ** z, r = lat * Math.PI / 180, fx = (lon + 180) / 360 * n, fy = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n;
  const x = Math.floor(fx), y = Math.floor(fy);
  return { x, y, i: Math.min(N - 1, Math.floor((fy - y) * N)) * N + Math.min(N - 1, Math.floor((fx - x) * N)) };
}

// ---------- Lecture d'un lieu ----------
async function altitudes(points) {
  const l = points.map(p => p[1].toFixed(6)).join('|'), a = points.map(p => p[0].toFixed(6)).join('|');
  const j = await lireJson(`${IGN}/altimetrie/1.0/calcul/alti/rest/elevation.json?lon=${l}&lat=${a}&resource=ign_rge_alti_wld&delimiter=|&indent=false&measures=false&zonly=true`, 4500, 1); // sinon, le relief de la carte prend le relais
  if (!j.elevations || j.elevations.some(z => z < -1000)) throw new Error('altitude inconnue');
  return j.elevations;
}
export async function lireRelief(lat, lon) {
  const pas = 30, dLat = pas / 111195, dLon = dLat / Math.cos(lat * Math.PI / 180);
  try {
    const [c, n, s, e, o] = await altitudes([[lat, lon], [lat + dLat, lon], [lat - dLat, lon], [lat, lon + dLon], [lat, lon - dLon]]);
    return { altitude: c, ...relief(n, s, e, o, pas) };
  } catch {
    const lire = async (a, b) => { const p = position(a, b, 14); return (await tuileRelief(14, p.x, p.y))[p.i]; };
    const [c, n, s, e, o] = await Promise.all([lire(lat, lon), lire(lat + dLat, lon), lire(lat - dLat, lon), lire(lat, lon + dLon), lire(lat, lon - dLon)]);
    return { altitude: c, ...relief(n, s, e, o, pas) };
  }
}
/** Peuplement au point, et proximité d'une lisière à 40 m près. Hors ligne, se rabat sur des tuiles moins fines. */
export async function lireForet(lat, lon) {
  const dLat = 40 / 111195, dLon = dLat / Math.cos(lat * Math.PI / 180), debut = Date.now();
  for (const z of [16, 14, 13, 12, 11]) try {
    const lire = async (a, b) => { const p = position(a, b, z); return PEUPLEMENTS[(await tuileForet(z, p.x, p.y))[p.i]].cle; };
    const [ici, ...autour] = await Promise.all([lire(lat, lon), lire(lat + dLat, lon), lire(lat - dLat, lon), lire(lat, lon + dLon), lire(lat, lon - dLon)]);
    return { peuplement: ici, lisiere: ici === 'hors' && autour.some(c => c !== 'hors') };
  } catch (e) { if (z === 11 || Date.now() - debut > 14000) throw e; }
}
export async function lireRoche(lat, lon) { const p = position(lat, lon, 12); return ROCHES[(await tuileRoche(12, p.x, p.y))[p.i]].cle; }

/** Hauteur du relief tout autour, en degrés, tous les 10°. */
async function horizon(lat, lon, altitude) {
  const z = 11, d = [200, 400, 700, 1100, 1700, 2500, 3500, 5000, 7000, 9500, 12000], kLon = Math.cos(lat * Math.PI / 180);
  return Promise.all(Array.from({ length: 36 }, async (_, a) => {
    const r = a * Math.PI / 18; let max = 0;
    for (const m of d) {
      const p = position(lat + m * Math.cos(r) / 111195, lon + m * Math.sin(r) / 111195 / kLon, z);
      const h = (await tuileRelief(z, p.x, p.y))[p.i] - altitude - m * m / 14.8e6;
      max = Math.max(max, Math.atan(h / m) * 180 / Math.PI);
    }
    return max;
  }));
}
/** Minutes de soleil direct aujourd'hui et à la mi-saison, relief compris. */
export async function lireSoleil(lat, lon, r, date = new Date()) {
  const h = await horizon(lat, lon, r.altitude).catch(() => null);
  const jour = j => minutesSoleil(lat, j, r.pente, r.exposition, h);
  return { aujourdhui: jour(jourDeLAnnee(date)), avril: jour(110), juillet: jour(196), octobre: jour(288), reliefCompris: !!h };
}
export const lireCommune = async (lat, lon) => {
  const j = await lireJson(`https://geo.api.gouv.fr/communes?lat=${lat.toFixed(5)}&lon=${lon.toFixed(5)}&fields=nom,departement&format=json`, 8000);
  return j[0] ? { nom: j[0].nom, departement: j[0].departement?.nom || '' } : null;
};

// ---------- Météo ----------
const versSerie = d => ({ jours: d.time, t: d.temperature_2m_mean, p: d.precipitation_sum, min: d.temperature_2m_min, max: d.temperature_2m_max });
/** 32 jours passés, aujourd'hui, 9 jours à venir, à l'altitude du lieu. */
export const lireMeteo = (lat, lon, altitude) => garder(`meteo:${lat.toFixed(2)},${lon.toFixed(2)},${Math.round(altitude / 50)}`, 120, async () => {
  const j = await lireJson(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&elevation=${Math.round(altitude)}&daily=temperature_2m_mean,temperature_2m_min,temperature_2m_max,precipitation_sum&current=temperature_2m,snow_depth&past_days=32&forecast_days=10&timezone=Europe%2FParis`);
  return { ...versSerie(j.daily), aujourdhui: 32, neige: j.current?.snow_depth ?? 0, maintenant: j.current?.temperature_2m };
});
export const ETAGES = [300, 600, 900, 1200, 1500, 1800];
/** La même météo à six altitudes, pour savoir où monter. */
export const lireEtages = (lat, lon) => garder(`etages:${lat.toFixed(1)},${lon.toFixed(1)}`, 180, async () => {
  const n = ETAGES.length, j = await lireJson(`https://api.open-meteo.com/v1/forecast?latitude=${Array(n).fill(lat.toFixed(3))}&longitude=${Array(n).fill(lon.toFixed(3))}&elevation=${ETAGES}&daily=temperature_2m_mean,precipitation_sum&past_days=32&forecast_days=10&timezone=Europe%2FParis`);
  return j.map((e, i) => ({ altitude: ETAGES[i], aujourdhui: 32, ...versSerie(e.daily) }));
});
/** Météo d'une sortie passée : le jour même et les semaines d'avant. */
export async function meteoDuJour(lat, lon, jour) {
  const debut = new Date(jour + 'T12:00:00Z'); debut.setUTCDate(debut.getUTCDate() - 26);
  const age = (Date.now() - new Date(jour + 'T12:00:00Z')) / 864e5;
  const q = `latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&daily=temperature_2m_mean,temperature_2m_min,temperature_2m_max,precipitation_sum&timezone=Europe%2FParis&start_date=${debut.toISOString().slice(0, 10)}&end_date=${jour}`;
  const j = await lireJson(age < 80 ? `https://api.open-meteo.com/v1/forecast?${q}` : `https://archive-api.open-meteo.com/v1/archive?${q}`);
  const s = versSerie(j.daily), i = s.jours.length - 1, t = s.t.slice(-20).filter(Number.isFinite);
  return { min: s.min[i], max: s.max[i], pluie: s.p[i], p26: s.p.slice(-26).reduce((a, v) => a + (v || 0), 0), t20: t.reduce((a, v) => a + v, 0) / t.length };
}

// ---------- Relevés des autres cueilleurs ----------
const INAT = 'https://api.inaturalist.org/v1';
const idsInat = especes => [...new Set(ESPECES.filter(e => !especes?.length || especes.includes(e.id)).map(e => e.inat))];
const versReleve = o => {
  const e = especeDepuisNom(o.taxon?.name), [lat, lon] = (o.location || '').split(',').map(Number);
  return e && Number.isFinite(lat) ? { id: o.id, espece: e.id, nom: o.taxon.name, jour: o.observed_on, lat, lon, precision: o.positional_accuracy, masque: !!o.obscured, lieu: o.place_guess || '', verifie: o.quality_grade === 'research', auteur: o.user?.login || '', photo: o.photos?.[0]?.url?.replace('square', 'small') || null } : null;
};
/** Signalements iNaturalist autour d'un point, du plus récent au plus ancien. */
export async function lireSignalements({ lat, lon, rayon, especes, depuis, apresId }) {
  const q = new URLSearchParams({ taxon_id: idsInat(especes).join(','), lat: lat.toFixed(4), lng: lon.toFixed(4), radius: rayon, geo: 'true', verifiable: 'true', per_page: '100', order_by: 'observed_on', order: 'desc', locale: 'fr' });
  if (depuis) q.set('d1', depuis);
  if (apresId) q.set('id_above', apresId);
  const j = await lireJson(`${INAT}/observations?${q}`);
  const liste = j.results.map(versReleve).filter(Boolean);
  return { total: j.total_results, liste: especes?.length ? liste.filter(r => especes.includes(r.espece)) : liste };
}
/** Trouvailles vérifiées et précises (moins de 100 m), pour comparer la carte à la réalité. */
export async function lireTrouvailles(lat, lon, rayon) {
  const l = [];
  for (let page = 1; page <= 3; page++) {
    const j = await lireJson(`${INAT}/observations?taxon_id=${idsInat()}&lat=${lat}&lng=${lon}&radius=${rayon}&quality_grade=research&acc_below=100&geoprivacy=open&taxon_geoprivacy=open&per_page=200&page=${page}&order_by=id&order=desc`, 20000);
    l.push(...j.results.map(versReleve).filter(r => r && r.jour && !r.masque && r.precision && r.precision <= 100)); if (page * 200 >= j.total_results) break;
  }
  return l;
}
export const lireParMois = ({ lat, lon, rayon, especes }, depuis) => garder(`mois:${lat.toFixed(2)},${lon.toFixed(2)},${rayon},${depuis},${especes?.length ? idsInat(especes) : ''}`, 360, async () =>
  (await lireJson(`${INAT}/observations/histogram?taxon_id=${idsInat(especes)}&lat=${lat.toFixed(4)}&lng=${lon.toFixed(4)}&radius=${rayon}&verifiable=true&date_field=observed&interval=month&d1=${depuis}`)).results.month);
export const lirePhotos = espece => garder('photos2:' + espece.id, 60 * 24 * 14, async () => {
  const j = await lireJson(`${INAT}/observations?taxon_id=${espece.inat}&quality_grade=research&photos=true&photo_license=cc-by,cc-by-nc,cc0,cc-by-sa,cc-by-nc-sa&order_by=votes&order=desc&per_page=40&place_id=97391`);
  return j.results.filter(o => especeDepuisNom(o.taxon?.name)?.id === espece.id).slice(0, 8).map(o => ({ url: o.photos[0].url.replace('square', 'medium'), credit: o.photos[0].attribution, lien: `https://www.inaturalist.org/observations/${o.id}` }));
});

const GBIF = 'https://api.gbif.org/v1/occurrence/search';
const parCle = new Map(ESPECES.flatMap(e => e.gbif.map(k => [k, e.id])));
/** Combien de fois chaque espèce a déjà été notée à moins de 5 km (GBIF : MycoflAURA, ONF, iNaturalist…). */
export const lireDejaTrouves = (lat, lon) => garder(`deja:${lat.toFixed(3)},${lon.toFixed(3)}`, 60 * 24 * 7, async () => {
  const j = await lireJson(`${GBIF}?${[...parCle.keys()].map(k => 'taxonKey=' + k).join('&')}&hasCoordinate=true&occurrenceStatus=PRESENT&geoDistance=${lat.toFixed(4)},${lon.toFixed(4)},5km&limit=0&facet=speciesKey&facetLimit=60`);
  const s = {};
  for (const c of j.facets?.[0]?.counts || []) { const id = parCle.get(+c.name); if (id) s[id] = (s[id] || 0) + c.count; }
  return s;
});
/** Relevés historiques d'une espèce dans la vue. Beaucoup ne sont précis qu'à 3 km près. */
export async function lireHistorique(espece, b) {
  const j = await lireJson(`${GBIF}?${espece.gbif.map(k => 'taxonKey=' + k).join('&')}&hasCoordinate=true&occurrenceStatus=PRESENT&decimalLatitude=${b.sud.toFixed(3)},${b.nord.toFixed(3)}&decimalLongitude=${b.ouest.toFixed(3)},${b.est.toFixed(3)}&limit=300`);
  return { total: j.count, liste: j.results.map(o => ({ lat: o.decimalLatitude, lon: o.decimalLongitude, precision: o.coordinateUncertaintyInMeters || null, annee: o.year || null, mois: o.month || null, source: o.datasetName || '', nom: o.species || o.scientificName })) };
}

// ---------- Recherche d'un lieu ----------
export async function chercherLieu(texte, lat, lon) {
  const j = await lireJson(`${IGN}/geocodage/search?q=${encodeURIComponent(texte)}&index=poi,address&limit=8&autocomplete=1&lat=${lat.toFixed(3)}&lon=${lon.toFixed(3)}`, 8000);
  const vus = new Set(), un = v => Array.isArray(v) ? v[0] : v, nature = /commune|municipality|lieu-dit|orographique|topographique|forest|hydrograph/;
  return (j.features || []).map(f => {
    const p = f.properties, nom = un(p.name) || un(p.toponym) || p.label || '', ville = un(p.city) || '';
    return { nom, detail: [ville !== nom ? ville : '', un(p.postcode)].filter(Boolean).join(' '), lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0], rang: nature.test([p.category, p.type].flat().join(' ')) ? 0 : 1 };
  }).filter(r => { const c = r.nom + r.detail; return r.nom && !vus.has(c) && vus.add(c); }).sort((a, b) => a.rang - b.rang).slice(0, 6);
}
export { roche };
