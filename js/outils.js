// Petites fonctions partagées : textes, nombres, dates, icônes, messages, réglages.

export const $ = (s, p = document) => p.querySelector(s);
export const $$ = (s, p = document) => [...p.querySelectorAll(s)];
const ECH = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ECH[c]);

/** Un formateur coûte cher à créer : il ne l'est qu'au premier usage. */
const aLaDemande = faire => { let f; return { format: v => (f ??= faire()).format(v) }; };
const nf = (min, max) => aLaDemande(() => new Intl.NumberFormat('fr-FR', { minimumFractionDigits: min, maximumFractionDigits: max }));
const n0 = nf(0, 0), n1 = nf(0, 1), n4 = nf(4, 4);
export const nb = v => n0.format(Math.abs(v) < .5 ? 0 : v), dec = v => n1.format(Math.abs(v) < .05 ? 0 : v), coord = v => n4.format(v);
export const metres = v => `${nb(v)} m`;
export const km = m => m < 950 ? `${nb(Math.round(m / 10) * 10)} m` : `${dec(m / 1000)} km`;
/** Une distance à retenir, sans virgule. */
export const environ = m => m < 950 ? 'tout près' : `${nb(m / 1000)} km`;
export const duree = min => { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? `${h} h${m ? ' ' + String(m).padStart(2, '0') : ''}` : `${m} min`; };
export const pluriel = (n, mot, mots = mot + 's') => `${nb(n)} ${n > 1 ? mots : mot}`;
const enDate = j => typeof j === 'string' ? new Date(j.length === 10 ? j + 'T12:00:00' : j) : new Date(j);
const df = o => aLaDemande(() => new Intl.DateTimeFormat('fr-FR', o));
const long = df({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), court = df({ day: 'numeric', month: 'short' }), courtAn = df({ day: 'numeric', month: 'short', year: 'numeric' });
export const dateLongue = j => { const s = long.format(enDate(j)); return s[0].toUpperCase() + s.slice(1); };
export const dateCourte = j => { const d = enDate(j); return (d.getFullYear() === new Date().getFullYear() ? court : courtAn).format(d); };
export const jourMois = j => court.format(enDate(j));
const enClair = df({ day: 'numeric', month: 'long' }), enClairAn = df({ day: 'numeric', month: 'long', year: 'numeric' });
/** Le mois en entier : une abréviation finit par un point, qui se doublerait en fin de phrase. */
export const jourEnClair = j => { const d = enDate(j), loin = Math.abs(d - Date.now()) > 180 * 864e5 && d.getFullYear() !== new Date().getFullYear(); return (loin ? enClairAn : enClair).format(d).replace(/^1 /, '1er '); };
export const jourLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const ilYa = (j, date = dateCourte) => { const n = Math.round((enDate(jourLocal()) - enDate(j)) / 864e5); return n <= 0 ? 'aujourd’hui' : n === 1 ? 'hier' : n < 31 ? `il y a ${n} jours` : `le ${date(j)}`; };
export const lesCopains = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1] : l[0] || '';
/** Article et accord selon le nom de l'espèce : « le cèpe », « la girolle », « notée ». */
const masculin = nom => /^(Cèpe|Pied)/.test(nom);
export const minus = nom => nom[0].toLowerCase() + nom.slice(1);
export const majuscule = t => t[0].toUpperCase() + t.slice(1);
export const article = nom => (masculin(nom) ? 'le ' : 'la ') + minus(nom);
export const accord = nom => masculin(nom) ? '' : 'e';

const T = {
  carte: '<path d="m3 6 6-2.5 6 2.5 6-2.5v14.5L15 20.500 9 18l-6 2.500Z"/><path d="M9 3.500V18M15 6v14.500"/>',
  especes: '<path d="M3.500 11.500C3.500 7 7.300 3.500 12 3.500s8.500 3.500 8.500 8c0 1-1.300 1.200-2.300 1-4-.8-8.400-.8-12.400 0-1 .2-2.300 0-2.300-1Z"/><path d="M9.300 12.300c-.3 2.600-1.300 4.300-1.300 6 0 1.500 1.800 2.200 4 2.200s4-.7 4-2.200c0-1.700-1-3.400-1.300-6"/>',
  alertes: '<path d="M6 10a6 6 0 1 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7Z"/><path d="M10 20.500h4"/>',
  carnet: '<path d="M5.500 3.500H18a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H5.500Z"/><path d="M9 3.500v17M12.500 8.500h3.500M12.500 12h3.500M3.500 7.500h3M3.500 12h3M3.500 16.500h3"/>',
  couches: '<path d="m12 3.500 8.500 4.500L12 12.500 3.500 8Z"/><path d="m4.500 12 7.500 4 7.500-4M4.500 16l7.500 4 7.500-4"/>',
  viseur: '<circle cx="12" cy="12" r="6.500"/><path d="M12 2.500v4M12 17.500v4M2.500 12h4M17.500 12h4"/>',
  loupe: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/>',
  croix: '<path d="m6 6 12 12M18 6 6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', bas: '<path d="m6 9.500 6 6 6-6"/>', retour: '<path d="m14.500 5.500-7 6.500 7 6.500"/>', droite: '<path d="m9.500 5.500 7 6.500-7 6.500"/>',
  altitude: '<path d="m2.500 19 6.500-12 4 7 2.500-4 6 9Z"/>', arbres: '<path d="M12 21v-4M12 3 6.500 10.500H9L5 17h14l-4-6.500h2.500Z"/>', soleil: '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300 7 7M17 17l1.700 1.700M18.700 5.300 17 7M7 17l-1.700 1.700"/>',
  sol: '<path d="M3 8.500h18M5 13h4M12 13h7M4 17.500h9M16 17.500h4"/>', boussole: '<circle cx="12" cy="12" r="8.500"/><path d="m15.500 8.500-2 5-5 2 2-5Z"/>', pluie: '<path d="M12 3.500c3.500 4.500 5.500 7.500 5.500 10.500a5.500 5.500 0 0 1-11 0c0-3 2-6 5.500-10.500Z"/>',
  thermo: '<path d="M10 14V5.500a2 2 0 1 1 4 0V14a4 4 0 1 1-4 0Z"/>', neige: '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9"/>', saison: '<rect x="3.500" y="5" width="17" height="15" rx="2"/><path d="M3.500 9.500h17M8 3v4M16 3v4"/>',
  repere: '<path d="M12 21c4.500-5 7-8.300 7-11.500a7 7 0 1 0-14 0C5 12.700 7.500 16 12 21Z"/><circle cx="12" cy="9.500" r="2.500"/>', route: '<path d="m20.500 3.500-17 7 7 3 3 7Z"/>', depart: '<path d="M7 4.500v15l12-7.500Z"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  fichier: '<path d="M12 15V4M8 8l4-4 4 4M4.500 14v5a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-5"/>', envoyer: '<path d="M12 4v11M8 11l4 4 4-4M4.500 14v5a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-5"/>', photo: '<path d="M4 8h3.500L9 5.500h6L16.500 8H20a1 1 0 0 1 1 1v9.500a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13.500" r="3.500"/>',
  corbeille: '<path d="M4.500 7h15M9 7V4.500h6V7M6.500 7l1 13h9l1-13"/>', info: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5.500M12 7.500v.1"/>', danger: '<path d="M12 4 2.800 20h18.400Z"/><path d="M12 10v5M12 17.500v.1"/>', partage: '<path d="M12 15V3.500M8.500 7 12 3.500 15.500 7M6 11H5v9.500h14V11h-1"/>', hors: '<path d="M7 18a4.500 4.500 0 0 1-.500-9A6 6 0 0 1 18 10a4 4 0 0 1 0 8M12 11.500V20M9 17l3 3 3-3"/>'
};
const SIGNES = { oui: ['Oui', '<path d="m7.200 12.600 3.300 3.300 6.300-7"/>'], moyen: ['Moyen', '<path d="M7.500 12h9"/>'], non: ['Non', '<path d="m8.300 8.300 7.400 7.400M15.700 8.300l-7.400 7.400"/>'], attendre: ['Attendre', '<path d="M12 6.800v5.500l3.400 2"/>'], calme: ['Rien de nouveau', '<path d="M8 15.500h8c-1.200-.8-1.500-2-1.500-4.500a2.500 2.500 0 0 0-5 0c0 2.500-.3 3.700-1.500 4.500ZM11 18h2"/>'], inconnu: ['Inconnu', '<path d="M9.700 9.600a2.400 2.400 0 1 1 3.400 2.200c-.8.400-1.100.9-1.100 1.700M12 16.500v.1"/>'] };
/** Le même signe partout : coche verte, tiret jaune, croix ou pendule grise. */
export const signe = e => SIGNES[e] ? `<svg class="signe" data-e="${e}" viewBox="0 0 24 24" role="img" aria-label="${SIGNES[e][0]}">${SIGNES[e][1]}</svg>` : '<i class="signe attente"></i>';
export const icone = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${T[n]}</svg>`;

// Typographie : espaces insécables avant : ; ? ! », après «, et entre un nombre et son unité.
const typo = t => t.replace(/ (?=[:;?!»])/g, '\u00a0').replace(/« /g, '«\u00a0').replace(/(\d) (?=(km|mm|cm|m|g|h|min|°C|jours|mois|litres|heures|minutes)\b|°C|%|\d{3}\b)/g, '$1\u00a0');
function corriger(n) {
  if (n.nodeType === 3) { const p = n.parentNode?.nodeName; if (p === 'TEXTAREA' || p === 'STYLE' || p === 'SCRIPT') return; const t = typo(n.data); if (t !== n.data) n.data = t; }
  else if (n.nodeType === 1 && n.id !== 'carte') n.childNodes.forEach(corriger);
}
new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(corriger))).observe(document.documentElement, { childList: true, subtree: true });

let minuteur;
export function annoncer(texte, action, delai = action ? 7000 : 3600) {
  const a = $('#annonce');
  a.innerHTML = `<span>${esc(texte)}</span>${action ? `<button type="button">${esc(action.nom)}</button>` : ''}`;
  if (action) $('button', a).onclick = () => { a.classList.remove('la'); action.faire(); };
  a.classList.add('la'); clearTimeout(minuteur);
  minuteur = setTimeout(() => a.classList.remove('la'), delai);
}

// ---------- Réglages, gardés sur le téléphone ----------
const DEFAUT = { espece: null, fond: 'plan', calques: { zones: true, foret: false, geologie: false, signalements: true, historique: false, coins: true, sorties: true }, vue: null, veille: { lat: 45.19, lon: 5.72, nom: 'Grenoble', rayon: 50, especes: [] }, dernierId: 0, accueil: false };
let reglages;
try { const l = JSON.parse(localStorage.getItem('sousbois') || '{}'); reglages = { ...DEFAUT, ...l, calques: { ...DEFAUT.calques, ...l.calques }, veille: { ...DEFAUT.veille, ...l.veille } }; } catch { reglages = structuredClone(DEFAUT); }
export const etat = reglages;
export function sauver() { try { localStorage.setItem('sousbois', JSON.stringify(etat)); } catch { /* navigation privée */ } }

export function telecharger(nom, contenu, type) {
  const f = contenu instanceof Blob ? contenu : new Blob([contenu], { type }), u = URL.createObjectURL(f), a = document.createElement('a');
  a.href = u; a.download = nom; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
}
/** Feuille de partage du téléphone si elle accepte le fichier, sinon téléchargement. */
export async function partager(nom, contenu, type, texte) {
  const f = new File([contenu], nom, { type });
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], text: texte }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  telecharger(nom, f, type); annoncer(`${nom} enregistré dans les téléchargements`);
}
