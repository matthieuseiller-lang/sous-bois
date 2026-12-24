// Lecture et écriture des fichiers GPX (montre, Strava, Garmin Connect, applis de rando…).

/** @returns {{ nom: string, trace: number[][], reperes: { lat, lon, nom }[] }} */
export function lireGpx(texte) {
  const doc = new DOMParser().parseFromString(texte, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('Ce fichier n’est pas un GPX lisible.');
  const tous = n => [...doc.getElementsByTagNameNS('*', n)], fils = (e, n) => [...e.children].find(c => c.localName === n)?.textContent?.trim();
  const point = e => { const lat = +e.getAttribute('lat'), lon = +e.getAttribute('lon'), z = parseFloat(fils(e, 'ele')), t = Date.parse(fils(e, 'time') || ''); return [lat, lon, Number.isFinite(z) ? z : null, Number.isFinite(t) ? t : null]; };
  const pts = (tous('trkpt').length ? tous('trkpt') : tous('rtept')).map(point).filter(p => Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180 && (p[0] || p[1]));
  if (pts.length < 2) throw new Error('Ce GPX ne contient pas de trace.');
  const trk = tous('trk')[0] || tous('rte')[0], meta = tous('metadata')[0];
  return { nom: (trk && fils(trk, 'name')) || (meta && fils(meta, 'name')) || '', trace: alleger(pts), reperes: tous('wpt').map(e => ({ lat: +e.getAttribute('lat'), lon: +e.getAttribute('lon'), nom: fils(e, 'name') || '' })) };
}
/** Garde au plus 3 000 points, en conservant le premier et le dernier. */
export function alleger(pts, max = 3000) {
  if (pts.length <= max) return pts;
  const pas = (pts.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => pts[Math.round(i * pas)]);
}
const x = v => String(v ?? '').replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
export function ecrireGpx({ titre, trace, reperes = [] }) {
  const p = ([lat, lon, z, t]) => `<trkpt lat="${lat.toFixed(6)}" lon="${lon.toFixed(6)}">${z !== null ? `<ele>${z.toFixed(1)}</ele>` : ''}${t ? `<time>${new Date(t).toISOString()}</time>` : ''}</trkpt>`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Sous-bois" xmlns="http://www.topografix.com/GPX/1/1">\n${reperes.map(r => `<wpt lat="${r.lat.toFixed(6)}" lon="${r.lon.toFixed(6)}"><name>${x(r.nom)}</name></wpt>`).join('\n')}\n<trk><name>${x(titre)}</name><trkseg>\n${trace.map(p).join('\n')}\n</trkseg></trk>\n</gpx>\n`;
}
