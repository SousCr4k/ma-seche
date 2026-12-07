/* Ma sèche — V5.8 : tests du budget (onglet « Budget et eau (spec) », tests 1 à 6 ; le 7 est le test de mise en page).
 *     node tests/budget58.test.js            → 30 semaines par budget (version complète, quelques minutes)
 *     WEEKS=3 node tests/budget58.test.js    → version rapide
 * Les semaines s'enchaînent comme dans la vraie vie : l'historique des soupers suit (variété sur 4 semaines),
 * le stock de base (huile, épices, sel…) est au kot, le frais part de zéro chaque semaine (cas le plus cher). */
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { console, Math, Date, Object, Array, Set, Map, JSON, String, Number, parseFloat, parseInt, isNaN, RegExp, Infinity };
vm.createContext(ctx);
for (const f of ['catalogue.js', 'catalogue-extra.js', 'recipes.js', 'shelf.js', 'engine.js', 'stock.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx);
const R = c => vm.runInContext(c, ctx);
const WEEKS = +process.env.WEEKS || 30;
let fails = 0, checks = 0;
const ok = (cond, msg, quiet) => { checks++; if (!cond) { fails++; console.log('  ✗ ' + msg); } else if (!quiet) console.log('  ✓ ' + msg); };
R(`var mk = seed => { const s = { profile: { weightKg: 71, heightCm: 178, phase: 1, mode: 'seche', kcalAdjust: 0, protG: 128, fatG: 48, superplus: 'gratuite', programStart: '2026-11-29', dial: 6 },
  week: { start: '2026-12-06', seed, dinners: null, dayTypes: { dim: 'repos', lun: 'repos', mar: 'muscu', mer: 'repos', jeu: 'marche', ven: 'repos' }, walkKm: {}, subs: {}, checked: {}, force: {}, mealOv: {}, status: 'proposal' },
  priceOverrides: {}, macroOverrides: {}, inventory: {}, days: {}, stockHave: {}, weekHist: [] };
  Object.keys(CAT_INDEX).forEach(id => { if (CAT_INDEX[id].stock) s.stockHave[id] = true; }); return s; }`);
const MAXM = R('MEAL_FAT_MAX'), TOL = R('DAY_FAT_TOL');
function nutrition(tag, dinners, picks) {
  R(`var W = mk(1); W.week.dinners = ${JSON.stringify(dinners)}; W.week.budPick = ${JSON.stringify(picks || {})}; var P = buildWeek(W);`);
  const days = R(`P.days.map(d => ({ key: d.key, tf: d.targets.f, tp: d.targets.p, f: d.mac.f, p: d.mac.p, k: d.mac.kcal, tk: d.slotTargets.kcal, partial: d.partial, meals: d.meals.map(m => ({ slot: m.slot, id: m.tpl.id, f: m.mac.f, items: m.items.map(i => i.id) })) }))`);
  let bad = 0, kDev = 0, pMin = 1e9;
  days.forEach(d => {
    if (d.f > d.tf + TOL + 1e-9) { bad++; console.log('    ' + tag + ' ' + d.key + ' : ' + d.f.toFixed(1) + ' g de lipides'); }
    if (!d.partial) { pMin = Math.min(pMin, d.p - d.tp); kDev = Math.max(kDev, Math.abs(d.k - d.tk) / d.tk); if (d.p < d.tp - 3) { bad++; console.log('    ' + tag + ' ' + d.key + ' : protéines ' + d.p.toFixed(1) + ' / ' + d.tp); } if (d.tp < 125) { bad++; console.log('    ' + tag + ' cible de protéines ' + d.tp); } }
    d.meals.forEach(m => { if (m.f > MAXM + 1e-9) { bad++; console.log('    ' + tag + ' ' + d.key + ' ' + m.slot + ' : ' + m.f.toFixed(1) + ' g de lipides'); } if (m.items.some(id => /amande/.test(id))) { bad++; console.log('    ' + tag + ' amande dans ' + m.id); } });
  });
  return { bad, kDev, pMin, days };
}
const variety = seq => R(`(() => { const T = ${JSON.stringify(seq)}.map(id => DINNERS.find(d => d.id === id)); return { prot: new Set(T.map(t => t.prot)).size, fish: T.map(rotCat).filter(c => c === 'PB' || c === 'PG').length, uniq: new Set(T.map(t => t.id)).size, rice: T.filter(t => t.rice).length, cp: T.filter(t => t.carb === 'couscous-perle').length }; })()`);

console.log('1, 3 et 6. À 40, 45, 50, 55 et 60 € : ' + WEEKS + ' semaines chacune');
const summary = {};
for (const b of [40, 45, 50, 55, 60]) {
  let hist = [], seed = 777 + b, held = 0, refused = 0, worstK = 0, worstP = 1e9, maxT = 0, mins = [], t0 = Date.now();
  for (let w = 0; w < WEEKS; w++) {
    seed = (seed + 104729) % 1e9;
    R(`var S = mk(${seed}); S.week.dinners = generateDinners(${seed}, { hist: ${JSON.stringify(hist.slice(-8))}, thuFresh: true });`);
    const r = R(`budgetSearch(S, ${b}, { gen: { hist: ${JSON.stringify(hist.slice(-8))}, thuFresh: true }, first: S.week.dinners, draws: 120 })`);
    const pick = r.pick; hist.push(pick.dinners);
    const N = nutrition(b + ' € s' + (w + 1), pick.dinners, pick.picks); const V = variety(pick.dinners);
    worstK = Math.max(worstK, N.kDev); worstP = Math.min(worstP, N.pMin);
    ok(N.bad === 0, b + ' € semaine ' + (w + 1) + ' : protéines, énergie et lipides tenus', true);
    ok(V.prot >= 4 && V.fish === 2 && V.uniq === 5, b + ' € semaine ' + (w + 1) + ' : variété (' + V.prot + ' protéines, ' + V.fish + ' poissons, ' + V.uniq + ' soupers différents)', true);
    ok(V.rice <= 1 && V.cp <= 1, b + ' € semaine ' + (w + 1) + ' : riz et couscous perlé au plus 1 souper', true);
    if (r.ok) { held++; maxT = Math.max(maxT, pick.total); ok(pick.total <= b + 0.005, b + ' € semaine ' + (w + 1) + ' : ticket ' + pick.total.toFixed(2) + ' €', true); }
    else { refused++; mins.push(r.min); ok(r.min > b && r.minTranche >= r.min && /Minimum/.test(R(`budgetMsg(${JSON.stringify(r)})`)), b + ' € semaine ' + (w + 1) + ' : refus honnête, minimum ' + r.min.toFixed(2) + ' €', true); }
  }
  summary[b] = { held, refused, maxT, mins };
  console.log('   ' + b + ' € : ' + held + '/' + WEEKS + ' semaines tenues' + (held ? ' (ticket max ' + maxT.toFixed(2) + ' €)' : '') + (refused ? ', ' + refused + ' refusée(s) avec le minimum (' + mins.map(x => x.toFixed(1)).join(', ') + ' €)' : '') +
    ' · protéines au pire ' + worstP.toFixed(1) + ' g de la cible · énergie à ' + (worstK * 100).toFixed(1) + ' % au plus · ' + Math.round((Date.now() - t0) / WEEKS) + ' ms par semaine');
  if (b >= 45) ok(held === WEEKS, b + ' € : toutes les semaines tiennent le budget');
}

console.log('2. Budget trop bas (30 €)');
{ R(`var S = mk(4242); S.week.dinners = generateDinners(4242, { hist: [], thuFresh: true });`);
  const r = R(`budgetSearch(S, 30, { gen: { hist: [], thuFresh: true }, first: S.week.dinners, draws: 120 })`);
  const msg = R(`budgetMsg(${JSON.stringify(r)})`);
  ok(!r.ok && r.min > 30, 'à 30 € : pas de semaine possible, minimum ' + r.min.toFixed(2) + ' €');
  ok(/^À 30 €, je ne peux pas tenir tes protéines\. Minimum : \d+ €\. Je te propose \d+ €\.$/.test(msg), 'message : « ' + msg + ' »');
  ok(r.minTranche % 5 === 0 && r.minTranche >= r.min, 'proposition : la tranche la plus proche qui marche (' + r.minTranche + ' €)');
  ok(nutrition('30 €', r.pick.dinners, r.pick.picks).bad === 0, 'la semaine proposée garde protéines, énergie et lipides'); }

console.log('4. Changer le budget ne modifie pas la semaine validée');
{ R(`var S = mk(99); S.week.dinners = generateDinners(99, { hist: [], thuFresh: true }); S.week.status = 'validated'; S.week.budPick = { 'mar-pdj': 'porridge' }; var before = JSON.stringify(S.week);`);
  R(`budgetSet(S, 45)`); ok(R(`JSON.stringify(S.week) === before`) && R(`S.profile.budgetWeek`) === 45, 'budget 45 € : la semaine validée est identique, le budget est retenu pour la suivante');
  R(`budgetSet(S, 33)`); ok(R(`S.profile.budgetWeek`) === 35, 'par tranches de 5 € (33 → 35)');
  R(`budgetSet(S, 200)`); ok(R(`S.profile.budgetWeek`) === 120, 'au plus 120 €');
  R(`budgetSet(S, 10)`); ok(R(`S.profile.budgetWeek`) === 30, 'au moins 30 €'); }

console.log('5. Ticket = paquets entiers moins le stock ; « Courses terminées » range exactement ces paquets');
{ R(`var S = mk(555); S.week.dinners = generateDinners(555, { hist: [], thuFresh: true }); S._today = '2026-12-06'; Stock.ensure(S, '2026-12-06'); var P = buildWeek(S);`);
  const T0 = R(`weekTicket(S, P)`);
  const sum = R(`weekTicket(S, P).lines.reduce((a, l) => a + l.packs * l.pr.pr * (1 - l.rate), 0)`);
  ok(Math.abs(sum - T0.net) < 0.01, 'ticket = somme des paquets entiers (' + T0.net.toFixed(2) + ' €)');
  const id = R(`weekTicket(S, P).lines.filter(l => !l.stock && l.packs >= 1).sort((a, b) => b.cost - a.cost)[0].id`);
  const pk = R(`CAT_INDEX['${id}'].pk`), need = R(`shoppingList(S, P).lines.find(l => l.id === '${id}').needAll`);
  R(`Stock.addLot(S, { id: '${id}', g: ${need}, buy: '2026-12-06' }, '2026-12-06'); Stock.sync(S);`);
  const T1 = R(`weekTicket(S, buildWeek(S))`);
  ok(!T1.lines.some(l => l.id === id) && T1.net < T0.net, 'avec ' + id + ' déjà en stock : la ligne disparaît du ticket (' + T0.net.toFixed(2) + ' → ' + T1.net.toFixed(2) + ' €)');
  const packs = R(`ticketPacks(S, buildWeek(S))`);
  R(`var before = {}; S.stock.lots.forEach(l => { before[l.id] = (before[l.id] || 0) + l.g; }); ${JSON.stringify(packs)}.forEach(x => Stock.addLot(S, { id: x.id, g: x.g, src: 'courses' }, '2026-12-06')); var after = {}; S.stock.lots.forEach(l => { after[l.id] = (after[l.id] || 0) + l.g; });`);
  ok(packs.every(x => Math.abs(R(`(after['${x.id}'] || 0) - (before['${x.id}'] || 0)`) - x.packs * R(`CAT_INDEX['${x.id}'].pk`)) < 0.5), 'le stock reçoit exactement les paquets du ticket (' + packs.length + ' produits)');
  ok(R(`weekTicket(S, buildWeek(S)).net`) < 0.01, 'après « Courses terminées », plus rien à acheter pour la semaine'); }

console.log('6. Les règles du profil tiennent à chaque budget (aliment décoché, aucune amande)');
{ const k = R(`foodKeyOf(CAT_INDEX['crevettes-s'])`); R(`setFoodPrefs({ ${JSON.stringify(k)}: { st: 'off' } }, {}, '2026-12-06')`);
  let seen = 0;
  for (const b of [40, 50, 60]) {
    R(`var S = mk(31337); S.week.dinners = generateDinners(31337, { hist: [], thuFresh: true });`);
    const r = R(`budgetSearch(S, ${b}, { gen: { hist: [], thuFresh: true }, first: S.week.dinners, draws: 60 })`);
    const items = R(`(() => { const W = mk(1); W.week.dinners = ${JSON.stringify(r.pick.dinners)}; W.week.budPick = ${JSON.stringify(r.pick.picks)}; const ids = []; buildWeek(W).days.forEach(d => d.meals.forEach(m => m.items.forEach(i => ids.push(i.id)))); return ids; })()`);
    seen += items.some(id => id === 'crevettes-s') ? 1 : 0;
    ok(!items.some(id => /amande/.test(id)), b + ' € : aucune amande');
  }
  ok(seen === 0, 'crevettes décochées : jamais proposées, à aucun budget');
  R(`setFoodPrefs({}, {}, null)`); }

console.log('\n' + (checks - fails) + ' / ' + checks + ' vérifications OK');
process.exit(fails ? 1 : 0);
