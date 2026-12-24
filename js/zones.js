// Calque « zones favorables » : note chaque pixel de la carte pour l'espèce choisie,
// en croisant arbres (IGN), altitude, pente, exposition (relief) et roche (BRGM).

import * as L from '../lib/leaflet.js';
import { PEUPLEMENTS, ROCHES, SEUIL_BON, SEUIL_CORRECT, trapeze, facteurPente, chaleurVoulue, moisUtile } from './biotope.js';
import { tuileForet, tuileRelief, tuileRoche } from './sources.js';

const N = 256, Z_FORET = 16, Z_SECOURS = 14, Z_RELIEF = 14, Z_ROCHE = 11;
/** Tuile parente au zoom zMax au plus : { z, x, y, k (échelle), ox, oy (décalage en pixels) }. */
function parente(z, x, y, zMax) {
  const d = Math.max(0, z - zMax), k = 2 ** d;
  return { z: z - d, x: Math.floor(x / k), y: Math.floor(y / k), k: 1 / k, ox: (x % k) * N / k, oy: (y % k) * N / k };
}

/** Notes 0-255 d'une tuile. Séparé du dessin pour pouvoir être testé. */
export function noterTuile({ foret, relief, roches, pf, pr, pg, espece, mois, metres }) {
  const arbres = PEUPLEMENTS.map(p => p.cle === 'hors' ? 0 : espece.arbres[p.cle] ?? 0), lisiere = espece.arbres.lisiere ?? 0;
  const sols = ROCHES.map(r => espece.sol[r.sol] ** .6), voulu = chaleurVoulue(espece, mois);
  const altitudes = new Float32Array(1500); for (let i = 0; i < 1500; i++) altitudes[i] = trapeze(i * 2, espece.alt) ** .8;
  const pentes = new Float32Array(361); for (let i = 0; i < 361; i++) pentes[i] = facteurPente(i / 4);
  const notes = new Uint8Array(N * N), pas = metres * (1 / pr.k), d = Math.max(1, Math.round(40 / metres * pf.k));
  const f = (x, y) => foret[Math.min(255, Math.max(0, y)) * N + Math.min(255, Math.max(0, x))];
  for (let y = 0, i = 0; y < N; y++) {
    const fy = Math.floor(pf.oy + y * pf.k), ry = Math.floor(pr.oy + y * pr.k), gy = Math.floor(pg.oy + y * pg.k);
    for (let x = 0; x < N; x++, i++) {
      const fx = Math.floor(pf.ox + x * pf.k), c = foret[fy * N + fx];
      let a = arbres[c];
      if (c === 0) { if (!lisiere || !(f(fx - d, fy) || f(fx + d, fy) || f(fx, fy - d) || f(fx, fy + d))) continue; a = lisiere; }
      if (a < .15) continue;
      const rx = Math.floor(pr.ox + x * pr.k), z = relief[ry * N + rx], h = altitudes[Math.min(1499, Math.max(0, z / 2 | 0))];
      if (!h) continue;
      const x0 = Math.max(0, rx - 1), x1 = Math.min(255, rx + 1), y0 = Math.max(0, ry - 1), y1 = Math.min(255, ry + 1);
      const gx = (relief[ry * N + x1] - relief[ry * N + x0]) / ((x1 - x0) * pas), gn = (relief[y0 * N + rx] - relief[y1 * N + rx]) / ((y1 - y0) * pas), g = Math.hypot(gx, gn);
      const pente = Math.atan(g) * 57.29578, sud = g ? gn / g * Math.min(1, pente / 25) : 0;
      const expo = 1 - .175 * Math.abs(sud - voulu);
      const gxr = Math.floor(pg.ox + x * pg.k);
      notes[i] = Math.min(255, 255 * a * h * sols[roches ? roches[gy * N + gxr] : 0] * expo * pentes[pente * 4 | 0]);
    }
  }
  return notes;
}

/** Du jaune (possible) au rouge orangé (très bon), de plus en plus opaque. */
const TEINTES = (() => {
  const t = new Uint8ClampedArray(1024), etapes = [[SEUIL_CORRECT, [255, 184, 40, 84]], [SEUIL_BON, [244, 118, 0, 138]], [.9, [206, 44, 0, 182]]];
  for (let n = 0; n < 256; n++) {
    const v = n / 255, i = v < SEUIL_BON ? 0 : 1, [a, ca] = etapes[i], [b, cb] = etapes[i + 1], k = Math.min(1, Math.max(0, (v - a) / (b - a)));
    for (let c = 0; c < 4; c++) t[n * 4 + c] = ca[c] + (cb[c] - ca[c]) * k;
  }
  return t;
})();

/** Peint une tuile à la fois et rend la main entre deux : la carte reste fluide sur un téléphone lent. */
let file = Promise.resolve();
function aSonTour(faire) { const p = file.then(() => new Promise(r => setTimeout(r))).then(faire); file = p.catch(() => {}); return p; }

export const CalqueZones = L.GridLayer.extend({
  options: { minZoom: 11, maxZoom: 18, tileSize: 256, updateWhenZooming: false, keepBuffer: 1, className: 'zones' },
  initialize(espece, options) { this._espece = espece; L.setOptions(this, options); },
  choisir(espece) { this._espece = espece; if (this._map) this.redraw(); },
  createTile(c, fini) {
    const toile = document.createElement('canvas'); toile.width = toile.height = N;
    this._peindre(toile, c).then(() => fini(null, toile), e => fini(e, toile));
    return toile;
  },
  async _peindre(toile, { x, y, z }) {
    let pf = parente(z, x, y, Z_FORET); const pr = parente(z, x, y, Z_RELIEF), pg = parente(z, x, y, Z_ROCHE), espece = this._espece;
    const lireForet = () => tuileForet(pf.z, pf.x, pf.y).catch(e => { if (z <= Z_SECOURS) throw e; pf = parente(z, x, y, Z_SECOURS); return tuileForet(pf.z, pf.x, pf.y); });
    const [foret, relief, roches] = await Promise.all([lireForet(), tuileRelief(pr.z, pr.x, pr.y), tuileRoche(pg.z, pg.x, pg.y).catch(() => null)]);
    await aSonTour(() => {
    if (espece !== this._espece || !toile.isConnected) return; // la carte est déjà passée à autre chose
    const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + .5) / 2 ** z))), metres = 40075016.68 * Math.cos(lat) / 2 ** z / N;
    const notes = noterTuile({ foret, relief, roches, pf, pr, pg, espece, mois: moisUtile(espece, new Date().getMonth()), metres });
    const k = toile.getContext('2d'), image = k.createImageData(N, N), p = image.data, correct = SEUIL_CORRECT * 255;
    for (let i = 0, j = 0; i < notes.length; i++, j += 4) {
      const n = notes[i]; if (n < correct) continue;
      p[j] = TEINTES[n * 4]; p[j + 1] = TEINTES[n * 4 + 1]; p[j + 2] = TEINTES[n * 4 + 2]; p[j + 3] = TEINTES[n * 4 + 3];
    }
    k.putImageData(image, 0, 0);
    });
  }
});
