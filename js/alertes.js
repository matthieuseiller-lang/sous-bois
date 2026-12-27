// Page « Alertes » : ce que d'autres cueilleurs ont trouvé dans la zone de veille.

import { ESPECES, parId } from './especes.js';
import { dessin } from './dessins.js';
import { lireSignalements, lireParMois } from './sources.js';
import { distance, MOIS } from './biotope.js';
import { montrerSignalements, positionActuelle, carte } from './carte.js';
import { $, esc, icone, signe, nb, km, environ, pluriel, accord, minus, majuscule, lesCopains, jourEnClair, ilYa, jourLocal, etat, sauver, annoncer } from './outils.js';

let releves = [], total = 0, nouveaux = new Set(), derniereLecture = 0, erreur = false, lecture = null, reglagesOuverts = false, anneeOuverte = false, toutMontrer = false, tour = 0;
const ilYaUnAn = () => { const d = new Date(); d.setFullYear(d.getFullYear() - 1); return jourLocal(d); };

/** Lit les signalements de la zone. Les numéros au-dessus du dernier vu sont nouveaux. */
export function verifier(force) {
  if (lecture) return lecture;
  if (!force && Date.now() - derniereLecture < 30 * 6e4) return Promise.resolve();
  const ceTour = tour;
  return lecture = (async () => {
    try {
      const v = etat.veille, r = await lireSignalements({ ...v, depuis: ilYaUnAn() });
      if (ceTour !== tour) return; // la zone a changé entre-temps
      releves = r.liste; total = r.total; erreur = false; derniereLecture = Date.now();
      if (etat.dernierId) nouveaux = new Set(releves.filter(x => x.id > etat.dernierId && Date.now() - new Date(x.jour) < 45 * 864e5).map(x => x.id));
      else { etat.dernierId = Math.max(1, ...releves.map(x => x.id)); sauver(); } // 1 : une zone vide compte comme lue, la première trouvaille sera signalée
      montrerSignalements(releves, nouveaux); badge();
      if (location.hash === '#alertes') pageAlertes($('#page'));
      else if (nouveaux.size) {
        const nom = parId[releves.find(y => nouveaux.has(y.id)).espece].nom;
        annoncer(nouveaux.size > 1 ? `${nouveaux.size} nouvelles trouvailles autour de ${v.nom}` : `${nom} signalé${accord(nom)} autour de ${v.nom}`, { nom: 'Voir', faire: () => { location.hash = '#alertes'; } });
      }
    } catch { if (ceTour !== tour) return; erreur = true; if (location.hash === '#alertes') pageAlertes($('#page')); }
    finally { if (ceTour === tour) lecture = null; }
  })();
}
function badge() {
  const b = $('#onglets [href="#alertes"] .badge'); b.textContent = nouveaux.size || ''; b.hidden = !nouveaux.size;
  if (nouveaux.size) navigator.setAppBadge?.(nouveaux.size).catch(() => {}); else navigator.clearAppBadge?.().catch(() => {});
}
/** Appelé quand on quitte la page : tout ce qui a été affiché est considéré comme vu. */
export function toutVu() { if (!releves.length) return; etat.dernierId = Math.max(etat.dernierId, ...releves.map(x => x.id)); nouveaux = new Set(); sauver(); badge(); montrerSignalements(releves, nouveaux); }

const RAYONS = [10, 25, 50, 100];
export function pageAlertes(page) {
  const v = etat.veille, haut = page.scrollTop, cote = $('.filtres', page)?.scrollLeft || 0;
  const dernier = releves[0], neuf = releves.find(r => nouveaux.has(r.id)), quoi = v.especes.length ? ` (${esc(lesCopains(v.especes.map(id => minus(parId[id].nom))))})` : '';
  const [cle, titre, texte] = erreur ? ['inconnu', 'Pas de réponse', navigator.onLine ? 'iNaturalist ne répond pas.' : 'Pas de réseau.'] : !derniereLecture ? ['attente', 'Un instant…', 'Lecture des dernières trouvailles.']
    : nouveaux.size ? ['oui', pluriel(nouveaux.size, 'nouvelle trouvaille', 'nouvelles trouvailles'), `${nouveaux.size > 1 ? 'La plus récente : ' : ''}${nouveaux.size > 1 ? minus(parId[neuf.espece].nom) : parId[neuf.espece].nom}, ${ilYa(neuf.jour, jourEnClair)}.`]
    : dernier ? ['calme', 'Rien de nouveau', `La dernière trouvaille : ${minus(parId[dernier.espece].nom)}, ${ilYa(dernier.jour, jourEnClair)}.`] : ['non', 'Aucune trouvaille', 'Rien de signalé ici depuis un an. Élargir la zone ?'];
  page.innerHTML = `<header class="tete-page"><h1>Alertes</h1><a class="rond" href="#infos" aria-label="Sécurité, règles et sources">${icone('info')}</a></header>
  <div class="reponse" data-e="${cle}">${signe(cle)}<div><small>À moins de ${v.rayon} km de ${esc(v.nom)}${quoi}</small><p class="mot">${titre}</p><p>${texte}${erreur ? ' <button type="button" class="lien" data-relire>Réessayer</button>' : ''}</p></div></div>
  <details class="reglages"${reglagesOuverts ? ' open' : ''}><summary>Changer la zone ou les espèces</summary><div><div class="groupe"><span class="etiquette">Rayon</span><div class="segments" role="group" aria-label="Rayon de la zone">${RAYONS.map(r => `<button type="button" data-rayon="${r}" aria-pressed="${r === v.rayon}">${r} km</button>`).join('')}</div></div>
  <div class="groupe"><span class="etiquette">Centrer sur</span><div class="rangee"><button type="button" class="bouton" data-centre="moi">${icone('viseur')}Ma position</button><button type="button" class="bouton" data-centre="carte">${icone('carte')}La carte</button></div></div>
  <div class="groupe"><span class="etiquette">Espèces surveillées${v.especes.length ? '' : ' : toutes'}</span><div class="filtres">${ESPECES.map(e => `<button type="button" data-filtre="${e.id}" aria-pressed="${v.especes.includes(e.id)}">${dessin(e.id, e.nom)}${e.nom}</button>`).join('')}</div></div></div></details>
  ${erreur || (derniereLecture && !dernier) ? '' : `<h2>Les dernières trouvailles</h2>${liste(v)}`}
  <details class="plus" id="annee"${anneeOuverte ? ' open' : ''}${derniereLecture && dernier ? '' : ' hidden'}><summary>L’année en un coup d’œil</summary><div id="vague"></div></details>
  <p class="note">D’après iNaturalist. Peu de gens publient, et souvent en retard : ne rien voir ici ne veut pas dire qu’il n’y a rien. L’app vérifie quand on l’ouvre.</p>`;
  $('#annee').ontoggle = e => { anneeOuverte = e.target.open; if (anneeOuverte) vague(v); };
  page.scrollTop = haut; $('.filtres', page).scrollLeft = cote; $('.reglages', page).ontoggle = e => { reglagesOuverts = e.target.open; };
  page.onclick = async ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.rayon) { v.rayon = +b.dataset.rayon; relire(page); }
    else if (b.dataset.filtre) { const id = b.dataset.filtre; v.especes = v.especes.includes(id) ? v.especes.filter(x => x !== id) : [...v.especes, id]; relire(page); }
    else if ('relire' in b.dataset) relire(page);
    else if ('tout' in b.dataset) { toutMontrer = true; pageAlertes(page); }
    else if (b.dataset.centre) {
      try {
        if (b.dataset.centre === 'moi') { const c = await positionActuelle(); Object.assign(v, { lat: c.latitude, lon: c.longitude, nom: 'ma position' }); }
        else { const c = carte.getCenter(); Object.assign(v, { lat: c.lat, lon: c.lng, nom: 'la zone affichée' }); }
        const { lireCommune } = await import('./sources.js'); const co = await lireCommune(v.lat, v.lon).catch(() => null); if (co) v.nom = co.nom;
        relire(page);
      } catch (e) { annoncer(e.message); }
    }
  };
  if (!derniereLecture && !lecture && !erreur) verifier(true);
  if (derniereLecture && anneeOuverte) vague(v);
}
function relire(page) { sauver(); tour++; lecture = null; derniereLecture = 0; etat.dernierId = 0; nouveaux = new Set(); releves = []; erreur = false; toutMontrer = false; pageAlertes(page); }
const COURT = 6;
/** « 38250 Villard-de-Lans, Auvergne-Rhône-Alpes, France » devient « Villard-de-Lans ». */
const commune = lieu => lieu.replace(/^\d{5}\s+/, '').replace(/,\s*(France|FR|Auvergne-Rhône-Alpes)\b/g, '').trim();
function liste(v) {
  if (!derniereLecture) return '<ul class="releves"><li class="fantome"></li><li class="fantome"></li><li class="fantome"></li></ul>';
  const l = [...releves].sort((a, b) => nouveaux.has(b.id) - nouveaux.has(a.id)).slice(0, toutMontrer ? 60 : Math.max(COURT, nouveaux.size)); // les nouvelles d'abord
  return `<ul class="releves">${l.map(r => { const loin = r.masque || r.precision > 2000; return `<li${nouveaux.has(r.id) ? ' class="neuf"' : ''}><a href="${loin ? `https://www.inaturalist.org/observations/${r.id}` : '#releve-' + r.id}"${loin ? ' target="_blank" rel="noopener"' : ''}><span class="vignette teinte-${parId[r.espece].teinte}">${dessin(r.espece, r.nom)}</span><span class="txt"><b>${parId[r.espece].nom}</b><small>${majuscule(ilYa(r.jour))}${r.masque ? ', lieu gardé secret' : r.lieu ? `, ${esc(commune(r.lieu))}` : ''}${r.verifie ? '' : ', à confirmer'}</small></span><span class="loin">${environ(distance([v.lat, v.lon], [r.lat, r.lon]))}</span></a></li>`; }).join('')}</ul>${releves.length > l.length ? `<button type="button" class="bouton large" data-tout>Voir les ${nb(Math.min(60, releves.length))}</button>` : toutMontrer && total > 60 ? '<p class="note">Seules les 60 plus récentes sont affichées.</p>' : ''}`;
}
/** Trouvailles par mois, seulement si on déplie. */
async function vague(v) {
  try {
    const m = await lireParMois(v, ilYaUnAn()), mois = [], d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 11);
    for (let i = 0; i < 12; i++) { mois.push([d.getMonth(), m[jourLocal(d)] || 0]); d.setMonth(d.getMonth() + 1); }
    const max = Math.max(1, ...mois.map(x => x[1])), somme = mois.reduce((s, x) => s + x[1], 0), pic = mois.reduce((a, b) => b[1] > a[1] ? b : a), el = $('#vague'); if (!el) return;
    el.innerHTML = somme ? `<p>${pluriel(somme, 'trouvaille')} en un an. Le meilleur mois : ${MOIS[pic[0]]}, avec ${nb(pic[1])}.</p><div class="histo" role="img" aria-label="Trouvailles par mois">${mois.map(([k, n], i) => `<i${i === 11 ? ' class="ici"' : ''}><b style="height:${n / max * 100}%"${n === max ? ' data-pic' : ''}></b><span>${MOIS[k][0].toUpperCase()}</span></i>`).join('')}</div>` : '<p>Rien sur douze mois.</p>';
  } catch { if ($('#vague')) $('#vague').innerHTML = '<p>Pas de réponse pour l’instant.</p>'; }
}
/** Fiche d'un signalement, dans la feuille de la carte. */
export function ficheReleve(r) {
  const e = parId[r.espece];
  return `<h2>${e.nom}</h2><p class="doux">Trouvé${accord(e.nom)} par un autre cueilleur, ${ilYa(r.jour, jourEnClair)}.</p>
  ${r.photo ? `<a class="photo-releve" href="https://www.inaturalist.org/observations/${r.id}" target="_blank" rel="noopener"><img src="${esc(r.photo)}" alt="Photo du signalement"></a>` : ''}
  <p>${esc(r.lieu)}${r.precision ? `, à ${km(r.precision)} près` : ''}. ${r.verifie ? 'Identification confirmée par la communauté.' : 'Identification à confirmer.'}</p>
  <p class="note">Signalé par ${esc(r.auteur)} sur <a href="https://www.inaturalist.org/observations/${r.id}" target="_blank" rel="noopener">iNaturalist</a>.</p>
  <button type="button" class="bouton plein" data-analyser="${r.lat},${r.lon}">${icone('viseur')}Analyser ce lieu</button>`;
}
export const releve = id => releves.find(r => r.id === +id);
