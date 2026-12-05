/* Ma sèche — V5.4 : suivi de progression dans le module sport :
 *     node tests/sport.test.js
 * Un exercice qui stagne 2 séances de suite (même variante, même tempo) → progression suivante proposée :
 * plus de reps, tempo lent, version un bras / une jambe (ou variante supérieure), repos plus court.
 * Tout stagne → haltères réglables. Une séance qui progresse ne déclenche rien. */
const SP = require('../js/sport.js');
let fails = 0, checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { fails++; console.log('  ✗ ' + msg); } };
const plan = SP.sportDefaults();
/* séance fictive : reps par exercice (même nombre à chaque série) */
function session(date, reps, opts) {
  opts = opts || {};
  const s = SP.newSession(plan, date);
  s.items.forEach(it => {
    const r = reps[it.exId]; if (r == null) return;
    if (opts.variant && opts.variant[it.exId] != null) it.variant = opts.variant[it.exId];
    if (it.kind === 'circuit') it.sets.forEach(x => { x.done = true; it.stations.forEach(st => { x.vals[st.key] = r; }); });
    else it.sets.forEach(x => { x.done = true; x.reps = r; });
  });
  return { id: 's' + date, date, items: s.items };
}
const base = { push: 12, pull: 10, close: 12, curl: 11, core: 40 };
const H = (list) => list.map((r, i) => session('2026-11-' + String(10 + i * 2).padStart(2, '0'), Object.assign({}, base, r)));

console.log('1. Détection de la stagnation');
let h = H([{ push: 12 }, { push: 12 }, { push: 11 }]);
let st = SP.progressStatus(SP.exerciseSeries(h, 'push'));
ok(st.st === 'stag', 'pompes 12 → 12 → 11 reps : stagne (' + st.st + ')');
h = H([{ push: 12 }, { push: 13 }, { push: 12 }]);
ok(SP.progressStatus(SP.exerciseSeries(h, 'push')).st !== 'stag', '12 → 13 → 12 : a progressé à la 2e séance, pas encore « stagne »');
h = H([{ push: 12 }, { push: 12 }, { push: 13 }]);
ok(SP.progressStatus(SP.exerciseSeries(h, 'push')).st === 'up', '12 → 12 → 13 : progresse');
h = H([{ push: 12 }, { push: 12 }]);
ok(SP.progressStatus(SP.exerciseSeries(h, 'push')).st !== 'stag', '2 séances seulement : pas de verdict');
// changement de variante : on ne compare pas des choses différentes
h = [session('2026-11-10', Object.assign({}, base, { push: 14 })), session('2026-11-12', Object.assign({}, base, { push: 10 }), { variant: { push: 2 } }), session('2026-11-14', Object.assign({}, base, { push: 10 }), { variant: { push: 2 } })];
ok(SP.progressStatus(SP.exerciseSeries(h, 'push')).st !== 'stag', 'nouvelle variante (moins de reps, c\'est normal) : pas « stagne »');

console.log('2. Progression suivante proposée');
h = H([{ pull: 10, push: 12 }, { pull: 10, push: 13 }, { pull: 9, push: 14 }]);
let sug = SP.stagnationSuggestions(h, plan);
const sp = sug.find(x => x.exId === 'pull');
ok(sp && sp.kind === 'stag', 'tirage dos stagne → suggestion');
ok(sp && ['reps', 'tempo', 'variant', 'rest'].every(c => sp.opts.some(o => o.c === c)), 'choix : plus de reps, tempo lent, version supérieure, repos plus court (' + (sp ? sp.opts.map(o => o.c).join(', ') : '') + ')');
ok(sp && /Version un bras|Variante supérieure/.test(sp.opts.find(o => o.c === 'variant').label), 'libellé de la version suivante : ' + (sp ? sp.opts.find(o => o.c === 'variant').label : ''));
ok(!sug.some(x => x.exId === 'push'), 'les pompes qui ne stagnent pas ne sont pas citées');
{ const pl = SP.sportDefaults(); const ex = pl.find(e => e.id === 'pull'); const r0 = ex.rest, m0 = ex.max;
  SP.applySuggestion(pl, sp, 'reps'); ok(ex.max === m0 + 2 && ex.min === 10, 'plus de reps : fourchette +2 (' + ex.min + '–' + ex.max + ')');
  SP.applySuggestion(pl, sp, 'rest'); ok(ex.rest === Math.max(45, r0 - 15), 'repos plus court : ' + r0 + ' → ' + ex.rest + ' s');
  SP.applySuggestion(pl, sp, 'tempo'); ok(ex.tempo === true, 'tempo lent');
  const v0 = ex.variant; SP.applySuggestion(pl, sp, 'variant'); ok(ex.variant === v0 + 1, 'version suivante'); }
{ // en bas de la liste : une jambe (soulevé de terre)
  const pl = SP.sportDefaults(); const ex = pl.find(e => e.id === 'rdl'); ex.enabled = true;
  const hh = [10, 10, 10].map((r, i) => { const s = SP.newSession(pl, '2026-11-1' + i); s.items.forEach(it => it.sets.forEach(x => { x.done = true; x.reps = it.exId === 'rdl' ? r : 12 + i; })); return { id: 's' + i, date: s.date, items: s.items }; });
  const g = SP.stagnationSuggestions(hh, pl).find(x => x.exId === 'rdl');
  ok(g && g.opts.some(o => o.c === 'variant' && /une jambe/i.test(o.label)), 'soulevé de terre : « version une jambe » proposée (' + (g ? g.opts.map(o => o.label).join(' | ') : '') + ')'); }

console.log('3. Tout stagne → haltères réglables');
h = H([{}, {}, {}]);
sug = SP.stagnationSuggestions(h, plan);
ok(sug.some(x => x.kind === 'gear' && /haltères réglables/.test(x.text)), 'toutes les séances identiques : suggestion d\'haltères réglables');
h = H([{}, {}, { curl: 12 }]);
ok(!SP.stagnationSuggestions(h, plan).some(x => x.kind === 'gear'), 'un exercice progresse : pas d\'haltères');

console.log('\n' + (fails ? '✗ ' + fails + ' échec(s) sur ' + checks + ' vérifications' : '✓ ' + checks + ' vérifications réussies'));
process.exit(fails ? 1 : 0);
