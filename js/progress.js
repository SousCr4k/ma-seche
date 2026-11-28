/* V5 — Suivi de progression & ajustement intelligent.
 * Journal quotidien : poids à jeun, énergie (1–5), sommeil (heures + qualité 1–5), digestion (1–5).
 * Rythme cible : −0,35 à −0,55 kg/semaine, calculé sur la moyenne glissante de 7 jours.
 */
const TARGET_RATE = { min: 0.35, max: 0.55 };

function logEntries(log) {
  return Object.keys(log || {}).sort().map(d => Object.assign({ date: d }, log[d]));
}
/* Moyenne des pesées sur les 7 jours se terminant à « date » (au moins 3 pesées) */
function avg7(log, date) {
  const from = addDays(date, -6);
  const ws = Object.keys(log || {}).filter(d => d >= from && d <= date && log[d].w > 0).map(d => log[d].w);
  if (ws.length < 3) return null;
  return ws.reduce((a, b) => a + b, 0) / ws.length;
}
function avgSeries(log, days, until) {
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = addDays(until, -i);
    out.push({ date: d, w: log[d] && log[d].w > 0 ? log[d].w : null, avg: avg7(log, d) });
  }
  return out;
}
/* Perte hebdomadaire (positif = perte) entre la semaine qui finit à « date » et la précédente */
function weeklyLoss(log, date) {
  const a = avg7(log, date), b = avg7(log, addDays(date, -7));
  if (a == null || b == null) return null;
  return b - a;
}
function recentAvg(log, date, key, n) {
  const vals = [];
  for (let i = 0; i < 14 && vals.length < n; i++) { const d = addDays(date, -i); if (log[d] && log[d][key] > 0) vals.push(log[d][key]); }
  return vals.length >= Math.min(2, n) ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}
/* Baisse de performances : total de reps des 2 dernières séances sur les exercices communs */
function perfDrop(history) {
  if (!history || history.length < 2) return null;
  const a = history[history.length - 2], b = history[history.length - 1];
  let ta = 0, tb = 0;
  b.items.forEach(it => {
    const pa = a.items.find(x => x.exId === it.exId);
    if (!pa || it.kind === 'circuit') return;
    const sa = pa.sets.filter(s => s.done).reduce((s, x) => s + (x.reps || 0), 0);
    const sb = it.sets.filter(s => s.done).reduce((s, x) => s + (x.reps || 0), 0);
    if (sa && sb) { ta += sa; tb += sb; }
  });
  if (!ta) return null;
  return (ta - tb) / ta;
}

/* Recommandations automatiques. Renvoie [{ id, tone, title, text, actions: [{ label, act, primary }] }] */
function progressRecos(state, today) {
  const log = state.log || {};
  const pf = state.profile;
  const out = [];
  const wk = weekNumber(state);
  const l1 = weeklyLoss(log, today), l2 = weeklyLoss(log, addDays(today, -7));
  const a = avg7(log, today);
  const goal = pf.goalWeight || 55;

  if (pf.mode === 'reverse') {
    const t = dayTargets(state, 'repos');
    out.push({ id: 'reverse-info', tone: 'info', title: 'Sortie de sèche, semaine ' + t.revWeek, text: t.revDone ? 'Tu as atteint ton maintien estimé (' + t.kcal + ' kcal les jours de repos). Garde ce niveau et surveille ta moyenne sur 7 jours : elle doit rester stable.' : '+100 kcal de glucides par semaine. Cette semaine : ' + t.kcal + ' kcal les jours de repos. Une légère remontée de poids les premiers jours, c\'est de l\'eau et du glycogène, pas du gras.', actions: [] });
    return out;
  }
  if (pf.mode === 'maintien') {
    const days = pf.maintienStart ? daysBetween(pf.maintienStart, today) : 0;
    if (days >= 4) out.push({ id: 'maint-end', tone: 'info', title: 'Pause maintien : ' + days + ' jours', text: 'La pause dure normalement 4 à 5 jours. Tu peux reprendre la sèche.', actions: [{ label: 'Reprendre la sèche', act: 'mode:seche', primary: true }] });
    return out;
  }
  if (a != null && a <= goal) {
    out.push({ id: 'goal', tone: 'good', title: 'Objectif atteint 🎉', text: 'Ta moyenne sur 7 jours (' + fmtKg(a) + ') est à ton objectif de ' + fmtKg(goal) + '. Passe en sortie de sèche : +100 kcal par semaine jusqu\'au maintien, pour garder ton résultat.', actions: [{ label: 'Démarrer la sortie de sèche', act: 'mode:reverse', primary: true }] });
    return out;
  }
  // Stagnation sur 2 semaines
  if (l1 != null && l2 != null) {
    if (pf.phase !== 2 && l1 < 0.30 && l2 < 0.30) {
      out.push({ id: 'phase2', tone: 'warn', title: 'Perte ralentie depuis 2 semaines', text: 'Tu as perdu ' + fmtKg(l2) + ' puis ' + fmtKg(l1) + ' par semaine : c\'est sous les 300 g. Je te propose la Phase 2 (−100 kcal de glucides, jamais sous 1 500), ou une 2e marche modérée de 8 à 10 km sur un jour de repos.', actions: [{ label: 'Passer en Phase 2', act: 'phase:2', primary: true }, { label: '+1 marche 8–10 km', act: 'walk2' }] });
    } else if (pf.phase === 2 && l1 < 0.2 && l2 < 0.2) {
      const t = dayTargets(state, 'repos');
      const can = t.kcal - 100 >= KCAL_FLOOR;
      out.push({ id: 'stall2', tone: 'warn', title: 'Stagnation depuis 2 semaines', text: can ? 'Je te propose −100 kcal de glucides (' + (t.kcal - 100) + ' kcal les jours de repos), ou une 2e marche modérée de 8 à 10 km.' : 'Tu es déjà au plancher de 1 500 kcal : ajoute plutôt une 2e marche modérée de 8 à 10 km. Une pause maintien de 4 à 5 jours peut aussi relancer la perte.', actions: (can ? [{ label: '−100 kcal', act: 'adj:-100', primary: true }] : []).concat([{ label: '+1 marche 8–10 km', act: 'walk2' }, { label: 'Pause maintien', act: 'mode:maintien' }]) });
    }
  }
  // Perte trop rapide
  if (l1 != null && wk > 2 && l1 > 0.7) {
    out.push({ id: 'fast', tone: 'warn', title: 'Perte trop rapide', text: 'Tu perds ' + fmtKg(l1) + ' par semaine : au-delà de 0,7 kg, tu risques de perdre du muscle et de paraître « plat ». Je te propose +100 kcal de glucides, ou une pause maintien de 4 à 5 jours.', actions: [{ label: '+100 kcal', act: 'adj:100', primary: true }, { label: 'Pause maintien', act: 'mode:maintien' }] });
  }
  // Fatigue / baisse de perfs
  const en = recentAvg(log, today, 'energy', 3);
  const drop = perfDrop(state.sport && state.sport.history);
  if ((en != null && en <= 2) || (drop != null && drop >= 0.15)) {
    out.push({ id: 'tired', tone: 'warn', title: en != null && en <= 2 ? 'Énergie basse ces derniers jours' : 'Baisse de performances', text: (en != null && en <= 2 ? 'Ton énergie moyenne est de ' + en.toFixed(1).replace('.', ',') + '/5. ' : '') + (drop != null && drop >= 0.15 ? 'Tes reps ont baissé de ' + Math.round(drop * 100) + ' % à la dernière séance. ' : '') + 'Je te propose +100 kcal de glucides ou une pause maintien. Vérifie aussi ton sommeil.', actions: [{ label: '+100 kcal', act: 'adj:100', primary: true }, { label: 'Pause maintien', act: 'mode:maintien' }] });
  }
  // Semaine 7–8 : pause programmée
  if (wk >= 7 && wk <= 8 && !pf.lastMaintien) {
    out.push({ id: 'w78', tone: 'info', title: 'Semaine ' + wk + ' : pause maintien conseillée', text: 'Ton programme prévoit 4 à 5 jours à 2 050 kcal vers les semaines 7–8 pour relancer l\'énergie et garder du volume musculaire.', actions: [{ label: 'Démarrer la pause', act: 'mode:maintien', primary: true }] });
  }
  return out;
}
function fmtKg(v) { return (Math.round(v * 100) / 100).toFixed(2).replace('.', ',') + ' kg'; }
function rateStatus(loss) {
  if (loss == null) return { cls: '', txt: 'Pas encore assez de pesées' };
  if (loss < 0) return { cls: 'est', txt: 'En hausse' };
  if (loss < TARGET_RATE.min) return { cls: 'est', txt: 'Sous la cible' };
  if (loss <= TARGET_RATE.max) return { cls: 'ok', txt: 'Dans la cible' };
  if (loss <= 0.7) return { cls: 'ok', txt: 'Rapide, ça reste OK' };
  return { cls: 'est', txt: 'Trop rapide' };
}

if (typeof module !== 'undefined') module.exports = { avg7, weeklyLoss, progressRecos, avgSeries, rateStatus };
