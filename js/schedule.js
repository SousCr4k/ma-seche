/* V4 (partiel) — Grille horaire dynamique & hydratation.
 * Écarts du programme : PDJ réveil+30 · déjeuner +4h30 · collation +3h30 · sport 1h15 après la collation (1 h)
 * · dîner réveil+12h (après la séance) · coucher = réveil cible du lendemain − 8 h.
 * Les repas restent espacés de 3h30 à 4h30 et le dîner au moins 2 h avant le coucher :
 * si tu te lèves tard, les écarts se resserrent (jamais sous 3h30).
 */
function hm(min) {
  min = ((Math.round(min) % 1440) + 1440) % 1440;
  return String(Math.floor(min / 60)).padStart(2, '0') + 'h' + String(min % 60).padStart(2, '0');
}
function parseHM(s) { const m = /^(\d{1,2})[:h](\d{2})$/.exec(String(s || '').trim()); return m ? (+m[1]) * 60 + (+m[2]) : null; }

function buildSchedule(opts) {
  // opts : { wake: min, targetWake: min, sleepH, sportMode: 'soir'|'midi', isMuscu, isMarche, waterGoal }
  const W = opts.wake;
  const bed = opts.targetWake - opts.sleepH * 60 + 1440; // au plus tard : 07h30 − 8 h = 23h30
  const bedStart = bed - 30;                              // fenêtre de coucher 23h00 – 23h30
  const lastDinner = bedStart - 120;
  let gPdj = 30, gDej = 270, gCol = 210, gDin = 210; // dîner = collation + 3h30 (= réveil + 12 h)
  let pdj = W + gPdj, dej = pdj + gDej, col = dej + gCol, din = col + gDin;
  const warnings = [];
  if (din > lastDinner) {
    // on resserre d'abord le déjeuner→collation… jusqu'à 3h30 minimum par écart
    const over = din - lastDinner;
    const cut1 = Math.min(over, gDej - 210); gDej -= cut1;
    pdj = W + gPdj; dej = pdj + gDej; col = dej + gCol; din = col + gDin;
    if (din > lastDinner) {
      const cut2 = Math.min(din - lastDinner, 15); gPdj -= cut2; // PDJ un peu plus tôt après le réveil
      pdj = W + gPdj; dej = pdj + gDej; col = dej + gCol; din = col + gDin;
    }
    if (din > lastDinner) warnings.push('Réveil tardif : le dîner tombe à moins de 2 h du coucher. Garde-le léger, ou décale ton coucher exceptionnellement.');
    else warnings.push('Réveil tardif : les repas sont resserrés à 3h30 d\'écart pour garder le dîner 2 h avant le coucher.');
  }
  const items = [];
  items.push({ t: W, kind: 'wake', icon: '☀️', title: 'Réveil', sub: 'Un grand verre d\'eau, puis 10 à 15 min de lumière du jour (dehors ou à la fenêtre).' });
  if (opts.vacuum) items.push({ t: W + 10, kind: 'vacuum', icon: '🫁', title: 'Stomach vacuum à jeun', sub: '4 à 5 × 15–20 s.' });
  items.push({ t: pdj, kind: 'meal', slot: 'pdj', icon: '🥣', title: 'Petit-déjeuner' });
  items.push({ t: dej, kind: 'meal', slot: 'dej', icon: '🍱', title: 'Déjeuner' });
  let sport = null;
  if (opts.isMuscu) {
    if (opts.sportMode === 'midi') {
      sport = { start: dej + 120, end: dej + 180 };
      col = sport.end + 15; // collation juste après la séance
      items.push({ t: sport.start, end: sport.end, kind: 'sport', icon: '🏋️', title: 'Muscu (séance du midi)', sub: '2 h après le déjeuner.' });
      items.push({ t: col, kind: 'meal', slot: 'col', icon: '🥛', title: 'Collation post-séance' });
    } else {
      sport = { start: col + 75, end: col + 135 };
      items.push({ t: col, kind: 'meal', slot: 'col', icon: '🍌', title: 'Collation pré-séance', sub: '1 h 15 avant la séance.' });
      items.push({ t: sport.start, end: sport.end, kind: 'sport', icon: '🏋️', title: 'Muscu', sub: '45 à 55 min.' });
    }
  } else {
    items.push({ t: col, kind: 'meal', slot: 'col', icon: '🍎', title: 'Collation' });
    if (opts.isMarche) items.push({ t: dej + 75, end: dej + 75 + 180, kind: 'walk', icon: '🚶', title: 'Grosse marche (15–20 km)', sub: '6–7 km/h. Transverse engagé à 20–30 %, respiration fluide, sans te crisper.' });
  }
  items.push({ t: din, kind: 'meal', slot: 'din', icon: '🍽️', title: opts.isMuscu && opts.sportMode !== 'midi' ? 'Dîner post-séance' : 'Dîner' });
  const caffeine = 840; // arrêt caféine à 14h00 (heure fixe)
  items.push({ t: caffeine, kind: 'reminder', icon: '☕', title: 'Stop caféine', sub: 'Plus de café, thé noir ni cola après cette heure.' });
  items.push({ t: bedStart - 50, kind: 'reminder', icon: '📵', title: 'Réduis les écrans', sub: '45 à 60 min avant le coucher, lumière tamisée.' });
  items.push({ t: bedStart, end: bed, kind: 'bed', icon: '🌙', title: 'Coucher', sub: 'Pour 8 h de sommeil avant ton réveil cible de ' + hm(opts.targetWake) + '.' });

  // Hydratation : uniquement en dehors des repas (≥ 45 min avant, ≥ 1 h après)
  const goal = opts.waterGoal || 2400;
  const marks = [
    { t: W + 1, ml: 300, txt: 'Au réveil' },
    { t: pdj + 75, ml: 400, txt: 'Milieu de matinée' },
    { t: dej - 45, ml: 250, txt: 'Avant le déjeuner' },
    { t: dej + 75, ml: 400, txt: 'Début d\'après-midi' },
    sport ? { t: sport.start + 20, ml: 500, txt: 'Pendant la séance (par petites gorgées)' } : { t: col + 75, ml: 400, txt: 'Fin d\'après-midi' },
    { t: din - 45, ml: 250, txt: 'Avant le dîner' },
    { t: din + 75, ml: 300, txt: 'Soirée' }
  ];
  const sum = marks.reduce((s, m) => s + m.ml, 0);
  marks.forEach(m => { m.ml = Math.round(m.ml * goal / sum / 50) * 50; if (m.t > bedStart - 30) m.t = bedStart - 30; });
  const diff = goal - marks.reduce((s2, m) => s2 + m.ml, 0);
  marks[3].ml += Math.round(diff / 50) * 50; // le reste va en début d'après-midi
  marks.forEach((m, i) => { m.i = i; items.push({ t: m.t, kind: 'water', icon: '💧', title: m.ml + ' ml', sub: m.txt, ml: m.ml, wi: i }); });
  items.sort((a, b) => a.t - b.t);
  return { items, times: { wake: W, pdj, dej, col, din, bed: bedStart, sport }, warnings, waterMarks: marks };
}

if (typeof module !== 'undefined') module.exports = { buildSchedule, hm, parseHM };
