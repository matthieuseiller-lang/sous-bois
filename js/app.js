// Point d'entrée : navigation, feuille du bas, calques, recherche, premier lancement.

import { ESPECES, parId } from './especes.js';
import { dessin } from './dessins.js';
import { moisUtile, enSaison, MOIS, prochaineSaison, PEUPLEMENTS } from './biotope.js';
import * as Carte from './carte.js';
import * as Lieu from './lieu.js';
import * as Alertes from './alertes.js';
import * as Carnet from './carnet.js';
import { pageEspeces, pageFiche, choixEspece } from './fiches.js';
import { pageInfos } from './infos.js';
import { chercherLieu, URL_PLAN, URL_FORET, URL_RELIEF } from './sources.js';
import { $, $$, esc, icone, etat, sauver, annoncer, nb } from './outils.js';

// Une nouvelle version s'installe toute seule. L'écoute commence tout de suite, pour ne pas rater le moment où elle est prête.
if (navigator.serviceWorker?.controller) navigator.serviceWorker.addEventListener('controllerchange', () => annoncer('Nouvelle version prête', { nom: 'Recharger', faire: () => location.reload() }, 12000));

const mois = new Date().getMonth();
if (!parId[etat.espece]) etat.espece = [...ESPECES].filter(e => !e.id.startsWith('truffe')).sort((a, b) => b.saison[mois] - a.saison[mois])[0].id;

// ---------- La feuille ----------
const feuille = $('#feuille'), contenu = $('#feuille .contenu');
let genre = null;
function ouvrir(html, type, { garderDefilement } = {}) {
  const y = contenu.scrollTop, meme = genre === type && !feuille.hidden;
  contenu.innerHTML = html; feuille.hidden = false; feuille.dataset.genre = genre = type; document.body.classList.add('feuille-ouverte');
  contenu.scrollTop = garderDefilement && meme ? y : 0;
}
function fermer() {
  if (feuille.hidden) return;
  feuille.hidden = true; genre = null; feuille.style.transform = ''; document.body.classList.remove('feuille-ouverte'); Lieu.fermerLieu(); Carte.cacherPoint();
  if (/^#(coin|releve)-/.test(location.hash)) history.replaceState(null, '', '#carte');
}
$('#feuille .fermer').onclick = fermer;
{ // glisser la poignée vers le bas pour fermer
  const p = $('#feuille .poignee'); let y0 = null;
  p.onpointerdown = e => { if (e.target.closest('button') || innerWidth >= 900) return; y0 = e.clientY; p.setPointerCapture(e.pointerId); feuille.classList.add('tire'); };
  p.onpointermove = e => { if (y0 !== null) feuille.style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`; };
  p.onpointerup = p.onpointercancel = e => { if (y0 === null) return; const d = e.clientY - y0; y0 = null; feuille.classList.remove('tire'); if (d > 90) fermer(); else feuille.style.transform = ''; };
}

// ---------- Actions depuis la carte ----------
function analyser(lat, lon, titre) {
  if (location.hash && !/^#(carte|coin|releve)/.test(location.hash)) location.hash = '#carte';
  Carte.montrerPoint(lat, lon); Carte.cadrer(lat, lon);
  Lieu.ouvrirLieu(lat, lon, html => ouvrir(html, 'lieu', { garderDefilement: true }), titre);
}
function voirReleve(r) { Carte.montrerPoint(r.lat, r.lon); Carte.cadrer(r.lat, r.lon, 14); ouvrir(Alertes.ficheReleve(r), 'releve'); }
function voirCoin(c) { Carte.montrerPoint(c.lat, c.lon); Carte.cadrer(c.lat, c.lon, 14); ouvrir(Carnet.ficheCoin(c), 'coin'); }

function choisirEspece(id, allerCarte) {
  etat.espece = id; sauver(); majPastille(); Carte.choisirEspece();
  if (allerCarte) { fermer(); location.hash = '#carte'; if (Carte.carte.getZoom() < 11) Carte.carte.setZoom(12); }
}
function majPastille() {
  const e = parId[etat.espece], suite = prochaineSaison(e, mois);
  $('#espece').innerHTML = `<span class="mini">${dessin(e.id, e.nom)}</span><span><b>${e.nom}</b><small>${enSaison(e, mois) ? 'En saison' : e.saison[mois] ? 'Début ou fin de saison' : `De retour en ${MOIS[suite]}`}</small></span>${icone('bas')}`;
  $('#espece').setAttribute('aria-label', `Espèce cherchée : ${e.nom}. Changer`);
}

contenu.addEventListener('click', async ev => {
  const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.espece) {
    if (genre === 'lieu') { choisirEspece(d.espece); const l = Lieu.lieuOuvert; if (l) { ouvrir(Lieu.rendre(l), 'lieu'); } }
    else choisirEspece(d.espece, true);
  } else if (d.action === 'garder-coin') {
    const l = Lieu.lieuOuvert; if (!l) return; b.disabled = true;
    const c = await Carnet.garderCoin(l, etat.espece); if (!c) { b.disabled = false; return; }
    Lieu.fermerLieu(); ouvrir(Carnet.ficheCoin(c), 'coin'); annoncer('Coin gardé sur ce téléphone');
  } else if (d.analyser) { const [a, o] = d.analyser.split(',').map(Number); analyser(a, o); }
  else if (d.effacerCoin) { fermer(); Carnet.effacerCoin(d.effacerCoin); }
  else if (d.trouvaille) { fermer(); Carnet.noterTrouvaille(d.trouvaille); }
  else if (d.fond) { Carte.choisirFond(d.fond); feuilleCalques(); }
  else if (d.emporter !== undefined) emporter(b);
  else if (d.lieu) { const [a, o] = d.lieu.split(',').map(Number); fermer(); Carte.carte.setView([a, o], Math.max(13, Carte.carte.getZoom())); }
});
contenu.addEventListener('change', e => {
  if (e.target.dataset.calque) { etat.calques[e.target.dataset.calque] = e.target.checked; Carte.appliquerCalques(); majZoom(Carte.carte.getZoom()); }
});
contenu.addEventListener('input', e => { const f = e.target.closest('#form-coin'); if (f) Carnet.modifierCoin(f.dataset.id); });
contenu.addEventListener('submit', e => e.preventDefault());

// ---------- Calques ----------
const CALQUES = [['zones', 'Zones favorables', 'Pour l’espèce choisie, dès que la carte est assez proche'], ['foret', 'Types de forêt', 'BD Forêt de l’IGN'], ['geologie', 'Géologie', 'Carte du BRGM au 1/50 000'], ['signalements', 'Signalements récents', 'iNaturalist, zone de veille, douze mois'], ['historique', 'Relevés historiques', 'GBIF, pour l’espèce choisie, souvent à 3 km près'], ['coins', 'Mes coins', ''], ['sorties', 'Mes sorties', '']];
function feuilleCalques() {
  const types = PEUPLEMENTS.filter((p, i, l) => p.couleur && l.findIndex(q => q.cle === p.cle) === i);
  ouvrir(`<h2>Carte</h2><div class="segments" role="group" aria-label="Fond de carte">${Object.entries(Carte.FONDS).map(([k, f]) => `<button type="button" data-fond="${k}" aria-pressed="${k === etat.fond}">${f.nom}</button>`).join('')}</div>
  <ul class="calques">${CALQUES.map(([k, n, t]) => `<li><label><span><b>${n}</b>${t ? `<small>${t}</small>` : ''}</span><input type="checkbox" role="switch" data-calque="${k}"${etat.calques[k] ? ' checked' : ''}></label></li>`).join('')}</ul>
  <details><summary>Couleurs des forêts</summary><ul class="couleurs">${types.map(p => `<li><i style="background:#${p.couleur}"></i>${p.nom}</li>`).join('')}</ul></details>
  <h3>Sans réseau</h3><p>Enregistrer la vue actuelle pour l’avoir en forêt : plan IGN, forêts et relief.</p><button type="button" class="bouton" data-emporter>${icone('hors')}Emporter cette zone</button>`, 'calques', { garderDefilement: true });
}
async function emporter(b) {
  const vue = Carte.carte.getBounds(), z = Carte.carte.getZoom();
  if (z < 10) return annoncer('Zoomer un peu plus avant d’emporter la zone');
  const haut = Math.min(16, z + 3), plan = Carte.listeTuiles(vue, Math.max(8, z - 2), haut), autres = Carte.listeTuiles(vue, 11, Math.min(14, haut));
  const urls = [...plan.map(t => [URL_PLAN, t]), ...autres.map(t => [URL_FORET, t]), ...autres.map(t => [URL_RELIEF, t])].map(([u, [zz, x, y]]) => u.replace('{z}', zz).replace('{x}', x).replace('{y}', y));
  if (urls.length > 1500) return annoncer('Zone trop grande : zoomer un peu, puis réessayer');
  if (!('caches' in window)) return annoncer('Ce navigateur ne permet pas de garder la carte hors ligne');
  b.disabled = true; const cache = await caches.open('sous-bois-zones'), file = [...urls]; let ok = 0, rate = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { while (file.length) { const u = file.shift(); try { if (!await cache.match(u)) { const r = await fetch(u); if (!r.ok) throw 0; await cache.put(u, r); } ok++; } catch { rate++; } b.textContent = `${nb((ok + rate) / urls.length * 100)} %`; } }));
  b.disabled = false; b.innerHTML = `${icone('hors')}Emporter cette zone`;
  annoncer(rate > urls.length * .05 ? `Zone incomplète : ${nb(rate)} morceaux manquent, réessayer avec un meilleur réseau` : 'Zone enregistrée, disponible sans réseau');
}

// ---------- Recherche ----------
function feuilleRecherche() {
  ouvrir(`<h2>Aller à</h2><input type="search" id="recherche" placeholder="Commune, col, forêt, hameau…" autocomplete="off" enterkeyhint="search"><ul class="resultats" id="resultats"></ul>`, 'recherche');
  const c = $('#recherche'); let t, n = 0; c.focus();
  c.oninput = () => { clearTimeout(t); t = setTimeout(async () => {
    const q = c.value.trim(), k = ++n; if (q.length < 3) { $('#resultats').innerHTML = ''; return; }
    try { const m = Carte.carte.getCenter(), l = await chercherLieu(q, m.lat, m.lng); if (k !== n || !$('#resultats')) return; $('#resultats').innerHTML = l.length ? l.map(r => `<li><button type="button" data-lieu="${r.lat},${r.lon}"><b>${esc(r.nom)}</b><small>${esc(r.detail)}</small></button></li>`).join('') : '<li>Aucun lieu trouvé.</li>'; }
    catch { if ($('#resultats')) $('#resultats').innerHTML = '<li>La recherche ne répond pas.</li>'; }
  }, 260); };
}

// ---------- Navigation ----------
const page = $('#page'), places = {}; let avant = '', retourInfos = '#carte';
function router() {
  const h = location.hash || '#carte', [nom, ...reste] = h.slice(1).split('-'), id = reste.join('-');
  if (avant && !page.hidden) places[avant] = page.scrollTop;
  if (h === '#infos' && avant !== '#infos' && avant !== '#controle') retourInfos = avant || '#carte';
  if (avant === '#alertes' && h !== '#alertes') Alertes.toutVu();
  if (avant.startsWith('#sortie-') && avant !== h) Carnet.quitterSortie();
  avant = h; page.onclick = null;
  const surCarte = ['carte', 'coin', 'releve'].includes(nom);
  document.body.dataset.page = surCarte ? 'carte' : nom; page.hidden = surCarte;
  const onglet = surCarte ? 'carte' : { fiche: 'especes', sortie: 'carnet' }[nom] || nom;
  for (const a of $$('#onglets a')) if (a.hash === '#' + onglet) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  if (surCarte) {
    setTimeout(() => Carte.carte.invalidateSize(), 0);
    if (nom === 'coin') { const c = Carnet.coins.find(x => x.id === id); if (c) setTimeout(() => voirCoin(c), 30); }
    if (nom === 'releve') { const r = Alertes.releve(id); if (r) setTimeout(() => voirReleve(r), 30); }
    return;
  }
  if (!feuille.hidden) { feuille.hidden = true; genre = null; document.body.classList.remove('feuille-ouverte'); Lieu.fermerLieu(); Carte.cacherPoint(); }
  page.scrollTop = 0;
  if (nom === 'especes') pageEspeces(page); else if (nom === 'fiche') pageFiche(page, id); else if (nom === 'alertes') Alertes.pageAlertes(page); else if (nom === 'carnet') Carnet.pageCarnet(page); else if (nom === 'sortie') Carnet.pageSortie(page, id); else if (nom === 'infos') pageInfos(page, retourInfos); else if (nom === 'controle') import('./controle.js').then(m => m.pageControle(page)); else location.hash = '#carte';
  if (['especes', 'alertes', 'carnet'].includes(nom)) page.scrollTop = places[h] || 0;
}
$('#onglets').addEventListener('click', e => { const a = e.target.closest('a'); if (a && a.hash === location.hash) page.scrollTo({ top: 0, behavior: 'smooth' }); });
page.addEventListener('click', e => { const b = e.target.closest('[data-chercher]'); if (b) choisirEspece(b.dataset.chercher, true); });
function majZoom(z) { $('#indice-zoom').hidden = !etat.calques.zones || z >= 11; $('#legende').hidden = !etat.calques.zones || z < 11; }

// ---------- Démarrage ----------
$('#onglets').innerHTML = [['carte', 'Carte'], ['especes', 'Espèces'], ['alertes', 'Alertes'], ['carnet', 'Carnet']].map(([k, n]) => `<a href="#${k}">${icone(k)}<span>${n}</span>${k === 'alertes' ? '<i class="badge" hidden></i>' : ''}</a>`).join('');
$('#b-couches').innerHTML = icone('couches'); $('#b-position').innerHTML = icone('viseur'); $('#b-recherche').innerHTML = icone('loupe'); $('#feuille .fermer').innerHTML = icone('croix');
majPastille();
Carte.creerCarte({ surPoint: analyser, surSignalement: voirReleve, surCoin: voirCoin, surSortie: s => { location.hash = '#sortie-' + s.id; }, surZoom: majZoom });
$('#espece').onclick = () => genre === 'espece' ? fermer() : ouvrir(choixEspece(), 'espece');
$('#b-couches').onclick = () => genre === 'calques' ? fermer() : feuilleCalques();
$('#b-recherche').onclick = () => genre === 'recherche' ? fermer() : feuilleRecherche();
$('#b-position').onclick = Carte.meLocaliser;
$('#en-cours').onclick = e => { if (e.target.closest('[data-trouve]')) ouvrir(Carnet.choixTrouvaille(), 'trouvaille'); else if (e.target.closest('[data-terminer]')) { const b = e.target.closest('[data-terminer]'); if (b.dataset.sur) Carnet.terminer(); else { b.dataset.sur = 1; b.classList.add('sur'); annoncer('Toucher encore le carré pour terminer la sortie'); } } };
addEventListener('hashchange', router);
addEventListener('keydown', e => { if (e.key === 'Escape') fermer(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') Alertes.verifier(); });
await Promise.race([Carnet.chargerCarnet(), new Promise(r => setTimeout(r, 2500))]); // si la mémoire du téléphone tarde, l'app s'ouvre quand même
router(); Alertes.verifier(true);
if (!etat.accueil) {
  const d = $('#accueil'); d.innerHTML = `<div class="dessin-accueil">${dessin('cepe-bordeaux', 'Cèpe')}${dessin('girolle', 'Girolle')}${dessin('trompette', 'Trompette de la mort')}</div><h2 tabindex="-1" autofocus>Sous-bois</h2><p>Choisir une espèce, repérer les zones les plus orange, puis toucher la carte pour savoir ce que vaut un coin.</p><p>L’app aide à chercher. Elle ne dit jamais si un champignon se mange : ça, c’est l’affaire d’un pharmacien ou d’une association de mycologie.</p><button type="button" class="bouton plein">Compris</button>`;
  d.showModal(); $('button', d).onclick = () => { etat.accueil = true; sauver(); d.close(); };
}
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
