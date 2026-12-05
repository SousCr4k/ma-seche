/* V3 — Sport : séance type, variantes, surcharge progressive.
 * Matériel : poids du corps + haltères de 12 kg.
 * Interdits : relevés de jambes au sol, exercices qui épaississent la taille
 * (Russian twists lourds, flexions latérales lestées).
 */

const SPORT_RULES = [
  'Aucun relevé de jambes au sol : ça te tire et te cambre le bas du dos.',
  'Aucun exercice qui épaissit la taille : pas de Russian twists lourds, pas de flexion latérale lestée.',
  'Marche rapide uniquement un jour de repos, jamais le même jour que la muscu, et jamais à la place d\'une séance.',
  'Muscu 1 jour sur 2 ou 3, soit 3 séances par semaine de 45 à 55 min, pour 16 à 20 séries effectives.'
];

/* kind : 'reps' (poids du corps), 'kg' (haltères : reps + charge), 'circuit' (gainage chronométré) */
const SPORT_DEFAULT = [
  {
    id: 'push', name: 'Dips ou pompes déclinées', kind: 'reps', sets: 4, min: 10, max: 15, rest: 105, bodyweight: true,
    variants: ['Pompes classiques', 'Pompes déclinées (pieds sur une chaise)', 'Dips entre deux chaises', 'Dips lestés (sac à dos)'], variant: 1,
    cue: 'Omoplates serrées et basses, côtes rentrées, corps gainé. Descends contrôlé : c\'est ce qui épaissit les pecs.'
  },
  {
    id: 'pull', name: 'Tirage dos', kind: 'reps', sets: 4, min: 8, max: 12, rest: 105, bodyweight: true,
    variants: ['Rowing inversé sous une table', 'Rowing buste penché, haltères 12 kg', 'Rowing unilatéral haltère 12 kg (appui sur le lit)', 'Tractions (si tu as une barre)'], variant: 0,
    kgVariants: [1, 2],
    cue: 'Tire les coudes vers les hanches, serre les omoplates 1 s en haut, poitrine ouverte. C\'est l\'exercice clé pour la posture et la cage thoracique.'
  },
  {
    id: 'close', name: 'Pompes diamant / serrées', kind: 'reps', sets: 3, min: 10, max: 15, rest: 90, bodyweight: true,
    variants: ['Pompes inclinées serrées (mains sur le lit)', 'Pompes serrées', 'Pompes diamant', 'Pompes diamant pieds surélevés'], variant: 1,
    cue: 'Coudes le long du corps, bassin aligné, pas de creux dans le bas du dos.'
  },
  {
    id: 'curl', name: 'Curls biceps alternés', kind: 'kg', sets: 3, min: 10, max: 12, rest: 75, kg: 12, perSide: true,
    variants: ['Curls alternés 12 kg', 'Curls marteau alternés 12 kg', 'Curls concentrés 12 kg', 'Curls alternés 12 kg, tempo 3-0-3'], variant: 0,
    cue: 'Coudes collés au buste, sans élan, descente lente. Reps comptées par bras.'
  },
  {
    id: 'core', name: 'Circuit abdos / rib flare', kind: 'circuit', sets: 3, rest: 50,
    stations: [
      { key: 'plank', name: 'Planche', min: 45, max: 60, variants: ['Planche sur les avant-bras', 'Planche RKC (contraction maximale)', 'Planche pieds surélevés'], variant: 0 },
      { key: 'hollow', name: 'Hollow body / Dead bug', min: 30, max: 45, variants: ['Dead bug lent', 'Hollow body hold, genoux fléchis', 'Hollow body hold'], variant: 0 },
      { key: 'side', name: 'Planche latérale (par côté)', min: 30, max: 45, variants: ['Planche latérale sur les genoux', 'Planche latérale', 'Planche latérale, jambe du dessus levée'], variant: 1 }
    ],
    cue: 'Bas du dos plaqué, côtes rentrées vers le bassin. Expire à fond avant de tenir, puis respire en continu sans te crisper.'
  },
  /* V5.2 (contre-audit N3-15) : 2 exercices de jambes avec tes haltères de 12 kg. Les jambes sont les plus gros muscles :
   * les garder actives aide à conserver du muscle pendant la sèche. Désactivés au départ, parce qu'ils font passer la séance
   * de 18,5 à 22,5 séries (≈ +9 min), au-delà de ta règle de 16 à 20 : un toucher dans Sport les active. */
  {
    id: 'bulgarian', name: 'Fentes bulgares', kind: 'reps', sets: 2, min: 8, max: 12, rest: 90, perSide: true, legs: true, enabled: false,
    variants: ['Fentes bulgares au poids du corps', 'Fentes bulgares, 1 haltère 12 kg', 'Fentes bulgares, 2 haltères 12 kg', 'Fentes bulgares 2 × 12 kg, tempo 3 s'], variant: 1,
    kgVariants: [1, 2, 3], kg: 12,
    cue: 'Pied arrière posé sur une chaise calée contre un mur, buste droit, genou avant dans l\'axe du pied. Descends jusqu\'à ce que le genou arrière frôle le sol. Reps comptées par jambe.'
  },
  {
    id: 'rdl', name: 'Soulevé de terre jambes tendues', kind: 'kg', sets: 2, min: 10, max: 15, rest: 90, kg: 12, legs: true, enabled: false,
    variants: ['Soulevé de terre jambes tendues, 2 haltères 12 kg', 'Sur une jambe, 1 haltère 12 kg', 'Sur une jambe, 2 haltères 12 kg', 'Jambes tendues 2 × 12 kg, tempo 3 s'], variant: 0,
    cue: 'Genoux légèrement fléchis et fixes, dos plat du début à la fin. Pousse les fesses en arrière, haltères le long des cuisses jusqu\'à mi-tibia, puis remonte en serrant les fessiers. Si le dos s\'arrondit, arrête-toi plus haut. Charge : un haltère de 12 kg dans chaque main.'
  }
];
const LEG_IDS = ['bulgarian', 'rdl'];

const VACUUM = { name: 'Stomach vacuum (à jeun)', sets: 5, min: 15, max: 20, cue: 'Debout ou à 4 pattes : expire tout l\'air, rentre le nombril vers la colonne et tiens, sans respirer, entre 15 et 20 s. Récupère entre les séries.' };

function sportDefaults() { return JSON.parse(JSON.stringify(SPORT_DEFAULT)); }

function exerciseLabel(ex) {
  if (ex.kind === 'circuit') return ex.name;
  return (ex.variants && ex.variants[ex.variant]) || ex.name;
}
function exerciseUsesKg(ex) {
  if (ex.kind === 'kg') return true;
  return !!(ex.kgVariants && ex.kgVariants.indexOf(ex.variant) >= 0);
}
/* Seuil de progression : 15 reps propres au poids du corps (règle du programme),
 * le haut de la fourchette pour les exercices à charge fixe (haltères 12 kg). */
function progressionThreshold(ex) {
  if (ex.kind === 'circuit') return null;
  return exerciseUsesKg(ex) ? ex.max : Math.max(15, ex.max);
}
function targetText(ex) {
  if (ex.kind === 'circuit') return ex.sets + ' tours · ' + ex.stations.map(s => s.name + ' ' + s.min + '–' + s.max + ' s').join(' · ');
  return ex.sets + ' × ' + ex.min + '–' + ex.max + ' reps' + (ex.perSide ? (ex.legs ? ' / jambe' : ' / bras') : '') + (exerciseUsesKg(ex) ? ' · ' + (ex.kg || 12) + ' kg' : '') + (ex.tempo ? ' · tempo 3 s' : '');
}
function restText(sec) { const m = Math.floor(sec / 60), s = sec % 60; return m ? m + ' min' + (s ? ' ' + String(s).padStart(2, '0') : '') : s + ' s'; }

function estimatedMinutes(plan) {
  let sec = 300; // échauffement
  plan.filter(e => e.enabled !== false).forEach(ex => {
    if (ex.kind === 'circuit') { const work = ex.stations.reduce((s, st) => s + st.max * (st.key === 'side' ? 2 : 1) + 15, 0); sec += ex.sets * (work + ex.rest); }
    else sec += ex.sets * (45 + ex.rest);
  });
  return Math.round(sec / 60);
}
function effectiveSets(plan) {
  return plan.filter(e => e.enabled !== false).reduce((s, ex) => s + (ex.kind === 'circuit' ? ex.sets * ex.stations.length / 2 : ex.sets), 0);
}

/* Construit une séance vierge à partir du programme */
function newSession(plan, dateISO) {
  return {
    id: 's' + Date.now(), date: dateISO, start: Date.now(), idx: 0,
    items: plan.filter(e => e.enabled !== false).map(ex => ({
      exId: ex.id, name: ex.name, label: exerciseLabel(ex), kind: ex.kind, rest: ex.rest, tempo: !!ex.tempo,
      usesKg: exerciseUsesKg(ex), kg: ex.kg || 12, perSide: !!ex.perSide, min: ex.min, max: ex.max, variant: ex.variant,
      stations: ex.kind === 'circuit' ? ex.stations.map(s => ({ key: s.key, name: s.name, label: s.variants[s.variant], min: s.min, max: s.max, variant: s.variant })) : null,
      sets: Array.from({ length: ex.sets }, () => (ex.kind === 'circuit' ? { vals: {}, done: false } : { reps: null, kg: ex.kind === 'kg' || exerciseUsesKg(ex) ? (ex.kg || 12) : null, done: false }))
    }))
  };
}

/* Performance précédente pour un exercice (dernière séance contenant cet exercice) */
function previousPerf(history, exId) {
  for (let i = history.length - 1; i >= 0; i--) {
    const it = history[i].items.find(x => x.exId === exId);
    if (it && it.sets.some(s => s.done)) return { date: history[i].date, item: it };
  }
  return null;
}
function perfText(item) {
  if (!item) return '';
  if (item.kind === 'circuit') {
    return item.sets.filter(s => s.done).map(s => item.stations.map(st => (s.vals[st.key] || 0) + 's').join('/')).join(' · ');
  }
  return item.sets.filter(s => s.done).map(s => s.reps + (s.kg && item.usesKg ? '×' + s.kg + 'kg' : '')).join(' · ');
}

/* Surcharge progressive : analyse d'une séance terminée → propositions */
function progressionSuggestions(session, plan) {
  const out = [];
  session.items.forEach(it => {
    const ex = plan.find(e => e.id === it.exId); if (!ex) return;
    const done = it.sets.filter(s => s.done);
    if (done.length < ex.sets) return; // toutes les séries doivent être faites
    if (ex.kind === 'circuit') {
      ex.stations.forEach(st => {
        if (done.every(s => (s.vals[st.key] || 0) >= st.max) && st.variant < st.variants.length - 1) {
          out.push({ exId: ex.id, station: st.key, kind: 'variant', text: st.name + ' : ' + st.max + ' s tenues sur tous les tours. Passe à « ' + st.variants[st.variant + 1] + ' » (retour à ' + st.min + ' s).' });
        }
      });
      return;
    }
    const th = progressionThreshold(ex);
    if (!done.every(s => (s.reps || 0) >= th)) return;
    const next = ex.variant < ex.variants.length - 1 ? ex.variants[ex.variant + 1] : null;
    out.push({
      exId: ex.id, kind: ex.tempo ? 'variant' : 'choice', next,
      text: exerciseLabel(ex) + ' : ' + th + ' reps propres sur toutes tes séries' + (ex.tempo ? ' en tempo lent' : '') + '. ' +
        (ex.tempo ? (next ? 'Passe à la variante supérieure : « ' + next + ' ».' : 'Tu es au sommet de la progression : garde le tempo lent et ajoute une série.')
          : 'Passe au tempo lent (3 s de descente)' + (next ? ' ou à la variante supérieure : « ' + next + ' ».' : '.'))
    });
  });
  return out;
}
function applySuggestion(plan, sug, choice) {
  const ex = plan.find(e => e.id === sug.exId); if (!ex) return;
  if (sug.station) {
    const st = ex.stations.find(s => s.key === sug.station);
    if (st && st.variant < st.variants.length - 1) st.variant++;
    return;
  }
  if (choice === 'tempo') { ex.tempo = true; return; }
  if (choice === 'reps') { ex.min += 2; ex.max += 2; return; } // V5.4
  if (choice === 'rest') { ex.rest = Math.max(45, ex.rest - 15); return; } // V5.4
  if (choice === 'variant') {
    if (ex.variant < ex.variants.length - 1) { ex.variant++; ex.tempo = false; }
    else { ex.sets = Math.min(ex.sets + 1, 5); }
  }
}

/* =====================================================================
 * V5.4 — SUIVI DE PROGRESSION : reps de chaque séance, stagnation, progression suivante
 * Un exercice « stagne » quand 2 séances de suite (même variante, même tempo) ne font pas mieux que celle d'avant
 * (total de reps, ou de secondes pour le gainage). On propose alors la progression suivante, dans cet ordre :
 * plus de reps (fourchette +2), tempo lent (3 s), version un bras / une jambe ou variante supérieure, repos plus court.
 * Si TOUT stagne, on suggère des haltères réglables.
 * ===================================================================== */
function sessionVolume(item) {
  if (!item) return 0;
  const done = item.sets.filter(s => s.done);
  if (item.kind === 'circuit') return done.reduce((a, s) => a + Object.keys(s.vals || {}).reduce((b, k) => b + (+s.vals[k] || 0), 0), 0);
  return done.reduce((a, s) => a + (s.reps || 0) * (item.usesKg && s.kg ? s.kg / 12 : 1), 0);
}
/* Historique comparable d'un exercice (même variante et même tempo), du plus ancien au plus récent */
function exerciseSeries(history, exId) {
  const out = [];
  (history || []).forEach(h => { const it = (h.items || []).find(x => x.exId === exId); if (it && it.sets.some(s => s.done)) out.push({ date: h.date, id: h.id, vol: Math.round(sessionVolume(it) * 10) / 10, variant: it.variant, tempo: !!it.tempo, label: it.label || it.name }); });
  return out;
}
function progressStatus(series) {
  const n = series.length; if (n < 2) return { st: 'new', n };
  const last = series[n - 1]; const same = series.filter(x => x.variant === last.variant && x.tempo === last.tempo);
  if (same.length < 3) return { st: same.length >= 2 && same[same.length - 1].vol > same[same.length - 2].vol ? 'up' : 'new', n, same: same.length };
  const [a, b, c] = same.slice(-3).map(x => x.vol);
  if (Math.max(b, c) <= a) return { st: 'stag', n, a, b, c }; // 2 séances de suite sans faire mieux que la séance de référence
  return { st: c > b ? 'up' : 'flat', n, a, b, c };
}
function nextProgressions(ex) {
  const out = [];
  if (ex.kind === 'circuit') return out;
  const top = exerciseUsesKg(ex) ? 15 : 20;
  if (ex.max < top) out.push({ c: 'reps', label: 'Plus de reps : ' + (ex.min + 2) + '–' + (ex.max + 2) });
  if (!ex.tempo) out.push({ c: 'tempo', label: 'Tempo lent (3 s de descente)' });
  const next = ex.variant < ex.variants.length - 1 ? ex.variants[ex.variant + 1] : null;
  if (next) out.push({ c: 'variant', label: (/unilat|une jambe|un bras/i.test(next) ? 'Version un bras / une jambe : « ' : 'Variante supérieure : « ') + next + ' »' });
  if (ex.rest > 60) out.push({ c: 'rest', label: 'Repos plus court : ' + restText(Math.max(45, ex.rest - 15)) });
  return out;
}
function stagnationSuggestions(history, plan) {
  const out = []; let active = 0, stag = 0;
  plan.filter(e => e.enabled !== false && e.kind !== 'circuit').forEach(ex => {
    const ps = progressStatus(exerciseSeries(history, ex.id)); if (ps.st === 'new') return;
    active++;
    if (ps.st !== 'stag') return;
    stag++;
    const opts = nextProgressions(ex); if (!opts.length) return;
    out.push({ exId: ex.id, kind: 'stag', opts, text: exerciseLabel(ex) + ' : 2 séances de suite sans progresser (' + [ps.a, ps.b, ps.c].map(v => Math.round(v)).join(' → ') + ' reps). Passe à la progression suivante.' });
  });
  if (active >= 3 && stag === active) out.push({ exId: '_gear', kind: 'gear', text: 'Tout stagne depuis 2 séances : tes haltères de 12 kg deviennent trop légers. Des haltères réglables (jusqu\'à 20–25 kg par main) te permettraient d\'ajouter de la charge.' });
  return out;
}
/* Conflits de planning sport */
function planWarnings(dayTypes) {
  const order = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
  const t = order.map(k => dayTypes[k] || 'repos');
  const w = [];
  const n = t.filter(x => x === 'muscu').length;
  if (n !== 3) w.push(n + ' séance' + (n > 1 ? 's' : '') + ' de muscu prévue' + (n > 1 ? 's' : '') + ' : ton programme en vise 3 par semaine.');
  for (let i = 0; i < 7; i++) if (t[i] === 'muscu' && t[(i + 1) % 7] === 'muscu') w.push('Muscu deux jours de suite (' + order[i] + ' et ' + order[(i + 1) % 7] + ') : vise 1 jour sur 2 ou 3.');
  const m = t.filter(x => x === 'marche').length;
  if (m > 1) w.push(m + ' grosses marches : le programme en prévoit une seule (une 2e marche modérée de 8 à 10 km n\'est proposée qu\'en cas de stagnation).');
  return w;
}

if (typeof module !== 'undefined') module.exports = { SPORT_DEFAULT, sportDefaults, newSession, progressionSuggestions, applySuggestion, stagnationSuggestions, exerciseSeries, progressStatus, nextProgressions, sessionVolume, progressionThreshold, planWarnings, previousPerf, perfText, estimatedMinutes, effectiveSets };
