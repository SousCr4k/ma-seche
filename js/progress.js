/* Ma sèche V5.2 — Suivi de progression.
 * Journal quotidien : poids à jeun, énergie (1–5), sommeil (heures + qualité 1–5), digestion (1–5).
 *
 * V5.2 (contre-audit N2-01, N2-08) : UN seul poids et UN seul conseiller.
 *  • Le poids affiché partout est le POIDS TENDANCE du coach (js/coach.js), plus la moyenne brute sur 7 jours.
 *  • Les anciennes règles de la V3 sur le poids et le rythme (« Passe en Phase 2 », « stagnation »,
 *    « perte trop rapide », « objectif atteint » sur la moyenne 7 jours, pause des semaines 7–8) sont supprimées :
 *    c'est le bilan hebdomadaire du coach qui s'en charge, avec sa dépense mesurée.
 *  • Restent ici seulement les conseils sans équivalent dans le coach : énergie basse et baisse de force,
 *    qui passent par les mêmes réglages que le coach (même plancher, mêmes limites), et les infos de mode.
 */
const TARGET_RATE = { min: 0.35, max: 0.55 }; // conservé pour compatibilité ; le rythme visé vient du profil (ratePct)

function logEntries(log) {
  return Object.keys(log || {}).sort().map(d => Object.assign({ date: d }, log[d]));
}
/* Moyenne brute des pesées sur 7 jours (au moins 3 pesées). Conservée pour l'export et les anciens écrans ;
 * n'est plus affichée comme « ton poids » (voir trendPoint). */
function avg7(log, date) {
  const from = addDays(date, -6);
  const ws = Object.keys(log || {}).filter(d => d >= from && d <= date && log[d].w > 0).map(d => log[d].w);
  if (ws.length < 3) return null;
  return ws.reduce((a, b) => a + b, 0) / ws.length;
}
/* V5.2 : poids tendance du coach à une date (null s'il n'y a encore aucune pesée) */
function trendSeries(log, until) {
  return typeof COACH !== 'undefined' ? COACH.trend(log || {}, until) : [];
}
function trendPoint(series, date) {
  let best = null; for (const p of series) { if (p.date <= date) best = p; else break; } return best;
}
/* Série pour le graphique : pesée brute du jour + poids tendance (champ « avg » gardé pour compatibilité) */
function avgSeries(log, days, until) {
  const ts = trendSeries(log, until);
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = addDays(until, -i);
    const tp = ts.length && ts[0].date <= d ? trendPoint(ts, d) : null;
    out.push({ date: d, w: log[d] && log[d].w > 0 ? log[d].w : null, avg: tp ? tp.t : null });
  }
  return out;
}
/* Perte hebdomadaire (positif = perte) mesurée sur le poids tendance, entre « date » et 7 jours plus tôt */
function weeklyLoss(log, date) {
  const ts = trendSeries(log, date); if (!ts.length) return null;
  const a = trendPoint(ts, date), b = trendPoint(ts, addDays(date, -7));
  if (!a || !b || b.date === a.date || ts[0].date > addDays(date, -7)) return null;
  return b.t - a.t;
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

/* Conseils hors bilan du coach. Renvoie [{ id, tone, title, text, actions: [{ label, act, primary }] }]
 * V5.2 : plus aucune règle de poids ni de rythme ici (voir l'en-tête). */
function progressRecos(state, today) {
  const log = state.log || {};
  const pf = state.profile;
  const out = [];

  if (pf.mode === 'reverse') {
    const t = dayTargets(state, 'repos');
    out.push({ id: 'reverse-info', tone: 'info', title: 'Sortie de sèche, semaine ' + t.revWeek, text: t.revDone ? 'Tu as atteint ton maintien (' + t.kcal + ' kcal les jours de repos). Garde ce niveau et surveille ton poids tendance : il doit rester stable.' : '+100 kcal de glucides par semaine. Cette semaine : ' + t.kcal + ' kcal les jours de repos. Une légère remontée de poids les premiers jours, c\'est de l\'eau et du glycogène, pas du gras.', actions: [] });
    return out;
  }
  if (pf.mode === 'maintien') {
    const days = pf.maintienStart ? daysBetween(pf.maintienStart, today) : 0;
    if (days >= 4) out.push({ id: 'maint-end', tone: 'info', title: 'Pause maintien : ' + days + ' jours', text: 'La pause dure normalement 4 à 5 jours. Tu peux reprendre la sèche.', actions: [{ label: 'Reprendre la sèche', act: 'mode:seche', primary: true }] });
    return out;
  }
  // Fatigue / baisse de perfs : pas d'équivalent dans le coach. L'action « +100 kcal » passe par la même
  // fonction que le coach et les boutons ±50 (applyAdjust), avec les mêmes limites.
  const en = recentAvg(log, today, 'energy', 3);
  const drop = perfDrop(state.sport && state.sport.history);
  if ((en != null && en <= 2) || (drop != null && drop >= 0.15)) {
    out.push({ id: 'tired', tone: 'warn', title: en != null && en <= 2 ? 'Énergie basse ces derniers jours' : 'Baisse de performances', text: (en != null && en <= 2 ? 'Ton énergie moyenne est de ' + en.toFixed(1).replace('.', ',') + '/5. ' : '') + (drop != null && drop >= 0.15 ? 'Tes reps ont baissé de ' + Math.round(drop * 100) + ' % à la dernière séance. ' : '') + 'Tu peux remonter de 100 kcal (glucides) ou faire une pause maintien. Vérifie aussi ton sommeil. Le bilan du coach en tiendra compte.', actions: [{ label: '+100 kcal', act: 'adj:100', primary: true }, { label: 'Pause maintien', act: 'mode:maintien' }] });
  }
  return out;
}
function fmtKg(v) { return (Math.round(v * 100) / 100).toFixed(2).replace('.', ',') + ' kg'; }
/* Statut du rythme, comparé au rythme visé du profil (ratePct, 0,6 % du poids par semaine par défaut) */
function rateStatus(loss, target) {
  if (loss == null) return { cls: '', txt: 'Pas encore assez de pesées' };
  const t = target > 0 ? target : (TARGET_RATE.min + TARGET_RATE.max) / 2;
  if (loss < 0) return { cls: 'est', txt: 'En hausse' };
  if (loss < t * 0.75) return { cls: 'est', txt: 'Sous le rythme visé' };
  if (loss <= t * 1.35) return { cls: 'ok', txt: 'Dans le rythme' };
  if (loss <= t * 1.9) return { cls: 'ok', txt: 'Rapide, ça reste OK' };
  return { cls: 'est', txt: 'Trop rapide' };
}

if (typeof module !== 'undefined') module.exports = { avg7, weeklyLoss, progressRecos, avgSeries, rateStatus, trendSeries, trendPoint };
