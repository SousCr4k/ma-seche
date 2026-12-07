/* Ma sèche — V5.5 (V54-01) : lipides plafonnés :
 *     node tests/lipides55.test.js
 * Sur 30 semaines : aucun repas au-dessus de 20 g de lipides, aucune journée au-dessus de 51 g (48 g + 3 g de tolérance).
 * Les protéines perdues sont complétées par une protéine maigre (skyr / fromage blanc sans lactose, blanc de poulet),
 * jamais par un poisson gras. Salade de sardines sans huile ; porridge du lundi : 1 œuf + fromage blanc sans lactose. */
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { console, Math, Date, Object, Array, Set, Map, JSON, String, Number, parseFloat, parseInt, isNaN, RegExp, Infinity };
vm.createContext(ctx);
for (const f of ['catalogue.js', 'catalogue-extra.js', 'recipes.js', 'shelf.js', 'engine.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx);
const R = c => vm.runInContext(c, ctx);
let fails = 0, checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { fails++; console.log('  ✗ ' + msg); } };
R(`var st = { profile: { weightKg: 60, heightCm: 160, phase: 1, mode: 'seche', kcalAdjust: 0, protG: 128, fatG: 48, superplus: 'gratuite', programStart: '2026-11-29', autoCheapest: true, dial: 6 },
  week: { start: '2026-12-06', seed: 4242, dayTypes: { dim: 'marche', lun: 'muscu', mar: 'marche2', mer: 'marche2', jeu: 'muscu', ven: 'repos', sam: 'muscu' }, dinners: [], subs: {}, checked: {}, force: {}, mealOv: {} },
  priceOverrides: {}, macroOverrides: {}, inventory: {}, days: {}, stockHave: {}, weekHist: [] };`);
const MAXM = R('MEAL_FAT_MAX'), TOL = R('DAY_FAT_TOL');
ok(MAXM === 20 && TOL === 3, 'plafonds : 20 g par repas, cible + 3 g par jour');

console.log('1. 30 semaines : aucun repas > 20 g, aucune journée > 51 g');
let hist = [], seed = 777, nM = 0, nD = 0, maxM = 0, maxD = 0, lean = 0, pMin = 1e9, kDev = 0;
for (let w = 0; w < 30; w++) {
  seed = (seed + 104729) % 1e9;
  const q = R('generateDinners')(seed, { hist: hist.slice(-8), thuFresh: true }); hist.push(q);
  R(`st.week.dinners = ${JSON.stringify(q)}; st.week.mealOv = {}; var P = buildWeek(st);`);
  const days = R(`P.days.map(d => ({ key: d.key, tf: d.targets.f, tp: d.targets.p, f: d.mac.f, p: d.mac.p, k: d.mac.kcal, tk: d.slotTargets.kcal, partial: d.partial,
    meals: d.meals.map(m => ({ slot: m.slot, id: m.tpl.id, f: m.mac.f, lean: m.items.filter(i => i.lean).map(i => i.id), fish: m.items.filter(i => i.lean && i.pr.g === 'poisson-gras').length })) }))`);
  days.forEach(d => {
    nD++; maxD = Math.max(maxD, d.f);
    ok(d.f <= d.tf + TOL + 1e-9, 'semaine ' + (w + 1) + ', ' + d.key + ' : ' + d.f.toFixed(1) + ' g de lipides (max ' + (d.tf + TOL) + ' g)');
    if (!d.partial) { pMin = Math.min(pMin, d.p - d.tp); kDev = Math.max(kDev, Math.abs(d.k - d.tk)); ok(d.p >= d.tp - 3, 'semaine ' + (w + 1) + ', ' + d.key + ' : protéines ' + d.p.toFixed(1) + ' g pour ' + d.tp + ' g'); }
    d.meals.forEach(m => {
      nM++; maxM = Math.max(maxM, m.f); lean += m.lean.length;
      ok(m.f <= MAXM + 1e-9, 'semaine ' + (w + 1) + ', ' + d.key + ' ' + m.slot + ' (' + m.id + ') : ' + m.f.toFixed(1) + ' g de lipides');
      ok(!m.fish, 'complément en poisson gras (' + m.id + ')');
    });
  });
}
console.log('   ' + nM + ' repas (max ' + maxM.toFixed(1) + ' g) · ' + nD + ' journées (max ' + maxD.toFixed(1) + ' g) · ' + lean + ' compléments maigres · protéines au pire ' + pMin.toFixed(1) + ' g de la cible · calories à ' + Math.round(kDev) + ' kcal au plus');

console.log('2. Recettes');
const sard = R(`DINNERS.find(d => d.id === 'sardines-pdt')`);
ok(!sard.items.some(i => /^huile/.test(i.id)) && !sard.steps.some(x => /huile d.olive/.test(x)), 'salade de sardines : plus d\'huile');
const pl = R(`BREAKFASTS.find(b => b.id === 'pdj-placard')`);
const eggs = pl.items.find(i => i.id.indexOf('oeufs') === 0), fb = pl.items.find(i => i.id === 'fb-sl');
ok(eggs && eggs.g <= 60 && eggs.role === 'X', 'porridge du lundi : 1 œuf (' + (eggs && eggs.g) + ' g)');
ok(fb && fb.role === 'P', 'porridge du lundi : fromage blanc sans lactose');
ok(/1 œuf/.test(pl.n) && /fromage blanc/.test(pl.n), 'nom du porridge mis à jour (« ' + pl.n + ' »)');

console.log('3. Un repas trop gras est corrigé dans le bon ordre');
R(`var tplM = DINNERS.find(d => d.id === 'maquereau-pates'); var resM = solveMeal(tplM, { p: 40, c: 60 }, st);`);
const rm = R(`({ f: resM.mac.f, p: resM.mac.p, items: resM.items.filter(i => i.role !== 'S').map(i => ({ id: i.id, g: i.g, lean: !!i.lean, role: i.role })) })`);
ok(rm.f <= 20 + 1e-9, 'maquereau pour 40 g de protéines : ' + rm.f.toFixed(1) + ' g de lipides');
ok(rm.p >= 38, 'protéines gardées (' + rm.p.toFixed(1) + ' g pour 40 g)');
ok(rm.items.some(i => i.lean && /skyr|fb-sl|poulet/.test(i.id)), 'complément maigre ajouté (' + rm.items.filter(i => i.lean).map(i => i.id + ' ' + i.g + ' g').join(', ') + ')');

console.log('\n' + (fails ? '✗ ' + fails + ' échec(s)' : '✓ ' + checks + ' vérifications réussies'));
process.exit(fails ? 1 : 0);
