// Pages « Espèces » et « Fiche ».

import { ESPECES, parId, REFERENCES, RELU } from './especes.js';
import { dessin } from './dessins.js';
import * as B from './biotope.js';
import { lireEtages, lirePhotos } from './sources.js';
import { $, esc, icone, signe, nb, dec, metres, majuscule, minus, etat } from './outils.js';

const L = 'JFMAMJJASOND';
/** Les douze mois, d'un coup d'œil : les meilleurs, les bons, les autres. Les mêmes que dans la phrase au-dessus. */
export const calendrier = (e, mois = new Date().getMonth()) => `<span class="calendrier" role="img" aria-label="${B.phraseSaison(e)}">${e.saison.map((s, i) => `<i data-s="${Math.max(0, s - 1)}"${i === mois ? ' class="ici"' : ''}>${L[i]}</i>`).join('')}</span>`;

/** Où en est chaque espèce autour de la zone de veille, à quelle altitude chercher, et sinon ce qui manque. */
export async function etatDuMoment() {
  const { lat, lon } = etat.veille, etages = await lireEtages(lat, lon), res = {};
  for (const e of ESPECES) {
    const n = etages.map(s => ({ z: s.altitude, a: B.trapeze(s.altitude, e.alt), m: B.noterMoment(e, s, s.aujourdhui) })).filter(o => o.a >= .5).map(o => ({ ...o, rang: B.verdictMoment(o.m).rang, v: o.m.total * o.a }));
    const top = n.reduce((a, b) => b.rang > a.rang || (b.rang === a.rang && b.v > a.v) ? b : a), bons = n.filter(o => o.rang === top.rang).map(o => o.z);
    res[e.id] = { rang: top.rang, bas: bons[0], haut: bons[bons.length - 1], v: top.v, souci: B.defautsMoment(e, top.m) };
  }
  return res;
}
/** Où en est l'espèce : [état, texte court]. m vient de la météo ; sans elle, on s'en tient à la saison. */
function situation(e, m) {
  const s = B.saisonDuJour(e);
  if (s.etat === 'non') return ['attendre', majuscule(s.dire)];
  if (!m) return [s.etat, majuscule(s.dire)];
  if (m.rang === 3) return ['oui', `${m.bas === m.haut ? `Vers ${metres(m.bas)}` : `Entre ${nb(m.bas)} et ${metres(m.haut)}`} d’altitude`];
  return [m.rang === 2 ? 'moyen' : 'attendre', majuscule(m.souci.dire[0])];
}
const GROUPES = [['oui', 'C’est le moment'], ['moyen', 'À tenter'], ['attendre', 'Pas maintenant']];
export function pageEspeces(page) {
  const attente = e => B.saisonDuJour(e).attente, rendre = m => {
    const l = ESPECES.map(e => ({ e, s: situation(e, m?.[e.id]), v: m?.[e.id].v || 0 }));
    return `<header class="tete-page"><h1>Espèces</h1><a class="rond" href="#infos" aria-label="Sécurité, règles et sources">${icone('info')}</a></header>
    ${GROUPES.map(([cle, nom]) => { const g = l.filter(o => o.s[0] === cle).sort((a, b) => attente(a.e) - attente(b.e) || b.v - a.v); return g.length ? `<h2 class="groupe-etat">${signe(cle)}${m || cle === 'attendre' ? nom : cle === 'oui' ? 'En saison' : 'Peut-être'}</h2><ul class="especes">${g.map(({ e, s }) => `<li><a href="#fiche-${e.id}"><span class="vignette teinte-${e.teinte}">${dessin(e.id, e.nom)}</span><span class="txt"><b class="nom">${e.nom}</b><small>${s[1]}</small></span>${icone('droite')}</a></li>`).join('')}</ul>` : ''; }).join('')}
    <p class="note">${m ? `D’après la saison et la météo des dernières semaines autour de ${esc(etat.veille.nom)}.` : 'Lecture de la météo…'}</p>`;
  };
  page.innerHTML = rendre(null);
  etatDuMoment().then(m => { if (location.hash === '#especes') { const y = page.scrollTop; page.innerHTML = rendre(m); page.scrollTop = y; } }, () => { const n = $('.note', page); if (n && location.hash === '#especes') n.textContent = 'La météo ne répond pas : seule la saison est prise en compte.'; });
}

const NIVEAU = { mortel: 'Mortel', toxique: 'Toxique', 'à éviter': 'À éviter', immangeable: 'Immangeable', 'sans danger': 'Sans danger' };
const essentiel = (ic, nom, texte) => `<div><dt>${icone(ic)}${nom}</dt><dd>${texte}</dd></div>`;
export function pageFiche(page, id) {
  const e = parId[id]; if (!e) { location.hash = '#especes'; return; }
  const m = e.meteo, max = Math.max(...e.mois), enListe = l => esc(l.map((c, i) => i ? c[0].toLowerCase() + c.slice(1) : c).join(', ')), dire = ([cle, t]) => `${signe(cle)}<span>${cle === 'oui' ? 'C’est le moment' : cle === 'moyen' ? 'À tenter' : 'Pas maintenant'} : ${minus(t)}</span>`;
  page.innerHTML = `<div class="une teinte-${e.teinte}"><a class="rond verre" href="#especes" aria-label="Retour aux espèces">${icone('retour')}</a><div class="grand">${dessin(e.id, e.nom)}</div></div>
  <div class="fiche"><h1>${e.nom}</h1><p class="latin">${e.latin}</p><p class="situation" id="situation">${dire(situation(e, null))}</p><p class="chapo">${esc(e.resume)}</p>
  ${e.danger ? `<p class="alerte">${icone('danger')}<span>${esc(e.danger)}</span></p>` : ''}
  <button type="button" class="bouton plein" data-chercher="${e.id}">${icone('carte')}Voir où chercher</button>
  <h2>L’essentiel</h2><dl class="essentiel">
  ${essentiel('saison', 'Quand', B.phraseSaison(e) + calendrier(e))}
  ${essentiel('arbres', 'Arbres copains', enListe(e.copains))}
  ${essentiel('altitude', 'Altitude', `De ${nb(e.alt[1])} à ${metres(e.alt[2])}`)}
  ${essentiel('pluie', 'Météo qui le fait pousser'.replace('le', /^(Cèpe|Pied)/.test(e.nom) ? 'le' : 'la'), m ? `De bonnes pluies, au moins ${nb(B.besoins(e).pluie)} mm en 4 semaines, et ${nb(B.besoins(e).min)} à ${nb(B.besoins(e).max)} °C en moyenne` : esc(e.pluie))}
  ${essentiel('sol', 'Terrain', esc(e.terrain))}
  ${essentiel('soleil', 'Exposition', esc(e.expo))}
  ${essentiel('especes', 'Plantes du même milieu', enListe(e.plantes))}</dl>
  ${e.voisin ? `<p class="encart">${esc(e.voisin)}</p>` : ''}${e.regle ? `<p class="encart">${esc(e.regle)}</p>` : ''}
  <h2>À ne pas confondre</h2><ul class="confusions">${e.confusions.map(c => `<li data-niveau="${c.niveau}"><span class="niveau">${NIVEAU[c.niveau]}</span><b>${esc(c.nom)}</b> <em>${esc(c.latin)}</em><p>${esc(c.signe)}</p></li>`).join('')}</ul>
  <p class="alerte">${icone('danger')}<span>D’autres confusions sont possibles, et cette fiche ne suffit pas pour décider de manger un champignon. Au moindre doute, le montrer à un pharmacien ou à une association de mycologie. <a href="#infos">Conseils et numéros d’urgence</a></span></p>
  <h2>${/^(Cèpe|Pied)/.test(e.nom) ? 'Le' : 'La'} reconnaître</h2><dl class="aspect">${e.description.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
  <div class="photos" id="photos"></div>
  <details class="plus"><summary>Chiffres et sources</summary>
  <h4>Trouvailles par mois, ${e.ou}</h4><div class="histo" role="img" aria-label="Part des trouvailles par mois">${e.mois.map((v, i) => `<i><b style="height:${v / max * 100}%"${v === max ? ' data-pic' : ''}></b><span>${L[i]}</span></i>`).join('')}</div>
  <dl><div><dt>Trouvailles étudiées</dt><dd>${nb(e.nb)}${e.nb < 60 ? ', c’est peu' : ''}</dd></div>${e.local ? `<div><dt>Altitude du milieu, à moins de 100 km de Grenoble</dt><dd>${metres(e.local.med)}, sur ${nb(e.local.nb)} trouvailles précises</dd></div>` : ''}${m ? `<div><dt>Pluie des 26 jours d’avant</dt><dd>plus de ${nb(m.p[1])} mm, trois fois sur quatre</dd></div><div><dt>Température des 20 jours d’avant</dt><dd>${dec(m.t[1])} à ${dec(m.t[2])} °C, une fois sur deux</dd></div><div><dt>Mesuré avant</dt><dd>${nb(m.nb)} trouvailles vérifiées en France</dd></div>` : ''}</dl>
  ${e.doute ? `<p class="encart"><b>À confirmer.</b> ${esc(e.doute)}</p>` : ''}
  <h4>Sources</h4><ul class="sources">${e.refs.map(r => { const [quoi, nom, lien] = REFERENCES[r]; return `<li>${quoi} : <a href="${lien}" target="_blank" rel="noopener">${esc(nom)}</a></li>`; }).join('')}<li>Mois : GBIF${e.local ? '. Altitudes : iNaturalist' : ''}${m ? '. Météo : iNaturalist et Open-Meteo' : ''}</li></ul>
  <p class="note">Relu le ${RELU}. Les plantes sont déduites du type de sol : elles disent que le terrain convient, pas que le champignon est là. Tailles et couleurs viennent de la connaissance courante.</p></details></div>`;
  etatDuMoment().then(t => { const p = $('#situation', page); if (p && location.hash === '#fiche-' + id) p.innerHTML = dire(situation(e, t[id])); }, () => {});
  lirePhotos(e).then(l => { const p = $('#photos', page); if (p && l.length) p.innerHTML = `<div class="bande">${l.map(f => `<a href="${esc(f.lien)}" target="_blank" rel="noopener"><img src="${esc(f.url)}" alt="${esc(e.nom)}, photo iNaturalist" loading="lazy"><small>${esc(f.credit.replace(/, some rights reserved/, ''))}</small></a>`).join('')}</div>`; }, () => {});
}

/** Contenu de la feuille « Que cherches-tu ? ». */
export function choixEspece() {
  const rang = { oui: 0, moyen: 1, non: 2 }, l = ESPECES.map(e => ({ e, s: B.saisonDuJour(e) })).sort((a, b) => rang[a.s.etat] - rang[b.s.etat] || a.s.attente - b.s.attente);
  return `<h2>Chercher quoi ?</h2><ul class="choix">${l.map(({ e, s }) => `<li><button type="button" data-espece="${e.id}"${e.id === etat.espece ? ' aria-current="true"' : ''}><span class="vignette teinte-${e.teinte}">${dessin(e.id, e.nom)}</span><b>${e.nom}</b><small>${majuscule(s.court)}</small></button></li>`).join('')}</ul>`;
}
