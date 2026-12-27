import test from 'node:test'; import assert from 'node:assert/strict';
import * as B from '../js/biotope.js';
import { ESPECES, REFERENCES, parId, especeDepuisNom } from '../js/especes.js';
import { readFileSync } from 'node:fs';
import { dessinsConnus } from '../js/dessins.js';
const cles = new Set([...B.PEUPLEMENTS.map(p => p.cle), 'lisiere']);
test('fiches complètes et cohérentes', () => {
  assert.equal(ESPECES.length, 14);
  for (const e of ESPECES) {
    assert.equal(e.saison.length, 12, e.id); assert.equal(e.mois.length, 12, e.id);
    assert.ok(e.alt[0] <= e.alt[1] && e.alt[1] < e.alt[2] && e.alt[2] < e.alt[3], e.id);
    for (const k of Object.keys(e.arbres)) assert.ok(cles.has(k), e.id + ' : ' + k);
    for (const v of Object.values(e.arbres)) assert.ok(v >= 0 && v <= 1);
    assert.ok(dessinsConnus.includes(e.id), e.id);
    if (e.meteo) { assert.deepEqual([...e.meteo.t].sort((a, b) => a - b), e.meteo.t); assert.deepEqual([...e.meteo.p].sort((a, b) => a - b), e.meteo.p); }
    const txt = JSON.stringify(e); assert.ok(!/[—–·]/.test(txt), 'tiret ou point médian : ' + e.id);
    assert.ok(e.confusions.length >= 1);
  }
});
test('relief : pente vers le sud', () => { const r = B.relief(110, 90, 100, 100, 30); assert.ok(Math.abs(r.exposition - 180) < 1e-6); assert.ok(Math.abs(r.pente - 18.43) < .1); });
test('relief : pente vers l’est', () => { const r = B.relief(100, 100, 90, 110, 30); assert.ok(Math.abs(r.exposition - 90) < 1e-6); });
test('soleil : midi en juin et décembre à Grenoble', () => {
  assert.ok(Math.abs(B.positionSoleil(45.19, 172, 12).hauteur - 68.2) < .5); assert.ok(Math.abs(B.positionSoleil(45.19, 355, 12).hauteur - 21.4) < .5);
  assert.ok(Math.abs(B.positionSoleil(45.19, 172, 12).azimut - 180) < 1); assert.ok(B.positionSoleil(45.19, 172, 8).azimut < 180);
});
test('soleil : durée à plat proche de la réalité, versant nord privé de soleil l’hiver', () => {
  const plat = B.minutesSoleil(45.19, 172, 0, 0); assert.ok(plat > 14.5 * 60 && plat < 16 * 60, plat);
  const noel = B.minutesSoleil(45.19, 358, 0, 0); assert.ok(noel > 8 * 60 && noel < 9.2 * 60, noel);
  assert.equal(B.minutesSoleil(45.19, 358, 35, 0), 0); assert.ok(B.minutesSoleil(45.19, 358, 35, 180) > 7 * 60);
  assert.equal(B.minutesSoleil(45.19, 358, 0, 0, Array(36).fill(30)), 0);
});
test('cèpe sous les épicéas à 1 100 m, pas dans un champ à 200 m', () => {
  const e = parId['cepe-bordeaux'];
  const bon = B.noterLieu(e, { altitude: 1100, pente: 15, exposition: 0, peuplement: 'sapinepicea', roche: 'gneiss' }, 9), non = B.noterLieu(e, { altitude: 200, pente: 0, exposition: 0, peuplement: 'hors', roche: 'argile' }, 9);
  assert.equal(B.verdictLieu(bon.total).rang, 3); assert.equal(B.verdictLieu(non.total).rang, 0);
  const calc = B.noterLieu(e, { altitude: 1100, pente: 15, exposition: 0, peuplement: 'sapinepicea', roche: 'calcaire' }, 9); assert.ok(calc.total < bon.total && calc.total > .6);
});
test('truffe noire impossible sur granite', () => assert.equal(B.noterLieu(parId['truffe-noire'], { altitude: 400, pente: 5, exposition: 180, peuplement: 'chenes', roche: 'granite' }, 0).total, 0));
test('lisière utile aux coulemelles', () => { const e = parId.coulemelle, l = { altitude: 900, pente: 5, exposition: 180, peuplement: 'hors', roche: 'gres' }; assert.ok(B.noterLieu(e, { ...l, lisiere: true }, 9).total > B.noterLieu(e, l, 9).total); });
const serie = (t, p, fin) => { const jours = [], d = new Date(fin + 'T12:00:00Z'); for (let i = 39; i >= 0; i--) { const x = new Date(d); x.setUTCDate(d.getUTCDate() - i); jours.push(x.toISOString().slice(0, 10)); } return { jours, t: Array(40).fill(t), p: Array(40).fill(p) }; };
test('moment : octobre arrosé à 13 °C oui, sec non, décembre hors saison', () => {
  const e = parId['cepe-bordeaux'];
  assert.equal(B.verdictMoment(B.noterMoment(e, serie(13, 3, '2026-10-10'), 39)).rang, 3);
  assert.equal(B.verdictMoment(B.noterMoment(e, serie(13, .2, '2026-10-10'), 39)).rang, 1);
  assert.equal(B.verdictMoment(B.noterMoment(e, serie(13, 3, '2027-02-20'), 39)).mot, 'Hors saison');
});
// ---------- Les réponses affichées : jamais de contradiction entre la réponse, ses raisons et les chiffres montrés ----------
const compte = (o, x) => Object.values(o).filter(v => v === x).length;
test('le moment : la réponse suit la règle, et les chiffres montrés ne la contredisent pas', () => {
  let vus = 0;
  for (const e of ESPECES.filter(e => e.meteo)) {
    const b = B.besoins(e); assert.ok(b.min < b.max, e.id);
    for (let mois = 0; mois < 12; mois++) for (const jour of ['03', '15', '27']) for (let p = 0; p < 140; p += 1.7) for (let t = -4; t < 28; t += .73) {
      const m = B.noterMoment(e, { jours: [`2026-${String(mois + 1).padStart(2, '0')}-${jour}`], t: [t], p: [p] }, 0), s = B.etatsMoment(m), rang = B.verdictMoment(m).rang, d = B.defautsMoment(e, m), dit = d.dire.join(' et '); vus++;
      const quoi = `${e.id} ${mois + 1}/${jour} ${p.toFixed(1)} mm ${t.toFixed(2)} °C ${JSON.stringify(s)} ${dit}`;
      if (rang === 3) { assert.equal(compte(s, 'oui'), 3, quoi); assert.equal(dit, '', quoi); }
      if (rang === 2) { assert.equal(compte(s, 'moyen'), 1, quoi); assert.equal(d.dire.length, 1, quoi); }
      if (rang < 2) { assert.ok(compte(s, 'non') || compte(s, 'moyen') > 1, quoi); assert.ok(d.dire.length && d.quand, quoi); }
      if (s.saison === 'non') { assert.equal(d.dire.length, 1); assert.match(d.quand, /^dès /); continue; }
      if (s.pluie !== 'oui') assert.ok(Math.floor(p) < b.pluie, quoi); else assert.doesNotMatch(dit, /plu/, quoi);
      if (s.temperature !== 'oui') assert.ok(Math.round(t) < b.min || Math.round(t) > b.max, quoi); else assert.doesNotMatch(dit, /il fait/, quoi);
      if (/froid/.test(dit)) assert.ok(t < b.min, quoi); if (/chaud/.test(dit)) assert.ok(t > b.max, quoi);
      if (s.saison === 'oui') assert.doesNotMatch(dit, /saison|mois/, quoi);
    }
  }
  assert.ok(vus > 1e6, vus);
});
test('l’endroit : si la réponse n’est pas bonne, une ligne le montre et la raison la cite', () => {
  const MOTS = { arbres: /arbres|forêt/, altitude: /haut|bas/, sol: /le sol/, versant: /ensoleillé|ombre|raide/ }; let vus = 0;
  for (const e of ESPECES) for (const mois of [1, 6, 9]) for (const p of [...new Set(B.PEUPLEMENTS.map(p => p.cle))]) for (const roche of ['calcaire', 'argile', 'granite', 'inconnue']) for (let z = 51; z < 2400; z += 48) for (const [pente, exposition] of [[2, 0], [20, 10], [24, 190], [38, 90], [47, 270]]) {
    const lieu = { altitude: z, pente, exposition, peuplement: p, lisiere: false, roche }, n = B.noterLieu(e, lieu, mois), s = B.etatsLieu(n), rang = B.verdictLieu(n.total).rang, d = B.defautsLieu(e, lieu, n), quoi = `${e.id} ${JSON.stringify(lieu)} ${n.total.toFixed(2)} ${JSON.stringify(s)} ${d}`; vus++;
    if (rang === 3) assert.equal(compte(s, 'non'), 0, quoi); else assert.ok(d.length, quoi);
    if (rang < 2) assert.equal(d.length, compte(s, 'non') ? 1 : 2, quoi);
    for (const [c, mots] of Object.entries(MOTS)) if (d.some(x => mots.test(x))) assert.notEqual(s[c], 'oui', c + ' ' + quoi);
    if (s.altitude !== 'oui') assert.ok(B.altitudeRonde(e, z) < e.alt[1] || B.altitudeRonde(e, z) > e.alt[2], quoi);
    if (roche === 'inconnue') { assert.equal(s.sol, 'inconnu'); assert.doesNotMatch(d.join(), /le sol (n|est (trop|un peu))/); }
  }
  assert.ok(vus > 1e5, vus);
});
test('un lieu lu à moitié : ce qui est connu est déjà jugé, pas de note globale', () => {
  const e = parId['cepe-bordeaux'], n = B.noterLieu(e, { altitude: 1100, pente: 15, exposition: 0, roche: null }, 9), s = B.etatsLieu(n);
  assert.equal(n.total, null); assert.equal(s.altitude, 'oui'); assert.equal(s.arbres, null); assert.equal(s.sol, null);
});
test('les quatre réponses', () => {
  const e = parId['cepe-bordeaux'], bon = { altitude: 1100, pente: 15, exposition: 90, peuplement: 'sapinepicea', roche: 'gneiss' }, m = (p, t, j = '2026-10-10') => B.noterMoment(e, serie(t, p, j), 39);
  const d = (lieu, mo, o) => { const l = { ...bon, ...lieu }, r = B.decider(e, l, B.noterLieu(e, l, 9), mo, o); return `${r.cle} | ${r.titre} | ${r.raison}`; };
  assert.equal(d({}, m(3, 13)), 'oui | On y va | Très bon coin, et c’est le bon moment.');
  assert.equal(d({}, m(1.7, 13)), 'moyen | À tenter | Très bon coin, mais il a peu plu.');
  assert.equal(d({}, m(.2, 13)), 'attendre | Pas maintenant | Très bon coin, mais il n’a pas assez plu.');
  assert.equal(d({}, m(1.7, 9)), 'attendre | Pas maintenant | Très bon coin, mais il a peu plu et il fait un peu froid.');
  assert.equal(d({}, m(3, 13, '2027-02-20')), 'attendre | Pas maintenant | Très bon coin, mais ce n’est pas la saison. À revoir dès août.');
  assert.equal(d({}, m(3, 13), { neige: .24 }), 'attendre | Pas maintenant | Très bon coin, mais il y a 24 cm de neige.');
  assert.equal(d({ peuplement: 'peuplier' }, m(3, 13)), 'non | Pas ici | Ce ne sont pas ses arbres.');
  assert.equal(d({ altitude: 2300 }, m(3, 13)), 'non | Pas ici | C’est trop haut.');
  assert.equal(d({ peuplement: 'hors' }, m(3, 13)), 'non | Pas ici | Il n’y a pas de forêt.');
});
test('la suite annoncée suit la météo, sans se laisser tromper par un seul jour', () => {
  const e = parId['cepe-bordeaux'], suite = (p, t) => { const jours = Array.from({ length: 42 }, (_, i) => new Date(Date.UTC(2026, 8, 8 + i, 12)).toISOString().slice(0, 10)); return B.prevoir(e, { jours, t: jours.map((_, i) => t(i)), p: jours.map((_, i) => p(i)), aujourdhui: 32 }, j => j.slice(8)); };
  assert.equal(suite(() => 3, () => 13), 'Ça devrait durer au moins jusqu’au 19.');
  assert.equal(suite(() => 0, () => 13), 'Pas mieux d’ici au 19.');
  assert.equal(suite(i => i === 36 ? 90 : 0, () => 13), 'Ça devrait s’améliorer vers le 14.');
  assert.match(suite(i => i < 14 ? 9 : 0, () => 13), /^Ça devrait (durer jusqu’au 1\d|se gâter dès demain)\.$/);
});
test('la saison en toutes lettres, pour chaque espèce', () => { for (const e of ESPECES) { const t = B.phraseSaison(e); assert.match(t, /^(D’|De |En )/, e.id); assert.doesNotMatch(t, /undefined/, e.id); e.saison.forEach((s, i) => { if (s === 3 && e.saison.filter(x => x >= 2).length > e.saison.filter(x => x === 3).length) assert.ok(t.includes(B.MOIS[i]), `${e.id} ${t}`); }); } });
test('facteurs météo bornés et continus', () => { for (const e of ESPECES.filter(e => e.meteo)) { let av = null; for (let t = -10; t < 35; t += .1) { const v = B.facteurTemperature(e, t); assert.ok(v >= 0 && v <= 1); if (av !== null) assert.ok(Math.abs(v - av) < .06, e.id + ' ' + t); av = v; } av = null; for (let p = 0; p < 300; p++) { const v = B.facteurPluie(e, p); assert.ok(v >= 0 && v <= 1); if (av !== null) assert.ok(v - av < .07 && v >= av, e.id + ' ' + p); av = v; } } });
test('saison lissée', () => { const e = parId['morille-commune']; assert.ok(B.poidsSaison(e, new Date(2026, 3, 15)) === 1); assert.ok(B.poidsSaison(e, new Date(2026, 9, 15)) === 0); });
test('trace : distance et dénivelé', () => { const tr = []; for (let i = 0; i <= 100; i++) tr.push([45 + i * .0001, 5, 500 + (i <= 50 ? i * 2 : 200 - i * 2), i * 1e4]); const m = B.mesurer(tr); assert.ok(Math.abs(m.distance - 1112) < 5); assert.ok(Math.abs(m.montee - 95) < 12, m.montee); assert.equal(m.duree, 1e6); });
test('cap', () => { assert.ok(Math.abs(B.cap([45, 5], [46, 5])) < 1e-6); assert.ok(Math.abs(B.cap([45, 5], [45, 6]) - 90) < 1); });
test('noms scientifiques', () => { assert.equal(especeDepuisNom('Morchella esculenta').id, 'morille-commune'); assert.equal(especeDepuisNom('Distantes').id, 'morille-conique'); assert.equal(especeDepuisNom('Cantharellus pallens').id, 'girolle'); assert.equal(especeDepuisNom('Hydnum rufescens').id, 'pied-mouton'); assert.equal(especeDepuisNom('Boletus edulis').id, 'cepe-bordeaux'); assert.equal(especeDepuisNom('Amanita muscaria'), null); });
test('la carte et la fiche d’un lieu donnent la même note', async () => {
  globalThis.window ??= globalThis; globalThis.document ??= { documentElement: { style: {} }, createElement: () => ({ style: {}, getContext: () => null }), addEventListener() {} }; Object.defineProperty(globalThis, 'navigator', { value: { userAgent: '', platform: '' }, configurable: true }); globalThis.screen ??= {}; globalThis.localStorage ??= { getItem: () => null, setItem() {} };
  const source = (await import('node:fs')).readFileSync(new URL('../js/zones.js', import.meta.url), 'utf8');
  const corps = source.slice(source.indexOf('export function noterTuile'), source.indexOf('/** Du jaune')).replace('export ', '');
  const noterTuile = new Function('N', 'PEUPLEMENTS', 'ROCHES', 'chaleurVoulue', 'trapeze', 'facteurPente', corps + '; return noterTuile;')(256, B.PEUPLEMENTS, B.ROCHES, B.chaleurVoulue, B.trapeze, B.facteurPente);
  const N = 256, foret = new Uint8Array(N * N), relief = new Float32Array(N * N), roches = new Uint8Array(N * N), metres = 9.5, droit = { k: 1, ox: 0, oy: 0 };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; foret[i] = 1 + (Math.floor(x / 23) + Math.floor(y / 19)) % (B.PEUPLEMENTS.length - 1); relief[i] = 900 + 500 * Math.sin(x / 31) * Math.cos(y / 27); roches[i] = Math.floor(x / 60) + 1; }
  let vus = 0;
  for (const e of ESPECES) for (const mois of [3, 9]) {
    const notes = noterTuile({ foret, relief, roches, pf: droit, pr: droit, pg: droit, espece: e, mois, metres });
    for (let y = 5; y < 250; y += 13) for (let x = 5; x < 250; x += 11) {
      const i = y * N + x, r = B.relief(relief[i - N], relief[i + N], relief[i + 1], relief[i - 1], metres), peuplement = B.PEUPLEMENTS[foret[i]].cle;
      if ((e.arbres[peuplement] ?? 0) < .15) continue;
      const n = B.noterLieu(e, { altitude: relief[i], pente: r.pente, exposition: r.exposition, peuplement, roche: B.ROCHES[roches[i]].cle }, mois).total;
      assert.ok(Math.abs(n - notes[i] / 255) < .035, `${e.id} ${n.toFixed(3)} ${(notes[i] / 255).toFixed(3)}`); vus++;
    }
  }
  assert.ok(vus > 3000, vus);
});
test('chaque fiche cite des sources connues', () => { for (const e of ESPECES) { assert.ok(e.refs.length >= 1, e.id); for (const r of e.refs) { assert.ok(REFERENCES[r], e.id + ' : ' + r); assert.match(REFERENCES[r][2], /^https:\/\//); } } });
test('sécurité : cuisson des morilles, délai des cortinaires, numéro national', () => {
  for (const id of ['morille-commune', 'morille-conique']) assert.match(parId[id].danger, /peut tuer.*15 minutes.*20 à 30 minutes/);
  for (const e of ESPECES) for (const c of e.confusions) if (/^Cortinarius/.test(c.latin)) { assert.equal(c.niveau, 'mortel'); assert.match(c.signe, /4 à 14 jours/, e.id); }
  const infos = readFileSync(new URL('../js/infos.js', import.meta.url), 'utf8'); assert.match(infos, /tel:0145425959/); assert.match(infos, /plus de 6 heures/);
});
test('le mode hors ligne garde tous les modules', () => { const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8'); for (const m of app.matchAll(/'\.\/([\w-]+\.js)'/g)) assert.ok(sw.includes(`'js/${m[1]}'`), m[1]); });
