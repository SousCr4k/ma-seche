'use strict';
/* =====================================================================
 * Ma sèche — V5.8 : LE BUDGET DES COURSES (BU-01 à BU-08)
 * Sélecteur par tranches de 5 € (Plan → Courses et Moi), la semaine proposée construite pour le tenir (moteur :
 * budgetSearch dans engine.js), l'aperçu −5 € / +5 € du dimanche, le ticket estimé (dont prix estimés),
 * le vrai ticket de caisse et la correction apprise, les courses par semaine dans Progrès.
 * Règle : changer le budget ne modifie jamais la semaine validée (comme V55-02) ; il sert à la prochaine semaine
 * générée, ou à la semaine encore proposée si tu le demandes.
 * ===================================================================== */
function budVal() { return +state.profile.budgetWeek || 0; }
function budMonth(b) { return Math.round(b * 4.33); }
function budR2(x) { return Math.round((+x || 0) * 100) / 100; }
function budLower(s) { s = String(s || ''); return s.charAt(0).toLowerCase() + s.slice(1); }
function budChangesTxt(info) {
  if (!info || !info.changes || !info.changes.length) return '';
  return 'Pour ' + info.b + ' € : ' + info.changes.map(c => esc(budLower(c.from)) + (c.fmt ? ' : plus petit paquet' : c.to ? ' → ' + esc(budLower(c.to)) : ' en moins') + ' (−' + euro(c.d) + ')').join(', ') + '.';
}
function budGenOpts() { return Object.assign(rotOpts(state), { hist: rotHist(), urgent: stockUrgentIdx(state.week.start) }); }
function budFavs() { return Object.keys(state.favs || {}).filter(k => state.favs[k]); }
function budLastRestock() { const T = (state.tickets || []).slice(-1)[0]; return T && T.pantry ? T.pantry : 0; }
/* Construit la semaine proposée pour le budget (aucun effet sur une semaine validée) */
function budgetApplyWeek(b, r) {
  const W = state.week; b = b || budVal();
  if (weekStatus() !== 'proposal') return null;
  if (!(b > 0)) { W.budPick = {}; W.budget = null; return null; }
  const base = { dinners: (W.proposal && W.proposal.base) || W.dinners.slice(), picks: {} };
  r = r || budgetSearch(state, b, { gen: budGenOpts(), first: W.dinners, favs: budFavs(), lastRestock: budLastRestock() });
  const P = r.pick; if (!P) return null;
  W.dinners = P.dinners.slice(); W.budPick = Object.assign({}, P.picks || {});
  W.budget = { b, ok: r.ok, total: budR2(P.total), est: budR2(P.est), pantry: budR2(P.pantry), min: budR2(r.min), tranche: r.minTranche, lv: P.lv, msg: budgetMsg(r),
    changes: (P.first && P.lv === 0) ? [] : budgetChanges(state, base, P), at: Date.now() };
  W.proposal = { dinners: W.dinners.slice(), m: null, base: base.dinners };
  W.estAtStart = W.budget.total;
  return W.budget;
}
/* BU-01 : le sélecteur (− 5 € / ＋ 5 €, de 30 à 120 €) */
function budSelHTML(where) {
  const b = budVal(); const info = state.week.budget; const prop = weekStatus() === 'proposal';
  return '<div class="card bud-sel"><div class="row" style="gap:8px;align-items:center"><span class="grow"><span class="kicker">Budget des courses</span><b class="bud-n">' + (b ? b + ' €' : 'aucun') + '</b><span class="small muted"> ' + (b ? 'par semaine · ≈ ' + budMonth(b) + ' € par mois' : '') + '</span></span>' +
    '<button class="btn sm gray" data-a="bud-step" data-d="-5" aria-label="5 € de moins">− 5 €</button><button class="btn sm gray" data-a="bud-step" data-d="5" aria-label="5 € de plus">＋ 5 €</button></div>' +
    '<div class="xs muted mt">' + (b ? (info && info.min ? 'Le moins cher que je sache tenir cette semaine : ≈ ' + euro(info.min) + '. ' : 'Le minimum tenable se calcule avec ta prochaine semaine. ') : 'Sans budget, la semaine est composée sans regarder le prix. ') +
    'Protéines, énergie, lipides et règles de ton profil ne bougent jamais pour le prix. ' + (prop ? 'Le budget sert à la semaine proposée si tu le demandes, sinon à la suivante.' : 'La semaine en cours ne bouge pas : le budget sert à la prochaine.') + '</div>' +
    (b && prop && (!info || info.b !== b) ? '<button class="btn sm block mt" data-a="bud-apply">Refaire la semaine proposée pour ' + b + ' €</button>' : '') +
    (b ? '<button class="link-btn st-anyway" data-a="bud-off">Pas de budget</button>' : '') + '</div>';
}
/* BU-02, BU-07, BU-08 : le ticket de la semaine (les deux courses), dont prix estimés, et le vrai ticket */
function budTicketHTML() {
  const b = budVal(); let T; try { T = weekTicket(state, plan); } catch (e) { return ''; }
  const F = ticketFactor(state); const tot = T.net * F, est = T.est * F; const info = state.week.budget;
  const n = (state.tickets || []).filter(t => t.real > 0).length;
  return '<div class="card bud-ticket"><div class="row"><span class="grow small">Ticket estimé de la semaine<span class="xs muted"> (lundi + jeudi, paquets entiers, moins ton stock)</span></span><b class="tab">' + euro(tot) + '</b>' + (b ? '<span class="small muted">&nbsp;/ ' + euro(b) + '</span>' : '') + '</div>' +
    (b ? '<div class="pbar5"><i style="width:' + Math.min(100, tot / b * 100) + '%"></i></div>' : '') +
    (est >= 0.5 ? '<div class="xs muted mt">dont ' + euro(est) + ' de prix estimés (badge « prix à vérifier » : relève-les en magasin)</div>' : '') +
    (F !== 1 ? '<div class="xs muted">Corrigé de ' + (F > 1 ? '+' : '') + Math.round((F - 1) * 100) + ' % d\'après tes ' + n + ' derniers tickets.</div>' : '') +
    (info && info.msg ? '<div class="alert-or mt"><span>⚠️</span><div class="small">' + esc(info.msg) + '<button class="btn sm block mt" data-a="bud-to" data-v="' + info.tranche + '">Passer à ' + info.tranche + ' €</button></div></div>' : '') +
    (info && info.changes && info.changes.length ? '<div class="xs mt">' + budChangesTxt(info) + '</div>' : '') +
    '<details class="more mt"><summary>Total de mon ticket</summary><div class="row mt" style="gap:8px;align-items:center"><input type="number" inputmode="decimal" id="bud-real" min="1" max="400" step="0.01" placeholder="ex. 47,80" style="max-width:120px" aria-label="Total du ticket en euros"><span class="small">€</span><button class="btn sm" data-a="bud-real">Enregistrer</button></div>' +
    '<div class="xs muted">Après tes courses (les deux si tu en fais deux). L\'app compare avec son estimation et corrige toute seule l\'écart moyen.</div></details></div>';
}
/* BU-06 : dans « Ta semaine est prête » : « 48,70 € sur 50 € », et l'aperçu − 5 € / ＋ 5 € sans toucher à la semaine */
function budWeekReadyHTML() {
  const b = budVal(); const info = state.week.budget; if (!b) return '';
  let h = '<div class="mt">' + (info ? '<b>' + euro(info.total) + ' sur ' + euro(info.b) + '</b>' + (info.msg ? ' <span class="warn-t">' + esc(info.msg) + '</span>' : '') + (info.changes && info.changes.length ? '<div class="xs">' + budChangesTxt(info) + '</div>' : '') : 'Budget : ' + euro(b)) + '</div>' +
    '<div class="row mt" style="gap:8px;flex-wrap:wrap"><button class="btn sm gray" data-a="bud-prev" data-d="-5">− 5 €</button><button class="btn sm gray" data-a="bud-prev" data-d="5">＋ 5 €</button><span class="xs muted grow">voir l\'effet, sans rien changer</span></div>';
  const pv = state.ui._budPrev;
  if (pv && pv.week === state.week.start) {
    h += '<div class="card mt bud-prev"><div class="small"><b>À ' + pv.b + ' € : ' + euro(pv.total) + '</b>' + (pv.ok ? '' : ' · ' + esc(pv.msg)) + '</div>' + (pv.changes && pv.changes.length ? '<div class="xs">' + budChangesTxt({ b: pv.b, changes: pv.changes }) + '</div>' : '<div class="xs muted">Mêmes soupers.</div>') +
      (pv.ok ? '<button class="btn sm block mt" data-a="bud-prev-ok">Choisir ' + pv.b + ' € pour cette semaine</button>' : '') + '</div>';
  }
  return h;
}
/* BU-08 : Progrès → les courses par semaine et la moyenne du mois face au budget */
function budProgHTML() {
  const T = (state.tickets || []).slice(-8); const b = budVal();
  if (!T.length && !b) return '';
  const val = t => t.real > 0 ? t.real : t.est || 0;
  const last4 = T.slice(-4); const avg = last4.length ? last4.reduce((a, t) => a + val(t), 0) / last4.length : 0;
  const mx = Math.max.apply(null, T.map(val).concat([b || 0, 1]));
  return '<div class="card bud-prog"><div class="kicker">🛒 Courses par semaine</div>' +
    (T.length ? '<div class="small">Moyenne des 4 dernières semaines : <b>' + euro(avg) + '</b>' + (b ? ' pour un budget de ' + euro(b) + (avg > b ? ' (au-dessus de ' + euro(avg - b) + ')' : '') : '') + ' · ≈ ' + euro(avg * 4.33) + ' par mois</div>' +
      '<div class="bud-bars mt">' + T.map(t => '<div class="bud-bar"><span class="xs">' + esc(fmtDayDate(t.week)) + '</span><div class="pbar5"><i style="width:' + Math.round(val(t) / mx * 100) + '%"></i></div><span class="xs ' + (t.real > 0 ? '' : 'muted') + '">' + euro(val(t)) + (t.real > 0 ? '' : ' (estimé)') + '</span></div>').join('') + '</div>'
      : '<div class="small muted">Entre le total de ton ticket dans Plan → Courses (« Total de mon ticket ») : les semaines s\'afficheront ici.</div>') + '</div>';
}
function budRecordWeek(W) { // la semaine qui se termine : son estimation (et son vrai ticket s'il a été entré)
  if (!W || !W.start) return; state.tickets = state.tickets || [];
  let t = state.tickets.find(x => x.week === W.start); if (!t) { t = { week: W.start }; state.tickets.push(t); }
  if (!(t.est > 0)) t.est = budR2(W.estAtStart || (W.budget && W.budget.total) || 0);
  if (W.budget) t.pantry = W.budget.pantry;
  state.tickets = state.tickets.slice(-26);
}
function budEnsureEst() { // estimation de la semaine figée au début (avant les courses), pour la comparer au ticket
  const W = state.week; if (W.estAtStart > 0) return; try { W.estAtStart = budR2(weekTicket(state, plan).net * ticketFactor(state)); } catch (e) {}
}
function budRun(b, msg, done) { // le calcul prend environ une seconde : on prévient d'abord
  toast(msg || ('Je cherche une semaine à ' + b + ' €…'));
  setTimeout(() => { try { done(); } catch (e) { console.error(e); toast('Calcul impossible : réessaie'); } }, 60);
}
function budgetActions() {
  return {
    'bud-step': el => {
      const cur = budVal() || 50; const b = budgetSet(state, (budVal() ? cur : 50 - (+el.dataset.d)) + (+el.dataset.d));
      state.ui._budPrev = null; save(); render();
      toast('Budget : ' + b + ' € par semaine (≈ ' + budMonth(b) + ' € par mois) · ' + (weekStatus() === 'proposal' ? 'touche « Refaire la semaine proposée » pour l\'appliquer tout de suite' : 's\'applique à la prochaine semaine'));
    },
    'bud-off': () => { budgetSet(state, 0); state.week.budget = state.week.status === 'proposal' ? null : state.week.budget; save(); render(); toast('Plus de budget : la prochaine semaine est composée sans regarder le prix'); },
    'bud-apply': () => { const b = budVal(); budRun(b, null, () => { const info = budgetApplyWeek(b); save(); render(); if (info) toast(info.ok ? '✓ Semaine à ' + euro(info.total) + ' pour ' + b + ' €' : info.msg); }); },
    'bud-to': el => { const b = budgetSet(state, +el.dataset.v); if (weekStatus() === 'proposal') budRun(b, null, () => { budgetApplyWeek(b); save(); render(); }); else { save(); render(); toast('Budget : ' + b + ' € dès la prochaine semaine'); } },
    'bud-prev': el => {
      const base = (state.week.budget && state.week.budget.b) || budVal(); const b = Math.max(BUDGET_MIN, Math.min(BUDGET_MAX, base + (+el.dataset.d)));
      budRun(b, 'Aperçu à ' + b + ' €…', () => {
        const r = budgetSearch(state, b, { gen: budGenOpts(), first: state.week.dinners, favs: budFavs(), lastRestock: budLastRestock(), draws: 50 });
        const P = r.pick; const base0 = { dinners: (state.week.proposal && state.week.proposal.base) || state.week.dinners.slice(), picks: {} };
        state.ui._budPrev = { week: state.week.start, b, ok: r.ok, total: budR2(P.total), msg: budgetMsg(r), changes: budgetChanges(state, base0, P), r };
        render();
      });
    },
    'bud-prev-ok': () => { const pv = state.ui._budPrev; if (!pv || weekStatus() !== 'proposal') return; budgetSet(state, pv.b); budgetApplyWeek(pv.b, pv.r); state.ui._budPrev = null; save(); render(); toast('✓ Cette semaine : ' + pv.b + ' €'); },
    'bud-real': () => {
      const i = $('#bud-real'); const v = parseFloat(String(i ? i.value : '').replace(',', '.'));
      if (!(v > 0 && v < 400)) { toast('Entre le total de ton ticket en euros'); return; }
      budEnsureEst(); state.tickets = state.tickets || [];
      let t = state.tickets.find(x => x.week === state.week.start); if (!t) { t = { week: state.week.start }; state.tickets.push(t); }
      t.real = budR2((t.real || 0) + v); t.est = t.est > 0 ? t.est : budR2(state.week.estAtStart || 0); t.at = Date.now();
      save(); render();
      toast('✓ Ticket enregistré : ' + euro(t.real) + (t.est > 0 ? ' (estimé : ' + euro(t.est) + ')' : ''));
    }
  };
}
