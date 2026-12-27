// Le carnet : sorties (trace GPX, météo, trouvailles, photos, notes), coins, sauvegarde.

import { ESPECES, parId } from './especes.js';
import { dessin } from './dessins.js';
import { mesurer, distance, cap, direction } from './biotope.js';
import { meteoDuJour, lireCommune } from './sources.js';
import { lireGpx, ecrireGpx } from './gpx.js';
import * as Base from './base.js';
import { montrerCoins, montrerSorties, carteSortie, tracer, finirTrace, montrerMoi, carte } from './carte.js';
import { $, $$, esc, icone, nb, km, metres, duree, pluriel, accord, dateLongue, dateCourte, jourLocal, annoncer, partager } from './outils.js';

export let coins = [], sorties = [];
/** Écrit dans le carnet, et le dit si le téléphone refuse. */
const ecrire = (table, o) => Base.ecrire(table, o).then(() => true, () => { annoncer('Ce téléphone refuse d’enregistrer : mémoire pleine ou navigation privée', null, 6000); return false; });
export async function chargerCarnet() {
  try { [coins, sorties] = await Promise.all([Base.tout('coins'), Base.tout('sorties')]); } catch { annoncer('Le carnet n’est pas disponible en navigation privée'); }
  sorties.sort((a, b) => b.jour.localeCompare(a.jour)); montrerCoins(coins); montrerSorties(sorties);
  const enCours = await Base.lire('divers', 'sortie-en-cours').catch(() => null);
  if (enCours?.trace && !suivi) reprendre(enCours);
  if (location.hash === '#carnet' && !$('#page').hidden) pageCarnet($('#page'));
}

// ---------- Coins ----------
export async function garderCoin(l, espece) {
  const c = { id: Base.nouvelId(), nom: l.titre || l.commune?.nom || 'Mon coin', lat: l.lat, lon: l.lon, espece, note: '', jour: jourLocal(), altitude: l.relief ? Math.round(l.relief.altitude) : null };
  if (!await ecrire('coins', c)) return null;
  coins.push(c); montrerCoins(coins); Base.proteger(); return c;
}
export function ficheCoin(c) {
  return `<h2>Mon coin</h2><form id="form-coin" data-id="${c.id}"><label>Nom<input id="coin-nom" value="${esc(c.nom)}" autocomplete="off"></label>
  <label>Espèce<select id="coin-espece"><option value="">À préciser</option>${ESPECES.map(e => `<option value="${e.id}"${e.id === c.espece ? ' selected' : ''}>${e.nom}</option>`).join('')}</select></label>
  <label>Notes<textarea id="coin-note" rows="3" placeholder="Accès, repères, ce qu’on y a trouvé…">${esc(c.note)}</textarea></label></form>
  <p class="doux">${c.altitude ? metres(c.altitude) + ', noté' : 'Noté'} le ${dateCourte(c.jour)}</p>
  <div class="rangee"><button type="button" class="bouton plein" data-analyser="${c.lat},${c.lon}">${icone('viseur')}Analyser</button><a class="bouton" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${c.lat.toFixed(5)},${c.lon.toFixed(5)}">${icone('route')}Y aller</a></div>
  <button type="button" class="lien danger" data-effacer-coin="${c.id}">Supprimer ce coin</button>`;
}
let attenteCoin;
/** Appelé à chaque frappe : fermer la feuille en pleine phrase ne perd rien. */
export function modifierCoin(id) {
  const c = coins.find(x => x.id === id); if (!c || !$('#coin-nom')) return;
  Object.assign(c, { nom: $('#coin-nom').value.trim() || 'Mon coin', espece: $('#coin-espece').value, note: $('#coin-note').value });
  clearTimeout(attenteCoin); attenteCoin = setTimeout(async () => { await ecrire('coins', c); montrerCoins(coins); }, 250);
}
export async function effacerCoin(id) { const c = coins.find(x => x.id === id); clearTimeout(attenteCoin); await Base.effacer('coins', id); coins = coins.filter(x => x.id !== id); montrerCoins(coins); annoncer('Coin supprimé', { nom: 'Annuler', faire: async () => { await Base.ecrire('coins', c); coins.push(c); montrerCoins(coins); } }); }

// ---------- Liste ----------
const croquis = s => { if (!(s.trace?.length > 1)) return s.trouvailles?.[0] ? dessin(s.trouvailles[0].espece, '') : icone('carnet'); const k = Math.cos(s.trace[0][0] * Math.PI / 180), x = s.trace.map(p => p[1] * k), y = s.trace.map(p => -p[0]), a = Math.min(...x), b = Math.min(...y), e = Math.max(Math.max(...x) - a, Math.max(...y) - b) || 1, pas = Math.ceil(s.trace.length / 160), dx = (e - (Math.max(...x) - a)) / 2, dy = (e - (Math.max(...y) - b)) / 2; return `<svg viewBox="0 0 100 100" aria-hidden="true"><polyline points="${x.filter((_, i) => i % pas === 0).map((v, i) => `${(12 + (v - a + dx) / e * 76).toFixed(1)},${(12 + (y[i * pas] - b + dy) / e * 76).toFixed(1)}`).join(' ')}"/></svg>`; };
export async function pageCarnet(page) {
  const an = new Date().getFullYear(), cette = sorties.filter(s => s.jour.startsWith(an)), dist = cette.reduce((t, s) => t + (s.mesures?.distance || 0), 0), esp = new Set(cette.flatMap(s => (s.trouvailles || []).map(t => t.espece)));
  page.innerHTML = `<header class="tete-page"><h1>Carnet</h1><a class="rond" href="#infos" aria-label="Sécurité, règles et sources">${icone('info')}</a></header>
  ${cette.length ? `<p class="chapo">${pluriel(cette.length, 'sortie')} en ${an}, ${km(dist)} à pied, ${pluriel(esp.size, 'espèce trouvée', 'espèces trouvées')}.</p>` : '<p class="chapo">Chaque sortie avec sa trace, sa météo, ses trouvailles et ses photos.</p>'}
  <div class="actions"><button type="button" class="bouton plein" data-demarrer>${icone('depart')}${suivi ? 'Sortie en cours' : 'Démarrer une sortie'}</button><label class="bouton">${icone('fichier')}Fichier GPX<input type="file" id="fichier-gpx" hidden></label><button type="button" class="bouton" data-ajouter>${icone('plus')}À la main</button></div>
  <h2>Mes sorties</h2>${sorties.length ? `<ul class="sorties">${sorties.map(s => `<li><a href="#sortie-${s.id}"><span class="croquis">${croquis(s)}</span><span class="txt"><b class="nom">${esc(s.titre)}</b><small>${dateCourte(s.jour)}${s.mesures?.distance ? `, ${km(s.mesures.distance)}` : ''}${s.mesures?.montee ? `, ${nb(s.mesures.montee)} m de montée` : ''}</small><span class="trouvees">${(s.trouvailles || []).slice(0, 6).map(t => dessin(t.espece, parId[t.espece]?.nom)).join('')}</span></span></a></li>`).join('')}</ul>` : '<p>Rien pour l’instant. Importer la trace d’une montre ou de Strava, ou démarrer une sortie avec le GPS du téléphone.</p>'}
  <h2>Mes coins</h2>${coins.length ? `<ul class="sorties">${coins.map(c => `<li><a href="#coin-${c.id}"><span class="croquis">${c.espece ? dessin(c.espece, '') : icone('repere')}</span><span class="txt"><b class="nom">${esc(c.nom)}</b><small>${c.espece ? parId[c.espece].nom : 'Espèce à préciser'}${c.altitude ? `, ${metres(c.altitude)}` : ''}</small></span></a></li>`).join('')}</ul>` : '<p>Toucher la carte, puis « Garder ce coin ».</p>'}
  <h2>Sauvegarde</h2><p>Le carnet n’existe que sur ce téléphone. L’exporter permet de le garder à l’abri ou de le passer à quelqu’un.</p><div class="rangee"><button type="button" class="bouton" data-exporter>${icone('envoyer')}Exporter</button><label class="bouton">${icone('fichier')}Importer<input type="file" id="fichier-carnet" accept=".json,application/json" hidden></label></div>`;
  $('#fichier-gpx', page).onchange = e => importerGpx(e.target.files[0]);
  $('#fichier-carnet', page).onchange = e => importerCarnet(e.target.files[0], page);
  page.onclick = async e => {
    if (e.target.closest('[data-demarrer]')) { location.hash = '#carte'; if (!suivi) demarrer(); }
    else if (e.target.closest('[data-ajouter]')) { const s = await creer({ jour: jourLocal(), titre: 'Nouvelle sortie' }); location.hash = '#sortie-' + s.id; }
    else if (e.target.closest('[data-exporter]')) exporterCarnet();
  };
}
async function creer(o) {
  const s = { id: Base.nouvelId(), titre: '', jour: jourLocal(), trace: [], trouvailles: [], note: '', meteo: null, lat: null, lon: null, lieu: '', ...o };
  if (s.trace.length > 1) { s.mesures = mesurer(s.trace); const m = s.trace[s.trace.length >> 1]; s.lat = m[0]; s.lon = m[1]; }
  else { const t = s.trouvailles.find(t => t.lat !== null); if (t) { s.lat = t.lat; s.lon = t.lon; } }
  await ecrire('sorties', s); sorties.unshift(s); sorties.sort((a, b) => b.jour.localeCompare(a.jour)); montrerSorties(sorties); Base.proteger(); completer(s); return s;
}
/** Ajoute la commune et la météo du jour dès que le réseau le permet, sans toucher à ce qui est en train d'être écrit. */
async function completer(s, forcer) {
  if (s.lat === null) return;
  const jour = s.jour, [co, me] = await Promise.all([s.lieu && !forcer ? null : lireCommune(s.lat, s.lon).catch(() => null), s.meteo && !forcer ? null : meteoDuJour(s.lat, s.lon, s.jour).catch(() => null)]);
  if (co) { s.lieu = co.nom; if (!s.titre || s.titre === 'Nouvelle sortie') s.titre = co.nom; }
  if (me && s.jour === jour) s.meteo = me; // la date a pu changer pendant la lecture
  if (co || me) await ecrire('sorties', s);
  if (location.hash !== '#sortie-' + s.id) return;
  const t = $('#s-titre'); if (t && document.activeElement !== t) t.value = s.titre;
  if ($('#s-lieu')) $('#s-lieu').textContent = s.lieu;
  if ($('#s-meteo')) $('#s-meteo').innerHTML = texteMeteo(s, forcer && !me);
}
const texteMeteo = (s, echec) => { const m = s.meteo; return m ? `<p>Ce jour-là : ${nb(m.min)} à ${nb(m.max)} °C, ${m.pluie >= .5 ? `${nb(m.pluie)} mm de pluie` : 'pas de pluie'}.</p><p class="doux">Les semaines d’avant : ${nb(m.p26)} mm de pluie, ${nb(m.t20)} °C en moyenne.</p>` : `<p>${s.lat === null ? 'Placer une trouvaille ou importer une trace pour retrouver la météo.' : echec ? 'La météo ne répond pas pour l’instant.' : 'Pas encore récupérée.'} ${s.lat !== null ? '<button type="button" class="lien" data-meteo>Chercher la météo</button>' : ''}</p>`; };
const listeTrouvailles = s => s.trouvailles.map((t, i) => `<li><span class="mini teinte-${parId[t.espece].teinte}">${dessin(t.espece, '')}</span><span class="txt"><b>${parId[t.espece].nom}</b><small>${esc(t.quantite) || 'Quantité non notée'}</small></span><button type="button" class="rond petit" data-placer="${i}" aria-label="Placer sur la carte" ${t.lat ? 'data-ok' : ''}>${icone('repere')}</button><button type="button" class="rond petit" data-enlever="${i}" aria-label="Enlever">${icone('croix')}</button></li>`).join('');
/** Les photos sont gardées en octets bruts : Safari refuse parfois les Blobs dans sa base, en navigation privée par exemple. */
const enBlob = v => v instanceof Blob ? v : new Blob([v], { type: 'image/jpeg' }), octets = v => v instanceof Blob ? v.arrayBuffer() : v;
const garderPhoto = async p => Base.ecrire('photos', { id: p.id, sortie: p.sortie, grande: await octets(p.grande), mini: await octets(p.mini) });
let adresses = [];
const adresse = v => { const u = URL.createObjectURL(enBlob(v)); adresses.push(u); return u; };
const oublierAdresses = () => { adresses.forEach(u => URL.revokeObjectURL(u)); adresses = []; };
async function montrerAlbum(id) {
  const photos = await Base.photosDe(id).catch(() => []), a = $('#s-album'); if (!a || location.hash !== '#sortie-' + id) return;
  oublierAdresses(); $$('[data-photo]', a).forEach(b => b.remove());
  a.insertAdjacentHTML('afterbegin', photos.map(p => `<button type="button" data-photo="${p.id}"><img src="${adresse(p.mini)}" alt="Photo de la sortie"></button>`).join(''));
}
async function importerGpx(f) {
  if (!f) return;
  try { const g = lireGpx(await f.text()), m = mesurer(g.trace), s = await creer({ titre: g.nom || f.name.replace(/\.gpx$/i, ''), jour: jourLocal(m.debut ? new Date(m.debut) : new Date(f.lastModified || Date.now())), trace: g.trace }); location.hash = '#sortie-' + s.id; annoncer('Trace importée'); }
  catch (e) { annoncer(e.message); }
}

// ---------- Une sortie ----------
let mini, placer = null;
const profil = trace => { const z = trace.map(p => p[2]); if (z.filter(Number.isFinite).length < 10) return ''; const pas = Math.ceil(z.length / 150), l = z.filter((v, i) => i % pas === 0 && v !== null), a = Math.min(...l), b = Math.max(...l, a + 50), pts = l.map((v, i) => `${(i / (l.length - 1) * 340).toFixed(1)},${(72 - (v - a) / (b - a) * 62).toFixed(1)}`); return `<svg class="profil" viewBox="0 0 340 90" role="img" aria-label="Profil d’altitude"><path d="M0,76 L${pts.join(' L')} L340,76Z"/><polyline points="${pts.join(' ')}"/><text x="0" y="88">${metres(a)} au plus bas</text><text x="340" y="88" text-anchor="end">${metres(b)} au plus haut</text></svg>`; };
export async function pageSortie(page, id) {
  const s = sorties.find(x => x.id === id); if (!s) { location.hash = '#carnet'; return; }
  const m = s.mesures;
  if (mini) { mini.m.remove(); mini = null; }
  placer = null;
  page.innerHTML = `<header class="tete-page"><a class="rond" href="#carnet" aria-label="Retour au carnet">${icone('retour')}</a><button type="button" class="rond" data-partager aria-label="Partager la trace">${icone('partage')}</button></header>
  <input id="s-titre" class="titre-libre" value="${esc(s.titre)}" aria-label="Titre de la sortie" autocomplete="off"><div class="date-lieu"><input type="date" id="s-jour" value="${s.jour}" aria-label="Date"><span id="s-lieu">${esc(s.lieu)}</span></div>
  <div class="mini-carte" id="mini-carte"></div><p class="placer" id="placer" hidden>Toucher la carte à l’endroit de la trouvaille</p>
  ${m && m.distance ? `<ul class="mesures"><li><b>${km(m.distance)}</b><span>distance</span></li>${m.montee ? `<li><b>${nb(m.montee)} m</b><span>de montée</span></li>` : ''}${m.duree ? `<li><b>${duree(m.duree / 6e4)}</b><span>dehors</span></li>` : ''}</ul>${profil(s.trace)}` : ''}
  <h2>Trouvailles</h2><ul class="trouvailles" id="s-trouvailles">${listeTrouvailles(s)}</ul>
  <form id="f-trouvaille" class="ajout"><select id="t-espece" aria-label="Espèce trouvée">${ESPECES.map(e => `<option value="${e.id}">${e.nom}</option>`).join('')}</select><input id="t-quantite" placeholder="Combien ?" aria-label="Quantité" autocomplete="off"><button class="bouton plein">Ajouter</button></form>
  <h2>Météo</h2><div id="s-meteo">${texteMeteo(s)}</div>
  <h2>Photos</h2><div class="album" id="s-album"><label class="ajout-photo">${icone('photo')}<span>Ajouter</span><input type="file" id="s-photos" accept="image/*" multiple hidden></label></div>
  <h2>Commentaires</h2><textarea id="s-note" rows="5" placeholder="Ambiance, état du sol, ce qu’il faudra vérifier la prochaine fois…">${esc(s.note)}</textarea>
  <button type="button" class="lien danger" data-supprimer>Supprimer cette sortie</button>`;
  const garder = () => ecrire('sorties', s), majTrouvailles = () => { if ($('#s-trouvailles')) $('#s-trouvailles').innerHTML = listeTrouvailles(s); mini?.majReperes(); return garder(); };
  mini = carteSortie($('#mini-carte', page), s, async (lat, lon) => {
    if (placer === null) return;
    Object.assign(s.trouvailles[placer], { lat, lon }); placer = null; $('#placer').hidden = true;
    const premiere = s.lat === null; if (premiere) { s.lat = lat; s.lon = lon; }
    await majTrouvailles(); if (premiere) completer(s);
  });
  montrerAlbum(id);
  $('#s-titre').onchange = e => { s.titre = e.target.value.trim() || 'Sortie'; garder(); };
  $('#s-note').oninput = e => { s.note = e.target.value; clearTimeout(attenteNote); attenteNote = setTimeout(garder, 400); };
  $('#s-jour').onchange = e => { if (!e.target.value) return; s.jour = e.target.value; s.meteo = null; sorties.sort((a, b) => b.jour.localeCompare(a.jour)); $('#s-meteo').innerHTML = texteMeteo(s); garder(); completer(s); };
  $('#s-photos').onchange = async e => {
    for (const f of [...e.target.files]) try { const { grande, mini: petite } = await reduire(f); await garderPhoto({ id: Base.nouvelId(), sortie: id, grande, mini: petite }); await montrerAlbum(id); } catch { annoncer('Une photo n’a pas pu être lue'); }
    e.target.value = '';
  };
  $('#f-trouvaille').onsubmit = e => { e.preventDefault(); s.trouvailles.push({ espece: $('#t-espece').value, quantite: $('#t-quantite').value.trim(), lat: null, lon: null }); $('#t-quantite').value = ''; majTrouvailles(); };
  page.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('placer' in d) { placer = +d.placer; $('#placer').hidden = false; $('#mini-carte').scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    else if ('enlever' in d) { const i = +d.enlever, [t] = s.trouvailles.splice(i, 1); placer = null; $('#placer').hidden = true; majTrouvailles(); annoncer('Trouvaille enlevée', { nom: 'Annuler', faire: () => { s.trouvailles.splice(i, 0, t); majTrouvailles(); } }); }
    else if ('meteo' in d) { b.textContent = 'Recherche…'; completer(s, true); }
    else if (d.photo) voirPhoto(await Base.lire('photos', d.photo), id);
    else if ('partager' in d) { if (s.trace.length > 1) partager(`${nomFichier(s.titre)}.gpx`, ecrireGpx({ titre: s.titre, trace: s.trace, reperes: s.trouvailles.filter(t => t.lat).map(t => ({ lat: t.lat, lon: t.lon, nom: parId[t.espece].nom })) }), 'application/gpx+xml', `${s.titre}, ${dateLongue(s.jour)}`); else annoncer('Pas de trace à partager pour cette sortie'); }
    else if ('supprimer' in d) { if (d.sur) { clearTimeout(attenteNote); await Base.effacerSortie(id); sorties = sorties.filter(x => x.id !== id); montrerSorties(sorties); location.hash = '#carnet'; annoncer('Sortie supprimée'); } else { d.sur = 1; b.textContent = 'Toucher encore pour supprimer la sortie et ses photos'; } }
  };
}
let attenteNote;
const nomFichier = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'sortie';
async function reduire(f) {
  const im = await createImageBitmap(f, { imageOrientation: 'from-image' }).catch(() => createImageBitmap(f)), vers = (max, q) => new Promise((ok, non) => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); c.toBlob(b => b ? ok(b) : non(new Error('photo')), 'image/jpeg', q); });
  return { grande: await vers(1800, .84), mini: await vers(360, .8) };
}
function voirPhoto(p, id) {
  if (!p) return;
  const d = document.createElement('dialog'); d.className = 'visionneuse'; const grande = URL.createObjectURL(enBlob(p.grande)); d.innerHTML = `<img src="${grande}" alt="Photo de la sortie"><div class="rangee"><button type="button" class="bouton" data-f>Fermer</button><button type="button" class="bouton" data-s>${icone('corbeille')}Supprimer</button></div>`;
  document.body.append(d); d.showModal(); d.onclose = () => { d.remove(); URL.revokeObjectURL(grande); }; d.onclick = async e => { if (e.target.closest('[data-s]')) { await Base.effacer('photos', p.id); d.close(); montrerAlbum(id); annoncer('Photo supprimée', { nom: 'Annuler', faire: async () => { await garderPhoto(p); montrerAlbum(id); } }); } else if (e.target === d || e.target.closest('[data-f]')) d.close(); };
}
export function quitterSortie() { if (mini) { mini.m.remove(); mini = null; } placer = null; oublierAdresses(); }

// ---------- Sauvegarde ----------
const versTexte = b => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
async function exporterCarnet() {
  // Morceau par morceau : un carnet plein de photos ne tient pas toujours en une seule chaîne sur un téléphone.
  const l = [`{"app":"sous-bois","version":1,"coins":${JSON.stringify(coins)},"sorties":${JSON.stringify(sorties)},"photos":[`]; let i = 0;
  for (const p of await Base.tout('photos')) l.push((i++ ? ',' : '') + JSON.stringify({ id: p.id, sortie: p.sortie, grande: await versTexte(enBlob(p.grande)), mini: await versTexte(enBlob(p.mini)) }));
  partager(`carnet-sous-bois-${jourLocal()}.json`, new Blob([...l, ']}'], { type: 'application/json' }), 'application/json', 'Carnet Sous-bois');
}
async function importerCarnet(f, page) {
  if (!f) return;
  try {
    const j = JSON.parse(await f.text()); if (j.app !== 'sous-bois') throw 0;
    const bon = o => o && typeof o.id === 'string';
    for (const c of (j.coins || []).filter(bon)) await Base.ecrire('coins', c);
    for (const s of (j.sorties || []).filter(bon)) await Base.ecrire('sorties', { trace: [], trouvailles: [], ...s, trouvailles: (s.trouvailles || []).filter(t => parId[t.espece]) });
    for (const p of (j.photos || []).filter(bon)) await garderPhoto({ id: p.id, sortie: p.sortie, grande: await (await fetch(p.grande)).blob(), mini: await (await fetch(p.mini)).blob() });
    await chargerCarnet(); pageCarnet(page); annoncer(`Carnet importé : ${pluriel((j.sorties || []).length, 'sortie')}, ${pluriel((j.coins || []).length, 'coin')}`);
  } catch { annoncer('Ce fichier n’est pas un carnet Sous-bois'); }
}

// ---------- Sortie en direct ----------
export let suivi = null;
let guet, ecran, tic;
async function garderEcran() { try { ecran = await navigator.wakeLock?.request('screen'); } catch { /* refusé, tant pis */ } }
document.addEventListener('visibilitychange', () => { if (!suivi) return; if (document.visibilityState === 'visible') garderEcran(); else Base.ecrire('divers', suivi).catch(() => {}); });
export function demarrer() {
  if (!navigator.geolocation) return annoncer('Ce téléphone ne donne pas sa position.');
  reprendre({ id: 'sortie-en-cours', debut: Date.now(), trace: [], trouvailles: [] }); Base.proteger();
  annoncer('Laisser Sous-bois à l’écran : la trace s’interrompt quand le téléphone se verrouille', null, 7000);
}
function reprendre(s) {
  suivi = s; garderEcran(); barre(); clearInterval(tic); tic = setInterval(barre, 5000);
  if (s.trace.length) tracer(s.trace);
  guet = navigator.geolocation.watchPosition(p => {
    const c = p.coords; montrerMoi(c.latitude, c.longitude, c.accuracy);
    if (c.accuracy > 40) return;
    const d = suivi.trace[suivi.trace.length - 1], pt = [c.latitude, c.longitude, c.altitude ?? null, p.timestamp];
    if (d && distance(d, pt) < Math.max(5, c.accuracy * .4)) return;
    suivi.trace.push(pt); if (suivi.trace.length === 1) carte.setView([pt[0], pt[1]], Math.max(16, carte.getZoom()));
    tracer(suivi.trace); barre(); if (suivi.trace.length % 5 === 1) Base.ecrire('divers', suivi).catch(() => {});
  }, e => { if (e.code !== 1) return annoncer('GPS perdu, la trace reprendra dès que possible'); arreter(); annoncer('Position refusée. Autoriser la localisation pour ce site dans les réglages du navigateur.'); }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 30000 });
}
function barre() {
  const b = $('#en-cours'); b.hidden = !suivi; document.body.classList.toggle('en-sortie', !!suivi); if (!suivi) return;
  const m = mesurer(suivi.trace), a = suivi.trace[0], z = suivi.trace[suivi.trace.length - 1], loin = a && z ? distance(z, a) : 0;
  b.innerHTML = `<div><b>${duree((Date.now() - suivi.debut) / 6e4)}, ${km(m.distance)}</b><small>${!a ? 'Recherche du GPS…' : loin > 60 ? `Départ à ${km(loin)}, direction ${direction(cap(z, a))}` : 'Au point de départ'}</small></div><button type="button" class="bouton plein" data-trouve>${icone('plus')}Trouvaille</button><button type="button" class="rond" data-terminer aria-label="Terminer la sortie">${icone('stop')}</button>`;
}
export function choixTrouvaille() {
  return `<h2>Trouvé ici</h2><ul class="choix">${ESPECES.map(e => `<li><button type="button" data-trouvaille="${e.id}"><span class="vignette teinte-${e.teinte}">${dessin(e.id, e.nom)}</span><b>${e.nom}</b></button></li>`).join('')}</ul>`;
}
export async function noterTrouvaille(id) {
  const z = suivi.trace[suivi.trace.length - 1]; suivi.trouvailles.push({ espece: id, quantite: '', lat: z?.[0] ?? null, lon: z?.[1] ?? null }); if (!await ecrire('divers', suivi)) return;
  annoncer(`${parId[id].nom} noté${accord(parId[id].nom)}${z ? ' à cet endroit' : ''}`);
}
async function arreter() { navigator.geolocation.clearWatch(guet); clearInterval(tic); ecran?.release?.().catch?.(() => {}); const s = suivi; suivi = null; barre(); finirTrace(); await Base.effacer('divers', 'sortie-en-cours').catch(() => {}); return s; }
export async function terminer() {
  if (!suivi) return; const s = await arreter();
  if (s.trace.length < 2 && !s.trouvailles.length) return annoncer('Sortie trop courte, rien n’a été gardé');
  const n = await creer({ titre: 'Nouvelle sortie', jour: jourLocal(new Date(s.debut)), trace: s.trace, trouvailles: s.trouvailles }); location.hash = '#sortie-' + n.id;
}
