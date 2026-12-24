// Le cœur de l'app : noter un lieu (où) et un moment (quand) pour une espèce.
// Fonctions pures, sans réseau ni affichage, testées dans tests/.

/** Peuplements de la BD Forêt V2 de l'IGN : couleur de la carte, code officiel, nom affiché. */
export const PEUPLEMENTS = [
  { cle: 'hors', nom: 'Hors forêt' },
  { cle: 'sapinepicea', couleur: '1ae6e6', codes: ['FF2G61-61'], nom: 'Sapin, épicéa' },
  { cle: 'hetre', couleur: '00b9a8', codes: ['FF1-09-09'], nom: 'Hêtre' },
  { cle: 'chenes', couleur: '004d2e', codes: ['FF1G01-01'], nom: 'Chênes' },
  { cle: 'chenevert', couleur: '668040', codes: ['FF1G06-06'], nom: 'Chêne vert' },
  { cle: 'chataignier', couleur: '40ff26', codes: ['FF1-10-10'], nom: 'Châtaignier' },
  { cle: 'feuillus', couleur: '00931b', codes: ['FF1-00-00', 'FF1-00'], nom: 'Feuillus mélangés' },
  { cle: 'feuillus', couleur: '017838', codes: [], nom: 'Feuillus mélangés' },
  { cle: 'feuillus2', couleur: 'afca59', codes: ['FF1-49-49', 'FF1-14-14'], nom: 'Autres feuillus (frêne, aulne…)' },
  { cle: 'mixtef', couleur: 'ff9833', codes: ['FF31'], nom: 'Feuillus et quelques résineux' },
  { cle: 'mixtec', couleur: 'ff4033', codes: ['FF32'], nom: 'Résineux et quelques feuillus' },
  { cle: 'conif', couleur: '0000ff', codes: ['FF2-00-00', 'FF2-00'], nom: 'Résineux mélangés' },
  { cle: 'conif', couleur: '8080ff', codes: [], nom: 'Résineux mélangés' },
  { cle: 'conif2', couleur: '01929f', codes: ['FF2-90-90', 'FF2-91-91'], nom: 'Autres résineux' },
  { cle: 'pinsylvestre', couleur: '9926ff', codes: ['FF2-52-52'], nom: 'Pin sylvestre' },
  { cle: 'pinnoir', couleur: '390bd7', codes: ['FF2G53-53'], nom: 'Pin noir, pin laricio' },
  { cle: 'pincrochets', couleur: '8761fa', codes: ['FF2G58-58'], nom: 'Pin à crochets, pin cembro' },
  { cle: 'pins', couleur: 'ff99ff', codes: ['FF2-80-80', 'FF2-81-81'], nom: 'Pins mélangés' },
  { cle: 'pinmaritime', couleur: 'bf26ff', codes: ['FF2-51-51'], nom: 'Pin maritime' },
  { cle: 'pinalep', couleur: 'ff1acd', codes: ['FF2-57-57'], nom: 'Pin d’Alep' },
  { cle: 'meleze', couleur: '6180ff', codes: ['FF2-63-63'], nom: 'Mélèze' },
  { cle: 'douglas', couleur: '3399ff', codes: ['FF2-64-64'], nom: 'Douglas' },
  { cle: 'coupe', couleur: 'e5c45d', codes: ['FF0'], nom: 'Coupe ou jeune plantation' },
  { cle: 'ouvertf', couleur: 'ccffbf', codes: ['FO1'], nom: 'Bois clair de feuillus' },
  { cle: 'ouvertc', couleur: '99b3cc', codes: ['FO2'], nom: 'Bois clair de résineux' },
  { cle: 'ouvertm', couleur: 'ffd138', codes: ['FO3'], nom: 'Bois clair mélangé' },
  { cle: 'ouvert', couleur: 'b29e93', codes: ['FO0'], nom: 'Forêt ouverte sans arbres' },
  { cle: 'peuplier', couleur: 'ffff32', codes: ['FP'], nom: 'Peupleraie' },
  { cle: 'lande', couleur: 'ffe6bf', codes: ['LA4'], nom: 'Lande' },
  { cle: 'herbe', couleur: 'ffffb9', codes: ['LA6'], nom: 'Pelouse, prairie d’altitude' }
];
export const nomPeuplement = cle => (PEUPLEMENTS.find(p => p.cle === cle) || PEUPLEMENTS[0]).nom;
export function peuplementDepuisCode(code) {
  const exact = PEUPLEMENTS.find(p => (p.codes || []).includes(code));
  if (exact) return exact.cle;
  if (/^FF1/.test(code)) return 'feuillus';
  if (/^FF2/.test(code)) return 'conif';
  if (/^FF3/.test(code)) return 'mixtef';
  return 'hors';
}

/** Roches de la carte lithologique du BRGM au 1/1 000 000, et le sol qu'elles donnent en général. */
export const ROCHES = [
  { cle: 'inconnue', nom: 'Sous-sol inconnu', sol: 'neutre' },
  { cle: 'calcaire', couleur: '73b3ff', code: '2', nom: 'Calcaires, marnes, gypse', sol: 'calcaire' },
  { cle: 'craie', couleur: 'bfd1ff', code: '3', nom: 'Craie', sol: 'calcaire' },
  { cle: 'argile', couleur: 'd4ffbf', code: '1', nom: 'Argiles', sol: 'neutre' },
  { cle: 'gres', couleur: 'f5c97a', code: '5', nom: 'Grès', sol: 'acide' },
  { cle: 'sable', couleur: 'ffff73', code: '6', nom: 'Sables', sol: 'acide' },
  { cle: 'basalte', couleur: '004ca8', code: '7', nom: 'Roches volcaniques', sol: 'neutre' },
  { cle: 'granite', couleur: 'ff0000', code: '8', nom: 'Granites', sol: 'acide' },
  { cle: 'ophiolite', couleur: '008700', code: '9', nom: 'Ophiolites', sol: 'neutre' },
  { cle: 'gneiss', couleur: 'ffbfe8', code: '10', nom: 'Gneiss', sol: 'acide' },
  { cle: 'micaschiste', couleur: 'ffebbf', code: '11', nom: 'Micaschistes', sol: 'acide' },
  { cle: 'schiste', couleur: '8a8a45', code: '12', nom: 'Schistes et grès', sol: 'acide' }
];
export const roche = cle => ROCHES.find(r => r.cle === cle) || ROCHES[0];
export const TENDANCE = { calcaire: 'sol plutôt calcaire', neutre: 'sol plutôt neutre', acide: 'sol plutôt acide' };

export const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** 0 hors de [a, d], 1 entre b et c, pente douce entre les deux. */
export const trapeze = (v, [a, b, c, d]) => v <= a || v >= d ? 0 : v < b ? (v - a) / (b - a) : v > c ? (d - v) / (d - c) : 1;

export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

// ---------- Où : le biotope ----------

/** Orientation d'un versant ramenée entre -1 (plein nord, raide) et 1 (plein sud, raide). */
export const indiceSud = (pente, exposition) => -Math.cos(exposition * Math.PI / 180) * Math.min(1, pente / 25);

/** Ce que l'espèce cherche en ce moment : plus d'ombre l'été, plus de soleil au printemps et en fin d'automne. */
export function chaleurVoulue(espece, mois) {
  const saison = [.2, .2, .2, .2, .1, -.1, -.3, -.3, 0, .2, .3, .3][mois];
  return borne(espece.chaleur + saison, -1, 1);
}
export const facteurExposition = (espece, mois, sud) => 1 - .35 * Math.abs(sud - chaleurVoulue(espece, mois)) / 2;
export const facteurPente = pente => pente <= 30 ? 1 : pente >= 50 ? .2 : 1 - .8 * (pente - 30) / 20;

/**
 * Note un lieu de 0 à 1.
 * lieu : { altitude, pente, exposition, peuplement, roche, lisiere }
 */
export function noterLieu(espece, lieu, mois) {
  let arbres = espece.arbres[lieu.peuplement] ?? 0;
  if (lieu.lisiere) arbres = Math.max(arbres, espece.arbres.lisiere ?? 0);
  const altitude = trapeze(lieu.altitude, espece.alt);
  const sol = espece.sol[roche(lieu.roche).sol];
  const sud = indiceSud(lieu.pente, lieu.exposition);
  const expo = facteurExposition(espece, mois, sud);
  const pente = facteurPente(lieu.pente);
  return { arbres, altitude, sol, expo, pente, total: arbres * altitude ** .8 * sol ** .6 * expo * pente };
}
export const SEUIL_BON = .62, SEUIL_CORRECT = .4;
export const verdictLieu = n => n >= SEUIL_BON ? { rang: 3, mot: 'Très bon coin' } : n >= SEUIL_CORRECT ? { rang: 2, mot: 'Bon coin possible' } : n >= .18 ? { rang: 1, mot: 'Peu probable' } : { rang: 0, mot: 'Pas son milieu' };

// ---------- Quand : la saison et la météo ----------

const POIDS_SAISON = [0, .35, .75, 1];
/** Poids de la saison, lissé d'un mois sur l'autre. */
export function poidsSaison(espece, date) {
  const m = date.getMonth(), j = date.getDate(), p = i => POIDS_SAISON[espece.saison[(i + 12) % 12]];
  const t = (j - 15) / 30;
  return t < 0 ? p(m) * (1 + t) + p(m - 1) * -t : p(m) * (1 - t) + p(m + 1) * t;
}
/** 1 dans la plage la plus courante, 0,5 en bordure, 0 trois degrés plus loin. */
export function facteurTemperature(espece, t) {
  const [q10, b, c, q90] = espece.meteo.t, a = Math.min(q10, b - 1.5), d = Math.max(q90, c + 1.5);
  if (t >= b && t <= c) return 1;
  return t < b ? (t >= a ? .5 + .5 * (t - a) / (b - a) : borne(.5 * (t - a + 3) / 3)) : (t <= d ? 1 - .5 * (t - c) / (d - c) : borne(.5 - .5 * (t - d) / 3));
}
/** Croît avec la pluie : aucune limite haute n'a été observée. */
export const facteurPluie = (espece, mm) => { const [a, b, c] = espece.meteo.p; return mm <= .3 * a ? 0 : mm < a ? .45 * (mm - .3 * a) / (.7 * a) : mm < b ? .45 + .3 * (mm - a) / (b - a) : mm < c ? .75 + .25 * (mm - b) / (c - b) : 1; };

const moyenne = l => l.reduce((s, v) => s + v, 0) / l.length;
/** Température moyenne des 20 derniers jours et pluie des 26 derniers jours, au jour i de la série. */
export function cumul(serie, i) {
  const t = serie.t.slice(Math.max(0, i - 19), i + 1).filter(Number.isFinite), p = serie.p.slice(Math.max(0, i - 25), i + 1).filter(Number.isFinite);
  return { t20: t.length ? moyenne(t) : null, p26: p.reduce((s, v) => s + v, 0) };
}
/** Indice de pousse de 0 à 1 pour une date. serie : { jours: ['AAAA-MM-JJ'], t: [], p: [] } */
export function noterMoment(espece, serie, i) {
  const date = new Date(serie.jours[i] + 'T12:00:00'), saison = poidsSaison(espece, date);
  if (!espece.meteo) return { saison, meteo: null, total: saison };
  const { t20, p26 } = cumul(serie, i);
  if (t20 === null) return { saison, meteo: null, total: saison };
  const temperature = facteurTemperature(espece, t20), pluie = facteurPluie(espece, p26);
  return { saison, temperature, pluie, meteo: temperature * pluie, t20, p26, total: saison * temperature * pluie };
}
export function verdictMoment(m) {
  if (m.saison < .05) return { rang: 0, mot: 'Hors saison' };
  if (m.total >= .6) return { rang: 3, mot: 'C’est le moment' };
  if (m.total >= .3) return { rang: 2, mot: 'Ça peut sortir' };
  return { rang: 1, mot: m.saison < .3 ? 'Fin ou début de saison' : 'Conditions défavorables' };
}
/** Prochain mois où l'espèce sort franchement. */
export function prochaineSaison(espece, mois) {
  for (let k = 1; k <= 12; k++) if (espece.saison[(mois + k) % 12] >= 2) return (mois + k) % 12;
  return null;
}
export const enSaison = (espece, mois) => espece.saison[mois] >= 2;
/** Mois qui sert à juger l'exposition : le mois en cours, ou le prochain bon mois si l'espèce est hors saison. */
export const moisUtile = (espece, mois) => espece.saison[mois] ? mois : prochaineSaison(espece, mois) ?? mois;

// ---------- Relief et soleil ----------

/** Pente (degrés) et exposition (degrés depuis le nord) à partir des altitudes au nord, sud, est, ouest. */
export function relief(n, s, e, o, pas) {
  const gx = (e - o) / (2 * pas), gy = (n - s) / (2 * pas);
  return { pente: Math.atan(Math.hypot(gx, gy)) * 180 / Math.PI, exposition: (Math.atan2(-gx, -gy) * 180 / Math.PI + 360) % 360 };
}
const ROSE = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'];
export const direction = deg => ROSE[Math.round(deg / 45) % 8];
export const nomExposition = (pente, exposition) => pente < 4 ? 'Terrain plat' : direction(exposition)[0].toUpperCase() + direction(exposition).slice(1);

const R = Math.PI / 180;
export function positionSoleil(lat, jourAnnee, heureSolaire) {
  const d = 23.44 * R * Math.sin(2 * Math.PI * (284 + jourAnnee) / 365), h = (heureSolaire - 12) * 15 * R, f = lat * R;
  const hauteur = Math.asin(Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(h));
  const azimut = (Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(f) - Math.tan(d) * Math.cos(f)) / R + 180 + 360) % 360;
  return { hauteur: hauteur / R, azimut };
}
/** Minutes de soleil direct sur un versant, en tenant compte du relief autour (horizon : 36 angles, tous les 10°). */
export function minutesSoleil(lat, jourAnnee, pente, exposition, horizon) {
  let min = 0;
  for (let q = 0; q < 24 * 6; q++) {
    const { hauteur, azimut } = positionSoleil(lat, jourAnnee, q / 6);
    if (hauteur <= 0) continue;
    if (horizon && hauteur < horizon[Math.round(azimut / 10) % 36]) continue;
    const incidence = Math.sin(hauteur * R) * Math.cos(pente * R) + Math.cos(hauteur * R) * Math.sin(pente * R) * Math.cos((azimut - exposition) * R);
    if (incidence > .02) min += 10;
  }
  return min;
}
export const jourDeLAnnee = d => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5);

// ---------- Distances et traces ----------

export function distance(a, b) {
  const dLat = (b[0] - a[0]) * R, dLon = (b[1] - a[1]) * R, s = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * R) * Math.cos(b[0] * R) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371008 * Math.asin(Math.min(1, Math.sqrt(s)));
}
export function cap(a, b) {
  const dLon = (b[1] - a[1]) * R, y = Math.sin(dLon) * Math.cos(b[0] * R), x = Math.cos(a[0] * R) * Math.sin(b[0] * R) - Math.sin(a[0] * R) * Math.cos(b[0] * R) * Math.cos(dLon);
  return (Math.atan2(y, x) / R + 360) % 360;
}
/** Distance, dénivelé et durée d'une trace [[lat, lon, altitude, ms], …]. */
export function mesurer(trace) {
  let dist = 0, haut = -Infinity, bas = Infinity;
  for (let i = 1; i < trace.length; i++) dist += distance(trace[i - 1], trace[i]);
  const alt = trace.map(p => p[2]).filter(Number.isFinite);
  let montee = 0, descente = 0;
  if (alt.length > 2) {
    const lisse = alt.map((_, i) => moyenne(alt.slice(Math.max(0, i - 3), i + 4)));
    let ref = lisse[0];
    for (const z of lisse) { haut = Math.max(haut, z); bas = Math.min(bas, z); if (z - ref >= 4) { montee += z - ref; ref = z; } else if (ref - z >= 4) { descente += ref - z; ref = z; } }
  }
  const t = trace.map(p => p[3]).filter(Number.isFinite);
  return { distance: dist, montee, descente, haut: Number.isFinite(haut) ? haut : null, bas: Number.isFinite(bas) ? bas : null, duree: t.length > 1 ? t[t.length - 1] - t[0] : null, debut: t.length ? t[0] : null };
}
