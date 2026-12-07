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
      { key: 'hollow', name: 'Dead bug', min: 30, max: 45, variants: ['Dead bug lent', 'Dead bug, un talon touche le sol', 'Dead bug, jambe tendue (dos collé)'], variant: 0 },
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

/* =====================================================================
 * V5.5 — SPORT AU KOT (SANS POIDS) ET À LA MAISON (HALTÈRES 12 KG)   SP-01 à SP-12
 * Deux lieux, échelles de progression, « il t'en restait combien ? », dernière fois et records, séries par muscle,
 * minuteur, démonstrations, sécurité des meubles, charge de kot (sac à dos + bouteilles), version courte, rattrapage.
 * Jamais de relevés de jambes au sol ni de hollow tenu jambes tendues (ils te tirent le bas du dos).
 * ===================================================================== */
const SP_PLACES = {
  kot: { n: 'Kot', icon: 'home', label: 'Kot · poids du corps', eq: 'tapis, lit, table lourde, chaise, sac à dos' },
  maison: { n: 'Maison', icon: 'dumbbell', label: 'Maison · haltères de 12 kg', eq: 'haltères de 12 kg, tapis, lit' }
};
/* Où es-tu ? Du dimanche soir au vendredi midi : au kot. Sinon : à la maison. */
function placeFor(d) {
  d = d || new Date(); const wd = d.getDay(), h = d.getHours();
  if (wd === 0) return h >= 16 ? 'kot' : 'maison';
  if (wd === 5) return h < 13 ? 'kot' : 'maison';
  if (wd === 6) return 'maison';
  return 'kot';
}
/* Muscles comptés pour les séries par semaine (SP-05). Les 6 premiers sont les grands muscles. */
const SP_MUSCLES = { pecs: 'Pectoraux', dos: 'Dos', epaules: 'Épaules', quads: 'Cuisses (avant)', fessiers: 'Fessiers', ischios: 'Arrière des cuisses', biceps: 'Biceps', triceps: 'Triceps', mollets: 'Mollets', gainage: 'Gainage' };
const SP_MAJOR = ['pecs', 'dos', 'epaules', 'quads', 'fessiers', 'ischios'];
const SP_ANAT = { pecs: ['pecs'], dos: ['lats', 'rhomboids', 'traps', 'delt_rear'], epaules: ['delt_front', 'delt_rear'], quads: ['quads'], fessiers: ['glutes'], ischios: ['hamstrings'], biceps: ['biceps'], triceps: ['triceps'], mollets: ['calves'], gainage: ['abs', 'transverse', 'obliques'] };
/* Échelles (du plus facile au plus dur). unit : 'reps' ou 's' ; per : 'jambe' | 'côté' ; bag : charge du sac ; kg : haltères ;
 * meuble : 'table' | 'chaise' | 'lit' (sécurité) ; pose : dessin de exercises.js */
const SP_LADDERS = {
  push: { n: 'Pompes', m: { p: ['pecs', 'triceps'], s: ['epaules', 'gainage'] }, place: 'kot', cue: 'Côtes rentrées, fesses serrées : le corps reste droit comme une planche.', err: 'Le bassin qui s\'affaisse (ventre vers le sol).',
    levels: [{ n: 'Pompes mains sur le lit', pose: 'pushIncline', meuble: 'lit' }, { n: 'Pompes au sol', pose: 'pushFloor' }, { n: 'Pompes lentes (3 s en descente)', pose: 'pushFloor', tempo: true },
      { n: 'Pompes pieds sur la chaise', pose: 'pushDecline', meuble: 'chaise' }, { n: 'Pompes archer (un bras fait le travail)', pose: 'pushFloor' }, { n: 'Pompes avec sac à dos', pose: 'pushFloor', bag: true }] },
  pike: { n: 'Pompes pike (épaules)', m: { p: ['epaules', 'triceps'], s: [] }, place: 'kot', cue: 'Fesses hautes, tête qui descend entre les mains, coudes vers l\'arrière.', err: 'Descendre la poitrine au lieu de la tête (ça redevient une pompe).',
    levels: [{ n: 'Pompes pike', pose: 'pike' }, { n: 'Pike pieds sur le lit', pose: 'pike', meuble: 'lit' }, { n: 'Pike pieds sur la chaise, descente lente', pose: 'pike', meuble: 'chaise', tempo: true }] },
  row: { n: 'Rowing sous la table', m: { p: ['dos'], s: ['biceps'] }, place: 'kot', meuble: 'table', cue: 'Tire la poitrine vers le bord de la table, serre les omoplates 1 s en haut.', err: 'Tirer avec les bras sans serrer les omoplates.',
    levels: [{ n: 'Rowing sous la table, genoux fléchis', pose: 'rowInv' }, { n: 'Rowing sous la table, jambes tendues', pose: 'rowInv' }, { n: 'Rowing sous la table, pause de 2 s en haut', pose: 'rowInv', tempo: true },
      { n: 'Rowing sous la table, pieds surélevés', pose: 'rowInv', meuble: 'chaise' }, { n: 'Rowing sous la table, un bras aidé de l\'autre', pose: 'rowInv' }] },
  rowbag: { n: 'Rowing penché avec le sac à dos', m: { p: ['dos'], s: ['biceps', 'ischios'] }, place: 'kot', cue: 'Dos plat, buste penché à 45°, tire le sac vers le nombril.', err: 'Dos rond : garde la poitrine fière.', levels: [{ n: 'Rowing penché avec le sac à dos', pose: 'rowBent', bag: true }] },
  ytw: { n: 'Superman Y-T-W', m: { p: ['dos', 'epaules'], s: [] }, place: 'both', per: 'lettre', cue: 'À plat ventre, front sur le tapis : bras en Y, puis T, puis W, pause de 2 s à chaque position.', err: 'Cambrer le bas du dos : ce sont les bras qui montent, pas les jambes.', levels: [{ n: 'Superman Y-T-W au sol, pause de 2 s', pose: 'ytw' }] },
  jambes: { n: 'Fente bulgare', m: { p: ['quads', 'fessiers'], s: ['ischios'] }, place: 'kot', per: 'jambe', legs: true, cue: 'Buste droit, genou avant dans l\'axe du pied, le genou arrière frôle le sol.', err: 'Le genou avant qui rentre vers l\'intérieur.',
    levels: [{ n: 'Squat', pose: 'squat', noPer: true }, { n: 'Squat lent avec pause', pose: 'squat', noPer: true, tempo: true }, { n: 'Fente arrière', pose: 'lunge' }, { n: 'Fente bulgare pied sur le lit', pose: 'splitSquatBed', meuble: 'lit' },
      { n: 'Bulgare lente (3 s)', pose: 'splitSquatBed', meuble: 'lit', tempo: true }, { n: 'Bulgare avec sac', pose: 'splitSquatBed', meuble: 'lit', bag: true }, { n: 'Squat sur une jambe en se tenant à la table', pose: 'squat', meuble: 'table' }] },
  squatsac: { n: 'Squat avec sac à dos (lent, pause en bas)', m: { p: ['quads'], s: ['fessiers', 'gainage'] }, place: 'kot', legs: true, cue: 'Descends en 3 s, pause 1 s en bas, talons au sol, poitrine haute.', err: 'Les talons qui décollent.', levels: [{ n: 'Squat lent avec pause', pose: 'squat', tempo: true }, { n: 'Squat avec sac à dos, lent, pause en bas', pose: 'squat', bag: true, tempo: true }] },
  hip: { n: 'Hip thrust', m: { p: ['fessiers'], s: ['ischios', 'quads'] }, place: 'kot', legs: true, cue: 'Menton rentré, côtes basses, serre les fessiers 1 s en haut.', err: 'Cambrer le bas du dos en haut au lieu de serrer les fessiers.',
    levels: [{ n: 'Pont fessier', pose: 'bridge' }, { n: 'Pont sur une jambe', pose: 'bridge', per: true }, { n: 'Hip thrust épaules sur le lit', pose: 'hipThrust', meuble: 'lit' }, { n: 'Hip thrust sur une jambe', pose: 'hipThrust', meuble: 'lit', per: true }, { n: 'Hip thrust avec sac', pose: 'hipThrust', meuble: 'lit', bag: true }] },
  sdtsac: { n: 'Soulevé de terre jambes tendues avec sac', m: { p: ['ischios'], s: ['fessiers', 'dos'] }, place: 'kot', legs: true, cue: 'Genoux légèrement fléchis, dos plat, fesses en arrière, le sac descend le long des jambes.', err: 'Arrondir le dos pour descendre plus bas.', levels: [{ n: 'Soulevé de terre jambes tendues avec sac', pose: 'rdl', bag: true }] },
  glissade: { n: 'Glissades d\'ischios sur serviette', m: { p: ['ischios'], s: [] }, place: 'kot', legs: true, cue: 'Sur le dos, talons sur une serviette, bassin levé : ramène les talons en gardant les hanches hautes.', err: 'Laisser tomber les hanches.', levels: [{ n: 'Glissades d\'ischios, deux jambes', pose: 'hamSlide' }, { n: 'Glissades d\'ischios, une jambe', pose: 'hamSlide', per: true }] },
  mollets: { n: 'Mollets', m: { p: ['mollets'], s: [] }, place: 'kot', legs: true, cue: 'Sur une marche ou un gros livre, monte haut, descends lentement sous la marche.', err: 'Rebondir en bas.', levels: [{ n: 'Mollets deux jambes sur une marche', pose: 'calf' }, { n: 'Mollets sur une jambe', pose: 'calf', per: true }, { n: 'Mollets sur une jambe avec sac', pose: 'calf', per: true, bag: true }] },
  respi: { n: 'Respiration 90/90', m: { p: ['gainage'], s: [] }, place: 'both', unit: 'resp', cue: 'Dos au sol, pieds sur la chaise : souffle tout l\'air en rentrant les côtes vers le bas.', err: 'Gonfler la poitrine en inspirant.', levels: [{ n: 'Respiration 90/90, 5 respirations lentes', pose: 'breath', meuble: 'chaise' }, { n: 'Respiration 90/90, ballon imaginaire entre les genoux', pose: 'breath', meuble: 'chaise' }, { n: 'Respiration 90/90, bras tendus vers le plafond', pose: 'breath', meuble: 'chaise' }] },
  deadbug: { n: 'Dead bug', m: { p: ['gainage'], s: [] }, place: 'both', per: 'côté', cue: 'Le bas du dos reste collé au tapis pendant que bras et jambes bougent.', err: 'Le bas du dos qui décolle : raccourcis le mouvement.', levels: [{ n: 'Dead bug, bras seuls', pose: 'deadbug' }, { n: 'Dead bug, un talon touche le sol (genoux pliés)', pose: 'deadbug' }, { n: 'Dead bug, jambe tendue (seulement si le dos reste collé)', pose: 'deadbug' }] },
  planche: { n: 'Planche avec expiration', m: { p: ['gainage'], s: [] }, place: 'both', unit: 's', cue: 'Souffle fort en rentrant les côtes : plus courte mais plus intense qu\'une planche « molle ».', err: 'Les fesses trop hautes ou le dos creux.', levels: [{ n: 'Planche sur les genoux', pose: 'plank' }, { n: 'Planche avec expiration', pose: 'plank' }, { n: 'Planche bras tendus loin devant', pose: 'plankHigh' }] },
  lateral: { n: 'Planche latérale', m: { p: ['gainage'], s: [] }, place: 'both', unit: 's', per: 'côté', cue: 'Corps aligné, hanches hautes, sans cambrer.', err: 'Les hanches qui tombent.', levels: [{ n: 'Planche latérale sur les genoux', pose: 'sideplankKnee' }, { n: 'Planche latérale jambes tendues', pose: 'sideplank' }, { n: 'Planche latérale, jambe du dessus levée', pose: 'sideplank' }] },
  birddog: { n: 'Bird dog', m: { p: ['gainage'], s: [] }, place: 'both', per: 'côté', cue: 'À quatre pattes, bras et jambe opposés tendus, 3 s tenu à chaque répétition, dos plat.', err: 'Tourner le bassin.', levels: [{ n: 'Bird dog lent, 3 s tenu', pose: 'birddog' }] },
  // Maison : haltères de 12 kg
  bulgdb: { n: 'Fentes bulgares aux haltères', m: { p: ['quads', 'fessiers'], s: ['ischios'] }, place: 'maison', per: 'jambe', kg: true, legs: true, cue: 'Pied arrière sur le lit, buste droit, haltères le long du corps.', err: 'Pousser avec le pied arrière.', levels: [{ n: 'Fentes bulgares, 1 haltère de 12 kg', pose: 'splitSquatBed', meuble: 'lit' }, { n: 'Fentes bulgares, 2 haltères de 12 kg', pose: 'splitSquatBed', meuble: 'lit' }, { n: 'Fentes bulgares 2 × 12 kg, tempo 3 s', pose: 'splitSquatBed', meuble: 'lit', tempo: true }] },
  floorpress: { n: 'Développé couché au sol', m: { p: ['pecs'], s: ['triceps', 'epaules'] }, place: 'maison', kg: true, cue: 'Couché, coudes à 45°, les bras touchent le sol en bas, pousse vers le plafond.', err: 'Coudes à 90° du corps (épaules qui souffrent).', levels: [{ n: 'Développé couché au sol, 2 haltères', pose: 'floorPress' }, { n: 'Développé couché au sol, tempo 3 s', pose: 'floorPress', tempo: true }] },
  rowone: { n: 'Rowing un bras appuyé sur le lit', m: { p: ['dos'], s: ['biceps'] }, place: 'maison', kg: true, per: 'côté', cue: 'Main et genou sur le lit, dos plat, tire le coude vers la hanche.', err: 'Tourner le buste pour monter l\'haltère.', levels: [{ n: 'Rowing un bras appuyé sur le lit, 12 kg', pose: 'rowOne', meuble: 'lit' }, { n: 'Rowing un bras, pause de 2 s en haut', pose: 'rowOne', meuble: 'lit', tempo: true }] },
  sdtdb: { n: 'Soulevé de terre jambes tendues aux haltères', m: { p: ['ischios'], s: ['fessiers'] }, place: 'maison', kg: true, legs: true, cue: 'Dos plat, haltères le long des cuisses jusqu\'à mi-tibia, remonte en serrant les fessiers.', err: 'Le dos qui s\'arrondit.', levels: [{ n: 'Soulevé de terre jambes tendues, 2 haltères', pose: 'rdl' }, { n: 'Soulevé de terre sur une jambe, 1 haltère', pose: 'rdl', per: true }, { n: 'Soulevé de terre jambes tendues 2 × 12 kg, tempo 3 s', pose: 'rdl', tempo: true }] },
  press: { n: 'Développé épaules assis', m: { p: ['epaules'], s: ['triceps'] }, place: 'maison', kg: true, cue: 'Assis dos droit, côtes rentrées, pousse les haltères au-dessus de la tête.', err: 'Cambrer le bas du dos.', levels: [{ n: 'Développé épaules assis, 2 haltères', pose: 'press' }, { n: 'Développé épaules assis, tempo 3 s', pose: 'press', tempo: true }] },
  hammer: { n: 'Curl marteau', m: { p: ['biceps'], s: [] }, place: 'maison', kg: true, cue: 'Coudes collés au buste, paumes face à face, sans élan.', err: 'Balancer le buste.', levels: [{ n: 'Curl marteau, 12 kg', pose: 'curl' }, { n: 'Curl marteau, tempo 3-0-3', pose: 'curl', tempo: true }] },
  diamond: { n: 'Pompes diamant', m: { p: ['triceps'], s: ['pecs'] }, place: 'both', cue: 'Mains en losange sous la poitrine, coudes le long du corps.', err: 'Coudes qui s\'écartent.', levels: [{ n: 'Pompes serrées mains sur le lit', pose: 'pushIncline', meuble: 'lit' }, { n: 'Pompes diamant', pose: 'pushFloor' }, { n: 'Pompes diamant pieds surélevés', pose: 'pushDecline', meuble: 'chaise' }] }
};

/* SP-07 : 3 consignes par exercice (la 1re erreur fréquente est dans .err) */
const SP_CUES = {
  push: ['Mains sous les épaules, un peu plus larges.', 'Côtes rentrées, fesses serrées : le corps reste droit comme une planche.', 'Coudes à 45° du corps, la poitrine descend entre les mains.'],
  pike: ['Mains largeur d\'épaules, fesses le plus haut possible.', 'La tête descend devant les mains, coudes vers l\'arrière.', 'Repousse le sol jusqu\'à avoir les bras tendus.'],
  row: ['Mains au bord de la table, largeur d\'épaules.', 'Corps gainé, talons au sol.', 'Tire la poitrine vers le bord, serre les omoplates 1 s en haut.'],
  rowbag: ['Pieds largeur de hanches, genoux souples.', 'Dos plat, buste penché à 45°.', 'Tire le sac vers le nombril, coudes près du corps.'],
  ytw: ['À plat ventre, front sur une serviette.', 'Pouces vers le plafond, bras décollés du sol.', 'Pause de 2 s dans chaque lettre, sans cambrer.'],
  jambes: ['Talons au sol, genou dans l\'axe du pied.', 'Buste droit, regard devant toi.', 'Descends lentement, remonte en poussant dans le talon.'],
  squatsac: ['Sac bien serré sur les deux épaules.', 'Descends en 3 s, pause de 1 s en bas.', 'Talons au sol, poitrine haute.'],
  hip: ['Pieds à plat, tibias verticaux en haut du mouvement.', 'Menton rentré, côtes basses.', 'Serre les fessiers 1 s en haut, sans cambrer.'],
  sdtsac: ['Sac tenu devant toi à deux mains.', 'Genoux légèrement fléchis, fesses en arrière.', 'Dos plat : descends jusqu\'à sentir l\'arrière des cuisses.'],
  glissade: ['Sur le dos, talons sur une serviette (sol lisse).', 'Lève le bassin et garde-le haut.', 'Ramène les talons vers les fesses, puis repousse lentement.'],
  mollets: ['Avant du pied sur une marche ou un gros livre.', 'Monte le plus haut possible, 1 s en haut.', 'Descends lentement sous la marche, sans rebondir.'],
  respi: ['Dos au sol, pieds sur la chaise, genoux à 90°.', 'Inspire par le nez, dans le ventre et les côtés.', 'Souffle tout l\'air : les côtes descendent, le bas du dos se colle.'],
  deadbug: ['Sur le dos, genoux à 90°, bras vers le plafond.', 'Plaque le bas du dos contre le tapis.', 'Allonge bras et jambe opposés en soufflant, reviens, change de côté.'],
  planche: ['Coudes sous les épaules.', 'Côtes rentrées, fesses serrées.', 'Souffle fort et longtemps pendant la tenue.'],
  lateral: ['Coude sous l\'épaule, corps de profil.', 'Hanches hautes : tête, bassin et pieds alignés.', 'Respire calmement, puis change de côté.'],
  birddog: ['Mains sous les épaules, genoux sous les hanches.', 'Tends le bras et la jambe opposés, 3 s tenu.', 'Dos plat : un verre posé dessus ne tomberait pas.'],
  bulgdb: ['Pied arrière sur le lit, haltères le long du corps.', 'Buste droit, genou avant dans l\'axe du pied.', 'Pousse dans le talon avant pour remonter.'],
  floorpress: ['Couché, genoux pliés, haltères au-dessus de la poitrine.', 'Coudes à 45° du corps : ils touchent le sol en bas.', 'Pousse vers le plafond sans cogner les haltères.'],
  rowone: ['Main et genou du même côté sur le lit.', 'Dos plat, regard vers le sol.', 'Tire le coude vers la hanche, redescends lentement.'],
  sdtdb: ['Haltères devant les cuisses, genoux souples.', 'Fesses en arrière, dos plat.', 'Descends jusqu\'à mi-tibia, remonte en serrant les fessiers.'],
  press: ['Assis, dos droit, haltères à hauteur d\'épaules.', 'Côtes rentrées, fessiers serrés.', 'Pousse au-dessus de la tête, redescends lentement.'],
  hammer: ['Debout, paumes face à face.', 'Coudes collés au buste.', 'Monte sans élan, redescends en 3 s.'],
  diamond: ['Mains en losange sous la poitrine.', 'Coudes le long du corps.', 'Côtes rentrées, fesses serrées : corps bien droit.']
};
/* SP-08 : sécurité des meubles, avant la 1re utilisation de la table, de la chaise ou du lit */
const SP_SAFETY = {
  table: { n: 'Table (rowing dessous)', checks: ['La table est lourde et ne bascule pas quand tu tires doucement sur le bord.', 'Ses pieds sont calés contre un mur, ou un sac lourd est posé dessus.', 'Tes mains tiennent le milieu du bord, jamais un coin.', 'Rien de fragile ni de chaud sur la table.'] },
  chaise: { n: 'Chaise (pieds surélevés)', checks: ['Chaise à 4 pieds, sans roulettes, pas pliante.', 'Dossier contre le mur : elle ne peut pas reculer.', 'Sol qui ne glisse pas (tapis ou chaussettes antidérapantes, pas de chaussettes lisses).'] },
  lit: { n: 'Lit (fentes, hip thrust, pompes)', checks: ['Le lit ne roule pas et ne bouge pas quand tu appuies sur le bord.', 'Tu prends appui sur le cadre ou le bord ferme, pas au milieu du matelas.'] }
};
/* Niveau de départ (index) de chaque échelle */
const SP_START = { push: 1, pike: 0, row: 1, rowbag: 0, ytw: 0, jambes: 3, squatsac: 1, hip: 2, sdtsac: 0, glissade: 0, mollets: 1, respi: 0, deadbug: 1, planche: 1, lateral: 1, birddog: 0, bulgdb: 0, floorpress: 0, rowone: 0, sdtdb: 0, press: 0, hammer: 0, diamond: 1 };
/* Les trois séances (onglet Sport du doc). Une ligne = un exercice, ou deux en alternance (sup). */
const SP_SESSIONS = {
  A: { n: 'Séance A', place: 'kot', day: 'lun', min: 45, lines: [
    { ex: 'jambes', sets: 3, min: 8, max: 15 },
    { sup: [{ ex: 'push', sets: 3, min: 8, max: 20 }, { ex: 'row', sets: 3, min: 8, max: 20 }] },
    { ex: 'hip', sets: 3, min: 10, max: 20 },
    { ex: 'mollets', sets: 2, min: 12, max: 20 }, // V5.6 (V55-09) : mollets sur une jambe aussi le lundi → 4 séries par semaine (2 en A, 2 en B)
    { ex: 'pike', sets: 2, min: 6, max: 15 },
    { ex: 'ytw', sets: 2, min: 6, max: 6 },
    { sup: [{ ex: 'deadbug', sets: 2, min: 8, max: 8 }, { ex: 'lateral', sets: 2, min: 20, max: 40 }] }] },
  B: { n: 'Séance B', place: 'kot', day: 'jeu', min: 45, lines: [
    { ex: 'squatsac', sets: 3, min: 10, max: 20 },
    { sup: [{ ex: 'row', sets: 3, min: 8, max: 20 }, { ex: 'push', sets: 3, min: 8, max: 20, slow: true }] },
    { ex: 'sdtsac', sets: 3, min: 10, max: 20 },
    { ex: 'glissade', sets: 2, min: 6, max: 12 },
    { ex: 'mollets', sets: 2, min: 12, max: 20 },
    { sup: [{ ex: 'planche', sets: 2, min: 20, max: 30 }, { ex: 'birddog', sets: 2, min: 8, max: 8 }] }] },
  C: { n: 'Séance C', place: 'maison', day: 'sam', min: 50, lines: [
    { ex: 'bulgdb', sets: 3, min: 8, max: 12 },
    { sup: [{ ex: 'floorpress', sets: 3, min: 8, max: 15 }, { ex: 'rowone', sets: 3, min: 8, max: 15 }] },
    { ex: 'sdtdb', sets: 3, min: 8, max: 12 },
    { ex: 'press', sets: 2, min: 8, max: 12 },
    { sup: [{ ex: 'hammer', sets: 2, min: 10, max: 15 }, { ex: 'diamond', sets: 2, min: 10, max: 15 }] },
    { sup: [{ ex: 'deadbug', sets: 2, min: 8, max: 8 }, { ex: 'respi', sets: 2, min: 5, max: 5 }] }] }
};
const SP_WARMUP = [
  { n: 'Respiration 90/90', d: 75, txt: '5 respirations', cue: 'Dos au sol, pieds sur la chaise, souffle tout l\'air en rentrant les côtes.' },
  { n: 'Dos rond / dos creux à quatre pattes', d: 75, txt: '10 fois', cue: 'Lentement, en suivant ta respiration.' },
  { n: 'Squats lents', d: 75, txt: '10 fois', cue: 'Descends en 3 s, talons au sol.' },
  { n: 'Pompes mains sur le lit', d: 75, txt: '10 fois', cue: 'Côtes rentrées, fesses serrées.' }
];
const SP_REST = 75; // 60 à 90 s entre les séries
function spLevel(levels, id) { const L = SP_LADDERS[id]; const i = levels && levels[id] != null ? levels[id] : SP_START[id]; return Math.max(0, Math.min(L.levels.length - 1, i)); }
function spLevelInfo(levels, id) { const L = SP_LADDERS[id]; const i = spLevel(levels, id); return Object.assign({ idx: i, total: L.levels.length }, L.levels[i]); }
/* Lignes d'une séance (avec la version courte : 3 premières lignes, 2 séries chacune) */
function spLines(kind, short) {
  const S = SP_SESSIONS[kind]; let lines = S.lines;
  if (short) lines = lines.slice(0, 3).map(l => l.sup ? { sup: l.sup.map(x => Object.assign({}, x, { sets: Math.min(2, x.sets) })) } : Object.assign({}, l, { sets: Math.min(2, l.sets) }));
  return lines;
}
/* Séries par muscle pour une liste de séances (fractions : 1 pour un muscle principal, 0,5 pour un secondaire) */
function spMuscleSets(entries) {
  const out = {}; Object.keys(SP_MUSCLES).forEach(k => { out[k] = 0; });
  entries.forEach(e => { const L = SP_LADDERS[e.ex]; if (!L) return; L.m.p.forEach(m => { out[m] += e.sets; }); L.m.s.forEach(m => { out[m] += e.sets * 0.5; }); });
  return out;
}
function spFlat(lines) { const out = []; lines.forEach(l => (l.sup || [l]).forEach(x => out.push(x))); return out; }
function spWeekPlanSets() { return spMuscleSets(spFlat(SP_SESSIONS.A.lines).concat(spFlat(SP_SESSIONS.B.lines), spFlat(SP_SESSIONS.C.lines))); }
/* Séries faites cette semaine (historique V5.5 : items avec ladder) */
function spDoneSets(history, fromISO, toISO) {
  const e = [];
  (history || []).forEach(h => { if (h.date < fromISO || h.date > toISO) return; (h.items || []).forEach(it => { if (it.ladder) e.push({ ex: it.ladder, sets: it.sets.filter(s => s.done).length }); }); });
  return spMuscleSets(e);
}
/* Fabrique la séance (items au format de l'écran de séance). opts : { levels, kind, short, place, bagKg, extraSets: {muscle: n} } */
function spNewSession(opts) {
  const kind = opts.kind; const S = SP_SESSIONS[kind]; const lines = spLines(kind, opts.short);
  const items = []; let gi = 0; const extra = Object.assign({}, opts.extraSets || {});
  lines.forEach(l => {
    const grp = l.sup ? 'g' + (gi++) : null;
    (l.sup || [l]).forEach(x => {
      const L = SP_LADDERS[x.ex]; const lv = spLevelInfo(opts.levels, x.ex);
      let sets = x.sets;
      // SP-05 : une série de plus là où le muscle manque cette semaine (au plus une par muscle)
      const need = L.m.p.find(m => extra[m] > 0); if (need) { sets++; extra[need]--; }
      const per = lv.noPer ? null : (L.per === 'jambe' ? 'jambe' : L.per === 'côté' || lv.per ? (L.legs ? 'jambe' : 'côté') : L.per === 'lettre' ? 'lettre' : null);
      items.push({
        exId: 'L:' + x.ex, ladder: x.ex, name: L.n, label: lv.n + (x.slow && !lv.tempo ? ' (lentes)' : ''), level: lv.idx, levels: L.levels.length,
        kind: L.kg ? 'kg' : 'reps', unit: L.unit === 's' ? 's' : L.unit === 'resp' ? 'resp' : 'reps', usesKg: !!L.kg, kg: L.kg ? 12 : null,
        bag: !!lv.bag, bagKg: lv.bag ? (opts.bagKg || 0) : null, meuble: lv.meuble || L.meuble || null, tempo: !!(lv.tempo || x.slow),
        min: x.min, max: x.max, rest: SP_REST, perSide: !!per, per, sup: grp, pose: lv.pose,
        sets: Array.from({ length: sets }, () => ({ reps: null, kg: null, rir: null, done: false }))
      });
    });
  });
  return { id: 's' + Date.now(), v55: true, kind, short: !!opts.short, place: S.place, date: opts.date, start: Date.now(), idx: 0, items, rest: null };
}

/* Jours des séances : les jours « muscu » de ta semaine, du lundi au dimanche. C va au samedi (maison) s'il est en muscu. */
function spSchedule(dayTypes) {
  const order = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'];
  const mus = order.filter(k => (dayTypes || {})[k] === 'muscu');
  const out = {};
  const c = mus.indexOf('sam') >= 0 ? 'sam' : mus.length >= 3 ? mus[mus.length - 1] : null;
  const rest = mus.filter(k => k !== c);
  if (rest[0]) out.A = rest[0]; if (rest[1]) out.B = rest[1]; if (c) out.C = c;
  return out;
}
/* SP-01 : pas d'haltères au kot — une séance C au kot devient A ou B (celle qui n'est pas encore faite cette semaine) */
function spPickForPlace(kind, place, doneKinds) {
  if (place !== 'kot' || SP_SESSIONS[kind].place !== 'maison') return kind;
  doneKinds = doneKinds || [];
  return doneKinds.indexOf('A') < 0 ? 'A' : doneKinds.indexOf('B') < 0 ? 'B' : 'A';
}
/* Libellés d'une ligne de séance (pour les listes) */
function spLineText(line, levels) {
  const one = x => { const L = SP_LADDERS[x.ex]; const lv = spLevelInfo(levels, x.ex); const per = lv.noPer ? '' : L.per === 'jambe' || (lv.per && L.legs) ? ' / jambe' : L.per === 'côté' || lv.per ? ' / côté' : L.per === 'lettre' ? ' / lettre' : '';
    const u = L.unit === 's' ? ' s' : L.unit === 'resp' ? ' respirations' : '';
    return { name: lv.n, target: x.sets + ' × ' + (x.min === x.max ? x.min : x.min + '–' + x.max) + u + per, lv }; };
  return (line.sup || [line]).map(one);
}
/* SP-02 : niveau suivant si tu dépasses le haut de la fourchette sur 2 séries ; niveau d'avant si 2 séries sous le bas.
 * SP-09 : pour un exercice avec sac au dernier niveau, « ajoute une bouteille ». Renvoie [{ ex, dir, from, to, why, bottle }] */
function spLevelChanges(session) {
  const out = [];
  (session.items || []).forEach(it => {
    if (!it.ladder || it.unit === 'resp') return; const L = SP_LADDERS[it.ladder]; const done = it.sets.filter(s => s.done);
    if (done.length < 2) return;
    const above = done.filter(s => (s.reps || 0) > it.max || ((s.reps || 0) >= it.max && (s.rir || 0) >= 3)).length;
    const below = done.filter(s => (s.reps || 0) < it.min && (s.rir == null || s.rir === 0)).length;
    if (above >= 2) {
      if (it.bag && it.level >= L.levels.length - 1) out.push({ ex: it.ladder, dir: 'bottle', why: 'au-dessus de ' + it.max + ' sur ' + above + ' séries avec le sac' });
      else if (it.level < L.levels.length - 1) out.push({ ex: it.ladder, dir: 'up', from: it.level, to: it.level + 1, why: 'au-dessus de ' + it.max + (it.unit === 's' ? ' s' : '') + ' sur ' + above + ' séries' });
    } else if (below >= 2 && it.level > 0) out.push({ ex: it.ladder, dir: 'down', from: it.level, to: it.level - 1, why: 'sous ' + it.min + (it.unit === 's' ? ' s' : '') + ' sur ' + below + ' séries' });
  });
  return out;
}
/* SP-04 : la dernière fois et le record (à ce niveau) */
function spLastAndRecord(history, ladder, level) {
  let last = null, rec = 0;
  (history || []).forEach(h => (h.items || []).forEach(it => {
    if (it.ladder !== ladder || it.level !== level) return;
    const reps = it.sets.filter(s => s.done).map(s => s.reps || 0);
    if (!reps.length) return; last = { date: h.date, reps }; rec = Math.max(rec, Math.max.apply(null, reps));
  }));
  return { last, rec };
}
/* SP-11 : quelle séance aujourd'hui ? Jamais deux le même jour ; une séance ratée passe au lendemain. */
const SP_DAYIDX = { dim: 0, lun: 1, mar: 2, mer: 3, jeu: 4, ven: 5, sam: 6 };
function spISO(y, m, d) { const x = new Date(y, m - 1, d, 12); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }
function spAdd(iso, n) { const p = iso.split('-').map(Number); return spISO(p[0], p[1], p[2] + n); }
function spWd(iso) { const p = iso.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], 12).getDay(); }
function spDue(history, todayISO, schedule) {
  schedule = schedule || { A: 'lun', B: 'jeu', C: 'sam' };
  const wd = spWd(todayISO);
  const weekStart = spAdd(todayISO, -((wd + 6) % 7)); // lundi
  const doneThisWeek = k => (history || []).some(h => h.kind === k && h.date >= weekStart && h.date <= todayISO);
  const doneToday = (history || []).some(h => h.date === todayISO && h.v55);
  if (doneToday) return { kind: null, why: 'today' };
  const order = ['A', 'B', 'C'];
  for (const k of order) { if (schedule[k] && SP_DAYIDX[schedule[k]] === wd && !doneThisWeek(k)) return { kind: k, catchup: false }; }
  // rattrapage : une séance ratée passe au lendemain (et ainsi de suite jusqu'au prochain jour de séance), jamais deux le même jour
  const tIdx = (wd + 6) % 7; // lundi = 0
  const otherToday = order.some(o => schedule[o] && SP_DAYIDX[schedule[o]] === wd);
  if (!otherToday) for (const k of order) {
    if (!schedule[k]) continue; const pdIdx = (SP_DAYIDX[schedule[k]] + 6) % 7;
    if (pdIdx < tIdx && !doneThisWeek(k)) return { kind: k, catchup: true, from: schedule[k], short: wd === 5 };
  }
  return { kind: null, why: 'none' };
}
/* SP-12 : suggestion d'achat seulement si tout stagne 3 semaines malgré les échelles */
function spGearSuggestion(history, nowISO) {
  const v = (history || []).filter(h => h.v55); if (v.length < 6) return null;
  const cutoff = spAdd(nowISO, -21); if (v[0].date > cutoff) return null; // au moins 3 semaines d'historique
  const recent = v.filter(h => h.date >= cutoff), older = v.filter(h => h.date < cutoff);
  if (recent.length < 4 || !older.length) return null;
  const best = (list, lad) => { let b = 0; list.forEach(h => h.items.forEach(it => { if (it.ladder === lad) b = Math.max(b, it.level * 1000 + (it.bagKg || 0) * 10 + Math.max.apply(null, it.sets.map(s => s.done ? s.reps || 0 : 0).concat([0]))); })); return b; };
  const ladders = {}; recent.forEach(h => h.items.forEach(it => { if (it.ladder) ladders[it.ladder] = true; }));
  if (Object.keys(ladders).some(l => best(recent, l) > best(older, l))) return null;
  return { kind: 'gear', text: 'Tout stagne depuis 3 semaines malgré les niveaux. Le meilleur achat pour le kot : une barre de traction de porte et des élastiques (peu chers, peu de place). Les haltères réglables viendront après.' };
}
/* Tests : aucun exercice à haltères au kot, aucun relevé de jambes au sol ni hollow jambes tendues */
const SP_BANNED = /relev[ée]s? de jambes|hollow/i;
const DEADBUG_VARIANTS = ['Dead bug lent', 'Dead bug, un talon touche le sol', 'Dead bug, jambe tendue (dos collé)'];
if (typeof module !== 'undefined') Object.assign(module.exports, { DEADBUG_VARIANTS, SP_PLACES, SP_LADDERS, SP_CUES, SP_SAFETY, SP_SESSIONS, SP_START, SP_MUSCLES, SP_MAJOR, SP_ANAT, SP_WARMUP, SP_BANNED, placeFor, spLevel, spLevelInfo, spLines, spMuscleSets, spFlat, spWeekPlanSets, spDoneSets, spNewSession, spLevelChanges, spLastAndRecord, spDue, spGearSuggestion, spSchedule, spPickForPlace, spLineText, spAdd, spWd, SP_DAYIDX });
