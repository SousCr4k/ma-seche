/* Ma sèche — tests automatiques du moteur du coach (à lancer avant chaque version) :
 *     node tests/coach.test.js
 * Simule un « faux toi » dont on connaît la vraie dépense et le vrai poids : 10 semaines de sèche,
 * eau ±0,35 kg, repas salés (+1 kg), pesées et journées oubliées, perte d'eau du début, plancher.
 * V5.2 : marge de la dépense plus large (V51-02, 10 % hors marge au plus) et plancher honnête (V51-01).
 * Chaque scénario est rejoué sur 20 tirages aléatoires ; le test échoue au premier résultat hors limites. */
const COACH = require('../js/coach.js');
let fails = 0, checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { fails++; console.log('  ✗ ' + msg); } };
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function gauss(r) { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
const start = '2026-01-04';
/* sc = { tdee, intake, days, waterDrop, missW, missLog, salty, forget } */
function simulate(sc, seed) {
  const r = rng(seed); const log = {}; const days = []; const truth = {};
  let fat = 61.5; const spikes = {};
  for (let i = 0; i < sc.days; i++) {
    const d = COACH.add(start, i);
    const eaten = sc.intake + gauss(r) * 150;                       // ce qui est vraiment mangé
    const logged = eaten * (r() < (sc.forget || 0) ? 0.85 : 1);      // oublis partiels de saisie
    const water = sc.waterDrop ? -Math.min(1, i / 4) * sc.waterDrop : 0;
    if (r() < (sc.salty || 0)) { spikes[i + 1] = (spikes[i + 1] || 0) + 1.0; spikes[i + 2] = (spikes[i + 2] || 0) + 0.5; }
    const under = fat + water; truth[d] = under;
    if (r() > (sc.missW || 0)) log[d] = { w: Math.round((under + (spikes[i] || 0) + gauss(r) * 0.35) * 10) / 10 };
    days.push({ date: d, kcal: logged, complete: r() > (sc.missLog || 0) });
    fat += (eaten - sc.tdee) / 7700;
  }
  return { log, days, truth };
}
function trendError(sim, from) {
  const s = COACH.trend(sim.log, COACH.add(start, 999 - 999)); let n = 0, sum = 0, sumAbs = 0, mx = 0, outs = 0;
  s.forEach((p, i) => { if (p.out) outs++; if (i < from) return; const e = p.t - sim.truth[p.date]; n++; sum += e; sumAbs += Math.abs(e); mx = Math.max(mx, Math.abs(e)); });
  return { bias: sum / n, mae: sumAbs / n, max: mx, outs, series: s };
}
const pf = { tdeePrior: 2200, ratePct: 0.6, protG: 128, goalWeight: 55, mode: 'seche' };

console.log('1. Sèche régulière, 10 semaines (bruit d\'eau, repas salés, 15 % de pesées et 10 % de journées oubliées)');
let worstTdee = 0, worstBias = 0, worstOuts = 0, sumErr = 0, nErr = 0, outside = 0;
for (let k = 0; k < 20; k++) {
  const sim = simulate({ tdee: 2250, intake: 1830, days: 70, missW: 0.15, missLog: 0.1, salty: 0.08 }, 1000 + k);
  const te = trendError(sim, 14); worstBias = Math.max(worstBias, Math.abs(te.bias)); worstOuts = Math.max(worstOuts, te.outs);
  ok(Math.abs(te.bias) < 0.3, 'tirage ' + k + ' : tendance biaisée de ' + te.bias.toFixed(2) + ' kg (repas salés compris)');
  ok(te.mae < 0.35, 'tirage ' + k + ' : erreur moyenne de la tendance ' + te.mae.toFixed(2) + ' kg');
  ok(te.outs <= 4, 'tirage ' + k + ' : ' + te.outs + ' pesées jugées aberrantes (aucune ne l\'était)');
  for (const day of [35, 49, 63]) {
    const today = COACH.add(start, day);
    const exp = COACH.expenditure(sim.days.filter(x => x.date < today), te.series.filter(p => p.date < today), pf, today);
    worstTdee = Math.max(worstTdee, Math.abs(exp.tdee - 2250)); sumErr += exp.tdee - 2250; nErr++;
    if (Math.abs(exp.tdee - 2250) > exp.margin) outside++;
    ok(Math.abs(exp.tdee - 2250) <= exp.margin * 1.5, 'tirage ' + k + ' jour ' + day + ' : dépense ' + exp.tdee + ' ± ' + exp.margin + ' au lieu de 2 250');
  }
}
ok(Math.abs(sumErr / nErr) < 60, 'dépense biaisée en moyenne de ' + Math.round(sumErr / nErr) + ' kcal');
ok(outside / nErr <= 0.10, Math.round(outside / nErr * 100) + ' % des estimations hors de leur marge affichée (V51-02 : 10 % au plus)');
console.log('   pire biais de tendance ' + worstBias.toFixed(2) + ' kg · dépense : biais moyen ' + Math.round(sumErr / nErr) + ' kcal, pire écart ' + worstTdee + ' kcal, ' + Math.round(outside / nErr * 100) + ' % hors marge · max ' + worstOuts + ' pesées marquées aberrantes');

console.log('2. Début de sèche avec perte d\'eau (−1,5 kg en 4 jours)');
let worstLag = 0;
for (let k = 0; k < 20; k++) {
  const sim = simulate({ tdee: 2250, intake: 1830, days: 49, waterDrop: 1.5, missW: 0.1, salty: 0.05 }, 2000 + k);
  const te = trendError(sim, 10);
  const lateBias = te.series.slice(14).reduce((a, p) => a + (p.t - sim.truth[p.date]), 0) / (te.series.length - 14);
  worstLag = Math.max(worstLag, lateBias);
  ok(Math.abs(lateBias) < 0.3, 'tirage ' + k + ' : tendance restée ' + lateBias.toFixed(2) + ' kg au-dessus du vrai poids après 2 semaines');
  ok(te.outs <= 3, 'tirage ' + k + ' : ' + te.outs + ' pesées aberrantes pendant la perte d\'eau');
}
console.log('   pire retard après 2 semaines ' + worstLag.toFixed(2) + ' kg');

console.log('3. Calibrage : aucun ajustement tant que la marge dépasse ± 200 kcal');
for (const day of [7, 10, 14, 17]) {
  const sim = simulate({ tdee: 2250, intake: 1830, days: day, missW: 0.1 }, 3000 + day);
  const today = COACH.add(start, day); const series = COACH.trend(sim.log, today);
  const exp = COACH.expenditure(sim.days, series, pf, today);
  const rv = COACH.review({ series, exp, currentAvg: 1830, typeKcal: { repos: 1780, muscu: 1880, marche: 2080 }, pf, today, prevReviews: [], feel: { n: 0 }, flags: [], weeksInCut: 2, floor: 1500, protG: 128 });
  ok(rv.status === 'calib' && !rv.delta, 'jour ' + day + ' : statut ' + rv.status + ' (marge ± ' + exp.margin + ')');
  ok(/200/.test(rv.text) || /pesée/.test(rv.text), 'jour ' + day + ' : le texte doit expliquer la règle des ± 200 kcal');
}
{
  const sim = simulate({ tdee: 2250, intake: 1830, days: 28 }, 3100); const today = COACH.add(start, 28);
  const series = COACH.trend(sim.log, today); const exp = COACH.expenditure(sim.days, series, pf, today);
  ok(exp.margin <= 200, 'après 4 semaines complètes, la marge doit passer sous ± 200 (± ' + exp.margin + ')');
}

console.log('4. Plancher : dire la vérité quand il bloque');
for (let k = 0; k < 10; k++) {
  const sim = simulate({ tdee: 1800, intake: 1550, days: 42, missW: 0.1 }, 4000 + k); const today = COACH.add(start, 42);
  const series = COACH.trend(sim.log, today); const exp = COACH.expenditure(sim.days, series, pf, today);
  const rv = COACH.review({ series, exp, currentAvg: 1550, typeKcal: { repos: 1500, muscu: 1600, marche: 1800 }, pf, today, prevReviews: [], feel: { n: 0 }, flags: [], weeksInCut: 6, floor: 1500, protG: 128 });
  ok(rv.status === 'floor', 'tirage ' + k + ' : statut « ' + rv.status + ' » au lieu de « floor »');
  ok(!/dans le rythme/.test(rv.text) && /plancher/.test(rv.text) && /pas/.test(rv.text), 'tirage ' + k + ' : message « ' + rv.text.slice(0, 90) + '… »');
}

console.log('5. Vitesse max : plus de 0,8 %/semaine deux semaines de suite → proposer de remonter (V5.4 : 0,8 % au lieu de 1 %)');
{
  const sim = simulate({ tdee: 2600, intake: 1600, days: 42 }, 5000); const today = COACH.add(start, 42);
  const series = COACH.trend(sim.log, today); const exp = COACH.expenditure(sim.days, series, pf, today);
  const rv = COACH.review({ series, exp, currentAvg: 1600, typeKcal: { repos: 1550, muscu: 1650, marche: 1850 }, pf, today, prevReviews: [{ lossPct: 1.3 }], feel: { n: 0 }, flags: [], weeksInCut: 6, floor: 1500, protG: 128 });
  ok(rv.status === 'fast' && rv.delta >= 100, 'statut ' + rv.status + ', delta ' + rv.delta);
}

console.log('6. Faux plateau (créatine) : attendre');
{
  const sim = simulate({ tdee: 2250, intake: 1830, days: 35 }, 6000); const today = COACH.add(start, 35);
  const series = COACH.trend(sim.log, today); const exp = COACH.expenditure(sim.days, series, pf, today);
  const rv = COACH.review({ series, exp, currentAvg: 1830, typeKcal: { repos: 1780 }, pf, today, prevReviews: [], feel: { n: 0 }, flags: ['début de créatine'], weeksInCut: 5, floor: 1500, protG: 128 });
  ok(rv.status === 'wait' && !rv.delta, 'statut ' + rv.status);
}

console.log('7. Plancher honnête (V51-01) : « tu perds moins que prévu » seulement si c\'est vrai');
{
  const today = COACH.add(start, 42);
  const mk = perWeek => { const s = []; for (let i = 0; i <= 21; i++) { const t = 61 - perWeek / 7 * i; s.push({ date: COACH.add(start, 21 + i), w: t, t, b: -perWeek / 7, out: false }); } return s; };
  const exp = { tdee: 1750, margin: 150, nDays: 28, calib: 1 };
  for (const perWeek of [0.43, 0.40, 0.37]) { // 0,6 % de ~60,6 kg = 0,36 kg visés : au rythme ou mieux
    const rv = COACH.review({ series: mk(perWeek), exp, currentAvg: 1550, typeKcal: { repos: 1500, muscu: 1600, marche: 1800 }, pf, today, prevReviews: [], feel: { n: 0 }, flags: [], weeksInCut: 6, floor: 1500, protG: 128 });
    ok(rv.status !== 'floor' && !/moins que prévu/.test(rv.text) && !rv.delta, 'perte ' + perWeek + ' kg/sem : statut ' + rv.status + ' « ' + rv.text.slice(0, 80) + '… »');
  }
  for (const perWeek of [0.20, 0.10]) { // vraiment en retard : là, le plancher est bien la raison
    const rv = COACH.review({ series: mk(perWeek), exp, currentAvg: 1550, typeKcal: { repos: 1500, muscu: 1600, marche: 1800 }, pf, today, prevReviews: [], feel: { n: 0 }, flags: [], weeksInCut: 6, floor: 1500, protG: 128 });
    ok(rv.status === 'floor' && /moins que prévu/.test(rv.text), 'perte ' + perWeek + ' kg/sem : statut ' + rv.status);
  }
}

console.log('8. Week-end « Sans suivi » (V52-01) : un jour choisi non suivi n\'est pas un oubli');
for (const off of [['sam'], ['ven', 'sam']]) {
  let worst = 0, worstOld = 0;
  for (let k = 0; k < 10; k++) {
    const sim = simulate({ tdee: 2250, intake: 1830, days: 42, missW: 0.1 }, 8000 + k + off.length * 100);
    sim.days.forEach((d, i) => { const wd = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'][i % 7]; if (off.indexOf(wd) >= 0) { d.complete = false; d.untracked = true; } });
    const today = COACH.add(start, 42); const series = COACH.trend(sim.log, today);
    const exp = COACH.expenditure(sim.days, series, pf, today);
    const old = COACH.expenditure(sim.days.map(d => Object.assign({}, d, { untracked: false })), series, pf, today); // comme en V5.2
    worst = Math.max(worst, exp.margin); worstOld = Math.max(worstOld, old.margin);
    ok(exp.margin <= 200, off.join('+') + ' non suivi(s), tirage ' + k + ' : marge ± ' + exp.margin + ' après 6 semaines (≤ 200 attendu)');
    ok(old.margin > exp.margin, off.join('+') + ', tirage ' + k + ' : la marge V5.2 (± ' + old.margin + ') doit être plus large que la V5.3 (± ' + exp.margin + ')');
    ok(Math.abs(exp.tdee - 2250) <= exp.margin * 1.5, off.join('+') + ', tirage ' + k + ' : dépense ' + exp.tdee + ' ± ' + exp.margin + ' au lieu de 2 250');
    const rv = COACH.review({ series, exp, currentAvg: 1830, typeKcal: { repos: 1780, muscu: 1880, marche: 2080 }, pf, today, prevReviews: [], feel: { n: 0 }, flags: [], weeksInCut: 6, floor: 1500, protG: 128 });
    ok(rv.status !== 'calib', off.join('+') + ', tirage ' + k + ' : le coach doit sortir du calibrage (statut ' + rv.status + ')');
  }
  console.log('   ' + off.join(' + ') + ' sans suivi : marge V5.3 au pire ± ' + worst + ' kcal (V5.2 : ± ' + worstOld + ')');
}
{ // un vrai oubli reste un oubli : la marge s'élargit toujours
  const sim = simulate({ tdee: 2250, intake: 1830, days: 35, missW: 0.1, missLog: 0.3 }, 8500); const today = COACH.add(start, 35);
  const series = COACH.trend(sim.log, today); const exp = COACH.expenditure(sim.days, series, pf, today);
  ok(exp.missPct > 10, '30 % d\'oublis : la part manquante doit rester comptée (' + exp.missPct + ' %)');
}

console.log('9. V5.4 — vitesse limitée à 0,8 % du poids par semaine : au-delà 2 semaines de suite → +100 kcal');
{
  ok(COACH.MAX_LOSS_PCT === 0.8 && COACH.FAST_ADD === 100, 'constantes : ' + COACH.MAX_LOSS_PCT + ' % et +' + COACH.FAST_ADD + ' kcal');
  let nFast = 0, nSlow = 0;
  for (let k = 0; k < 30; k++) {
    const intake = 1650 + (k % 6) * 60; // de ≈ 1,2 % à ≈ 0,6 %/semaine
    const sim = simulate({ tdee: 2450, intake, days: 42, missW: 0.1 }, 9000 + k); const today = COACH.add(start, 42);
    const series = COACH.trend(sim.log, today); const exp = COACH.expenditure(sim.days, series, pf, today);
    for (const prevPct of [0.85, 0.75]) {
      const rv = COACH.review({ series, exp, currentAvg: intake, typeKcal: { repos: intake - 50, muscu: intake + 50, marche: intake + 250 }, pf, today, prevReviews: [{ lossPct: prevPct }], feel: { n: 0 }, flags: [], weeksInCut: 6, floor: 1400, protG: 128 });
      if (rv.status === 'calib' || rv.status === 'goal') continue;
      const shouldFast = rv.lossPct > 0.8 && prevPct > 0.8;
      if (shouldFast) { nFast++; ok(rv.status === 'fast' && rv.delta === 100, 'tirage ' + k + ' : perte ' + rv.lossPct.toFixed(2) + ' %/sem. (avant ' + prevPct + ' %) → statut ' + rv.status + ', delta ' + rv.delta + ' (attendu fast, +100)'); ok(/0,8 %/.test(rv.text), 'tirage ' + k + ' : le message doit citer 0,8 %'); }
      else { nSlow++; ok(rv.status !== 'fast', 'tirage ' + k + ' : perte ' + rv.lossPct.toFixed(2) + ' %/sem. (avant ' + prevPct + ' %) → pas de « trop vite » (statut ' + rv.status + ')'); }
    }
  }
  ok(nFast >= 5 && nSlow >= 5, 'scénarios couverts : ' + nFast + ' trop rapides, ' + nSlow + ' dans la limite');
  console.log('   ' + nFast + ' revues au-delà de 0,8 % (→ +100 kcal) · ' + nSlow + ' dans la limite');
}

console.log('\n' + (fails ? '✗ ' + fails + ' échec(s) sur ' + checks + ' vérifications' : '✓ ' + checks + ' vérifications réussies'));
process.exit(fails ? 1 : 0);
