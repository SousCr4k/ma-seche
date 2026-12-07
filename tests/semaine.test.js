/* Ma sèche — V5.4 : « Ma semaine » (Fonction 3) :
 *     node tests/semaine.test.js
 * NOUVEAUX TESTS DE L'AUDIT :
 *  - chaque remplaçant proposé respecte les tolérances : ± 40 kcal, protéines jamais plus de 3 g en dessous, lipides jamais
 *    plus de 4 g au-dessus (souper ET dîner du lendemain, recalculés ici indépendamment), règles de la semaine (riz, couscous
 *    perlé, 2 poissons, viande rouge ≤ 300 g, budget), pas plus de casseroles, pas plus long un soir de semaine ;
 *  - après validation, un remplaçant n'utilise que ce que tu as acheté (ou ce que tu achètes jeudi) ;
 *  - une semaine validée génère la même liste de courses que l'aperçu (moteur ; le test navigateur le refait dans l'app).
 * Et : échange de deux soirs refusé avec la raison, bandeau « La sèche ne change pas », viande rouge ≤ 300 g.
 * V5.5 (V54-02) : la variété (féculent / protéine deux soirs de suite), une casserole de plus ou un plat plus long ne bloquent plus :
 * avertissement orange, et les remplaçants sans avertissement sont classés d'abord. */
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { console, Math, Date, Object, Array, Set, Map, JSON, String, Number, parseFloat, parseInt, isNaN, RegExp, Infinity };
vm.createContext(ctx);
for (const f of ['catalogue.js', 'catalogue-extra.js', 'recipes.js', 'shelf.js', 'engine.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx);
const R = c => vm.runInContext(c, ctx);
let fails = 0, checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { fails++; console.log('  ✗ ' + msg); } };
R(`var st = { profile: { weightKg: 60, heightCm: 160, phase: 1, mode: 'seche', kcalAdjust: 0, protG: 128, fatG: 48, superplus: 'gratuite', programStart: '2026-11-29', autoCheapest: true, dial: 6 },
  week: { start: '2026-12-06', seed: 4242, dayTypes: { dim: 'repos', lun: 'muscu', mar: 'repos', mer: 'muscu', jeu: 'repos', ven: 'muscu', sam: 'marche' }, dinners: [], subs: {}, checked: {}, force: {}, mealOv: {} },
  priceOverrides: {}, macroOverrides: {}, inventory: {}, days: {}, stockHave: {}, weekHist: [] };`);
const TOL = R('SWAP_TOL');
const meal = (day, slot) => day && day.meals.find(m => m.slot === slot);
const within = (o, n) => Math.abs(n.kcal - o.kcal) <= TOL.kcal + 1e-9 && n.p >= o.p - TOL.protDown - 1e-9 && n.f <= o.f + TOL.fatUp + 1e-9;
const beefOf = m => m ? m.items.reduce((s, it) => s + (it.pr && it.pr.g === 'boeuf' ? it.g || 0 : 0), 0) : 0;
/* Disponibilité comme dans l'app (validateWeek) : paquets achetés + stock */
function availOf() {
  return R(`(function(){ const sl = shoppingList(st, P); const a = {}; sl.lines.forEach(l => { a[l.id] = Math.max(l.needAll, l.packs * l.pr.pk + l.invG); }); return a; })()`);
}
function needOf() { return R(`(function(){ const n = {}; P.days.forEach(d => d.meals.forEach(m => m.items.forEach(it => { if (it.role === 'S' || !it.pr) return; n[it.id] = (n[it.id] || 0) + (it.g || 0) / (it.pr.ed || 1); }))); return n; })()`); }

console.log('1. Chaque remplaçant proposé respecte les tolérances et les règles (30 semaines × 5 soupers + déjeuners/collations)');
let nCand = 0, nSlots = 0, lowSlots = 0, hist = [], seed = 31337, nSlotCand = 0;
const minCount = { 0: 99, 1: 99, 2: 99, 3: 99, 4: 99 };
for (let w = 0; w < 30; w++) {
  seed = (seed + 104729) % 1e9;
  const q = R('generateDinners')(seed, { hist: hist.slice(-8), thuFresh: true }); hist.push(q);
  R(`st.week.dinners = ${JSON.stringify(q)}; st.week.mealOv = {}; var P = buildWeek(st);`);
  const beefWeek = R(`P.days.reduce((s, d) => s + d.meals.reduce((a, m) => a + m.items.reduce((b, it) => b + (it.pr && it.pr.g === 'boeuf' ? it.g || 0 : 0), 0), 0), 0)`);
  ok(beefWeek <= 300 + 1e-9, 'semaine ' + (w + 1) + ' : viande rouge ' + beefWeek + ' g (≤ 300 g)');
  for (let i = 0; i < 5; i++) {
    const res = R(`swapCandidates(st, ${i}, { redMeatWeek: ${beefWeek}, budget: 0 })`); nSlots++;
    minCount[i] = Math.min(minCount[i], res.list.length); if (res.list.length < 3) lowSlots++;
    const key = R('DAY_KEYS')[i], nk = R('DAY_KEYS')[i + 1];
    const curT = R(`DINNERS.find(d => d.id === st.week.dinners[${i}])`);
    const o1 = R(`buildDay(st, '${key}', st.week.dinners)`), o2 = R(`buildDay(st, '${nk}', st.week.dinners)`);
    const before = new Set(R(`weekRuleIssues(st.week.dinners, rotOpts(st))`).map(x => x.code));
    let prev = null, prevWarn = false;
    res.list.forEach(c => {
      nCand++;
      const seq = q.slice(); seq[i] = c.id;
      const n1 = R(`buildDay(st, '${key}', ${JSON.stringify(seq)})`), n2 = R(`buildDay(st, '${nk}', ${JSON.stringify(seq)})`);
      const tag = 'semaine ' + (w + 1) + ', ' + key + ' : ' + curT.id + ' → ' + c.id;
      ok(within(meal(o1, 'din').mac, meal(n1, 'din').mac), tag + ' : souper hors tolérances ' + JSON.stringify([meal(o1, 'din').mac, meal(n1, 'din').mac].map(m => [Math.round(m.kcal), +m.p.toFixed(1), +m.f.toFixed(1)])));
      if (meal(o2, 'dej')) ok(within(meal(o2, 'dej').mac, meal(n2, 'dej').mac), tag + ' : dîner du lendemain hors tolérances');
      const iss = R(`weekRuleIssues(${JSON.stringify(seq)}, rotOpts(st))`).filter(x => !before.has(x.code));
      // V5.5 (V54-02) : seules les vraies règles bloquent ; la variété (féculent / protéine deux soirs de suite) devient un avertissement orange
      const hardIss = iss.filter(x => !R('softRule')(x.code)), softIss = iss.filter(x => R('softRule')(x.code));
      ok(!hardIss.length, tag + ' : règle de la semaine enfreinte (' + hardIss.map(x => x.text).join(' ; ') + ')');
      ok(softIss.every(x => (c.warns || []).indexOf(x.text) >= 0), tag + ' : règle de variété sans avertissement orange');
      const tp = R(`dinnerTpls(${JSON.stringify(seq)})`);
      ok(tp.filter(t => t.rice).length <= Math.max(1, R(`dinnerTpls(st.week.dinners)`).filter(t => t.rice).length), tag + ' : riz');
      ok(tp.filter(t => t.carb === 'couscous-perle').length <= 1, tag + ' : couscous perlé ≤ 1');
      ok(tp.filter(t => ['PB', 'PG'].indexOf(R('rotCat')(t)) >= 0).length >= 2, tag + ' : 2 poissons');
      ok(R('tplPots')(c.t) <= R('tplPots')(curT) || c.warns.some(x => /casserole/.test(x)), tag + ' : plus de casseroles sans avertissement');
      if (i >= 1) ok(R('tplMin')(c.t) <= R('tplMin')(curT) || c.warns.some(x => /min au lieu de/.test(x)), tag + ' : plus long un soir de semaine sans avertissement (' + R('tplMin')(c.t) + ' > ' + R('tplMin')(curT) + ' min)');
      if (prevWarn && !c.warns.length) ok(false, tag + ' : un remplaçant sans avertissement est classé après un remplaçant avec avertissement');
      prevWarn = prevWarn || c.warns.length > 0;
      ok(beefWeek - beefOf(meal(o1, 'din')) - beefOf(meal(o2, 'dej')) + beefOf(meal(n1, 'din')) + beefOf(meal(n2, 'dej')) <= 300 + 1e-9, tag + ' : viande rouge > 300 g');
      ok(R(`dishActive(DINNERS.find(d => d.id === '${c.id}'))`), tag + ' : plat inactif proposé');
      if (prev && !!prev.warns.length === !!c.warns.length) ok(prev.overlap > c.overlap || (prev.overlap === c.overlap && prev.dCost <= c.dCost + 1e-9), tag + ' : ordre (ingrédients déjà prévus, puis prix)');
      prev = c;
    });
  }
  // déjeuners et collations
  ['mar', 'jeu'].forEach(k => ['pdj', 'col'].forEach(sl => {
    const res = R(`slotCandidates(st, '${k}', '${sl}', {})`); const o = meal(R(`buildDay(st, '${k}', st.week.dinners)`), sl);
    res.list.forEach(c => { nSlotCand++; R(`st.week.mealOv = { '${k}-${sl}': '${c.id}' }`); const n = meal(R(`buildDay(st, '${k}', st.week.dinners)`), sl); R(`st.week.mealOv = {}`);
      ok(n.tpl.id === c.id && within(o.mac, n.mac), 'semaine ' + (w + 1) + ' ' + k + ' ' + sl + ' : ' + o.tpl.id + ' → ' + c.id + ' hors tolérances'); });
  }));
}
console.log('   ' + nCand + ' remplaçants de soupers vérifiés (' + nSlots + ' soupers ; moins de 3 remplaçants pour ' + lowSlots + ' d\'entre eux) · ' + nSlotCand + ' remplaçants de déjeuners/collations');
console.log('   au moins ' + Object.values(minCount).join(' / ') + ' remplaçants (dim / lun / mar / mer / jeu)');

console.log('2. Après validation : seulement avec ce que tu as acheté (ou ce que tu achètes jeudi)');
{
  // V5.5 : semaine figée (celle que tirait la graine 4242 en V5.4) — les 5 soupers d'hiver changent le tirage au sort
  R(`st.week.dinners = ["stoemp-poireaux-cabillaud","penne-crevettes","dinde-polenta","lentilles-oeufs","spaghetti-poulet-express"]; st.week.mealOv = {}; var P = buildWeek(st);`);
  const avail = availOf(), need = needOf(); let n = 0;
  // ce qui reste au kot (Stock) compte aussi : placard et congélateur
  Object.assign(avail, { 'couscous-perle': 500, basmati: 500, 'carotte-s': 1000, 'pois-s': 1000, 'tomates-cubes': 800, 'colin-s': 800, 'epinard-s': 600, 'brocoli-s': 600, citron: 120, soja: 150, passata: 500 });
  const without = R(`swapCandidates(st, 1, { avail: ${JSON.stringify(availOf())}, need: ${JSON.stringify(need)}, buyThu: false })`).list.length;
  for (let i = 0; i < 5; i++) {
    const res = R(`swapCandidates(st, ${i}, { avail: ${JSON.stringify(avail)}, need: ${JSON.stringify(need)}, buyThu: false })`);
    const key = R('DAY_KEYS')[i], nk = R('DAY_KEYS')[i + 1];
    res.list.forEach(c => {
      n++; const seq = R('st.week.dinners').slice(); seq[i] = c.id;
      const n1 = R(`buildDay(st, '${key}', ${JSON.stringify(seq)})`), n2 = R(`buildDay(st, '${nk}', ${JSON.stringify(seq)})`);
      const o1 = R(`buildDay(st, '${key}', st.week.dinners)`), o2 = R(`buildDay(st, '${nk}', st.week.dinners)`);
      const nn = Object.assign({}, need); const add = (m, sgn) => m && m.items.forEach(it => { if (it.role === 'S' || !it.pr) return; nn[it.id] = (nn[it.id] || 0) + sgn * (it.g || 0) / (it.pr.ed || 1); });
      add(meal(o1, 'din'), -1); add(meal(o2, 'dej'), -1); add(meal(n1, 'din'), 1); add(meal(n2, 'dej'), 1);
      [meal(n1, 'din'), meal(n2, 'dej')].forEach(m => m && m.items.forEach(it => { if (it.role === 'S' || !it.pr) return; const pk = it.pr.pk || 0; ok(nn[it.id] <= (avail[it.id] || 0) + Math.max(5, pk * 0.03) + 1e-6, key + ' → ' + c.id + ' : ' + it.id + ' manquant (' + Math.round(nn[it.id]) + ' g pour ' + Math.round(avail[it.id] || 0) + ' g achetés)'); }));
    });
  }
  console.log('   ' + n + ' remplaçants faisables vérifiés (avec un stock au kot) · lundi sans stock : ' + without);
  ok(n >= 5, 'des remplaçants faisables existent quand le stock les couvre (' + n + ')');
  // avec la course du jeudi, le jeudi s'ouvre à ce qu'on peut acheter
  const thu0 = R(`swapCandidates(st, 4, { avail: ${JSON.stringify(avail)}, need: ${JSON.stringify(need)}, buyThu: false })`).list.length;
  const thu1 = R(`swapCandidates(st, 4, { avail: ${JSON.stringify(avail)}, need: ${JSON.stringify(need)}, buyThu: true })`).list.length;
  ok(thu1 >= thu0, 'jeudi avec la 2e course : au moins autant de remplaçants (' + thu0 + ' → ' + thu1 + ')');
}

console.log('3. Échange de deux soirs : refusé avec la raison si une règle casse');
{
  R(`st.week.dinners = ['sardines-pdt', 'curry-poulet', 'pates-sardines-brocoli', 'dahl', 'colin-tomate']; var P = buildWeek(st);`);
  const why = R(`swapEveningsIssue(st, 0, 1)`); ok(why && /Dimanche/.test(why), 'dimanche ⇄ lundi : poulet frais un dimanche → refusé (« ' + why + ' »)');
  const why2 = R(`swapEveningsIssue(st, 1, 3)`); ok(why2 && /Mercredi|féculent|protéine/.test(why2), 'lundi ⇄ mercredi : refusé (« ' + why2 + ' »)');
  const okSwap = [[2, 4], [1, 2], [3, 4], [0, 2]].map(([i, j]) => [i, j, R(`swapEveningsIssue(st, ${i}, ${j})`)]);
  console.log('   ' + okSwap.map(x => x[0] + '⇄' + x[1] + ' : ' + (x[2] || 'permis')).join(' · '));
  ok(okSwap.some(x => !x[2]), 'au moins un échange permis dans cette semaine');
  // un échange permis ne crée jamais de nouveau problème
  // V5.5 (V54-02) : un échange permis ne casse jamais une vraie règle ; une règle de variété apparaît en avertissement orange
  for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) if (!R(`swapEveningsIssue(st, ${i}, ${j})`)) { const s2 = R('st.week.dinners').slice(); [s2[i], s2[j]] = [s2[j], s2[i]]; const nis = R(`newIssues(st.week.dinners, ${JSON.stringify(s2)}, rotOpts(st))`); ok(nis.filter(x => !R('softRule')(x.code)).length === 0, i + '⇄' + j + ' permis mais une règle casse'); const w = R(`swapEveningsWarns(st, ${i}, ${j})`); ok(nis.filter(x => R('softRule')(x.code)).every(x => w.indexOf(x.text) >= 0), i + '⇄' + j + ' : variété sans avertissement'); }
}

console.log('4. Bandeau « La sèche ne change pas » et liste de la semaine validée');
{
  // V5.5 : semaine figée (celle que tirait la graine 777 en V5.4) pour que le test ne dépende pas du tirage
  R(`st.week.dinners = ["colin-puree","tofu-couscous","stoemp-carottes-dinde","penne-crevettes","riz-saute-express"]; st.week.mealOv = {}; var P = buildWeek(st); var M0 = weekMetrics(st, P);`);
  ok(R(`weekCompare(M0, M0, 0).ok`), 'semaine proposée telle quelle : vert');
  const c0 = R(`swapCandidates(st, 2, {})`).list[0];
  if (c0) { R(`st.week.dinners[2] = '${c0.id}'; P = buildWeek(st); var M1 = weekMetrics(st, P);`); const C = R(`weekCompare(M0, M1, 0)`); ok(C.rows.filter(r => r.k !== 'cost').every(r => r.ok), 'après un remplaçant équivalent : calories, protéines, lipides, poissons, riz et couscous restent dans les tolérances ' + JSON.stringify(C.rows.map(r => [r.k, +(+r.a).toFixed(1), +(+r.b).toFixed(1), r.ok]))); }
  const bad = R(`(function(){ const m = Object.assign({}, M0, { fish: 1, rice: 2, f: M0.f + 8 }); return weekCompare(M0, m, 0); })()`);
  ok(!bad.ok && bad.rows.filter(r => !r.ok).length === 3, 'une version avec 1 poisson, 2 riz et +8 g de lipides : orange, 3 lignes expliquées');
  ok(R(`weekCompare(M0, Object.assign({}, M0, { cost: M0.cost + 30 }), M0.cost + 5).rows.find(r => r.k === 'cost').ok`) === false, 'au-dessus du budget : signalé');
  // liste « validée » = aperçu : valider ne touche pas au plan
  const before = R(`JSON.stringify(shoppingList(st, buildWeek(st)).lines.map(l => [l.id, l.packs, l.needAll]))`);
  R(`st.week.status = 'validated'; st.week.valid = { at: '2026-12-07T07:00:00Z' };`);
  const after = R(`JSON.stringify(shoppingList(st, buildWeek(st)).lines.map(l => [l.id, l.packs, l.needAll]))`);
  ok(before === after, 'la semaine validée génère la même liste de courses que l\'aperçu');
}

console.log('\n' + (fails ? '✗ ' + fails + ' échec(s) sur ' + checks + ' vérifications' : '✓ ' + checks + ' vérifications réussies'));
process.exit(fails ? 1 : 0);
