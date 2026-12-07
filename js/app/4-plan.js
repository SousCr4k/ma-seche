/* Ma sèche — js/app/4-plan.js — Plan : repas, semaine, recettes, cuisine, courses, micronutriments
 * V5.5 (N3-17) : app.js découpé en scripts classiques chargés dans l'ordre (index.html) ; ils partagent la même portée globale.
 * Les fonctions sont déclarées dans les modules ; tout ce qui s'exécute au chargement est dans 8-main.js. */
'use strict';
  /* =====================================================================
   * V4.2 — COURSES À PIED : 2 courses (lundi / jeudi), poids des sacs, priorités
   * ===================================================================== */
  const COURSE_DAY = [1, 4];
 // lundi (index 1 depuis dimanche), jeudi
  function shopCfg() { const s = state.shop = state.shop || {}; if (s.split == null) s.split = true; s.bagBack = s.bagBack || 9; s.bagTote = s.bagTote || 8; s.course = s.course === 2 ? 2 : 1; s.checked = s.checked || {}; s.sent = s.sent || {}; return s; }
  function packWeight(pr, packs) { const g = (pr.pk || 0) * packs; return pr.g === 'oeufs' ? g * 1.1 : g * 1.04; }
 // + emballage
  /* Besoin par jour de cuisson (dim=0 … ven=5) */
  function needsByDay() {
    const N = {};
    plan.days.forEach(d => d.meals.forEach(m => {
      const dr = state.days && state.days[d.date]; if (dr && ((dr.eaten && dr.eaten[m.slot]) || (dr.postponed && dr.postponed[m.slot]))) return;
      const cd = Math.max(0, m.slot === 'dej' ? d.idx - 1 : d.idx);
      m.items.forEach(it => { if (it.role === 'S' || !it.g) return; (N[it.id] = N[it.id] || [0, 0, 0, 0, 0, 0])[cd] += it.g / ((it.pr && it.pr.ed) || 1); });
    }));
    return N;
  }
  function bagOf(pr) {
    if (pr.r === 'surgeles' || pr.g === 'oeufs' || pr.r === 'pain' || pr.g === 'fruit' || pr.g === 'legume-frais' || pr.r === 'cremerie' && pr.g !== 'lait' || pr.r === 'viande' || pr.r === 'poisson') return 'tote';
    return 'back';
  }
  /* Plan de courses : pour chaque ligne, paquets de la course 1 et de la course 2, priorité et sac */
  function shopPlan() {
    const cfg = shopCfg(); const sl = shoppingList(state, plan); const N = needsByDay(); const inv = state.inventory || {};
    const todayIdx = Math.max(0, daysBetween(state.week.start, todayISO()));
    const rows = sl.lines.map(l => {
      const pr = l.pr; const by = N[l.id] || [0, 0, 0, 0, 0, 0]; const shelf = shelfDays(pr); const invG = inv[l.id] ? Math.max(0, inv[l.id].g) : 0;
      const first = by.findIndex(g => g > 0);
      const r = { l, pr, shelf, first: first < 0 ? 0 : first, by, p1: l.packs, p2: 0, w1: 0, w2: 0 };
      if (cfg.split && !l.covered && !l.have) {
        if (shelf < 14) {
          const c1 = by.slice(0, 4).reduce((a, b) => a + b, 0), c2 = by.slice(4).reduce((a, b) => a + b, 0);
          const need1 = Math.max(0, c1 - invG); r.p1 = need1 > 0 ? Math.max(1, Math.ceil(need1 / pr.pk - 0.03)) : 0;
          const left1 = r.p1 * pr.pk + invG - c1; const carry = shelf >= 4 ? Math.max(0, left1) : 0;
          const need2 = Math.max(0, c2 - carry); r.p2 = need2 > pr.pk * 0.03 ? Math.max(1, Math.ceil(need2 / pr.pk - 0.03)) : 0;
          if (!r.p1 && !r.p2) r.p1 = l.packs;
        } else { r.p1 = l.packs; r.p2 = 0; }
      }
      if (l.covered || l.have) { r.p1 = 0; r.p2 = 0; }
      r.need03 = by.slice(0, 4).reduce((a, b) => a + b, 0) - invG; // besoin avant jeudi, stock déduit
      const mv = cfg.move && cfg.move[l.id];
      if (cfg.split && mv === 2 && r.p1) { r.p2 += r.p1; r.p1 = 0; r.manual = true; }
      if (cfg.split && mv === 1 && r.p2) { r.p1 += r.p2; r.p2 = 0; r.manual = true; }
      r.w1 = packWeight(pr, r.p1); r.w2 = packWeight(pr, r.p2); r.bag = bagOf(pr);
      return r;
    });
    // équilibre : course 1 trop lourde → réserves non urgentes (premier usage jeudi ou après) vers la course 2
    if (cfg.split) {
      const cap = (cfg.bagBack + cfg.bagTote) * 1000; let w1 = rows.reduce((s, r) => s + r.w1, 0);
      rows.filter(r => !r.manual && r.shelf >= 14 && (r.first >= 4 || r.need03 <= 0) && r.p1 > 0).sort((a, b) => b.w1 - a.w1).forEach(r => { if (w1 <= cap) return; w1 -= r.w1; r.p2 += r.p1; r.w2 += r.w1; r.p1 = 0; r.w1 = 0; r.moved = true; });
    }
    // priorité : utile dans les 2 jours suivant la course (ou aujourd'hui sans découpage)
    rows.forEach(r => {
      const ref1 = cfg.split ? COURSE_DAY[0] : todayIdx;
      r.urg1 = r.by.slice(0, Math.min(6, ref1 + 2)).some(g => g > 0) || r.first <= ref1 + 1;
      r.urg2 = r.by.slice(4, 6).some(g => g > 0) && r.shelf < 14;
    });
    return { sl, rows, todayIdx };
  }
  function bagsFor(rows, k) {
    const cfg = shopCfg(); const back = [], tote = [];
    rows.filter(r => (k === 1 ? r.p1 : r.p2) > 0).forEach(r => (r.bag === 'back' ? back : tote).push(r));
    const wOf = r => (k === 1 ? r.w1 : r.w2);
    let wb = back.reduce((s, r) => s + wOf(r), 0), wt = tote.reduce((s, r) => s + wOf(r), 0);
    // sac à dos trop lourd → le plus léger va dans le cabas (et inversement)
    back.sort((a, b) => wOf(a) - wOf(b));
    while (wb > cfg.bagBack * 1000 && back.length > 1 && wt + wOf(back[0]) <= cfg.bagTote * 1000) { const r = back.shift(); r.bagNow = 'tote'; tote.push(r); wb -= wOf(r); wt += wOf(r); }
    back.forEach(r => { if (!r.bagNow) r.bagNow = 'back'; }); tote.forEach(r => { if (!r.bagNow) r.bagNow = 'tote'; });
    return { wb, wt, over: wb + wt > (cfg.bagBack + cfg.bagTote) * 1000 };
  }
  function kg(g) { return fmtN(g / 1000, 1) + ' kg'; }
  function qtyTxt(pr, packs) {
    const tot = packs * (pr.pk || 0);
    const t = pr.g === 'oeufs' ? Math.round(tot / (pr.unit || 50)) + ' œufs' : pr.g === 'lait' ? (tot >= 1000 ? fmtN(tot / 1000, 1) + ' L' : tot + ' ml') : (tot >= 1000 ? fmtN(tot / 1000, 2) + ' kg' : Math.round(tot) + ' g');
    return '<b>' + packs + ' ×</b> ' + esc(pr.u) + ' <span class="muted">(' + t + ')</span>';
  }
  function viewListe() {
    const cfg = shopCfg(); const SP = shopPlan(); const T = SP.sl.totals; const store = state.ui.storeMode;
    const k = cfg.split ? cfg.course : 1;
    const qty = r => (cfg.split ? (k === 1 ? r.p1 : r.p2) : r.l.packs);
    const chkKey = id => (cfg.split ? 'c' + k + ':' : '') + id;
    const isChk = id => !!(cfg.split ? cfg.checked[chkKey(id)] : state.week.checked[id]);
    const buy = SP.rows.filter(r => !r.l.covered && !r.l.have && qty(r) > 0);
    const bags = bagsFor(SP.rows, k);
    const cost = r => qty(r) * r.pr.pr * (1 - r.l.rate);
    const todo = buy.filter(r => !isChk(r.l.id)), done = buy.filter(r => isChk(r.l.id));
    let h = '<div class="card shopcard"><div class="row"><div class="grow"><div class="kicker">' + (cfg.split ? (k === 1 ? 'Course 1 · lundi — gros ravitaillement' : 'Course 2 · jeudi — complément léger') : 'Courses de la semaine') + '</div><div class="hero-k">' + euro(buy.reduce((s, r) => s + cost(r), 0)) + '</div></div>' +
      '<button class="btn sm ' + (store ? '' : 'tint') + '" data-a="storemode">' + ic('cart') + ' ' + (store ? 'Magasin ON' : 'Magasin') + '</button></div>' +
      '<div class="xs muted store-cap">' + (store ? '🟢 ' : '') + 'Mode en rayon : grandes cases, tri par allée, bouton « Rupture ? » et écran toujours allumé.</div>' +
      '<div class="macro-line">Semaine : ' + euro(T.net) + ' · Frais ' + euro(T.fresh) + ' · Stock ' + euro(T.stock) + ' · <span style="color:var(--ok)">SuperPlus −' + euro(T.discount) + '</span></div>' +
      '<label class="row small mt"><span class="toggle"><input type="checkbox" data-c="shop-split" ' + (cfg.split ? 'checked' : '') + '><span></span></span><span class="grow"><b>🚶 Diviser en 2 courses (à pied)</b> · lundi + jeudi</span></label>' +
      (cfg.split ? '<div class="seg mt"><button class="' + (k === 1 ? 'on' : '') + '" data-a="shop-course" data-v="1">Course 1 · Lundi</button><button class="' + (k === 2 ? 'on' : '') + '" data-a="shop-course" data-v="2">Course 2 · Jeudi</button></div>' : '') +
      '<div class="bags"><div class="bag ' + (bags.wb > cfg.bagBack * 1000 ? 'over' : '') + '"><span>🎒 Eastpak</span><b>' + kg(bags.wb) + '</b><i><u style="width:' + Math.min(100, bags.wb / (cfg.bagBack * 10)) + '%"></u></i><small>max ' + cfg.bagBack + ' kg</small></div>' +
      '<div class="bag ' + (bags.wt > cfg.bagTote * 1000 ? 'over' : '') + '"><span>🛍 Cabas</span><b>' + kg(bags.wt) + '</b><i><u style="width:' + Math.min(100, bags.wt / (cfg.bagTote * 10)) + '%"></u></i><small>max ' + cfg.bagTote + ' kg</small></div></div>' +
      (bags.over ? '<div class="alert-or"><span>⚠️</span><div><b>Trop lourd pour un seul trajet</b>' + (cfg.split ? 'Passe les réserves non urgentes à la course 2, ou fais un aller-retour.' : 'Active « Diviser en 2 courses ».') + '</div></div>' : '') +
      '<div class="row mt"><button class="btn orange grow" data-a="express-open">' + ic('share') + ' Envoyer vers l\'app Delhaize</button><button class="btn gray" data-a="shop-bags" aria-label="Taille des sacs">' + ic('gear') + '︎</button></div></div>';
    h += coursesExtrasHTML(buy, cost, done, store);
    // V5.2 (N3-04) : liste SIMPLE par défaut (case, nom court, quantité, prix) ; les badges et actions passent dans l'appui long
    const simple = !state.ui.shopDetail;
    // 1. À acheter maintenant
    h += '<div class="sec-title"><b>1. À acheter maintenant</b><span>' + todo.length + ' article' + (todo.length > 1 ? 's' : '') + '</span></div>' +
      '<div class="seg"><button class="' + (simple ? 'on' : '') + '" data-a="shop-detail" data-v="0">Liste simple</button><button class="' + (simple ? '' : 'on') + '" data-a="shop-detail" data-v="1">Détaillée</button></div>' +
      (simple ? '<div class="xs muted mt">Touche un article pour le cocher. <b>Appui long</b> : j\'en ai déjà, corriger le prix, rupture, déplacer, fiche, lien Delhaize.</div>' : '');
    if (!buy.length) h += '<div class="card small muted">Rien à acheter pour cette course ✓</div>';
    const order = state.aisleOrder; const list = (state.ui.hideChecked ? todo : todo.concat(done));
    order.forEach(rid => {
      const L = list.filter(r => r.pr.r === rid).sort((a, b) => (isChk(a.l.id) - isChk(b.l.id)) || ((k === 1 ? b.urg1 : b.urg2) - (k === 1 ? a.urg1 : a.urg2)) || a.pr.n.localeCompare(b.pr.n));
      if (!L.length) return;
      h += '<div class="aisle">' + (RAYON_EMOJI[rid] || '') + ' ' + esc((RAYONS.find(r => r.id === rid) || {}).n || rid) + '</div><div class="group' + (store ? ' store' : '') + '">' + L.map(r => {
        const urg = k === 1 ? r.urg1 : r.urg2; const id = r.l.id; const on = isChk(id);
        if (simple) return '<div class="item buy simple' + (on ? ' checked' : '') + '" data-a="shopchk" data-id="' + id + '" data-lp="shop" data-flash="' + id + '" role="checkbox" aria-checked="' + on + '" aria-label="' + esc(pn(r.pr.n)) + '"><span class="box"></span>' +
          '<div class="main"><div class="name">' + (RECO && RECO[id] ? '<span class="star" title="' + esc(RECO[id].why) + '">★</span>' : '') + esc(pn(r.pr.n)) + '</div><div class="sub">' + qtyTxt(r.pr, qty(r)) + (urg ? ' · <b class="urg-t">urgent</b>' : '') + (r.pr.promo ? ' · ' + esc(r.pr.promo) : '') + chkBadge(id) + '</div></div>' +
          '<div class="side"><span class="price-t">' + (r.pr.st === 'e' ? '≈ ' : '') + euro(cost(r)) + '</span></div></div>';
        return '<div class="item buy' + (on ? ' checked' : '') + '" data-a="shopchk" data-id="' + id + '" data-lp="shop" data-flash="' + id + '"><span class="box"></span><button data-a="prod" data-id="' + id + '" aria-label="Fiche produit">' + thumb(id) + '</button>' +
          '<div class="main"><div class="name">' + (RECO && RECO[id] ? '<span class="star" title="' + esc(RECO[id].why) + '">★</span>' : '') + esc(pn(r.pr.n)) + '</div><div class="sub">' + qtyTxt(r.pr, qty(r)) + ' · ' + kg(k === 1 ? r.w1 : r.w2) + chkBadge(id) + '</div>' +
          '<div class="meta"><span class="prio ' + (urg ? 'u' : 'r') + '">' + (urg ? 'Urgent' : 'Réserve') + '</span> <span class="bagic">' + (r.bagNow === 'tote' ? '🛍' : '🎒') + '</span>' + (r.moved ? ' <span class="xs muted">déplacé (poids)</span>' : '') + ' <button class="mini have-b" data-a="have-toggle" data-id="' + id + '">' + ic('box') + ' J\'en ai</button>' + (cfg.split && r.shelf >= 4 ? ' <button class="mini" data-a="shop-move" data-id="' + id + '" data-to="' + (k === 1 ? 2 : 1) + '">' + (k === 1 ? '→ jeudi' : '→ lundi') + '</button>' : '') + (r.shelf <= 3 ? ' <span class="xs muted">se garde ' + r.shelf + ' j</span>' : '') + (r.l.rate ? ' <span class="sp">−10 %</span>' : '') + (r.pr.promo ? ' <span class="pr">' + esc(r.pr.promo) + '</span>' : '') + (r.l.freezeTip && k === 1 ? ' <span class="pr">à cuisiner ' + esc(DAY_NAMES[r.l.lastCookDay].toLowerCase()) + ' au plus tard</span>' : '') + '</div></div>' +
          '<div class="side"><button class="price-btn" data-a="editprice" data-id="' + id + '">' + (r.pr.st === 'e' ? '≈ ' : '') + euro(cost(r)) + '</button>' + (store ? '<button class="mini" data-a="rupture" data-id="' + id + '">Rupture ?</button>' : '') + extLink(id) + '</div></div>';
      }).join('') + '</div>';
    });
    if (done.length) h += '<button class="btn block mt2" data-a="shop-done2">' + ic('check') + ' Course terminée : ranger ' + done.length + ' article' + (done.length > 1 ? 's' : '') + ' dans mon stock</button>';
    // 2. Déjà en stock (1 toucher pour basculer Stock ↔ À acheter)
    const haveRows = SP.rows.filter(r => r.l.have && !r.l.covered);
    const covRows = SP.rows.filter(r => r.l.covered);
    const checkRows = SP.rows.filter(r => r.l.stock && !r.l.have && !r.l.covered);
    h += '<details class="card mt2" id="stock-det"' + (state.ui._stockOpen ? ' open' : '') + '><summary><b>2. Déjà en stock</b> <span class="muted small">(' + (haveRows.length + covRows.length) + ')</span></summary>' +
      '<div class="small muted">Touche « 📦 J\'en ai » sur un article à acheter pour le ranger ici ; « ↩ À acheter » pour le remettre dans la liste. Appui long sur un article = plus d\'actions.</div><div class="group mt">' +
      haveRows.map(r => '<div class="cell" data-lp="shop" data-id="' + r.l.id + '" data-flash="' + r.l.id + '">' + thumb(r.l.id) + '<div class="grow"><div class="t small">' + esc(pn(r.pr.n)) + '</div><div class="s">besoin ' + amountTxt(r.pr, r.l.needAll, true) + ' · ' + (r.l.stock ? 'stock de base' : 'cette semaine') + '</div></div><button class="mini on" data-a="have-toggle" data-id="' + r.l.id + '">' + ic('undo') + ' À acheter</button></div>').join('') +
      covRows.map(r => '<div class="cell">' + thumb(r.l.id) + '<div class="grow"><div class="t small">' + esc(pn(r.pr.n)) + '</div><div class="s">couvert par ton stock (' + amountTxt(r.pr, r.l.invG) + ')</div></div><span class="okc">✓</span></div>').join('') +
      (!haveRows.length && !covRows.length ? '<div class="cell small muted">Rien pour l\'instant.</div>' : '') + '</div>' +
      (checkRows.length ? '<div class="xs muted mt">Stock de base à vérifier au kot :</div><div class="group mt">' + checkRows.map(r => '<div class="cell" data-lp="shop" data-id="' + r.l.id + '">' + thumb(r.l.id) + '<div class="grow"><div class="t small">' + esc(pn(r.pr.n)) + '</div><div class="s">besoin ' + amountTxt(r.pr, r.l.needAll, true) + (r.l.invG ? ' · en stock ' + amountTxt(r.pr, r.l.invG) : '') + '</div></div><button class="mini" data-a="have-toggle" data-id="' + r.l.id + '">J\'en ai</button></div>').join('') + '</div>' : '') + '</details>';
    // 3. Liste du mois
    h += '<button class="card slim-row" style="width:100%;text-align:left;font:inherit;color:inherit" data-a="cview" data-v="mois"><span style="font-size:var(--t-20)">🗓️</span><div class="grow"><div class="t">3. Liste du mois</div><div class="s">Vue globale : stock à acheter 1 fois + frais par semaine</div></div><span class="arrow-btn">↗</span></button>';
    h += '<details class="more card"><summary>Options</summary><div class="row"><label class="row grow small"><span class="toggle"><input type="checkbox" data-a="hidechecked" ' + (state.ui.hideChecked ? 'checked' : '') + '><span></span></span>Masquer le coché</label><button class="link-btn" data-a="shop-uncheck">Tout décocher</button></div><div class="xs muted mt">Promos SuperPlus et prix : touche un prix pour le corriger. Total semaine (2 courses) : ' + euro(T.net) + '.</div></details>';
    const pct = buy.length ? done.length / buy.length * 100 : 0;
    // V5.6 (V55-04) : panier sur une seule ligne ; il reste dans la page tant que rien n'est coché, et ne flotte qu'en magasin
    const fl = done.length > 0;
    h += '<div class="totalbar' + (fl ? '' : ' inpage') + '" aria-label="Panier"><div class="tb-line"><b>Panier</b> ' + done.length + '/' + buy.length + ' · <b>' + euro(done.reduce((s, r) => s + cost(r), 0)) + '</b> · ' + kg(bags.wb + bags.wt) + '</div><div class="cart-bar"><i style="width:' + pct + '%"></i></div></div>';
    return '<div class="' + (fl ? 'has-totalbar' : '') + '">' + h + '</div>';
  }
  /* Mode « Courses Express Delhaize » : un article à la fois, ouverture dans l'app Delhaize, retour = article suivant */
  function expressItems() {
    const cfg = shopCfg(); const SP = shopPlan(); const k = cfg.split ? cfg.course : 1;
    const qty = r => (cfg.split ? (k === 1 ? r.p1 : r.p2) : r.l.packs);
    const order = state.aisleOrder;
    return SP.rows.filter(r => !r.l.covered && !r.l.have && qty(r) > 0).sort((a, b) => order.indexOf(a.pr.r) - order.indexOf(b.pr.r)).map(r => ({ r, q: qty(r), k }));
  }
  /* =====================================================================
   * V4.2 — ANTI-GASPILLAGE : dates d'achat + alerte avant de changer / sauter un repas
   * ===================================================================== */
  function boughtDate(id) {
    const b = state.bought && state.bought[id]; if (b) return b;
    const inv = state.inventory && state.inventory[id]; if (inv && inv.date) return inv.date;
    return addDays(state.week.start, COURSE_DAY[0]); // supposé acheté à la course du lundi
  }
  function expiryOf(id) { const pr = CAT_INDEX[id]; return addDays(boughtDate(id), shelfDays(pr)); }
  /* Ingrédients périssables d'un souper qui doivent être mangés aujourd'hui ou demain */
  function wasteRisk(tplId, dateOfMeal) {
    const tpl = DINNERS.find(d => d.id === tplId); if (!tpl) return [];
    const rq = state.days[dateOfMeal]; if (rq && ((rq.log && rq.log.din) || (rq.postponed && rq.postponed.din))) return [];
    const today = todayISO(); const out = [];
    tpl.items.forEach(i => {
      const pr = CAT_INDEX[i.id]; if (!pr || shelfDays(pr) > 3) return;
      const eff = (userSubs(state)[i.id] && userSubs(state)[i.id].id) || (plan.autoSubs && plan.autoSubs[i.id] && plan.autoSubs[i.id].id) || i.id;
      const exp = expiryOf(eff); const d = daysBetween(today, exp);
      const used = state.consumed && state.consumed[eff] && state.consumed[eff] >= boughtDate(eff);
      if (d <= 1 && dateOfMeal >= today && !used) out.push({ id: eff, n: CAT_INDEX[eff].n, d });
    });
    return out;
  }
  function wasteSheet(risk, okAction, okData, label) {
    const names = risk.map(r => r.n.replace(/^Delhaize\s+/i, '')).join(' et ');
    const when = risk.some(r => r.d <= 0) ? 'aujourd\'hui' : 'demain';
    openSheet('<h2>⚠️ Attention au gaspillage</h2><div class="alert-red"><span style="font-size:var(--t-20)">🗑️</span><div><b>Ton ' + esc(names) + ' périme ' + when + '</b>Mange-le ce soir ou congèle-le avant de ' + esc(label) + ' !</div></div>' +
      '<div class="small mt">Astuce : viande et poisson crus se congèlent tels quels (sachet bien fermé, date dessus). Décongélation la veille au frigo.</div>' +
      '<button class="btn block mt" data-a="close">Garder ce plat</button><button class="btn gray block" data-a="' + okAction + '" ' + okData + ' data-force="1">Je congèle, ' + esc(label) + ' quand même</button>');
  }
  /* =====================================================================
   * V4.4 — MISE EN PLACE (ingrédients + état + ustensiles du kot), cochable
   * ===================================================================== */
  const MEP_STATE = {
    pdt: 'épluchées, coupées', 'pdt-nicola': 'épluchées, coupées', 'hv-s': 'surgelés : au congélateur jusqu\'à leur tour', 'haricot-pr': 'équeutés', 'brocoli-s': 'surgelé : au congélateur jusqu\'à son tour', 'brocoli-f': 'en petits bouquets',
    'epinard-s': 'surgelés : au congélateur jusqu\'à leur tour', 'pois-s': 'surgelés : au congélateur jusqu\'à leur tour', 'carotte-s': 'surgelées : au congélateur jusqu\'à leur tour', 'choufleur-s': 'surgelé',
    courgette: 'lavée, en dés de 1,5 cm', poivron: 'lavé, épépiné, en lanières', aubergine: 'lavée, en dés', oignon: 'épluché, émincé', tomcerise: 'lavées',
    'colin-s': 'surgelé (ne pas décongeler)', 'cabillaud-s': 'surgelé (ne pas décongeler)', 'cabillaud-s675': 'surgelé (ne pas décongeler)', 'pangasius-s': 'surgelé (ne pas décongeler)', 'crevettes-s': 'surgelées, à décongeler 3 min sous l\'eau froide',
    'poulet-filet': 'au frigo jusqu\'à la cuisson', 'poulet-aig': 'au frigo jusqu\'à la cuisson', 'poulet-cubes': 'au frigo jusqu\'à la cuisson', 'poulet-cuisse': 'au frigo jusqu\'à la cuisson', dinde: 'au frigo jusqu\'à la cuisson',
    sardines: 'égouttées (servies froides)', 'sardines-dlz': 'égouttées (servies froides)', maquereau: 'boîte ouverte (servi à température ambiante)', 'maquereau-nat': 'égoutté (servi froid)', 'thon-nat': 'égoutté (servi froid)',
    tofu: 'égoutté, pressé, en cubes', 'tofu-lam': 'en cubes', tempeh: 'en tranches', basmati: 'pesé, rincé 3 fois', jasmin: 'pesé, rincé', 'couscous-perle': 'pesé', spaghetti: 'pesées', pipe: 'pesées', 'penne-compl': 'pesées', polenta: 'pesée',
    'lent-corail': 'pesées, rincées', 'lent-rouges-bio': 'pesées, rincées', 'lent-vertes': 'pesées, rincées', 'fb-sl': 'pesé, au frigo', 'skyr-sl': 'pesé', 'lait-sl': 'mesuré', citron: 'coupé en deux', moutarde: 'pesée',
    oeufs6: 'au frigo', oeufs10: 'au frigo', oeufs12: 'au frigo', avoine: 'pesés', 'avoine-bio': 'pesés', 'framboise-s': 'surgelées', banane: 'épluchée', pomme: 'lavée', pulpe: 'boîte ouverte', 'tomates-cubes': 'boîte ouverte', 'huile-ev': 'à portée de main'
  };
  function mepHTML(meal, date, batch) {
    const tpl = meal.tpl; const rec = state.days[date]; const chk = (rec && rec.mep && rec.mep[meal.slot]) || {};
    const qty = batch ? (meal.cookTotals || {}) : {};
    const ing = meal.items.map((it, i) => {
      const k = 'i' + i;
      const q = it.role === 'S' ? (it.txt || '') : fmtQty(it.pr, qty[it.id] || it.g, { noCooked: true });
      const st = (tpl.mep && tpl.mep[it.id]) || MEP_STATE[it.id] || (it.label || '');
      return '<button class="mep-it ' + (chk[k] ? 'on' : '') + '" data-a="mep-chk" data-date="' + date + '" data-slot="' + meal.slot + '" data-k="' + k + '"><span class="box"></span><span><b>' + esc(q) + '</b> ' + esc(it.pr.n.replace(/^Delhaize\s+/i, '')) + (st ? ' <i>— ' + esc(st) + '</i>' : '') + '</span></button>';
    }).join('');
    const tools = (tpl.tools || []).map((t, i) => { const k = 't' + i; return '<button class="mep-it ' + (chk[k] ? 'on' : '') + '" data-a="mep-chk" data-date="' + date + '" data-slot="' + meal.slot + '" data-k="' + k + '"><span class="box"></span><span>' + esc(t) + '</span></button>'; }).join('');
    const n = meal.items.length + (tpl.tools || []).length, done = Object.keys(chk).filter(k => chk[k]).length;
    return '<div class="mep"><div class="mep-h">🧺 Mise en place (avant de commencer) <span>' + done + '/' + n + '</span></div>' +
      '<div class="mep-sub">Ingrédients prêts et leur état</div>' + ing +
      (tools ? '<div class="mep-sub">Ustensiles à sortir et laver · 2 taques électriques, bouilloire, pas de couvercle</div>' + tools : '') + '</div>';
  }
  function viewRepas() {
    const key = currentDayKey(); const today = todayISO();
    const day = plan.days.find(d => d.key === key);
    let h = header('Repas', 'Semaine du ' + esc(fmtDayDate(state.week.start)) + ' · ' + modeLabel());
    h += '<main>' + prepBanner() + weekBanner() + (weekStatus() === 'proposal' ? weekReadyBanner() : '<button class="btn sm tint wk-open-btn" data-a="wk-open">' + ic('calendar') + ' Ma semaine · ✓ validée</button>') + expiryAdviceHTML();
    h += '<div class="days">' + plan.days.map(d => '<button class="day ' + (d.key === key ? 'on ' : '') + (d.date === today ? 'today' : '') + '" data-a="day" data-k="' + d.key + '"><b>' + DAY_SHORT[d.key] + '</b><span class="n">' + parseDate(d.date).getDate() + '</span><span class="e">' + (TYPE_ICON[state.week.dayTypes[d.key]] || TYPE_ICON[d.type]) + '</span></button>').join('') + '</div>';
    const t = day.targets, st = day.slotTargets, m = day.mac;
    const di = plan.days.findIndex(d => d.key === key); const pk = plan.days[di - 1], nk = plan.days[di + 1]; // V5.5 (S-01) : flèches ‹ › pour changer de jour
    h += '<div class="card"><div class="day-nav">' + (pk ? '<button class="icon-btn" data-a="day" data-k="' + pk.key + '" aria-label="' + esc(DAY_NAMES[pk.key]) + '">' + ic('chevL') + '</button>' : '<span class="icon-sp"></span>') + '<h2>' + DAY_NAMES[key] + ' ' + esc(fmtDayDate(day.date)) + '</h2>' + (nk ? '<button class="icon-btn" data-a="day" data-k="' + nk.key + '" aria-label="' + esc(DAY_NAMES[nk.key]) + '">' + ic('chevR') + '</button>' : '<span class="icon-sp"></span>') + '</div>' +
      '<div class="seg mt">' + ['repos', 'muscu', 'marche', 'marche2'].map(ty => '<button class="' + ((state.week.dayTypes[key] || day.type) === ty ? 'on' : '') + '" data-a="dtype" data-k="' + key + '" data-t="' + ty + '">' + TYPE_ICON[ty] + '</button>').join('') + '</div>' +
      pbar('k', day.partial ? 'Calories planifiées' : 'Calories prévues', m.kcal, st.kcal, 'kcal') + (day.partial ? '<div class="xs muted tab">Cible du jour ' + fmtInt(t.kcal) + ' kcal, dont ' + fmtInt(m.kcal) + ' planifiés : le reste est libre (' + (day.key === 'ven' ? 'week-end dès vendredi midi' : 'avant ton retour au kot') + ').</div>' : '') +
      '<div class="macro-line"><span class="nw">Protéines <b>' + r0(m.p) + '</b>/' + r0(st.p) + ' g</span> · <span class="nw">Glucides <b>' + r0(m.c) + '</b> g</span> · <span class="nw">Lipides <b>' + r0(m.f) + '</b> g</span></div>';
    if (day.partial) h += '<div class="xs muted mt">' + (key === 'dim' ? 'Dimanche : seul le souper fait partie de ta semaine.' : 'Vendredi : déjeuner et dîner, puis week-end souple.') + '</div>';
    h += '<div class="row mt"><button class="btn sm gray grow" data-a="journal-open">' + ic('book') + ' Journal des repas</button></div>';
    h += '</div>';
    if (state.week.force && Object.keys(state.week.force).length) {
      h += '<div class="banner info"><span style="font-size:var(--t-20)">🥡</span><div class="grow small"><b>Restes à finir</b>' + Object.keys(state.week.force).map(k => DAY_NAMES[k] + ' soir : ' + Object.keys(state.week.force[k]).map(id => esc(pn(getProduct(id, state).n)) + ' ' + state.week.force[k][id] + ' g').join(', ')).join(' · ') + '</div><button class="btn sm gray" data-a="force-clear">Retirer</button></div>';
    }
    day.meals.forEach(meal => { h += mealCard(meal, day); });
    h += '<button class="btn tint block" data-a="leftovers">Finir mes restes</button>';
    return h + '</main>';
  }
  function swapWarnings() {
    const seq = state.week.dinners; const o = rotOpts(state);
    if (!dinnersPractical(seq, o)) return 'Fraîcheur ou variété moins optimale cette semaine : vérifie les dates (viande ou poisson frais un jour sans course, même féculent deux soirs de suite…).';
    return dinnersComposition(seq) ? '' : 'Cette semaine ne suit plus tout à fait la rotation (1 volaille, 1 volaille ou bœuf, 1 poisson blanc, 1 poisson gras ou crevettes, 1 végétarien, 2 express) : rien de grave.';
  }
  function viewCourses() {
    const v = state.ui.coursesView;
    let h = header('Courses', 'Delhaize · SuperPlus ' + spName(), '<button class="icon-btn" data-a="scan-open" aria-label="Scanner">' + ic('scan') + '</button>');
    h += '<main><div class="seg" data-swipe style="margin:4px 0 4px">' + [['liste', 'Semaine'], ['mois', 'Mois'], ['stock', 'Stock'], ['catalogue', 'Produits']].map(x => '<button class="' + (v === x[0] ? 'on' : '') + '" data-a="cview" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
    if (v === 'liste' || !v) h += weekStatus() === 'proposal' ? '<div class="banner info"><span style="font-size:var(--t-20)">📝</span><div class="grow small"><b>Liste provisoire</b>Elle suit ta semaine proposée. Valide ta semaine (au plus tard lundi 8 h) pour figer ta liste de lundi.</div><button class="btn sm" data-a="wk-open">Ma semaine</button></div>' : ''; // V5.4
    if (v === 'liste' || v === 'mois' || !v) { budEnsureEst(); h += budSelHTML('courses'); } // V5.8 (BU-01) : en haut de Plan → Courses
    h += v === 'catalogue' ? viewCatalogue() : v === 'stock' ? stockView() : v === 'mois' ? viewMois() : viewListe();
    return h + '</main>';
  }
  /* ---------- Mode cuisine ---------- */
  function cookHTML() {
    const ov = state.ui._overlay; const pd = planDayFor(ov.date); if (!pd) return '';
    const slot = ov.slot || 'din';
    const meal = pd.meals.find(m => m.slot === slot); if (!meal) return '';
    const reheat = slot === 'dej' && !!leftoverFor(ov.date, 'dej');
    const steps = mealSteps(meal, reheat ? 'reheat' : 'cook', ov.date); const bt = isBatch(ov.date, meal);
    const qty = bt ? (meal.cookTotals || {}) : Object.fromEntries(meal.items.map(i => [i.id, i.g || 0]));
    const doneSteps = ov.done || {};
    if (ov.view !== 'list') return cookStepsHTML(ov, meal, steps, qty, reheat, bt);
    let h = '<div class="full"><div class="full-top"><button class="icon-btn" data-a="ov-close" aria-label="Fermer">' + ic('x') + '</button><div class="ttl"><b>' + (reheat ? 'Réchauffer · ' : '') + esc(mealTitle(meal)) + '</b>' + awakeLabel() + '</div><button class="icon-btn" data-a="cook-view" data-v="steps" aria-label="Une étape par écran">' + ic('play') + '︎</button></div>';
    h += '<div class="timers" id="timers">' + timersHTML() + '</div>';
    h += '<div class="full-body"><div class="card"><div class="small muted">' + (reheat ? 'Ton reste de ce midi' : bt ? 'Quantités pour 2 portions (ce soir + demain midi)' : 'Ta portion (cuisinée de zéro)') + '</div><div class="ing">' +
      meal.items.filter(i => i.role !== 'S').map(it => '<button class="cell tap" data-a="prod" data-id="' + it.id + '" data-g="' + (it.g || 0) + '">' + thumb(it.id) + '' + qtyPair(esc(pn(it.pr.n)), fmtQty(it.pr, qty[it.id] || it.g, { noCooked: true }), 'n') + '</button>').join('') +
      (reheat ? '' : meal.items.filter(i => i.role === 'S').map(it => '<div class="cell">' + qtyPair(esc(pn(it.pr.n)), it.txt, 'n small') + '</div>').join('')) + '</div></div>';
    if (!reheat) h += '<div class="card">' + mepHTML(meal, ov.date, bt) + '</div>';
    let n = 0;
    h += '<div class="card">' + steps.map((st, i) => {
      if (st.indexOf('## ') === 0) return '<div class="cook-h">' + esc(st.slice(3)) + '</div>';
      n++;
      const m = /^Taque (\d)\s*—\s*/.exec(st);
      let txt = esc(m ? st.slice(m[0].length) : st);
      const label = (m ? 'Taque ' + m[1] + ' · ' : '') + 'étape ' + n;
      txt = txt.replace(/(\d+)(?:\s*[–-]\s*(\d+))?\s*min\b/g, (all, a) => '<button class="timer-chip" data-a="ctimer" data-sec="' + (+a * 60) + '" data-label="' + esc(label) + '">' + ic('timer') + ' ' + all + '</button>');
      txt = txt.replace(/\b(\d+)\s*s\b(?![a-zé])/g, (all, a) => '<button class="timer-chip" data-a="ctimer" data-sec="' + (+a) + '" data-label="' + esc(label) + '">' + ic('timer') + ' ' + all + '</button>');
      txt = txt.replace(/(feu [a-zé-]+ \(\d+ sur \d+\))/g, '<b class="heat">$1</b>');
      return '<div class="step-c ' + (doneSteps[i] ? 'done' : '') + '"><button class="num" data-a="cstep" data-i="' + i + '">' + (doneSteps[i] ? '✓' : n) + '</button><div class="txt">' + (m ? '<span class="taque t' + m[1] + '">Taque ' + m[1] + '</span><br>' : '') + txt + '</div></div>';
    }).join('') + '</div>';
    if (meal.tpl.tip && !reheat) h += '<div class="tip">💡 ' + esc(meal.tpl.tip) + '</div>';
    h += '<div class="xs muted mt">Une action par étape : touche le numéro quand c\'est fait. Touche un temps (⏱) pour lancer le minuteur. Taques électriques : elles mettent 2–3 min à chauffer et restent chaudes après extinction, d\'où les consignes « retire de la taque ».</div></div></div>';
    return h;
  }
  function viewPlan() {
    const v = state.ui.planView || 'repas';
    const html = v === 'courses' ? viewCourses() : v === 'sport' ? viewSport() : v === 'recettes' ? viewRecettes() : viewRepas();
    return withSeg(html, planSeg());
  }
  function microLine(e, g) {
    const x = e && e.x; if (!x || x.every(v => v == null)) return '<div class="xs muted">Sucres, fibres, sel : non mesurés pour cet aliment</div>';
    return '<div class="xs mt tab">Pour ' + fmtN(g, 0) + ' g : ' + x.map((v, i) => MX_LAB[i] + ' ' + (v == null ? 'non mesuré' : fmtN(v * g / 100, i === 3 ? 2 : 1) + ' g')).join(' · ') + (e.conf && e.conf.k === 'label' ? '' : ' <span class="cb est">estimé</span>') + '</div>';
  }
  function microDay(date) {
    const t = [0, 0, 0, 0]; let known = [false, false, false, false]; let missing = false;
    const add = (x, f) => { if (!x) { missing = true; return; } x.forEach((v, i) => { if (v == null) missing = true; else { t[i] += v * f; known[i] = true; } }); };
    const r = state.days[date]; if (!r) return null;
    (r.extras || []).forEach(x => add(x.x || null, 1));
    const pd = planDayFor(date);
    if (pd) pd.meals.forEach(m => {
      if (!r.eaten || !r.eaten[m.slot] || (r.skip && r.skip[m.slot])) return; const lg = r.log && r.log[m.slot]; const f = lg && lg.pct ? lg.pct / 100 : 1;
      m.items.forEach(it => { if (!it.pr || !(it.g > 0)) return; const n = fullNutrition(it.pr).rows; add([n.sugars, n.sat, n.fiber, n.salt], it.g / 100 * f); });
    });
    return known.some(Boolean) ? { t, known, missing } : null;
  }
  /* --- Copier --- */
  /* V5.5 (C-02) : copier un repas d'un autre jour en un geste, et garder tes repas habituels en favoris */
  function copyLines(date, slot) {
    const ry = state.days[date] || {}; const out = [];
    const lg = ry.log && ry.log[slot];
    if (lg && lg.kcal != null) out.push({ name: lg.name || SLOT_NAMES[slot], kcal: lg.kcal, p: lg.p || 0, c: lg.c || 0, f: lg.f || 0, conf: 'perso' });
    (ry.extras || []).filter(x => (x.slot || 'extra') === slot).forEach(x => out.push({ name: x.name, g: x.g, unit: x.unit, kcal: x.kcal, p: x.p || 0, c: x.c || 0, f: x.f || 0, conf: x.conf || 'est', key: x.key, x: x.x || null }));
    return out;
  }
  function openCopy5() {
    const P = plusCtx(); const back = state.ui._copyBack || 1; const y = addDays(P.date, -back);
    const meals = SLOTS5.map(s => ({ slot: s[0], name: s[1], lines: copyLines(y, s[0]) })).filter(m => m.lines.length);
    const habits = state.mealFavs || [];
    const dayChip = n => { const d = addDays(P.date, -n); return '<button class="chip ' + (n === back ? 'on' : '') + '" data-a="copy-back" data-v="' + n + '">' + (n === 1 ? 'Hier' : n === 2 ? 'Avant-hier' : esc(WD_NAMES[weekdayKey(d)].slice(0, 3) + ' ' + fmtDayDate(d))) + '</button>'; };
    openSheet('<button class="icon-btn sheet-close" data-a="plus-back" aria-label="Retour">' + ic('chevL') + '</button><h2>' + ic('copy') + ' Copier un repas</h2>' +
      '<div class="chips">' + [1, 2, 3, 4, 5, 6, 7].map(dayChip).join('') + '</div>' +
      (meals.length ? '<div class="group mt">' + meals.map(m => { const T = m.lines.reduce((a, x) => a + (x.kcal || 0), 0); const fav = habits.some(h => h.from === y + '|' + m.slot);
        return '<div class="cell"><div class="grow"><div class="t small">' + esc(m.name) + ' · ' + fmtInt(T) + ' kcal</div><div class="s">' + esc(m.lines.map(x => x.name).join(', ').slice(0, 90)) + '</div></div>' +
          '<button class="mini star-btn' + (fav ? ' on' : '') + '" data-a="habit-save" data-d="' + y + '" data-slot="' + m.slot + '" aria-pressed="' + fav + '" aria-label="' + (fav ? 'Retirer de mes repas habituels' : 'Garder comme repas habituel') + '">' + ic('star', fav ? 'fill' : '') + '</button><button class="btn sm" data-a="copy-now" data-d="' + y + '" data-slot="' + m.slot + '">Copier</button></div>'; }).join('') + '</div>'
        : '<div class="card center mt small">Rien de noté ce jour-là.</div>') +
      '<div class="xs muted mt">« Copier » ajoute tout de suite le repas à ' + (P.date === todayISO() ? 'aujourd\'hui' : esc(fmtDayDate(P.date))) + ', au même moment de la journée (Annuler pendant 5 s). L\'étoile le garde dans tes repas habituels.</div>', 'copy5');
  }
  function copyNow(date, slot, toSlot) {
    const lines = copyLines(date, slot); if (!lines.length) return;
    state.ui._cart = []; lines.forEach(x => addToCart(Object.assign({}, x, { conf: FOOD5.CONF[x.conf] || FOOD5.CONF.est, copySlot: toSlot || slot })));
    commitCart(true);
  }
  function habitsHTML() {
    const H = state.mealFavs || []; if (!H.length) return '';
    return '<div class="sec-title"><b>Mes repas habituels</b><span>1 tap</span></div><div class="chips">' + H.map((h, i) => '<button class="chip" data-a="habit-add" data-i="' + i + '">' + ic('star') + ' ' + esc(h.name) + ' · ' + fmtInt(h.kcal) + '</button>').join('') + '<button class="chip" data-a="habit-manage" aria-label="Gérer mes repas habituels">' + ic('edit') + '</button></div>';
  }
  /* --- Recette maison (au poids cuit) --- */
  function openRecipe5() {
    const R = state.myRecipes || [];
    openSheet('<button class="icon-btn sheet-close" data-a="plus-back">' + ic('chevL') + '</button><h2>🍲 Recette maison</h2><div class="small muted">Pèse ce que tu mets dans ton assiette : les macros sont calculées à partir du poids total cuit de la casserole.</div>' +
      (R.length ? '<div class="group mt">' + R.map(r => '<div class="cell"><div class="grow"><div class="t small">' + esc(r.name) + '</div><div class="s">' + fmtInt(r.mac.kcal / r.cookedG * 100) + ' kcal /100 g cuits · ' + r.cookedG + ' g au total</div></div><input type="number" inputmode="numeric" style="max-width:80px" placeholder="g" id="r5-g-' + r.id + '" value="' + (r.portionG || '') + '"><button class="btn sm" data-a="r5-add" data-id="' + r.id + '">' + ic('plus') + '</button></div>').join('') + '</div>' : '') +
      '<button class="btn block mt" data-a="rb-open">' + ic('plus') + ' Créer une recette (peser la casserole)</button>' + cartHTML(), 'recipe5');
  }
  function recipeMetrics(tpl) {
    if (!_rmMemo || _rmMemo.plan !== plan) _rmMemo = { plan, m: {} };
    if (_rmMemo.m[tpl.id]) return _rmMemo.m[tpl.id];
    const tg = dayTargets(state, 'repos');
    let res = null; try { res = solveMeal(tpl, { p: tg.p * 0.30, c: tg.c * 0.30, fatScale: 1 }, state); } catch (e) { res = null; }
    const mac = res ? res.mac : { kcal: 0, p: 0, c: 0, f: 0 };
    let cost = 0, est = false;
    (res ? res.items : []).forEach(it => { if (it.role === 'S' || !it.pr || !(it.pr.pk > 0) || !(it.pr.pr > 0)) return; cost += (it.g || 0) / it.pr.pk * it.pr.pr; if (it.pr.st === 'e') est = true; });
    const m = { mac, cost, est, costP30: mac.p > 0 ? cost / mac.p * 30 : null, time: tplMinutes(tpl) || 20, tools: tpl.tools || [], batch: !!tpl.reheat, items: res ? res.items : [] };
    return (_rmMemo.m[tpl.id] = m);
  }
  function userExcluded(tpl) { return !dishActive(tpl); }
 // V5.4 : aliment décoché sans équivalent, ou plat en pause / décoché
  function viewRecettes() {
    const F = state.ui.rf = state.ui.rf || {};
    let h = header('Recettes', DINNERS.length + ' soupers pensés pour le kot · 2 taques électriques, sans couvercle');
    h += '<main>';
    const mode = state.ui.rcMode || 'liste'; // V5.4 : Fonction 2 « Mes plats »
    h += '<div class="seg rc-seg">' + [['liste', '📖 Recettes'], ['plats', '✓ Mes plats']].map(x => '<button class="' + (mode === x[0] ? 'on' : '') + '" data-a="rc-mode" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
    if (mode === 'plats') return h + viewMesPlats() + '</main>';
    h += '<button class="card slim-row compose-row" data-a="compose-open">' + ic('plate') + '<div class="grow"><div class="t">Compose ton souper</div><div class="s">une protéine + un légume + un féculent, quantités calculées</div></div>' + ic('chevR') + '</button>'; // V5.5 (R-02)
    const chip = (k, v, lab) => '<button class="chip ' + (F[k] === v ? 'on' : '') + '" data-a="rc-filter" data-k="' + k + '" data-v="' + v + '">' + lab + '</button>';
    h += '<div class="chips">' + chip('frigo', 1, '🧊 Avec ce que j\'ai') + chip('pot', 1, '🍲 1 casserole') + chip('t', 20, '⚡ Express (≤ 20 min)') + chip('t', 30, '⏱ ≤ 30 min') + chip('p', 30, '💪 ≥ 30 g prot.') + chip('p', 40, '💪 ≥ 40 g') + chip('k', 500, '🔥 ≤ 500 kcal') + chip('k', 650, '🔥 ≤ 650 kcal') + chip('sort', 1, '💶 Trier par prix') /* V5.2 (N3-06) */ + chip('b', 2, '💶 ≤ 2 €') + chip('b', 3, '💶 ≤ 3 €') + chip('batch', 1, '🥡 Batch ×2') + '</div>' +
      '';
    const inv = Object.keys(state.inventory).filter(id => state.inventory[id].g > 0 && CAT_INDEX[id] && !CAT_INDEX[id].stock);
    let list = DINNERS.filter(t => !userExcluded(t)).map(t => ({ t, m: recipeMetrics(t) }));
    if (F.t) list = list.filter(x => x.m.time <= F.t);
    if (F.p) list = list.filter(x => x.m.mac.p >= F.p);
    if (F.k) list = list.filter(x => x.m.mac.kcal <= F.k);
    if (F.b) list = list.filter(x => x.m.cost <= F.b);
    if (F.batch) list = list.filter(x => x.m.batch);
    if (F.pot) list = list.filter(x => toolIcons(x.m.tools).pots <= 1);
    let score = {};
    if (F.frigo) { rankDinnersForLeftovers(inv).forEach(r => { score[r.tpl.id] = r.score; }); list = list.filter(x => score[x.t.id] > 0).sort((a, b) => score[b.t.id] - score[a.t.id]); }
    else if (F.sort) list.sort((a, b) => (a.m.cost || 99) - (b.m.cost || 99));
    else list.sort((a, b) => (a.m.costP30 || 99) - (b.m.costP30 || 99));
    const excl = DINNERS.filter(userExcluded).length;
    h += '<div class="xs muted row"><span class="grow">' + list.length + ' recette' + (list.length > 1 ? 's' : '') + (F.frigo ? ' · triées par ce qu\'il te reste au frigo' : F.sort ? ' · triées par prix de la portion' : ' · triées par coût pour 30 g de protéines') + (excl ? ' · ' + excl + ' masquée' + (excl > 1 ? 's' : '') + ' (tes exclusions)' : '') + '</span>' + infoBtn('Recettes', 'Toutes les recettes se font sans couvercle (une assiette plate posée dessus) sur 2 taques électriques. Les macros sont estimées tant que tu n\'as pas scanné l\'étiquette des produits. Les plats « se double » se cuisent en 2 portions : la 2e est ton dîner du lendemain, 1 jour au frigo en boîte fermée.') + '</div>';
    if (F.frigo && !inv.length) h += '<div class="card small muted">Ton stock est vide : ajoute ce qu\'il te reste dans Courses → Stock.</div>';
    // V5.5 (UX-06) : liste compacte — photo, nom, « 15 min · 480 kcal · 38 g prot » ; les boutons sont dans la fiche
    h += '<div class="group rlist">';
    list.forEach(({ t, m }) => {
      const di = state.week.dinners.indexOf(t.id); const ph = PHOTO_URLS['rec-' + t.id];
      h += '<button class="cell tap rrow" data-a="rc-view" data-id="' + t.id + '"><span class="rthumb">' + (ph ? '<img src="' + ph + '" alt="">' : ic('pot')) + '</span><div class="grow"><div class="t">' + esc(t.n) + '</div><div class="s">' + m.time + ' min · ' + fmtInt(m.mac.kcal) + ' kcal · ' + r0(m.mac.p) + ' g prot' + (di >= 0 ? ' · au menu ' + esc(DAY_NAMES[DAY_KEYS[di]].toLowerCase()) : '') + '</div></div>' + ic('chevR', 'chev') + '</button>';
    });
    h += '</div>';
    const R = state.myRecipes || [];
    h += '<div class="sec-title"><b>Mes recettes</b><span>pesées à la casserole</span></div>' + (R.length ? '<div class="group">' + R.map(r => '<div class="cell"><div class="grow"><div class="t small">' + esc(r.name) + '</div><div class="s">' + fmtInt(r.mac.kcal / r.cookedG * 100) + ' kcal · P ' + fmtN(r.mac.p / r.cookedG * 100, 1) + ' g /100 g cuits · portion ' + (r.portionG || '?') + ' g</div></div><button class="mini" data-a="myrec-del" data-id="' + r.id + '" aria-label="Supprimer">' + ic('x') + '</button></div>').join('') + '</div>' : '<div class="card small muted">Aucune pour l\'instant.</div>') +
      '<button class="btn tint block mt" data-a="rb-open">' + ic('plus') + ' Créer une recette (peser la casserole)</button><div class="xs muted mt">Importer depuis un site : copie la liste des ingrédients dans Safari et colle-la dans « Créer une recette » ; l\'app la reconnaît ligne par ligne.</div>';
    return h + '</main>';
  }
  /* ustensiles en petites icônes (au lieu d'un paragraphe) */
  function toolIcons(tools) {
    const T = (tools || []).join(' | ').toLowerCase();
    const pots = (T.match(/casserole/g) || []).length; const pan = /poêl/.test(T); const kettle = /bouilloire/.test(T); const plate = /assiette plate/.test(T);
    const parts = []; if (pots) parts.push('🍲' + (pots > 1 ? '×' + pots : '')); if (pan) parts.push('🍳'); if (kettle) parts.push('☕ bouilloire'); if (plate) parts.push('🍽 assiette');
    return { pots: pots + (pan ? 0 : 0), html: '<span title="' + esc((tools || []).join(', ')) + '">' + (parts.join(' ') || '🍲') + '</span>' };
  }
  function openRecipeView(id) {
    const t = DINNERS.find(d => d.id === id); if (!t) return; const m = recipeMetrics(t); const ph = PHOTO_URLS['rec-' + id];
    const portion = Object.fromEntries(m.items.map(i => [i.id, i.g || 0]));
    let steps = []; try { steps = servingOnly(fillSteps(batchSteps(t.steps, false), portion, portion, state, { part: '' })); } catch (e) { steps = t.steps; }
    let n = 0;
    const ti = toolIcons(m.tools);
    openSheet('<button class="icon-btn sheet-close" data-a="close" aria-label="Fermer">' + ic('x') + '</button><h2>' + esc(t.n) + '</h2><div class="small muted">' + (t.express ? 'Express · ' : '') + m.time + ' min · ' + ti.html + ' · grand débutant' + (m.batch ? ' · se double' : '') + '</div>' +
      '<div class="stat4 mt"><div><b class="num">' + fmtInt(m.mac.kcal) + '</b><span>kcal</span></div><div><b class="num">' + r0(m.mac.p) + ' g</b><span>protéines</span></div><div><b class="num">' + (m.est ? '≈ ' : '') + euro(m.cost) + '</b><span>la portion</span></div><div><b class="num">' + (m.costP30 != null ? euro(m.costP30) : '—') + '</b><span>/ 30 g prot.</span></div></div>' +
      '<button class="btn orange block mt" data-a="rc-menu" data-id="' + id + '">' + ic('calendar') + ' Mettre au menu</button>' +
      (ph ? '<img class="rphoto mt" src="' + ph + '" alt="Ta photo du résultat">' : '') +
      '<label class="btn sm tint block mt" style="position:relative">📷 ' + (ph ? 'Changer ma photo du résultat' : 'Ajouter ma photo du résultat (pour savoir à quoi ça doit ressembler)') + '<input type="file" accept="image/*" data-c="recphoto" data-id="' + id + '" style="position:absolute;inset:0;opacity:0"></label>' +
      '<div class="xs muted mt">Ustensiles : ' + esc((m.tools || []).join(', ')) + '</div>' +
      '<div class="sec-title"><b>Ingrédients</b></div><div class="group">' + m.items.map(it => '<div class="cell ing">' + qtyPair(esc(it.pr ? ingName(it.pr) : it.id), it.role === 'S' ? (it.txt || '') : fmtQty(it.pr, it.g, { noCooked: true }), 'n') + '</div>').join('') + '</div>' +
      '<div class="sec-title"><b>Étapes</b></div><div class="card">' + steps.map(st => st.indexOf('## ') === 0 ? '<div class="cook-h">' + esc(st.slice(3)) + '</div>' : '<div class="step-c"><span class="num">' + (++n) + '</span><div class="txt">' + esc(st) + '</div></div>').join('') + '</div>' +
      '<div class="xs muted">Conservation : ' + (m.batch ? '1 jour au frigo en boîte fermée' : 'à manger tout de suite') + ' · macros ' + (m.items.every(it => it.role === 'S' || !it.pr || it.pr.ms === 'label') ? 'd\'étiquette' : 'estimées') + '</div>');
  }
  function openRecipeMenu(id) {
    const t = DINNERS.find(d => d.id === id); const ti = Math.max(0, daysBetween(state.week.start, todayISO()));
    const left = DAY_KEYS.slice(0, 5).filter((k, i) => i >= ti && !(i === ti && state.days[todayISO()] && state.days[todayISO()].eaten && state.days[todayISO()].eaten.din)).length;
    openSheet('<h2>Mettre « ' + esc(t.n.split(',')[0]) + ' » au menu</h2><div class="small muted">' + (left ? 'Le dîner du lendemain (la 2e portion) suit automatiquement. Les courses se recalculent.' : 'Plus de souper à planifier cette semaine.') + '</div><div class="lp-list mt">' +
      '<button class="lp-it" data-a="rc-fav" data-id="' + id + '"><span class="lp-ic">' + (state.favs[id] ? '★' : '☆') + '</span><span class="grow"><b>' + (state.favs[id] ? 'Privilégiée dans les prochains plannings' : 'Privilégier dans les prochains plannings') + '</b><small>elle reviendra en priorité dans les prochaines semaines</small></span></button>' +
      DAY_KEYS.slice(0, 5).map((k, i) => i < ti || state.week.dinners[i] === id ? '' : (state.week.dinners.indexOf(id) >= 0 ? '<button class="lp-it" data-a="swap-do" data-k="' + k + '" data-j="' + state.week.dinners.indexOf(id) + '">' : '<button class="lp-it" data-a="swap-tpl" data-k="' + k + '" data-id="' + id + '">') + '<span class="grow"><b>Souper de ' + esc(DAY_NAMES[k].toLowerCase()) + '</b><small>remplace : ' + esc((DINNERS.find(d => d.id === state.week.dinners[i]) || {}).n || '') + (state.week.locked && state.week.locked[k] ? ' · 🔒 verrouillé' : '') + '</small></span><span class="chev">›</span></button>').join('') + '</div><button class="btn gray block mt" data-a="close">Annuler</button>');
  }
  /* Régénérer un seul souper / verrouiller */
  function regenDinner(key) {
    const i = DAY_KEYS.indexOf(key); const cur = state.week.dinners.slice();
    const c = DINNERS.filter(d => cur.indexOf(d.id) < 0 && !userExcluded(d)).map(d => d.id);
    for (let k = c.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [c[k], c[j]] = [c[j], c[k]]; }
    const o = rotOpts(state);
    for (const id of c) { const seq = cur.slice(); seq[i] = id; if (dinnersValid(seq, o)) return id; } // V5.3 : d'abord dans la rotation
    for (const id of c) { const seq = cur.slice(); seq[i] = id; if (dinnersPractical(seq, o)) return id; } // sinon : faisable (frais, féculent, riz)
    return c[0] || null;
  }
  /* =====================================================================
   * V5.0 — CRÉER UNE RECETTE EN PESANT LA CASSEROLE
   * ===================================================================== */
  function rbState() { return state.ui._rb = state.ui._rb || { name: '', lines: [], cookedG: '', portions: 2, text: '' }; }
  function rbTotals(R) { return R.lines.reduce((t, l) => ({ kcal: t.kcal + l.m[0] * l.g / 100, p: t.p + l.m[1] * l.g / 100, c: t.c + l.m[2] * l.g / 100, f: t.f + l.m[3] * l.g / 100 }), { kcal: 0, p: 0, c: 0, f: 0 }); }
  function rbLine(e, g) { const raw = e.state === 'cuit' && e.twin ? foodIndex().find(x => x.key === e.twin) || e : e; return { key: raw.key, n: raw.n, g: Math.round(g), m: raw.m.map(v => Math.round(v * 10) / 10) }; }
  function openRecipeBuilder() {
    const R = rbState(); const T = rbTotals(R); const ck = +R.cookedG || 0; const pz = +R.portions || 1;
    openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>🍲 Nouvelle recette</h2>' +
      '<label class="f"><span>Nom</span><input type="text" data-c="rb-name" value="' + esc(R.name) + '" placeholder="ex. Chili de lentilles"></label>' +
      '<div class="sec-title"><b>Ingrédients (pesés crus)</b><span>' + R.lines.length + '</span></div><div class="group">' + (R.lines.length ? R.lines.map((l, i) => '<div class="cell"><span class="grow small">' + esc(l.n) + '</span><input type="number" inputmode="decimal" style="max-width:80px" value="' + l.g + '" data-c="rb-g" data-i="' + i + '"><span class="small muted">g</span><button class="mini" data-a="rb-del" data-i="' + i + '" aria-label="Retirer">' + ic('x') + '</button></div>').join('') : '<div class="cell small muted">Ajoute des ingrédients ci-dessous.</div>') + '</div>' +
      '<input type="search" class="mt" id="rb-q" data-c="rb-q" placeholder="＋ Ajouter un ingrédient (poulet, riz…)" autocomplete="off"><div class="group" id="rb-res"></div>' +
      '<details class="more mt"><summary>📋 Coller une liste (site, dictée)</summary><textarea id="rb-text" rows="4" placeholder="200 g de poulet&#10;80 g de riz cru&#10;1 c. à soupe d\'huile">' + esc(R.text || '') + '</textarea><button class="btn sm block" data-a="rb-parse">Reconnaître les ingrédients</button></details>' +
      '<div class="sec-title"><b>Après cuisson</b></div><div class="card"><div class="small">1. Pèse ta casserole <b>vide</b> avant de commencer et note le poids.<br>2. À la fin, pèse-la <b>pleine</b> : la différence = poids total cuit.</div>' +
      '<div class="grid2 mt"><label class="f"><span>Poids total cuit (g)</span><input type="number" inputmode="numeric" data-c="rb-cooked" value="' + esc(R.cookedG) + '"></label><label class="f"><span>Nombre de portions</span><input type="number" inputmode="numeric" data-c="rb-portions" value="' + esc(R.portions) + '"></label></div></div>' +
      '<div class="stat4"><div><b>' + fmtInt(T.kcal) + '</b><span>kcal au total</span></div><div><b>' + r0(T.p) + ' g</b><span>prot. au total</span></div><div><b>' + fmtInt(T.kcal / pz) + '</b><span>kcal / portion</span></div><div><b>' + (ck ? fmtInt(T.kcal / ck * 100) : '—') + '</b><span>kcal / 100 g cuits</span></div></div>' +
      '<button class="btn orange block mt" data-a="rb-save" ' + (R.lines.length && ck > 0 ? '' : 'disabled') + '>Enregistrer la recette</button>', 'rb');
  }
  /* =====================================================================
   * V5.0 — MODE CUISINE DÉBUTANT : une étape par écran, minuteurs, voix, « Un souci ? »
   * ===================================================================== */
  function stepTxt(st, label) {
    let txt = esc(st);
    txt = txt.replace(/(\d+)(?:\s*[–-]\s*(\d+))?\s*min\b/g, (all, a) => '<button class="timer-chip" data-a="ctimer" data-sec="' + (+a * 60) + '" data-label="' + esc(label) + '">' + ic('timer') + ' ' + all + '</button>');
    txt = txt.replace(/\b(\d+)\s*s\b(?![a-zé])/g, (all, a) => '<button class="timer-chip" data-a="ctimer" data-sec="' + (+a) + '" data-label="' + esc(label) + '">' + ic('timer') + ' ' + all + '</button>');
    return txt.replace(/(feu [a-zé-]+ \(\d+ sur \d+\))/g, '<b class="heat">$1</b>');
  }
  function cookStepsHTML(ov, meal, steps, qty, reheat, bt) {
    const idx = []; const secOf = {}; let sec = '';
    steps.forEach((st, i) => { if (st.indexOf('## ') === 0) { sec = st.slice(3); return; } idx.push(i); secOf[i] = sec; });
    const N = idx.length; let k = ov.k == null ? (reheat ? 1 : 0) : ov.k; k = Math.max(0, Math.min(N + 1, k)); ov.k = k;
    let h = '<div class="full cookv5' + (state.ui.cookDark ? ' cookdark' : '') + '"><div class="full-top"><button class="icon-btn" data-a="ov-close" aria-label="Fermer">' + ic('x') + '</button><div class="ttl"><b>' + (reheat ? 'Réchauffer · ' : '') + esc(mealTitle(meal)) + '</b>' + awakeLabel() + '</div>' +
      '<button class="icon-btn" data-a="cook-dark" aria-label="Contraste élevé">' + ic('moon') + '</button><button class="icon-btn" data-a="cook-view" data-v="list" aria-label="Toutes les étapes">' + ic('list') + '</button></div>';
    h += '<div class="timers" id="timers">' + timersHTML() + '</div><div class="cprog" aria-hidden="true"><i style="width:' + Math.round(k / (N + 1) * 100) + '%"></i></div><div class="full-body cstep-body">';
    if (k === 0) {
      h += '<div class="cs-kick">Avant d\'allumer les taques</div><div class="card"><div class="small muted">' + (bt ? 'Quantités pour 2 portions (ce soir + demain midi)' : 'Ta portion') + '</div><div class="ing">' +
        meal.items.filter(i => i.role !== 'S').map(it => '<div class="cell">' + thumb(it.id) + '' + qtyPair(esc(pn(it.pr.n)), fmtQty(it.pr, qty[it.id] || it.g, { noCooked: true }), 'n') + '</div>').join('') +
        meal.items.filter(i => i.role === 'S').map(it => '<div class="cell">' + qtyPair(esc(pn(it.pr.n)), it.txt, 'n small') + '</div>').join('') + '</div></div>' +
        '<div class="card">' + mepHTML(meal, ov.date, bt) + '</div>';
    } else if (k <= N) {
      const i = idx[k - 1]; const st = steps[i]; const m = /^Taque (\d)\s*—\s*/.exec(st); const body = m ? st.slice(m[0].length) : st;
      h += '<div class="cs-kick">' + esc(secOf[i] || '') + ' · étape ' + k + ' / ' + N + '</div>' + (m ? '<span class="taque t' + m[1] + '">Taque ' + m[1] + '</span>' : '') +
        '<div class="cs-big">' + stepTxt(body, (m ? 'Taque ' + m[1] + ' · ' : '') + 'étape ' + k) + '</div>';
      if (/allume/i.test(body) && m) h += '<div class="tip small">🔥 Taque électrique : compte 2 à 3 min avant qu\'elle soit vraiment chaude. Elle reste chaude après extinction.</div>';
      if (/assiette plate|couvercle/i.test(body)) h += '<div class="tip small">🍽 Pas de couvercle au kot : une grande assiette plate posée dessus fait le même travail. Attrape-la avec un torchon, elle chauffe.</div>';
      if (k < N) { const nx = steps[idx[k]]; h += '<div class="cs-next"><span class="xs muted">Ensuite</span><div class="small">' + esc(nx.replace(/^Taque (\d)\s*—\s*/, 'Taque $1 : ').slice(0, 120)) + (nx.length > 120 ? '…' : '') + '</div></div>'; }
    } else {
      const rph = PHOTO_URLS['rec-' + meal.tpl.id];
      h += '<div class="cs-end">' + (rph ? '<img class="rphoto" src="' + rph + '" alt="Ta photo de ce plat">' : '<div style="font-size:var(--t-34)">🍽</div>') + '<div class="cs-big center">C\'est prêt.<br>Bon appétit !</div><button class="btn orange block mt2" data-a="cs-eaten" data-date="' + ov.date + '" data-slot="' + (ov.slot || 'din') + '">' + ic('check') + ' Mangé : enregistrer ce repas</button><div class="xs muted center mt">Pense à éteindre les 2 taques et à mettre la 2e portion au frigo dans l\'heure.</div></div>';
    }
    h += '</div><div class="cs-nav"><button class="btn gray" data-a="cs-go" data-d="-1" ' + (k ? '' : 'disabled') + ' aria-label="Étape précédente">' + ic('chevL') + '</button><button class="btn tint" data-a="cs-fail">Un souci ?</button>' +
      ((window.SpeechRecognition || window.webkitSpeechRecognition) ? '<button class="btn ' + (VOICE.on ? 'orange' : 'tint') + '" data-a="cs-voice" aria-label="Commande vocale">' + ic('mic') + '</button>' : '') +
      (k <= N ? '<button class="btn orange grow" data-a="cs-go" data-d="1">' + (k === 0 ? 'C\'est prêt, on commence ›' : k < N ? 'Suivant ›' : 'Terminer ✓') + '</button>' : '') + '</div></div>';
    return h;
  }
  function csGo(d) {
    const ov = state.ui._overlay; if (!ov || ov.type !== 'cook') return;
    const pd = planDayFor(ov.date); const meal = pd && pd.meals.find(m => m.slot === (ov.slot || 'din')); if (!meal) return;
    const reheat = (ov.slot || 'din') === 'dej' && !!leftoverFor(ov.date, 'dej');
    const steps = mealSteps(meal, reheat ? 'reheat' : 'cook', ov.date);
    const idx = steps.map((s, i) => s.indexOf('## ') === 0 ? -1 : i).filter(i => i >= 0);
    const k = ov.k || 0;
    if (d > 0 && k >= 1 && k <= idx.length) { ov.done = ov.done || {}; ov.done[idx[k - 1]] = true; }
    ov.k = Math.max(0, Math.min(idx.length + 1, k + d)); ov.keepScroll = false;
    save(); renderOverlay(); Haptic.tap();
  }
  const VOICE = { rec: null, on: false };
  function voiceStop() { VOICE.on = false; try { VOICE.rec && VOICE.rec.stop(); } catch (e) { } VOICE.rec = null; }
  function voiceToggle() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast('Commande vocale indisponible ici'); return; }
    if (VOICE.on) { voiceStop(); renderOverlay(); return; }
    const r = new SR(); r.lang = 'fr-FR'; r.continuous = true; r.interimResults = false;
    r.onresult = e => {
      const t = e.results[e.results.length - 1][0].transcript.toLowerCase();
      if (/suivant|suivante|c'est fait|ok/.test(t)) csGo(1);
      else if (/précédent|retour|avant/.test(t)) csGo(-1);
      else if (/minuteur|chrono|timer/.test(t)) { const b = document.querySelector('.cstep-body .timer-chip'); if (b) b.click(); }
      else if (/rat[ée]|problème|aide/.test(t)) openFail();
    };
    r.onend = () => { if (VOICE.on) { try { r.start(); } catch (e) { VOICE.on = false; } } };
    r.onerror = ev => { if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') { VOICE.on = false; toast('Micro refusé'); renderOverlay(); } };
    VOICE.rec = r; VOICE.on = true;
    try { r.start(); toast('🎙 Dis « suivant », « précédent » ou « minuteur »'); } catch (e) { VOICE.on = false; }
    renderOverlay();
  }
  const FAILS = [
    ['🍚 Le riz ou les pâtes sont encore durs', 'Ajoute un fond d\'eau bouillante de la bouilloire et laisse 3 à 4 min de plus à feu moyen. Goûte un grain : plus de cœur dur = prêt.'],
    ['🍚 Le riz colle', 'Rince-le 10 s à l\'eau chaude dans la passoire et secoue. La prochaine fois : rince 3 fois avant la cuisson et compte beaucoup d\'eau.'],
    ['🥛 La sauce au fromage blanc a tourné (grumeaux)', 'Retire du feu, ajoute 1 c. à soupe d\'eau chaude et remue fort 30 s. Le goût reste bon. La prochaine fois : toujours hors du feu, après 1 min d\'attente.'],
    ['🍗 Le poulet est encore rose au centre', 'Recoupe les plus gros morceaux en deux et remets 2 à 3 min sur le feu, en remuant. Vérifie à nouveau : jus clair, plus de rose.'],
    ['🐟 Le poisson s\'émiette ou colle', 'Normal avec un filet surgelé : sers-le en morceaux, c\'est aussi bon. La prochaine fois, n\'y touche pas pendant les 3 premières minutes.'],
    ['🥔 Les pommes de terre sont encore dures', 'Coupe-les en plus petits morceaux et laisse 5 min de plus. Un couteau doit s\'enfoncer sans résistance.'],
    ['🔥 Ça a brûlé au fond', 'Ne gratte surtout pas. Verse le dessus (ce qui n\'a pas brûlé) dans l\'assiette. Mets de l\'eau chaude dans la casserole, elle se nettoiera mieux après.'],
    ['🧂 C\'est trop salé', 'Ajoute du fromage blanc ou du skyr nature, un filet de citron, ou plus de légumes sans sel. Ne rajoute pas de sel aux autres éléments.'],
    ['🥶 Les légumes surgelés sont encore froids', '2 min de plus dans l\'eau bouillante ou au poêlon, en remuant.'],
    ['⏳ La taque ne chauffe pas assez', 'Les taques électriques mettent 2 à 3 min à chauffer. Monte d\'un cran et attends avant d\'ajouter les aliments.']
  ];
  function openFail() {
    const ov = state.ui._overlay || {};
    openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>Un souci ? Pas de panique</h2><div class="small muted">Touche ce qui se passe :</div>' +
      FAILS.map(f => '<details class="more card"><summary><b>' + esc(f[0]) + '</b></summary><div class="small mt">' + esc(f[1]) + '</div></details>').join('') +
      (ov.date ? '<button class="btn gray block mt" data-a="meal-skip" data-date="' + ov.date + '" data-slot="' + (ov.slot || 'din') + '">Immangeable : je mange autre chose</button>' : '') + '<button class="btn block" data-a="close">Retour à la recette</button>');
  }
  /* =====================================================================
   * V5.0 — COURSES : budget, partage, articles libres, comparateur protéines, péremptions
   * ===================================================================== */
  function coursesExtrasHTML(buy, cost, done, store) {
    const pf = state.profile; const tot = buy.reduce((s, r) => s + cost(r), 0); const inCart = done.reduce((s, r) => s + cost(r), 0);
    const man = state.week.manual = state.week.manual || [];
    let h = '';
    if (store) h += '<div class="card live-spend"><div class="row"><span class="grow small">🧺 Déjà dans le panier</span><b class="tab">' + euro(inCart) + '</b><span class="small muted">&nbsp;/ ' + euro(tot) + '</span></div><div class="xs muted">Vue magasin : case, nom, quantité. Appui long sur un article : pas en rayon, déjà en stock, lien Delhaize, fiche.</div></div>';
    h += budTicketHTML(); // V5.8 (BU-02, BU-07, BU-08)
    if (false) {
      const pct = Math.min(100, tot / pf.budgetWeek * 100);
      h += '<div class="card"><div class="row"><span class="grow small">Budget de la semaine</span><b class="tab">' + euro(tot) + '</b><span class="small muted">&nbsp;/ ' + euro(pf.budgetWeek) + '</span></div><div class="pbar5"><i style="width:' + pct + '%"></i></div><div class="xs muted mt">' + (tot <= pf.budgetWeek ? 'Il reste ' + euro(pf.budgetWeek - tot) + '.' : 'Au-dessus de ' + euro(tot - pf.budgetWeek) + ' : le comparateur protéines montre les sources les moins chères.') + '</div></div>';
    }
    h += '<div class="row wrap"><button class="btn sm tint grow" data-a="shop-share">' + ic('share') + ' Partager la liste</button><button class="btn sm tint grow" data-a="prot-cmp">Comparateur protéines</button></div>';
    h += '<div class="sec-title"><b>Articles libres</b><span>' + man.filter(x => !x.done).length + '</span></div><div class="group">' + man.map((x, i) => '<div class="item' + (x.done ? ' checked' : '') + '" data-a="man-chk" data-i="' + i + '"><span class="box"></span><div class="main"><div class="name">' + esc(x.n) + '</div></div><div class="side"><button class="mini" data-a="man-del" data-i="' + i + '" aria-label="Supprimer">' + ic('x') + '</button></div></div>').join('') +
      '<div class="cell"><input type="text" id="man-n" class="grow" placeholder="Ex. éponges" enterkeyhint="done"><button class="btn sm" data-a="man-add">' + ic('plus') + '</button></div></div>';
    return h;
  }
  function shopShareText() {
    const cfg = shopCfg(); const SP = shopPlan(); const k = cfg.split ? cfg.course : 1;
    const qty = r => (cfg.split ? (k === 1 ? r.p1 : r.p2) : r.l.packs);
    const buy = SP.rows.filter(r => !r.l.covered && !r.l.have && qty(r) > 0);
    let t = '🛒 Courses ' + (cfg.split ? '(course ' + k + ')' : 'de la semaine') + ' — Delhaize\n';
    state.aisleOrder.forEach(rid => {
      const L = buy.filter(r => r.pr.r === rid); if (!L.length) return;
      t += '\n' + ((RAYONS.find(r => r.id === rid) || {}).n || rid) + '\n' + L.map(r => '☐ ' + pn(r.pr.n) + ' — ' + qtyTxt(r.pr, qty(r)).replace(/<[^>]+>/g, '')).join('\n') + '\n';
    });
    const man = (state.week.manual || []).filter(x => !x.done); if (man.length) t += '\nDivers\n' + man.map(x => '☐ ' + x.n).join('\n') + '\n';
    return t;
  }
  function openProtCmp() {
    const rows = CATALOGUE.filter(p => isAllowed(p) && !p.hidden && p.m && p.m[1] >= 9 && p.pr > 0 && p.pk > 0).map(p => {
      const pr = getProduct(p.id, state); const protG = pr.pk * pr.m[1] / 100;
      return { pr, eur: pr.pr / protG * 100, dens: pr.m[1] / Math.max(1, pr.m[0]) * 100 };
    }).sort((a, b) => a.eur - b.eur).slice(0, 40);
    openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>💶 Prix de 100 g de protéines</h2><div class="small muted">Du moins cher au plus cher, chez Delhaize. Densité = grammes de protéines pour 100 kcal.</div>' +
      '<div class="group mt">' + rows.map(r => '<div class="cell"><div class="grow"><div class="t small">' + esc(pn(r.pr.n)) + '</div><div class="s">' + fmtN(r.dens, 1) + ' g / 100 kcal · ' + (r.pr.st === 'e' ? '<span class="cb est">prix estimé</span>' : '<span class="cb label">prix vu le ' + esc(fmtDayDate(r.pr.stDate || CATALOGUE_DATE)) + '</span>') + '</div></div><b class="small tab">' + euro(r.eur) + '</b></div>').join('') + '</div>');
  }
  function invExp(id) {
    const inv = state.inventory[id]; if (!inv) return null; if (inv.exp) return inv.exp;
    const pr = CAT_INDEX[id]; if (!pr || pr.stock || !inv.date) return null;
    const d = shelfDays(pr); return d && d < 60 ? addDays(inv.date, d) : null;
  }
  function expiringSoon() {
    return Object.keys(state.inventory).filter(id => state.inventory[id].g > 0 && CAT_INDEX[id]).map(id => ({ id, exp: invExp(id) })).filter(x => x.exp && daysBetween(todayISO(), x.exp) <= 2 && daysBetween(todayISO(), x.exp) >= -1).sort((a, b) => a.exp < b.exp ? -1 : 1);
  }
  function expiryAdviceHTML() {
    const list = expiringSoon(); if (!list.length) return '';
    const today = todayISO(); const ti = daysBetween(state.week.start, today); const rec = state.days[today] || {};
    let sugg = null;
    if (ti >= 0 && ti < 5 && !(rec.eaten && rec.eaten.din)) {
      for (const x of list) {
        const g = CAT_INDEX[x.id].g;
        for (let j = ti + 1; j < 5; j++) { const tpl = DINNERS.find(d => d.id === state.week.dinners[j]); if (tpl && tpl.items.some(i => i.id === x.id || (i.role === 'P' && CAT_INDEX[i.id] && CAT_INDEX[i.id].g === g))) { sugg = { x, j, tpl }; break; } }
        if (sugg) break;
      }
    }
    const when = e => { const d = daysBetween(today, e); return d < 0 ? 'hier' : d === 0 ? 'aujourd\'hui' : d === 1 ? 'demain' : 'dans 2 jours'; };
    return '<div class="banner info"><span style="font-size:var(--t-20)">⏳</span><div class="grow small"><b>À utiliser vite</b>' + list.slice(0, 4).map(x => esc(pn(CAT_INDEX[x.id].n)) + ' (' + when(x.exp) + ')').join(', ') +
      '<div class="row mt" style="gap:8px;flex-wrap:wrap">' + (sugg ? '<button class="btn sm" data-a="swap-do" data-k="' + DAY_KEYS[ti] + '" data-j="' + sugg.j + '">Avancer « ' + esc(sugg.tpl.n.split(',')[0]) + ' » à ce soir</button>' : '') + '<button class="btn sm gray" data-a="st-goto">Voir le stock</button></div></div></div>';
  }
  /* =====================================================================
   * V5.4 — FONCTION 1 « MES ALIMENTS » · FONCTION 2 « MES PLATS » · FONCTION 3 « MA SEMAINE »
   * (le moteur est dans engine.js : foodBank, setFoodPrefs, setDishPrefs, prefsHealth, swapCandidates…)
   * ===================================================================== */
  const EXCL_FOODS = { thon: ['thon'], 'charcuterie industrielle': ['jambon', 'lardons', 'bacon', 'saucisse', 'salami', 'chorizo'], porc: ['jambon', 'lardons', 'bacon', 'saucisse', 'salami', 'chorizo'], saumon: ['saumon'], crevettes: ['crevettes'], 'œufs': ['oeufs'], tofu: ['tofu', 'tofu-en-lamelles'] };
  const LOCK_TXT = { allergie: 'allergie (amandes)', lactose: 'produits avec lactose' };
  function prefsObj() { const p = state.prefs = state.prefs || {}; p.foods = p.foods || {}; p.dishes = p.dishes || {}; p.unlock = p.unlock || {}; return p; }
  function foodEntry(k) { return foodBank().find(e => e.k === k) || null; }
  function foodName(k) { const e = foodEntry(k); return e ? e.n : k; }
  function lowerName(n) { return /^[A-ZÉŒ][a-zéèêàçœ]/.test(n) && !/^[A-Z]{2}/.test(n) ? n.charAt(0).toLowerCase() + n.slice(1) : n; }
  function dishById(id) { return DINNERS.find(d => d.id === id) || BREAKFASTS.find(d => d.id === id) || SNACKS.find(d => d.id === id) || null; }
  function addWeeks(n) { return addDays(todayISO(), 7 * n); }
  /* Appliqué à chaque rendu : fin des pauses (l'aliment ou le plat se recoche tout seul), puis moteur */
  function applyPrefs() {
    const p = prefsObj(); const t = todayISO(); const back = [];
    Object.keys(p.foods).forEach(k => { const u = p.foods[k]; if (u && u.st === 'pause' && u.until && u.until <= t) { p.foods[k] = { st: 'on' }; back.push(foodName(k)); } });
    Object.keys(p.dishes).forEach(id => { const u = p.dishes[id]; if (u && u.st === 'pause' && u.until && u.until <= t) { delete p.dishes[id]; const d = dishById(id); back.push(d ? d.n : id); } });
    setFoodPrefs(p.foods, p.unlock, t); setDishPrefs(p.dishes, state.favs || {}, t);
    if (back.length) setTimeout(() => toast('✓ Fin de pause : ' + back.join(', ') + (back.length > 1 ? ' sont recochés' : ' est recoché')), 400);
  }
  /* ---------- Garde-fous : on teste le changement, puis on remet tout comme avant ---------- */
  function withPrefs(foods, dishes, fn) {
    const p = prefsObj(); const t = todayISO();
    setFoodPrefs(foods || p.foods, p.unlock, t); setDishPrefs(dishes || p.dishes, state.favs || {}, t);
    try { return fn(); } finally { setFoodPrefs(p.foods, p.unlock, t); setDishPrefs(p.dishes, state.favs || {}, t); plan = buildWeek(state); }
  }
  function foodImpact(k, st, until) {
    const p = prefsObj(); const foods = Object.assign({}, p.foods, { [k]: st === 'on' ? { st: 'on' } : { st, until } });
    return withPrefs(foods, null, () => {
      const res = { din: [], pdj: [], col: [] }; const lists = { din: DINNERS, pdj: BREAKFASTS, col: SNACKS }; const nm = foodName(k);
      Object.keys(lists).forEach(sl => lists[sl].forEach(t => {
        if (recipeFoods(t).indexOf(k) < 0) return; const fs = dishFoodStatus(t);
        const ad = fs.adapted.filter(a => a.from === nm);
        res[sl].push({ t, ok: fs.ok, to: ad.length ? ad[0].to : null });
      }));
      return { res, health: prefsHealth(state) };
    });
  }
  function impactLine(nm, st, res) {
    const all = res.din; const ad = all.filter(x => x.ok).length, mk = all.length - ad;
    const other = res.pdj.length + res.col.length;
    return '<b>' + esc(nm) + ' ' + (st === 'off' ? 'décoché' + (/[sx]$/.test(nm) ? 's' : '') : 'en pause') + ' : ' + all.length + ' souper' + (all.length > 1 ? 's' : '') + ' concerné' + (all.length > 1 ? 's' : '') + ', ' + ad + ' adapté' + (ad > 1 ? 's' : '') + ', ' + mk + ' masqué' + (mk > 1 ? 's' : '') + '</b>' +
      (other ? '<div class="xs muted">+ ' + other + ' déjeuner' + (other > 1 ? 's' : '') + ' ou collation' + (other > 1 ? 's' : '') + ' : ' + res.pdj.concat(res.col).filter(x => !x.ok).length + ' masqué(s)</div>' : '');
  }
  function impactList(res) {
    const rows = res.din.concat(res.pdj, res.col);
    if (!rows.length) return '<div class="xs muted mt">Aucune recette n\'en contient : rien ne change dans tes plats.</div>';
    return '<div class="group mt">' + rows.map(x => '<div class="cell"><span class="grow small">' + esc(x.t.n) + '</span>' + (x.ok ? '<span class="b ok">' + (x.to ? 'adapté : ' + esc(lowerName(x.to)) : 'inchangé') + '</span>' : '<span class="b">masqué</span>') + '</div>').join('') + '</div>';
  }
  /* ---------- Fonction 1 : Moi → Mes goûts (V5.5, V54-03 : ex-« Mes aliments ») ---------- */
  function foodRecipesCount(k) { return DINNERS.filter(t => recipeFoods(t).indexOf(k) >= 0).length; }
  function foodTri(k, st) {
    if (st === 'lock') return '<span class="b lockb">🔒</span>';
    return '<div class="tri" role="group" aria-label="État de ' + esc(foodName(k)) + '">' +
      '<button class="' + (st === 'on' ? 'on ok' : '') + '" data-a="food-set" data-k="' + k + '" data-v="on" aria-label="J\'aime">' + ic('check') + '</button>' +
      '<button class="' + (st === 'pause' ? 'on pz' : '') + '" data-a="food-set" data-k="' + k + '" data-v="pause" aria-label="Pause">' + ic('pause') + '</button>' +
      '<button class="' + (st === 'off' ? 'on no' : '') + '" data-a="food-set" data-k="' + k + '" data-v="off" aria-label="Pas pour moi">' + ic('square') + '</button></div>';
  }
  function viewMesAliments() {
    const bank = foodBank(); const p = prefsObj();
    const cnt = { on: 0, pause: 0, off: 0, lock: 0 }; bank.forEach(e => { cnt[foodState(e.k)]++; });
    const trial = Object.keys(p.foods).filter(k => p.foods[k] && p.foods[k].trial && !p.foods[k].trial.done);
    let h = '<div class="card small">Un nom simple par aliment ; ta liste de courses garde le produit Delhaize exact.' +
      '<div class="row wrap mt gout-legend"><span class="b ok">' + ic('check') + ' j\'aime · ' + cnt.on + '</span><span class="b">' + ic('pause') + ' en pause · ' + cnt.pause + '</span><span class="b">' + ic('square') + ' pas pour moi · ' + cnt.off + '</span><span class="b">' + ic('lock') + ' verrouillé · ' + cnt.lock + '</span>' + infoBtn('Mes goûts', 'Coche ce que tu aimes. La pause dure 2 ou 4 semaines : l\'aliment se recoche tout seul. « Pas pour moi » : il est remplacé par un équivalent quand il y en a un, sinon ses plats sont masqués. Les amandes (allergie) et les produits avec lactose sont verrouillés : on les déverrouille dans Mon profil, avec une confirmation.') + '</div></div>';
    if (trial.length) h += '<div class="banner info"><span style="font-size:var(--t-20)">🧪</span><div class="grow small"><b>À l\'essai</b>' + trial.map(k => esc(foodName(k))).join(', ') + ' : proposé une fois dans un plat où il y en a peu, puis je te demande si tu gardes.</div></div>';
    h += '<input type="search" id="food-q" class="food-q" placeholder="Chercher un aliment" autocomplete="off" aria-label="Chercher un aliment">';
    let cur = null;
    bank.forEach(e => {
      if (e.r !== cur) { if (cur) h += '</div>'; cur = e.r; const R = RAYONS.find(r => r.id === e.r); h += '<div class="sec-title food-sec" data-r="' + e.r + '"><b>' + esc(R ? R.n : e.r) + '</b></div><div class="group food-grp" data-r="' + e.r + '">'; }
      const st = foodState(e.k); const n = foodRecipesCount(e.k); const u = p.foods[e.k];
      const prices = e.ids.map(id => getProduct(id, state)).filter(Boolean).map(x => x.pr).filter(x => x > 0);
      const sub = e.extra ? 'pas au catalogue' : e.ids.length + ' produit' + (e.ids.length > 1 ? 's' : '') + (prices.length ? ' · dès ' + euro(Math.min.apply(null, prices)) : '') + (n ? ' · ' + n + ' souper' + (n > 1 ? 's' : '') : '');
      const extra = st === 'pause' && u && u.until ? ' · jusqu\'au ' + fmtDayDate(u.until) : st === 'lock' ? ' · ' + LOCK_TXT[e.lock] : u && u.trial && !u.trial.done ? ' · 🧪 à l\'essai' : '';
      h += '<div class="cell food-row st-' + st + '" data-q="' + esc(foodSlug(e.n).replace(/-/g, ' ')) + '"><button class="grow tleft" data-a="gout-open" data-k="' + e.k + '"><div class="t">' + esc(e.n) + '</div><div class="s">' + esc(sub + extra) + '</div></button>' + foodTri(e.k, st) + '</div>';
    });
    if (cur) h += '</div>';
    h += '<div class="xs muted mt">Décocher un aliment : il est remplacé par un équivalent quand il y en a un (cabillaud → colin), sinon les plats concernés sont masqués. Garde-fous : au moins 20 soupers, 2 poissons par semaine et jamais une journée sous 125 g de protéines.</div>';
    return h;
  }
  function filterFoodRows(q) {
    const s = foodSlug(q).replace(/-/g, ' ').trim();
    document.querySelectorAll('.food-row').forEach(r => { r.style.display = !s || r.dataset.q.indexOf(s) >= 0 ? '' : 'none'; });
    document.querySelectorAll('.food-grp').forEach(g => { const any = Array.from(g.querySelectorAll('.food-row')).some(r => r.style.display !== 'none'); g.style.display = any ? '' : 'none'; const t = document.querySelector('.food-sec[data-r="' + g.dataset.r + '"]'); if (t) t.style.display = any ? '' : 'none'; });
  }
  function openGout(k) {
    const e = foodEntry(k); if (!e) return; state.ui._food = k; const st = foodState(k); const u = prefsObj().foods[k];
    let h = '<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>' + esc(e.n) + '</h2>';
    h += '<div class="small muted">' + (st === 'on' ? '✓ J\'aime' : st === 'pause' ? '⏸ En pause' + (u && u.until ? ' jusqu\'au ' + esc(fmtDayDate(u.until)) : '') : st === 'off' ? '☐ Pas pour moi' : '🔒 Verrouillé : ' + LOCK_TXT[e.lock]) + '</div>';
    if (e.ids.length) h += '<div class="sec-title">Produits Delhaize regroupés</div><div class="group">' + e.ids.map(id => { const pr = getProduct(id, state); return '<button class="cell tap" data-a="prod" data-id="' + id + '" data-g="0"><div class="grow"><div class="t small">' + esc(pr.n) + '</div><div class="s">' + esc(pr.u || '') + '</div></div><b class="small">' + euro(pr.pr) + '</b></button>'; }).join('') + '</div><div class="xs muted">Ta liste de courses garde toujours le produit exact (format, marque, prix).</div>';
    else h += '<div class="small mt">Pas au catalogue Delhaize de l\'app : il reste dans ta banque pour que tu puisses le cocher ou non.</div>';
    const n = DINNERS.filter(t => recipeFoods(t).indexOf(k) >= 0);
    if (n.length) h += '<div class="sec-title">Dans ' + n.length + ' souper' + (n.length > 1 ? 's' : '') + '</div><div class="small">' + n.map(t => esc(t.n)).join(' · ') + '</div>';
    if (st === 'lock') h += '<div class="banner warn mt"><span>🔒</span><div class="grow small">Verrouillé pour ta sécurité. Pour le déverrouiller : Moi → Mon profil → Aliments verrouillés (avec confirmation).</div></div>';
    else h += '<div class="lp-list mt">' + lpItem('✓', 'J\'aime', 'data-a="food-set" data-k="' + k + '" data-v="on"', st === 'off' ? 'proposé une fois en petite quantité, puis « Tu gardes ? »' : '') +
      lpItem('⏸', 'Pause 2 semaines', 'data-a="food-set" data-k="' + k + '" data-v="pause" data-w="2"', 'se recoche tout seul le ' + fmtDayDate(addWeeks(2))) +
      lpItem('⏸', 'Pause 4 semaines', 'data-a="food-set" data-k="' + k + '" data-v="pause" data-w="4"', 'se recoche tout seul le ' + fmtDayDate(addWeeks(4))) +
      lpItem('☐', 'Pas pour moi', 'data-a="food-set" data-k="' + k + '" data-v="off"', 'remplacé par un équivalent, sinon plats masqués') + '</div>';
    openSheet(h, 'goutsheet');
  }
  /* Demande de changement d'état d'un aliment */
  function foodSet(k, v, w) {
    const e = foodEntry(k); if (!e) return; const p = prefsObj(); const prev = foodState(k);
    if (prev === 'lock') { toast('🔒 Verrouillé : à déverrouiller dans Moi → Mon profil'); return; }
    if (v === 'pause' && !w) { openSheet('<h2>⏸ ' + esc(e.n) + ' en pause</h2><div class="small muted">Il se recoche tout seul à la fin de la pause.</div><div class="lp-list mt">' + lpItem('⏸', '2 semaines', 'data-a="food-set" data-k="' + k + '" data-v="pause" data-w="2"', 'jusqu\'au ' + fmtDayDate(addWeeks(2))) + lpItem('⏸', '4 semaines', 'data-a="food-set" data-k="' + k + '" data-v="pause" data-w="4"', 'jusqu\'au ' + fmtDayDate(addWeeks(4))) + '</div><button class="btn gray block mt" data-a="close">Annuler</button>'); return; }
    if (v === prev && v !== 'pause') return;
    if (v === 'on') {
      const trial = prev === 'off' ? trialDishWith(k) : null;
      p.foods[k] = trial ? { st: 'on', trial: { since: todayISO(), dish: trial } } : { st: 'on' };
      syncProfileExcl(); save(); applyPrefs(); render();
      if (state.ui._sheet === 'goutsheet') openGout(k); else closeSheet();
      const small = trial && dishById(trial).items.some(i => e.ids.indexOf(i.id) >= 0 && i.role !== 'P');
      toast(trial ? '🧪 ' + e.n + ' recoché : je te le propose une fois la semaine prochaine dans « ' + dishById(trial).n + ' »' + (small ? ' (en petite quantité)' : '') + ', puis je te demande si tu gardes' : '✓ ' + e.n + ' recoché');
      return;
    }
    const until = v === 'pause' ? addWeeks(+w || 2) : null;
    const I = foodImpact(k, v, until); state.ui._foodReq = { k, v, until, w };
    const issues = I.health.issues; const prot = issues.some(x => x.code === 'prot');
    let h = '<h2>' + (v === 'off' ? '☐ Pas pour moi' : '⏸ Pause ' + w + ' semaines') + '</h2><div class="small">' + impactLine(e.n, v, I.res) + '</div>' + impactList(I.res);
    if (prot) {
      h += '<div class="banner warn mt"><span>⚠️</span><div class="grow small"><b>Impossible pour l\'instant</b>' + issues.map(x => esc(x.text)).join('<br>') + '. Tes protéines passent avant : garde-le, ou décoche d\'abord autre chose.</div></div><button class="btn gray block mt" data-a="close">OK</button>';
    } else if (issues.length && v === 'off') {
      h += '<div class="banner warn mt"><span>⚠️</span><div class="grow small"><b>Garde-fou</b>' + issues.map(x => esc(x.text)).join('<br>') + '.<br>Je te propose plutôt une pause : tes plats reviennent tout seuls ensuite.</div></div>' +
        '<button class="btn block mt" data-a="food-set" data-k="' + k + '" data-v="pause" data-w="2">' + ic('pause') + ' Pause 2 semaines</button><button class="btn tint block" data-a="food-set" data-k="' + k + '" data-v="pause" data-w="4">' + ic('pause') + ' Pause 4 semaines</button><button class="btn gray block" data-a="close">Annuler</button>';
    } else {
      if (issues.length) h += '<div class="banner warn mt"><span>⚠️</span><div class="grow small">' + issues.map(x => esc(x.text)).join('<br>') + ' pendant la pause. C\'est temporaire : tout revient le ' + esc(fmtDayDate(until)) + '.</div></div>';
      h += '<button class="btn orange block mt" data-a="food-ok">Confirmer</button><button class="btn gray block" data-a="close">Annuler</button>';
    }
    openSheet(h);
  }
  function trialDishWith(k) { const p = prefsObj(); const foods = Object.assign({}, p.foods, { [k]: { st: 'on' } }); return withPrefs(foods, null, () => trialDish(k)); }
  function foodOk() {
    const R = state.ui._foodReq; if (!R) return; const p = prefsObj();
    p.foods[R.k] = R.v === 'pause' ? { st: 'pause', until: R.until } : { st: 'off' };
    state.ui._foodReq = null; syncProfileExcl(); applyPrefs(); const n = replaceMasked();
    save(); closeSheet(); render();
    toast((R.v === 'off' ? '☐ ' + foodName(R.k) + ' décoché' : '⏸ ' + foodName(R.k) + ' en pause jusqu\'au ' + fmtDayDate(R.until)) + (n ? ' · ' + n + ' souper' + (n > 1 ? 's' : '') + ' de la semaine remplacé' + (n > 1 ? 's' : '') : ''));
  }
  /* Les exclusions de l'assistant (thon, porc…) restent cohérentes avec « Mes goûts » */
  function syncProfileExcl() {
    const pf = state.profile; const p = prefsObj();
    pf.exclusions = Object.keys(EXCL_FOODS).filter(x => EXCL_FOODS[x].every(k => !foodEntry(k) || (p.foods[k] && p.foods[k].st === 'off')));
  }
  function exclToPrefs(list) {
    const p = prefsObj(); const want = {}; (list || []).forEach(x => (EXCL_FOODS[x] || []).forEach(k => { want[k] = true; }));
    Object.keys(EXCL_FOODS).forEach(x => EXCL_FOODS[x].forEach(k => { if (!foodEntry(k)) return; if (want[k]) p.foods[k] = { st: 'off', src: 'profil' }; else if (p.foods[k] && p.foods[k].src === 'profil') delete p.foods[k]; }));
  }
  /* Les soupers devenus masqués (aliment décoché, plat en pause) sont remplacés dans les jours qui restent */
  function replaceMasked() {
    const today = todayISO(); let n = 0;
    state.week.dinners.forEach((id, i) => {
      const t = DINNERS.find(d => d.id === id); if (dishActive(t)) return;
      const date = addDays(state.week.start, i); if (date < today) return;
      const r = state.days[date]; if (r && r.eaten && r.eaten.din) return;
      plan = buildWeek(state);
      const c = swapCandidates(state, i, {}).list[0]; const nid = c ? c.id : regenDinner(DAY_KEYS[i]);
      if (nid) { state.week.dinners[i] = nid; n++; }
    });
    if (n) plan = buildWeek(state);
    return n;
  }
  /* Verrous (Réglages) */
  function lockCells() {
    const u = prefsObj().unlock;
    return '<div class="sec-title"><b>🔒 Aliments verrouillés</b></div><div class="group">' + ['allergie', 'lactose'].map(L => '<div class="cell"><div class="grow"><div class="t small">' + (L === 'allergie' ? 'Amandes (allergie)' : 'Produits avec lactose') + '</div><div class="s">' + (u[L] ? 'déverrouillé : à cocher dans Mes goûts si tu veux' : 'jamais proposés') + '</div></div><button class="btn sm ' + (u[L] ? 'gray' : 'tint') + '" data-a="unlock-ask" data-v="' + L + '">' + (u[L] ? 'Reverrouiller' : 'Déverrouiller') + '</button></div>').join('') + '</div>';
  }
  /* ---------- Fonction 2 : Recettes → Mes plats ---------- */
  function dishReason(t) {
    const fs = dishFoodStatus(t);
    if (!fs.ok) return 'contient ' + fs.blocked.map(n => 'du ' + lowerName(n)).join(', ') + ' (décoché)';
    if (fs.adapted.length) return 'adapté : ' + fs.adapted.map(a => lowerName(a.to)).join(', ');
    return '';
  }
  function ratingsOf(id) {
    const a = []; Object.keys(state.days).sort().forEach(d => { const lg = state.days[d].log; if (lg) Object.keys(lg).forEach(sl => { if (lg[sl] && lg[sl].tpl === id && lg[sl].stars) a.push({ d, s: lg[sl].stars }); }); });
    return a;
  }
  function viewMesPlats() {
    const tab = state.ui.platsTab || 'din'; const list = tab === 'din' ? DINNERS : tab === 'pdj' ? BREAKFASTS : SNACKS;
    const C = activeCounts(); const lab = { din: 'soupers', pdj: 'déjeuners', col: 'collations' };
    let h = '<div class="seg mt">' + [['din', 'Soupers'], ['pdj', 'Déjeuners'], ['col', 'Collations']].map(x => '<button class="' + (tab === x[0] ? 'on' : '') + '" data-a="plats-tab" data-v="' + x[0] + '">' + x[1] + ' · ' + C[x[0]] + '</button>').join('') + '</div>';
    h += '<div class="xs muted mt">' + C[tab] + ' ' + lab[tab] + ' actifs (minimum ' + MIN_ACTIVE[tab] + '). ★ favori : revient plus souvent, au plus une fois toutes les 2 semaines. Note tes soupers après les avoir mangés : 2 notes de 1 ou 2 ★ d\'affilée → je te propose une pause.</div><div class="group mt">';
    list.forEach(t => {
      const ds = dishState(t.id); const fs = dishFoodStatus(t); const act = ds === 'on' && fs.ok; const rs = ratingsOf(t.id);
      const avg = rs.length ? rs.reduce((s, x) => s + x.s, 0) / rs.length : 0; const u = prefsObj().dishes[t.id]; const reason = dishReason(t);
      const sub = [t.stockOnly ? 'placard (lundi matin)' : '', ds === 'pause' && u && u.until ? '⏸ jusqu\'au ' + fmtDayDate(u.until) : '', reason, rs.length ? '⭐ ' + fmtN(avg, 1) + ' (' + rs.length + ' note' + (rs.length > 1 ? 's' : '') + ')' : ''].filter(Boolean).join(' · ');
      h += '<div class="cell dish-row' + (act ? '' : ' muted-row') + '"><button class="grow tleft" data-a="' + (tab === 'din' ? 'rc-view' : 'plat-view') + '" data-id="' + t.id + '"><div class="t">' + (state.favs[t.id] ? '★ ' : '') + esc(t.n) + '</div>' + (sub ? '<div class="s">' + esc(sub) + '</div>' : '') + '</button>' +
        '<button class="star-btn' + (state.favs[t.id] ? ' on' : '') + '" data-a="dish-fav" data-id="' + t.id + '" aria-label="Favori">' + (state.favs[t.id] ? '★' : '☆') + '</button>' +
        '<div class="tri"><button class="' + (ds === 'on' ? 'on ok' : '') + '" data-a="dish-set" data-id="' + t.id + '" data-v="on" aria-label="Actif">' + ic('check') + '</button><button class="' + (ds === 'pause' ? 'on pz' : '') + '" data-a="dish-set" data-id="' + t.id + '" data-v="pause" aria-label="Pause">' + ic('pause') + '</button><button class="' + (ds === 'off' ? 'on no' : '') + '" data-a="dish-set" data-id="' + t.id + '" data-v="off" aria-label="Pas pour moi">' + ic('square') + '</button></div></div>';
    });
    return h + '</div>';
  }
  function dishSet(id, v, w) {
    const t = dishById(id); if (!t) return; const p = prefsObj(); const prev = dishState(id);
    if (v === 'pause' && !w) { openSheet('<h2>⏸ ' + esc(t.n) + '</h2><div class="small muted">En pause, il ne revient pas dans tes semaines ; il se recoche tout seul ensuite.</div><div class="lp-list mt">' + lpItem('⏸', '2 semaines', 'data-a="dish-set" data-id="' + id + '" data-v="pause" data-w="2"', 'jusqu\'au ' + fmtDayDate(addWeeks(2))) + lpItem('⏸', '4 semaines', 'data-a="dish-set" data-id="' + id + '" data-v="pause" data-w="4"', 'jusqu\'au ' + fmtDayDate(addWeeks(4))) + '</div><button class="btn gray block mt" data-a="close">Annuler</button>'); return; }
    if (v === 'on') { delete p.dishes[id]; save(); applyPrefs(); closeSheet(); render(); toast('✓ ' + t.n + ' réactivé'); return; }
    if (v === prev && v !== 'pause') return;
    const nd = Object.assign({}, p.dishes, { [id]: v === 'pause' ? { st: 'pause', until: addWeeks(+w || 2) } : { st: 'off' } });
    const H = withPrefs(null, nd, () => prefsHealth(state));
    if (H.issues.length) { openSheet('<h2>Garde-fou</h2><div class="banner warn"><span>⚠️</span><div class="grow small"><b>' + esc(t.n) + ' reste actif</b>' + H.issues.map(x => esc(x.text)).join('<br>') + '.</div></div><div class="small">Réactive d\'abord un autre plat (ou un aliment) pour pouvoir le mettre de côté.</div><button class="btn gray block mt" data-a="close">OK</button>'); return; }
    p.dishes[id] = nd[id]; applyPrefs(); const n = replaceMasked(); save(); closeSheet(); render();
    toast((v === 'off' ? '☐ ' + t.n + ' : pas pour moi' : '⏸ ' + t.n + ' en pause jusqu\'au ' + fmtDayDate(nd[id].until)) + (n ? ' · remplacé cette semaine' : ''));
  }
  /* ---------- Note après le souper (+ « Tu gardes ? » pour un aliment à l'essai) ---------- */
  function rateCard() {
    const p = prefsObj(); const today = todayISO(); let h = '';
    // aliment à l'essai : dès que le plat d'essai (ou un plat qui le contient) a été mangé
    Object.keys(p.foods).forEach(k => {
      const u = p.foods[k]; if (!u || !u.trial || u.trial.done || h) return;
      const hit = Object.keys(state.days).filter(d => d >= u.trial.since && d <= today).some(d => { const lg = state.days[d].log; return lg && Object.keys(lg).some(sl => { const t = lg[sl] && dishById(lg[sl].tpl); return t && recipeFoods(t).indexOf(k) >= 0 && state.days[d].eaten && state.days[d].eaten[sl]; }); });
      if (hit) h += '<div class="card wcard"><div class="kicker">🧪 Essai</div><b>Tu as regoûté : ' + esc(lowerName(foodName(k))) + '. Tu gardes ?</b><div class="row wrap mt"><button class="btn sm" data-a="trial-keep" data-k="' + k + '" data-v="1">' + ic('check') + ' Je garde</button><button class="btn sm gray" data-a="trial-keep" data-k="' + k + '" data-v="0">' + ic('square') + ' Pas pour moi</button></div></div>';
    });
    const skip = state.ui.rateSkip || {};
    for (const date of [today, addDays(today, -1)]) {
      const r = state.days[date]; const lg = r && r.log && r.log.din;
      if (!lg || !r.eaten || !r.eaten.din || lg.stars || skip[date] || !DINNERS.find(d => d.id === lg.tpl)) continue;
      h += '<div class="card wcard rate"><div class="kicker">' + (date === today ? 'Ce soir' : 'Hier soir') + '</div><b>Ton souper « ' + esc(dishById(lg.tpl).n) + ' », tu lui mets combien ?</b><div class="stars big mt">' +
        [1, 2, 3, 4, 5].map(n => '<button data-a="rate-din" data-date="' + date + '" data-v="' + n + '" aria-label="' + n + ' étoile' + (n > 1 ? 's' : '') + '">★</button>').join('') + '</div><button class="link-btn" data-a="rate-skip" data-date="' + date + '">Plus tard</button></div>';
      break;
    }
    return h;
  }
  function rateDin(date, v) {
    const r = state.days[date]; const lg = r && r.log && r.log.din; if (!lg) return;
    lg.stars = v; save(true); render(); toast('⭐ ' + v + '/5 noté');
    const rs = ratingsOf(lg.tpl).slice(-2);
    if (rs.length === 2 && rs.every(x => x.s <= 2) && dishState(lg.tpl) === 'on') {
      const t = dishById(lg.tpl);
      openSheet('<h2>« ' + esc(t.n) + ' » ne te plaît pas ?</h2><div class="small">2 notes de ' + rs.map(x => x.s).join(' et ') + ' ★ d\'affilée. Je te propose de le mettre de côté.</div><div class="lp-list mt">' +
        lpItem('⏸', 'Pause 2 semaines', 'data-a="dish-set" data-id="' + t.id + '" data-v="pause" data-w="2"') + lpItem('⏸', 'Pause 4 semaines', 'data-a="dish-set" data-id="' + t.id + '" data-v="pause" data-w="4"') +
        lpItem('☐', 'Pas pour moi', 'data-a="dish-set" data-id="' + t.id + '" data-v="off"') + '</div><button class="btn gray block mt" data-a="close">Non, je le garde</button>');
    }
  }
  /* ---------- Fonction 3 : Ma semaine ---------- */
  function weekStatus() { return state.week.status || 'validated'; }
  function mon8() { const d = parseDate(addDays(state.week.start, 1)); d.setHours(8, 0, 0, 0); return d.getTime(); }
  function weekNeed() {
    const skip = new Set((state.week.valid && state.week.valid.eaten) || []); const need = {};
    plan.days.forEach(d => d.meals.forEach(m => { if (skip.has(d.date + '|' + m.slot)) return; m.items.forEach(it => { if (it.role === 'S' || !it.pr) return; need[it.id] = (need[it.id] || 0) + (it.g || 0) / (it.pr.ed || 1); }); }));
    return need;
  }
  function swapOpts(idx, slot, key) {
    const V = weekStatus() === 'validated' && state.week.valid; const ids = {}; let beef = 0;
    plan.days.forEach(d => d.meals.forEach(m => {
      m.items.forEach(it => { if (it.pr && it.pr.g === 'boeuf') beef += it.g || 0; });
      const skipM = slot === 'din' ? (d.idx === idx && m.slot === 'din') || (d.idx === idx + 1 && m.slot === 'dej') : d.key === key && m.slot === slot;
      if (!skipM) m.items.forEach(it => { if (it.role !== 'S') ids[it.id] = true; });
    }));
    const todayIdx = daysBetween(state.week.start, todayISO()); const cookIdx = slot === 'din' ? idx : DAY_KEYS.indexOf(key);
    return { avail: V ? V.avail : null, need: V ? weekNeed() : null, buyThu: !!(V && shopCfg().split && cookIdx >= 4 && todayIdx <= 4), budget: +state.profile.budgetWeek || 0, listTotal: shoppingList(state, plan).totals.net, weekIds: Object.keys(ids), redMeatWeek: beef };
  }
  function weekCmp() {
    const W = state.week; if (!W.proposal || !W.proposal.m) return null;
    return weekCompare(W.proposal.m, weekMetrics(state, plan), +state.profile.budgetWeek || 0);
  }
  function bandeauHTML() {
    const C = weekCmp(); if (!C) return '';
    const fmt = (k, v) => k === 'cost' ? euro(v) : k === 'kcal' ? fmtInt(v) : k === 'p' || k === 'f' ? r0(v) + ' g' : String(v);
    return '<div class="bandeau ' + (C.ok ? 'ok' : 'warn') + '"><div class="row"><b class="grow">' + (C.ok ? '✓ La sèche ne change pas' : '⚠️ La sèche change') + '</b><span class="xs">proposée → ta version</span></div>' +
      '<table class="kv bd">' + C.rows.map(r => '<tr class="' + (r.ok ? '' : 'bad') + '"><td>' + esc(r.label) + '</td><td>' + fmt(r.k, r.a) + ' → <b>' + fmt(r.k, r.b) + '</b> ' + (r.ok ? '✓' : '⚠️') + '</td></tr>').join('') + '</table>' +
      (C.ok ? '' : '<div class="small mt">' + C.rows.filter(r => !r.ok).map(r => esc(r.label) + ' : ' + esc(r.why)).join(' · ') + '. Reviens à un plat proposé ou choisis un remplaçant équivalent.</div>') + '</div>';
  }
  function slotLabel(sl) { return { pdj: 'Déjeuner', dej: 'Dîner', col: 'Collation', din: 'Souper' }[sl]; }
  /* =====================================================================
   * V5.5 — C-01 : micronutriments de la semaine (calcium, vitamine D, fer, B12, oméga-3)
   * Valeurs moyennes pour 100 g (table Ciqual / USDA, arrondies) : ce sont des ESTIMATIONS, pas des mesures d'étiquette.
   * [calcium mg, vitamine D µg, fer mg, B12 µg, oméga-3 EPA+DHA mg]
   * ===================================================================== */
  const MICRO55_G = {
    lait: [120, 0, 0.03, 0.4, 0], 'laitier-maigre': [110, 0, 0.1, 0.5, 0], 'laitier-sl': [115, 0, 0.1, 0.4, 0], yaourt: [110, 0.1, 0.1, 0.4, 0],
    oeufs: [56, 1.9, 1.8, 1.1, 60], volaille: [8, 0.1, 0.6, 0.4, 20], boeuf: [6, 0.1, 2.3, 2, 20],
    'poisson-gras': [12, 10, 0.4, 3.2, 2000], 'poisson-blanc': [15, 1, 0.3, 1, 200], 'poisson-gras-conserve': [100, 5, 1.5, 9, 2000], crustace: [70, 0, 0.5, 1.2, 250],
    tofu: [200, 0, 2.5, 0, 0], lentilles: [50, 0, 7, 0, 0], 'legum-conserve': [55, 0, 1.6, 0, 0], avoine: [50, 0, 4.5, 0, 0],
    pain: [40, 0, 1.6, 0, 0], pates: [20, 0, 1.3, 0, 0], 'pates-completes': [30, 0, 3, 0, 0], riz: [10, 0, 0.8, 0, 0], couscous: [20, 0, 1.1, 0, 0], 'couscous-perle': [20, 0, 1.2, 0, 0], polenta: [5, 0, 1, 0, 0], pdt: [6, 0, 0.4, 0, 0],
    legume: [35, 0, 0.8, 0, 0], 'legume-frais': [22, 0, 0.4, 0, 0], tomate: [20, 0, 0.8, 0, 0], fruit: [12, 0, 0.2, 0, 0], 'fruit-surgele': [25, 0, 0.7, 0, 0],
    noix: [70, 0, 2.5, 0, 0], olea: [50, 0, 1.9, 0, 0], huile: [0, 0, 0, 0, 0]
  };
  const MICRO55_ID = { sardines: [380, 4.8, 2.5, 8.9, 1500], 'sardines-dlz': [380, 4.8, 2.5, 8.9, 1500], maquereau: [20, 6, 1.2, 9, 2500], 'maquereau-nat': [20, 6, 1.2, 9, 2500], tempeh: [110, 0, 2.7, 0, 0], 'soja-yaourt': [120, 0.75, 0.4, 0.38, 0],
    'epinard-s': [120, 0, 2.1, 0, 0], 'brocoli-s': [45, 0, 0.7, 0, 0], 'choux-bxl-s': [40, 0, 1.2, 0, 0], 'pois-s': [25, 0, 1.5, 0, 0], 'poulet-cuisse': [10, 0.2, 0.9, 0.5, 30], dinde: [10, 0.1, 0.7, 0.6, 20], orange: [40, 0, 0.1, 0, 0], sebaste: [15, 2, 0.3, 1.2, 300], 'pangasius-s': [10, 0.5, 0.3, 0.8, 50],
    'haricots-rouges': [60, 0, 2, 0, 0], edamame: [60, 0, 2.3, 0, 0], 'patate-douce': [30, 0, 0.6, 0, 0], chicons: [20, 0, 0.3, 0, 0], 'chou-rouge': [45, 0, 0.5, 0, 0] };
  /* Références (EFSA, homme adulte) par jour */
  const MICRO55_REF = [{ k: 'ca', n: 'Calcium', u: 'mg', ref: 1000 }, { k: 'd', n: 'Vitamine D', u: 'µg', ref: 15 }, { k: 'fe', n: 'Fer', u: 'mg', ref: 11 }, { k: 'b12', n: 'Vitamine B12', u: 'µg', ref: 4 }, { k: 'o3', n: 'Oméga-3 (EPA + DHA)', u: 'mg', ref: 250 }];
  function micro55Of(pr) { if (!pr) return null; return MICRO55_ID[pr.id] || MICRO55_G[pr.g] || null; }
  function microWeek(P) {
    const t = [0, 0, 0, 0, 0]; let n = 0, unknown = 0;
    (P || plan).days.forEach(d => { if (d.partial) return; n++; d.meals.forEach(m => m.items.forEach(it => { if (it.role === 'S' || !(it.g > 0) || !it.pr) return; const v = micro55Of(it.pr); if (!v) { unknown++; return; } v.forEach((x, i) => { t[i] += x * it.g / 100; }); })); });
    return { perDay: t.map(x => n ? x / n : 0), days: n, unknown };
  }
  function microCard(P) {
    const W = microWeek(P); if (!W.days) return '';
    let h = '<div class="sec-title"><b>Micronutriments</b><span>moyenne par jour</span></div><div class="card micro55">';
    MICRO55_REF.forEach((r, i) => {
      const v = W.perDay[i], pct = Math.round(v / r.ref * 100);
      const word = pct >= 90 ? 'bien couvert' : pct >= 60 ? 'un peu court' : 'court';
      h += '<div class="mc-row"><div class="row"><span class="grow">' + r.n + '</span><span class="num">' + fmtN(v, r.u === 'µg' ? 1 : 0) + ' ' + r.u + ' / ' + fmtInt(r.ref) + '</span></div><div class="track"><i style="width:' + Math.min(100, pct) + '%"></i></div><div class="xs">' + pct + ' % · ' + word + '</div></div>';
    });
    const low = MICRO55_REF.filter((r, i) => W.perDay[i] / r.ref < 0.6).map(r => r.n.toLowerCase());
    return h + '<div class="xs muted mt">Estimations d\'après des moyennes (Ciqual), pas tes étiquettes. Références EFSA pour un homme adulte.' + (low.length ? ' Court cette semaine : ' + esc(low.join(', ')) + '. Le poisson gras (sardines, maquereau) couvre vitamine D, B12 et oméga-3 d\'un coup ; en hiver, la vitamine D vient surtout du soleil ou d\'un complément : demande à ton médecin.' : '') + '</div></div>';
  }
  /* =====================================================================
   * V5.5 — C-04 : le bilan du dimanche sur un seul écran (dans Ma semaine)
   * ===================================================================== */
  function sundaySummary() {
    const today = todayISO(); const from = addDays(today, -6); const prevFrom = addDays(today, -13);
    const ws = (a, b) => { const v = []; for (let d = a; d <= b; d = addDays(d, 1)) { const L = state.log[d]; if (L && L.w > 0) v.push(L.w); } return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null; };
    const w = ws(from, today), wp = ws(prevFrom, addDays(from, -1));
    let C = null; try { C = coachData(); } catch (e) { }
    const tdee = C && C.exp && C.exp.tdee ? Math.round(C.exp.tdee / 50) * 50 : null;
    const pDays = []; for (let d = from; d <= today; d = addDays(d, 1)) if (dayComplete(d)) pDays.push(eatenMacros(d).p);
    const pAvg = pDays.length ? Math.round(pDays.reduce((a, b) => a + b, 0) / pDays.length) : null;
    const kT = plan && plan.days.length ? Math.round(plan.days.reduce((a, d) => a + d.targets.kcal, 0) / plan.days.length / 10) * 10 : null;
    const pT = plan && plan.days.length ? Math.round(plan.days.reduce((a, d) => a + d.targets.p, 0) / plan.days.length) : null;
    const mon = weekMonday(today); const sess = state.sport.history.filter(h => h.date >= mon && h.date <= today).length;
    const km = tracks().filter(t => t.date >= from && t.date <= today).reduce((a, t) => a + (t.dist || 0), 0);
    const st = []; for (let d = from; d <= today; d = addDays(d, 1)) { const L = stepsState().log[d]; if (L) st.push(L.n); }
    const sAvg = st.length ? Math.round(st.reduce((a, b) => a + b, 0) / st.length) : null;
    const tile = (v, l) => '<div><b>' + v + '</b><span>' + l + '</span></div>';
    return '<div class="card sunday55"><div class="kicker">' + (parseDate(today).getDay() === 0 ? 'Bilan du dimanche' : 'Bilan des 7 derniers jours') + '</div><div class="sum6">' +
      tile(w != null ? fmtN(w, 1) + ' kg' : '—', 'poids moyen' + (w != null && wp != null ? ' (' + (w - wp > 0 ? '+' : w - wp < 0 ? '−' : '±') + fmtN(Math.abs(w - wp), 1) + ')' : '')) +
      tile(tdee ? fmtInt(tdee) : '—', 'kcal dépensées / jour') +
      tile(kT ? fmtInt(kT) : '—', 'kcal visées' + (pT ? ' · ' + pT + ' g prot.' : '')) +
      tile(pAvg != null ? pAvg + ' g' : '—', 'protéines / jour') +
      tile(sess + ' / 3', 'séances') +
      tile(fmtN(km / 1000, 1) + ' km', 'marchés' + (sAvg != null ? ' · ' + fmtInt(sAvg) + ' pas/j' : '')) + '</div></div>';
  }
  /* =====================================================================
   * V5.5 (R-02) — COMPOSE TON SOUPER : une protéine + un légume + un féculent, l'app calcule les quantités
   * pour ta cible du soir (moteur des recettes : protéines visées, calories, 20 g de lipides au plus).
   * ===================================================================== */
  const COMPOSE = {
    P: [['poulet-filet', 'Poulet', 'Poêlon, 1 c. à café d\'huile, {feu:vif} : lanières de 1 cm, 2 min sans toucher puis 3 min. Blanc au centre = cuit.', 150, 100, 200],
      ['dinde', 'Dinde', 'Poêlon, 1 c. à café d\'huile, {feu:vif} : dés de 1 cm, 2 min sans toucher puis 3 min. Blanc au centre = cuit.', 150, 100, 200],
      ['boeuf5', 'Bœuf 5 %', 'Poêlon SANS huile, {feu:vif} : écrase à la cuillère, 5 min. Plus aucune trace rose = cuit.', 120, 90, 150],
      ['cabillaud-s', 'Cabillaud', 'Décongelé au frigo depuis la veille. Poêlon, 1 c. à café d\'huile, {feu:moyen} : 4 min par face. La chair se détache en lamelles blanches = cuit.', 170, 120, 230],
      ['saumon', 'Saumon', 'Poêlon SANS huile, {feu:moyen} : 5 min côté peau, 2 min de l\'autre côté.', 110, 80, 130],
      ['crevettes-s', 'Crevettes', 'Décongelées sous l\'eau froide 5 min. Poêlon, 1 c. à café d\'huile, {feu:vif} : 3–4 min, roses partout = cuites.', 150, 100, 220],
      ['tofu', 'Tofu', 'Séché dans un essuie, en cubes de 1,5 cm. Poêlon, 1 c. à café d\'huile, {feu:vif} : 3 min sans toucher, retourne, 3 min.', 160, 100, 250],
      ['oeufs6', 'Œufs', 'Œufs durs : 9 min dans l\'eau bouillante de la bouilloire, puis 2 min dans l\'eau froide.', 110, 110, 165],
      ['haricots-rouges', 'Haricots rouges', 'Rincés, 3 min dans le poêlon avec le légume.', 200, 120, 260]],
    V: [['brocoli-s', 'Brocoli', 'Surgelé : dans l\'eau du féculent les 5 dernières minutes.'], ['hv-s', 'Haricots verts', 'Surgelés : dans l\'eau du féculent les 7 dernières minutes.'],
      ['epinard-s', 'Épinards', 'Portions surgelées : poêlon + 3 c. à soupe d\'eau, assiette dessus, 5 min.'], ['courgette', 'Courgette', 'Demi-rondelles de 0,5 cm, poêlon {feu:vif}, 5 min.'],
      ['poivron', 'Poivron', 'Dés de 1 cm, poêlon {feu:vif}, 4 min.'], ['chou-rouge', 'Chou rouge', 'Émincé fin, poêlon + 5 c. à soupe d\'eau + 1 c. à café de balsamique, assiette dessus, 8 min.'],
      ['chicons', 'Chicons', 'Coupés en 2, cône dur enlevé : poêlon 3 min face coupée, puis 3 c. à soupe d\'eau, assiette dessus, 8 min.'], ['carotte', 'Carottes', 'Rondelles de 0,5 cm dans l\'eau du féculent, 10 min.'],
      ['choux-bxl-s', 'Choux de Bruxelles', 'Surgelés : dans l\'eau du féculent les 8 dernières minutes.'], ['edamame', 'Edamame', 'Surgelés : dans l\'eau du féculent les 4 dernières minutes.']],
    C: [['pdt', 'Pommes de terre', 'Cubes de 2 cm dans l\'eau bouillante salée de la bouilloire : 15 min. Fourchette qui entre toute seule = cuit.', 250, 150, 400],
      ['patate-douce', 'Patate douce', 'Cubes de 2 cm dans l\'eau bouillante salée : 10 min, pas plus (elle se défait).', 250, 150, 400],
      ['spaghetti', 'Spaghetti', 'Eau bouillante salée : le temps du paquet (10–12 min).', 70, 40, 110], ['penne-compl', 'Penne complètes', 'Eau bouillante salée : le temps du paquet (11–13 min).', 70, 40, 110],
      ['couscous-perle', 'Couscous perlé', 'Eau bouillante salée : 7 min, puis égoutte.', 70, 40, 100], ['basmati', 'Riz basmati', 'Méthode pâtes : beaucoup d\'eau bouillante salée, 11 min, égoutte.', 60, 30, 100],
      ['polenta', 'Polenta', '4 fois son poids d\'eau bouillante, en pluie en remuant, {feu:doux} 5 min.', 60, 40, 100], ['haricots-rouges', 'Haricots rouges', 'Rincés, réchauffés 3 min au poêlon.', 200, 120, 260]]
  };
  function composeState() { return state.ui._compose = state.ui._compose || { P: 'poulet-filet', V: 'brocoli-s', C: 'pdt' }; }
  function composeTarget() {
    const pd = planDayFor(todayISO()); const m = pd && pd.meals.find(x => x.slot === 'din');
    if (m) return { kcal: m.mac.kcal, p: m.mac.p, from: 'ton souper prévu ce soir' };
    const T = dayTargets(state, dayTypeFor(todayISO())); return { kcal: Math.round(T.kcal * 0.33), p: Math.round(T.p * 0.32), from: 'un tiers de ta journée' };
  }
  function composeSolve() {
    const S = composeState(); const T = composeTarget();
    const P = COMPOSE.P.find(x => x[0] === S.P), C = COMPOSE.C.find(x => x[0] === S.C);
    const tpl = { id: 'compose', n: 'Mon souper composé', items: [
      { id: S.P, role: 'P', g: P[3], min: P[4], max: P[5] }, { id: S.C, role: 'C', g: C[3], min: C[4], max: C[5] },
      { id: S.V, role: 'V', g: 200 }, { id: 'huile-ev', role: 'F', g: S.P === 'boeuf5' || S.P === 'saumon' ? 0 : 4 }, { id: 'sel', role: 'S', txt: '2 pincées' }].filter(i => i.role === 'S' || i.g > 0) };
    // la protéine vise la cible ; le féculent complète les calories (recherche par dichotomie)
    let lo = 0, hi = 200, res = null;
    for (let k = 0; k < 14; k++) { const c = (lo + hi) / 2; res = solveMeal(tpl, { p: T.p, c }, state); if (res.mac.kcal > T.kcal) hi = c; else lo = c; }
    return { res, T, P, C, Vx: COMPOSE.V.find(x => x[0] === S.V) };
  }
  function openCompose() {
    const S = composeState(); const ok = id => isAllowedId(id);
    const row = (k, list, title) => '<div class="sec-title"><b>' + title + '</b></div><div class="chips">' + list.filter(x => ok(x[0])).map(x => '<button class="chip ' + (S[k] === x[0] ? 'on' : '') + '" data-a="compose-pick" data-k="' + k + '" data-v="' + x[0] + '">' + esc(x[1]) + '</button>').join('') + '</div>';
    const R = composeSolve(); const m = R.res.mac;
    const riceWeek = S.C === 'basmati' && state.week.dinners.some(id => { const d = DINNERS.find(x => x.id === id); return d && d.rice; });
    let h = '<button class="icon-btn sheet-close" data-a="close" aria-label="Fermer">' + ic('x') + '</button><h2>Compose ton souper</h2><div class="small muted">Choisis une protéine, un légume et un féculent : je calcule les quantités pour ' + esc(R.T.from) + ' (' + fmtInt(R.T.kcal) + ' kcal · ' + Math.round(R.T.p) + ' g de protéines).</div>' +
      row('P', COMPOSE.P, 'Protéine') + row('V', COMPOSE.V, 'Légume') + row('C', COMPOSE.C, 'Féculent');
    h += '<div class="sec-title"><b>Pour ce soir</b><span>poids crus</span></div><div class="group">' + R.res.items.filter(i => i.role !== 'S' && i.g > 0).map(i => '<div class="cell ing"><span class="grow">' + esc(ingName(i.pr)) + '</span><span class="q">' + fmtN(i.g, 0) + ' g' + (i.lean ? ' · ' + esc(i.label || '') : '') + '</span></div>').join('') + '</div>';
    h += '<div class="stat4 mt">' + [[fmtInt(m.kcal), 'kcal'], [Math.round(m.p) + ' g', 'protéines'], [Math.round(m.c) + ' g', 'glucides'], [fmtN(m.f, 1) + ' g', 'lipides']].map(x => '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>').join('') + '</div>';
    if (riceWeek) h += '<div class="cand-warn">' + ic('warn') + '<span>Tu as déjà un souper de riz cette semaine (au plus 1, + son reste).</span></div>';
    h += '<div class="sec-title"><b>Comment faire</b><span>2 taques, sans couvercle</span></div><ol class="guide-steps">' +
      '<li>Bouilloire — remplis-la et lance-la. Taques 1 et 2 — allume-les à vide 2–3 min (elles sont lentes).</li>' +
      '<li>Taque 1 — ' + esc(R.C[2]) + '</li><li>Taque 2 — ' + esc(R.P[2]) + '</li><li>' + esc(R.Vx[2]) + '</li>' +
      '<li>Sel, poivre, et c\'est prêt. Le légume qui va « dans l\'eau du féculent » s\'égoutte avec lui.</li></ol>';
    h += '<button class="btn block mt" data-a="compose-log">' + ic('check') + ' Noter comme mon souper de ce soir</button><button class="btn gray block" data-a="compose-keep">' + ic('star') + ' Garder dans mes repas habituels</button>' +
      '<div class="xs muted mt">« Noter » remplace ton souper prévu dans le journal (Annuler pendant 5 s). Les quantités suivent tes réglages de sèche, comme les recettes.</div>';
    openSheet(h.replace(/\{feu:([a-zé-]+)\}/g, (x, f) => 'feu ' + f), 'compose');
  }
  function composeLines() {
    const R = composeSolve();
    return R.res.items.filter(i => i.role !== 'S' && i.g > 0).map(i => ({ name: ingName(i.pr), g: i.g, kcal: Math.round(i.mac.kcal), p: i.mac.p, c: i.mac.c, f: i.mac.f, conf: 'est', key: i.id }));
  }
  function openSemaine() {
    const W = state.week; const st = weekStatus(); const today = todayISO();
    let h = '<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>🗓 Ma semaine</h2><div class="small muted">Du ' + esc(fmtDayDate(W.start)) + ' soir au ' + esc(fmtDayDate(addDays(W.start, 5))) + ' midi</div>';
    h += st === 'proposal'
      ? '<div class="banner info"><span style="font-size:var(--t-20)">✍️</span><div class="grow small"><b>Proposition à valider</b>Change un plat (3 remplaçants équivalents), échange deux soirs ou regénère. Validation automatique lundi à 8 h.</div></div>'
      : '<div class="banner"><span style="font-size:var(--t-20)">✓</span><div class="grow small"><b>' + (W.valid && W.valid.migrated ? 'Semaine en cours (courses déjà faites)' : 'Semaine validée' + (W.valid && W.valid.at ? ' le ' + esc(fmtDayDate(W.valid.at.slice(0, 10))) + (W.valid.auto ? ' (automatiquement, lundi 8 h)' : '') : '')) + '</b>Tes courses sont faites : seulement des échanges avec ce que tu as déjà (ou ce que tu achètes jeudi).</div></div>';
    h += sundaySummary(); // V5.5 (C-04)
    h += bandeauHTML();
    h += microCard(plan); // V5.5 (C-01)
    plan.days.filter(d => d.idx <= 5).forEach(d => {
      h += '<div class="sec-title"><b>' + esc(DAY_NAMES[d.key]) + ' ' + esc(fmtDayDate(d.date)) + '</b>' + (d.date === today ? '<span>aujourd\'hui</span>' : '') + '</div><div class="group wk-day">';
      ['pdj', 'dej', 'col', 'din'].forEach(sl => {
        const m = d.meals.find(x => x.slot === sl); if (!m) return;
        const r = state.days[d.date]; const done = r && r.eaten && r.eaten[sl]; const past = d.date < today || done;
        const pin = sl === 'din' && W.locked && W.locked[d.key];
        const link = sl === 'dej' && d.idx >= 1 ? '<div class="s">🔗 reste du souper de ' + esc(DAY_NAMES[DAY_KEYS[d.idx - 1]].toLowerCase()) + '</div>' : '';
        const ck = sl === 'dej' ? DAY_KEYS[d.idx - 1] : d.key; const cs = sl === 'dej' ? 'din' : sl;
        h += '<div class="cell wk-row"' + (sl === 'din' && !past ? ' data-lp="wkdin" data-k="' + d.key + '"' : '') + '><div class="grow"><div class="wk-sl">' + slotLabel(sl) + (pin ? ' · 📌 épinglé' : '') + '</div><div class="t small">' + esc(m.tpl.n) + '</div>' + link + '<div class="s">' + fmtInt(m.mac.kcal) + ' kcal · P ' + r0(m.mac.p) + ' g · L ' + r0(m.mac.f) + ' g</div>' +
          '<div class="wk-acts">' + (past ? '<span class="xs muted">' + (done ? '✓ mangé' : 'passé') + '</span>' : (sl === 'din' ? '<button class="mini pin' + (pin ? ' on' : '') + '" data-a="wk-pin" data-k="' + d.key + '" aria-label="' + (pin ? 'Désépingler' : 'Épingler') + '">' + ic('pin') + '</button><button class="mini" data-a="wk-xchg" data-k="' + d.key + '" aria-label="Échanger avec un autre soir">' + ic('swap') + '</button>' : '') + '<button class="btn sm tint" data-a="wk-change" data-k="' + ck + '" data-slot="' + cs + '">' + (sl === 'dej' ? 'Changer (souper de la veille)' : 'Changer') + '</button>') + '</div></div></div>';
      });
      h += '</div>';
    });
    if (st === 'proposal') h += '<button class="btn gray block mt" data-a="wk-regen">' + ic('refresh') + ' Tout regénérer (garde les 📌)</button><button class="btn orange block" data-a="wk-validate">' + ic('check') + ' Valider ma semaine</button><div class="xs muted center">Valider fige le plan et prépare ta liste de lundi.</div>';
    h += '<div class="xs muted mt">Appui long sur un souper (ou ⇅) pour l\'échanger avec un autre soir. 📌 épingle un souper : « Tout regénérer » le garde.</div>';
    openSheet(h, 'semaine');
  }
  function deltaTxt(v, u, dec) { const a = dec ? Math.round(Math.abs(v) * 100) / 100 : r0(Math.abs(v)); const s = !a ? '±' : v > 0 ? '+' : '−'; return s + (dec ? fmtN(a, dec) : a) + (u ? ' ' + u : ''); }
  function openWkChange() {
    const C = state.ui._wkc; if (!C) return; const idx = DAY_KEYS.indexOf(C.k);
    const din = C.slot === 'din'; const res = din ? swapCandidates(state, idx, swapOpts(idx, 'din')) : slotCandidates(state, C.k, C.slot, swapOpts(idx, C.slot, C.k));
    const list = res.list; const pages = Math.max(1, Math.ceil(list.length / 3)); C.pages = pages; const pg = Math.min(C.page || 0, pages - 1); const show = list.slice(pg * 3, pg * 3 + 3);
    const curId = din ? state.week.dinners[idx] : (plan.days.find(d => d.key === C.k).meals.find(m => m.slot === C.slot) || {}).tpl.id;
    let h = '<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>Changer ' + (din ? 'le souper' : C.slot === 'pdj' ? 'le déjeuner' : 'la collation') + ' de ' + esc(DAY_NAMES[C.k].toLowerCase()) + '</h2><div class="small muted">Actuel : <b>' + esc(dishById(curId).n) + '</b>' + (din && idx < 5 ? ' · le dîner de ' + esc(DAY_NAMES[DAY_KEYS[idx + 1]].toLowerCase()) + ' (son reste) suit' : '') + '</div>';
    if (!show.length) h += '<div class="banner warn mt"><span>ℹ️</span><div class="grow small"><b>Aucun remplaçant équivalent</b>' + (weekStatus() === 'validated' ? 'avec ce que tu as acheté. ' : '') + 'Écartés : ' + Object.keys(res.refused).map(k => res.refused[k] + ' (' + esc(k) + ')').join(', ') + '.</div></div>';
    show.forEach(c => {
      const o = din ? c.oDin : c.o, n = din ? c.din : c.mac;
      h += '<div class="card cand"><div class="row"><b class="grow">' + esc(c.t.n) + '</b>' + (c.overlap ? '<span class="b ok">' + c.overlap + ' ingrédient' + (c.overlap > 1 ? 's' : '') + ' déjà prévu' + (c.overlap > 1 ? 's' : '') + '</span>' : '') + '</div>' +
        '<div class="xs muted">' + (c.min ? '⏱ ' + c.min + ' min · ' : '') + (din ? toolIcons(c.t.tools).html + ' · ' : '') + deltaTxt(n.kcal - o.kcal, 'kcal') + ' · P ' + deltaTxt(n.p - o.p, 'g') + ' · L ' + deltaTxt(n.f - o.f, 'g') + ' · ' + (Math.abs(c.dCost) < 0.05 ? 'même prix' : deltaTxt(c.dCost, '€', 2)) + (c.thu ? ' · 🛒 à acheter jeudi' : '') + '</div>' +
        (c.warns && c.warns.length ? '<div class="cand-warn">' + ic('warn') + '<span>' + c.warns.map(esc).join(' · ') + '</span></div>' : '') +
        '<button class="btn sm block mt" data-a="wk-pick" data-id="' + c.id + '">Choisir</button></div>';
    });
    if (list.length > 3) h += '<button class="btn tint block mt" data-a="wk-more">' + ic('refresh') + ' Autre : 3 de plus (' + (pg + 1) + '/' + pages + ')</button>';
    if (list.length) h += '<div class="xs muted mt">Classés : sans avertissement d\'abord, puis ingrédients déjà prévus, moins cher, plus rapide. Tous à ± 40 kcal, protéines −3 g au plus, lipides +4 g au plus. En orange : une règle de variété, tu peux quand même choisir.</div>';
    if (din && list.length < 3) h += '<div class="xs muted mt">Ce soir-là, peu de plats respectent les vraies règles (placard le dimanche, frais après la course, riz, couscous perlé, poisson, viande rouge). Féculent ou protéine deux soirs de suite : seulement un avertissement orange. Tu peux aussi échanger avec un autre soir.</div><button class="btn tint block mt" data-a="wk-xchg" data-k="' + C.k + '">' + ic('swap') + ' Échanger avec un autre soir</button>';
    if (din && weekStatus() === 'proposal') h += '<button class="link-btn mt" data-a="swap-open" data-k="' + C.k + '">Voir toutes les recettes (choix libre avant validation)</button>';
    h += '<button class="btn gray block mt" data-a="wk-back">' + ic('chevL') + ' Ma semaine</button>';
    openSheet(h, 'wkchange');
  }
  function wkPick(id) {
    const C = state.ui._wkc; if (!C) return; const t = dishById(id); const idx = DAY_KEYS.indexOf(C.k);
    if (C.slot !== 'din') { const W = state.week; W.mealOv = W.mealOv || {}; W.mealOv[C.k + '-' + C.slot] = id; save(); state.ui._wkc = null; render(); openSemaine(); toast('✓ ' + slotLabel(C.slot) + ' de ' + DAY_NAMES[C.k].toLowerCase() + ' : ' + t.n); return; }
    const nk = DAY_KEYS[idx + 1]; const hasLunch = idx < 5 && plan.days.find(d => d.key === nk && d.meals.some(m => m.slot === 'dej'));
    openSheet('<h2>Changer pour « ' + esc(t.n) + ' » ?</h2><div class="small">Souper de ' + esc(DAY_NAMES[C.k].toLowerCase()) + ' : <b>' + esc(dishById(state.week.dinners[idx]).n) + '</b> → <b>' + esc(t.n) + '</b></div>' +
      (hasLunch ? '<div class="banner info mt"><span>🔗</span><div class="grow small"><b>Le dîner de ' + esc(DAY_NAMES[nk].toLowerCase()) + ' change aussi</b>C\'est le reste de ce souper : tu manges « ' + esc(t.n) + ' » ' + esc(DAY_NAMES[nk].toLowerCase()) + ' midi.</div></div>' : '') +
      '<button class="btn orange block mt" data-a="wk-pick-ok" data-id="' + id + '">Confirmer</button><button class="btn gray block" data-a="wk-change" data-k="' + C.k + '" data-slot="din">' + ic('chevL') + ' Retour aux remplaçants</button>');
  }
  /* Changement de souper hors « Ma semaine » (menu de la carte, Recettes) : après validation, seulement si faisable */
  function changeFeasibleIssue(idx, id) {
    if (weekStatus() !== 'validated' || !state.week.valid) return null;
    const o = swapOpts(idx, 'din'); const res = swapCandidates(state, idx, Object.assign({}, o, { budget: 0 }));
    if (res.list.some(c => c.id === id)) return null;
    const seq = state.week.dinners.slice(); seq[idx] = id; const iss = weekRuleIssues(seq, rotOpts(state)).filter(x => !weekRuleIssues(state.week.dinners, rotOpts(state)).some(y => y.code === x.code));
    if (iss.length) return iss[0].text;
    return 'Semaine validée : « ' + dishById(id).n + ' » n\'est pas un remplaçant équivalent faisable avec ce que tu as acheté' + (shopCfg().split && idx >= 4 ? ' ou ce que tu achètes jeudi' : '') + '.';
  }
  function validateWeek(auto) {
    const W = state.week; const sl = shoppingList(state, plan); const avail = {}; const sh = state.stockHave || {};
    sl.lines.forEach(l => { let a = Math.max(l.needAll, l.packs * l.pr.pk + l.invG); if (l.have) a = Math.max(a, l.needAll + l.pr.pk); if (l.stock && sh[l.id]) a = 1e9; avail[l.id] = a; });
    Object.keys(state.inventory || {}).forEach(id => { const g = state.inventory[id] && state.inventory[id].g; if (g > 0 && avail[id] == null) avail[id] = g; }); // ce qu'il te reste au kot (Stock)
    const eaten = []; plan.days.forEach(d => { const r = state.days[d.date]; if (!r) return; d.meals.forEach(m => { if ((r.eaten && r.eaten[m.slot]) || (r.postponed && r.postponed[m.slot]) || (r.missed && r.missed[m.slot])) eaten.push(d.date + '|' + m.slot); }); });
    W.status = 'validated';
    // V5.7 (ST-30) : les déjeuners / collations choisis pour finir un produit restent dans la semaine validée
    if (typeof URG_PICK !== 'undefined') { W.mealOv = W.mealOv || {}; Object.keys(URG_PICK).forEach(k => { if (!W.mealOv[k]) W.mealOv[k] = URG_PICK[k]; }); }
    W.valid = { at: new Date().toISOString(), auto: !!auto, net: Math.round(sl.totals.net * 100) / 100, list: sl.lines.filter(l => !l.have).map(l => ({ id: l.id, packs: l.packs })), avail, eaten };
  }
  function weekAuto() {
    const W = state.week;
    if (W.status === 'validated' && W.valid && !W.valid.avail) { const at = W.valid.at; validateWeek(true); W.valid.at = at; W.valid.migrated = true; } // semaine validée avant la V5.4
    if (W.status === 'proposal' && Date.now() >= mon8()) { validateWeek(true); save(true); setTimeout(() => toast('✓ Semaine validée automatiquement (lundi 8 h) : ta liste est prête'), 300); }
    if (W.proposal && !W.proposal.m && JSON.stringify(W.proposal.dinners) === JSON.stringify(W.dinners) && !Object.keys(W.mealOv || {}).length) W.proposal.m = weekMetrics(state, plan);
  }
  function prepareNextWeek() {
    let next = upcomingSunday(today()); if (daysBetween(state.week.start, next) < 7) next = addDays(state.week.start, 7);
    state.weekHist = rotHist().concat([state.week.dinners.slice()]).slice(-8);
    budRecordWeek(state.week); // V5.8 (BU-08) : estimation et ticket de la semaine qui se termine
    const nextTypes = state.flags.week55next ? Object.assign({}, OPTIMAL_WEEK) : state.week.dayTypes; // V5.6 (V55-02) : nouveau calendrier à partir de la semaine suivante
    if (state.flags.week55next) { state.flags.week55next = false; state.flags.week55 = true; }
    state.week = newWeekObj(next, (state.week.seed + 104729) % 1e9, nextTypes, state.week.walkKm, state.weekHist);
    const prio = Object.keys(prefsObj().foods).map(k => { const u = prefsObj().foods[k]; return u && u.trial && !u.trial.done ? trialDish(k) : null; }).filter(Boolean);
    state.week.dinners = rotGen(state.week.seed, state.weekHist, null, prio) || state.week.dinners;
    state.week.dinners = favBoost(state.week.dinners);
    state.week.proposal = { dinners: state.week.dinners.slice(), m: null };
    if (budVal() > 0) budgetApplyWeek(); // V5.8 (BU-03) : le budget pilote la semaine proposée (règles et sèche intactes)
    budEnsureEst();
    if (state.shop) { state.shop.checked = {}; state.shop.sent = {}; state.shop.course = 1; state.shop.move = {}; }
    state.ui.day = null;
    return next;
  }
  function weekReadyBanner() {
    if (weekStatus() !== 'proposal') return '';
    // V5.7 (ST-13, ST-34) : avant de valider, ce qu'il te reste ; et ce qu'il faudra finir cette semaine
    const sun = parseDate(todayISO()).getDay() === 0;
    return '<div class="banner info week-ready"><span style="font-size:var(--t-20)">🗓</span><div class="grow small"><b>Ta semaine est prête</b>Change, échange ou valide-la avant lundi 8 h (sinon validée automatiquement).' + budWeekReadyHTML() + stockWeekLine() +
      (sun ? '<div class="row mt" style="gap:8px;flex-wrap:wrap"><button class="btn sm gray" data-a="st-sunday">Qu\'est-ce qu\'il te reste ?</button></div>' : '') + '</div><button class="btn sm" data-a="wk-open">Voir</button></div>';
  }
  function openXchg(k) {
    const i = DAY_KEYS.indexOf(k); const today = todayISO();
    let h = '<h2>Échanger le souper de ' + esc(DAY_NAMES[k].toLowerCase()) + '</h2><div class="small muted">« ' + esc(dishById(state.week.dinners[i]).n) + ' » avec un autre soir. Les dîners du lendemain (restes) suivent.</div><div class="group mt">';
    state.week.dinners.forEach((id, j) => {
      if (j === i) return; const date = addDays(state.week.start, j); const r = state.days[date]; if (date < today || (r && r.eaten && r.eaten.din)) return;
      const why = swapEveningsIssue(state, i, j); const wr = why ? [] : swapEveningsWarns(state, i, j);
      h += '<button class="cell tap' + (why ? ' muted-row' : '') + '" data-a="swap-do" data-k="' + k + '" data-j="' + j + '"><div class="grow"><div class="t small">' + esc(DAY_NAMES[DAY_KEYS[j]]) + ' : ' + esc(dishById(id).n) + '</div>' + (why ? '<div class="s">⛔ ' + esc(why) + '</div>' : wr.length ? '<div class="cand-warn">' + ic('warn') + '<span>' + wr.map(esc).join(' · ') + '</span></div>' : '') + '</div><span class="chev">⇅</span></button>';
    });
    openSheet(h + '</div><button class="btn gray block mt" data-a="wk-back">' + ic('chevL') + ' Ma semaine</button>', 'xchg');
  }
  /* — déplacé ici depuis les autres modules (N3-17) — */
  function favBoost(dinners) {
    const last = (rotHist().slice(-1)[0]) || []; // V5.4 : un favori revient au plus une fois toutes les 2 semaines
    const favs = Object.keys(state.favs).filter(k => state.favs[k] && dishActive(DINNERS.find(d => d.id === k)) && dinners.indexOf(k) < 0 && last.indexOf(k) < 0).sort((a, b) => avgStars(b) - avgStars(a));
    let D = dinners.slice(), n = 0;
    favs.forEach(fid => {
      if (n >= 2) return;
      const cand = D.map((id, i) => ({ id, i })).filter(x => x.i >= 1 && !state.favs[x.id]).sort((a, b) => avgStars(a.id) - avgStars(b.id));
      for (const c of cand) { const T = D.slice(); T[c.i] = fid; if (dinnersValid(T, rotOpts(state))) { D = T; n++; break; } }
    });
    return D;
  }
  /* Stock réel : déduit quand on coche un repas mangé. V5.7 (ST-23, ST-32, ST-33) : par lots, le plus ancien d'abord ;
     un souper fait en double laisse un reste cuit valable 3 jours ; annuler remet les quantités dans le bon lot. */
  function applyInventory(date, slot, sign, mode) {
    const pd = planDayFor(date); if (!pd) return;
    const meal = pd.meals.find(m => m.slot === slot); if (!meal) return;
    markConsumed(meal, sign);
    stockOnMeal(date, slot, sign, meal, pd, mode);
  }
  // V4.4 : cuisiné → plus d'alerte de péremption. V5.8 (V57-01) : à part, pour le dîner de demain cuisiné ce soir (le stock, lui, n'y touche pas).
  function markConsumed(meal, sign) {
    meal.items.forEach(it => {
      if (it.role === 'S' || !it.g) return;
      if (sign > 0 && shelfDays(it.pr) <= 7) state.consumed[it.id] = todayISO();
      else if (sign < 0 && state.consumed[it.id] === todayISO()) delete state.consumed[it.id];
    });
  }
  function markConsumedFor(date, slot, sign) { const pd = planDayFor(date); const meal = pd && pd.meals.find(m => m.slot === slot); if (meal) markConsumed(meal, sign); }
  /* V5.7 (V56-02) : à droite seulement la quantité courte (« 75 g », « 150 g », « 5 g ») sur une ligne ;
     les précisions (« 3 tranches », « sans peau », « ≈ 1 c. à café », « sec · ≈ 180 g cuit ») en petit gris sous le nom. */
  function splitQty(txt) {
    txt = String(txt || '').trim();
    const SP = /^([\d½¼¾⅓⅔]+(?:[.,\/]\d+)?\s?(?:c\.\s?à\s?(?:café|soupe)|pincées?|tranches?|gousses?|poignées?|pièces?|sachets?|boîtes?|pots?|œufs?|filets?|feuilles?|brins?))(?![\p{L}])/u;
    const U = /(\d+(?:[.,]\d+)?)\s?(?:g|ml|kg|l)(?![\p{L}])/u, tidy = x => x.replace(/\s*→\s*/g, ' · ').replace(/^[\s·,]+|[\s·,]+$/g, '').trim();
    const m = /^(.*?)\s*\((.*)\)$/.exec(txt);
    if (m) {
      const a = m[1], b = m[2];
      const ma = U.exec(a); if (ma && ma.index === 0) return { q: ma[0], note: tidy([a.slice(ma[0].length), b].join(' · ')) };
      const mb = U.exec(b); if (mb) return { q: mb[0], note: tidy([a, b.replace(mb[0], '')].map(x => x.trim()).filter(Boolean).join(', ')) };
      const sa = SP.exec(a); if (sa) return { q: sa[1], note: tidy([a.slice(sa[0].length), b].map(x => x.trim()).filter(Boolean).join(' · ')) };
      return { q: a, note: tidy(b) };
    }
    const mm = U.exec(txt); if (mm && mm.index === 0) return { q: mm[0], note: tidy(txt.slice(mm[0].length)) };
    const ms = SP.exec(txt); if (ms) return { q: ms[1], note: tidy(txt.slice(ms[0].length)) }; // « 1 c. à café rase (eau) + 2 pincées » → « 1 c. à café », le reste en petit
    return { q: txt, note: '' };
  }
  function qtyPair(nameHTML, txt, cls, extra) {
    const s = splitQty(txt); const why = [extra, esc(s.note)].filter(Boolean).join(' · ');
    return '<span class="' + (cls || 'n') + '">' + nameHTML + (why ? '<span class="why">' + why + '</span>' : '') + '</span><span class="q small' + (s.q.length > 16 ? ' long' : '') + '">' + esc(s.q) + '</span>';
  }
  /* V5.5 (UX-01) : toujours le nom à gauche, la quantité à droite, en colonne alignée */
  function itemCell(it) {
    const pr = it.pr;
    if (it.role === 'S') return '<div class="cell ing">' + qtyPair(esc(ingName(pr)), it.txt, 'n', it.opt ? 'facultatif' : '') + '</div>';
    const why = [];
    if (it.label) why.push(esc(it.label));
    if (it.forced) why.push('reste à finir');
    if (it.replaced) {
      const o = getProduct(it.replaced, state);
      const auto = plan.autoSubs[it.replaced] && plan.autoSubs[it.replaced].id === it.id && !state.week.subs[it.replaced];
      const pref = PREF_SUBS[it.replaced] && PREF_SUBS[it.replaced].id === it.id && !state.week.subs[it.replaced]; // V5.4 : aliment décoché
      if (!auto) why.push(pref ? 'à la place de : ' + esc(lowerName(o.s || o.n)) + ' (décoché)' : (it.lockSub ? 'rupture : ' : '') + 'à la place de : ' + esc(lowerName(ingName(o))));
    }
    return '<button class="cell tap ing" data-a="prod" data-id="' + it.id + '" data-g="' + (it.g || 0) + '">' + thumb(it.id) + qtyPair(esc(ingName(pr)), fmtQty(pr, it.g), 'n', why.join(' · ')) + '</button>';
  }
  /* ---------- Étapes de recette (sections « ## », partage, réchauffage) ---------- */
  function lunchMealFor(meal) {
    if (!meal.nextLunch) return null;
    const d = plan.days.find(x => x.key === meal.nextLunch.day);
    return d ? d.meals.find(m => m.slot === 'dej') : null;
  }
  function partText(meal) {
    const l = lunchMealFor(meal); if (!l) return 'tout est pour ce soir';
    const a = meal.mac.kcal, b = l.mac.kcal; const pct = Math.round(a / (a + b) * 100);
    if (Math.abs(pct - 50) <= 4) return '2 parts égales (même quantité dans l\'assiette et dans la boîte)';
    return 'environ ' + pct + ' % pour ce soir (' + (pct > 50 ? 'un peu plus' : 'un peu moins') + ' de la moitié) et le reste, ' + (100 - pct) + ' %, dans la boîte pour demain';
  }
  function mealSteps(meal, mode, date) {
    // V4.3 : seules les étapes de l'aliment remplacé (rupture / choix perso) sont réécrites
    const pairs = meal.items.filter(i => i.replaced && (i.lockSub || state.week.subs[i.replaced])).map(i => ({ from: i.replaced, to: i.id }));
    return canFishRules(adaptSteps(mealStepsRaw(meal, mode, date), pairs), meal);
  }
  /* V4.4 : poisson en boîte → jamais de sel dans l'eau de cuisson (il est déjà salé) */
  function isCanFish(pr) { return !!pr && (['sardines', 'poisson-gras-conserve', 'thon'].indexOf(pr.g) >= 0 || (COOK_PROFILES[pr.id] && COOK_PROFILES[pr.id].fam === 'can')); }
  function canFishRules(steps, meal) {
    if (!meal.items.some(i => isCanFish(i.pr))) return steps;
    return steps.map(st => {
      if (!/eau/.test(st) || !/de sel/.test(st) || /Pas de sel/.test(st)) return st;
      const out = st.replace(/ \+ (?:1 c\. à café rase|1 pincée|2 pincées) de sel/g, '');
      return out === st ? st : out.replace(/\.$/, '') + '. Pas de sel : le poisson en boîte est déjà salé.';
    });
  }
  function mealTitle(meal) {
    let n = meal.tpl.n;
    meal.items.filter(i => i.replaced && (i.lockSub || state.week.subs[i.replaced])).forEach(i => {
      const A = COOK_PROFILES[i.replaced], B = COOK_PROFILES[i.id]; if (!A || !B || A.w === B.w) return;
      n = n.replace(new RegExp('\\b' + A.w + '\\b', 'i'), m => /^[A-Z]/.test(m) ? capFirst(B.w) : B.w);
    });
    meal.items.filter(i => i.replaced).forEach(i => {
      const a = TITLE_WORD[i.replaced], b = TITLE_WORD[i.id]; if (!a || !b || a === b) return;
      n = n.replace(new RegExp('(^|[^\\wàâçéèêëîïôûùüÿ])(' + a + ')(?![\\wàâçéèêëîïôûùüÿ])', 'i'), (m, pre, w) => pre + (/^[A-ZÀ-Ý]/.test(w) ? capFirst(b) : b));
    });
    return n;
  }
  function mealStepsRaw(meal, mode, date) {
    const tpl = meal.tpl; const portion = Object.fromEntries(meal.items.map(i => [i.id, i.g || 0]));
    if (mode === 'reheat') return fillSteps(tpl.reheat || [tpl.leftover || 'Réchauffe jusqu\'à ce que ce soit brûlant au centre.'], portion, portion, state);
    // V4.4 : par défaut, cuisson complète de zéro pour 1 portion ; ×2 seulement si tu choisis « Cuisiner en double »
    const batch = isBatch(date, meal);
    const st = fillSteps(batchSteps(tpl.steps, batch), batch ? (meal.cookTotals || portion) : portion, portion, state, { part: partText(meal) });
    return batch ? st : servingOnly(st);
  }
  /* V5.3 : une étape « [×2] … » ne s'affiche que si tu cuisines en double (souper + dîner de demain),
   * une étape « [×1] … » seulement pour une portion. Ex. la shakshuka : la moitié de la sauce part dans la boîte de demain. */
  function batchSteps(steps, batch) { return (steps || []).filter(x => !(batch ? /^\[×1\] / : /^\[×2\] /).test(x)).map(x => x.replace(/^\[×[12]\] /, '')); }
  function servingOnly(steps) {
    const i = steps.findIndex(x => /^## Partage/.test(x)); if (i < 0) return steps;
    const out = steps.slice(0, i);
    if (!out.some(x => /^## Service/.test(x))) out.push('## Service', 'Sers dans l\'assiette et mange chaud.');
    return out;
  }
  /* ---------- V4.4 : restes réels, cuisson en double ---------- */
  function leftoverFor(date, slot) { return (state.fridge || []).find(f => !f.used && f.for && f.for.date === date && f.for.slot === slot) || null; }
  function batchTarget(meal, date) {
    if (meal.slot !== 'din' || !meal.nextLunch) return null;
    const d = plan.days.find(x => x.key === meal.nextLunch.day); if (!d) return null;
    const r = state.days[d.date]; if (r && r.eaten && r.eaten.dej) return null;
    return { date: d.date, slot: 'dej' };
  }
  function isBatch(date, meal) { if (!date || meal.slot !== 'din' || !meal.nextLunch) return false; const r = state.days[date]; return !!(r && r.batch && r.batch.din); }
  function countSteps(steps) { return steps.filter(s => s.indexOf('## ') !== 0).length; }
  function mealCard(meal, day) {
    const tpl = meal.tpl, m = meal.mac;
    const rec = state.days[day.date]; const eaten = rec && rec.eaten && rec.eaten[meal.slot];
    let h = '<div class="card meal" data-lp="meal" data-date="' + day.date + '" data-slot="' + meal.slot + '"><div class="meal-head"><div class="grow"><div class="slot">' + SLOT_NAMES[meal.slot] + '</div><div class="title">' + esc(mealTitle(meal)) + '</div>' +
      '<div class="mline">' + (meal.estimated ? '≈ ' : '') + r0(m.kcal) + ' kcal · P ' + r0(m.p) + ' · G ' + r0(m.c) + ' · L ' + r0(m.f) + (tpl.time && meal.slot !== 'dej' ? ' · ⏱ ' + esc(tplTime(tpl)) : '') + '</div></div>' +
      logBtn(day.date, meal.slot) + '</div>';
    if (rec && rec.postponed && rec.postponed[meal.slot]) h += '<span class="tag box">⏭ Reporté à demain</span>';
    if (meal.slot === 'din' && meal.nextLunch && !eaten) { const bt = isBatch(day.date, meal); h += '<button class="tag-btn ' + (bt ? 'on' : '') + '" data-a="batch-tog" data-date="' + day.date + '">' + (bt ? '🍳 ×2 prévu : la 2e portion = dîner de ' + DAY_NAMES[meal.nextLunch.day].toLowerCase() + ' ✓' : '🍳 Cuisiner en double (×2) pour ' + DAY_NAMES[meal.nextLunch.day].toLowerCase() + ' midi ?') + '</button>'; }
    if (meal.slot === 'din' && !eaten) { // V5.3 : déjeuner à préparer la veille (overnight oats)
      const nd = planDayFor(addDays(day.date, 1)); const pj = nd && nd.meals.find(x => x.slot === 'pdj');
      if (pj && pj.tpl && pj.tpl.veille) h += '<span class="tag box">🌙 Ce soir : prépare le déjeuner de demain (' + esc(pj.tpl.n.split(' (')[0]) + ', 3 min)</span>';
    }
    if (meal.slot === 'dej') { const lo = leftoverFor(day.date, 'dej'); h += lo ? '<span class="tag box">📦 Reste prêt au frigo (cuisiné ×2 ' + esc(fmtDayDate(lo.from.date).toLowerCase()) + ')</span>' : '<span class="tag cook">🍳 À cuisiner (pas de reste noté)</span>'; }
    h += prepLine(meal, day.date);
    h += '<div class="ing">' + meal.items.map(it => itemCell(it)).join('') + '</div>';
    if (meal.slot === 'din') {
      h += '<div class="row mt"><button class="btn grow" data-a="cook-open" data-date="' + day.date + '">' + ic('pot') + ' Mode cuisine</button><button class="btn tint" data-a="swap-open" data-k="' + day.key + '">' + ic('swap') + ' Changer de plat</button></div>';
      if (day.date >= todayISO() && day.date <= addDays(todayISO(), 1)) { const wr = wasteRisk(tpl.id, day.date); if (wr.length) h += '<div class="alert-or mt"><span>⏳</span><div><b>' + esc(wr.map(r => r.n.replace(/^Delhaize\s+/i, '')).join(' et ')) + ' : à manger ' + (wr.some(r => r.d <= 0) ? 'aujourd\'hui' : 'au plus tard demain') + '</b>Ou congèle-le si tu changes de plat.</div></div>'; }
      const steps = mealSteps(meal, 'cook', day.date); const bt = isBatch(day.date, meal);
      h += '<details class="steps-d"><summary>Recette pas à pas · ' + countSteps(steps) + ' étapes (' + (bt ? '×2 : 2 portions' : '1 portion, de zéro') + ')</summary>' + mepHTML(meal, day.date, bt) + stepsHTML(steps) + '</details>';
      if (tpl.tip || (day.idx >= 2 && meal.items.some(i => i.pr.cold))) h += '<details class="more"><summary>Astuce</summary>' + (tpl.tip ? '<div class="tip">💡 ' + esc(tpl.tip) + '</div>' : '') + (day.idx >= 2 && meal.items.some(i => i.pr.cold) ? '<div class="tip">🧊 Frais acheté dimanche : vérifie la date.</div>' : '') + '</details>';
    } else if (meal.slot === 'dej' && leftoverFor(day.date, 'dej')) {
      h += '<button class="btn tint block" data-a="cook-open" data-date="' + day.date + '" data-slot="dej">Réchauffer pas à pas (5 min)</button>';
      h += '<details class="steps-d"><summary>Réchauffage sur la taque</summary>' + stepsHTML(mealSteps(meal, 'reheat', day.date)) + '</details>';
    } else if (meal.slot === 'dej') {
      const steps = mealSteps(meal, 'cook', day.date);
      h += '<button class="btn tint block" data-a="cook-open" data-date="' + day.date + '" data-slot="dej">' + ic('pot') + ' Mode cuisine</button>';
      h += '<details class="steps-d"><summary>Recette pas à pas · ' + countSteps(steps) + ' étapes (1 portion, de zéro)</summary>' + mepHTML(meal, day.date, false) + stepsHTML(steps) + '</details>';
    } else {
      const steps = mealSteps(meal, 'cook', day.date);
      if (meal.slot === 'pdj') h += '<button class="btn tint block" data-a="cook-open" data-date="' + day.date + '" data-slot="pdj">' + ic('pot') + ' Mode cuisine</button>';
      h += '<details class="steps-d"><summary>Préparation · ' + countSteps(steps) + ' étapes</summary>' + mepHTML(meal, day.date, false) + stepsHTML(steps) + '</details>';
    }
    if (rec && rec.skip && rec.skip[meal.slot]) h += '<div class="tip small">🍽 Remplacé par un repas hors-plan · touche ✓ pour rétablir le plan.</div>';
    else if (day.date >= todayISO()) h += '<button class="link-btn mt" data-a="meal-skip" data-date="' + day.date + '" data-slot="' + meal.slot + '">' + ic('plate') + ' Je mange autre chose / ailleurs</button>';
    if (meal.slot !== 'dej') h += marmitonRow(tpl.id);
    return h + '</div>';
  }
  function marmitonRow(id) {
    const u = marmitonUrl(id); if (!u) return '';
    return '<div class="row mt" style="align-items:center"><div class="grow xs muted">Photos et avis d\'une recette proche (recherche Marmiton). Ta recette ici reste la référence : sans lactose, sans amande, sans champignon.</div><a class="btn sm gray" href="' + esc(u) + '" target="_blank" rel="noopener">Voir sur Marmiton ↗</a></div>';
  }
  function openMealSheet(date, slot) {
    const pd = planDayFor(date); if (!pd) return;
    const meal = pd.meals.find(m => m.slot === slot); if (!meal) return;
    openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button>' + mealCard(meal, pd).replace('class="card meal"', 'class="meal"'));
  }
  /* ---------- Échange de repas ---------- */
  function openSwap(key) {
    const idx = DAY_KEYS.indexOf(key); const cur = state.week.dinners[idx];
    let h = '<h2>Échanger le souper de ' + DAY_NAMES[key].toLowerCase() + '</h2><div class="small muted">Le dîner du lendemain (les restes) suit automatiquement. La liste de courses se recalcule.</div>';
    h += '<div class="sec-title">Avec un autre jour de la semaine</div><div class="group">' + state.week.dinners.map((id, i) => i === idx ? '' : '<button class="cell tap" data-a="swap-do" data-k="' + key + '" data-j="' + i + '"><div class="grow"><div class="t">' + DAY_NAMES[DAY_KEYS[i]] + '</div><div class="s">' + esc(DINNERS.find(d => d.id === id).n) + '</div></div><span class="chev">⇄</span></button>').join('') + '</div>';
    const others = DINNERS.filter(d => state.week.dinners.indexOf(d.id) < 0);
    h += '<div class="sec-title">Par une autre recette</div><div class="group">' + others.map(d => '<button class="cell tap" data-a="swap-tpl" data-k="' + key + '" data-id="' + d.id + '"><div class="grow"><div class="t">' + esc(d.n) + '</div><div class="s">⏱ ' + esc(tplTime(d)) + '</div></div><span class="chev">›</span></button>').join('') + '</div>';
    h += '<button class="btn tint block mt" data-a="meal-skip" data-date="' + addDays(state.week.start, idx) + '" data-slot="din">' + ic('plate') + ' Je mange ailleurs ce soir (hors-plan)</button>';
    h += '<button class="btn gray block" data-a="close">Annuler</button>';
    openSheet(h);
  }
  /* ---------- Finir mes restes ---------- */
  function openLeftovers() {
    const sel = state.ui._left || (state.ui._left = { day: guessLeftDay(), items: {} });
    const inv = Object.keys(state.inventory).filter(id => state.inventory[id].g > 0 && CAT_INDEX[id] && !CAT_INDEX[id].stock);
    const common = ['poulet-filet', 'poulet-aig', 'poulet-cuisse', 'dinde', 'colin-s', 'pdt', 'courgette', 'poivron', 'brocoli-f', 'carotte', 'fb-sl', 'skyr-sl', 'oeufs6', 'tofu', 'epinard-s', 'hv-s'];
    const ids = Array.from(new Set(inv.concat(common))).filter(id => isAllowedId(id));
    let h = '<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>🥡 Finir mes restes</h2><div class="small muted">Coche ce qu\'il te reste au frigo. L\'app choisit le souper qui les utilise et ajuste les quantités (souper + dîner du lendemain).</div>' +
      '<label class="f mt"><span>Pour le souper de</span><select id="left-day">' + DAY_KEYS.slice(0, 5).map(k => '<option value="' + k + '" ' + (sel.day === k ? 'selected' : '') + '>' + DAY_NAMES[k] + '</option>').join('') + '</select></label>' +
      '<div class="group">' + ids.map(id => {
        const pr = getProduct(id, state); const on = sel.items[id] != null;
        const def = state.inventory[id] ? r0(state.inventory[id].g) : (pr.unit ? pr.unit * 2 : 200);
        return '<div class="cell"><button class="check ' + (on ? 'on' : '') + '" data-a="left-toggle" data-id="' + id + '" data-def="' + def + '"></button>' + thumb(id) + '<div class="grow"><div class="t small">' + esc(pn(pr.n)) + '</div>' + (state.inventory[id] ? '<div class="s">en stock : ' + r0(state.inventory[id].g) + ' g</div>' : '') + '</div>' +
          (on ? '<input type="number" inputmode="numeric" style="max-width:90px" value="' + sel.items[id] + '" data-c="left-g" data-id="' + id + '"><span class="small muted">g</span>' : '') + '</div>';
      }).join('') + '</div>';
    const picks = Object.keys(sel.items);
    if (picks.length) {
      const ranked = rankDinnersForLeftovers(picks);
      h += '<div class="sec-title">Soupers proposés</div>' + ranked.slice(0, 3).map(r => '<div class="card"><div class="b600">' + esc(r.tpl.n) + '</div><div class="small muted">Utilise : ' + (r.used.length ? r.used.map(id => esc(pn(getProduct(id, state).n))).join(', ') : 'aucun de tes restes directement') + '</div><button class="btn sm mt" data-a="left-apply" data-id="' + r.tpl.id + '">Choisir</button></div>').join('');
    }
    openSheet(h);
  }
  function guessLeftDay() { const i = daysBetween(state.week.start, todayISO()); return i >= 0 && i <= 4 ? DAY_KEYS[i] : 'jeu'; }
  function rankDinnersForLeftovers(ids) {
    return DINNERS.map(tpl => {
      const used = []; let score = 0;
      ids.forEach(id => {
        const pr = CAT_INDEX[id];
        const exact = tpl.items.find(i => i.id === id && i.role !== 'S');
        const same = tpl.items.find(i => i.role !== 'S' && CAT_INDEX[i.id] && CAT_INDEX[i.id].g === pr.g);
        if (exact) { score += 3; used.push(id); } else if (same) { score += 2; used.push(id); }
      });
      if (state.week.dinners.indexOf(tpl.id) >= 0) score += 0.2;
      return { tpl, used, score };
    }).sort((a, b) => b.score - a.score);
  }
  /* ---------------------------------------------------------------------
   * ONGLET COURSES (liste · stock · catalogue)
   * --------------------------------------------------------------------- */
  function productLink(id) {
    const pr = getProduct(id, state); const own = state.urlOverrides && state.urlOverrides[id];
    if (own) return { url: own, kind: 'user', txt: 'ton lien enregistré' };
    if (pr.url) return { url: pr.url, kind: 'direct', txt: '✓ Lien direct vérifié (page produit ouverte le 30/11/2026, pas de 404)' };
    const q = (pr.n + ' ' + (pr.u || '')).replace(/[~±()]/g, ' ').replace(/\s+/g, ' ').trim();
    return { url: 'https://www.delhaize.be/fr/search?q=' + encodeURIComponent(q), kind: 'search', txt: '🔎 Lien de recherche exacte (marque + nom + poids) : pas de fiche directe vérifiable à 100 %' };
  }
  function extLink(id) { return '<a class="mini ext" data-a="ext" href="' + esc(productLink(id).url) + '" target="_blank" rel="noopener" aria-label="Voir sur Delhaize.be">' + (productLink(id).kind === 'search' ? 'Delhaize 🔎' : 'Delhaize ↗') + '</a>'; }
  /* V5.4 (V53-07) : prix relevé à confirmer en magasin → badge jusqu'à ce que tu le corriges (Corriger le prix) */
  function chkBadge(id) { const pr = CAT_INDEX[id]; return pr && pr.chk && !(state.priceOverrides && state.priceOverrides[id]) ? ' · <button class="chk-b" data-a="editprice" data-id="' + id + '" aria-label="Prix à vérifier : corriger le prix">' + ic('tag') + ' prix à vérifier</button>' : ''; }
  function itemRow(l, isStock) {
    const pr = l.pr; const net = l.cost - l.discount; const store = state.ui.storeMode;
    let sub = l.packs + ' × ' + esc(pr.u);
    if (l.needG > 0) sub += ' · besoin ' + (pr.g === 'oeufs' ? Math.round(l.needG / pr.unit) + ' œufs' : pr.g === 'lait' ? l.needG + ' ml' : amountTxt(pr, l.needG, true));
    if (l.invG > 0) sub += ' (déjà ' + l.invG + ' g)';
    const tags = [];
    if (l.rate) tags.push('<span class="sp">−10 %</span>');
    if (pr.promo) tags.push('<span class="pr">' + esc(pr.promo) + '</span>');
    if (l.freezeTip) tags.push('<span class="pr">à cuisiner ' + esc(DAY_NAMES[l.lastCookDay].toLowerCase()) + ' au plus tard</span>');
    if (chkBadge(l.id)) tags.push('<span class="pr">' + ic('tag') + ' prix à vérifier en magasin</span>');
    let side = '<button class="price-btn" data-a="editprice" data-id="' + l.id + '">' + (pr.st === 'e' ? '≈ ' : '') + euro(net) + '</button>';
    if (isStock) side += '<button class="mini ' + (l.have ? 'on' : '') + '" data-a="have" data-id="' + l.id + '">' + (l.have ? '✓ J\'en ai' : 'J\'en ai') + '</button>';
    if (!l.have && store) side += '<button class="mini" data-a="rupture" data-id="' + l.id + '">Rupture ?</button>';
    side += extLink(l.id);
    return '<div class="item' + (l.checked ? ' checked' : '') + (l.have ? ' have-on' : '') + '" data-a="check" data-id="' + l.id + '"><span class="box"></span>' +
      '<button data-a="prod" data-id="' + l.id + '" aria-label="Fiche produit">' + thumb(l.id) + '</button>' +
      '<div class="main"><div class="name">' + (RECO[l.id] ? '<span class="star" title="' + esc(RECO[l.id].why) + '">★</span>' : '') + esc(pn(pr.n)) + '</div><div class="sub">' + sub + '</div>' + (tags.length ? '<div class="meta">' + tags.join(' · ') + '</div>' : '') + '</div><div class="side">' + side + '</div></div>';
  }
  /* ---------- Mois complet ---------- */
  function amountTxt(pr, g, pinch) {
    if (g < 1 && pr.g !== 'oeufs' && pr.g !== 'lait' && !(pr.unit && pr.unitLabel)) return g >= 0.5 ? '< 1 g' : g > 0 || pinch ? 'une pincée' : '0 g'; // V5.6 (V55-05) : plus de « besoin 0 g » pour les épices
    g = Math.round(g);
    if (pr.g === 'oeufs') return Math.round(g / pr.unit) + ' œufs';
    if (pr.g === 'lait') return g >= 1000 ? fmtN(g / 1000, 1) + ' L' : g + ' ml';
    if (pr.unit && pr.unitLabel) return Math.round(g / pr.unit) + ' ' + pr.unitLabel + (g / pr.unit >= 1.5 ? 's' : '') + ' (' + (g >= 1000 ? fmtN(g / 1000, 1) + ' kg' : g + ' g') + ')';
    return g >= 1000 ? fmtN(g / 1000, 2) + ' kg' : g + ' g';
  }
  /* ---------- Stock réel ---------- */
  function viewStock() {
    const ids = Object.keys(state.inventory).filter(id => CAT_INDEX[id]).sort((a, b) => state.aisleOrder.indexOf(CAT_INDEX[a].r) - state.aisleOrder.indexOf(CAT_INDEX[b].r));
    let h = '<div class="card"><div class="small muted">Se remplit quand tu termines tes courses, se vide quand tu coches un repas. La liste n\'achète que ce qui manque.</div>' +
      '<button class="btn tint block" data-a="inv-add">' + ic('plus') + ' Ajouter un produit</button></div>';
    if (!ids.length) return h + '<div class="card small muted">Ton stock est vide. Il se remplit avec le bouton « Courses terminées » en bas de ta liste, ou avec « Ajouter ».</div>';
    h += '<div class="group">' + ids.map(id => {
      const pr = getProduct(id, state); const g = r0(state.inventory[id].g);
      const step = pr.unit && pr.g === 'oeufs' ? pr.unit : (pr.pk >= 500 ? 50 : 10);
      const label = pr.g === 'oeufs' ? Math.round(g / pr.unit) + ' œufs' : pr.g === 'lait' ? g + ' ml' : g + ' g';
      const ex = invExp(id); const dl = ex ? daysBetween(todayISO(), ex) : null;
      const expChip = '<label class="exp-chip' + (dl != null && dl <= 2 ? ' soon' : '') + '">⏳ ' + (ex ? (dl < 0 ? 'dépassé' : dl === 0 ? 'aujourd\'hui' : dl === 1 ? 'demain' : esc(fmtDayDate(ex))) : 'date ?') + '<input type="date" data-c="inv-exp" data-id="' + id + '" value="' + (ex || '') + '" aria-label="Date de péremption"></label>';
      return '<div class="cell">' + thumb(id) + '<div class="grow"><div class="t small">' + esc(pn(pr.n)) + '</div><div class="s">' + label + (g <= 0 ? ' · épuisé' : '') + ' ' + expChip + '</div></div>' +
        '<div class="stepper"><button data-a="inv-step" data-id="' + id + '" data-d="-' + step + '">' + ic('minus') + '</button><button data-a="inv-step" data-id="' + id + '" data-d="' + step + '">+</button></div><button class="icon-btn" data-a="inv-edit" data-id="' + id + '">' + ic('edit') + '</button></div>';
    }).join('') + '</div>';
    return h;
  }
  function openInvEdit(id, isNew) {
    let h = '<h2>' + (isNew ? 'Ajouter au stock' : 'Quantité en stock') + '</h2>';
    if (isNew) h += '<label class="f"><span>Produit</span><select id="inv-id">' + CATALOGUE.map(p => '<option value="' + p.id + '">' + esc(pn(p.n)) + '</option>').join('') + '</select></label>';
    else h += '<div class="b600">' + esc(pn(getProduct(id, state).n)) + '</div>';
    const g = !isNew && state.inventory[id] ? r0(state.inventory[id].g) : '';
    h += '<label class="f"><span>Quantité (g, ml ; pour les œufs : 50 g par œuf)</span><input type="number" inputmode="numeric" id="inv-g" value="' + g + '"></label>' +
      '<button class="btn block" data-a="inv-save" data-id="' + (id || '') + '">Enregistrer</button>' + (!isNew ? '<button class="btn red block" data-a="inv-del" data-id="' + id + '">Ne plus suivre ce produit</button>' : '') + '<button class="btn gray block" data-a="close">Annuler</button>';
    openSheet(h);
  }
  /* ---------- Rupture ---------- */
  function originOf(id) {
    const user = state.week.subs || {};
    for (const k in user) if (user[k] && user[k].id === id) return k;
    for (const k in plan.autoSubs) if (plan.autoSubs[k].id === id) return k;
    return id;
  }
  /* V4.3 — rupture en magasin : 2 à 3 remplaçants prêts, seul cet article change (liste + étapes de cuisson) */
  function roleOf(id) { for (const d of plan.days) for (const m of d.meals) { const it = m.items.find(i => i.id === id || i.replaced === id); if (it) return it.role; } return null; }
  function openRupture(id) {
    const sl = shoppingList(state, plan);
    const line = sl.lines.find(l => l.id === id);
    const origin = originOf(id); const pr = getProduct(id, state); const po = getProduct(origin, state);
    const role = roleOf(origin) || roleOf(id);
    const need = line ? Math.max(line.needAll, 1) : 100;
    const curSub = state.week.subs[origin];
    const baseNeed = curSub && curSub.id === id ? Math.round(need / Math.max(0.05, lockFactor(po, pr, role))) : need;
    const prep = preparedSubs(origin, baseNeed, state, role).filter(a => a.id !== id);
    const keep = role === 'P' || po.key === 'p' ? 'protéines' : role === 'C' || po.key === 'c' ? 'glucides' : 'calories';
    let h = '<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>🚫 « ' + esc(pr.n.replace(/^Delhaize\s+/i, '')) + ' » indisponible ?</h2>' +
      '<div class="small muted">Remplaçants prêts chez Delhaize. Seule cette ligne de ta liste et ses étapes de cuisson changent ; tes autres articles (même cochés) restent identiques. Quantité recalculée pour garder tes ' + keep + '.</div>';
    if (!prep.length) h += '<p class="small">Aucun remplaçant compatible dans le catalogue.</p>';
    prep.forEach((a, i) => {
      h += '<div class="card rsub"><div class="row">' + thumb(a.id) + '<div class="grow"><div class="b600">' + (i === 0 ? '⭐ ' : '') + esc(pn(a.pr.n)) + '</div>' +
        '<div class="small"><b>' + esc(fmtQty(a.pr, a.g)) + '</b> pour la semaine <span class="muted">(au lieu de ' + esc(fmtQty(po, baseNeed)) + ')</span> · ' + a.packs + ' × ' + esc(a.pr.u) + ' · <b>' + (a.pr.st === 'e' ? '≈ ' : '') + euro(a.cost) + '</b></div>' +
        '<div class="xs muted">' + (keep === 'protéines' ? 'Protéines identiques (' + a.p + ' g)' : keep === 'glucides' ? 'Glucides identiques' : 'Calories proches') + (a.dk ? ' · ' + (a.dk > 0 ? '+' : '−') + Math.abs(a.dk) + ' kcal sur la semaine' : '') + (a.cook ? ' · 🍳 ' + esc(a.cook) : '') + '</div></div></div>' +
        '<div class="row mt"><button class="btn sm orange grow" data-a="rsub" data-from="' + origin + '" data-to="' + a.id + '">Je prends celui-ci</button>' + extLink(a.id) + '</div></div>';
    });
    const alts = alternativesFor(id, line ? line.needG : 100, state).filter(a => (origin === id || a.id !== origin) && !prep.some(x => x.id === a.id));
    if (alts.length) h += '<details class="more"><summary>Autres options (recalcule toute la journée)</summary>' + alts.map(a => '<div class="alt">' + thumb(a.id) + '<div class="main"><div class="b600">' + esc(pn(a.pr.n)) + '</div><div class="small muted">≈ ' + esc(fmtQty(a.pr, a.g)) + ' · ' + a.packs + ' × ' + esc(a.pr.u) + ' · <b>' + euro(a.cost) + '</b></div></div><button class="btn sm" data-a="dosub" data-from="' + origin + '" data-to="' + a.id + '">Choisir</button></div>').join('') + '</details>';
    const coreUse = plan.days.some(d => d.meals.some(m => m.items.some(i => i.id === id && (i.role === 'P' || i.role === 'C'))));
    if (pr.key === 'w' && !coreUse) h += '<button class="btn gray block" data-a="dosub" data-from="' + origin + '" data-to="">Je fais sans (retiré des recettes)</button>';
    if (curSub) h += '<button class="btn gray block" data-a="unsub" data-from="' + origin + '">Revenir à ' + esc(po.n) + '</button>';
    openSheet(h, null);
  }
  /* ---------- Prix ---------- */
  function openPrice(id) {
    const pr = getProduct(id, state); const base = CAT_INDEX[id]; const s = priceStatusLabel(pr);
    let h = '<h2>Prix</h2><div class="b600">' + esc(pn(pr.n)) + '</div><p class="small"><span class="b ' + s.cls + '">' + esc(s.txt) + '</span></p>' +
      '<p class="small muted">Prix relevé : ' + euro(base.pr) + ' pour ' + esc(base.u) + (base.st === 'e' ? ' (estimé)' : '') + '.</p>' +
      '<label class="f"><span>Prix réel en rayon pour ' + esc(pr.u) + ' (€)</span><input id="price-in" type="number" inputmode="decimal" step="0.01" min="0" value="' + pr.pr.toFixed(2) + '"></label>' +
      '<button class="btn block" data-a="saveprice" data-id="' + id + '">Enregistrer ce prix</button>';
    if (state.priceOverrides[id]) h += '<button class="btn gray block" data-a="resetprice" data-id="' + id + '">Revenir au prix relevé</button>';
    h += '<button class="btn gray block" data-a="close">Annuler</button>';
    openSheet(h);
    setTimeout(() => { const i = $('#price-in'); if (i) { i.focus(); i.select(); } }, 80);
  }
  /* ---------- Catalogue ---------- */
  function viewCatalogue() {
    const f = state.ui.catFilter;
 let h = '<button class="card slim-row" style="width:100%;text-align:left;font:inherit;color:inherit" data-a="foods-open"><span style="font-size:var(--t-20)">⭐</span><div class="grow"><div class="t">Mes aliments</div><div class="s">' + Object.keys(foodsState()).length + ' scannés ou saisis · analyse, journal rapide, recettes</div></div><span class="arrow-btn">↗</span></button>';
    h += '<div class="card"><input type="search" id="cat-search" placeholder="Rechercher" data-c="search">' +
      '<div class="chips mt">' + [['tous', 'Tous'], ['reco', '★ Recommandés'], ['prixe', 'Prix estimés'], ['macrov', 'Vérifiés'], ['photo', 'Sans photo'], ['corr', 'Corrigés']].map(c => '<button class="chip ' + (f === c[0] ? 'on' : '') + '" data-a="catfilter" data-f="' + c[0] + '">' + c[1] + '</button>').join('') + '</div>' +
      '<label class="row mt small"><span class="toggle"><input type="checkbox" data-c="showexcl" ' + (state.ui.showExcl ? 'checked' : '') + '><span></span></span><span class="grow">Afficher les produits exclus (allergie, champignons, riches en lactose…) : ' + CATALOGUE.filter(c => !isAllowed(c)).length + '</span></label>' +
      '<div class="xs muted mt">' + CATALOGUE.filter(c => isAllowed(c)).length + ' produits · prix du ' + esc(fmtDayDate(CATALOGUE_DATE)) + ' · ★ = meilleur choix de sa famille · ≈ = prix estimé</div></div>';
    state.aisleOrder.forEach(rid => {
      const prods = CATALOGUE.filter(p => p.r === rid).map(p => getProduct(p.id, state)).filter(pr => {
        if (f === 'reco') return !!RECO[pr.id];
        if (f === 'prixe') return pr.st === 'e';
        if (f === 'macrov') return pr.ms !== 'e';
        if (f === 'photo') return !imgFor(pr.id);
        if (!state.ui.showExcl && !isAllowed(pr)) return false;
        if (f === 'corr') return pr.st === 'u' || pr.ms === 'label' || pr.ms === 'off';
        return true;
      }).sort((a, b) => (!!RECO[b.id]) - (!!RECO[a.id]));
      if (!prods.length) return;
      h += '<div class="sec-title cat-sec"><span>' + (RAYON_EMOJI[rid] || '') + ' ' + esc(RAYONS.find(r => r.id === rid).n) + '</span></div><div class="group">' + prods.map(pr => {
        const ppk = pr.pr / pr.pk * 1000;
        return '<button class="cell tap prod-row" data-a="prod" data-id="' + pr.id + '" data-s="' + esc((pr.n + ' ' + pr.id + ' ' + brandOf(pr)).toLowerCase()) + '">' + thumb(pr.id) + '<div class="grow"><div class="t">' + (RECO[pr.id] ? '<span class="star">★</span>' : '') + esc(pn(pr.n)) + dietBadges(pr) + '</div><div class="s">' + esc(pr.u) + ' · ' + euro(ppk) + (pr.g === 'lait' ? '/L' : '/kg') + (pr.promo ? ' · <span style="color:var(--warn)">' + esc(pr.promo) + '</span>' : '') + '</div></div><div class="right"><b>' + (pr.st === 'e' ? '≈ ' : '') + euro(pr.pr) + '</b><div>' + nsBadge(pr.ns) + '</div></div></button>';
      }).join('') + '</div>';
    });
    return h;
  }
  function applyCatalogueFilter() { const inp = $('#cat-search'); if (!inp) return; inp.value = state.ui._q || ''; filterCatalogue(state.ui._q || ''); }
  function filterCatalogue(q) { q = q.trim().toLowerCase(); document.querySelectorAll('.prod-row').forEach(el => { el.style.display = !q || el.dataset.s.indexOf(q) >= 0 ? '' : 'none'; }); }
  /* ---------------------------------------------------------------------
   * FICHE PRODUIT
   * --------------------------------------------------------------------- */
  function portionFor(id) { for (const d of plan.days) for (const m of d.meals) { const it = m.items.find(i => i.id === id && i.g); if (it) return it.g; } return null; }
  function fullNutrition(pr) {
    const o = state.off[pr.id]; const ex = EXTRA[pr.id] || { x: [null, null, null, null] };
    if (o && o.nutri && pr.ms === 'off') { const n = o.nutri; return { src: 'off', rows: { kcal: n.kcal, p: n.p, c: n.c, sugars: n.sugars, f: n.f, sat: n.sat, fiber: n.fiber, salt: n.salt } }; }
    const mo = state.macroOverrides && state.macroOverrides[pr.id]; const x = (mo && mo.x) || ex.x; // V5.1 : valeurs de l'emballage si recopiées
    return { src: pr.ms === 'label' ? 'label' : 'e', xsrc: mo && mo.x ? 'label' : 'e', rows: { kcal: pr.m[0], p: pr.m[1], c: pr.m[2], sugars: x[0], f: pr.m[3], sat: x[1], fiber: x[2], salt: x[3] } };
  }
  function openProduct(id, grams, from) {
    const pr = getProduct(id, state); if (!pr) return;
    const o = state.off[id] || null; const ex = EXTRA[id] || {}; const im = imgFor(id);
    const ps = priceStatusLabel(pr);
    const portion = grams ? +grams : portionFor(id);
    const sp = superPlusRate(pr, state); const nut = fullNutrition(pr); const src = SOURCES[pr.src];
    const link = productLink(id);
    const emo = RAYON_EMOJI[pr.r] || '🛒';
    let h = '<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button>';
    h += '<div class="ph">' + (im ? '<img src="' + esc(im.url) + '" alt="" onerror="this.parentNode.innerHTML=\'' + emo + '<span class=src>Photo indisponible hors ligne</span>\'"><span class="src">' + esc(im.src) + '</span>' : emo) + '</div>';
    h += '<div class="row mt"><label class="btn tint sm grow" style="position:relative">📷 ' + (PHOTO_URLS[id] ? 'Changer ma photo' : 'Prendre une photo') + '<input type="file" accept="image/*" capture="environment" data-c="photo" data-id="' + id + '" style="position:absolute;inset:0;opacity:0"></label>' +
      '<button class="btn tint sm grow" data-a="scan-open" data-id="' + id + '">' + ic('scan') + ' Scanner</button>' + (PHOTO_URLS[id] ? '<button class="btn gray sm" data-a="delphoto" data-id="' + id + '">' + ic('trash') + '</button>' : '') + '</div>';
    h += '<h2 class="mt">' + esc(o && o.name ? o.name : pr.n) + '</h2><div class="muted small">' + esc(o && o.brand ? o.brand : brandOf(pr)) + ' · ' + esc(o && o.quantity ? o.quantity : pr.u) + '</div>';
    h += '<div>' + badgeReco(id) + badgePrice(pr) + badgeMacro(pr) + (sp ? '<span class="b sp">SuperPlus −10 %</span>' : '') + (pr.promo ? '<span class="b promo">' + esc(pr.promo) + '</span>' : '') + '</div>';
    h += '<a class="btn block mt" data-a="ext" href="' + esc(link.url) + '" target="_blank" rel="noopener">🛒 Voir sur Delhaize.be' + (link.kind === 'search' ? ' (recherche)' : '') + '</a>' +
      '<div class="center xs mt">' + (link.kind === 'direct' ? '<span class="b link-d">Lien direct vérifié</span>' : link.kind === 'user' ? '<span class="b user">Ton lien</span>' : '<span class="b link-s">Recherche Delhaize</span>') + '</div>' + dietBlockCat(pr) + (o ? offDietAlert(o) : '');
    const ppk = pr.pr / pr.pk * 1000; const uc = usefulCost(pr, state);
    const nova = o && o.nova ? { v: o.nova, s: 'ok' } : (ex.nova ? { v: ex.nova, s: 'est' } : null);
    const allergens = o && o.allergens && o.allergens.length ? { v: o.allergens.join(', '), s: 'ok' } : (o ? { v: 'aucun déclaré', s: 'ok' } : (ex.al ? { v: ex.al.join(', ') + ' (probable)', s: 'est' } : { v: 'aucun connu (à vérifier)', s: 'est' }));
    const origin = o && o.origins ? { v: o.origins, s: 'ok' } : (ex.origin ? { v: ex.origin, s: 'est' } : { v: 'Non indiquée en ligne : scanne le code-barres ou regarde l\'emballage.', s: 'est' });
    h += '<div class="sec-title">Caractéristiques</div><div class="card" style="margin-top:0"><table class="kv">' +
      '<tr><td>Prix</td><td><b>' + euro(pr.pr) + '</b> · ' + esc(pr.u) + '<br><span class="b ' + ps.cls + '">' + esc(ps.txt) + '</span></td></tr>' +
      '<tr><td>Prix au kilo</td><td>≈ ' + euro(ppk) + (pr.g === 'lait' ? ' / L' : ' / kg utilisable') + '</td></tr>' +
      '<tr><td>Prix utile</td><td>' + fmtN(uc.v, 2) + ' ' + esc(uc.unit) + '</td></tr>' +
      '<tr><td>SuperPlus (' + spName() + ')</td><td>' + (sp ? '−10 % → ' + euro(pr.pr * 0.9) : 'pas de réduction') + '</td></tr>' +
      '<tr><td>Nutri-Score</td><td>' + (o && o.ns ? nsBadge(o.ns.toUpperCase()) + ' <span class="b ok">OFF</span>' : pr.ns ? nsBadge(pr.ns) + ' <span class="xs muted">vu sur delhaize.be</span>' : 'non affiché') + '</td></tr>' +
      '<tr><td>Transformation</td><td>' + (nova ? 'NOVA ' + nova.v + ' · ' + esc(NOVA_TXT[nova.v] || '') + ' <span class="b ' + nova.s + '">' + (nova.s === 'ok' ? 'OFF' : 'estimé') + '</span>' : '—') + '</td></tr>' +
      '<tr><td>Origine</td><td>' + esc(origin.v) + (origin.s === 'ok' ? ' <span class="b ok">OFF</span>' : '') + '</td></tr>' +
      '<tr><td>Allergènes</td><td>' + esc(allergens.v) + ' <span class="b ' + allergens.s + '">' + (allergens.s === 'ok' ? 'OFF' : 'estimé') + '</span></td></tr>' +
      '<tr><td>Ingrédients</td><td>' + (o && o.ingredients ? esc(o.ingredients) : '<span class="muted">Disponibles après un scan du code-barres.</span>') + '</td></tr>' +
      (state.inventory[id] ? '<tr><td>En stock</td><td>' + r0(state.inventory[id].g) + ' g</td></tr>' : '') +
      (pr.note ? '<tr><td>Note</td><td>' + esc(pr.note) + '</td></tr>' : '') + (o && o.code ? '<tr><td>Code-barres</td><td>' + esc(o.code) + '</td></tr>' : '') + '</table></div>';
    const nr = nut.rows; const val = (v, k) => v == null ? '—' : fmtN(v * k, v * k < 10 ? 1 : 0); const k = portion ? portion / 100 : null;
    const rows = [['Énergie (kcal)', nr.kcal, ''], ['Protéines', nr.p, ' g'], ['Glucides', nr.c, ' g'], ['dont sucres', nr.sugars, ' g', 1], ['Lipides', nr.f, ' g'], ['dont acides gras saturés', nr.sat, ' g', 1], ['Fibres', nr.fiber, ' g'], ['Sel', nr.salt, ' g']];
    h += '<div class="sec-title">Valeurs nutritionnelles <span class="b ' + (nut.src === 'off' ? 'ok' : nut.src === 'label' ? 'user' : 'est') + '">' + (nut.src === 'off' ? 'Open Food Facts' : nut.src === 'label' ? 'étiquette' : 'moyennes estimées') + '</span></div>' +
      '<div class="card" style="margin-top:0"><table class="nut"><tr><th></th><th>100 g' + (pr.cf ? ' ' + (pr.key === 'c' || pr.g === 'lentilles' ? 'sec' : 'cru') : '') + '</th>' + (k ? '<th>Ta portion<br>' + r0(portion) + ' g</th>' : '') + '</tr>' +
      rows.map(rw => '<tr class="' + (rw[3] ? 'sub' : '') + '"><td>' + rw[0] + '</td><td>' + val(rw[1], 1) + (rw[1] == null ? '' : rw[2]) + '</td>' + (k ? '<td><b>' + val(rw[1], k) + (rw[1] == null ? '' : rw[2]) + '</b></td>' : '') + '</tr>').join('') + '</table>' +
      (pr.cf && portion ? '<div class="xs muted mt">' + r0(portion) + ' g ≈ ' + Math.round(portion * pr.cf / 5) * 5 + ' g une fois cuit.</div>' : '') + '</div>';
    h += '<div class="sec-title">Vérifier ou corriger</div><div class="card" style="margin-top:0">' +
      '<div class="row"><input id="ean-in" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="Code-barres" class="grow" value="' + esc((o && o.code) || pr.msCode || '') + '"><button class="btn sm" data-a="offlookup" data-id="' + id + '">Chercher</button></div><div id="off-res" class="small mt"></div>' +
      (pr.ms === 'off' ? '<button class="btn block mt" data-a="verify-label" data-id="' + id + '">' + ic('check') + ' Ces valeurs sont celles de mon emballage → badge Étiquette</button>' : '') +
      '<details' + (pr.ms === 'label' ? '' : ' open') + '><summary>Recopier l\'étiquette (pour 100 g)</summary>' + (aiCfg().key ? '<label class="btn tint block mt" style="position:relative">📷 Lire l\'étiquette avec l\'IA<input type="file" accept="image/*" capture="environment" data-c="prodlabel-photo" data-id="' + id + '" style="position:absolute;inset:0;opacity:0"></label>' : '') + '<div class="grid4">' + ['kcal', 'Prot.', 'Gluc.', 'Lip.'].map((lab, i) => '<label class="f"><span>' + lab + '</span><input id="m' + i + '" type="number" inputmode="decimal" step="0.1" value="' + pr.m[i] + '"></label>').join('') +
      ['dont sucres', 'dont saturés', 'Fibres', 'Sel'].map((lab, i) => { const fx = fullNutrition(pr).rows; const v = [fx.sugars, fx.sat, fx.fiber, fx.salt][i]; return '<label class="f"><span>' + lab + '</span><input id="mx' + i + '" type="number" inputmode="decimal" step="0.01" value="' + (v == null ? '' : v) + '" placeholder="?"></label>'; }).join('') +
      '</div><button class="btn block" data-a="savemacro" data-id="' + id + '">Enregistrer ces macros</button></details>' +
      '<button class="btn tint block" data-a="editprice" data-id="' + id + '">Corriger le prix</button>' +
      (state.macroOverrides[id] ? '<button class="btn gray block" data-a="resetmacro" data-id="' + id + '">Revenir aux valeurs moyennes</button>' : '') +
      (from === 'list' ? '<button class="btn gray block" data-a="rupture" data-id="' + id + '">Produit en rupture ?</button>' : '') + '</div>';
    h += '<div class="sec-title">Lien Delhaize.be</div><div class="card" style="margin-top:0"><div class="small muted">' + esc(link.txt) + '</div>' +
      '<div class="row mt"><input id="url-in" type="url" class="grow" placeholder="Colle ici l\'adresse de la page produit" value="' + esc((state.urlOverrides || {})[id] || '') + '"><button class="btn sm" data-a="url-save" data-id="' + id + '">OK</button></div>' +
      ((state.urlOverrides || {})[id] ? '<button class="link-btn mt" data-a="url-reset" data-id="' + id + '">Revenir au lien de l\'app</button>' : '') + '</div>';
    h += '<div class="group">' +
      (src ? '<a class="cell tap" href="' + esc(src) + '" target="_blank" rel="noopener"><span>🏷️</span><span class="grow">Page du rayon où le prix a été relevé</span><span class="chev">›</span></a>' : '') +
      (o && o.code ? '<a class="cell tap" href="https://world.openfoodfacts.org/product/' + esc(o.code) + '" target="_blank" rel="noopener"><span>🌍</span><span class="grow">Fiche Open Food Facts</span><span class="chev">›</span></a>' : '') + '</div>';
    openSheet(h);
  }
  /* ---------- V3.3 : contraintes alimentaires (catalogue + scanner) ---------- */
  function dietBadges(pr) {
    let h = '';
    if (pr.excl) h += ' <span class="b red">Exclu · ' + esc(pr.excl) + '</span>';
    if (pr.lac === 'riche') h += ' <span class="b est">Riche en lactose</span>';
    if (pr.lac === 'sans') h += ' <span class="b lac">Sans lactose</span>';
    if (pr.traces) h += ' <span class="b red">Traces fruits à coque</span>';
    return h;
  }
  function dietBlockCat(pr) {
    let h = '';
    if (pr.excl) h += '<div class="alert-red"><span>⛔</span><div><b>' + esc(pr.excl) + '</b>Ce produit n\'est jamais proposé dans tes repas ni dans tes courses.</div></div>';
    if (pr.traces) h += '<div class="alert-red"><span>⚠️</span><div><b>Traces possibles de ' + esc(pr.traces) + '</b>La fiche ne précise pas lesquels : l\'amande n\'est pas exclue. Vérifie l\'étiquette en magasin.</div></div>';
    if (pr.lac === 'riche') h += '<div class="alert-or"><span>🥛</span><div><b>Riche en lactose</b>Remplacé dans ton plan par une version sans lactose.</div></div>';
    if (pr.lac === 'sans') h += '<div class="alert-ok"><span>✓</span><div>Sans lactose</div></div>';
    return h;
  }
  /* Scanner : alerte ROUGE (amande, champignon, fruits à coque non précisés) / ORANGE (lait, lactose) */
  function offDietAlert(o) {
    if (!o) return '';
    const norm = v => String(v || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const tags = [].concat(o.allergenTags || [], o.traces || [], o.ingTags || []).map(norm).join(' ');
    const text = norm([o.name, o.ingredients, (o.allergens || []).join(' '), tags].join(' '));
    const traceTxt = norm((o.traces || []).join(' '));
    const red = [];
    if (/amande|almond|amandel|mandel|massepain|marzipan|frangipane/.test(text)) red.push(/almond|amande/.test(traceTxt) ? 'Amande (traces)' : 'Amande');
    else if (/en:nuts|fruits a coque|fruit a coque/.test(tags + ' ' + text)) red.push('Fruits à coque' + (/en:nuts/.test(traceTxt) ? ' (traces)' : '') + ' : l\'amande n\'est pas exclue');
    if (/champignon|mushroom|paddenstoel|cepe|bolet|girolle|morille|pleurote|shiitake/.test(text)) red.push('Champignon');
    let h = '';
    if (red.length) h += '<div class="alert-red"><span style="font-size:var(--t-20)">⛔</span><div><b>Attention : ' + esc(red.join(' · ')) + '</b>Allergie stricte aux amandes / pas de champignons : ne le prends pas.</div></div>';
    const lacFree = /no-lactose|lactose-free|sans lactose|lactose free|lactosevrij|laktosefrei|sin lactosa/.test(norm([o.name, (o.labels || []).join(' ')].join(' ')));
    const milkTxt = text.replace(/(lait|boisson|creme|yaourt|beurre) (de |d')?(coco|soja|avoine|riz|amande|cacahuetes?|arachides?)/g, ' ').replace(/beurre de cacahuetes?|beurre d'arachides?|creme de coco|en:coconut-milk|en:soy-milk/g, ' ');
    const milk = /en:milk|\blait\b|lactose|lactoserum|petit-lait|creme|beurre|fromage|yaourt|babeurre|\bmilk\b|whey|cream|butter|cheese|melk/.test(milkTxt);
    if (milk && !lacFree) h += '<div class="alert-or"><span style="font-size:var(--t-20)">🥛</span><div><b>Contient du lait (lactose possible)</b>Info : petites doses OK, évite les grosses quantités. Préfère une version sans lactose.</div></div>';
    else if (lacFree) h += '<div class="alert-ok"><span>✓</span><div><b>Sans lactose</b></div></div>';
    if (!red.length && !milk && !(o.ingredients || '').trim() && !(o.allergens || []).length) h += '<div class="alert-or"><span>❔</span><div>Ingrédients non renseignés sur Open Food Facts : vérifie l\'étiquette (amande, champignon, lait).</div></div>';
    return h;
  }
  async function fetchOFF(code) {
    const res = await fetch('https://world.openfoodfacts.org/api/v2/product/' + code + '.json?fields=code,product_name,product_name_fr,brands,quantity,ingredients_text_fr,ingredients_text,allergens_tags,traces_tags,ingredients_tags,labels_tags,categories_tags,additives_tags,countries_tags,serving_size,serving_quantity,product_quantity,nova_group,origins,manufacturing_places,nutriments,nutriscore_grade,image_front_url,image_front_small_url');
    const js = await res.json();
    if (!js || js.status !== 1 || !js.product) return null;
    const p = js.product, n = p.nutriments || {};
    const kcal = n['energy-kcal_100g'] != null ? n['energy-kcal_100g'] : (n['energy_100g'] != null ? n['energy_100g'] / 4.184 : null);
    const num = v => (v == null || v === '' || isNaN(v)) ? null : Math.round(Number(v) * 10) / 10;
    return {
      code, name: p.product_name_fr || p.product_name || '', brand: p.brands || '', quantity: p.quantity || '',
      ingredients: p.ingredients_text_fr || p.ingredients_text || '', allergens: (p.allergens_tags || []).map(t => ALLERGEN_FR[t] || t.replace(/^\w+:/, '')),
      cats: (p.categories_tags || []).slice(0, 40), additives: p.additives_tags || [], countries: (p.countries_tags || []).map(t => t.replace(/^\w+:/, '').replace(/-/g, ' ')).slice(0, 6).join(', '),
      serving: p.serving_size || '', servingQ: num(p.serving_quantity), prodQ: num(p.product_quantity), manuf: p.manufacturing_places || '',
      allergenTags: p.allergens_tags || [], traces: p.traces_tags || [], ingTags: (p.ingredients_tags || []).slice(0, 80), labels: p.labels_tags || [],
      nova: p.nova_group || null, origins: p.origins || p.manufacturing_places || '', ns: p.nutriscore_grade && /^[a-e]$/.test(p.nutriscore_grade) ? p.nutriscore_grade : null,
      img: p.image_front_url || null, imgSmall: p.image_front_small_url || null,
      nutri: { kcal: num(kcal), p: num(n.proteins_100g), c: num(n.carbohydrates_100g), sugars: num(n.sugars_100g), f: num(n.fat_100g), sat: num(n['saturated-fat_100g']), fiber: num(n.fiber_100g), salt: num(n.salt_100g), addedSugars: num(n['added-sugars_100g']) },
      date: todayISO()
    };
  }
  function bestCatalogueMatch(off) {
    const words = (off.name + ' ' + off.brand).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/).filter(w => w.length > 2);
    let best = null, score = 0;
    CATALOGUE.forEach(p => { const n = (p.n + ' ' + p.id).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); const s = words.reduce((a, w) => a + (n.indexOf(w) >= 0 ? 1 : 0), 0); if (s > score) { score = s; best = p.id; } });
    return best;
  }
  async function offLookup(id, code, purpose) {
    code = (code || ($('#ean-in') && $('#ean-in').value) || '').replace(/\D/g, '');
    const out = $('#off-res');
    if (code.length < 8) { if (out) out.textContent = 'Code-barres trop court.'; else toast('Code-barres trop court.'); return; }
    if (!id) { smartScan(code, purpose); return; }
    if (out) out.textContent = 'Recherche sur Open Food Facts…';
    try {
      const off = await fetchOFF(code);
      if (!off) { const msg = 'Produit ' + code + ' introuvable sur Open Food Facts.'; if (purpose === 'extra') { openExtra({ name: 'Produit ' + code }); toast(msg + ' Entre les calories à la main.'); return; } if (out) out.textContent = msg; else toast(msg); return; }
      if (purpose === 'extra') { state.ui._xoff = off; openExtraPortion(); return; }
      state.ui._off = Object.assign({ target: id || null }, off);
      showOffResult();
    } catch (e) { const msg = 'Pas de connexion, ou Open Food Facts injoignable.'; if (out) out.textContent = msg; else toast(msg); }
  }
  function showOffResult() {
    const o = state.ui._off; if (!o) return;
    const n = o.nutri; const complete = [n.kcal, n.p, n.c, n.f].every(v => v != null);
    const target = o.target || bestCatalogueMatch(o);
    openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>Trouvé sur Open Food Facts</h2>' +
      (o.imgSmall ? '<div class="ph" style="aspect-ratio:auto;height:180px"><img src="' + esc(o.img || o.imgSmall) + '" alt="" onerror="this.remove()"><span class="src">Open Food Facts</span></div>' : '') +
      '<div class="b600 mt">' + esc(o.name || 'Sans nom') + '</div><div class="small muted">' + esc(o.brand) + ' · ' + esc(o.quantity) + ' · ' + esc(o.code) + '</div>' + offDietAlert(o) +
      (complete ? '<div class="small mt">Pour 100 g : ' + n.kcal + ' kcal · P ' + n.p + ' · G ' + n.c + ' · L ' + n.f + '</div>' : '<div class="small mt" style="color:var(--warn)">Valeurs incomplètes : seules la photo et les infos seront enregistrées.</div>') +
      '<label class="f mt"><span>Associer à ce produit du catalogue</span><select id="off-target">' + CATALOGUE.map(p => '<option value="' + p.id + '" ' + (p.id === target ? 'selected' : '') + '>' + esc(pn(p.n)) + '</option>').join('') + '</select></label>' +
      '<div class="xs muted">Vérifie que c\'est le même produit, et que les valeurs sont pour l\'état où tu le pèses (sec, cru, égoutté).</div>' +
      '<button class="btn block" data-a="offuse">Utiliser ces infos</button><button class="btn gray block" data-a="close">Annuler</button>');
  }
  function cacheImage(url) { if (!url || !('caches' in window)) return; fetch(url, { mode: 'no-cors' }).then(res => caches.open('ma-seche-img').then(c => c.put(url, res))).catch(() => {}); }
