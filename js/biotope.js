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
export const facteurPente = pente => pente <= 30 ? 1 : pente >= 50 ? .2 : 1 - .8 * (pente - 30) / 20;

/**
 * Note un lieu de 0 à 1, critère par critère. Ce qu'on n'a pas encore lu reste à null, et le total aussi.
 * lieu : { altitude, pente, exposition, peuplement, roche, lisiere }
 */
export function noterLieu(espece, lieu, mois) {
  const lu = v => v !== undefined && v !== null, n = { arbres: null, altitude: null, sol: null, expo: null, pente: null, ecart: null, solInconnu: lieu.roche === 'inconnue', total: null };
  if (lu(lieu.peuplement)) n.arbres = Math.max(espece.arbres[lieu.peuplement] ?? 0, lieu.lisiere ? espece.arbres.lisiere ?? 0 : 0);
  if (lu(lieu.roche)) n.sol = espece.sol[roche(lieu.roche).sol];
  if (lu(lieu.altitude)) {
    n.altitude = trapeze(lieu.altitude, espece.alt); n.pente = facteurPente(lieu.pente);
    n.ecart = indiceSud(lieu.pente, lieu.exposition) - chaleurVoulue(espece, mois); n.expo = 1 - .35 * Math.abs(n.ecart) / 2; // écart positif : trop de soleil
  }
  if (n.arbres !== null && n.sol !== null && n.altitude !== null) n.total = n.arbres * n.altitude ** .8 * n.sol ** .6 * n.expo * n.pente;
  return n;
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
/** La saison monte (1), descend (-1) ou reste stable (0). */
function tendanceSaison(espece, date) {
  const m = date.getMonth(), p = i => espece.saison[(i + 12) % 12];
  return date.getDate() < 15 ? Math.sign(p(m) - p(m - 1)) : Math.sign(p(m + 1) - p(m));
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
  const date = new Date(serie.jours[i] + 'T12:00:00'), base = { saison: poidsSaison(espece, date), tendance: tendanceSaison(espece, date), mois: date.getMonth() }, { t20, p26 } = espece.meteo ? cumul(serie, i) : { t20: null };
  if (t20 === null) return { ...base, meteo: null, total: base.saison };
  const temperature = facteurTemperature(espece, t20), pluie = facteurPluie(espece, p26);
  return { ...base, temperature, pluie, meteo: temperature * pluie, t20, p26, total: base.saison * temperature * pluie };
}
/** Chaque critère du moment : vert, jaune ou gris. Une météo n'est jugée mauvaise que nettement en dehors de ce qu'on a mesuré avant de vraies trouvailles. */
export function etatsMoment(m) {
  const de = v => v >= .75 ? 'oui' : v >= .3 ? 'moyen' : 'non';
  return m.meteo === null ? { saison: de(m.saison) } : { saison: de(m.saison), pluie: de(m.pluie), temperature: de(m.temperature) };
}
/** La règle tient en une phrase : tout vert, c'est bon ; un seul jaune, à tenter ; un gris ou deux jaunes, pas maintenant. */
export function verdictMoment(m) {
  const e = Object.values(etatsMoment(m)), jaunes = e.filter(x => x === 'moyen').length;
  if (m.saison < .05) return { rang: 0, mot: 'Hors saison' };
  if (e.includes('non') || jaunes > 1) return { rang: 1, mot: 'Pas maintenant' };
  return jaunes ? { rang: 2, mot: 'À tenter' } : { rang: 3, mot: 'C’est le moment' };
}
/** Prochain mois où l'espèce sort franchement. */
export function prochaineSaison(espece, mois) {
  for (let k = 1; k <= 12; k++) if (espece.saison[(mois + k) % 12] >= 2) return (mois + k) % 12;
  return null;
}
/** Mois qui sert à juger l'exposition : le mois en cours, ou le prochain bon mois si l'espèce est hors saison. */
export const moisUtile = (espece, mois) => espece.saison[mois] ? mois : prochaineSaison(espece, mois) ?? mois;

// ---------- En clair : une réponse et sa raison ----------

/** Trois états, les mêmes partout dans l'app : vert, jaune, gris. */
export const etatDe = v => v >= .75 ? 'oui' : v >= .45 ? 'moyen' : 'non';
/** L'altitude affichée, à dix mètres près, jamais du mauvais côté d'une limite de l'espèce. */
export const altitudeRonde = (espece, z) => (z < espece.alt[1] ? Math.floor : z > espece.alt[2] ? Math.ceil : Math.round)(z / 10) * 10;
/** Ce qu'il lui faut, en chiffres ronds. L'arrondi se fait du côté exigeant : une mesure jugée insuffisante ne s'affiche jamais comme suffisante. */
export const besoins = e => e.meteo ? { pluie: Math.ceil(e.meteo.p[1] / 5) * 5, min: Math.ceil(e.meteo.t[1] - .25), max: Math.floor(e.meteo.t[2] + .25) } : null;
/** La pluie tombée, en millimètres entiers, sans jamais atteindre à l'affichage un seuil qu'elle n'atteint pas. */
export const pluieRonde = (e, mm) => mm < e.meteo.p[1] ? Math.min(Math.round(mm), besoins(e).pluie - 1) : Math.round(mm);
const milliers = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ' ');
const enumerer = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1] : l[0] || '';
const phrase = t => t[0].toUpperCase() + t.slice(1) + '.';

/** Les bons mois en toutes lettres : « D'août à novembre, surtout en septembre et octobre ». */
export function phraseSaison(espece) {
  const bon = i => espece.saison[(i + 12) % 12] >= 2, plages = [];
  for (let i = 0; i < 12; i++) if (bon(i) && !bon(i - 1)) { let j = i; while (bon(j + 1) && j < i + 11) j++; plages.push([i, j % 12]); }
  if (plages.length > 1 && plages[0][0] === 0) plages.push(plages.shift());
  const dire = ([a, b]) => a === b ? `en ${MOIS[a]}` : `${/^[ao]/.test(MOIS[a]) ? 'd’' : 'de '}${MOIS[a]} à ${MOIS[b]}`;
  const debut = plages[0][0], pic = MOIS.map((_, i) => i).filter(i => espece.saison[i] === 3).sort((a, b) => (a - debut + 12) % 12 - (b - debut + 12) % 12);
  const t = plages.map(dire).join(', puis ') + (pic.length && pic.length < espece.saison.filter(s => s >= 2).length ? `, surtout en ${enumerer(pic.map(i => MOIS[i]))}` : '');
  return t[0].toUpperCase() + t.slice(1);
}

const CRITERES = ['arbres', 'altitude', 'sol', 'versant'];
/** Ce que chaque critère laisse de la note : le plus petit est celui qui gêne le plus. */
const poidsLieu = n => ({ arbres: n.arbres, altitude: n.altitude ** .8, sol: n.sol ** .6, versant: n.expo * n.pente });
/** Un sol inconnu gêne aussi, si l'espèce est exigeante. */
const faibles = (e, p) => CRITERES.filter(c => e[c] === 'moyen' || e[c] === 'non' || (e[c] === 'inconnu' && p[c] < .85)).sort((a, b) => p[a] - p[b]);
/**
 * Chaque critère du lieu : vert, jaune, gris, ou null s'il n'est pas encore lu.
 * Le verdict vient de la note, la même que sur la carte : si elle n'est pas bonne, au moins une ligne le montre.
 */
export function etatsLieu(n) {
  const de = v => v === null ? null : etatDe(v), e = { arbres: de(n.arbres), altitude: de(n.altitude), sol: n.solInconnu ? 'inconnu' : de(n.sol), versant: n.pente === null ? null : n.pente < .45 ? 'non' : n.pente < .75 || Math.abs(n.ecart) > .5 ? 'moyen' : 'oui' };
  if (n.total === null) return e;
  const rang = verdictLieu(n.total).rang, p = poidsLieu(n), pire = CRITERES.filter(c => e[c] !== 'inconnu').reduce((a, b) => p[b] < p[a] ? b : a);
  if (rang < 3 && !faibles(e, p).length) e[pire] = 'moyen';
  if (rang < 2 && !Object.values(e).includes('non') && faibles(e, p).length < 2) e[pire] = 'non';
  return e;
}
/** Ce qui cloche à cet endroit, du plus gênant au moins gênant : un point mauvais suffit, sinon les deux plus faibles. */
export function defautsLieu(espece, lieu, n) {
  const e = etatsLieu(n), p = poidsLieu(n), rates = faibles(e, p), graves = rates.filter(c => e[c] === 'non'), un = c => e[c] === 'non' ? 'trop' : 'un peu', terre = roche(lieu.roche).sol;
  const DIRE = {
    arbres: () => lieu.peuplement === 'hors' && !lieu.lisiere ? 'il n’y a pas de forêt' : `ce ne sont pas ses arbres${e.arbres === 'non' ? '' : ' préférés'}`,
    altitude: () => `c’est ${un('altitude')} ${lieu.altitude > espece.alt[2] ? 'haut' : 'bas'}`,
    sol: () => n.solInconnu ? 'le sol est inconnu' : terre === 'neutre' ? `le sol n’est pas assez ${espece.sol.calcaire > espece.sol.acide ? 'calcaire' : 'acide'}` : `le sol est ${un('sol')} ${terre}`,
    versant: () => n.pente < .75 ? `la pente est ${un('versant') === 'trop' ? 'trop ' : ''}raide` : `c’est un peu trop ${n.ecart > 0 ? 'ensoleillé' : 'à l’ombre'}`
  };
  return (graves.length ? graves.slice(0, 1) : rates.slice(0, verdictLieu(n.total).rang < 2 ? 2 : 1)).map(c => DIRE[c]());
}
/** La saison en une phrase, quand elle n'est pas pleine. */
export function direSaison(espece, m) {
  const p = i => espece.saison[(m.mois + i + 12) % 12];
  return m.saison < .05 ? 'ce n’est pas la saison' : p(-1) > p(0) && p(1) > p(0) ? 'c’est un mois creux' : m.tendance > 0 ? 'la saison commence à peine' : m.tendance < 0 ? 'la saison se termine' : 'ce n’est pas son meilleur mois';
}
/** Où en est la saison à une date : { etat, dire, court }. La même réponse sur la carte, dans les listes et dans la fiche d'un lieu. */
export function saisonDuJour(espece, date = new Date()) {
  const m = { saison: poidsSaison(espece, date), tendance: tendanceSaison(espece, date), mois: date.getMonth(), meteo: null }, etat = etatsMoment(m).saison, retour = prochaineSaison(espece, m.mois);
  if (etat === 'oui') return { etat, dire: 'en saison', court: 'en saison', attente: 0 };
  if (etat === 'non') return { etat, dire: `retour en ${MOIS[retour]}`, court: `dès ${MOIS[retour]}`, attente: (retour - m.mois + 12) % 12 };
  return { etat, dire: direSaison(espece, m), court: m.tendance > 0 ? 'début de saison' : 'fin de saison', attente: 0 };
}
/** Ce qui cloche en ce moment : { dire: phrases, du plus gênant au moins gênant, quand: étiquette courte }. */
export function defautsMoment(espece, m, neige = 0) {
  const e = etatsMoment(m), retour = `dès ${MOIS[prochaineSaison(espece, m.mois)]}`;
  if (e.saison === 'non') return { dire: [direSaison(espece, m)], quand: retour };
  if (neige > .03) return { dire: [`il y a ${milliers(neige * 100)} cm de neige`], quand: 'sous la neige' };
  const rates = Object.keys(e).filter(c => e[c] !== 'oui').sort((a, b) => m[a] - m[b]), graves = rates.filter(c => e[c] === 'non'), froid = espece.meteo && m.t20 < espece.meteo.t[1];
  const DIRE = {
    saison: () => [direSaison(espece, m), m.tendance > 0 ? 'début de saison' : 'fin de saison'],
    pluie: () => [e.pluie === 'non' ? 'il n’a pas assez plu' : 'il a peu plu', 'trop sec'],
    temperature: () => [`il fait ${e.temperature === 'non' ? 'trop' : 'un peu'} ${froid ? 'froid' : 'chaud'}`, froid ? 'trop froid' : 'trop chaud']
  }, l = (graves.length ? graves.slice(0, 1) : rates.slice(0, 2)).map(c => DIRE[c]());
  return { dire: l.map(x => x[0]), quand: l[0]?.[1] || '' };
}
/** La réponse à « on y va ? » : { cle, titre, raison, quand }. */
export function decider(espece, lieu, n, m, { neige = 0, sansMeteo = false } = {}) {
  const l = verdictLieu(n.total).rang, cloche = defautsLieu(espece, lieu, n), souci = defautsMoment(espece, m, neige), saison = etatsMoment(m).saison, moment = neige > .03 ? 1 : verdictMoment(m).rang, coin = l === 3 ? 'Très bon coin' : 'Coin correct';
  if (l < 2) return { cle: 'non', titre: 'Pas ici', raison: phrase(enumerer(cloche)) };
  if (moment < 2) return { cle: 'attendre', titre: 'Pas maintenant', raison: `${coin}, mais ${enumerer(souci.dire)}.${saison === 'non' ? ` À revoir ${souci.quand}.` : ''}`, quand: souci.quand };
  if (sansMeteo) return { cle: 'moyen', titre: 'À tenter', raison: `${coin}, mais la météo ne répond pas.` };
  if (l === 3) return moment === 3 ? { cle: 'oui', titre: 'On y va', raison: 'Très bon coin, et c’est le bon moment.' } : { cle: 'moyen', titre: 'À tenter', raison: `Très bon coin, mais ${souci.dire[0]}.` };
  return { cle: 'moyen', titre: 'À tenter', raison: moment === 3 ? `Bon moment, mais ${cloche[0]}.` : `Sans garantie : ${cloche[0]} et ${souci.dire[0]}.` };
}
/** Ce que la météo annonce pour la suite, ou '' hors saison. dire : met une date en français. */
export function prevoir(espece, serie, dire) {
  if (!espece.meteo) return '';
  const r = []; for (let i = serie.aujourdhui; i < serie.jours.length; i++) r.push(Math.max(1, verdictMoment(noterMoment(espece, serie, i)).rang));
  const fin = dire(serie.jours[serie.jours.length - 1]), k = r.findIndex((v, i) => v !== r[0] && (i + 1 === r.length || Math.sign(r[i + 1] - r[0]) === Math.sign(v - r[0]))); // un changement d'un seul jour ne compte pas
  if (k < 0) return r[0] > 1 ? `Ça devrait durer au moins jusqu’au ${fin}.` : `Pas mieux d’ici au ${fin}.`;
  if (r[k] > r[0]) return `Ça devrait s’améliorer vers le ${dire(serie.jours[serie.aujourdhui + k])}.`;
  return k === 1 ? 'Ça devrait se gâter dès demain.' : `Ça devrait durer jusqu’au ${dire(serie.jours[serie.aujourdhui + k - 1])}.`;
}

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
