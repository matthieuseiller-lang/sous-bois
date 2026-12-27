// La fiche d'un lieu : une réponse, ses raisons, et le détail pour qui le demande.

import { ESPECES, parId } from './especes.js';
import { dessin } from './dessins.js';
import * as B from './biotope.js';
import * as S from './sources.js';
import { esc, icone, signe, nb, dec, coord, metres, duree, etat, lesCopains, minus, majuscule, jourMois, jourLocal, jourEnClair } from './outils.js';

let demande = 0, detailsOuverts = false;
export let lieuOuvert = null;
export const fermerLieu = () => { demande++; lieuOuvert = null; detailsOuverts = false; };
/** La fiche se redessine quand une réponse arrive : le détail reste ouvert s'il l'était. */
export const retenirDetails = ouvert => { detailsOuverts = ouvert; };

/** Au-delà, on répond avec ce qu'on a, et la réponse se corrige si le reste arrive. */
const PATIENCE = 6000;
/** Lit un lieu et remplit la feuille au fur et à mesure que les réponses arrivent. */
export async function ouvrirLieu(lat, lon, feuille, titre) {
  const n = ++demande, l = lieuOuvert = { lat, lon, titre, commune: null, relief: null, foret: null, roche: null, soleil: null, meteo: null, deja: null, manque: [], tarde: false };
  detailsOuverts = false;
  let prevu = 0; // plusieurs réponses arrivent presque ensemble : un seul affichage
  const maj = () => { if (!prevu) prevu = setTimeout(() => { prevu = 0; if (n === demande) feuille(rendre(l)); }, 40); };
  feuille(rendre(l));
  setTimeout(() => { if (n === demande && [l.relief, l.foret, l.roche, l.meteo].includes(null)) { l.tarde = true; maj(); } }, PATIENCE);
  const suivre = (nom, p, cle) => p.then(v => { if (n === demande) { l[cle] = v ?? false; maj(); } }, () => { if (n === demande) { l.manque.push(nom); l[cle] = l[cle] ?? false; maj(); } });
  suivre('la commune', S.lireCommune(lat, lon), 'commune');
  suivre('les trouvailles voisines', S.lireDejaTrouves(lat, lon), 'deja');
  suivre('le sol', S.lireRoche(lat, lon), 'roche');
  suivre('la forêt', S.lireForet(lat, lon), 'foret');
  await suivre('le relief', S.lireRelief(lat, lon), 'relief');
  if (n !== demande || !l.relief) return;
  suivre('le soleil', S.lireSoleil(lat, lon, l.relief), 'soleil');
  suivre('la météo', S.lireMeteo(lat, lon, l.relief.altitude), 'meteo');
}

/** Aucune commune française : pays voisin, mer ou lac. Les cartes de l'IGN et du BRGM n'y disent rien. */
const dehors = l => l.commune === false && !l.manque.includes('la commune');
const ceMois = () => new Date().getMonth();
/** Une réponse qu'on attend encore : null, tant que la patience n'est pas à bout. */
const attendu = (l, v) => v === null && !l.tarde;
/** Ce qu'on sait du lieu à cet instant. Un sous-sol que le service ne donne pas compte comme inconnu. */
const faits = (l, roche = l.roche || (attendu(l, l.roche) ? null : 'inconnue')) => ({ altitude: l.relief?.altitude, pente: l.relief?.pente, exposition: l.relief?.exposition, peuplement: l.foret?.peuplement, lisiere: l.foret?.lisiere, roche });
const noter = (l, e, roche) => B.noterLieu(e, faits(l, roche), B.moisUtile(e, ceMois()));
const moment = (l, e) => l.meteo ? B.noterMoment(e, l.meteo, l.meteo.aujourdhui) : B.noterMoment(e, { jours: [jourLocal()], t: [], p: [] }, 0);
const horsSaison = m => B.etatsMoment(m).saison === 'non';

/** La réponse pour une espèce, ou null tant que ce qui manque pourrait encore la changer. */
function decision(l, e) {
  if (!l.relief || !l.foret || dehors(l)) return null;
  const m = moment(l, e), avec = roche => {
    const n = noter(l, e, roche); if (attendu(l, l.meteo) && e.meteo && !horsSaison(m) && n.total >= B.SEUIL_CORRECT) return null;
    return { ...B.decider(e, faits(l, roche), n, m, { neige: l.meteo?.neige || 0, sansMeteo: !!e.meteo && !l.meteo }), note: n.total };
  };
  if (!attendu(l, l.roche)) return avec();
  const [a, ...b] = ['calcaire', 'argile', 'granite'].map(avec); return a && b.every(d => d?.raison === a.raison) ? a : null; // sous-sol en attente : on répond s'il n'y change rien
}

export function rendre(l) {
  const e = parId[etat.espece];
  return `<h2>${l.titre ? esc(l.titre) : l.commune ? esc(l.commune.nom) : l.commune === false ? 'Lieu choisi' : 'Lecture du lieu…'}</h2>
  ${blocReponse(l, e)}
  <div class="rangee"><button type="button" class="bouton plein" data-action="garder-coin">${icone('repere')}Garder ce coin</button><a class="bouton" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${l.lat.toFixed(5)},${l.lon.toFixed(5)}">${icone('route')}Y aller</a></div>
  ${dehors(l) ? '' : blocEndroit(l, e) + blocMoment(l, e) + blocAutres(l, e)}
  ${blocDetails(l, e)}
  ${l.manque.length ? `<p class="note">${navigator.onLine ? 'Pas de réponse' : 'Pas de réseau'} pour ${esc(lesCopains(l.manque))}. Toucher à nouveau la carte pour réessayer.</p>` : ''}`;
}

function blocReponse(l, e) {
  const d = decision(l, e), [cle, titre, raison] = d ? [d.cle, d.titre, d.raison]
    : dehors(l) ? ['inconnu', 'Hors de France', 'Pas de réponse ici : les cartes de forêt et de sol s’arrêtent à la frontière.']
    : l.relief === false || l.foret === false ? ['inconnu', 'On ne sait pas', `La carte ${l.foret === false ? 'des forêts' : 'du relief'} ne répond pas.`]
    : ['attente', 'Un instant…', l.tarde ? 'Le réseau est lent, la lecture continue.' : 'Lecture des arbres, du relief, du sol et de la météo.'];
  return `<div class="reponse" data-e="${cle}"><span class="portrait"><span class="vignette teinte-${e.teinte}">${dessin(e.id, e.nom)}</span>${signe(cle)}</span><div><small>${e.nom}</small><p class="mot">${titre}</p><p>${raison}</p></div></div>`;
}

const vide = '<i class="attente"></i>';
/** Une ligne : le signe, le critère, ce qu'on a mesuré. L'explication ne vient que si quelque chose cloche. */
const ligne = (e, nom, valeur, aide = '', jauge = '') => `<li>${signe(e)}<b>${nom}</b><span>${valeur}</span>${e === 'oui' ? '' : jauge + (aide ? `<small>${aide}</small>` : '')}</li>`;
const titreBloc = (nom, e, mot) => `<h3>${nom}${e ? `<span class="avis" data-e="${e}">${mot}</span>` : ''}</h3>`;

function blocEndroit(l, e) {
  const n = noter(l, e), s = B.etatsLieu(n), r = l.relief, f = l.foret, rang = n.total === null ? null : B.verdictLieu(n.total).rang, terre = l.roche && l.roche !== 'inconnue' && B.roche(l.roche).sol, aime = ['calcaire', 'neutre', 'acide'].filter(x => e.sol[x] >= .9);
  const nomForet = f && (f.peuplement === 'hors' && f.lisiere ? 'Lisière de forêt' : B.nomPeuplement(f.peuplement)), soleil = l.soleil ? `, ${l.soleil.aujourdhui ? duree(l.soleil.aujourdhui) + ' de soleil' : 'à l’ombre'}` : '';
  /** lu : ce qu'a rendu le service, null tant qu'on attend, false s'il ne répond pas. */
  const critere = (cle, nom, lu, valeur, aide) => valeur ? ligne(s[cle], nom, valeur, aide) : lu === null ? ligne('attente', nom, vide) : ligne('inconnu', nom, 'Inconnu');
  return `${titreBloc('L’endroit', rang === null ? '' : rang === 3 ? 'oui' : rang === 2 ? 'moyen' : 'non', rang === 3 ? 'Très bon' : rang === 2 ? 'Correct' : 'Pas bon')}<ul class="raisons">
    ${critere('arbres', 'Arbres', f, nomForet, `Les siens : ${esc(e.copains.slice(0, 3).join(', ').toLowerCase())}`)}
    ${critere('altitude', 'Altitude', r, r && metres(B.altitudeRonde(e, r.altitude)), `Mieux entre ${nb(e.alt[1])} et ${metres(e.alt[2])}`)}
    ${critere('sol', 'Sol', l.roche, terre && majuscule(terre), `Mieux sur sol ${aime.join(' ou ')}`)}
    ${critere('versant', 'Versant', r, r && B.nomExposition(r.pente, r.exposition) + soleil, n.pente < .75 ? (n.pente < .45 ? 'Trop raide pour y chercher' : 'Pente raide') : `Mieux sur un versant ${n.ecart > 0 ? 'moins' : 'plus'} ensoleillé`)}
  </ul>`;
}

function blocMoment(l, e) {
  const n = noter(l, e); if (n.total !== null && n.total < B.SEUIL_CORRECT) return ''; // mauvais endroit : le moment ne change rien
  const m = moment(l, e), s = B.etatsMoment(m), hors = horsSaison(m), neige = l.meteo?.neige || 0, lues = !e.meteo || hors || l.meteo, attend = !lues && l.meteo === null && l.relief !== false, rang = neige > .03 ? 1 : B.verdictMoment(m).rang, veut = B.besoins(e);
  let meteo = '';
  if (attend) meteo = ligne('attente', 'Pluie', vide) + ligne('attente', 'Température', vide);
  else if (!lues) meteo = ligne('inconnu', 'Météo', 'Inconnue');
  else if (e.meteo && !hors) meteo = ligne(s.pluie, 'Pluie', s.pluie === 'oui' ? 'Assez' : s.pluie === 'moyen' ? 'Un peu juste' : 'Pas assez', `${nb(B.pluieRonde(e, m.p26))} mm tombés, il en faut environ ${nb(veut.pluie)}`, `<i class="jauge" data-e="${s.pluie}"><b style="width:${Math.round(B.borne(m.p26 / veut.pluie, .03) * 100)}%"></b></i>`)
    + ligne(s.temperature, 'Température', `${nb(m.t20)} °C en moyenne`, `Mieux entre ${nb(veut.min)} et ${nb(veut.max)} °C`);
  const suite = l.meteo && !hors && neige <= .03 ? B.prevoir(e, l.meteo, jourEnClair) : '';
  return `${attend ? titreBloc('Le moment') : lues ? titreBloc('Le moment', rang === 3 ? 'oui' : rang === 2 ? 'moyen' : 'non', rang === 3 ? 'Bon' : rang === 2 ? 'Correct' : 'Pas bon') : titreBloc('Le moment', 'inconnu', 'Inconnu')}<ul class="raisons">
    ${ligne(s.saison, 'Saison', majuscule(B.MOIS[m.mois]), majuscule(B.direSaison(e, m)))}${neige > .03 ? ligne('non', 'Neige', `${nb(neige * 100)} cm au sol`) : ''}${meteo}</ul>
  ${!e.meteo && !hors ? `<p>${esc(e.pluie)}</p>` : ''}${suite ? `<p class="suite">${suite}</p>` : ''}`;
}

/** Ce qu'on peut chercher d'autre au même endroit : d'abord maintenant, puis plus tard. */
function blocAutres(l, e) {
  if (!l.relief || !l.foret || attendu(l, l.roche) || attendu(l, l.meteo)) return '';
  const rang = { oui: 0, moyen: 1, attendre: 2 }, liste = ESPECES.filter(x => x !== e).map(x => ({ x, d: decision(l, x) })).filter(o => o.d.cle !== 'non' && (o.d.cle !== 'attendre' || o.d.note >= B.SEUIL_BON)).sort((a, b) => rang[a.d.cle] - rang[b.d.cle] || b.d.note - a.d.note).slice(0, 5);
  return `<h3>Autres champignons ici</h3>${liste.length ? `<ul class="autres">${liste.map(({ x, d }) => `<li><button type="button" data-espece="${x.id}"><span class="mini teinte-${x.teinte}">${dessin(x.id, x.nom)}</span><b>${x.nom}</b><span class="avis" data-e="${d.cle}">${d.cle === 'attendre' ? majuscule(d.quand) : d.titre}</span></button></li>`).join('')}</ul>` : '<p>Rien d’autre à attendre de cet endroit.</p>'}`;
}

/** Les mesures exactes, rangées. */
function blocDetails(l, e) {
  const r = l.relief, s = l.meteo, m = s && e.meteo && moment(l, e), deja = l.deja ? Object.entries(l.deja).sort((a, b) => b[1] - a[1]) : [], total = deja.reduce((t, d) => t + d[1], 0);
  const lignes = [
    s && ['Pluie des 26 derniers jours', `${nb(B.cumul(s, s.aujourdhui).p26)} mm`], s && ['Température moyenne, 20 jours', `${dec(B.cumul(s, s.aujourdhui).t20)} °C`],
    m && ['Le plus souvent avant une trouvaille', `plus de ${nb(e.meteo.p[1])} mm, ${dec(e.meteo.t[1])} à ${dec(e.meteo.t[2])} °C`],
    l.soleil && ['Soleil direct aujourd’hui', l.soleil.aujourdhui ? duree(l.soleil.aujourdhui) : 'aucun'], l.soleil && ['Soleil direct mi-octobre', duree(l.soleil.octobre)],
    r && ['Pente', `${nb(r.pente)}°`], l.roche && ['Sous-sol', esc(B.roche(l.roche).nom)],
    l.deja && ['Trouvailles connues à 5 km', total ? esc(`${nb(total)} : ${deja.slice(0, 3).map(([id, c]) => `${minus(parId[id].nom)} ${c}`).join(', ')}`) : 'aucune'],
    ['Position', `${coord(l.lat)} N, ${coord(Math.abs(l.lon))} ${l.lon < 0 ? 'O' : 'E'}`]
  ].filter(Boolean);
  return `<details class="plus" data-details${detailsOuverts ? ' open' : ''}><summary>Tous les détails</summary><dl>${lignes.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
  ${s ? `<h4>La pluie, jour par jour</h4>${graphiquePluie(s, s.aujourdhui)}` : ''}
  <p class="note">Une estimation à partir de cartes et de la météo, pas une promesse. La carte des forêts date de 2007 à 2018 : une coupe récente peut manquer. Celle du sous-sol est très générale.</p></details>`;
}
export function graphiquePluie(s, repere) {
  const L = 340, H = 96, bas = 72, n = s.jours.length, pas = L / n, max = Math.max(10, ...s.p.map(v => v || 0)), pic = s.p.indexOf(Math.max(...s.p.map(v => v || 0))), x = (repere + 1) * pas, y = v => bas - v / max * (bas - 18);
  const barres = s.p.map((v, i) => v > .2 ? `<rect x="${(i * pas + 1).toFixed(1)}" y="${y(v).toFixed(1)}" width="${(pas - 2).toFixed(1)}" height="${(bas - y(v)).toFixed(1)}" rx="1.5"${i > repere ? ' class="prevu"' : ''}><title>${jourMois(s.jours[i])} : ${nb(v)} mm</title></rect>` : '').join('');
  return `<svg class="meteo" viewBox="0 0 ${L} ${H}" role="img" aria-label="Pluie par jour, 32 jours passés et 9 jours à venir"><g class="pluie">${barres}</g><line x1="0" x2="${L}" y1="${bas}" y2="${bas}" class="axe"/><line x1="${x}" x2="${x}" y1="4" y2="${bas}" class="jour"/>${s.p[pic] > .2 ? `<text x="${Math.min(L - 22, Math.max(18, (pic + .5) * pas))}" y="${y(s.p[pic]) - 5}" text-anchor="middle">${nb(s.p[pic])} mm</text>` : ''}<text x="0" y="${H - 6}">${jourMois(s.jours[0])}</text><text x="${x}" y="${H - 6}" text-anchor="end">aujourd’hui</text><text x="${L}" y="${H - 6}" text-anchor="end">prévu</text></svg>`;
}
