// Page « Alertes » : ce que d'autres cueilleurs ont trouvé dans la zone de veille.

import { ESPECES, parId } from './especes.js';
import { dessin } from './dessins.js';
import { lireSignalements, lireParMois } from './sources.js';
import { distance, MOIS } from './biotope.js';
import { montrerSignalements, positionActuelle, carte } from './carte.js';
import { $, esc, icone, nb, km, pluriel, accord, article, lesCopains, dateCourte, ilYa, jourLocal, etat, sauver, annoncer } from './outils.js';

let releves = [], total = 0, nouveaux = new Set(), derniereLecture = 0, erreur = false, lecture = null, reglagesOuverts = false, tour = 0;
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
        annoncer(nouveaux.size > 1 ? `${nouveaux.size} nouveaux signalements autour de ${v.nom}` : `${nom} signalé${accord(nom)} autour de ${v.nom}`, { nom: 'Voir', faire: () => { location.hash = '#alertes'; } });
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
  page.innerHTML = `<header class="tete-page"><h1>Alertes</h1><a class="rond" href="#infos" aria-label="Sécurité, règles et sources">${icone('info')}</a></header>
  <p class="chapo">Ce que d’autres cueilleurs ont signalé à moins de ${v.rayon} km de ${esc(v.nom)}${v.especes.length ? `, pour ${lesCopains(v.especes.map(id => article(parId[id].nom)))}` : ''}.</p>
  <details class="reglages"${reglagesOuverts ? ' open' : ''}><summary>Modifier la zone et les espèces</summary><div><div class="groupe"><span class="etiquette">Rayon</span><div class="segments" role="group" aria-label="Rayon de la zone">${RAYONS.map(r => `<button type="button" data-rayon="${r}" aria-pressed="${r === v.rayon}">${r} km</button>`).join('')}</div></div>
  <div class="groupe"><span class="etiquette">Centrer sur</span><div class="rangee"><button type="button" class="bouton" data-centre="moi">${icone('viseur')}Ma position</button><button type="button" class="bouton" data-centre="carte">${icone('carte')}La carte</button></div></div>
  <div class="groupe"><span class="etiquette">Espèces surveillées${v.especes.length ? '' : ' : toutes'}</span><div class="filtres">${ESPECES.map(e => `<button type="button" data-filtre="${e.id}" aria-pressed="${v.especes.includes(e.id)}">${dessin(e.id, e.nom)}${e.nom}</button>`).join('')}</div></div></div></details>
  <div id="vague"${erreur ? '' : ' class="reserve"'}></div>
  <h2>${erreur ? 'Signalements' : derniereLecture ? (nouveaux.size ? pluriel(nouveaux.size, 'nouveau signalement', 'nouveaux signalements') : 'Rien de nouveau depuis la dernière visite') : 'Lecture des signalements…'}</h2>
  ${erreur ? `<p>${navigator.onLine ? 'iNaturalist ne répond pas.' : 'Pas de réseau.'} <button type="button" class="lien" data-relire>Réessayer</button></p>` : liste(v)}
  <p class="note">Source : iNaturalist, douze derniers mois. Les gens publient peu et souvent avec retard, donc l’absence de signalement ne veut pas dire qu’il n’y a rien. L’app vérifie à chaque ouverture ; elle ne peut pas encore prévenir quand elle est fermée.</p>`;
  page.scrollTop = haut; $('.filtres', page).scrollLeft = cote; $('.reglages', page).ontoggle = e => { reglagesOuverts = e.target.open; };
  page.onclick = async ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.rayon) { v.rayon = +b.dataset.rayon; relire(page); }
    else if (b.dataset.filtre) { const id = b.dataset.filtre; v.especes = v.especes.includes(id) ? v.especes.filter(x => x !== id) : [...v.especes, id]; relire(page); }
    else if ('relire' in b.dataset) relire(page);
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
  if (derniereLecture) vague(v);
}
function relire(page) { sauver(); tour++; lecture = null; derniereLecture = 0; etat.dernierId = 0; nouveaux = new Set(); releves = []; erreur = false; pageAlertes(page); }
function liste(v) {
  if (!derniereLecture) return '<ul class="releves"><li class="fantome"></li><li class="fantome"></li><li class="fantome"></li></ul>';
  if (!releves.length) return '<p>Aucun signalement sur douze mois. Élargir le rayon ou surveiller plus d’espèces.</p>';
  return `<ul class="releves">${releves.slice(0, 60).map(r => { const d = distance([v.lat, v.lon], [r.lat, r.lon]); return `<li${nouveaux.has(r.id) ? ' class="neuf"' : ''}><a href="${r.masque || r.precision > 2000 ? `https://www.inaturalist.org/observations/${r.id}` : '#releve-' + r.id}"${r.masque || r.precision > 2000 ? ' target="_blank" rel="noopener"' : ''}><span class="vignette teinte-${parId[r.espece].teinte}">${dessin(r.espece, r.nom)}</span><span class="txt"><b>${parId[r.espece].nom}</b><small>${ilYa(r.jour)}, à ${km(d)}</small><small class="doux">${esc(r.masque ? 'Position masquée par l’auteur' : r.lieu)}${r.verifie ? '' : ' (à confirmer)'}</small></span></a></li>`; }).join('')}</ul>${total > 60 ? `<p class="note">${nb(total)} signalements en tout, les 60 plus récents sont affichés.</p>` : ''}`;
}
/** Signalements par mois : la vague se voit d'un coup d'œil. */
async function vague(v) {
  const el = $('#vague'); if (!el) return;
  try {
    const m = await lireParMois(v, ilYaUnAn()), mois = [], d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 11);
    for (let i = 0; i < 12; i++) { mois.push([d.getMonth(), m[jourLocal(d)] || 0]); d.setMonth(d.getMonth() + 1); }
    const max = Math.max(1, ...mois.map(x => x[1])), somme = mois.reduce((s, x) => s + x[1], 0);
    if (!$('#vague') || !somme) return $('#vague')?.classList.remove('reserve');
    const pic = mois.reduce((a, b) => b[1] > a[1] ? b : a);
    $('#vague').innerHTML = `<h2>${pluriel(somme, 'signalement')} en un an, le plus en ${MOIS[pic[0]]}</h2><div class="histo">${mois.map(([k, n], i) => `<i${i === 11 ? ' class="ici"' : ''}><em>${n || ''}</em><b style="height:${Math.round(n / max * 92)}px" data-s="${n ? 3 : 0}"></b><span>${MOIS[k][0].toUpperCase()}</span></i>`).join('')}</div>`;
  } catch { $('#vague')?.classList.remove('reserve'); /* le graphique est un plus */ }
}
/** Fiche d'un signalement, dans la feuille de la carte. */
export function ficheReleve(r) {
  const e = parId[r.espece];
  return `<div class="verdict"><div class="vignette teinte-${e.teinte}">${dessin(e.id, e.nom)}</div><div><p class="titre-verdict">${e.nom}</p><p>${dateCourte(r.jour)}, ${ilYa(r.jour)}</p></div></div>
  ${r.photo ? `<a class="photo-releve" href="https://www.inaturalist.org/observations/${r.id}" target="_blank" rel="noopener"><img src="${esc(r.photo)}" alt="Photo du signalement"></a>` : ''}
  <p>${esc(r.lieu)}${r.precision ? `, à ${km(r.precision)} près` : ''}. ${r.verifie ? 'Identification confirmée par la communauté.' : 'Identification à confirmer.'}</p>
  <p class="note">Signalé par ${esc(r.auteur)} sur <a href="https://www.inaturalist.org/observations/${r.id}" target="_blank" rel="noopener">iNaturalist</a>.</p>
  <button type="button" class="bouton plein" data-analyser="${r.lat},${r.lon}">${icone('viseur')}Analyser ce lieu</button>`;
}
export const releve = id => releves.find(r => r.id === +id);
