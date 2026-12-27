// Page « Contrôle » : essaie chaque service depuis ce téléphone et mesure la vitesse. Chargée seulement à la demande.

import { ESPECES, parId } from './especes.js';
import { PEUPLEMENTS, ROCHES, SEUIL_CORRECT, nomPeuplement, noterLieu, moisUtile, relief as calculerRelief } from './biotope.js';
import { noterTuile } from './zones.js';
import { wmts, URL_PLAN } from './sources.js';
import * as S from './sources.js';
import * as Base from './base.js';
import { $, esc, icone, signe, nb, metres, pluriel, minus, majuscule, lesCopains, jourLocal, annoncer } from './outils.js';

const LIEU = [45.3415, 5.8152]; // Saint-Pierre-de-Chartreuse
async function image(modele) {
  const p = S.position(...LIEU, 14), r = await fetch(modele.replace('{z}', 14).replace('{x}', p.x).replace('{y}', p.y), { signal: AbortSignal.timeout?.(12000), cache: 'no-store' });
  if (!r.ok) throw new Error('réponse ' + r.status);
  const b = await createImageBitmap(await r.blob()); if (b.width !== 256) throw new Error('image inattendue'); return 'image reçue';
}
const attendu = (vrai, texte) => { if (!vrai) throw new Error('résultat inattendu : ' + texte); return texte; };
const ESSAIS = [
  ['Plan IGN', () => image(URL_PLAN)],
  ['IGN 1/25 000', () => image(wmts('GEOGRAPHICALGRIDSYSTEMS.MAPS', 'image/jpeg', true))],
  ['Photo aérienne', () => image(wmts('ORTHOIMAGERY.ORTHOPHOTOS', 'image/jpeg'))],
  ['Altitude', async () => { const r = await S.lireRelief(...LIEU); return attendu(r.altitude > 750 && r.altitude < 1150, metres(r.altitude)); }],
  ['Forêt', async () => { const f = await S.lireForet(...LIEU), p = S.position(...LIEU, 14), t = await S.tuileForet(14, p.x, p.y); return attendu(new Set(t).size > 3, `${nomPeuplement(f.peuplement)} ici, ${new Set(t).size - 1} types autour`); }],
  ['Sous-sol', async () => { const c = await S.lireRoche(...LIEU); return attendu(c === 'calcaire', ROCHES.find(r => r.cle === c).nom); }],
  ['Météo', async () => { const m = await S.lireMeteo(...LIEU, 900); return attendu(m.t.length === 42 && m.t.slice(0, 33).every(t => t > -35 && t < 40), `${m.t.length} jours`); }],
  ['Commune', async () => { const c = await S.lireCommune(...LIEU); return attendu(/Chartreuse/.test(c?.nom), c?.nom || 'aucune'); }],
  ['Recherche', async () => { const l = await S.chercherLieu('Col de Porte', ...LIEU); return attendu(l.length, l[0]?.nom); }],
  ['Signalements', async () => { const d = new Date(); d.setFullYear(d.getFullYear() - 1); const r = await S.lireSignalements({ lat: 45.19, lon: 5.72, rayon: 50, depuis: jourLocal(d) }); return attendu(r.liste.length, `${nb(r.total)} en un an`); }],
  ['Relevés GBIF', async () => { const d = await S.lireDejaTrouves(...LIEU); return `${nb(Object.values(d).reduce((a, b) => a + b, 0))} à 5 km`; }],
  ['Photos', async () => { const l = await S.lirePhotos(parId['cepe-bordeaux']); return attendu(l.length, `${l.length} photos de cèpes`); }],
  ['Carnet', async () => { await Base.ecrire('divers', { id: 'controle', v: 42 }); const o = await Base.lire('divers', 'controle'); await Base.effacer('divers', 'controle'); return attendu(o?.v === 42, 'écriture et relecture'); }],
  ['Hors ligne', async () => { if (!('serviceWorker' in navigator)) throw new Error('non géré par ce navigateur'); const v = (await caches.keys()).find(k => k.startsWith('sous-bois-v')); if (!v || !(await navigator.serviceWorker.getRegistration())?.active) throw new Error('pas encore installé, rouvrir l’app'); return v.replace('sous-bois-', 'version '); }],
  ['Calcul des zones', async () => {
    const p = S.position(...LIEU, 14), [foret, relief, roches] = await Promise.all([S.tuileForet(14, p.x, p.y), S.tuileRelief(14, p.x, p.y), S.tuileRoche(11, p.x >> 3, p.y >> 3)]), un = { k: 1, ox: 0, oy: 0 }, pg = { k: 1 / 8, ox: (p.x % 8) * 32, oy: (p.y % 8) * 32 }, durees = [];
    for (const espece of ESPECES) { const t = performance.now(); noterTuile({ foret, relief, roches, pf: un, pr: un, pg, espece, mois: 9, metres: 6.7 }); durees.push(performance.now() - t); await new Promise(r => setTimeout(r)); }
    durees.sort((a, b) => a - b); return `${nb(durees[7])} ms par carreau, ${nb(durees[13])} au pire`;
  }]
];

// ---------- La carte dit-elle vrai ? ----------
/** Note d'un point lue sur les mêmes tuiles que la carte, au zoom 14. */
async function noteEn(espece, lat, lon, mois) {
  const N = 256, p = S.position(lat, lon, 14), g = S.position(lat, lon, 11), [f, r, ro] = await Promise.all([S.tuileForet(14, p.x, p.y), S.tuileRelief(14, p.x, p.y), S.tuileRoche(11, g.x, g.y)]);
  const borne = v => Math.min(254, Math.max(1, v)), x = borne(p.i % N), y = borne(Math.floor(p.i / N)), i = y * N + x, pas = 40075016.68 * Math.cos(lat * Math.PI / 180) / 2 ** 14 / N, d = Math.round(40 / pas);
  const a = (dx, dy) => f[Math.min(255, Math.max(0, y + dy)) * N + Math.min(255, Math.max(0, x + dx))], { pente, exposition } = calculerRelief(r[i - N], r[i + N], r[i + 1], r[i - 1], pas);
  return noterLieu(espece, { altitude: r[i], pente, exposition, peuplement: PEUPLEMENTS[f[i]].cle, lisiere: !f[i] && !!(a(d, 0) || a(-d, 0) || a(0, d) || a(0, -d)), roche: ROCHES[ro[g.i]].cle }, mois).total;
}
/** Compare chaque vraie trouvaille à trois points tirés au hasard entre 500 m et 3 km autour. */
export async function comparer(avance = () => {}) {
  const l = (await S.lireTrouvailles(45.19, 5.72, 100)).sort((a, b) => a.lat - b.lat || a.lon - b.lon), par = {}; let fait = 0;
  const file = [...l], un = async r => {
    const e = parId[r.espece], mois = moisUtile(e, +r.jour.slice(5, 7) - 1); let g = r.id % 2147483647; const hasard = () => (g = g * 48271 % 2147483647) / 2147483647;
    const vrai = await noteEn(e, r.lat, r.lon, mois), autres = [];
    for (let k = 0; k < 3; k++) { const m = 500 + 2500 * hasard(), c = 2 * Math.PI * hasard(); autres.push(await noteEn(e, r.lat + m * Math.cos(c) / 111195, r.lon + m * Math.sin(c) / 111195 / Math.cos(r.lat * Math.PI / 180), mois)); }
    const s = par[e.id] ??= { n: 0, orange: 0, voisins: 0, gagne: 0 }; s.n++; s.orange += vrai >= SEUIL_CORRECT; for (const v of autres) { s.voisins += (v >= SEUIL_CORRECT) / 3; s.gagne += (vrai > v ? 1 : vrai === v ? .5 : 0) / 3; }
  };
  await Promise.all(Array.from({ length: 5 }, async () => { while (file.length) { const r = file.shift(); await un(r).catch(() => {}); avance(++fait, l.length); } }));
  const t = Object.values(par).reduce((s, v) => { for (const k in v) s[k] = (s[k] || 0) + v[k]; return s; }, {});
  return { total: t, par };
}

/** Une proportion se lit mieux en « 7 fois sur 10 » qu'en pourcentage. */
const dix = k => `<div class="dix" role="img" aria-label="${k} sur 10">${Array.from({ length: 10 }, (_, i) => `<i${i < k ? ' class="plein"' : ''}></i>`).join('')}</div>`;
const carte = (e, petit, mot, texte) => `<div class="reponse" data-e="${e}">${signe(e)}<div><small>${petit}</small><p class="mot">${mot}</p>${texte}</div></div>`;
const surDix = v => Math.round(v.gagne / v.n * 10);

export async function pageControle(page) {
  page.innerHTML = `<header class="tete-page"><h1>Contrôle</h1><a class="rond" href="#infos" aria-label="Retour">${icone('croix')}</a></header>
  <h2>L’app marche-t-elle bien ici ?</h2><div id="bilan">${carte('attente', `${ESSAIS.length} essais depuis ce téléphone`, 'Un instant…', '<p>Cartes, météo, trouvailles, carnet.</p>')}</div>
  <h2>La carte dit-elle vrai ?</h2><div id="verite"><p>L’app compare sa carte à de vraies trouvailles autour de Grenoble. Une minute environ, 5 Mo.</p><div class="rangee"><button type="button" class="bouton plein" data-comparer>Vérifier</button></div></div>
  <details class="plus"><summary>Le détail des essais</summary><ul class="controle">${ESSAIS.map(([n], i) => `<li id="essai-${i}"><b>${n}</b><span class="doux">En attente</span></li>`).join('')}</ul></details>
  <div class="rangee"><button type="button" class="bouton" data-copier disabled>Copier le résultat</button><button type="button" class="bouton" data-encore>Recommencer</button></div>`;
  const lignes = []; let rates = [];
  page.onclick = async e => {
    if (e.target.closest('[data-encore]')) pageControle(page);
    else if (e.target.closest('[data-comparer]')) {
      const zone = $('#verite', page); zone.innerHTML = carte('attente', 'Vraies trouvailles', 'Un instant…', '<p id="avance">Lecture des trouvailles.</p>');
      try {
        const { total: t, par } = await comparer((i, n) => { const a = $('#avance', page); if (a) a.textContent = `${nb(i)} sur ${nb(n)}`; }); if (!t.n) throw new Error('aucune trouvaille lue');
        const especes = Object.entries(par).sort((a, b) => b[1].n - a[1].n), sures = especes.filter(([, v]) => v.n >= 20), rares = especes.filter(([, v]) => v.n < 20).map(([id]) => minus(parId[id].nom)), k = surDix(t), etat = v => v >= 7 ? 'oui' : v === 6 ? 'moyen' : 'non';
        // Avec trop peu de trouvailles, le hasard pèse plus que la carte : on ne juge pas.
        zone.innerHTML = t.n < 30 ? carte('inconnu', 'Vraies trouvailles', 'Trop peu', `<p>${pluriel(t.n, 'trouvaille')} seulement : il en faut au moins 30 pour juger.</p>`)
          : `${carte(etat(k), `${nb(t.n)} trouvailles près de Grenoble`, `${k} fois sur 10`, `${dix(k)}<p>La carte a choisi le vrai coin plutôt qu’un coin d’à côté. Au hasard : 5 fois sur 10.</p>`)}
          <p class="suite">${k >= 7 ? 'La carte aide vraiment.' : k === 6 ? 'La carte aide un peu.' : 'La carte n’aide pas encore : ses réglages sont à revoir.'}</p>
          ${sures.length ? `<details class="plus"><summary>Champignon par champignon</summary><ul class="raisons">${sures.map(([id, v]) => `<li>${signe(etat(surDix(v)))}<b>${parId[id].nom}</b><span>${surDix(v)} sur 10</span></li>`).join('')}</ul>${rares.length ? `<p class="note">Trop peu de trouvailles pour juger : ${esc(lesCopains(rares))}.</p>` : ''}</details>` : ''}`;
        const pc = v => `${nb(v * 100)} %`;
        lignes.push('', `Carte et vraies trouvailles : ${nb(t.n)} trouvailles, ${pc(t.gagne / t.n)} de duels gagnés, ${pc(t.orange / t.n)} en zone orange contre ${pc(t.voisins / t.n)} à côté`, ...especes.map(([id, v]) => `${parId[id].nom} : ${v.n}, ${pc(v.gagne / v.n)}, ${pc(v.orange / v.n)} contre ${pc(v.voisins / v.n)}`));
      } catch (x) { zone.innerHTML = `<p>Vérification impossible : ${esc(x.message)}.</p><div class="rangee"><button type="button" class="bouton" data-comparer>Réessayer</button></div>`; }
    }
    else if (e.target.closest('[data-copier]')) { const t = `Contrôle Sous-bois, ${jourLocal()}\n${navigator.userAgent}\n${innerWidth} x ${innerHeight}, écran ${devicePixelRatio}\n${lignes.join('\n')}`; try { await navigator.clipboard.writeText(t); annoncer('Résultat copié'); } catch { annoncer('Copie refusée : faire une capture d’écran'); } }
  };
  for (const [i, [nom, faire]] of ESSAIS.entries()) {
    const li = $('#essai-' + i, page); if (!li) return;
    const t = performance.now(); let texte, ok = true;
    try { texte = await faire(); } catch (e) { ok = false; texte = e.name === 'TimeoutError' ? 'pas de réponse' : e.message; rates.push([nom, texte]); }
    const ms = Math.round(performance.now() - t); lignes.push(`${ok ? 'OK' : 'RATÉ'} ${nom} : ${texte} (${ms} ms)`);
    if (!li.isConnected) return;
    li.dataset.ok = ok; $('span', li).innerHTML = `${esc(texte)}<small>${nb(ms)} ms</small>`;
  }
  $('#bilan', page).innerHTML = rates.length ? carte('moyen', `${ESSAIS.length} essais depuis ce téléphone`, pluriel(rates.length, 'souci'), rates.length < 4 ? rates.map(([n, t]) => `<p>${esc(n)} : ${esc(t)}.</p>`).join('') : `<p>${esc(majuscule(lesCopains(rates.map(([n]) => minus(n)))))}.</p>`) : carte('oui', `${ESSAIS.length} essais depuis ce téléphone`, 'Tout marche', '<p>Cartes, météo, trouvailles et carnet répondent.</p>');
  $('[data-copier]', page).disabled = false;
}
