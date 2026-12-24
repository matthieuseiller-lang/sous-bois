// La carte : fonds IGN, calques, position, repères.

import * as L from '../lib/leaflet.js';
import { CalqueZones } from './zones.js';
import { URL_PLAN, wmts, lireHistorique } from './sources.js';
import { parId } from './especes.js';
import { dessin } from './dessins.js';
import { $, etat, sauver, annoncer, article, dateCourte } from './outils.js';

export let carte;
const CREDIT_IGN = '© <a href="https://cartes.gouv.fr">IGN</a>';
const base = (url, o) => L.tileLayer(url, { crossOrigin: 'anonymous', attribution: CREDIT_IGN, maxZoom: 18, keepBuffer: 2, ...o });
export const FONDS = {
  plan: { nom: 'Plan IGN', faire: () => base(URL_PLAN, { maxNativeZoom: 19 }) },
  scan: { nom: 'IGN 1/25 000', faire: () => base(wmts('GEOGRAPHICALGRIDSYSTEMS.MAPS', 'image/jpeg', true), { maxNativeZoom: 16 }) },
  photo: { nom: 'Photo aérienne', faire: () => base(wmts('ORTHOIMAGERY.ORTHOPHOTOS', 'image/jpeg'), { maxNativeZoom: 19 }) }
};
const groupes = {}, fonds = {};
let calqueZones, calqueForet, calqueGeologie, fond, reperePoint, surPoint = () => {}, surSignalement = () => {}, surCoin = () => {}, surSortie = () => {}, surZoom = () => {};

export function creerCarte(evenements) {
  ({ surPoint, surSignalement, surCoin, surSortie, surZoom } = evenements);
  const v = etat.vue || { lat: 45.335, lon: 5.79, z: 12 };
  carte = L.map('carte', { center: [v.lat, v.lon], zoom: v.z, minZoom: 5, maxZoom: 18, zoomControl: false, attributionControl: false, tapTolerance: 18 });
  L.control.attribution({ position: 'bottomleft', prefix: false }).addTo(carte);
  if (matchMedia('(hover: hover) and (min-width: 900px)').matches) L.control.zoom({ position: 'bottomright', zoomInTitle: 'Zoomer', zoomOutTitle: 'Dézoomer' }).addTo(carte);
  L.control.scale({ position: 'bottomleft', imperial: false, maxWidth: 90 }).addTo(carte);
  for (const [n, z] of [['foret', 310], ['geologie', 320], ['zones', 330]]) { const p = carte.createPane(n); p.style.zIndex = z; p.style.pointerEvents = 'none'; }
  carte.createPane('historique').style.zIndex = 395;
  calqueForet = base(wmts('LANDCOVER.FORESTINVENTORY.V2', 'image/png'), { pane: 'foret', opacity: .55, maxNativeZoom: 16, minZoom: 8 });
  calqueGeologie = L.tileLayer.wms('https://geoservices.brgm.fr/geologie', { layers: 'SCAN_H_GEOL50', format: 'image/png', transparent: true, version: '1.3.0', pane: 'geologie', opacity: .6, attribution: '© BRGM', minZoom: 9, maxZoom: 18, crossOrigin: 'anonymous' });
  calqueZones = new CalqueZones(parId[etat.espece], { pane: 'zones' });
  for (const g of ['signalements', 'historique', 'coins', 'sorties']) groupes[g] = L.layerGroup();
  choisirFond(etat.fond); appliquerCalques();
  // Le repère se pose tout de suite, la fiche attend un instant : un double appui sert à zoomer, pas à analyser.
  let clic = null, ancien = null;
  carte.on('click', ({ latlng: { lat, lng } }) => { if (!clic) ancien = reperePoint?.getLatLng() || null; clearTimeout(clic); montrerPoint(lat, lng); clic = setTimeout(() => { clic = null; surPoint(lat, lng); }, 220); });
  carte.on('dblclick', () => { clearTimeout(clic); clic = null; if (ancien) montrerPoint(ancien.lat, ancien.lng); else cacherPoint(); });
  carte.on('moveend', () => { const c = carte.getCenter(); etat.vue = { lat: +c.lat.toFixed(5), lon: +c.lng.toFixed(5), z: carte.getZoom() }; sauver(); majHistorique(); });
  carte.on('zoomend', () => surZoom(carte.getZoom())); surZoom(carte.getZoom());
  return carte;
}
export function choisirFond(cle) {
  if (!FONDS[cle]) cle = 'plan';
  if (fond) carte.removeLayer(fond);
  fond = fonds[cle] ??= FONDS[cle].faire(); fond.addTo(carte).bringToBack(); etat.fond = cle; sauver();
}
export function appliquerCalques() {
  const c = etat.calques, poser = (couche, oui) => oui ? couche.addTo(carte) : couche.remove();
  poser(calqueZones, c.zones); poser(calqueForet, c.foret); poser(calqueGeologie, c.geologie);
  for (const g of Object.keys(groupes)) poser(groupes[g], c[g]);
  majHistorique(); sauver();
}
export function choisirEspece() { calqueZones.choisir(parId[etat.espece]); dernierHistorique = ''; majHistorique(); }

const puce = (html, classe, taille) => L.divIcon({ html, className: classe, iconSize: [taille, taille], iconAnchor: [taille / 2, taille / 2] });
export function montrerPoint(lat, lon) {
  reperePoint?.remove(); reperePoint = L.marker([lat, lon], { icon: puce('<i></i>', 'point', 26), interactive: false, keyboard: false, zIndexOffset: 900 }).addTo(carte);
}
export function cacherPoint() { reperePoint?.remove(); reperePoint = null; }
/** Amène un point dans la partie visible, au-dessus de la feuille ouverte. */
export function cadrer(lat, lon, z) {
  const zoom = Math.max(z || 0, carte.getZoom()), large = innerWidth >= 900, p = carte.project([lat, lon], zoom).add(large ? [210, 0] : [0, innerHeight * .27]);
  carte.setView(carte.unproject(p, zoom), zoom, { animate: !matchMedia('(prefers-reduced-motion: reduce)').matches });
}
export function montrerSignalements(liste, nouveaux) {
  groupes.signalements.clearLayers();
  for (const r of liste) if (!r.masque && !(r.precision > 2000)) L.marker([r.lat, r.lon], { icon: puce(dessin(r.espece, r.nom), 'releve' + (nouveaux.has(r.id) ? ' neuf' : ''), 30), title: `${parId[r.espece].nom}, ${dateCourte(r.jour)}` }).on('click', () => surSignalement(r)).addTo(groupes.signalements);
}
export function montrerCoins(coins) {
  groupes.coins.clearLayers();
  for (const c of coins) L.marker([c.lat, c.lon], { icon: puce(c.espece ? dessin(c.espece, c.nom) : '<i></i>', 'coin', 36), title: c.nom }).on('click', () => surCoin(c)).addTo(groupes.coins);
}
export function montrerSorties(sorties) {
  groupes.sorties.clearLayers();
  for (const s of sorties) if (s.trace?.length > 1) { const l = s.trace.map(p => [p[0], p[1]]); L.polyline(l, { color: '#fff', weight: 6, opacity: .8, interactive: false }).addTo(groupes.sorties); L.polyline(l, { color: '#1c6b8c', weight: 3 }).on('click', e => { L.DomEvent.stop(e); surSortie(s); }).addTo(groupes.sorties); }
}
let dernierHistorique = '', attente;
function majHistorique() {
  if (!etat.calques.historique) { groupes.historique?.clearLayers(); dernierHistorique = ''; return; }
  clearTimeout(attente);
  attente = setTimeout(async () => {
    const b = carte.getBounds().pad(.15), e = parId[etat.espece], cle = [e.id, carte.getZoom() >= 9, b.getSouth().toFixed(1), b.getWest().toFixed(1), b.getNorth().toFixed(1), b.getEast().toFixed(1)].join();
    if (cle === dernierHistorique || carte.getZoom() < 9) return;
    dernierHistorique = cle;
    try {
      const h = await lireHistorique(e, { sud: b.getSouth(), nord: b.getNorth(), ouest: b.getWest(), est: b.getEast() });
      if (cle !== dernierHistorique) return;
      groupes.historique.clearLayers();
      const vus = new Map();
      for (const o of h.liste) { const k = `${o.lat.toFixed(4)},${o.lon.toFixed(4)}`, v = vus.get(k); if (v) { v.n++; v.annee = Math.max(v.annee || 0, o.annee || 0); } else vus.set(k, { ...o, n: 1 }); }
      for (const o of vus.values()) L.circle([o.lat, o.lon], { pane: 'historique', radius: Math.min(4000, Math.max(90, o.precision || 1500)), color: '#6b2fa0', weight: 1.2, opacity: .7, fillColor: '#6b2fa0', fillOpacity: Math.min(.3, .07 + o.n * .025) }).bindTooltip(`${o.n} relevé${o.n > 1 ? 's' : ''}${o.annee ? `, dernier en ${o.annee}` : ''}`).addTo(groupes.historique);
      if (!h.liste.length) annoncer(`Aucun relevé historique dans cette vue pour ${article(e.nom)}`);
    } catch { dernierHistorique = ''; annoncer('Relevés historiques injoignables pour l’instant'); }
  }, 350);
}

// ---------- Ma position ----------
let moi, halo, veillePosition;
export const positionActuelle = () => new Promise((ok, non) => {
  if (!navigator.geolocation) return non(new Error('Ce téléphone ne donne pas sa position.'));
  navigator.geolocation.getCurrentPosition(p => ok(p.coords), e => non(new Error(e.code === 1 ? 'Position refusée. Autoriser la localisation pour ce site dans les réglages du navigateur.' : 'Position introuvable pour l’instant.')), { enableHighAccuracy: true, timeout: 15000, maximumAge: 20000 });
});
export function montrerMoi(lat, lon, precision) {
  if (!moi) { halo = L.circle([lat, lon], { radius: precision, color: '#1c6b8c', weight: 1, fillOpacity: .12, interactive: false }).addTo(carte); moi = L.marker([lat, lon], { icon: puce('<i></i>', 'moi', 20), interactive: false, keyboard: false, zIndexOffset: 1000 }).addTo(carte); }
  else { moi.setLatLng([lat, lon]); halo.setLatLng([lat, lon]).setRadius(precision); }
}
export async function meLocaliser() {
  const b = $('#b-position'); b.classList.add('actif');
  try {
    const c = await positionActuelle(); montrerMoi(c.latitude, c.longitude, c.accuracy); carte.setView([c.latitude, c.longitude], Math.max(15, carte.getZoom()));
    veillePosition ??= navigator.geolocation.watchPosition(p => montrerMoi(p.coords.latitude, p.coords.longitude, p.coords.accuracy), () => {}, { enableHighAccuracy: true, maximumAge: 5000 });
  } catch (e) { b.classList.remove('actif'); annoncer(e.message); }
}

// ---------- Trace en cours ----------
let traceHalo, traceLigne;
export function tracer(points) {
  const l = points.map(p => [p[0], p[1]]);
  if (!traceLigne) { traceHalo = L.polyline(l, { color: '#fff', weight: 8, opacity: .9, interactive: false }).addTo(carte); traceLigne = L.polyline(l, { color: '#c2185b', weight: 4, interactive: false }).addTo(carte); }
  else { traceHalo.setLatLngs(l); traceLigne.setLatLngs(l); }
}
export function finirTrace() { traceHalo?.remove(); traceLigne?.remove(); traceHalo = traceLigne = null; }

/** Petite carte dans la page d'une sortie. */
export function carteSortie(el, s, surClic) {
  const m = L.map(el, { zoomControl: false, attributionControl: false, scrollWheelZoom: false, maxZoom: 18 });
  L.control.attribution({ prefix: false }).addTo(m); FONDS.plan.faire().addTo(m);
  const l = (s.trace || []).map(p => [p[0], p[1]]), g = L.featureGroup().addTo(m);
  if (l.length > 1) { L.polyline(l, { color: '#fff', weight: 7, opacity: .9 }).addTo(g); L.polyline(l, { color: '#1c6b8c', weight: 4 }).addTo(g); L.circleMarker(l[0], { radius: 6, color: '#fff', weight: 2, fillColor: '#2c6e49', fillOpacity: 1 }).addTo(g); }
  const reperes = L.layerGroup().addTo(m);
  const majReperes = () => { reperes.clearLayers(); for (const t of s.trouvailles || []) if (t.lat) L.marker([t.lat, t.lon], { icon: puce(dessin(t.espece, ''), 'coin', 34), interactive: false }).addTo(reperes); };
  majReperes();
  if (l.length > 1) m.fitBounds(g.getBounds().pad(.12)); else m.setView([s.lat || etat.vue?.lat || 45.19, s.lon || etat.vue?.lon || 5.72], 13);
  if (surClic) m.on('click', e => surClic(e.latlng.lat, e.latlng.lng));
  return { m, majReperes };
}

// ---------- Emporter une zone hors ligne ----------
const tuile = (lat, lon, z) => { const n = 2 ** z, r = lat * Math.PI / 180; return [Math.floor((lon + 180) / 360 * n), Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n)]; };
export function listeTuiles(b, zMin, zMax) {
  const l = [];
  for (let z = zMin; z <= zMax; z++) { const [x0, y0] = tuile(b.getNorth(), b.getWest(), z), [x1, y1] = tuile(b.getSouth(), b.getEast(), z); for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) l.push([z, x, y]); }
  return l;
}
