// Dessins des champignons, en SVG. Lumière en haut à gauche, formes simples.
// Ce sont des repères visuels pour l'app, pas des planches d'identification.

let n = 0;
const svg = (corps, titre) =>
  `<svg viewBox="0 0 200 200" role="img" aria-label="Dessin : ${titre}" xmlns="http://www.w3.org/2000/svg">${corps}</svg>`;
const sol = (rx = 54, cx = 100) => `<ellipse cx="${cx}" cy="180" rx="${rx}" ry="7" fill="#0b140e" opacity=".16"/>`;

function cepe(c) {
  const id = 'c' + n++;
  const chapeau = 'M27 97C24 62 58 33 100 33s76 29 73 64c-1 9-14 9-26 6-28-7-66-7-94 0-12 3-25 3-26-6Z';
  return `${sol(50)}
  <path d="M79 94c-3 24-19 42-19 64 0 17 20 23 40 23s40-6 40-23c0-22-16-40-19-64Z" fill="${c.pied}"/>
  <path d="M111 94c5 26 15 42 12 66-2 13-9 20-19 21 20 0 36-7 36-23 0-22-16-40-19-64Z" fill="${c.piedOmbre}"/>
  <g fill="none" stroke="${c.reseau}" stroke-width="1.6" opacity=".8"><path d="M81 112c12 6 26 6 38 0M78 122c14 7 30 7 44 0M88 104l8 26M100 106v26M112 104l-8 26"/></g>
  <path d="M33 99c18 15 116 15 134 0-24-10-110-10-134 0Z" fill="${c.pores}"/>
  <path d="M100 103c30 0 56-2 67-4-14-6-40-8-67-8Z" fill="#000" opacity=".12"/>
  <clipPath id="${id}"><path d="${chapeau}"/></clipPath>
  <path d="${chapeau}" fill="${c.chapeau}"/>
  <g clip-path="url(#${id})">
    <path d="M100 26c44 6 62 40 48 84h40V26Z" fill="${c.ombre}"/>
    ${c.marge ? `<path d="M20 104c30-16 130-16 160 0" fill="none" stroke="${c.marge}" stroke-width="7" opacity=".7"/>` : ''}
    ${c.craquelures ? `<g fill="${c.craquelures}" opacity=".75"><path d="m62 62 9-5 5 7-8 5ZM84 48l10-2 2 7-10 3ZM108 58l11-1 1 8-10 2ZM78 74l10-3 5 7-11 4ZM52 80l8-4 5 6-9 4ZM126 74l10-1 1 8-9 1ZM102 78l9-2 3 7-10 2ZM134 56l8 2-1 6-8-1Z"/></g>` : ''}
    <path d="M45 80c3-20 20-33 42-36-15 8-27 21-31 39-2 7-12 5-11-3Z" fill="${c.lumiere}" opacity=".6"/>
  </g>`;
}

function girolle(x = 0, y = 0, k = 1) {
  return `<g transform="translate(${x} ${y}) scale(${k})">
  <path d="M40 72c12 26 40 44 45 78 2 16 5 30 15 30s13-14 15-30c5-34 33-52 45-78Z" fill="#f3a51c"/>
  <path d="M106 180c6-3 8-16 9-30 5-34 33-52 45-78h-38c-4 34-22 62-16 108Z" fill="#d98508"/>
  <g fill="none" stroke="#c97604" stroke-width="3" stroke-linecap="round"><path d="M56 84c16 16 30 36 35 66M76 90c10 16 18 36 20 60M100 92c1 20 1 38 0 58M124 90c-8 18-15 36-18 60M144 84c-14 18-26 38-31 62"/></g>
  <path d="M34 66c-3-17 22-25 40-20 11-9 38-11 51-2 18-6 44 4 41 20 3 15-19 22-36 17-13 9-42 10-55 1-18 6-39-1-41-16Z" fill="#ffc03a"/>
  <path d="M66 64c6-10 28-14 42-10 14-3 28 2 26 10-3 9-24 12-35 12-14 1-35-3-33-12Z" fill="#e8960f"/>
  <path d="M46 62c4-8 16-12 28-9-10 2-18 7-20 14-2 4-10 1-8-5Z" fill="#ffe08a" opacity=".85"/></g>`;
}

function tube(x, h, k, c) {
  const t = 180 - h;
  return `<path d="M${x - 5 * k} ${t + 14}c-2 ${h * .4} 2 ${h * .6} -3 ${h - 14}h${15 * k}c-3 ${-h * .4} 0 ${-h * .6} -1 ${-(h - 14)}Z" fill="${c.pied}"/>
  <path d="M${x + 2 * k} ${t + 14}c0 ${h * .4} 2 ${h * .6} 1 ${h - 14}h${7 * k + 1}c-3 ${-h * .4} 0 ${-h * .6} -1 ${-(h - 14)}Z" fill="${c.piedOmbre}"/>
  <path d="M${x - 30 * k} ${t}c${8 * k} ${14 * k} ${20 * k} ${20 * k} ${25 * k} ${34 * k}h${10 * k}c${5 * k} ${-14 * k} ${17 * k} ${-20 * k} ${25 * k} ${-34 * k}Z" fill="${c.dessous}"/>
  <g fill="none" stroke="${c.plis}" stroke-width="${1.8 * k}" stroke-linecap="round"><path d="M${x - 20 * k} ${t + 6 * k}c${8 * k} ${8 * k} ${14 * k} ${14 * k} ${17 * k} ${26 * k}M${x - 8 * k} ${t + 8 * k}c${4 * k} ${8 * k} ${6 * k} ${14 * k} ${7 * k} ${24 * k}M${x + 8 * k} ${t + 8 * k}c${-3 * k} ${8 * k} ${-5 * k} ${14 * k} ${-6 * k} ${24 * k}M${x + 20 * k} ${t + 6 * k}c${-8 * k} ${8 * k} ${-13 * k} ${14 * k} ${-16 * k} ${26 * k}"/></g>
  <path d="M${x - 32 * k} ${t}c${-2 * k} ${-9 * k} ${14 * k} ${-13 * k} ${32 * k} ${-13 * k}s${35 * k} ${4 * k} ${32 * k} ${13 * k}c${-2 * k} ${8 * k} ${-18 * k} ${9 * k} ${-32 * k} ${9 * k}s${-30 * k} ${-1 * k} ${-32 * k} ${-9 * k}Z" fill="${c.chapeau}"/>
  <ellipse cx="${x}" cy="${t - 1 * k}" rx="${12 * k}" ry="${4.5 * k}" fill="${c.trou}"/>
  <path d="M${x - 26 * k} ${t - 2 * k}c${2 * k} ${-5 * k} ${10 * k} ${-7 * k} ${18 * k} ${-7 * k}" fill="none" stroke="#fff" stroke-width="${2.4 * k}" stroke-linecap="round" opacity=".4"/>`;
}

function trompe(x, h, k) {
  const t = 180 - h;
  return `<path d="M${x - 34 * k} ${t}c${2 * k} ${h * .3} ${20 * k} ${h * .62} ${25 * k} ${h}q${8 * k} 4 ${17 * k} 0c${4 * k} ${-h * .38} ${26 * k} ${-h * .7} ${28 * k} ${-h}Z" fill="#6b6660"/>
  <path d="M${x + 2 * k} ${t}c${2 * k} ${h * .4} ${-4 * k} ${h * .7} ${-2 * k} ${h + 2}q${4 * k} 0 ${8 * k} -2c${4 * k} ${-h * .38} ${26 * k} ${-h * .7} ${28 * k} ${-h}Z" fill="#47423e"/>
  <path d="M${x - 39 * k} ${t + 2}c${-4 * k} ${-12 * k} ${12 * k} ${-19 * k} ${24 * k} ${-16 * k}c${10 * k} ${-7 * k} ${28 * k} ${-6 * k} ${34 * k} ${1 * k}c${14 * k} ${-2 * k} ${26 * k} ${6 * k} ${21 * k} ${16 * k}c${-4 * k} ${10 * k} ${-20 * k} ${9 * k} ${-28 * k} ${7 * k}c${-10 * k} ${6 * k} ${-24 * k} ${5 * k} ${-31 * k} ${-1 * k}c${-9 * k} ${3 * k} ${-18 * k} ${1 * k} ${-20 * k} ${-7 * k}Z" fill="#3a3532"/>
  <path d="M${x - 22 * k} ${t - 1}c${4 * k} ${-8 * k} ${34 * k} ${-9 * k} ${42 * k} ${-1 * k}c${2 * k} ${7 * k} ${-12 * k} ${9 * k} ${-22 * k} ${9 * k}s${-22 * k} ${-2 * k} ${-20 * k} ${-8 * k}Z" fill="#171412"/>
  <path d="M${x - 33 * k} ${t - 2}c${1 * k} ${-6 * k} ${8 * k} ${-10 * k} ${17 * k} ${-9 * k}" fill="none" stroke="#a39b92" stroke-width="${2.6 * k}" stroke-linecap="round" opacity=".7"/>`;
}

function alveoles(id, forme, c, conique) {
  let a = '';
  const pasX = conique ? 13 : 17, pasY = conique ? 21 : 17;
  for (let l = 0, y = 14; y < 150; y += pasY, l++)
    for (let x = 40 + (l % 2 ? pasX / 2 : 0); x < 165; x += pasX) {
      const d = ((x * 7 + y * 13) % 5) - 2, w = pasX * .36, h = pasY * (conique ? .4 : .36);
      a += `<path d="M${x - w + d * .3} ${y}Q${x} ${y - h - d} ${x + w} ${y + d * .4}Q${x + w * .6} ${y + h} ${x} ${y + h + d * .5}Q${x - w} ${y + h * .8} ${x - w + d * .3} ${y}Z"/>`;
    }
  return `<clipPath id="${id}"><path d="${forme}"/></clipPath><path d="${forme}" fill="${c.cote}"/>
  <g clip-path="url(#${id})"><g fill="${c.creux}">${a}</g><path d="M104 0c34 30 44 90 14 160h70V0Z" fill="#000" opacity=".2"/><path d="M62 40c4-10 12-18 22-22-10 14-16 40-15 66-6-8-11-28-7-44Z" fill="#fff" opacity=".22"/></g>`;
}

function truffe(c) {
  const id = 't' + n++;
  const boule = 'M22 128c-6-30 16-58 48-60 30-3 54 18 54 48 0 32-22 56-52 56-26 0-45-18-50-44Z';
  let v = '';
  for (let l = 0, y = 70; y < 176; y += c.pas * .86, l++)
    for (let x = 18 + (l % 2 ? c.pas / 2 : 0); x < 130; x += c.pas) {
      const r = c.pas * .5, d = ((x * 5 + y * 3) % 4) - 1.5;
      v += `<path d="M${x - r + d} ${y - r * .3}L${x - r * .2} ${y - r}L${x + r * .8} ${y - r * .5}L${x + r * .7} ${y + r * .6}L${x - r * .1} ${y + r + d * .4}L${x - r * .9} ${y + r * .4}Z" fill="${c.verrue}"/><path d="M${x - r + d} ${y - r * .3}L${x - r * .2} ${y - r}L${x} ${y}L${x - r * .9} ${y + r * .4}Z" fill="${c.eclat}"/>`;
    }
  return `${sol(74, 104)}<clipPath id="${id}"><path d="${boule}"/></clipPath><path d="${boule}" fill="${c.peau}"/><g clip-path="url(#${id})">${v}<path d="M84 60c30 20 34 80-6 118h60V60Z" fill="#000" opacity=".28"/></g>
  <path d="M110 140c0-24 16-40 38-40s36 16 36 38-15 40-38 40-36-16-36-38Z" fill="${c.peau}"/>
  <path d="M115 140c0-21 14-35 33-35s31 14 31 33-13 35-33 35-31-14-31-33Z" fill="${c.chair}"/>
  <g fill="none" stroke="${c.veine}" stroke-width="2.4" stroke-linecap="round"><path d="M120 134c8-4 12 6 20 1s4-14 12-18 12 4 20 2M122 150c10 4 14-6 24-2s6 12 16 12 8-8 16-10M140 106c2 8 10 6 12 14s-6 10-2 18 14 2 22 6M134 168c2-8 10-6 14-12s-2-10 4-14"/></g>`;
}

const D = {
  'cepe-bordeaux': () => cepe({ chapeau: '#9a5b2a', ombre: '#7a4319', lumiere: '#d9a066', marge: '#e7cfa3', pied: '#f0e3c8', piedOmbre: '#d8c39c', reseau: '#fffaf0', pores: '#efe5bd' }),
  'cepe-ete': () => cepe({ chapeau: '#b98a55', ombre: '#9a6d3b', lumiere: '#e5c493', craquelures: '#ecd7b0', pied: '#d9b98a', piedOmbre: '#bd9763', reseau: '#8a6233', pores: '#f1e9c9' }),
  'cepe-bronze': () => cepe({ chapeau: '#4a3322', ombre: '#2f1f14', lumiere: '#8c6a48', pied: '#c99a63', piedOmbre: '#a87640', reseau: '#7a5227', pores: '#f3ecd2' }),
  'cepe-pins': () => cepe({ chapeau: '#7c2f22', ombre: '#581d15', lumiere: '#c07a5e', pied: '#d8a987', piedOmbre: '#b67f5d', reseau: '#f4e2d0', pores: '#ece2b4' }),
  girolle: () => sol(62) + girolle(66, 62, .64) + girolle(-10, 0, 1),
  'chanterelle-tube': () => { const c = { pied: '#d6a82f', piedOmbre: '#a97f1c', dessous: '#b9a585', plis: '#7d6c50', chapeau: '#7a5b3c', trou: '#3d2b1b' }; return sol(64) + tube(140, 84, .82, c) + tube(58, 96, .9, c) + tube(98, 132, 1.12, c); },
  'chanterelle-jaune': () => { const c = { pied: '#f59a1b', piedOmbre: '#d27a07', dessous: '#f3bf8c', plis: '#e0a066', chapeau: '#a8642c', trou: '#5e3313' }; return sol(64) + tube(60, 92, .92, c) + tube(144, 100, .86, c) + tube(102, 134, 1.1, c); },
  trompette: () => sol(60) + trompe(146, 92, .8) + trompe(56, 104, .84) + trompe(100, 142, 1.12),
  'pied-mouton': () => {
    let a = ''; for (let i = 0; i < 25; i++) { const x = 34 + i * 5.5, y = 98 + Math.sin(i / 24 * Math.PI) * 9; a += `<path d="M${x} ${y}l2.6 ${13 + (i % 3) * 2} 3.2-${13 + (i % 3) * 2}Z" fill="${i > 15 ? '#e2b27c' : '#f6d3a4'}"/>`; }
    return `${sol(54)}<path d="M80 104c-4 26-14 46-8 66 5 13 48 14 56 0 6-20-4-42-7-68Z" fill="#fbf0dc"/><path d="M108 104c4 28 8 50-2 76 12-1 20-4 22-10 6-20-4-42-7-68Z" fill="#e6d2ae"/>${a}
    <path d="M24 92c-5-24 22-46 48-47 16-13 50-12 62 2 24 0 46 20 42 42-3 16-24 12-40 14-28 6-56 6-82 0-12-2-27 0-30-11Z" fill="#eebc80"/><path d="M134 47c24 0 46 20 42 42-3 16-24 12-40 14-6 1-12 2-18 3 24-14 28-38 16-59Z" fill="#d2975a"/><path d="M42 80c2-16 16-26 32-27-12 7-20 16-21 28-1 7-12 6-11-1Z" fill="#fbdcb0" opacity=".85"/>`;
  },
  'morille-commune': () => `${sol(44)}<path d="M80 118c-2 22-10 40-6 56 6 9 48 9 54 0 4-16-6-34-8-56Z" fill="#f4e9d0"/><path d="M106 118c4 24 8 42-2 63 12 0 22-3 24-7 4-16-6-34-8-56Z" fill="#d9c69c"/>${alveoles('m' + n++, 'M56 88c-4-36 16-70 44-70s50 34 46 70c-3 28-20 42-46 42s-41-14-44-42Z', { cote: '#e3bd76', creux: '#8d6329' }, false)}`,
  'morille-conique': () => `${sol(40)}<path d="M82 124c-2 20-8 36-4 50 6 9 40 9 46 0 4-14-4-30-6-50Z" fill="#efe2c6"/><path d="M104 124c4 22 7 38-1 57 11 0 19-3 21-7 4-14-4-30-6-50Z" fill="#cfba90"/>${alveoles('m' + n++, 'M64 112c-4-38 18-100 36-104 18 4 40 66 36 104-2 18-14 24-36 24s-34-6-36-24Z', { cote: '#8b6a48', creux: '#33241a' }, true)}`,
  'truffe-noire': () => truffe({ pas: 11, peau: '#17120f', verrue: '#2c2420', eclat: '#4a3e37', chair: '#2b1d20', veine: '#efe6da' }),
  'truffe-bourgogne': () => truffe({ pas: 17, peau: '#1d1713', verrue: '#362c26', eclat: '#5b4c41', chair: '#8a6440', veine: '#f4ebdc' }),
  coulemelle: () => {
    const id = 'k' + n++, ch = 'M16 82C28 50 72 36 90 33c4-8 16-8 20 0 18 3 62 17 74 49-30 14-138 14-168 0Z';
    let e = ''; [[60, 60, 7], [82, 50, 6], [116, 50, 6], [140, 60, 7], [38, 74, 6], [64, 76, 7], [92, 66, 7], [118, 70, 7], [146, 77, 6], [166, 78, 5], [100, 82, 6], [76, 64, 5], [130, 80, 5], [50, 84, 5]].forEach(([x, y, r], i) => e += `<path d="M${x - r} ${y}q${r * .5} ${-r * .8} ${r * 1.1} ${-r * .3}t${r * .9} ${r * .6}q${-r} ${r * .7} ${-r * 2} ${-r * .3}Z" fill="${i % 2 ? '#8a5f38' : '#9c6e43'}"/>`);
    let z = ''; for (let y = 100; y < 170; y += 9) z += `<path d="M91 ${y}l5 4 4-4 5 4 4-4" />`;
    return `${sol(36)}<path d="M92 84c0 30-1 62-4 84-4 12 28 12 24 0-3-22-4-54-4-84Z" fill="#ead9bb"/><path d="M102 84c0 34 3 66 2 93 6 0 10-3 8-9-3-22-4-54-4-84Z" fill="#cdb48a"/><g fill="none" stroke="#8a5f38" stroke-width="2.4">${z}</g>
    <path d="M80 112c6-7 34-7 40 0 2 6-4 9-20 9s-22-3-20-9Z" fill="#f7ecd6"/><path d="M82 115c8 5 28 5 36 0" fill="none" stroke="#b7935f" stroke-width="2"/>
    <path d="M22 83c30 14 126 14 156 0-26-8-130-8-156 0Z" fill="#fbf5e8"/><g stroke="#d9c6a2" stroke-width="1.4"><path d="M44 88l44-6M66 91l28-9M88 92l10-10M112 92l-10-10M134 91l-28-9M156 88l-44-6"/></g>
    <clipPath id="${id}"><path d="${ch}"/></clipPath><path d="${ch}" fill="#ecdab8"/><g clip-path="url(#${id})">${e}<path d="M104 24c40 10 60 34 44 70h50V24Z" fill="#7a5226" opacity=".22"/></g><path d="M86 38c2-10 26-10 28 0-6 5-22 5-28 0Z" fill="#7d5330"/>`;
  }
};

export const dessin = (id, titre = '') => (n++, D[id] ? svg(D[id](), titre) : '');
export const dessinsConnus = Object.keys(D);
