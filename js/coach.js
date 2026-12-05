/* =====================================================================
 * Ma sèche V5.0 — MOTEUR DE COACHING ADAPTATIF (fonctions pures, testables)
 *  • Poids tendance : moyenne mobile exponentielle, pesées aberrantes amorties, marge qui s'élargit sans pesée.
 *  • Dépense mesurée : apport moyen − (Δ poids tendance × 7 700) / jours, mélangée à une estimation par formule
 *    pendant le calibrage, affichée avec sa marge. Aucun ajustement tant que la marge dépasse ± 200 kcal.
 *  • V5.1 : tendance à lissage double (sans retard), anomalies jugées sur la médiane des 5 dernières pesées,
 *    plancher annoncé honnêtement quand il bloque. Tests : node tests/coach.test.js
 *  • Bilan hebdo : compare le rythme réel au rythme visé et PROPOSE (jamais n'impose) de nouvelles cibles,
 *    avec garde-fous : plancher, vitesse max, protéines fixes, pause diète, faux plateaux, fin de sèche.
 *  • Observations personnelles : seulement à partir de 4 semaines de données.
 * ===================================================================== */
const COACH = (() => {
  const KCAL_PER_KG = 7700;
  const MAX_LOSS_PCT = 0.8; // V5.4 : vitesse de perte maximale (% du poids par semaine)
  const FAST_ADD = 100;     // V5.4 : calories rendues quand tu perds plus vite, 2 semaines de suite
  /* V5.1 — poids tendance à lissage DOUBLE (niveau + pente, méthode de Holt) : suit la pente d'une sèche sans retard.
   * Une pesée n'est « aberrante » que si elle s'écarte de plus de 2,5 % de la MÉDIANE de tes 5 dernières pesées
   * (et plus de la tendance, qui peut elle-même être en retard) ; 2 pesées de suite dans le même sens = vrai changement. */
  const ALPHA = 0.15;       // poids d'une pesée normale dans le niveau
  const BETA = 0.08;        // vitesse d'apprentissage de la pente
  const ALPHA_OUT = 0.02;   // pesée aberrante : montrée, mais compte très peu
  const OUT_PCT = 0.025;    // seuil d'anomalie (≈ 1,5 kg à 60 kg)
  const DAMP = 0.99;        // sans pesée, la pente s'amortit doucement (pas d'extrapolation folle)
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const add = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const diff = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
  const round = (v, step) => Math.round(v / step) * step;

  const median = a => { const b = a.slice().sort((x, y) => x - y); const m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  /* log : { 'YYYY-MM-DD': { w: kg, … } } → série jour par jour depuis la 1re pesée
   * chaque point : { date, w (pesée brute ou null), t (tendance), b (pente kg/jour), out (aberrante), band (marge ±kg) } */
  function trend(log, to, opt) {
    const A0 = (opt && opt.alpha) || ALPHA, B0 = (opt && opt.beta) || BETA;
    const dates = Object.keys(log || {}).filter(d => log[d] && log[d].w > 0).sort();
    if (!dates.length) return [];
    const first = dates.slice(0, 3).map(d => log[d].w);
    let L = median(first), b = 0, gap = 0, lastDir = 0;
    const raws = []; const out = [];
    const end = to && to > dates[dates.length - 1] ? to : dates[dates.length - 1];
    for (let d = dates[0]; d <= end; d = add(d, 1)) {
      const raw = log[d] && log[d].w > 0 ? log[d].w : null;
      const P = L + b; let outlier = false;
      if (raw != null) {
        if (raws.length >= 3) {
          const ref = median(raws.slice(-5)); const dev = raw - ref; const dir = Math.sign(dev);
          const far = Math.abs(dev) > OUT_PCT * ref && Math.abs(raw - P) > OUT_PCT * ref;
          outlier = far && !(lastDir !== 0 && dir === lastDir); // 2e écart de suite dans le même sens : c'est réel
          lastDir = far ? dir : 0;
        }
        const k = raws.length + 1; // démarrage : les premières pesées comptent plus (pas de biais d'initialisation)
        const a = outlier ? ALPHA_OUT : Math.max(A0, 1 / (k + 1));
        const bb = outlier ? 0 : Math.max(B0, k > 3 ? 1 / (k + 2) : 0);
        const nL = a * raw + (1 - a) * P;
        b = bb * (nL - L) + (1 - bb) * b;
        L = nL; raws.push(raw); gap = 0;
      } else { L = P; b *= (opt && opt.damp) || DAMP; gap++; }
      out.push({ date: d, w: raw, t: Math.round(L * 1000) / 1000, b: Math.round(b * 10000) / 10000, out: outlier, band: Math.round((0.25 + Math.min(1.2, gap * 0.06)) * 100) / 100 });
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

  /* days : [{ date, kcal, complete, untracked }] (apport du jour, journée utilisable ou non ;
   *   untracked = jour que tu as CHOISI de ne pas suivre : week-end « Sans suivi », pause — V5.3, V52-01)
   * renvoie { tdee, margin, measured, prior, nDays, calib (0–1), window } */
  function expenditure(days, series, pf, today) {
    const prior = pf.tdeePrior || formulaTDEE(pf) || ((pf.maintenanceKcal || 2100) + 100);
    // V5.3 (V52-01) : la fenêtre de 28 jours s'allonge des jours « sans suivi » choisis (jusqu'à 42 jours),
    // pour garder assez de journées mesurées. Sinon, avec le vendredi et le samedi sans suivi, il ne restait que
    // 20 jours sur 28 et la marge ne descendait jamais sous ± 200 kcal : calibrage sans fin.
    const to = add(today, -1); let back = 28;
    for (let k = 0; k < 4; k++) {
      const f = add(today, -back);
      const u = days.filter(d => d.date >= f && d.date <= to && d.untracked && !(d.complete && d.kcal > 600)).length;
      const nb = Math.min(42, 28 + u); if (nb === back) break; back = nb;
    }
    const from = add(today, -back);
    const use = days.filter(d => d.date >= from && d.date <= to && d.complete && d.kcal > 600);
    const n = use.length;
    let measured = null, span = 0;
    if (n >= 4 && series.length) {
      const first = use[0].date, last = use[use.length - 1].date;
      span = diff(first, last) + 1;
      // V5.1 : variation du poids estimée sur toutes les pesées de la fenêtre (aberrantes exclues) :
      // bien moins sensible qu'une simple différence entre deux jours à un repas salé en fin de période
      const raw = series.filter(p => p.date >= first && p.date <= last && p.w != null && !p.out);
      const pts = raw.length >= 7 ? raw.map(p => ({ date: p.date, v: p.w })) : series.filter(p => p.date >= first && p.date <= last).map(p => ({ date: p.date, v: p.t }));
      if (pts.length >= 7 && span >= 7) {
        const xs = pts.map(p => diff(first, p.date)), ys = pts.map(p => p.v);
        // pente de Theil-Sen (médiane des pentes entre toutes les paires) : robuste aux pics d'eau d'un repas salé
        const sl = []; for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) if (xs[j] - xs[i] >= 3) sl.push((ys[j] - ys[i]) / (xs[j] - xs[i]));
        const perDay = sl.length ? median(sl) : 0;
        const avgIn = use.reduce((s, d) => s + d.kcal, 0) / n;
        measured = avgIn - perDay * KCAL_PER_KG;
      }
    }
    const calib = measured == null ? 0 : Math.max(0, Math.min(1, (n - 3) / 18));
    const tdee = measured == null ? prior : prior * (1 - calib) + measured * calib;
    // V5.2 (V51-02) : marge élargie — 340/√(semaines) au lieu de 300, plus un terme pour les journées non notées
    // dans la fenêtre (10 % d'oublis ≈ +25 kcal). Simulation : moins de 10 % des estimations hors marge.
    // V5.3 (V52-01) : un jour que tu as choisi de ne pas suivre (week-end « Sans suivi », pause) n'est PAS un oubli.
    // Avant, il comptait comme « manquant » et la marge restait au-dessus de ± 200 kcal : le coach ne sortait jamais du calibrage.
    let untr = 0;
    if (span > 0) { const first = use[0].date, last = use[use.length - 1].date; untr = days.filter(d => d.date >= first && d.date <= last && d.untracked && !(d.complete && d.kcal > 600)).length; }
    const expected = Math.max(n, span - untr);
    const miss = expected > 0 ? Math.max(0, 1 - n / expected) : 0;
    const dataMargin = 340 / Math.sqrt(Math.max(1, n / 7)) + 250 * miss;
    const margin = round(350 * (1 - calib) + dataMargin * calib, 10);
    return { tdee: round(tdee, 10), margin, measured: measured == null ? null : Math.round(measured), prior, nDays: n, calib, span, untracked: untr, missPct: Math.round(miss * 100) };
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
    const CALIB_MARGIN = 200;
    if (exp.nDays < 14 || exp.margin > CALIB_MARGIN || lossKg == null) return Object.assign(base, { status: 'calib', text: 'Calibrage en cours : ' + exp.nDays + ' journée' + (exp.nDays > 1 ? 's' : '') + ' complète' + (exp.nDays > 1 ? 's' : '') + ' mesurée' + (exp.nDays > 1 ? 's' : '') + ', dépense ' + fr(exp.tdee) + ' ± ' + exp.margin + ' kcal. Je n\'ajuste rien tant que la marge dépasse ± ' + CALIB_MARGIN + ' kcal (il faut au moins 14 journées complètes et des pesées régulières : 3 à 4 semaines si tu notes presque tous les jours que tu suis ; les jours « sans suivi » ne comptent pas comme des oublis).' });
    if (inp.flags && inp.flags.length) return Object.assign(base, { status: 'wait', text: 'Cette semaine : ' + inp.flags.join(', ') + '. Ça fait bouger l\'eau, pas le gras : j\'attends une semaine avant d\'ajuster.' });
    const prev = (inp.prevReviews || []).slice(-1)[0];
    const fast = lossPct > MAX_LOSS_PCT && prev && prev.lossPct > MAX_LOSS_PCT; // V5.4 : vitesse limitée à 0,8 % du poids par semaine
    const desired = exp.tdee - targetKg * KCAL_PER_KG / 7;
    let delta = round(desired - inp.currentAvg, 25);
    delta = Math.max(-200, Math.min(200, delta)); // progressif : jamais plus de 200 kcal d'un coup
    if (fast) delta = FAST_ADD; // V5.4 : au-delà de 0,8 %/sem. 2 semaines de suite → +100 kcal, ni plus ni moins
    const rawDelta = delta;
    const minType = Math.min.apply(null, Object.values(inp.typeKcal || { repos: inp.currentAvg }));
    const floor = inp.floor || 1500;
    let floored = false;
    // V5.1 : le plancher est testé AVANT le cas « rien à changer » (sinon on affichait « dans le rythme » à tort)
    if (delta < 0 && minType + delta < floor) { delta = Math.min(0, round(floor - minType, 25)); floored = rawDelta <= -60; }
    const done = 'Tu as perdu ' + kg(Math.max(0, lossKg)) + (lossKg < 0 ? ' (tendance en légère hausse de ' + kg(-lossKg) + ')' : '') + ' au lieu de ' + kg(targetKg) + ' visés. Ta dépense mesurée est de ' + fr(exp.tdee) + ' ± ' + exp.margin + ' kcal.';
    const brk = (inp.weeksInCut >= 8 && (!inp.lastBreak || inp.weeksInCut - inp.lastBreak >= 8)) || (inp.feel && inp.feel.n >= 4 && inp.feel.energy <= 2.2 && inp.feel.hunger >= 3.8);
    base.breakSuggested = !!brk;
    // V5.2 (V51-01) : si tu perds déjà au rythme visé, le plancher ne bloque rien : on ne dit pas « tu perds moins que prévu »
    if (floored && lossKg >= targetKg) { floored = false; delta = 0; }
    if (floored) {
      const lever = ' Leviers possibles : +2 000 pas par jour (≈ +100 kcal dépensées), un rythme visé plus lent, ou une pause maintien de 5 jours.';
      return Object.assign(base, { status: 'floor', delta: delta <= -25 ? delta : 0, floored: true, text: done + ' Tu perds moins que prévu, mais je ne descends pas sous ton plancher de ' + fr(floor) + ' kcal' + (delta <= -25 ? ' : je ne peux proposer que ' + delta + ' kcal par jour.' : ' : tes jours les plus bas y sont déjà.') + lever });
    }
    if (Math.abs(delta) < 60 && !fast) return Object.assign(base, { status: 'keep', delta: 0, text: done + ' C\'est dans le rythme : cibles inchangées.' + (brk ? ' Une pause diète de 5 jours au maintien est aussi possible.' : '') });
    const t = inp.typeKcal || {};
    const ex = t.repos ? ' (' + fr(t.repos + delta) + ' kcal les jours de repos)' : '';
    const text = fast
      ? 'Tu perds ' + kg(lossKg) + ' par semaine depuis 2 semaines (plus de 0,8 % de ton poids) : risque de perte musculaire. Je propose +' + delta + ' kcal par jour' + ex + ', en glucides.'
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

  return { trend, trendAt, slope, formulaTDEE, expenditure, review, projection, navyBF, observations, e1rm, KCAL_PER_KG, MAX_LOSS_PCT, FAST_ADD, add, diff };
})();
if (typeof module !== 'undefined') module.exports = COACH;
