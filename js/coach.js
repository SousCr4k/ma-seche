/* =====================================================================
 * Ma sèche V5.0 — MOTEUR DE COACHING ADAPTATIF (fonctions pures, testables)
 *  • Poids tendance : moyenne mobile exponentielle, pesées aberrantes amorties, marge qui s'élargit sans pesée.
 *  • Dépense mesurée : apport moyen − (Δ poids tendance × 7 700) / jours, mélangée à une estimation par formule
 *    pendant le calibrage (14 à 21 jours), affichée avec sa marge.
 *  • Bilan hebdo : compare le rythme réel au rythme visé et PROPOSE (jamais n'impose) de nouvelles cibles,
 *    avec garde-fous : plancher, vitesse max, protéines fixes, pause diète, faux plateaux, fin de sèche.
 *  • Observations personnelles : seulement à partir de 4 semaines de données.
 * ===================================================================== */
const COACH = (() => {
  const KCAL_PER_KG = 7700;
  const ALPHA = 0.1;        // ≈ 10 jours de mémoire
  const ALPHA_OUT = 0.03;   // pesée aberrante (> 2 % d'écart) : compte beaucoup moins
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const add = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const diff = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
  const round = (v, step) => Math.round(v / step) * step;

  /* log : { 'YYYY-MM-DD': { w: kg, … } } → série jour par jour depuis la 1re pesée */
  function trend(log, to) {
    const dates = Object.keys(log || {}).filter(d => log[d] && log[d].w > 0).sort();
    if (!dates.length) return [];
    const out = []; let t = log[dates[0]].w; let gap = 0;
    const end = to && to > dates[dates.length - 1] ? to : dates[dates.length - 1];
    for (let d = dates[0]; d <= end; d = add(d, 1)) {
      const raw = log[d] && log[d].w > 0 ? log[d].w : null;
      let outlier = false;
      if (raw != null) {
        outlier = Math.abs(raw - t) / t > 0.02 && out.length > 3;
        t = t + (outlier ? ALPHA_OUT : ALPHA) * (raw - t); gap = 0;
      } else gap++;
      out.push({ date: d, w: raw, t: Math.round(t * 1000) / 1000, out: outlier, band: Math.round((0.25 + Math.min(1.2, gap * 0.06)) * 100) / 100 });
    }
    return out;
  }
  function trendAt(series, date) {
    let best = null; for (const p of series) { if (p.date <= date) best = p; else break; } return best;
  }
  /* pente (kg/jour) de la tendance sur les n derniers jours, par régression linéaire */
  function slope(series, n) {
    const s = series.slice(-n); if (s.length < 5) return null;
    const xs = s.map((_, i) => i), ys = s.map(p => p.t);
    const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
    let num = 0, den = 0; xs.forEach((x, i) => { num += (x - mx) * (ys[i] - my); den += (x - mx) * (x - mx); });
    return den ? num / den : null;
  }

  /* Estimation par formule (Mifflin-St Jeor × activité) — point de départ du calibrage */
  function formulaTDEE(pf) {
    if (!(pf.age > 0 && pf.heightCm > 0 && pf.weightKg > 0)) return null;
    const bmr = 10 * pf.weightKg + 6.25 * pf.heightCm - 5 * pf.age + (pf.sex === 'f' ? -161 : 5);
    const steps = pf.stepsAvg || 7000;
    const job = { assis: 0, debout: 0.08, physique: 0.18 }[pf.job || 'assis'] || 0;
    const f = Math.min(1.95, 1.2 + Math.min(0.35, steps / 10000 * 0.25) + job + Math.min(0.15, (pf.sessionsWk || 0) * 0.035));
    return Math.round(bmr * f / 10) * 10;
  }

  /* days : [{ date, kcal, complete }] (apport du jour, journée utilisable ou non)
   * renvoie { tdee, margin, measured, prior, nDays, calib (0–1), window } */
  function expenditure(days, series, pf, today) {
    const prior = pf.tdeePrior || formulaTDEE(pf) || ((pf.maintenanceKcal || 2100) + 100);
    const from = add(today, -28), to = add(today, -1);
    const use = days.filter(d => d.date >= from && d.date <= to && d.complete && d.kcal > 600);
    const n = use.length;
    let measured = null, span = 0;
    if (n >= 4 && series.length) {
      const first = use[0].date, last = use[use.length - 1].date;
      const a = trendAt(series, first), b = trendAt(series, last);
      span = diff(first, last) + 1;
      if (a && b && span >= 7) {
        const avgIn = use.reduce((s, d) => s + d.kcal, 0) / n;
        measured = avgIn - (b.t - a.t) * KCAL_PER_KG / span;
      }
    }
    const calib = measured == null ? 0 : Math.max(0, Math.min(1, (n - 3) / 18));
    const tdee = measured == null ? prior : prior * (1 - calib) + measured * calib;
    const dataMargin = 300 / Math.sqrt(Math.max(1, n / 7));
    const margin = round(350 * (1 - calib) + dataMargin * calib, 10);
    return { tdee: round(tdee, 10), margin, measured: measured == null ? null : Math.round(measured), prior, nDays: n, calib, span };
  }

  /* Bilan hebdomadaire. inp = { series, exp, currentAvg, planTypes:{repos:n,…}, typeKcal:{repos:…}, pf, today,
   *   prevReviews:[…], feel:{energy,hunger,sleepQ,n}, flags:[…], weeksInCut, lastBreak, floor, protG } */
  function review(inp) {
    const { series, exp, pf } = inp;
    const now = series.length ? series[series.length - 1] : null;
    const base = { date: inp.today, tdee: exp.tdee, margin: exp.margin, status: 'keep', delta: 0, why: [] };
    if (pf.mode === 'reverse' || pf.mode === 'maintien') return Object.assign(base, { status: 'info', text: pf.mode === 'reverse' ? 'Sortie de sèche en cours : les calories remontent d\'elles-mêmes chaque semaine. Rien à décider.' : 'Pause maintien en cours : je ne change rien pendant la pause.' });
    if (!now) return Object.assign(base, { status: 'calib', text: 'Pas encore de pesée : pèse-toi le matin quelques jours pour que je puisse mesurer ta dépense.' });
    const w7 = trendAt(series, inp.prevDate || addDays7(inp.today));
    const lossKg = w7 ? w7.t - now.t : null;
    const lossPct = lossKg == null ? null : lossKg / now.t * 100;
    const ratePct = pf.ratePct || 0.6;
    const targetKg = ratePct / 100 * now.t;
    Object.assign(base, { lossKg, lossPct, targetKg, trend: now.t });
    if (pf.goalWeight && now.t <= pf.goalWeight) return Object.assign(base, { status: 'goal', text: 'Ton poids tendance (' + kg(now.t) + ') a atteint ton objectif. Je propose la sortie de sèche : +100 kcal par semaine jusqu\'au maintien, pour stabiliser ton poids.' });
    if (exp.nDays < 10 || lossKg == null) return Object.assign(base, { status: 'calib', text: 'Calibrage en cours : ' + exp.nDays + ' journée' + (exp.nDays > 1 ? 's' : '') + ' complète' + (exp.nDays > 1 ? 's' : '') + ' sur les 14 nécessaires. Je n\'ajuste rien avant d\'avoir mesuré ta vraie dépense.' });
    if (inp.flags && inp.flags.length) return Object.assign(base, { status: 'wait', text: 'Cette semaine : ' + inp.flags.join(', ') + '. Ça fait bouger l\'eau, pas le gras : j\'attends une semaine avant d\'ajuster.' });
    const prev = (inp.prevReviews || []).slice(-1)[0];
    const fast = lossPct > 1 && prev && prev.lossPct > 1;
    const desired = exp.tdee - targetKg * KCAL_PER_KG / 7;
    let delta = round(desired - inp.currentAvg, 25);
    delta = Math.max(-200, Math.min(200, delta)); // progressif : jamais plus de 200 kcal d'un coup
    if (fast && delta < 100) delta = Math.max(100, delta);
    const minType = Math.min.apply(null, Object.values(inp.typeKcal || { repos: inp.currentAvg }));
    const floor = inp.floor || 1500;
    let floored = false;
    if (minType + delta < floor) { delta = round(floor - minType, 25); floored = true; }
    const done = 'Tu as perdu ' + kg(Math.max(0, lossKg)) + (lossKg < 0 ? ' (tendance en légère hausse de ' + kg(-lossKg) + ')' : '') + ' au lieu de ' + kg(targetKg) + ' visés. Ta dépense mesurée est de ' + fr(exp.tdee) + ' ± ' + exp.margin + ' kcal.';
    const brk = (inp.weeksInCut >= 8 && (!inp.lastBreak || inp.weeksInCut - inp.lastBreak >= 8)) || (inp.feel && inp.feel.n >= 4 && inp.feel.energy <= 2.2 && inp.feel.hunger >= 3.8);
    base.breakSuggested = !!brk;
    if (Math.abs(delta) < 60 && !fast) return Object.assign(base, { status: 'keep', delta: 0, text: done + ' C\'est dans le rythme : cibles inchangées.' + (brk ? ' Une pause diète de 5 jours au maintien est aussi possible.' : '') });
    const t = inp.typeKcal || {};
    const ex = t.repos ? ' (' + fr(t.repos + delta) + ' kcal les jours de repos)' : '';
    const text = fast
      ? 'Tu perds ' + kg(lossKg) + ' par semaine depuis 2 semaines (plus de 1 % de ton poids) : risque de perte musculaire. Je propose +' + delta + ' kcal par jour' + ex + ', en glucides.'
      : done + ' Je propose ' + (delta > 0 ? '+' : '−') + Math.abs(delta) + ' kcal par jour' + ex + ', uniquement sur les glucides : tes protéines restent à ' + (inp.protG || pf.protG) + ' g.';
    return Object.assign(base, { status: fast ? 'fast' : 'adjust', delta, floored, text: text + (floored ? ' (limité par ton plancher de ' + floor + ' kcal)' : '') + (brk ? ' Une pause diète de 5 jours au maintien est aussi possible.' : '') });
  }
  function addDays7(d) { return add(d, -7); }
  function kg(v) { return (Math.round(v * 100) / 100).toFixed(2).replace('.', ',') + ' kg'; }
  function fr(v) { return Math.round(v).toLocaleString('fr-BE'); }

  /* Date d'arrivée estimée avec fourchette */
  function projection(series, goal, ratePct) {
    if (!series.length || !goal) return null;
    const now = series[series.length - 1]; if (now.t <= goal) return { reached: true };
    const sl = slope(series, 21);
    let perDay = sl != null && sl < -0.005 ? -sl : (ratePct || 0.6) / 100 * now.t / 7;
    const days = (now.t - goal) / perDay;
    return { days: Math.round(days), early: Math.round(days * 0.8), late: Math.round(days * 1.3), fromData: sl != null && sl < -0.005, perWeek: perDay * 7 };
  }

  /* Méthode Navy (cm) — toujours une estimation */
  function navyBF(sex, heightCm, neck, waist, hip) {
    if (!(heightCm > 0 && neck > 0 && waist > neck)) return null;
    const v = sex === 'f' && hip > 0
      ? 495 / (1.29579 - 0.35004 * Math.log10(waist + hip - neck) + 0.22100 * Math.log10(heightCm)) - 450
      : 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(heightCm)) - 450;
    return Math.round(v * 10) / 10;
  }

  /* Observations : liens simples dans TES données (≥ 28 jours renseignés) */
  function observations(log, stepsLog) {
    const ds = Object.keys(log || {}).sort();
    const out = [];
    const withSleep = ds.filter(d => log[d].sleepH > 0 && log[d].hunger > 0);
    if (withSleep.length >= 28) {
      const lo = withSleep.filter(d => log[d].sleepH < 7).map(d => log[d].hunger), hi = withSleep.filter(d => log[d].sleepH >= 7).map(d => log[d].hunger);
      if (lo.length >= 5 && hi.length >= 5) {
        const dlt = avg(lo) - avg(hi);
        if (Math.abs(dlt) >= 0.5) out.push({ id: 'sleep-hunger', text: 'Les jours où tu dors moins de 7 h, ta faim est notée ' + Math.abs(dlt).toFixed(1).replace('.', ',') + ' point' + (Math.abs(dlt) >= 2 ? 's' : '') + ' plus ' + (dlt > 0 ? 'haut' : 'bas') + '.', weeks: Math.floor(withSleep.length / 7) });
      }
    }
    const withEn = ds.filter(d => log[d].energy > 0 && stepsLog && stepsLog[d] && stepsLog[d].n > 0);
    if (withEn.length >= 28) {
      const hiS = withEn.filter(d => stepsLog[d].n >= 12000).map(d => log[d].energy), loS = withEn.filter(d => stepsLog[d].n < 12000).map(d => log[d].energy);
      if (hiS.length >= 5 && loS.length >= 5) {
        const dlt = avg(hiS) - avg(loS);
        if (Math.abs(dlt) >= 0.5) out.push({ id: 'steps-energy', text: 'Les jours à plus de 12 000 pas, ton énergie est notée ' + Math.abs(dlt).toFixed(1).replace('.', ',') + ' point plus ' + (dlt > 0 ? 'haut' : 'bas') + '.', weeks: Math.floor(withEn.length / 7) });
      }
    }
    return out;
  }
  function avg(a) { return a.reduce((x, y) => x + y, 0) / a.length; }

  /* 1RM estimé (Epley) */
  function e1rm(kgv, reps) { return kgv > 0 && reps > 0 ? kgv * (1 + reps / 30) : 0; }

  return { trend, trendAt, slope, formulaTDEE, expenditure, review, projection, navyBF, observations, e1rm, KCAL_PER_KG, add, diff };
})();
if (typeof module !== 'undefined') module.exports = COACH;
