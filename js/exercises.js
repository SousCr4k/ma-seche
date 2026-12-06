/* Fiches exercices : planche anatomique (face/dos), silhouette pleine stylisée (V4.2 : zones de travail en orange, départ → arrivée),
 * placement, posture, erreurs. Tout est dessiné en SVG : net sur l'écran Retina, léger, disponible hors ligne.
 */

/* ---------- Planche anatomique ---------- */
const MUSCLE_NAMES = {
  pecs: 'Pectoraux', delt_front: 'Deltoïdes avant', delt_rear: 'Deltoïdes arrière', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Avant-bras',
  abs: 'Grand droit (abdos)', obliques: 'Obliques', transverse: 'Transverse (profond)', quads: 'Quadriceps', traps: 'Trapèzes', rhomboids: 'Rhomboïdes (milieu du dos)',
  lats: 'Grand dorsal', lower_back: 'Lombaires', glutes: 'Fessiers', hamstrings: 'Ischio-jambiers', calves: 'Mollets', serratus: 'Dentelé'
};
const ANAT_FRONT = [
  // [groupe, chemin, fibres?]
  ['kneebase', 'M31.6,158 C32,164 32.4,168 32.6,173 L42.6,173 C43.6,168 45.6,163 46.6,158 Z'],
  ['neck', 'M44.5,24 C44,30 45.5,36 48.6,41 L46.2,41.6 C42.6,36.5 41.8,30 42.4,25 Z'],
  ['neck', 'M44.5,24 L50,25.5 L50,41.5 L48.6,41 C45.5,36 44,30 44.5,24 Z'],
  ['traps', 'M42.4,28.5 C38.5,35 33,38.6 27,41.2 C29,43.4 31.4,44.6 33.6,45 C38,43 42.4,41.8 46.2,41.6 C43.6,37.5 42.4,33 42.4,28.5 Z', ['M41,33 L32,41.5', 'M43,38 L34.5,43.5']],
  ['triceps', 'M18.9,59 C16.9,70 16.4,83 17.2,96.5 L19.6,93 C18.7,84 19.2,75 21.6,69.4 Z'],
  ['biceps', 'M21.6,69.4 C19.2,75 18.6,84 19.6,93 C21.6,96 24.8,96 26.7,92.5 C27.7,85 27.7,77.5 26.9,70.6 C25.1,68.8 23,68.6 21.6,69.4 Z', ['M23.2,72 C22.2,80 22.3,87 23.4,93', 'M25.3,71.5 C24.9,80 25,87 25.6,93']],
  ['delt_front', 'M27,41.2 C21.4,42.6 18.6,48.6 18.7,55.6 C18.8,61 19.9,66 21.6,69.4 C23.6,65.2 26.2,60 28.4,55.8 C30.2,52 31.6,48.4 33.6,45 C31.4,44.6 29,43.4 27,41.2 Z', ['M22,46 C21,53 21.2,60 22.2,66', 'M25.5,44.5 C24.2,51 24,57 24.6,62.5', 'M29.5,44.5 C27.5,49 26.4,54 26.2,58.5']],
  ['pecs', 'M33.6,45 C38.6,43.8 44.6,44 49.4,45.2 L49.4,63.6 C46,66.8 40,67.8 34.6,66.2 C31.2,64.8 28.8,61.4 27.9,57.8 C29.2,52.6 31.2,48.4 33.6,45 Z', ['M30,57 C36,52 42,48.5 49,47.5', 'M30.5,59 C37,56 43,54 49,54', 'M31.5,61.5 C38,60.5 44,60.5 49,61', 'M33.5,64.3 C39,65 44,64.6 48.5,63.5']],
  ['obliques', 'M33.2,67 C36,68.4 39,69 42.1,68 L42.6,77 L43.2,100 C43.4,105 43.8,110 44.4,113.4 C39.6,111.4 35.2,107 32.7,101.2 C31.2,96 30.7,89 31.3,82 C31.7,76 32.3,71 33.2,67 Z', ['M33,74 L41.6,82', 'M32.4,82 L42,91', 'M32.8,90 L42.4,99', 'M34,98 L42.8,106']],
  ['serratus', 'M28.4,63 C30,64.6 31.8,65.8 33.4,66.6 L32.6,69.8 C30.8,69.2 29.2,68.2 28,67.2 Z'],
  ['serratus', 'M28.1,69.2 C29.8,70.4 31.4,71.2 32.8,71.8 L32.1,75 C30.6,74.6 29.2,73.8 27.9,73 Z'],
  ['serratus', 'M28.1,75 C29.6,76 31,76.6 32.4,77 L31.8,80.2 C30.5,79.8 29.2,79.2 28.2,78.6 Z'],
  ['abs', 'M42.2,67.6 C45.4,66.8 47.8,66.7 49.4,67 L49.4,76.2 L42.8,76.8 C42.2,73.4 42,70.4 42.2,67.6 Z'],
  ['abs', 'M42.8,78.3 L49.4,77.8 L49.4,88.2 L43.2,88.7 C42.8,85 42.6,81.4 42.8,78.3 Z'],
  ['abs', 'M43.2,90.2 L49.4,89.8 L49.4,100.6 L43.6,101.1 C43.2,97.4 43.1,93.6 43.2,90.2 Z'],
  ['abs', 'M43.6,102.6 L49.4,102.2 L49.4,121 C47,118.6 45.4,114 44.4,109.2 C43.9,106.6 43.6,104.4 43.6,102.6 Z'],
  ['hip', 'M32.7,101.2 C31.1,106.2 30.6,111.4 31,116.4 L35.4,114.4 C34.2,110.4 33.4,106 32.7,101.2 Z'],
  ['forearms', 'M17.2,96.5 C14.9,104 14.4,113 15.4,124.4 L18.5,126 C18.8,116 19.6,106 21.2,99.2 Z'],
  ['forearms', 'M21.2,99.2 C19.6,106 18.8,116 18.5,126 L22.5,127 C23.6,118 25.1,108 26.7,98.4 C24.6,96.6 22.6,97 21.2,99.2 Z', ['M23.5,100 C22,108 21.2,116 20.8,125']],
  ['hand', 'M15.4,124.4 C13.8,131 13.9,139.6 15.9,145.8 C17.4,148.6 20.6,148.6 21.6,145.8 C22.9,139.6 23.1,132.8 22.5,127 C20.2,125.8 17.6,125 15.4,124.4 Z'],
  ['quads', 'M31,116.4 C28.4,128 28.5,145 31.6,160 C33,163.2 35,164.6 37.1,164.2 L38.6,158 C35.6,142 35.6,128 37.2,116 C35.1,114.6 33,115 31,116.4 Z', ['M33,122 C31.6,135 32,148 34.6,160']],
  ['quads', 'M37.2,116 C35.6,128 35.6,142 38.6,158 L42.1,158 C43.6,145 43.6,130 41.2,118 C39.8,116.8 38.4,116.2 37.2,116 Z', ['M39.2,121 C38.6,133 39.2,146 40.4,157']],
  ['adductors', 'M41.2,118 C43.6,130 45.1,135 46.1,138.2 C47.1,132 48,125 48.6,119.4 C46.1,118.2 43.6,117.6 41.2,118 Z'],
  ['quads', 'M42.1,158 C43.6,150 45.1,143 46.1,138.2 C47.6,145 47.6,153 46.1,159 C45.1,163 43.1,164.6 41.1,164.2 Z'],
  ['hip', 'M35.4,114.4 C40.2,125.6 44.4,141 47,160.2 L45.6,160.8 C42.4,142 38,127 33.4,115.6 Z'],
  ['knee', 'M36.4,162.6 C37,160.4 38.8,159.6 40.4,159.8 C42.2,160.2 42.8,162.4 42.4,165 C42,167.6 40.4,168.6 38.6,168.4 C37,168 36.2,165.4 36.4,162.6 Z'],
  ['calves', 'M32.6,171.6 C29.6,179.6 29.8,190 32,198 C32.6,193 32.7,182 33.9,171.8 Z'],
  ['shin', 'M33.9,171.8 C32.7,182 32.6,193 32,198 L34.6,208.4 L37.6,208.4 C37.1,194 37.6,181 38.6,171 C37,170.6 35.4,171 33.9,171.8 Z', ['M35.4,175 C34.8,186 34.9,197 35.8,206']],
  ['calves', 'M42.1,171 C45.6,177 46.6,186 45.1,196 C44.1,201 42.6,204.2 40.6,206.2 C40.1,195 39.6,182 42.1,171 Z'],
  ['shin', 'M38.6,171 C37.6,181 37.1,194 37.6,208.4 L40.6,206.2 C40.1,195 39.6,182 42.1,171 C40.9,170.5 39.7,170.6 38.6,171 Z'],
  ['foot', 'M34.4,208.6 C33.1,213 33,216.6 34,219.4 C37,221.6 43,221.8 46.2,220.4 C46.6,217 45.1,213 41.6,209.4 C39.4,208.4 36.6,208.2 34.4,208.6 Z']
];
const ANAT_BACK = [
  ['kneebase', 'M31.4,158 C31.8,164 32.4,168 33,172 L43.8,172 C44.6,168 45.8,164 46.6,158 Z'],
  ['neck', 'M44,24 C44,30 45,35 46.5,39 L50,38 L50,25.5 Z'],
  ['lats', 'M31,66.6 C29.4,72.4 29.4,80.4 31.5,88.2 C34,95.2 39,101 46,104.2 L49.4,104.2 L49.4,82 C47,79 46,76.6 44.5,72.2 C42,68 40.2,65.2 39.6,63.6 C36.6,65.2 33.6,66.2 31,66.6 Z', ['M33,70 C36,80 40,90 47,98', 'M36,68 C39,77 43,85 48.5,91', 'M31.5,76 C33.5,86 37,94 43,100.5']],
  ['traps', 'M50,25.5 C47,29.6 45,33 42.5,36.2 C38.2,39.2 33,41 28,42.6 C31,45.8 36,47.6 40,49.6 C44,56 47,66 50,80.2 Z', ['M48,30 C44,36 38,40 31,42.8', 'M49.5,40 C45,44 40,46 35,46.8', 'M49.5,52 C46,52.6 43,53.4 41,54', 'M49.5,66 C47.5,62 46,58 44.5,55']],
  ['infra', 'M36,47.6 C33,50.2 30.6,54 29.6,58 C32,61 36,63 39.6,63.6 C41.6,59 42,54 40,49.6 Z', ['M31.5,56 L39.8,52', 'M32.5,59.6 L40.6,57.2']],
  ['infra', 'M29.6,58 C29,61 29.6,64 31,66.6 C33.6,66.2 36.6,65.2 39.6,63.6 C36,63 32,61 29.6,58 Z'],
  ['rhomboids', 'M41,50.2 C43,54 45.4,60 47.4,66 L49.4,66.4 L49.4,48.4 C46,49 43.4,49.6 41,50.2 Z', ['M42.4,52.6 L49,51.8', 'M44,57.4 L49,57', 'M45.6,62 L49,61.8']],
  ['lower_back', 'M45,82.4 C43.8,90 43.8,98 45,106 L49.4,108 L49.4,84.4 Z', ['M46.6,86 L46.6,105']],
  ['obliques', 'M31.5,88.2 C31,95 31.4,102 33,107 C37,106 41,105 45,105 C39,101 34,95 31.5,88.2 Z'],
  ['glutes', 'M33,107 C31.5,110 31,113 31.4,117 C35,115 39,112.2 42,110 C39,108.2 36,107.4 33,107 Z'],
  ['glutes', 'M31.4,117 C30.4,124 32,132 37,136 C41,138.2 46,137.8 49.4,135.2 L49.4,110 C47,109 44.4,109 42,110 C38.4,112 35,114.6 31.4,117 Z', ['M33,121 C38,118 43,115 49,113', 'M33.2,127 C38.6,123.2 44,120 49,119', 'M35,133 C40,129.6 44.6,127 49,126']],
  ['triceps', 'M19.6,61.6 C17,72 16.8,84 18,95.4 C20.6,97.4 24,97.4 26.6,94.4 C27.6,85 27.6,76 26.6,67 C24.6,64 22,62.8 19.6,61.6 Z', ['M21.6,66 C20.4,76 20.6,86 21.8,95', 'M24.6,67 C24.8,76 25,85 24.6,94']],
  ['delt_rear', 'M28,42.6 C22,43.6 18.8,49 18.8,56 C19,61 20,66 21.6,69.4 C24,64 27,57.4 31,50.4 C32.8,48.4 34.4,47.2 36,47.6 C33,45.6 30.4,43.6 28,42.6 Z', ['M22.2,47 C21.4,54 21.6,61 22.6,66.4', 'M26.4,45 C25.4,51 25.4,56 26,60.4', 'M31,45.6 C29,48.6 27.6,52 26.8,56']],
  ['forearms', 'M17.6,97 C15,105 14.4,114 15.4,125 L22.5,127 C23.6,118 25,108 26.6,98 C23.6,99 20.6,98.6 17.6,97 Z', ['M21,100 C19.8,108 19.4,117 19.4,125.6']],
  ['hand', 'M15.4,125 C13.8,131 13.9,139.6 15.9,145.8 C17.4,148.6 20.6,148.6 21.6,145.8 C22.9,139.6 23.1,132.8 22.5,127 C20.2,126 17.6,125.4 15.4,125 Z'],
  ['quads', 'M31.4,138 C29,146 29.2,156 31.4,163 L33.6,165 C31,157 30,148 31.4,138 Z'],
  ['hamstrings', 'M31.4,138 C30,148 31,157 33.6,165 L38.6,166.2 C38,156 37.6,146 38,137.6 C35.8,137.4 33.6,137.6 31.4,138 Z', ['M34.6,140 C34,149 34.6,157 36.2,165']],
  ['hamstrings', 'M38,137.6 C37.6,146 38,156 38.6,166.2 L44.6,165 C46,156 47,147 47.6,138.6 C44,138.6 41,138.2 38,137.6 Z', ['M42.6,140 C42.2,149 42.2,157 41.6,165']],
  ['knee', 'M33.6,165 C35.4,167.6 38.6,168.6 41.6,168.4 C43.4,168.2 44.6,167 44.6,165 L38.6,166.2 Z'],
  ['calves', 'M33,170 C30,177 30,187 32.6,196 C34.6,199 37,199 38.6,197 C38.8,188 38.6,178 38,169 C36,168.6 34.6,169 33,170 Z', ['M34.6,173 C33.4,181 33.6,189 35.4,196']],
  ['calves', 'M38,169 C38.6,178 38.8,188 38.6,197 C40.6,200 43.6,199.6 45,196 C46.6,187 46,177 43.6,170 C41.6,168.8 39.6,168.6 38,169 Z', ['M42.2,172.6 C43.2,181 43.2,189 41.6,196.4']],
  ['shin', 'M33.6,197 C34,203 35.6,208 36.6,212 L41.6,212 C42.6,208 44,203 44.6,197 C41,200 37,200 33.6,197 Z'],
  ['foot', 'M35.6,212 C34.6,216 35,219 37,220.6 L42,220.6 C44,219 44.6,216 43,212 Z']
];

const ANAT_SKIN = ['neck', 'hand', 'foot', 'knee', 'shin'];
const ANAT_COL = {
  p: { f: '#d9403b', s: '#9e2420', fb: 'rgba(110,10,10,.45)' },
  s: { f: '#f2a29b', s: '#c97c75', fb: 'rgba(140,50,45,.35)' },
  o: { f: '#d0d0d4', s: '#a9a9ae', fb: 'rgba(0,0,0,.14)' }
};
const NUM_RE = /(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g;
function mapPts(d, fn) { return d.replace(NUM_RE, (m, x, y) => fn(+x, +y).map(v => Math.round(v * 100) / 100).join(',')); }
function anatBody(list, cx, P, S, back) {
  const both = d => [mapPts(d, (x, y) => [x + cx - 50, y]), mapPts(d, (x, y) => [cx + 50 - x, y])];
  const headEl = '<ellipse cx="' + cx + '" cy="14" rx="9.4" ry="12.4"/><ellipse cx="' + (cx - 9.6) + '" cy="15.5" rx="1.8" ry="3.2"/><ellipse cx="' + (cx + 9.6) + '" cy="15.5" rx="1.8" ry="3.2"/>';
  const all = list.map(e => both(e[1]).map(d => '<path d="' + d + '"/>').join('')).join('') + headEl;
  let s = '<g fill="#3a3a3c" stroke="#3a3a3c" stroke-width="2.1" stroke-linejoin="round">' + all + '</g>' +
    '<g fill="#e4e4e6" stroke="#e4e4e6" stroke-width="1" stroke-linejoin="round">' + all + '</g>';
  const c = cx;
  s += '<path fill="#4a4a4e" d="' + (back
    ? 'M' + (c - 9.4) + ',15 C' + (c - 10) + ',3 ' + (c + 10) + ',3 ' + (c + 9.4) + ',15 C' + (c + 9) + ',21 ' + (c + 7) + ',24 ' + (c + 5) + ',25 C' + (c + 2) + ',24 ' + (c - 2) + ',24 ' + (c - 5) + ',25 C' + (c - 7) + ',24 ' + (c - 9) + ',21 ' + (c - 9.4) + ',15 Z'
    : 'M' + (c - 9.4) + ',13 C' + (c - 10.5) + ',0 ' + (c + 10.5) + ',0 ' + (c + 9.4) + ',13 C' + (c + 8) + ',8 ' + (c + 5) + ',6.5 ' + c + ',6.5 C' + (c - 5) + ',6.5 ' + (c - 8) + ',8 ' + (c - 9.4) + ',13 Z') + '"/>';
  list.forEach(e => {
    const k = e[0]; if (k === 'kneebase') return;
    const lvl = P.indexOf(k) >= 0 ? 'p' : S.indexOf(k) >= 0 ? 's' : 'o';
    if (lvl === 'o' && ANAT_SKIN.indexOf(k) >= 0) { both(e[1]).forEach(d => { s += '<path d="' + d + '" fill="#dcdcdf" stroke="#b3b3b8" stroke-width=".35"/>'; }); return; }
    const C = ANAT_COL[lvl];
    both(e[1]).forEach(d => { s += '<path d="' + d + '" fill="' + C.f + '" stroke="' + C.s + '" stroke-width=".4" stroke-linejoin="round"/>'; });
    (e[2] || []).forEach(f => both(f).forEach(d => { s += '<path d="' + d + '" fill="none" stroke="' + C.fb + '" stroke-width=".32" stroke-linecap="round"/>'; }));
  });
  return s;
}
function anatomySVG(primary, secondary) {
  const P = primary || [], S = secondary || [];
  const deep = P.indexOf('transverse') >= 0 ? 'p' : S.indexOf('transverse') >= 0 ? 's' : null;
  let hatch = '';
  if (deep) {
    const col = deep === 'p' ? '#b3201c' : '#d0706a';
    const d = 'M33.4,82 C38,84.4 44,85.4 49.4,85.4 L49.4,113 C44,112 38.4,108.6 33.8,103.4 Z';
    hatch = '<defs><pattern id="hx' + deep + '" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.3" height="3" fill="' + col + '"/></pattern></defs>' +
      [mapPts(d, (x, y) => [x + 5, y]), mapPts(d, (x, y) => [105 - x, y])].map(p => '<path d="' + p + '" fill="url(#hx' + deep + ')" opacity=".85"/>').join('');
  }
  return '<svg class="anat" viewBox="0 0 220 230" role="img" aria-label="Muscles sollicités, vue de face et de dos">' +
    '<rect width="220" height="230" rx="10" fill="#f6f6f8"/>' + anatBody(ANAT_FRONT, 55, P, S, false) + hatch + anatBody(ANAT_BACK, 165, P, S, true) +
    '<text x="55" y="228" text-anchor="middle" font-size="7" fill="#8e8e93">Face</text><text x="165" y="228" text-anchor="middle" font-size="7" fill="#8e8e93">Dos</text></svg>';
}

/* ---------- Personnage au trait (vue de profil) ---------- */
const FIG_INK = '#2b2b2e';
function V(a, b) { return [b[0] - a[0], b[1] - a[1]]; }
function vLen(v) { return Math.hypot(v[0], v[1]) || 1; }
function U(v) { const l = vLen(v); return [v[0] / l, v[1] / l]; }
function P(a, v, k) { return [a[0] + v[0] * k, a[1] + v[1] * k]; }
function f2(p) { return (Math.round(p[0] * 10) / 10) + ',' + (Math.round(p[1] * 10) / 10); }
/* Membre effilé de a vers b : largeurs wa/wb, renflement « bul » côté normal (sgn) au point t */
function limb(a, b, wa, wb, bul, sgn, t) {
  const u = U(V(a, b)), n = [-u[1], u[0]]; const len = vLen(V(a, b));
  t = t == null ? 0.4 : t; bul = bul || 0; sgn = sgn || 1;
  const m = P(a, u, len * t);
  const wm = wa + (wb - wa) * t;
  const a1 = P(a, n, wa / 2), a2 = P(a, n, -wa / 2), b1 = P(b, n, wb / 2), b2 = P(b, n, -wb / 2);
  const c1 = P(m, n, wm / 2 + (sgn > 0 ? bul : 0) + 0.6), c2 = P(m, n, -(wm / 2 + (sgn < 0 ? bul : 0) + 0.6));
  return ['M' + f2(a1) + ' Q' + f2(c1) + ' ' + f2(b1) + ' L' + f2(b2) + ' Q' + f2(c2) + ' ' + f2(a2) + ' Z', circ(a, wa / 2), circ(b, wb / 2)];
}
function circ(c, r) { return 'M' + f2([c[0] - r, c[1]]) + ' a' + r + ',' + r + ' 0 1,0 ' + (2 * r) + ',0 a' + r + ',' + r + ' 0 1,0 ' + (-2 * r) + ',0 Z'; }
/* Couche : contour (trait épais) puis remplissage → une seule silhouette propre */
function layer(paths, fill, extra) {
  const d = [].concat.apply([], paths.map(x => Array.isArray(x) ? x : [x])).filter(Boolean);
  return '<g  fill="' + FIG_INK + '">' + d.map(x => '<path d="' + x + '"/>').join('') + '</g>' +
    '<g fill="' + fill + '">' + d.map(x => '<path d="' + x + '"/>').join('') + '</g>' + (extra || '');
}
function hem(a, b, t, w) {
  // trait d'ourlet en travers du segment a→b, au point t
  const u = U(V(a, b)), n = [-u[1], u[0]], m = P(a, V(a, b), t);
  return '<path d="M' + f2(P(m, n, w / 2 + 0.4)) + ' L' + f2(P(m, n, -w / 2 - 0.4)) + '"  fill="none" stroke-linecap="round"/>';
}
function shoe(ankle, knee, fr, toeDir) {
  // chaussure : du talon vers les orteils, perpendiculaire au tibia, côté avant du corps
  const sh = U(V(knee, ankle));
  let d = toeDir || [-sh[1] * fr, sh[0] * fr];
  d = U(d);
  const heel = P(ankle, d, -2.2), toe = P(ankle, d, 8.5);
  return limb(heel, toe, 5.2, 3.6, 0.6, -1, 0.4);
}
function handPath(el, ha) {
  const u = U(V(el, ha));
  return limb(P(ha, u, -0.6), P(ha, u, 2.4), 3.8, 3, 0.4, 1, 0.5);
}
function head(j, fr) {
  const neckBase = P(j.sh, V(j.sh, j.head), 0.28);
  const up = U(V(neckBase, j.head)); const face = [up[1] * fr, -up[0] * fr]; // avant du visage
  const c = j.head, r = 6.6;
  let s = '';
  const neck = limb(neckBase, P(c, up, -2), 5.6, 4.6, 0, 1, 0.5);
  const skull = circ(P(c, face, -0.4), r);
  const jaw = limb(P(c, up, 0.5), P(P(c, face, 4.6), up, -3.6), 6.4, 3.2, 0, 1, 0.5);
  const nose = limb(P(P(c, face, 5.6), up, 0.4), P(P(c, face, 7.4), up, -0.8), 1.6, 1, 0, 1, 0.5);
  s += layer([neck, skull, jaw, nose], '#ffffff');
  // cheveux : calotte côté arrière / dessus
  const back = [-face[0], -face[1]];
  const h1 = P(P(c, face, 3.4), up, 5.2), h2 = P(P(c, back, 6.2), up, 3.6), h3 = P(P(c, back, 5.8), up, -2.4), h4 = P(c, back, 1.2);
  s += '<path d="M' + f2(h1) + ' Q' + f2(P(P(c, up, 9.2), back, 3.2)) + ' ' + f2(h2) + ' Q' + f2(P(P(c, back, 7.4), up, 0.6)) + ' ' + f2(h3) + ' Q' + f2(P(P(c, back, 3), up, 0)) + ' ' + f2(h4) + ' Q' + f2(P(P(c, up, 3.6), face, 1)) + ' ' + f2(h1) + ' Z" fill="' + FIG_INK + '"/>';
  // oreille + œil
  const ear = P(P(c, back, 1.2), up, -0.6);
  s += '<path d="' + circ(ear, 1.5) + '" fill="#fff" />';
  s += '<path d="' + circ(P(P(c, face, 3.8), up, 1.2), 0.55) + '" fill="' + FIG_INK + '"/>';
  return s;
}
function torso(j, fr, belly) {
  const u = U(V(j.sh, j.hip)), len = vLen(V(j.sh, j.hip)), n = [-u[1] * fr, u[0] * fr]; // n = avant du buste
  const at = (t, k) => P(P(j.sh, u, len * t), n, k);
  const waistF = 5.8 + (belly || 0) * 0.45;
  const d = 'M' + f2(at(-0.06, -1)) + ' Q' + f2(at(0.02, 6.8)) + ' ' + f2(at(0.2, 8.4)) +
    ' Q' + f2(at(0.42, 8.4)) + ' ' + f2(at(0.62, waistF)) + ' Q' + f2(at(0.86, waistF - 0.4)) + ' ' + f2(at(1.04, 5.2)) +
    ' Q' + f2(at(1.16, 0.5)) + ' ' + f2(at(1.06, -5.8)) + ' Q' + f2(at(0.95, -8.2)) + ' ' + f2(at(0.8, -5.4)) +
    ' Q' + f2(at(0.66, -4)) + ' ' + f2(at(0.45, -5.2)) + ' Q' + f2(at(0.18, -7.2)) + ' ' + f2(at(0.02, -5.4)) + ' Q' + f2(at(-0.08, -3.6)) + ' ' + f2(at(-0.06, -1)) + ' Z';
  return { d, at };
}
/* V4.2 — silhouette pleine, courbes fluides, sans contours : corps noir doux, membres arrière gris chaud,
 * zones qui travaillent en orange (selon les muscles principaux de l'exercice). */
const FIG = { body: '#262422', far: '#a39c92', hot: '#f26419', hotFar: '#f6a06b', skin: '#262422', bg: '#f7f3ec', floor: '#ebe4d8', line: '#d8cfc1' };
function hlFromMuscles(mus) {
  const p = (mus && mus.p) || []; const has = l => l.some(m => p.indexOf(m) >= 0);
  return {
    torso: has(['pecs', 'abs', 'obliques', 'transverse', 'serratus', 'lats', 'traps', 'rhomboids', 'lower_back']),
    arms: has(['triceps', 'biceps', 'forearms', 'delt_front', 'delt_rear']),
    upper: has(['delt_front', 'delt_rear', 'triceps', 'biceps', 'lats']),
    legs: has(['quads', 'hamstrings', 'calves']),
    hips: has(['glutes', 'hamstrings', 'lower_back'])
  };
}
function blob(paths, fill) { const d = [].concat.apply([], paths.map(x => Array.isArray(x) ? x : [x])).filter(Boolean); return '<path d="' + d.join(' ') + '" fill="' + fill + '"/>'; }
function figureSVG(j, fr, hl) {
  fr = fr || 1; hl = hl || {};
  const T = torso(j, fr, j.belly);
  let s = '';
  // membres arrière (gris chaud, ou orange clair s'ils travaillent)
  if (j.kn2 && j.ft2) s += blob([limb(j.hip, j.kn2, 10.4, 7.2, 1.4, fr, 0.35), limb(j.kn2, j.ft2, 7, 4.2, 1.8, -fr, 0.3), shoe(j.ft2, j.kn2, fr, j.toe2)], hl.legs ? FIG.hotFar : FIG.far);
  if (j.el2 && j.ha2) s += blob([limb(j.sh, j.el2, 6.6, 5, 1, fr, 0.4), limb(j.el2, j.ha2, 5, 3.6, 1, fr, 0.3), handPath(j.el2, j.ha2)], hl.arms ? FIG.hotFar : FIG.far) + (j.db2 ? dumbbellSVG(j.ha2) : '');
  // bassin + cuisse avant
  const pelvis = P(j.hip, U(V(j.hip, j.sh)), 6.5);
  const thigh = limb(j.hip, j.kn, 11, 7.6, 1.6, fr, 0.35), calf = limb(j.kn, j.ft, 7.4, 4.4, 2, -fr, 0.3);
  s += blob([limb(pelvis, j.hip, 13.4, 12.4, 0.6, -fr, 0.5)], hl.hips ? FIG.hot : FIG.body);
  s += blob([thigh, calf], hl.legs ? FIG.hot : FIG.body);
  s += blob([shoe(j.ft, j.kn, fr, j.toe)], FIG.body);
  // buste
  s += blob([T.d, circ(j.sh, 4.6)], hl.torso ? FIG.hot : FIG.body);
  // tête : cou + crâne lisse
  const neckBase = P(j.sh, V(j.sh, j.head), 0.28); const up = U(V(neckBase, j.head)); const face = [up[1] * fr, -up[0] * fr];
  s += blob([limb(neckBase, P(j.head, up, -2), 5.4, 4.6, 0, 1, 0.5), circ(P(j.head, face, -0.2), 6.6), limb(P(j.head, up, 0.6), P(P(j.head, face, 4.2), up, -3.4), 6.2, 3.4, 0, 1, 0.5)], FIG.body);
  // bras avant
  if (j.db) s += dumbbellSVG(j.ha);
  s += blob([limb(j.sh, j.el, 7, 5.2, 1.1, fr, 0.42)], hl.upper || hl.arms ? FIG.hot : FIG.body);
  s += blob([limb(j.el, j.ha, 5.4, 3.8, 1, fr, 0.3), handPath(j.el, j.ha)], hl.arms ? FIG.hot : FIG.body);
  // liseré clair pour détacher le bras du buste (lisibilité sans contour noir)
  s += '<path d="' + limb(j.sh, j.el, 7, 5.2, 1.1, fr, 0.42)[0] + '" fill="none" stroke="' + FIG.bg + '" stroke-width="0.9" opacity=".9"/>';
  return s;
}
function dumbbellSVG(p) {
  // haltère vu de bout : plaque hexagonale
  let pts = []; for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; pts.push(f2([p[0] + Math.cos(a) * 6.2, p[1] + Math.sin(a) * 6.2])); }
  let pi = []; for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; pi.push(f2([p[0] + Math.cos(a) * 3.6, p[1] + Math.sin(a) * 3.6])); }
  return '<path d="M' + pts.join(' L') + ' Z" fill="#4a4743"/><path d="M' + pi.join(' L') + ' Z" fill="#6d6964"/>';
}

const FLOOR = 104;
const WOOD = 'fill="#dccbb0"';
const METAL = 'fill="#b5afa6"';
const PROPS = {
  chair: { box: [6, 44, 38, 104], back: '<rect x="7.5" y="44" width="3.2" height="60" rx="1" ' + WOOD + '/><rect x="33" y="72" width="3" height="32" rx="1" ' + WOOD + '/><rect x="7" y="69" width="30.5" height="4.6" rx="1.6" ' + WOOD + '/><rect x="11" y="73" width="3" height="31" rx="1" ' + WOOD + '/>' },
  chairBack: { box: [18, 36, 52, 104], back: '<rect x="19.5" y="36" width="3.2" height="68" rx="1" ' + WOOD + '/><rect x="45" y="64" width="3" height="40" rx="1" ' + WOOD + '/><rect x="19" y="61" width="31" height="4.6" rx="1.6" ' + WOOD + '/><rect x="23" y="65" width="3" height="39" rx="1" ' + WOOD + '/>' },
  table: { box: [58, 34, 148, 104], back: '<rect x="63" y="40" width="3.6" height="64" rx="1" ' + WOOD + '/><rect x="140" y="40" width="3.6" height="64" rx="1" ' + WOOD + '/><rect x="58" y="34.5" width="90" height="5.5" rx="1.8" ' + WOOD + '/>' },
  bed: { box: [100, 64, 150, 104], back: '<rect x="104" y="76" width="3" height="28" rx="1" ' + WOOD + '/><rect x="144" y="76" width="3" height="28" rx="1" ' + WOOD + '/><rect x="101" y="72" width="49" height="5" rx="1.4" ' + WOOD + '/><rect x="101" y="64.5" width="49" height="8" rx="3.5" fill="#e3e7f0" />' },
  bedLow: { box: [94, 68, 150, 104], back: '<rect x="98" y="80" width="3" height="24" rx="1" ' + WOOD + '/><rect x="144" y="80" width="3" height="24" rx="1" ' + WOOD + '/><rect x="95" y="76" width="55" height="5" rx="1.4" ' + WOOD + '/><rect x="95" y="68.5" width="55" height="8" rx="3.5" fill="#e3e7f0" />' },
  bar: { box: [36, 6, 114, 20], back: '<rect x="38" y="8" width="3" height="10" ' + METAL + '/><rect x="109" y="8" width="3" height="10" ' + METAL + '/>', front: '<rect x="36" y="12.4" width="78" height="3.4" rx="1.7" ' + METAL + '/>' }
};
function poseBox(m) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9;
  [m.start, m.end].forEach(j => Object.keys(j).forEach(k => {
    const v = j[k]; if (!Array.isArray(v) || v.length !== 2 || k === 'toe' || k === 'toe2') return;
    const r = k === 'head' ? 11 : k === 'ft' || k === 'ft2' ? 10 : 8;
    x0 = Math.min(x0, v[0] - r); x1 = Math.max(x1, v[0] + r); y0 = Math.min(y0, v[1] - r);
  }));
  (m.props || []).forEach(p => { const b = PROPS[p] && PROPS[p].box; if (b) { x0 = Math.min(x0, b[0] - 2); x1 = Math.max(x1, b[2] + 2); y0 = Math.min(y0, b[1] - 2); } });
  const y1 = FLOOR + 5; let w = x1 - x0, h = y1 - y0;
  const ratio = 150 / 112;
  if (w / h < ratio) { const nw = h * ratio; x0 -= (nw - w) / 2; w = nw; } else { const nh = w / ratio; y0 -= nh - h; h = nh; }
  return [x0, y0, w, h];
}
function arrowSVG(from, to) {
  if (!from || !to) return '';
  const mx = (from[0] + to[0]) / 2 + (to[1] - from[1]) * 0.35, my = (from[1] + to[1]) / 2 - (to[0] - from[0]) * 0.35;
  const u = U(V([mx, my], to)), n = [-u[1], u[0]];
  const tip = P(to, u, 1), b1 = P(P(to, u, -4.6), n, 3), b2 = P(P(to, u, -4.6), n, -3);
  return '<path d="M' + f2(from) + ' Q' + f2([mx, my]) + ' ' + f2(P(to, u, -3)) + '" fill="none" stroke="#ffffff" stroke-width="4.4" stroke-linecap="round" opacity=".85"/>' +
    '<path d="M' + f2(from) + ' Q' + f2([mx, my]) + ' ' + f2(P(to, u, -3)) + '" fill="none" stroke="' + FIG.hot + '" stroke-width="2.2" stroke-linecap="round"/>' +
    '<path d="M' + f2(tip) + ' L' + f2(b1) + ' Q' + f2(P(to, u, -3.2)) + ' ' + f2(b2) + ' Z" fill="' + FIG.hot + '" stroke="#ffffff" stroke-width=".8" stroke-linejoin="round"/>' +
    '<circle cx="' + from[0] + '" cy="' + from[1] + '" r="1.8" fill="' + FIG.hot + '" stroke="#fff" stroke-width=".8"/>';
}
function panelSVG(m, pose, title, arrowPts, hl, ghost) {
  const b = m._box || (m._box = poseBox(m));
  const props = (m.props || []).map(p => PROPS[p]).filter(Boolean);
  return '<svg class="pose" viewBox="' + b.map(v => Math.round(v * 10) / 10).join(' ') + '" role="img" aria-label="' + title + '">' +
    '<rect x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="' + b[3] + '" fill="' + FIG.bg + '"/>' +
    '<ellipse cx="' + (b[0] + b[2] / 2) + '" cy="' + (FLOOR + 1.5) + '" rx="' + (b[2] * 0.42) + '" ry="2.2" fill="' + FIG.floor + '"/>' +
    '<line x1="' + b[0] + '" x2="' + (b[0] + b[2]) + '" y1="' + FLOOR + '" y2="' + FLOOR + '" stroke="' + FIG.line + '" stroke-width="0.8"/>' +
    props.map(p => p.back || '').join('') +
    (ghost ? '<g opacity=".16">' + figureSVG(ghost, m.fr, {}) + '</g>' : '') +
    figureSVG(pose, m.fr, hl) + props.map(p => p.front || '').join('') + arrowSVG(arrowPts && arrowPts[0], arrowPts && arrowPts[1]) + '</svg>';
}
function movementSVG(m, muscles) {
  if (!m) return '';
  const hl = hlFromMuscles(muscles);
  return '<div class="moves"><figure>' + panelSVG(m, m.start, 'Position de départ', null, hl) + '<figcaption><b>1</b> ' + (m.l1 || 'Départ') + '</figcaption></figure><figure>' +
    panelSVG(m, m.end, 'Position d\'arrivée', m.arrow, hl, m.start) + '<figcaption><b>2</b> ' + (m.l2 || 'Arrivée') + '</figcaption></figure></div>';
}

/* ---------- Poses ---------- */
const POSES = {
  pushFloor: { fr: -1, props: [], start: { head: [128, 61], sh: [118, 66], el: [119, 84], ha: [120, 103], hip: [72, 82], kn: [48, 91], ft: [22, 101] }, end: { head: [124, 88], sh: [114, 90], el: [102, 94], ha: [120, 103], hip: [70, 95], kn: [46, 98], ft: [22, 101] }, arrow: [[132, 66], [130, 86]], l1: 'Bras tendus, corps gainé', l2: 'Poitrine près du sol' },
  pushDecline: { fr: -1, props: ['chair'], start: { head: [126, 62], sh: [116, 66], el: [118, 85], ha: [120, 103], hip: [72, 68], kn: [48, 69], ft: [24, 70] }, end: { head: [123, 88], sh: [114, 90], el: [100, 93], ha: [120, 103], hip: [70, 80], kn: [47, 75], ft: [24, 70] }, arrow: [[132, 64], [130, 86]], l1: 'Pieds sur la chaise, bras tendus', l2: 'Poitrine vers le sol' },
  dips: { fr: -1, props: ['chairBack'], start: { head: [56, 22], sh: [52, 34], el: [48, 48], ha: [44, 62], hip: [58, 76], kn: [92, 80], ft: [98, 103] }, end: { head: [58, 42], sh: [54, 54], el: [32, 54], ha: [44, 62], hip: [60, 94], kn: [92, 94], ft: [98, 103] }, arrow: [[70, 34], [70, 54]], l1: 'Bras tendus, épaules basses', l2: 'Coudes à 90°' },
  rowInv: { fr: 1, props: ['table'], start: { head: [110, 73], sh: [100, 76], el: [100, 58], ha: [100, 40], hip: [56, 90], kn: [36, 96], ft: [18, 102] }, end: { head: [110, 47], sh: [100, 50], el: [84, 44], ha: [100, 40], hip: [56, 78], kn: [36, 91], ft: [18, 102] }, arrow: [[116, 78], [116, 52]], l1: 'Sous la table, bras tendus', l2: 'Poitrine au bord, omoplates serrées' },
  rowBent: { fr: -1, props: [], start: { head: [104, 40], sh: [94, 44], el: [94, 60], ha: [94, 76], hip: [52, 62], kn: [68, 84], ft: [62, 103], db: 1 }, end: { head: [104, 40], sh: [94, 44], el: [78, 50], ha: [84, 62], hip: [52, 62], kn: [68, 84], ft: [62, 103], db: 1 }, arrow: [[104, 78], [96, 62]], l1: 'Buste à 45°, dos plat', l2: 'Coudes vers les hanches' },
  rowOne: { fr: -1, props: ['bedLow'], start: { head: [104, 42], sh: [94, 46], el: [92, 62], ha: [92, 80], el2: [106, 58], ha2: [110, 72], hip: [56, 62], kn: [64, 84], ft: [58, 103], kn2: [96, 72], ft2: [126, 72], db: 1 }, end: { head: [104, 42], sh: [94, 46], el: [78, 50], ha: [84, 64], el2: [106, 58], ha2: [110, 72], hip: [56, 62], kn: [64, 84], ft: [58, 103], kn2: [96, 72], ft2: [126, 72], db: 1 }, arrow: [[80, 84], [72, 64]], l1: 'Genou et main sur le lit', l2: 'Haltère vers la hanche' },
  pullup: { fr: -1, props: ['bar'], start: { head: [80, 34], sh: [75, 42], el: [75, 28], ha: [75, 14], hip: [75, 80], kn: [68, 96], ft: [60, 102] }, end: { head: [80, 8], sh: [75, 24], el: [60, 24], ha: [75, 14], hip: [75, 62], kn: [68, 78], ft: [60, 86] }, arrow: [[96, 44], [96, 24]], l1: 'Suspendu, bras tendus', l2: 'Menton au-dessus de la barre' },
  pushIncline: { fr: -1, props: ['bed'], start: { head: [117, 47], sh: [108, 52], el: [110, 60], ha: [112, 68], hip: [64, 78], kn: [42, 90], ft: [20, 103] }, end: { head: [115, 62], sh: [106, 66], el: [96, 64], ha: [112, 68], hip: [63, 84], kn: [41, 94], ft: [20, 103] }, arrow: [[124, 50], [122, 64]], l1: 'Mains sur le lit, serrées', l2: 'Poitrine vers le lit' },
  curl: { fr: -1, props: [], start: { head: [68, 16], sh: [68, 30], el: [79, 49], ha: [82, 70], hip: [68, 64], kn: [69, 84], ft: [68, 103], db: 1 }, end: { head: [68, 16], sh: [68, 30], el: [79, 49], ha: [96, 36], hip: [68, 64], kn: [69, 84], ft: [68, 103], db: 1 }, arrow: [[96, 72], [104, 40]], l1: 'Bras tendu, coude collé', l2: 'Haltère à l\'épaule' },
  plank: { fr: -1, props: [], start: { head: [122, 80], sh: [112, 84], el: [112, 103], ha: [128, 103], hip: [70, 92], kn: [52, 103], ft: [28, 103] }, end: { head: [122, 80], sh: [112, 84], el: [112, 103], ha: [128, 103], hip: [66, 93], kn: [43, 97], ft: [20, 102] }, l1: 'Mise en place sur les genoux', l2: 'Corps aligné, bassin rentré' },
  plankHigh: { fr: -1, props: ['chair'], start: { head: [122, 80], sh: [112, 84], el: [112, 103], ha: [128, 103], hip: [70, 92], kn: [52, 103], ft: [28, 103] }, end: { head: [122, 80], sh: [112, 84], el: [112, 103], ha: [128, 103], hip: [66, 77], kn: [44, 73], ft: [24, 70] }, l1: 'Mise en place', l2: 'Pieds sur la chaise, aligné' },
  deadbug: { fr: -1, props: [], start: { head: [26, 96], sh: [38, 98], el: [38, 80], ha: [38, 62], el2: [42, 80], ha2: [42, 62], hip: [88, 98], kn: [88, 72], ft: [112, 72], kn2: [90, 72], ft2: [114, 72] }, end: { head: [26, 96], sh: [38, 98], el: [24, 88], ha: [8, 96], el2: [42, 80], ha2: [42, 62], hip: [88, 98], kn: [114, 92], ft: [140, 98], kn2: [90, 72], ft2: [114, 72] }, arrow: [[38, 58], [12, 88]], l1: 'Dos plaqué, genoux à 90°', l2: 'Bras et jambe opposés s\'allongent' },
  hollow: { fr: -1, props: [], start: { head: [26, 96], sh: [38, 98], el: [56, 97], ha: [74, 97], hip: [88, 98], kn: [100, 84], ft: [116, 101] }, end: { head: [32, 82], sh: [42, 90], el: [58, 88], ha: [74, 86], hip: [88, 98], kn: [96, 78], ft: [118, 82] }, arrow: [[30, 104], [30, 80]], l1: 'Allongé, bas du dos au sol', l2: 'Épaules et pieds décollés' },
  sideplank: { fr: -1, props: [], start: { head: [20, 70], sh: [32, 80], el: [32, 101], ha: [46, 101], el2: [52, 80], ha2: [70, 90], hip: [80, 99], kn: [104, 100], ft: [130, 101] }, end: { head: [20, 70], sh: [32, 80], el: [32, 101], ha: [46, 101], el2: [52, 78], ha2: [72, 84], hip: [82, 87], kn: [106, 94], ft: [132, 101] }, arrow: [[84, 108], [84, 90]], l1: 'Coude sous l\'épaule', l2: 'Bassin monté, corps aligné' },
  sideplankKnee: { fr: -1, props: [], start: { head: [20, 70], sh: [32, 80], el: [32, 101], ha: [46, 101], el2: [52, 80], ha2: [70, 90], hip: [78, 99], kn: [102, 100], ft: [84, 101], toe: [-1, 0] }, end: { head: [20, 70], sh: [32, 80], el: [32, 101], ha: [46, 101], el2: [52, 78], ha2: [72, 84], hip: [78, 89], kn: [102, 99], ft: [84, 101], toe: [-1, 0] }, arrow: [[80, 108], [80, 92]], l1: 'Sur les genoux', l2: 'Bassin monté' },
  // V5.2 (N3-15) — jambes
  splitSquat: { fr: -1, props: ['chair'], start: { head: [76, 14], sh: [76, 28], el: [78, 46], ha: [80, 62], hip: [74, 62], kn: [86, 82], ft: [92, 103], kn2: [50, 72], ft2: [26, 70], db: 1 }, end: { head: [78, 32], sh: [77, 46], el: [79, 64], ha: [81, 80], hip: [70, 80], kn: [94, 82], ft: [92, 103], kn2: [56, 100], ft2: [26, 70], db: 1 }, arrow: [[98, 22], [98, 44]], l1: 'Pied arrière sur la chaise, buste droit', l2: 'Genou arrière près du sol' },
  rdl: { fr: -1, props: [], start: { head: [68, 16], sh: [68, 30], el: [70, 48], ha: [72, 64], hip: [66, 62], kn: [69, 83], ft: [68, 103], db: 1 }, end: { head: [104, 54], sh: [94, 56], el: [94, 72], ha: [94, 86], hip: [54, 62], kn: [62, 83], ft: [64, 103], db: 1 }, arrow: [[112, 44], [112, 64]], l1: 'Debout, haltères devant les cuisses', l2: 'Fesses en arrière, dos plat' },
  vacuum: { fr: -1, props: [], start: { head: [74, 16], sh: [74, 30], el: [76, 50], ha: [78, 68], hip: [74, 66], kn: [75, 85], ft: [74, 103], belly: 9 }, end: { head: [74, 16], sh: [74, 30], el: [76, 50], ha: [78, 68], hip: [74, 66], kn: [75, 85], ft: [74, 103], belly: -6 }, arrow: [[100, 48], [86, 48]], l1: 'Expire tout l\'air', l2: 'Nombril rentré vers la colonne' }
};

/* ---------- Guides ---------- */
const POSTURE_BASE = ['Avant chaque série : souffle longuement pour abaisser les côtes basses (anti rib flare), puis garde-les « rangées ».', 'Bas du dos neutre ou plaqué : jamais de cambrure pour aller plus loin.'];
const EX_INFO = {
  push: {
    muscles: { p: ['pecs', 'delt_front', 'triceps'], s: ['abs', 'transverse', 'serratus'] },
    variants: {
      0: { pose: 'pushFloor', video: 'pompes classiques bonne exécution' },
      1: { pose: 'pushDecline', video: 'pompes déclinées pieds surélevés bonne exécution', why: 'Pieds surélevés : plus de travail sur le haut des pectoraux, la zone qui « remplit » le creux du sternum (pectus). Sans matériel, et ton bas du dos reste protégé si tu restes gainé.' },
      2: { pose: 'dips', video: 'dips entre deux chaises bonne exécution', muscles: { p: ['pecs', 'triceps'], s: ['delt_front'] } },
      3: { pose: 'dips', video: 'dips lestés sac à dos', muscles: { p: ['pecs', 'triceps'], s: ['delt_front'] } }
    },
    setup: ['Pieds sur une chaise stable, calée contre un mur.', 'Mains un peu plus larges que les épaules, doigts vers l\'avant.', 'Corps gainé de la tête aux talons : fessiers serrés, ventre rentré.'],
    path: 'Descends la poitrine entre les mains, coudes à environ 45° du corps, puis repousse le sol.',
    tempo: '2 s de descente, 1 s pour remonter (3 s de descente en tempo lent).',
    breath: 'Inspire en descendant, expire fort en poussant.',
    posture: ['En bas, serre les omoplates et garde-les basses : la poitrine s\'ouvre.', 'Rentre les côtes basses avant de descendre : le ventre ne « pend » pas.'],
    errors: ['Bassin qui s\'affaisse (bas du dos creusé).', 'Coudes écartés à 90° du corps.', 'Tête qui plonge vers l\'avant.']
  },
  pull: {
    muscles: { p: ['lats', 'rhomboids', 'traps', 'delt_rear'], s: ['biceps', 'forearms', 'glutes', 'lower_back'] },
    variants: {
      0: { pose: 'rowInv', video: 'rowing inversé sous une table bonne exécution', why: 'Le rowing inversé charge environ 60 % de ton poids du corps : plus lourd que tes haltères de 12 kg. C\'est l\'exercice n°1 pour tirer les épaules en arrière et ouvrir la cage thoracique.' },
      1: { pose: 'rowBent', video: 'rowing buste penché haltères bonne exécution', setup: ['Pieds largeur de hanches, genoux légèrement fléchis.', 'Penche le buste à 45° en poussant les hanches en arrière, dos plat.', 'Haltères bras tendus sous les épaules.'], path: 'Tire les haltères vers le bas des côtes, coudes près du corps, pause 1 s, puis redescends.' },
      2: { pose: 'rowOne', video: 'rowing unilatéral haltère appui banc bonne exécution', setup: ['Genou et main du même côté sur le lit, dos plat.', 'Haltère bras tendu sous l\'épaule.'], path: 'Tire l\'haltère vers la hanche (pas vers l\'épaule), pause 1 s, descente lente.' },
      3: { pose: 'pullup', video: 'tractions bonne exécution débutant', muscles: { p: ['lats', 'biceps', 'rhomboids'], s: ['forearms', 'delt_rear', 'abs'] }, setup: ['Mains en pronation, un peu plus larges que les épaules.', 'Pars bras tendus, épaules engagées (pas « pendues »).'], path: 'Monte en tirant les coudes vers les poches, menton au-dessus de la barre, puis redescends lentement.' }
    },
    setup: ['Allonge-toi sous une table solide (teste-la avant !).', 'Mains au bord de la table, largeur d\'épaules, bras tendus.', 'Talons au sol, corps droit et gainé.'],
    path: 'Tire la poitrine vers le bord de la table, coudes vers les hanches, puis redescends bras tendus.',
    tempo: '1 s pour monter, 1 s de pause en haut (omoplates serrées), 2 s de descente.',
    breath: 'Expire en tirant, inspire en redescendant.',
    posture: ['Serre les omoplates comme pour tenir un crayon entre elles : c\'est LE geste anti-épaules enroulées.', 'Poitrine vers la table, pas le menton. Épaules loin des oreilles.'],
    errors: ['Hausser les épaules.', 'Cambrer ou casser les hanches pour tricher.', 'Aller trop vite, sans pause en haut.']
  },
  close: {
    muscles: { p: ['triceps', 'pecs'], s: ['delt_front', 'abs', 'transverse'] },
    variants: {
      0: { pose: 'pushIncline', video: 'pompes inclinées prise serrée bonne exécution' },
      1: { pose: 'pushFloor', video: 'pompes serrées triceps bonne exécution', why: 'Prise serrée : triceps et intérieur des pectoraux, ce qui épaissit le centre de la poitrine.' },
      2: { pose: 'pushFloor', video: 'pompes diamant bonne exécution' },
      3: { pose: 'pushDecline', video: 'pompes diamant pieds surélevés' }
    },
    setup: ['Mains sous les épaules ou un peu plus serrées (en diamant : pouces et index qui se touchent).', 'Corps en planche, fessiers serrés.'],
    path: 'Descends en gardant les coudes qui frôlent le corps, puis repousse jusqu\'aux bras tendus.',
    tempo: '2 s de descente, 1 s de poussée.',
    breath: 'Inspire en descendant, expire en poussant.',
    posture: ['Gainage total : aucune vague dans le dos.', 'Pousse le sol loin de toi en haut pour écarter les omoplates (dentelé).'],
    errors: ['Coudes qui s\'ouvrent.', 'Bassin qui monte ou descend.', 'Amplitude partielle.']
  },
  curl: {
    muscles: { p: ['biceps'], s: ['forearms', 'delt_front'] },
    variants: { 0: { pose: 'curl', video: 'curl biceps alterné haltères bonne exécution', why: '12 kg suffisent pour 10 à 12 reps propres. La progression passe par le tempo lent et les variantes, pas par la charge.' }, 1: { pose: 'curl', video: 'curl marteau haltères bonne exécution' }, 2: { pose: 'curl', video: 'curl concentré haltère bonne exécution' }, 3: { pose: 'curl', video: 'curl biceps tempo lent' } },
    setup: ['Debout, pieds largeur de hanches, genoux souples.', 'Coudes collés aux flancs, paumes vers l\'avant.'],
    path: 'Monte un haltère jusqu\'à l\'épaule, redescends lentement, puis l\'autre bras.',
    tempo: '1 s de montée, 2 à 3 s de descente.',
    breath: 'Expire en montant, inspire en descendant.',
    posture: ['Côtes rentrées : ne bascule pas le buste en arrière pour aider.', 'Épaules basses et en arrière pendant toute la série.'],
    errors: ['Balancer le corps.', 'Coudes qui avancent.', 'Redescendre en chute libre.']
  },
  plank: {
    muscles: { p: ['abs', 'transverse'], s: ['obliques', 'delt_front', 'glutes', 'quads'] },
    variants: { 0: { pose: 'plank', video: 'planche gainage bonne exécution' }, 1: { pose: 'plank', video: 'planche RKC gainage' }, 2: { pose: 'plankHigh', video: 'planche pieds surélevés gainage' } },
    setup: ['Coudes sous les épaules, avant-bras parallèles.', 'Pieds joints ou largeur de hanches.'],
    path: 'Tiens la position sans bouger : bassin légèrement rentré (rétroversion), fessiers serrés.',
    tempo: 'Tenue de 45 à 60 s.', breath: 'Respire lentement par le ventre, sans relâcher le gainage.',
    posture: ['Rentre le bassin (comme pour remonter le pubis) : le bas du dos s\'aplatit.', 'Repousse le sol avec les avant-bras : le haut du dos s\'arrondit légèrement.'],
    errors: ['Bassin trop haut ou qui s\'affaisse.', 'Retenir sa respiration.', 'Regarder devant (nuque cassée).']
  },
  hollow: {
    muscles: { p: ['transverse', 'abs'], s: ['obliques'] },
    variants: { 0: { pose: 'deadbug', video: 'dead bug exercice bonne exécution', why: 'Le dead bug apprend à garder les côtes basses et le bas du dos plaqués pendant que les membres bougent : c\'est l\'exercice le plus ciblé contre le rib flare.' }, 1: { pose: 'deadbug', video: 'dead bug talon au sol' }, 2: { pose: 'deadbug', video: 'dead bug jambe tendue bas du dos plaqué' } },
    setup: ['Sur le dos, bras tendus vers le plafond, hanches et genoux à 90°.', 'Expire et plaque le bas du dos au sol : il ne décolle plus.'],
    path: 'Allonge lentement un bras derrière la tête et la jambe opposée vers le sol, reviens, change de côté.',
    tempo: '3 s pour allonger, 1 s de retour. Tenue totale de 30 à 45 s.', breath: 'Expire longuement pendant que les membres s\'éloignent.',
    posture: ['Le bas du dos colle au sol du début à la fin. S\'il décolle, réduis l\'amplitude.', 'Côtes basses vers le bassin : imagine fermer une fermeture éclair du nombril au sternum.'],
    errors: ['Dos qui se cambre quand la jambe descend.', 'Mouvement rapide.', 'Bloquer la respiration.']
  },
  side: {
    muscles: { p: ['obliques', 'transverse'], s: ['glutes', 'delt_front', 'abs'] },
    variants: { 0: { pose: 'sideplankKnee', video: 'planche latérale genoux' }, 1: { pose: 'sideplank', video: 'planche latérale bonne exécution' }, 2: { pose: 'sideplank', video: 'planche latérale élévation jambe' } },
    setup: ['Coude sous l\'épaule, avant-bras au sol.', 'Pieds empilés (ou genoux au sol en version facile).'],
    path: 'Monte le bassin jusqu\'à aligner épaule, hanche et pied. Tiens, puis change de côté.',
    tempo: 'Tenue de 30 à 45 s par côté.', breath: 'Respiration lente et continue.',
    posture: ['Isométrique au poids du corps : renforce sans épaissir la taille (aucune charge, aucune flexion latérale lestée).', 'Côtes rentrées, bassin qui ne bascule pas vers l\'arrière.'],
    errors: ['Hanche qui descend.', 'Épaule qui s\'écrase vers l\'oreille.', 'Buste tourné vers le sol.']
  },
  bulgarian: {
    muscles: { p: ['quads', 'glutes'], s: ['hamstrings', 'calves', 'abs'] },
    variants: {
      0: { pose: 'splitSquat', video: 'fentes bulgares poids du corps bonne exécution' },
      1: { pose: 'splitSquat', video: 'fentes bulgares haltère bonne exécution', why: 'Une jambe à la fois : avec seulement 12 kg, chaque jambe porte presque tout ton poids. Gros travail des cuisses et des fessiers, sans charger le dos.' },
      2: { pose: 'splitSquat', video: 'fentes bulgares deux haltères' },
      3: { pose: 'splitSquat', video: 'fentes bulgares tempo lent' }
    },
    setup: ['Chaise stable calée contre un mur (ou le bord du lit), derrière toi.', 'Pose le dessus du pied arrière sur l\'assise ; le pied avant à un grand pas devant.', 'Haltère(s) bras tendus le long du corps, buste droit.'],
    path: 'Descends tout droit en pliant les deux genoux jusqu\'à ce que le genou arrière frôle le sol, puis remonte en poussant dans le talon avant. Toutes les reps d\'une jambe, puis l\'autre.',
    tempo: '2 s de descente, 1 s pour remonter (3 s de descente en tempo lent).',
    breath: 'Inspire en descendant, expire en remontant.',
    posture: ['Côtes rangées, buste droit ou un peu penché vers l\'avant : jamais de cambrure.', 'Genou avant dans l\'axe du pied : il ne rentre pas vers l\'intérieur.'],
    errors: ['Pied avant trop près de la chaise : le talon décolle.', 'Genou avant qui part vers l\'intérieur.', 'Rebondir en bas.']
  },
  rdl: {
    muscles: { p: ['hamstrings', 'glutes'], s: ['lower_back', 'forearms', 'traps'] },
    variants: {
      0: { pose: 'rdl', video: 'soulevé de terre jambes tendues haltères bonne exécution', why: 'L\'arrière des cuisses et les fessiers, et tu apprends à plier aux hanches dos plat : utile pour la posture et pour ramasser quelque chose sans te faire mal.' },
      1: { pose: 'rdl', video: 'soulevé de terre roumain unilatéral haltère' },
      2: { pose: 'rdl', video: 'soulevé de terre unilatéral deux haltères' },
      3: { pose: 'rdl', video: 'soulevé de terre jambes tendues tempo lent' }
    },
    setup: ['Debout, pieds largeur de hanches, genoux légèrement fléchis (ils le restent).', 'Un haltère de 12 kg dans chaque main, devant les cuisses.'],
    path: 'Pousse les fesses vers l\'arrière en faisant glisser les haltères le long des cuisses jusqu\'à mi-tibia, dos plat, puis remonte en serrant les fessiers.',
    tempo: '3 s de descente, 1 s pour remonter.',
    breath: 'Inspire en descendant, expire en remontant.',
    posture: ['Dos plat du début à la fin : s\'il s\'arrondit, arrête-toi plus haut.', 'Haltères collés aux jambes, épaules en arrière.', 'En haut, finis debout fessiers serrés, sans cambrer ni pousser le bassin en avant.'],
    errors: ['Dos rond.', 'Plier les genoux comme un squat.', 'Haltères qui s\'éloignent des jambes.']
  },
  vacuum: {
    muscles: { p: ['transverse'], s: ['abs'] },
    variants: { 0: { pose: 'vacuum', video: 'stomach vacuum exercice bonne exécution' } },
    setup: ['Debout ou à 4 pattes, à jeun le matin.'],
    path: 'Expire tout l\'air, puis rentre le nombril vers la colonne au maximum et tiens, sans respirer, 15 à 20 s.',
    tempo: '4 à 5 tenues de 15 à 20 s, avec 30 s de récupération.', breath: 'Apnée poumons vides pendant la tenue, puis inspire calmement.',
    posture: ['Travaille la « ceinture » profonde : resserre visuellement la taille et aide à ranger les côtes.'],
    errors: ['Rentrer le ventre en gardant de l\'air (ça ne travaille pas le transverse).', 'Hausser les épaules.']
  }
};
/* V5.5 — poses des nouveaux exercices (kot sans poids / maison 12 kg) */
PROPS.stool = { box: [48, 80, 88, 104], back: '<rect x="52" y="85" width="3" height="19" rx="1" ' + WOOD + '/><rect x="81" y="85" width="3" height="19" rx="1" ' + WOOD + '/><rect x="49" y="80.5" width="38" height="4.8" rx="1.6" ' + WOOD + '/>' };
PROPS.step = { box: [52, 94, 92, 104], back: '<rect x="54" y="95" width="36" height="9" rx="1.6" ' + WOOD + '/>' };
PROPS.bedL = { box: [0, 66, 40, 104], back: '<rect x="4" y="78" width="3" height="26" rx="1" ' + WOOD + '/><rect x="34" y="78" width="3" height="26" rx="1" ' + WOOD + '/><rect x="1" y="74" width="39" height="5" rx="1.4" ' + WOOD + '/><rect x="1" y="66.5" width="39" height="8" rx="3.5" fill="#e3e7f0" />' };
Object.assign(POSES, {
  splitSquatBed: Object.assign({}, POSES.splitSquat, { props: ['bedL'], l1: 'Pied arrière sur le lit, buste droit' }),
  squat: { fr: -1, props: [], start: { head: [68, 16], sh: [68, 30], el: [70, 48], ha: [72, 64], hip: [68, 64], kn: [69, 84], ft: [68, 103] }, end: { head: [80, 44], sh: [75, 56], el: [94, 58], ha: [114, 58], hip: [56, 84], kn: [76, 84], ft: [68, 103] }, arrow: [[96, 20], [96, 42]], l1: 'Debout, pieds largeur d\'épaules', l2: 'Fesses en arrière, talons au sol' },
  lunge: { fr: -1, props: [], start: { head: [68, 16], sh: [68, 30], el: [70, 48], ha: [72, 64], hip: [68, 64], kn: [69, 84], ft: [68, 103], kn2: [67, 84], ft2: [66, 103] }, end: { head: [64, 30], sh: [64, 44], el: [66, 62], ha: [68, 78], hip: [64, 78], kn: [83, 84], ft: [82, 103], kn2: [56, 98], ft2: [38, 101] }, arrow: [[92, 24], [92, 46]], l1: 'Debout, pieds joints', l2: 'Grand pas en arrière, genou arrière près du sol' },
  bridge: { fr: -1, props: [], start: { head: [24, 96], sh: [36, 98], el: [52, 100], ha: [66, 101], hip: [70, 98], kn: [86, 86], ft: [98, 101] }, end: { head: [24, 96], sh: [36, 98], el: [52, 100], ha: [66, 101], hip: [68, 82], kn: [88, 82], ft: [98, 101] }, arrow: [[72, 108], [72, 88]], l1: 'Sur le dos, genoux pliés, pieds à plat', l2: 'Fesses serrées, bassin monté' },
  hipThrust: { fr: 1, props: ['bedLow'], start: { head: [112, 65], sh: [100, 72], el: [114, 75], ha: [128, 73], hip: [76, 94], kn: [54, 86], ft: [48, 103] }, end: { head: [112, 65], sh: [100, 72], el: [114, 75], ha: [128, 73], hip: [70, 78], kn: [50, 80], ft: [48, 103] }, arrow: [[74, 108], [72, 84]], l1: 'Haut du dos sur le bord du lit', l2: 'Bassin monté, fesses serrées' },
  hamSlide: { fr: -1, props: [], start: { head: [22, 96], sh: [34, 98], el: [50, 100], ha: [64, 101], hip: [66, 90], kn: [86, 96], ft: [106, 101] }, end: { head: [22, 96], sh: [34, 98], el: [50, 100], ha: [64, 101], hip: [64, 82], kn: [84, 78], ft: [90, 100] }, arrow: [[112, 110], [94, 110]], l1: 'Bassin levé, talons sur la serviette', l2: 'Ramène les talons, hanches hautes' },
  calf: { fr: -1, props: ['step'], start: { head: [72, 8], sh: [72, 22], el: [74, 40], ha: [76, 56], hip: [72, 56], kn: [73, 75], ft: [72, 90] }, end: { head: [74, 1], sh: [74, 15], el: [76, 33], ha: [78, 49], hip: [74, 49], kn: [75, 68], ft: [75, 85], toe: [0.55, 1] }, arrow: [[96, 30], [96, 14]], l1: 'Avant du pied sur la marche', l2: 'Monte sur la pointe, redescends lentement' },
  breath: { fr: 1, props: ['chair'], start: { head: [106, 96], sh: [92, 98], el: [84, 90], ha: [72, 92], hip: [58, 99], kn: [54, 79], ft: [36, 68], belly: 6 }, end: { head: [106, 96], sh: [92, 98], el: [84, 90], ha: [72, 92], hip: [58, 99], kn: [54, 79], ft: [36, 68], belly: -4 }, arrow: [[78, 80], [78, 90]], l1: 'Pieds sur la chaise, genoux à 90°', l2: 'Souffle tout l\'air, côtes vers le bas' },
  birddog: { fr: -1, props: [], start: { head: [108, 58], sh: [96, 64], el: [96, 82], ha: [96, 100], el2: [94, 82], ha2: [94, 100], hip: [62, 80], kn: [62, 100], ft: [40, 102], kn2: [60, 100], ft2: [38, 102] }, end: { head: [108, 58], sh: [96, 64], el: [114, 62], ha: [132, 60], el2: [94, 82], ha2: [94, 100], hip: [62, 80], kn: [62, 100], ft: [40, 102], kn2: [42, 79], ft2: [20, 78] }, arrow: [[120, 76], [134, 64]], l1: 'À quatre pattes, dos plat', l2: 'Bras et jambe opposés tendus, 3 s' },
  pike: { fr: -1, props: [], start: { head: [108, 88], sh: [98, 82], el: [110, 90], ha: [122, 103], hip: [70, 67], kn: [60, 85], ft: [50, 103] }, end: { head: [114, 99], sh: [102, 92], el: [117, 86], ha: [122, 103], hip: [74, 70], kn: [62, 86], ft: [50, 103] }, arrow: [[130, 74], [130, 94]], l1: 'Fesses hautes, bras tendus', l2: 'La tête descend entre les mains' },
  ytw: { fr: -1, props: [], start: { head: [124, 95], sh: [112, 99], el: [130, 100], ha: [148, 101], hip: [76, 100], kn: [54, 101], ft: [32, 102] }, end: { head: [125, 92], sh: [112, 97], el: [130, 92], ha: [147, 86], hip: [76, 100], kn: [54, 101], ft: [32, 102] }, arrow: [[152, 102], [150, 86]], l1: 'À plat ventre, front sur le tapis', l2: 'Bras décollés : Y, puis T, puis W' },
  floorPress: { fr: 1, props: [], start: { head: [126, 96], sh: [114, 98], el: [114, 80], ha: [114, 62], hip: [80, 99], kn: [62, 84], ft: [52, 103], db: 1 }, end: { head: [126, 96], sh: [114, 98], el: [100, 101], ha: [102, 82], hip: [80, 99], kn: [62, 84], ft: [52, 103], db: 1 }, arrow: [[126, 64], [126, 82]], l1: 'Couché, bras tendus vers le plafond', l2: 'Les coudes touchent le sol' },
  press: { fr: -1, props: ['stool'], start: { head: [66, 31], sh: [66, 45], el: [74, 61], ha: [76, 43], hip: [66, 79], kn: [86, 80], ft: [88, 103], db: 1 }, end: { head: [66, 31], sh: [66, 45], el: [70, 27], ha: [70, 9], hip: [66, 79], kn: [86, 80], ft: [88, 103], db: 1 }, arrow: [[92, 44], [92, 14]], l1: 'Assis, haltères à hauteur d\'épaules', l2: 'Pousse au-dessus de la tête, côtes rentrées' }
});
/* SP-07 — dessins d'un niveau d'échelle (départ → arrivée), zones de travail en orange */
function ladderDemoSVG(poseKey, musclesP, kg) {
  let m = POSES[poseKey]; if (!m) return '';
  if (!kg) m = Object.assign({}, m, { _box: null, start: Object.assign({}, m.start, { db: 0, db2: 0 }), end: Object.assign({}, m.end, { db: 0, db2: 0 }) }); // sans haltères (kot)
  const map = { pecs: ['pecs'], dos: ['lats'], epaules: ['delt_front'], quads: ['quads'], fessiers: ['glutes'], ischios: ['hamstrings'], biceps: ['biceps'], triceps: ['triceps'], mollets: ['calves'], gainage: ['abs'] };
  return movementSVG(m, { p: [].concat.apply([], (musclesP || []).map(k => map[k] || [])), s: [] });
}

const CIRCUIT_MAP = { plank: 'plank', hollow: 'hollow', side: 'side' };

function exerciseSheetData(ex) {
  // renvoie la liste des « fiches » (une par station pour le circuit)
  if (ex.kind === 'circuit') return ex.stations.map(st => buildSheet(CIRCUIT_MAP[st.key], st.variant, st.variants[st.variant], st.min + '–' + st.max + ' s'));
  if (!EX_INFO[ex.id]) return [{ title: exerciseLabel(ex), custom: true, video: exerciseLabel(ex) + ' bonne exécution' }];
  return [buildSheet(ex.id, ex.variant, exerciseLabel(ex), null)];
}
function buildSheet(key, variant, title, target) {
  const base = EX_INFO[key]; const v = (base.variants && base.variants[variant]) || {};
  const muscles = v.muscles || base.muscles;
  return {
    key, title, target,
    muscles, move: POSES[v.pose || Object.values(base.variants)[0].pose],
    setup: v.setup || base.setup, path: v.path || base.path, tempo: v.tempo || base.tempo, breath: v.breath || base.breath,
    posture: (v.postureExtra || []).concat(base.posture, POSTURE_BASE.slice(0, 1)), errors: base.errors,
    why: v.why || null, video: v.video || title
  };
}
function videoURL(q) { return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q); }

/* ---------- Échauffement express (≈ 3 min 45) ---------- */
const WARMUP = [
  { n: 'Respiration 90/90', d: 45, txt: '5 respirations lentes', cue: 'Sur le dos, pieds au mur, genoux à 90°. Expire longuement : sens les côtes basses descendre et le bas du dos se plaquer.' },
  { n: 'Rotations thoraciques à 4 pattes', d: 45, txt: '6 par côté', cue: 'Une main derrière la tête, ouvre le coude vers le plafond en suivant du regard. Ouvre la poitrine (pectus).' },
  { n: 'Glissés au mur (wall slides)', d: 40, txt: '10 reps', cue: 'Dos et avant-bras contre le mur, monte les bras en gardant les côtes basses et le dos plaqué.' },
  { n: 'Mobilité des poignets', d: 30, txt: '30 s', cue: 'Cercles de poignets, puis bascules avant-arrière en appui sur les paumes.' },
  { n: 'Activation du transverse : dead bug', d: 40, txt: '5 par côté', cue: 'Lent et contrôlé, le bas du dos ne décolle jamais.' },
  { n: 'Série d\'approche', d: 25, txt: '8 pompes faciles', cue: 'Pompes inclinées, mains sur le lit, pour préparer épaules et coudes.' }
];

if (typeof module !== 'undefined') module.exports = { anatomySVG, movementSVG, figureSVG, POSES, EX_INFO, WARMUP, exerciseSheetData, videoURL, ladderDemoSVG };
