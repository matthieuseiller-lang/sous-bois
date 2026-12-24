// La fiche d'un lieu : ce qu'on voit quand on touche la carte.

import { ESPECES, parId } from './especes.js';
import { dessin } from './dessins.js';
import * as B from './biotope.js';
import * as S from './sources.js';
import { esc, icone, nb, dec, coord, metres, duree, etat, lesCopains, article, minus, pluriel, dateCourte, jourMois, jourLocal } from './outils.js';

let demande = 0;
export let lieuOuvert = null;
export const fermerLieu = () => { demande++; lieuOuvert = null; };

/** Lit un lieu et remplit la feuille au fur et à mesure que les réponses arrivent. */
export async function ouvrirLieu(lat, lon, feuille, titre) {
  const n = ++demande, l = lieuOuvert = { lat, lon, titre, commune: null, relief: null, foret: null, roche: null, soleil: null, meteo: null, deja: null, manque: [] };
  let prevu = 0; // plusieurs réponses arrivent presque ensemble : un seul affichage
  const maj = () => { if (!prevu) prevu = setTimeout(() => { prevu = 0; if (n === demande) feuille(rendre(l)); }, 40); };
  feuille(rendre(l));
  const suivre = (nom, p, cle) => p.then(v => { if (n === demande) { l[cle] = v ?? false; maj(); } }, () => { if (n === demande) { l.manque.push(nom); l[cle] = l[cle] ?? false; maj(); } });
  suivre('la commune', S.lireCommune(lat, lon), 'commune');
  suivre('les relevés voisins', S.lireDejaTrouves(lat, lon), 'deja');
  suivre('le sous-sol', S.lireRoche(lat, lon), 'roche');
  suivre('la forêt', S.lireForet(lat, lon), 'foret');
  await suivre('le relief', S.lireRelief(lat, lon), 'relief');
  if (n !== demande || !l.relief) return;
  suivre('l’ensoleillement', S.lireSoleil(lat, lon, l.relief), 'soleil');
  suivre('la météo', S.lireMeteo(lat, lon, l.relief.altitude), 'meteo');
}

/** Aucune commune française : pays voisin, mer ou lac. Les cartes de l'IGN et du BRGM n'y disent rien. */
const dehors = l => l.commune === false && !l.manque.includes('la commune');
function noter(l, e) {
  if (!l.relief || !l.foret || dehors(l)) return null;
  return B.noterLieu(e, { altitude: l.relief.altitude, pente: l.relief.pente, exposition: l.relief.exposition, peuplement: l.foret.peuplement, lisiere: l.foret.lisiere, roche: l.roche || 'inconnue' }, B.moisUtile(e, new Date().getMonth()));
}
const fait = (ic, nom, valeur, detail = '') => `<li>${icone(ic)}<div><span>${nom}</span><b>${valeur}</b>${detail ? `<small>${detail}</small>` : ''}</div></li>`;
const vide = '<i class="attente"></i>';

export function rendre(l) {
  const e = parId[etat.espece], note = noter(l, e), r = l.relief, mois = new Date().getMonth();
  const nomForet = dehors(l) ? 'Inconnu' : l.foret ? (l.foret.peuplement === 'hors' && l.foret.lisiere ? 'Lisière de forêt' : B.nomPeuplement(l.foret.peuplement)) : l.foret === false ? 'Inconnu' : vide;
  const ro = l.roche ? B.roche(l.roche) : null;
  const deja = l.deja ? Object.entries(l.deja).sort((a, b) => b[1] - a[1]) : [];
  const total = deja.reduce((s, d) => s + d[1], 0);
  const h = `<h2>${l.titre ? esc(l.titre) : l.commune ? esc(l.commune.nom) : l.commune === false ? 'Lieu choisi' : 'Lecture du lieu…'}</h2><p class="doux">${l.commune ? esc(l.titre ? `${l.commune.nom}, ${l.commune.departement}` : l.commune.departement) + ', ' : ''}${coord(l.lat)} N, ${coord(Math.abs(l.lon))} ${l.lon < 0 ? 'O' : 'E'}</p>
  ${blocVerdict(l, e, note)}
  <div class="rangee"><button type="button" class="bouton plein" data-action="garder-coin">${icone('repere')}Garder ce coin</button><a class="bouton" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${l.lat.toFixed(5)},${l.lon.toFixed(5)}">${icone('route')}Y aller</a></div>
  <ul class="faits">
    ${fait('altitude', 'Altitude', r ? metres(r.altitude) : r === false ? 'Inconnue' : vide)}
    ${fait('arbres', 'Arbres', nomForet)}
    ${fait('boussole', 'Exposition', r ? B.nomExposition(r.pente, r.exposition) : r === false ? 'Inconnue' : vide, r ? `pente de ${nb(r.pente)}°${r.pente > 35 ? ', terrain raide' : ''}` : '')}
    ${fait('soleil', 'Soleil direct', l.soleil ? (l.soleil.aujourdhui ? duree(l.soleil.aujourdhui) : 'Aucun') + ' aujourd’hui' : l.soleil === false || r === false ? 'Inconnu' : vide, l.soleil ? `${duree(l.soleil.octobre)} mi-octobre${l.soleil.reliefCompris ? ', relief compris' : ''}` : '')}
    ${fait('sol', 'Sous-sol', ro ? esc(ro.nom) : l.roche === false ? 'Inconnu' : vide, ro ? B.TENDANCE[ro.sol] : '')}
    ${fait('especes', 'Déjà trouvés à 5 km', l.deja ? (total ? pluriel(total, 'relevé') : 'Aucun relevé') : l.deja === false ? 'Inconnu' : vide, deja.length ? esc(deja.slice(0, 3).map(([id, c]) => `${minus(parId[id].nom)} ${c}`).join(', ')) : '')}
  </ul>
  ${blocPourquoi(l, e, note, mois)}
  ${blocMeteo(l, e)}
  ${blocAutres(l, e)}
  ${l.manque.length ? `<p class="note">${navigator.onLine ? 'Pas de réponse' : 'Pas de réseau'} pour ${esc(lesCopains(l.manque))}. Toucher à nouveau la carte pour réessayer.</p>` : ''}
  <p class="note">Une estimation à partir de cartes et de la météo, pas une promesse. La BD Forêt de l’IGN date de 2007 à 2018 : une coupe récente peut manquer. La géologie est au 1/1 000 000.</p>`;
  return h;
}

function blocVerdict(l, e, note) {
  const v = note && B.verdictLieu(note.total), m = momentDuLieu(l, e);
  const mois = new Date().getMonth(), saison = m || { rang: 0, mot: !e.saison[mois] ? 'Hors saison' : l.meteo === false || l.relief === false ? 'Météo indisponible' : 'Lecture de la météo' };
  const suite = B.prochaineSaison(e, mois);
  const neige = l.meteo && l.meteo.neige > .03 ? `${nb(l.meteo.neige * 100)} cm de neige au sol` : '';
  return `<div class="verdict" data-rang="${v ? v.rang : ''}"><div class="vignette teinte-${e.teinte}">${dessin(e.id, e.nom)}</div><div>
    <p class="titre-verdict">${v ? v.mot : dehors(l) ? 'Hors de France' : l.relief === false || l.foret === false ? 'Pas assez d’informations' : 'Analyse en cours…'}</p><p>${dehors(l) ? 'Pas de note ici : les cartes de forêt et de sous-sol s’arrêtent à la frontière.' : `pour ${article(e.nom)}`}</p>
    <p class="moment" data-rang="${neige ? 0 : saison.rang}">${neige ? `${saison.mot}, ${neige}` : saison.mot}${saison.rang < 2 && suite !== null && !B.enSaison(e, mois) ? `. Prochaine saison en ${B.MOIS[suite]}` : ''}</p></div></div>`;
}
const momentDuLieu = (l, e) => l.meteo ? B.verdictMoment(B.noterMoment(e, l.meteo, l.meteo.aujourdhui)) : e.meteo ? null : B.verdictMoment(B.noterMoment(e, { jours: [jourLocal()], t: [], p: [] }, 0));

const barre = (nom, v, texte) => `<li><span>${nom}</span><i class="jauge" data-n="${v >= .75 ? 3 : v >= .45 ? 2 : v > .1 ? 1 : 0}"><b style="width:${Math.round(Math.max(.04, v) * 100)}%"></b></i><small>${texte}</small></li>`;
function blocPourquoi(l, e, n, mois) {
  if (!n) return '';
  const m = l.meteo && B.noterMoment(e, l.meteo, l.meteo.aujourdhui), voulu = B.chaleurVoulue(e, B.moisUtile(e, mois));
  const expo = 1 - (1 - n.expo) / .35;
  return `<h3>Pourquoi</h3><ul class="jauges">
    ${barre('Arbres', Math.max(n.arbres, 0), n.arbres >= .75 ? 'ses arbres préférés' : n.arbres >= .45 ? 'arbres possibles' : 'pas ses arbres')}
    ${barre('Altitude', n.altitude, n.altitude >= .99 ? 'en plein dans sa tranche' : `plutôt entre ${nb(e.alt[1])} et ${metres(e.alt[2])}`)}
    ${barre('Sol', n.sol, l.roche ? (n.sol >= .75 ? 'lui convient' : n.sol >= .45 ? 'acceptable' : 'défavorable') : 'inconnu')}
    ${barre('Exposition', expo * n.pente, n.pente < .7 ? 'trop raide pour y chercher' : expo >= .75 ? 'bien orienté' : voulu < 0 ? 'mieux à l’ombre' : 'mieux au soleil')}
    ${barre('Saison', B.poidsSaison(e, new Date()), e.saison[mois] === 3 ? 'en plein pic' : e.saison[mois] === 2 ? 'bonne période' : e.saison[mois] === 1 ? 'début ou fin de saison' : 'hors saison')}
    ${e.meteo ? barre('Météo', m?.meteo ?? 0, m ? `${nb(m.p26)} mm et ${dec(m.t20)} °C` : 'en lecture') : ''}
  </ul>`;
}

export function graphiqueMeteo(s, repere) {
  const L = 340, H = 104, bas = 82, n = s.jours.length, pas = L / n, max = Math.max(20, ...s.p.map(v => v || 0));
  const tMin = Math.min(...s.t.filter(Number.isFinite), 0), tMax = Math.max(...s.t.filter(Number.isFinite), 15), yT = t => 8 + (bas - 16) * (1 - (t - tMin) / (tMax - tMin));
  const barres = s.p.map((v, i) => v > .2 ? `<rect x="${(i * pas + 1).toFixed(1)}" y="${(bas - v / max * (bas - 8)).toFixed(1)}" width="${(pas - 2).toFixed(1)}" height="${(v / max * (bas - 8)).toFixed(1)}" rx="1.5" class="${i > repere ? 'prevu' : ''}"/>` : '').join('');
  const pts = s.t.map((t, i) => Number.isFinite(t) ? `${((i + .5) * pas).toFixed(1)},${yT(t).toFixed(1)}` : null).filter(Boolean).join(' ');
  const x = (repere + 1) * pas;
  return `<svg class="meteo" viewBox="0 0 ${L} ${H}" role="img" aria-label="Pluie par jour et température moyenne, 32 jours passés et 9 jours à venir"><g class="pluie">${barres}</g><polyline class="temp" points="${pts}"/><line x1="0" x2="${L}" y1="${bas}" y2="${bas}" class="axe"/><line x1="${x}" x2="${x}" y1="2" y2="${bas}" class="jour"/><text x="0" y="${H - 6}">${jourMois(s.jours[0])}</text><text x="${x + 4}" y="${H - 6}" text-anchor="end">aujourd’hui</text><text x="${L}" y="${H - 6}" text-anchor="end">${jourMois(s.jours[n - 1])}</text></svg>`;
}
function blocMeteo(l, e) {
  if (!l.meteo) return '';
  const s = l.meteo, m = e.meteo && B.noterMoment(e, s, s.aujourdhui), jours = []; let pic = 0;
  for (let i = s.aujourdhui; i < s.jours.length; i++) { const v = B.noterMoment(e, s, i); pic = Math.max(pic, v.total); jours.push(`<li data-n="${v.total >= .6 ? 3 : v.total >= .3 ? 2 : v.total > .02 ? 1 : 0}" title="${dateCourte(s.jours[i])}"><i style="height:${Math.max(6, v.total * 100)}%"></i><span>${new Date(s.jours[i] + 'T12:00').getDate()}</span></li>`); }
  return `<h3>Météo sur place</h3>${graphiqueMeteo(s, s.aujourdhui)}
  <p class="legende-meteo"><i class="p"></i>pluie <i class="t"></i>température moyenne</p>
  ${m ? `<p>${nb(m.p26)} mm tombés en 26 jours, ${dec(m.t20)} °C de moyenne sur 20 jours. Avant de vraies découvertes, il y avait le plus souvent plus de ${nb(e.meteo.p[1])} mm et entre ${nb(e.meteo.t[1])} et ${nb(e.meteo.t[2])} °C.</p>` : `<p>${esc(e.pluie)}</p>`}
  ${pic < .12 ? `<p class="calme">${B.poidsSaison(e, new Date()) < .05 ? 'Hors saison : rien à attendre' : 'Peu de chances'} d’ici au ${jourMois(s.jours[s.jours.length - 1])}.</p>` : `<h4>Indice de pousse, 10 prochains jours</h4><ol class="jours">${jours.join('')}</ol>`}`;
}
function blocAutres(l, e) {
  if (!l.relief || !l.foret || dehors(l)) return '';
  const mois = new Date().getMonth();
  const liste = ESPECES.filter(x => x !== e).map(x => ({ x, n: noter(l, x).total, d: l.deja?.[x.id] || 0 })).filter(o => o.n >= .18).sort((a, b) => b.n - a.n).slice(0, 6);
  if (!liste.length) return '<h3>Et les autres ?</h3><p>Ce lieu ne ressemble au milieu d’aucune autre espèce suivie.</p>';
  return `<h3>Et les autres ?</h3><ul class="liste-especes">${liste.map(({ x, n, d }) => `<li><button type="button" data-espece="${x.id}"><span class="mini teinte-${x.teinte}">${dessin(x.id, x.nom)}</span><span><b>${x.nom}</b><small>${B.verdictLieu(n).mot}${B.enSaison(x, mois) ? ', en saison' : ''}${d ? `, ${pluriel(d, 'relevé')} à 5 km` : ''}</small></span><i class="jauge" data-n="${n >= B.SEUIL_BON ? 3 : n >= B.SEUIL_CORRECT ? 2 : 1}"><b style="width:${Math.round(n * 100)}%"></b></i></button></li>`).join('')}</ul>`;
}
