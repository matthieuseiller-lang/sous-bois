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
