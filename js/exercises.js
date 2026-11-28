/* Fiches exercices : muscles (schéma face/dos), mouvement (départ → arrivée), placement, posture, erreurs.
 * Tout est dessiné en SVG : net, léger, disponible hors ligne.
 */

/* ---------- Schéma anatomique ---------- */
const MUSCLE_NAMES = {
  pecs: 'Pectoraux', delt_front: 'Deltoïdes avant', delt_rear: 'Deltoïdes arrière', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Avant-bras',
  abs: 'Grand droit (abdos)', obliques: 'Obliques', transverse: 'Transverse (profond)', quads: 'Quadriceps', traps: 'Trapèzes', rhomboids: 'Rhomboïdes (milieu du dos)',
  lats: 'Grand dorsal', lower_back: 'Lombaires', glutes: 'Fessiers', hamstrings: 'Ischio-jambiers', calves: 'Mollets', serratus: 'Dentelé'
};
function mirror(d, cx) {
  // symétrise un chemin (coordonnées absolues « x,y ») autour de x = cx
  return d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (m, x, y) => (2 * cx - parseFloat(x)) + ',' + y);
}
const FRONT = {
  delt_front: 'M24,41 Q19,47 20,58 L27,57 Q29,47 35,41 Z',
  pecs: 'M36,40 Q44,38 49,40 L49,59 Q40,63 31,58 Q29,48 36,40 Z',
  serratus: 'M30,60 L35,62 L34,70 L30,68 Z',
  biceps: 'M19,60 Q15,71 17,83 L24,83 Q27,71 27,60 Z',
  forearms: 'M17,86 Q13,99 15,113 L21,113 Q24,99 25,86 Z',
  abs: 'M43,63 L49,63 L49,101 Q45,101 43,98 Z',
  obliques: 'M32,64 Q38,67 42,66 L42,97 Q36,95 34,89 Q31,77 32,64 Z',
  quads: 'M33,114 Q30,140 35,165 L46,165 Q49,140 49,116 Z',
  calves: 'M35,171 Q33,190 37,210 L44,210 Q46,190 45,171 Z'
};
const BACK = {
  traps: 'M41,33 L50,29 L50,50 L40,45 Z',
  delt_rear: 'M24,41 Q19,47 20,57 L27,56 Q29,46 35,40 Z',
  rhomboids: 'M40,46 L50,51 L50,66 L41,63 Z',
  lats: 'M32,47 Q29,62 36,88 L44,86 L41,64 L39,48 Z',
  triceps: 'M19,60 Q15,71 17,83 L24,83 Q27,71 27,60 Z',
  forearms: 'M17,86 Q13,99 15,113 L21,113 Q24,99 25,86 Z',
  lower_back: 'M44,86 L50,86 L50,104 L44,104 Z',
  glutes: 'M33,105 Q42,103 50,106 L50,126 Q41,130 33,124 Z',
  hamstrings: 'M34,128 L48,130 L47,165 L36,165 Z',
  calves: 'M35,171 Q33,190 37,210 L44,210 Q46,190 45,171 Z'
};
function bodyOutline(cx) {
  return '<g class="mus-n">' +
    '<ellipse cx="' + cx + '" cy="16" rx="9" ry="11"/>' +
    '<path d="' + 'M' + (cx - 5) + ',26 L' + (cx + 5) + ',26 L' + (cx + 6) + ',34 L' + (cx - 6) + ',34 Z' + '"/>' +
    '<path d="M' + (cx - 26) + ',40 Q' + cx + ',30 ' + (cx + 26) + ',40 L' + (cx + 22) + ',72 L' + (cx + 19) + ',104 L' + (cx + 21) + ',128 L' + (cx - 21) + ',128 L' + (cx - 19) + ',104 L' + (cx - 22) + ',72 Z"/>' +
    '<path d="' + mirrorArm(cx, false) + '"/><path d="' + mirrorArm(cx, true) + '"/>' +
    '<path d="M' + (cx - 18) + ',112 L' + (cx - 1) + ',114 L' + (cx - 4) + ',212 L' + (cx - 15) + ',212 Z"/>' +
    '<path d="M' + (cx + 18) + ',112 L' + (cx + 1) + ',114 L' + (cx + 4) + ',212 L' + (cx + 15) + ',212 Z"/>' +
    '<ellipse cx="' + (cx - 32) + '" cy="119" rx="4" ry="6"/><ellipse cx="' + (cx + 32) + '" cy="119" rx="4" ry="6"/>' +
    '</g>';
}
function mirrorArm(cx, right) {
  const d = 'M' + (cx - 26) + ',40 Q' + (cx - 33) + ',48 ' + (cx - 34) + ',62 L' + (cx - 36) + ',86 L' + (cx - 36) + ',114 L' + (cx - 28) + ',114 L' + (cx - 26) + ',86 L' + (cx - 23) + ',62 Z';
  return right ? mirror(d, cx) : d;
}
function shift(d, dx) { return d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (m, x, y) => (parseFloat(x) + dx) + ',' + y); }
function anatomySVG(primary, secondary) {
  primary = primary || []; secondary = secondary || [];
  const cls = k => primary.indexOf(k) >= 0 ? 'mus-p' : secondary.indexOf(k) >= 0 ? 'mus-s' : 'mus-o';
  const draw = (map, dx) => Object.keys(map).map(k => {
    const d = shift(map[k], dx);
    return '<path class="' + cls(k) + '" d="' + d + '"/><path class="' + cls(k) + '" d="' + mirror(d, 50 + dx) + '"/>';
  }).join('');
  const deep = primary.indexOf('transverse') >= 0 || secondary.indexOf('transverse') >= 0;
  return '<svg class="anat" viewBox="0 0 210 222" role="img" aria-label="Muscles sollicités, vue de face et de dos">' +
    '<defs><pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2" height="4" class="hatch"/></pattern></defs>' +
    bodyOutline(50) + draw(FRONT, 0) +
    (deep ? '<path d="M34,82 Q50,86 66,82 L66,100 Q50,106 34,100 Z" fill="url(#hatch)" class="' + (primary.indexOf('transverse') >= 0 ? 'deep-p' : 'deep-s') + '"/>' : '') +
    bodyOutline(155) + draw(BACK, 105) +
    '<text x="50" y="221" class="anat-t">Face</text><text x="155" y="221" class="anat-t">Dos</text></svg>';
}

/* ---------- Figures de mouvement (vue de profil) ---------- */
const FLOOR = 104;
function line(a, b, cls) { return a && b ? '<line class="' + cls + '" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>' : ''; }
function figure(j) {
  let s = '';
  // membres « arrière » plus clairs
  s += line(j.sh, j.el2, 'limb back') + line(j.el2, j.ha2, 'limb back') + line(j.hip, j.kn2, 'limb back') + line(j.kn2, j.ft2, 'limb back');
  s += line(j.hip, j.kn, 'limb') + line(j.kn, j.ft, 'limb');
  s += line(j.sh, j.hip, 'torso');
  s += line(j.sh, j.el, 'limb') + line(j.el, j.ha, 'limb');
  if (j.head) s += line(j.sh, [(j.sh[0] * 0.55 + j.head[0] * 0.45), (j.sh[1] * 0.55 + j.head[1] * 0.45)], 'limb') + '<circle class="head" cx="' + j.head[0] + '" cy="' + j.head[1] + '" r="7"/>';
  if (j.db) s += dumbbell(j.ha);
  if (j.db2) s += dumbbell(j.ha2);
  return s;
}
function dumbbell(p) { return p ? '<g class="db"><rect x="' + (p[0] - 7) + '" y="' + (p[1] - 1.5) + '" width="14" height="3" rx="1"/><rect x="' + (p[0] - 9) + '" y="' + (p[1] - 4.5) + '" width="4" height="9" rx="1.5"/><rect x="' + (p[0] + 5) + '" y="' + (p[1] - 4.5) + '" width="4" height="9" rx="1.5"/></g>' : ''; }
const PROPS = {
  floor: '<line class="floor" x1="2" y1="' + FLOOR + '" x2="148" y2="' + FLOOR + '"/>',
  chair: '<g class="prop"><rect x="8" y="70" width="28" height="4" rx="1.5"/><line x1="11" y1="74" x2="11" y2="104"/><line x1="33" y1="74" x2="33" y2="104"/><line x1="9" y1="70" x2="9" y2="46"/></g>',
  chairBack: '<g class="prop"><rect x="20" y="62" width="30" height="4" rx="1.5"/><line x1="23" y1="66" x2="23" y2="104"/><line x1="47" y1="66" x2="47" y2="104"/><line x1="21" y1="62" x2="21" y2="38"/></g>',
  table: '<g class="prop"><rect x="60" y="36" width="86" height="4" rx="1.5"/><line x1="64" y1="40" x2="64" y2="104"/><line x1="142" y1="40" x2="142" y2="104"/></g>',
  bed: '<g class="prop"><rect x="104" y="68" width="44" height="8" rx="2"/><line x1="108" y1="76" x2="108" y2="104"/><line x1="144" y1="76" x2="144" y2="104"/></g>',
  bedLow: '<g class="prop"><rect x="96" y="72" width="52" height="8" rx="2"/><line x1="100" y1="80" x2="100" y2="104"/><line x1="144" y1="80" x2="144" y2="104"/></g>',
  bar: '<g class="prop"><line x1="40" y1="14" x2="110" y2="14" style="stroke-width:3"/></g>',
  wall: '<g class="prop"><line x1="146" y1="20" x2="146" y2="104"/></g>'
};
function arrow(from, to) {
  if (!from || !to) return '';
  const mx = (from[0] + to[0]) / 2 + (to[1] - from[1]) * 0.35, my = (from[1] + to[1]) / 2 - (to[0] - from[0]) * 0.35;
  return '<path class="move" d="M' + from[0] + ',' + from[1] + ' Q' + mx + ',' + my + ' ' + to[0] + ',' + to[1] + '" marker-end="url(#arr)"/>';
}
function panelSVG(pose, props, title, arrowPts) {
  return '<svg class="pose" viewBox="0 0 150 112" role="img" aria-label="' + title + '"><defs><marker id="arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 Z" class="move-h"/></marker></defs>' +
    PROPS.floor + (props || []).map(p => PROPS[p] || '').join('') + (pose.belly ? belly(pose) : '') + figure(pose) + (arrowPts ? arrow(arrowPts[0], arrowPts[1]) : '') + '</svg>';
}
function belly(j) {
  const c = j.sh, h = j.hip, b = j.belly;
  return '<path class="bellyl" d="M' + (c[0] + 6) + ',' + (c[1] + 6) + ' Q' + (c[0] + 6 + b) + ',' + ((c[1] + h[1]) / 2 + 6) + ' ' + (h[0] + 5) + ',' + (h[1] - 4) + '"/>';
}
function movementSVG(m) {
  if (!m) return '';
  return '<div class="moves"><figure>' + panelSVG(m.start, m.props, 'Position de départ', null) + '<figcaption>' + (m.l1 || 'Départ') + '</figcaption></figure><div class="mv-arrow">→</div><figure>' +
    panelSVG(m.end, m.props, 'Position d\'arrivée', m.arrow) + '<figcaption>' + (m.l2 || 'Arrivée') + '</figcaption></figure></div>';
}

/* ---------- Poses ---------- */
const POSES = {
  pushFloor: { props: [], start: { head: [128, 61], sh: [118, 66], el: [119, 84], ha: [120, 103], hip: [72, 82], kn: [48, 91], ft: [22, 101] }, end: { head: [124, 88], sh: [114, 90], el: [102, 94], ha: [120, 103], hip: [70, 95], kn: [46, 98], ft: [22, 101] }, arrow: [[132, 66], [130, 86]], l1: 'Bras tendus, corps gainé', l2: 'Poitrine près du sol' },
  pushDecline: { props: ['chair'], start: { head: [126, 62], sh: [116, 66], el: [118, 85], ha: [120, 103], hip: [72, 68], kn: [48, 69], ft: [24, 70] }, end: { head: [123, 88], sh: [114, 90], el: [100, 93], ha: [120, 103], hip: [70, 80], kn: [47, 75], ft: [24, 70] }, arrow: [[132, 64], [130, 86]], l1: 'Pieds sur la chaise, bras tendus', l2: 'Poitrine vers le sol' },
  dips: { props: ['chairBack'], start: { head: [56, 22], sh: [52, 34], el: [48, 48], ha: [44, 62], hip: [58, 76], kn: [92, 80], ft: [98, 103] }, end: { head: [58, 42], sh: [54, 54], el: [32, 54], ha: [44, 62], hip: [60, 94], kn: [92, 94], ft: [98, 103] }, arrow: [[70, 34], [70, 54]], l1: 'Bras tendus, épaules basses', l2: 'Coudes à 90°' },
  rowInv: { props: ['table'], start: { head: [110, 73], sh: [100, 76], el: [100, 58], ha: [100, 40], hip: [56, 90], kn: [36, 96], ft: [18, 102] }, end: { head: [110, 47], sh: [100, 50], el: [84, 44], ha: [100, 40], hip: [56, 78], kn: [36, 91], ft: [18, 102] }, arrow: [[116, 78], [116, 52]], l1: 'Sous la table, bras tendus', l2: 'Poitrine au bord, omoplates serrées' },
  rowBent: { props: [], start: { head: [104, 40], sh: [94, 44], el: [94, 60], ha: [94, 76], hip: [52, 62], kn: [68, 84], ft: [62, 103], db: 1 }, end: { head: [104, 40], sh: [94, 44], el: [78, 50], ha: [84, 62], hip: [52, 62], kn: [68, 84], ft: [62, 103], db: 1 }, arrow: [[104, 78], [96, 62]], l1: 'Buste à 45°, dos plat', l2: 'Coudes vers les hanches' },
  rowOne: { props: ['bedLow'], start: { head: [104, 42], sh: [94, 46], el: [92, 62], ha: [92, 80], el2: [106, 58], ha2: [110, 72], hip: [56, 62], kn: [64, 84], ft: [58, 103], kn2: [96, 72], ft2: [126, 72], db: 1 }, end: { head: [104, 42], sh: [94, 46], el: [78, 50], ha: [84, 64], el2: [106, 58], ha2: [110, 72], hip: [56, 62], kn: [64, 84], ft: [58, 103], kn2: [96, 72], ft2: [126, 72], db: 1 }, arrow: [[80, 84], [72, 64]], l1: 'Genou et main sur le lit', l2: 'Haltère vers la hanche' },
  pullup: { props: ['bar'], start: { head: [80, 34], sh: [75, 42], el: [75, 28], ha: [75, 14], hip: [75, 80], kn: [68, 96], ft: [60, 102] }, end: { head: [80, 8], sh: [75, 24], el: [60, 24], ha: [75, 14], hip: [75, 62], kn: [68, 78], ft: [60, 86] }, arrow: [[96, 44], [96, 24]], l1: 'Suspendu, bras tendus', l2: 'Menton au-dessus de la barre' },
  pushIncline: { props: ['bed'], start: { head: [117, 47], sh: [108, 52], el: [110, 60], ha: [112, 68], hip: [64, 78], kn: [42, 90], ft: [20, 103] }, end: { head: [115, 62], sh: [106, 66], el: [96, 64], ha: [112, 68], hip: [63, 84], kn: [41, 94], ft: [20, 103] }, arrow: [[124, 50], [122, 64]], l1: 'Mains sur le lit, serrées', l2: 'Poitrine vers le lit' },
  curl: { props: [], start: { head: [68, 16], sh: [68, 30], el: [79, 49], ha: [82, 70], hip: [68, 64], kn: [69, 84], ft: [68, 103], db: 1 }, end: { head: [68, 16], sh: [68, 30], el: [79, 49], ha: [96, 36], hip: [68, 64], kn: [69, 84], ft: [68, 103], db: 1 }, arrow: [[96, 72], [104, 40]], l1: 'Bras tendu, coude collé', l2: 'Haltère à l\'épaule' },
  plank: { props: [], start: { head: [122, 80], sh: [112, 84], el: [112, 103], ha: [128, 103], hip: [70, 92], kn: [52, 103], ft: [28, 103] }, end: { head: [122, 80], sh: [112, 84], el: [112, 103], ha: [128, 103], hip: [66, 93], kn: [43, 97], ft: [20, 102] }, l1: 'Mise en place sur les genoux', l2: 'Corps aligné, bassin rentré' },
  plankHigh: { props: ['chair'], start: { head: [122, 80], sh: [112, 84], el: [112, 103], ha: [128, 103], hip: [70, 92], kn: [52, 103], ft: [28, 103] }, end: { head: [122, 80], sh: [112, 84], el: [112, 103], ha: [128, 103], hip: [66, 77], kn: [44, 73], ft: [24, 70] }, l1: 'Mise en place', l2: 'Pieds sur la chaise, aligné' },
  deadbug: { props: [], start: { head: [26, 96], sh: [38, 98], el: [38, 80], ha: [38, 62], el2: [42, 80], ha2: [42, 62], hip: [88, 98], kn: [88, 72], ft: [112, 72], kn2: [90, 72], ft2: [114, 72] }, end: { head: [26, 96], sh: [38, 98], el: [24, 88], ha: [8, 96], el2: [42, 80], ha2: [42, 62], hip: [88, 98], kn: [114, 92], ft: [140, 98], kn2: [90, 72], ft2: [114, 72] }, arrow: [[38, 58], [12, 88]], l1: 'Dos plaqué, genoux à 90°', l2: 'Bras et jambe opposés s\'allongent' },
  hollow: { props: [], start: { head: [26, 96], sh: [38, 98], el: [56, 97], ha: [74, 97], hip: [88, 98], kn: [100, 84], ft: [116, 101] }, end: { head: [32, 82], sh: [42, 90], el: [58, 88], ha: [74, 86], hip: [88, 98], kn: [96, 78], ft: [118, 82] }, arrow: [[30, 104], [30, 80]], l1: 'Allongé, bas du dos au sol', l2: 'Épaules et pieds décollés' },
  sideplank: { props: [], start: { head: [32, 72], sh: [30, 84], el: [30, 103], ha: [46, 103], el2: [50, 82], ha2: [70, 92], hip: [74, 101], kn: [96, 103], ft: [122, 103] }, end: { head: [32, 72], sh: [30, 84], el: [30, 103], ha: [46, 103], el2: [50, 80], ha2: [70, 88], hip: [76, 93], kn: [104, 98], ft: [130, 103] }, arrow: [[76, 108], [76, 90]], l1: 'Coude sous l\'épaule', l2: 'Bassin monté, corps aligné' },
  sideplankKnee: { props: [], start: { head: [32, 72], sh: [30, 84], el: [30, 103], ha: [46, 103], el2: [50, 82], ha2: [70, 92], hip: [74, 101], kn: [96, 103], ft: [80, 103] }, end: { head: [32, 72], sh: [30, 84], el: [30, 103], ha: [46, 103], el2: [50, 80], ha2: [70, 88], hip: [72, 93], kn: [96, 103], ft: [80, 103] }, arrow: [[72, 108], [72, 90]], l1: 'Sur les genoux', l2: 'Bassin monté' },
  vacuum: { props: [], start: { head: [74, 16], sh: [74, 30], el: [76, 50], ha: [78, 68], hip: [74, 66], kn: [75, 85], ft: [74, 103], belly: 9 }, end: { head: [74, 16], sh: [74, 30], el: [76, 50], ha: [78, 68], hip: [74, 66], kn: [75, 85], ft: [74, 103], belly: -6 }, arrow: [[100, 48], [86, 48]], l1: 'Expire tout l\'air', l2: 'Nombril rentré vers la colonne' }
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
    variants: { 0: { pose: 'deadbug', video: 'dead bug exercice bonne exécution', why: 'Le dead bug apprend à garder les côtes basses et le bas du dos plaqués pendant que les membres bougent : c\'est l\'exercice le plus ciblé contre le rib flare.' }, 1: { pose: 'hollow', video: 'hollow body hold genoux fléchis' }, 2: { pose: 'hollow', video: 'hollow body hold bonne exécution' } },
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

if (typeof module !== 'undefined') module.exports = { anatomySVG, movementSVG, POSES, EX_INFO, WARMUP, exerciseSheetData, videoURL };
