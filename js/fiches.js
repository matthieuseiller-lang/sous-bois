// Pages « Espèces » et « Fiche ».

import { ESPECES, parId, REFERENCES, RELU } from './especes.js';
import { dessin } from './dessins.js';
import * as B from './biotope.js';
import { lireEtages, lirePhotos } from './sources.js';
import { $, esc, icone, nb, metres, etat } from './outils.js';

const L = 'JFMAMJJASOND';
export const calendrier = (e, mois = new Date().getMonth()) => `<span class="calendrier" role="img" aria-label="Saison : ${B.MOIS.filter((_, i) => e.saison[i] >= 2).join(', ')}">${e.saison.map((s, i) => `<i data-s="${s}"${i === mois ? ' class="ici"' : ''}><b>${L[i]}</b></i>`).join('')}</span>`;

/** Où en est chaque espèce autour de la zone de veille, et à quelle altitude chercher. */
export async function etatDuMoment() {
  const { lat, lon } = etat.veille, etages = await lireEtages(lat, lon), res = {};
  for (const e of ESPECES) {
    const n = etages.map(s => ({ z: s.altitude, m: B.noterMoment(e, s, s.aujourdhui), a: B.trapeze(s.altitude, e.alt) })).map(o => ({ ...o, v: o.m.total * o.a ** .5 }));
    const top = n.reduce((a, b) => b.v > a.v ? b : a), bons = n.filter(o => o.v >= Math.max(.25, top.v * .75)).map(o => o.z);
    res[e.id] = { ...B.verdictMoment({ ...top.m, total: top.v }), bas: bons[0], haut: bons[bons.length - 1], v: top.v };
  }
  return res;
}
const tranche = m => m && m.rang >= 2 && m.bas ? (m.bas === m.haut ? `, autour de ${metres(m.bas)}` : `, entre ${nb(m.bas)} et ${metres(m.haut)}`) : '';

function ligne(e, m) {
  const mois = new Date().getMonth(), suite = B.prochaineSaison(e, mois);
  const mot = m ? (m.rang === 0 && suite !== null ? `Hors saison, retour en ${B.MOIS[suite]}` : m.mot + tranche(m)) : e.saison[mois] ? 'En saison' : `Hors saison, retour en ${B.MOIS[suite]}`;
  return `<li><a href="#fiche-${e.id}"><span class="vignette teinte-${e.teinte}">${dessin(e.id, e.nom)}</span><span class="txt"><b class="nom">${e.nom}</b><em>${e.latin}</em><small class="moment" data-rang="${m ? m.rang : 0}">${mot}</small>${calendrier(e)}</span></a></li>`;
}
export function pageEspeces(page) {
  const mois = new Date().getMonth(), rendre = m => {
    const ordre = [...ESPECES].sort((a, b) => (m ? m[b.id].v - m[a.id].v : 0) || b.saison[mois] - a.saison[mois] || ((B.prochaineSaison(a, mois) - mois + 12) % 12) - ((B.prochaineSaison(b, mois) - mois + 12) % 12));
    const oui = ordre.filter(e => e.saison[mois] > 0), non = ordre.filter(e => !e.saison[mois]);
    return `<header class="tete-page"><h1>Espèces</h1><a class="rond" href="#infos" aria-label="Sécurité, règles et sources">${icone('info')}</a></header>
    <h2>En ${B.MOIS[mois]} autour de ${esc(etat.veille.nom)}</h2>${oui.length ? `<ul class="especes">${oui.map(e => ligne(e, m?.[e.id])).join('')}</ul>` : '<p>Rien en saison ce mois-ci.</p>'}
    <h2>Plus tard dans l’année</h2><ul class="especes">${non.map(e => ligne(e, null)).join('')}</ul>
    <p class="note">Saisons calées sur les relevés GBIF à moins de 70 km de Grenoble. L’altitude conseillée tient compte de la pluie et des températures des dernières semaines.</p>`;
  };
  page.innerHTML = rendre(null);
  etatDuMoment().then(m => { if (location.hash === '#especes') { const y = page.scrollTop; page.innerHTML = rendre(m); page.scrollTop = y; } }, () => {});
}

const NIVEAU = { mortel: 'Mortel', toxique: 'Toxique', 'à éviter': 'À éviter', immangeable: 'Immangeable', 'sans danger': 'Sans danger' };
export function pageFiche(page, id) {
  const e = parId[id]; if (!e) { location.hash = '#especes'; return; }
  const max = Math.max(...e.mois), pct = z => Math.min(100, z / 24) + '%';
  const m = e.meteo;
  page.innerHTML = `<div class="une teinte-${e.teinte}"><a class="rond verre" href="#especes" aria-label="Retour aux espèces">${icone('retour')}</a><div class="grand">${dessin(e.id, e.nom)}</div></div>
  <div class="fiche"><h1>${e.nom}</h1><p class="latin">${e.latin}</p><p class="chapo">${esc(e.resume)}</p>
  ${e.danger ? `<p class="alerte">${icone('danger')}<span>${esc(e.danger)}</span></p>` : ''}
  <button type="button" class="bouton plein" data-chercher="${e.id}">${icone('carte')}Voir les zones favorables</button>
  <h2>Quand</h2><div class="histo" role="img" aria-label="Part des relevés par mois">${e.mois.map((v, i) => `<i${i === new Date().getMonth() ? ' class="ici"' : ''}><b style="height:${v / max * 100}%" data-s="${e.saison[i]}"></b><span>${L[i]}</span></i>`).join('')}</div>
  <p class="note">Part des relevés par mois, sur ${nb(e.nb)} relevés ${e.ou} (GBIF)${e.nb < 60 ? '. Peu de données : à prendre comme un ordre d’idée' : ''}.</p>
  <h2>Où chercher</h2>
  <dl class="ou"><div><dt>${icone('arbres')}Arbres copains</dt><dd class="puces">${e.copains.map(c => `<span>${esc(c)}</span>`).join('')}</dd></div>
  <div><dt>${icone('especes')}Plantes du même milieu</dt><dd><div class="puces">${e.plantes.map(c => `<span>${esc(c)}</span>`).join('')}</div><p class="note">Elles disent que le sol convient, pas que le champignon est là.</p></dd></div>
  <div><dt>${icone('sol')}Terrain</dt><dd>${esc(e.terrain)}</dd></div><div><dt>${icone('soleil')}Exposition</dt><dd>${esc(e.expo)}</dd></div>
  <div><dt>${icone('altitude')}Altitude</dt><dd><div class="altitudes"><i class="large" style="left:${pct(e.alt[0])};right:calc(100% - ${pct(e.alt[3])})"></i><i class="coeur" style="left:${pct(e.alt[1])};right:calc(100% - ${pct(e.alt[2])})"></i>${e.local ? `<i class="median" style="left:${pct(e.local.med)}"></i>` : ''}</div><div class="echelle"><span>0</span><span>600</span><span>1 200</span><span>1 800</span><span>2 400 m</span></div>
  Surtout entre ${nb(e.alt[1])} et ${metres(e.alt[2])}.${e.local ? ` À moins de 100 km de Grenoble, la moitié des ${nb(e.local.nb)} relevés précis sont au-dessus de ${metres(e.local.med)}.` : ''}</dd></div>
  <div><dt>${icone('pluie')}Météo de pousse</dt><dd>${m ? `Le plus souvent plus de ${nb(m.p[1])} mm de pluie en 26 jours, et ${nb(m.t[1])} à ${nb(m.t[2])} °C de moyenne sur 20 jours. Mesuré avant ${nb(m.nb)} découvertes vérifiées en France.` : esc(e.pluie)}</dd></div></dl>
  ${e.voisin ? `<p class="encart">${esc(e.voisin)}</p>` : ''}${e.regle ? `<p class="encart">${esc(e.regle)}</p>` : ''}
  <h2>Description</h2><dl class="aspect">${e.description.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
  <div class="photos" id="photos"></div>
  <h2>À ne pas confondre</h2><ul class="confusions">${e.confusions.map(c => `<li data-niveau="${c.niveau}"><span class="niveau">${NIVEAU[c.niveau]}</span><b>${esc(c.nom)}</b> <em>${esc(c.latin)}</em><p>${esc(c.signe)}</p></li>`).join('')}</ul>
  <p class="note">D’autres confusions sont possibles : cette liste ne les donne pas toutes.</p>
  <p class="alerte">${icone('danger')}<span>Cette fiche ne suffit pas pour décider de manger un champignon. Au moindre doute, le montrer à un pharmacien ou à une association de mycologie. <a href="#infos">Conseils et numéros d’urgence</a></span></p>
  <h2>D’où viennent ces infos</h2><ul class="sources">${e.refs.map(r => { const [quoi, nom, lien] = REFERENCES[r]; return `<li>${quoi} : <a href="${lien}" target="_blank" rel="noopener">${esc(nom)}</a></li>`; }).join('')}<li>Mois : relevés GBIF${e.local ? '. Altitudes : relevés iNaturalist' : ''}${e.meteo ? '. Météo de pousse : iNaturalist et Open-Meteo' : ''}</li></ul>
  ${e.doute ? `<p class="encart"><b>À confirmer.</b> ${esc(e.doute)}</p>` : ''}
  <p class="note">Relu le ${RELU}. Les plantes sont déduites du type de sol. Tailles et couleurs viennent de la connaissance courante, sans relecture une par une.</p></div>`;
  lirePhotos(e).then(l => { const p = $('#photos', page); if (p && l.length) p.innerHTML = `<div class="bande">${l.map(f => `<a href="${esc(f.lien)}" target="_blank" rel="noopener"><img src="${esc(f.url)}" alt="${esc(e.nom)}, photo iNaturalist" loading="lazy"><small>${esc(f.credit.replace(/, some rights reserved/, ''))}</small></a>`).join('')}</div>`; }, () => {});
}

/** Contenu de la feuille « Que cherches-tu ? ». */
export function choixEspece() {
  const mois = new Date().getMonth(), l = [...ESPECES].sort((a, b) => (b.saison[mois] > 0) - (a.saison[mois] > 0) || b.saison[mois] - a.saison[mois]);
  return `<h2>Chercher quoi ?</h2><ul class="choix">${l.map(e => `<li><button type="button" data-espece="${e.id}"${e.id === etat.espece ? ' aria-current="true"' : ''}><span class="vignette teinte-${e.teinte}">${dessin(e.id, e.nom)}</span><b>${e.nom}</b><small>${e.saison[mois] >= 2 ? 'En saison' : e.saison[mois] ? 'Possible' : B.MOIS[B.prochaineSaison(e, mois)]}</small></button></li>`).join('')}</ul>`;
}
