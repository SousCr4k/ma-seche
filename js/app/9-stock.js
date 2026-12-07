'use strict';
/* =====================================================================
 * Ma sèche — V5.7 : LE STOCK INTELLIGENT (écrans). La logique pure est dans js/stock.js, la table de conservation dans js/shelf.js.
 * ST-10/16 scan continu · ST-11/14/15 saisie · ST-12 courses · ST-13 inventaire du dimanche · ST-20 à ST-26 écran Stock
 * ST-30 à ST-34 liens avec le plan · ST-40 rappel du soir
 * ===================================================================== */
  const ST_LV = { vite: { dot: '🔴', cls: 'lv-vite' }, semaine: { dot: '🟠', cls: 'lv-sem' }, tient: { dot: '🟢', cls: 'lv-tient' }, stock: { dot: '⚪', cls: 'lv-stock' } };
  const ST_CAT_BTN = [['frais', 'Frais'], ['sec', 'Sec'], ['surgele', 'Surgelé'], ['conserve', 'Conserve'], ['reste', 'Reste cuit']];
  const ST_KIND = { limite: 'imprimée (limite)', pref: 'imprimée (de préférence)', est: 'estimée', def: 'estimée (défaut prudent)', base: '', none: 'sans date' };

  /* ---------- préparation à chaque affichage ---------- */
  function stockPrep() {
    const t = todayISO();
    Stock.ensure(state, t);
    state._today = t;
    state.stockUrgent = state.week && state.week.status === 'proposal' ? Stock.urgentMap(state, t, 9) : {};
  }
  /* ST-30 : produits à finir → dernier souper utile de la semaine (0 = dimanche … 4 = jeudi) */
  function stockUrgentIdx(start) {
    const t = todayISO(); const U = Stock.urgentMap(state, t, 9); const out = {};
    Object.keys(U).forEach(id => { let last = -1; for (let i = 0; i < 5; i++) if (Stock.addDays(start, i) <= U[id]) last = i; if (last >= 0) out[id] = last; });
    return out;
  }
  /* ST-23, ST-32, ST-33 : un repas coché consomme les lots ; un souper en double laisse un reste ; annuler remet tout en place */
  function stockOnMeal(date, slot, sign, meal, pd, mode) {
    const t = todayISO(); Stock.ensure(state, t);
    const r = dayRec(date); r.stockTaken = r.stockTaken || {}; r.stockLeft = r.stockLeft || {};
    if (sign < 0) {
      Stock.restore(state, r.stockTaken[slot]); delete r.stockTaken[slot];
      if (r.stockLeft[slot]) { const k = r.stockLeft[slot]; state.stock.lots = state.stock.lots.filter(l => l.k !== k); delete r.stockLeft[slot]; }
      Stock.sync(state); return;
    }
    const taken = [];
    if (slot === 'dej') {
      // le dîner est le reste du souper d'hier : on mange le reste cuit, pas les ingrédients crus
      const prev = Stock.addDays(date, -1); const pr = state.days[prev]; const lk = pr && pr.stockLeft && pr.stockLeft.din;
      const lot = lk && Stock.lotByKey(state, lk);
      if (lot) {
        const late = Stock.daysLeft(lot, t) < 0;
        taken.push({ lot: Object.assign({}, lot, { g: 0 }), g: lot.g }); lot.g = 0; state.stock.lots = state.stock.lots.filter(l => l.g > 0.5);
        r.stockTaken[slot] = taken; Stock.sync(state);
        if (late) setTimeout(() => toast('Ce reste avait plus de 3 jours : regarde, sens et goûte avant de le manger'), 300);
        return;
      }
    }
    if (mode === 'reheat') { r.stockTaken[slot] = taken; Stock.sync(state); return; } // réchauffé sans lot « Reste » (ancien reste) : rien à retirer
    // V5.8 (V57-01) : souper « en double » (choisi dans la fiche, ou « Cuisiner en double » sur la carte) → les 2 portions et un lot « Reste » ;
    // « 1 portion » → seulement ce soir, pas de reste.
    const double = slot === 'din' && !!meal.cookTotals && !!(meal.nextLunch && meal.nextLunch.items && meal.nextLunch.items.length) &&
      (mode === 'batch' || (mode == null && !!(r.batch && r.batch.din)));
    const tot = double ? meal.cookTotals : null;
    meal.items.forEach(it => { if (it.role === 'S' || !it.g) return; const g = (tot ? tot[it.id] || it.g : it.g) / ((it.pr && it.pr.ed) || 1); taken.push.apply(taken, Stock.consume(state, it.id, g, t)); });
    if (tot) Object.keys(tot).forEach(id => { if (!meal.items.some(it => it.id === id) && tot[id] > 0) taken.push.apply(taken, Stock.consume(state, id, tot[id], t)); });
    r.stockTaken[slot] = taken;
    if (double) {
      const g = meal.nextLunch.items.reduce((a, it) => a + (it.g || 0), 0);
      const lot = Stock.addLeftover(state, { tpl: meal.tpl && meal.tpl.id, name: mealTitle(meal), g: Math.round(g) }, t);
      r.stockLeft[slot] = lot.k;
    }
    Stock.sync(state);
  }
  /* ---------- petits outils d'affichage ---------- */
  function stDate(d) { return fmtDayDate ? fmtDayDate(d) : d; }
  const ST_MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  function stShort(d) { const x = parseDate(d); if (Stock.diff(todayISO(), d) > 365) return ST_MOIS[x.getMonth()] + ' ' + x.getFullYear(); return x.getDate() + ' ' + ST_MOIS[x.getMonth()]; } // V5.8 (V57-05) : « déc. 2028 » au-delà d'un an
  // V5.8 (V57-04) : « Banane rangée », « Œufs rangés », « Skyr rangé » (accord avec le premier mot du nom)
  const ST_FEM = /^(aubergine|banane|cannelle|carotte|courgette|dinde|graine|huile|lentille|mandarine|moutarde|orange|patate|polenta|pomme|pate|pâte|sardine|sauce|tomate|crevette|framboise|cacahuete|cacahuète|amande|herbe|noix|soupe|compote|confiture|salade|purée|puree|crème|creme|viande|farine|semoule|clementine|clémentine|poire|prune|cerise|fraise|olive|courge|betterave|endive|laitue|pizza|quiche|tarte|galette|boisson|bière|biere|eau|gaufre|brioche|baguette|biscotte|chips|barre|figue|datte|lasagne|omelette|escalope|cuisse|aiguillette|saucisse|tranche|boîte|boite|portion|reste)/i;
  const ST_SING_S = /^(maïs|mais|pangasius|couscous|jus|riz|bouillon|tofu|houmous|hummus|ananas|cassis|radis|anis|pois)$/i;
  function stAgree(name, word) {
    const w = String(name || '').replace(/^reste\s*:\s*/i, 'reste ').trim().split(/[\s(,:'’-]+/)[0] || '';
    const fem = ST_FEM.test(w), plur = /[sx]$/i.test(w) && !ST_SING_S.test(w) && w.toLowerCase() !== 'noix' ? true : /^noix$/i.test(w);
    return word + (fem ? 'e' : '') + (plur ? 's' : '');
  }
  function stName(id) { const p = Stock.prod(state, id); return p ? pn(p.s || p.n) : id; }
  function stQty(l) { return Stock.qtyText(Stock.prod(state, l.id), l.g, l.ut); }
  function stPill(l) {
    const u = Stock.urgency(l, todayISO()); const L = ST_LV[u.lvl];
    return '<span class="lv ' + L.cls + '"><span aria-hidden="true">' + L.dot + '</span> ' + u.word + (u.days != null ? ' · ' + Stock.daysText(u.days) : '') + '</span>';
  }
  function stDateLine(l) {
    if (l.kind === 'base') return 'stock de base, sans date';
    if (l.kind === 'none') return 'sans date · longue conservation';
    const bits = [stShort(l.end) + ' · ' + (ST_KIND[l.kind] || 'estimée')];
    if (l.opened) bits.push((l.cooked ? 'cuit' : l.place === 'frigo' && l.frozen ? 'décongelé' : 'ouvert') + ' le ' + stShort(l.opened));
    else if (l.place === 'congel') bits.push('au congélateur');
    if (l.kind === 'pref' && Stock.daysLeft(l, todayISO()) < 0) bits.push('regarde, sens, goûte : souvent encore bon');
    return bits.join(' · ');
  }
  /* repas du plan qui utilise ce produit, à partir d'aujourd'hui */
  function stPlannedUse(id, from) { // V5.8 (V57-03) : « from » = chercher à partir de ce jour (le rappel du soir regarde à partir de demain)
    if (!plan) return null; const t = from || todayISO();
    const now = from && from > todayISO() ? 0 : nowMin(); const HOUR = { pdj: 10, dej: 14, col: 17, din: 21 };
    for (const d of plan.days) { if (d.date < t) continue; for (const m of d.meals) { if (m.items.some(it => it.id === id)) { const r = state.days[d.date]; if (r && r.eaten && r.eaten[m.slot]) continue; if (d.date === t && now > HOUR[m.slot] * 60) continue; return SLOT_NAMES[m.slot] + (d.date === todayISO() ? ' d\'aujourd\'hui' : ' de ' + DAY_NAMES[d.key].toLowerCase()); } } }
    return null;
  }
  function stLots(filter) {
    const f = filter || {}; const q = Stock.norm(f.q || '').trim();
    return state.stock.lots.filter(l => l.g > 0 && l.kind !== 'base' && (!f.place || f.place === 'tout' || l.place === f.place) && (!q || Stock.norm(stName(l.id)).indexOf(q) >= 0))
      .sort((a, b) => (a.end < b.end ? -1 : a.end > b.end ? 1 : 0));
  }
  /* ---------- ST-20 à ST-26 : l'écran Stock ---------- */
  function stockView() {
    Stock.ensure(state, todayISO());
    const F = state.ui._sf || (state.ui._sf = { place: 'tout', q: '' });
    const t = todayISO();
    let h = '<div class="st-actions"><button class="btn" data-a="st-add">' + ic('plus') + ' Ajouter</button><button class="btn tint" data-a="st-scan">' + ic('scan') + ' Scanner</button>' +
      '<button class="btn tint" data-a="st-ranger">' + ic('bag') + ' Ranger mes courses</button><button class="btn gray" data-a="st-sunday">Ce qu\'il me reste</button></div>';
    const q = state.stock.queue.length;
    if (q) h += '<div class="banner info mt"><span>📶</span><div class="grow small"><b>' + q + ' code' + (q > 1 ? 's' : '') + ' à identifier</b>Lu' + (q > 1 ? 's' : '') + ' sans réseau. Ils se complètent dès que le réseau revient.</div><button class="btn sm" data-a="st-queue">Compléter</button></div>';
    // « À manger en premier » (ST-21)
    const first = stLots({}).filter(l => ['vite', 'semaine'].indexOf(Stock.urgency(l, t).lvl) >= 0).slice(0, 5);
    h += '<div class="sec-title"><b>À manger en premier</b><span>' + (first.length ? first.length : '') + '</span></div>';
    if (!first.length) h += '<div class="card small muted">Rien d\'urgent : tout ce que tu as tient au moins une semaine.</div>';
    else h += '<div class="group">' + first.map(l => {
      const use = stPlannedUse(l.id);
      return '<div class="cell st-first"><div class="grow"><div class="t">' + esc(stName(l.id)) + ' <span class="muted small nw">' + esc(stQty(l)) + '</span></div><div class="small">' + stPill(l) + '</div>' +
        (use ? '<div class="xs muted">ça ira dans : ' + esc(use) + '</div>' : '') + '</div>' +
        (use ? '' : (Stock.prod(state, l.id) && !Stock.prod(state, l.id).free ? '<button class="btn sm tint" data-a="st-find" data-id="' + esc(l.id) + '" data-g="' + Math.round(l.g) + '">Trouver un souper</button>' : '')) + '</div>';
    }).join('') + '</div>';
    // filtres (ST-22)
    h += '<div class="seg mt" role="tablist">' + [['tout', 'Tout'], ['frigo', 'Frigo'], ['placard', 'Placard'], ['congel', 'Congélateur']].map(x => '<button class="' + (F.place === x[0] ? 'on' : '') + '" data-a="st-filter" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
      '<label class="f mt"><span class="sr-only">Chercher dans le stock</span><input type="search" id="st-q" data-c="st-q" value="' + esc(F.q) + '" placeholder="Chercher" enterkeyhint="search"></label>';
    const lots = stLots(F);
    if (!lots.length) h += '<div class="card small muted">' + (state.stock.lots.some(l => l.g > 0 && l.kind !== 'base') ? 'Rien ici avec ce filtre.' : 'Ton stock est vide. Ajoute ce que tu as acheté : une phrase (« 6 œufs, 4 pommes, 2 skyr »), le scan des codes-barres, ou « Course terminée » en bas de ta liste.') + '</div>';
    const groups = [['vite', 'Vite'], ['semaine', 'Cette semaine'], ['tient', 'Tient'], ['stock', 'Stock']];
    groups.forEach(([lv, label]) => {
      const L = lots.filter(l => Stock.urgency(l, t).lvl === lv); if (!L.length) return;
      h += '<div class="sec-title"><b>' + ST_LV[lv].dot + ' ' + label + '</b><span>' + L.length + '</span></div><div class="group">' + L.map(stLotRow).join('') + '</div>';
    });
    // stock de base (ST-26)
    const base = stBaseList();
    if (base.length) h += '<details class="more card mt"><summary>Stock de base · ' + base.length + '</summary><div class="small muted">Huile, épices, sel, riz, pâtes, flocons : pas de dates. « Presque fini » l\'ajoute à ta prochaine liste.</div>' +
      '<div class="group mt">' + base.map(id => '<div class="cell"><span class="grow">' + esc(stName(id)) + '</span>' + (state.stock.base[id] === 'low' ? '<span class="small muted">sur ta liste</span>' : '<button class="btn sm gray" data-a="st-base-low" data-id="' + id + '">Presque fini</button>') + '</div>').join('') + '</div></details>';
    // compteur « Perdu » (ST-25), neutre
    const L = Stock.lostMonth(state, t);
    if (L.n) h += '<div class="xs muted center mt">' + L.n + ' produit' + (L.n > 1 ? 's' : '') + ' perdu' + (L.n > 1 ? 's' : '') + ' ce mois' + (L.eur ? ', ≈ ' + euro(L.eur) : '') + ' : de quoi ajuster la taille des courses.</div>';
    return h;
  }
  function stBaseList() {
    const ids = new Set();
    state.stock.lots.forEach(l => { if (l.g > 0 && l.kind === 'base') ids.add(l.id); });
    Object.keys(state.stockHave || {}).forEach(id => { const p = CAT_INDEX[id]; if (p && shelfIsBase(p) && state.stockHave[id]) ids.add(id); });
    Object.keys(state.stock.base).forEach(id => ids.add(id));
    return Array.from(ids).filter(id => CAT_INDEX[id]).sort((a, b) => stName(a).localeCompare(stName(b)));
  }
  /* ST-24 : quatre gestes sur chaque ligne, des zones de 44 px */
  function stLotRow(l) {
    const p = Stock.prod(state, l.id) || {}; const row = shelfRow(p);
    const openLbl = l.place === 'congel' ? 'Décongelé' : (row.cooked != null && row.open == null) ? 'Cuisiné' : 'Ouvert';
    const canOpen = !l.opened || l.place === 'congel';
    // V5.8 (V57-06) : ligne fermée d'environ 64 px (nom, quantité, pastille et « Mangé ») ; un toucher sur la ligne ouvre la date et les 3 autres gestes, sur une rangée
    const open = state.ui._stOpen === l.k;
    const more = [canOpen ? '<button class="btn sm gray" data-a="' + (l.place === 'congel' ? 'st-thaw' : 'st-open') + '" data-k="' + l.k + '">' + openLbl + '</button>' : '',
      l.place !== 'congel' ? '<button class="btn sm gray" data-a="st-freeze" data-k="' + l.k + '">Congeler</button>' : '',
      '<button class="btn sm gray" data-a="st-lose" data-k="' + l.k + '">Perdu</button>'].filter(Boolean);
    return '<div class="cell st-lot' + (open ? ' open' : '') + '" data-k="' + l.k + '">' +
      '<button class="st-main" data-a="st-row" data-k="' + l.k + '" aria-expanded="' + open + '"><span class="t">' + esc(stName(l.id)) + ' <span class="muted small nw">' + esc(stQty(l)) + '</span></span>' +
      '<span class="st-sub small">' + stPill(l) + '<span class="st-chev" aria-hidden="true">' + (open ? '▴' : '▾') + '</span></span></button>' +
      '<button class="btn sm st-eat" data-a="st-eat" data-k="' + l.k + '">' + ic('check') + ' Mangé</button>' +
      (open ? '<div class="st-more"><div class="xs muted">' + esc(stDateLine(l)) + ' · ' + SHELF_PLACES[l.place] + '</div><div class="st-gest" style="grid-template-columns:repeat(' + more.length + ',minmax(0,1fr))">' + more.join('') + '</div></div>' : '') + '</div>';
  }
  /* ---------- ST-11, ST-14, ST-15 : ajouter (une phrase, une recherche, un produit libre) ---------- */
  function openStockAdd() {
    const S = state.ui._sa || (state.ui._sa = { txt: '', lines: null, q: '', pick: null });
    let h = '<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>Ajouter au stock</h2>' +
      '<label class="f"><span>Qu\'as-tu acheté ?</span><textarea id="st-txt" rows="2" placeholder="6 œufs, 4 pommes, 2 skyr">' + esc(S.txt) + '</textarea></label>' +
      '<div class="xs muted">Tape ou dicte (micro du clavier). Sépare par des virgules.</div><button class="btn block mt" data-a="st-parse">Comprendre</button>';
    if (S.lines) {
      h += '<div class="sec-title"><b>Ce que j\'ai compris</b><span>' + S.lines.length + '</span></div><div class="group">' + S.lines.map((x, i) => {
        if (x.id) return '<div class="cell"><div class="grow"><div class="t">' + esc(stName(x.id)) + '</div><div class="xs muted">« ' + esc(x.raw) + ' » · ' + esc(Stock.qtyText(Stock.prod(state, x.id), x.g, x.ut)) + ' · ' + esc(SHELF_PLACES[shelfRow(Stock.prod(state, x.id)).place]) + '</div></div><button class="icon-btn" data-a="st-line-del" data-i="' + i + '" aria-label="Retirer cette ligne">' + ic('x') + '</button></div>';
        return '<div class="cell st-unknown"><div class="grow"><div class="t">' + esc(x.name) + ' <span class="xs muted">(hors catalogue)</span></div><div class="xs muted">« ' + esc(x.raw) + ' » · ' + esc(Stock.qtyText(null, x.g, x.ut)) + ' · c\'est du…</div><div class="chips">' + ST_CAT_BTN.map(c => '<button class="chip ' + ((x.cat || 'frais') === c[0] ? 'on' : '') + '" data-a="st-line-cat" data-i="' + i + '" data-v="' + c[0] + '">' + c[1] + '</button>').join('') + '</div></div><button class="icon-btn" data-a="st-line-del" data-i="' + i + '" aria-label="Retirer cette ligne">' + ic('x') + '</button></div>';
      }).join('') + '</div>' + (S.lines.length ? '<button class="btn block mt" data-a="st-lines-ok">' + ic('check') + ' Ajouter ' + (S.lines.length > 1 ? 'ces ' + S.lines.length + ' produits' : 'ce produit') + '</button>' : '');
    }
    h += '<div class="sec-title"><b>Ou un produit à la fois</b></div><label class="f"><span class="sr-only">Chercher un produit</span><input type="search" id="st-search" data-c="st-search" value="' + esc(S.q) + '" placeholder="Chercher (ex. pom)" enterkeyhint="search"></label><div id="st-results">' + stResults(S.q) + '</div>';
    if (S.pick) h += stPickPanel(S.pick);
    openSheet(h, 'stadd');
  }
  function stResults(q) {
    if (!q || q.trim().length < 2) return '';
    const R = Stock.search(state, q, 6);
    return '<div class="group">' + R.map(p => '<button class="cell tap" data-a="st-pick" data-id="' + esc(p.id) + '">' + (p.free ? '' : thumb(p.id)) + '<span class="grow">' + esc(pn(p.s || p.n)) + (p.free ? ' <span class="xs muted">(à toi)</span>' : '<span class="why">' + esc(p.n) + '</span>') + '</span></button>').join('') +
      '</div><div class="xs muted mt">Pas dans la liste ? « ' + esc(q.trim()) + ' » comme produit à toi : c\'est du…</div><div class="chips st-wrap">' + ST_CAT_BTN.map(c => '<button class="chip" data-a="st-free" data-v="' + c[0] + '">' + c[1] + '</button>').join('') + '</div>';
  }
  function stPickPanel(P) {
    const p = Stock.prod(state, P.id); if (!p) return '';
    const row = shelfRow(p); const place = P.place || row.place;
    const unit = p.unit && p.unitLabel ? p.unit : (p.pk || 100);
    const g = (P.n || 1) * unit;
    const est = Stock.estimateEnd(p, place, todayISO());
    return '<div class="card mt st-pick"><div class="b600">' + esc(pn(p.s || p.n)) + '</div>' + (p.free ? '' : dietBlockCat(p)) +
      '<div class="row mt" style="gap:8px;align-items:center"><button class="icon-btn" data-a="st-pick-n" data-d="-1" aria-label="Un de moins">−</button><b class="tab">' + esc(Stock.qtyText(p, g)) + '</b><button class="icon-btn" data-a="st-pick-n" data-d="1" aria-label="Un de plus">＋</button></div>' +
      '<div class="chips mt">' + Object.keys(SHELF_PLACES).map(k => '<button class="chip ' + (place === k ? 'on' : '') + '" data-a="st-pick-place" data-v="' + k + '">' + SHELF_PLACES[k] + '</button>').join('') + '</div>' +
      stDateWidget(P, est, 'st-pick') + // V5.8 : la même date au toucher que dans le scan
      (/alert-red/.test(p.free ? '' : dietBlockCat(p)) ? '<button class="btn block mt" data-a="st-pick-no">' + ic('x') + ' Ne pas ajouter</button><button class="link-btn st-anyway" data-a="st-pick-ok">Ajouter quand même</button>'
        : '<button class="btn block mt" data-a="st-pick-ok">' + ic('check') + ' Ajouter au stock</button>') + '</div>';
  }
  /* ST-04 : « Date imprimée », avec l'astuce « Scanner le texte » d'iOS */
  function stPrintedField(P, row, est) {
    const kind = P.kind || row.printed || 'pref';
    return '<div class="small mt" id="st-date-line" aria-live="polite">' + stDateLineHTML(P, est) + '</div>' +
      '<label class="f mt"><span>Date imprimée (facultatif)</span><input type="text" id="st-date" data-c="st-date" inputmode="text" autocomplete="off" value="' + esc(P.dateTxt || '') + '" placeholder="15.12.2026"></label>' +
      '<div class="xs muted">Touche le champ, puis l\'icône « Scanner le texte » (caméra) : l\'iPhone recopie la date. Je comprends 15.12.2026, 15/12/26, 12.2026, fin 12.2026.</div>' +
      '<div class="chips mt"><button class="chip ' + (kind === 'limite' ? 'on' : '') + '" data-a="st-kind" data-v="limite">À consommer jusqu\'au</button><button class="chip ' + (kind === 'pref' ? 'on' : '') + '" data-a="st-kind" data-v="pref">De préférence avant</button></div>';
  }
  function stDateLineHTML(P, est) { // « 15 déc. · imprimée (limite) » ou « ≈ 9 déc. · estimée », mis à jour pendant la saisie
    const p = Stock.prod(state, P.id); const row = p ? shelfRow(p) : {}; const kind = P.kind || row.printed || 'pref';
    const v = String(P.dateTxt || '').trim(); const d = v ? Stock.parseDate(v, todayISO()) : null;
    if (d) return 'Date : <b>' + esc(stShort(d)) + '</b> · imprimée (' + (kind === 'limite' ? 'limite' : 'de préférence') + ')';
    if (!est && p) est = Stock.estimateEnd(p, P.place || row.place, todayISO());
    return 'Date : ≈ ' + esc(stShort(est)) + ' · estimée' + (v.length >= 4 ? ' <span class="warn-t">· je ne comprends pas « ' + esc(v) + ' »</span>' : '');
  }
  function stAddLines(lines, src) {
    const t = todayISO(); let n = 0;
    lines.forEach(x => {
      let id = x.id;
      if (!id) { id = Stock.addFree(state, { n: x.name, cat: x.cat || 'frais' }); }
      const p = Stock.prod(state, id);
      const g = x.g || (p && (p.unit || p.pk)) || 250;
      Stock.addLot(state, { id, g, src: src || 'texte', ut: x.ut || undefined }, t); if (CAT_INDEX[id]) state.bought[id] = t; n++;
    });
    Stock.sync(state); return n;
  }
  /* ---------- ST-13 : l'inventaire du dimanche ---------- */
  function openSunday() {
    const t = todayISO(); const since = Stock.addDays(t, -9);
    const lots = state.stock.lots.filter(l => l.g > 0 && l.kind !== 'base' && (l.buy >= since || Stock.daysLeft(l, t) <= 28)).map(l => ({ l, down: l.g0 && l.g < l.g0 - 0.5 }))
      .sort((a, b) => (b.down ? 1 : 0) - (a.down ? 1 : 0) || (a.l.end < b.l.end ? -1 : 1));
    let h = '<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>Qu\'est-ce qu\'il te reste ?</h2><div class="small muted">Ce que tu as acheté ces derniers jours, moins les repas cochés. Un toucher par ligne. En haut : ce que j\'ai estimé à la baisse.</div>';
    if (!lots.length) h += '<div class="card small muted mt">Rien à vérifier : ton stock est vide ou ne contient que des produits qui se gardent longtemps.</div>';
    else h += '<div class="group mt">' + lots.map(({ l, down }) => '<div class="cell st-inv"><div class="grow"><div class="t">' + esc(stName(l.id)) + '</div><div class="xs muted">' + (down ? 'estimé à la baisse · ' : '') + 'il te reste ≈ ' + esc(stQty(l)) + ' · ' + esc(stShort(l.end)) + '</div>' +
      '<div class="st-gest"><button class="btn sm" data-a="st-inv" data-v="ok" data-k="' + l.k + '">' + ic('check') + ' C\'est ça</button><button class="btn sm gray" data-a="st-inv" data-v="half" data-k="' + l.k + '">Moitié</button><button class="btn sm gray" data-a="st-inv" data-v="none" data-k="' + l.k + '">Plus rien</button></div></div></div>').join('') + '</div>';
    h += '<button class="btn block mt" data-a="close">Terminé</button>';
    openSheet(h, 'stsun');
  }
  /* ST-34 : « À finir cette semaine » dans la carte « Ta semaine est prête » */
  function stockWeekLine() {
    const t = todayISO(); const end = Stock.addDays(state.week.start, 5);
    const L = state.stock.lots.filter(l => l.g > 0 && l.kind !== 'base' && l.end <= end && Stock.daysLeft(l, t) >= 0).sort((a, b) => (a.end < b.end ? -1 : 1));
    if (!L.length) return '';
    const seen = new Set(); const parts = [];
    L.forEach(l => { if (seen.has(l.id) || parts.length >= 4) return; seen.add(l.id); const use = stPlannedUse(l.id); parts.push(esc(lowerName(stName(l.id))) + ' (' + (l.opened ? 'ouvert, ' : '') + DAY_NAMES[DAY_KEYS[Math.max(0, Math.min(5, daysBetween(state.week.start, l.end)))] || 'dim'].toLowerCase() + (use ? ', ' + esc(use.toLowerCase()) : '') + ')'); });
    return '<div class="xs mt">À finir cette semaine : ' + parts.join(', ') + '</div>';
  }
  /* ST-40 : une seule notification, vers 18 h, seulement s'il y a quelque chose à utiliser d'ici demain */
  function stockEveningNote(date) {
    if (!state.stock) return null;
    const red = state.stock.lots.filter(l => l.g > 0 && l.kind !== 'base' && l.end >= date && Stock.urgency(l, date).lvl === 'vite') // ST-40 : seulement s'il y a du 🔴
      .sort((x, y) => x.end < y.end ? -1 : x.end > y.end ? 1 : 0);
    if (!red.length) return null;
    // V5.8 (V57-03) : « d'ici demain » seulement pour ce qui finit aujourd'hui ou demain ; sinon « à manger vite ». « Prévu » regarde à partir de demain.
    const soon = red.filter(l => Stock.daysLeft(l, date) <= 1); const L = soon.length ? soon : red;
    const names = Array.from(new Set(L.map(l => lowerName(stName(l.id))))).slice(0, 4);
    const from = Stock.addDays(date, 1);
    const uses = Array.from(new Set(L.map(l => stPlannedUse(l.id, from)).filter(Boolean))).slice(0, 2);
    return { id: 'stock', t: 18 * 60, title: '🧺 ' + (soon.length ? 'À utiliser d\'ici demain : ' : 'À manger vite : ') + names.join(', '), body: uses.length ? 'Prévu : ' + uses.join(', ').toLowerCase() + '.' : 'Pas de repas prévu : touche « Trouver un souper » dans Stock.' };
  }
  /* ---------- ST-10, ST-16 : le scan continu et ses 9 cas ---------- */
  function stScanState() { return state.ui._ss || (state.ui._ss = { mode: 'scan', card: null, added: [], seen: {}, msg: 'Vise un code-barres : la caméra reste ouverte.', done: {}, typing: false }); }
  // V5.8 (V57-04) : seulement la course du jour (lundi : course 1, jeudi : course 2 ; un autre jour : celle choisie dans Courses),
  // une ligne par produit (même nom = même ligne), et la liste est figée au début : une ligne rangée reste visible avec ✓.
  function stRangerList() {
    const S = stScanState(); if (S.rlist) return S.rlist;
    const cfg = shopCfg(); const SP = shopPlan(); const wd = parseDate(todayISO()).getDay();
    const k = !cfg.split ? 0 : wd === 1 ? 1 : wd === 4 ? 2 : cfg.course;
    const by = {}; const out = [];
    SP.rows.forEach(r => {
      if (r.l.have || r.l.covered) return; const packs = k === 0 ? r.l.packs : k === 1 ? r.p1 : r.p2; if (!(packs > 0)) return;
      const name = stName(r.l.id), key = Stock.norm(name);
      if (by[key]) { if (by[key].ids.indexOf(r.l.id) < 0) by[key].ids.push(r.l.id); by[key].packs += packs; return; }
      out.push(by[key] = { key, name, ids: [r.l.id], id: r.l.id, packs });
    });
    S.rlist = out; S.course = k; return out;
  }
  function stRangerLineOf(id) { return stRangerList().find(x => x.ids.indexOf(id) >= 0) || null; }
  function sscanHTML() {
    const S = stScanState();
    return '<div class="full st-scan" style="background:#000"><div class="full-top" style="background:rgba(0,0,0,.6);border:0;color:#fff"><button class="icon-btn" style="background:rgba(255,255,255,.2);color:#fff" data-a="st-scan-end" aria-label="Terminer">' + ic('x') + '</button><div class="ttl"><b>' + (S.mode === 'ranger' ? 'Ranger mes courses' : 'Scanner') + '</b><span style="color:#ccc">EAN-13 ou UPC-A · la caméra reste ouverte</span></div></div>' +
      '<div class="scan-wrap st-cam"><video id="scan-video" playsinline muted autoplay></video><div class="scan-frame" id="scan-frame"></div><div class="scan-msg" id="scan-msg">' + esc(S.msg) + '</div><div class="scan-tools" id="scan-tools"></div></div>' +
      '<div id="sscan-panel" class="st-panel">' + sscanPanelHTML() + '</div></div>';
  }
  function sscanPanelHTML() {
    const S = stScanState(); let h = '';
    if (S.card) h += sscanCardHTML(S.card);
    else if (S.typing) h += '<div class="st-card"><label class="f"><span>Code-barres</span><input id="st-ean" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="13 chiffres"></label><div class="row mt" style="gap:8px"><button class="btn grow" data-a="st-ean-go">Valider</button><button class="btn gray" data-a="st-ean-cancel">Annuler</button></div></div>';
    else h += '<div class="row st-help" style="gap:8px"><button class="btn gray grow" data-a="st-ean">Taper le code</button><button class="btn gray grow" data-a="st-byname">Chercher par nom</button></div>';
    if (S.mode === 'ranger') {
      const L = stRangerList(); const nd = L.filter(x => S.done[x.key]).length;
      h += '<div class="st-ranger"><div class="small b600">' + (S.course === 2 ? 'Course du jeudi' : S.course === 1 ? 'Course du lundi' : 'Tes courses') + ' · ' + nd + '/' + L.length + ' rangée' + (nd > 1 ? 's' : '') + '</div>' +
        (L.length ? L.map(x => '<div class="st-rl ' + (S.done[x.key] ? 'on' : '') + '"><span aria-hidden="true">' + (S.done[x.key] ? '✓' : '○') + '</span> ' + esc(x.name) + (x.packs > 1 ? ' <span class="xs">×' + x.packs + '</span>' : '') + '</div>').join('') : '<div class="xs muted">Rien à ranger pour cette course : scanne quand même, chaque produit entre dans le stock.</div>') + '</div>';
    }
    if (S.added.length) h += '<div class="st-added small"><b>Dans cette séance : ' + S.added.reduce((a, x) => a + x.n, 0) + '</b> · ' + S.added.slice(-3).reverse().map(x => esc(stName(x.id)) + (x.n > 1 ? ' ×' + x.n : '')).join(' · ') + '</div>';
    if (state.stock.queue.length) h += '<div class="xs muted">📶 ' + state.stock.queue.length + ' code' + (state.stock.queue.length > 1 ? 's' : '') + ' à identifier (sans réseau)</div>';
    return h;
  }
  /* =====================================================================
   * V5.8 — FICHE DU SCAN REFAITE
   *  · code inconnu (ni appris, ni sur Open Food Facts) → recherche instantanée : d'abord ta liste de courses,
   *    puis tous les articles de l'app (catalogue, recettes, produits à toi), ou « Créer » ;
   *  · le code est mémorisé avec le poids (ou volume) par unité : la prochaine fois, reconnu tout de suite ;
   *  · nombre d'unités −/＋ (saisie directe possible), poids par unité modifiable, total calculé ;
   *  · date au toucher : raccourcis (+3 j … +6 mois, sans date), date native, −1 j / +1 j ; plus le texte imprimé en option ;
   *  · « Ajouter un autre lot (autre date) » sans rescanner.
   * ===================================================================== */
  const ST_DSHORT = [['est', 'Estimée'], ['3', '+3 j'], ['7', '+7 j'], ['14', '+14 j'], ['1m', '+1 mois'], ['6m', '+6 mois'], ['none', 'Sans date']];
  function stAddMonths(d, n) { const x = parseDate(d); const day = x.getDate(); const y = new Date(x.getFullYear(), x.getMonth() + n, 1); const last = new Date(y.getFullYear(), y.getMonth() + 1, 0).getDate(); y.setDate(Math.min(day, last)); return Stock.iso(y); }
  function stDateApply(D, v, est) { // D = fiche (scan) ou produit choisi (Ajouter) : { dmode, date, dshort, kind }
    const t = todayISO();
    if (v === 'est') { D.dmode = 'est'; D.date = null; }
    else if (v === 'none') { D.dmode = 'none'; D.date = null; }
    else { D.dmode = 'set'; D.date = /m$/.test(v) ? stAddMonths(t, parseInt(v, 10)) : Stock.addDays(t, +v); }
    D.dshort = v;
  }
  function stDateLabel(D, est) {
    if (D.dmode === 'none') return 'sans date · longue conservation';
    if (D.dmode === 'set' && D.date) return stShort(D.date) + ' · ' + (D.kind === 'limite' ? 'à consommer jusqu\'au (DLC)' : 'de préférence avant (DDM)');
    return '≈ ' + stShort(est) + ' · estimée';
  }
  function stDateWidget(D, est, pre) {
    const cur = D.dmode === 'set' && D.date ? D.date : est; const on = v => (D.dshort || (D.dmode === 'none' ? 'none' : D.dmode === 'est' || !D.dmode ? 'est' : '')) === v;
    return '<div class="st-dw mt"><div class="small" id="' + pre + '-dl" aria-live="polite">Date : <b>' + esc(stDateLabel(D, est)) + '</b></div>' +
      '<div class="chips st-wrap mt" role="group" aria-label="Raccourcis de date">' + ST_DSHORT.map(x => '<button class="chip ' + (on(x[0]) ? 'on' : '') + '" data-a="' + pre + '-ds" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
      (D.dmode === 'none' ? '' : '<div class="st-dstep mt"><button class="btn sm gray" data-a="' + pre + '-dj" data-d="-1" aria-label="Un jour plus tôt">−1 j</button><input type="date" id="' + pre + '-d" data-c="' + pre + '-d" value="' + esc(cur) + '" aria-label="Date de péremption"><button class="btn sm gray" data-a="' + pre + '-dj" data-d="1" aria-label="Un jour plus tard">+1 j</button></div>') +
      (D.dmode === 'set' ? '<div class="chips st-wrap mt"><button class="chip ' + (D.kind === 'limite' ? 'on' : '') + '" data-a="' + pre + '-dk" data-v="limite">À consommer jusqu\'au</button><button class="chip ' + (D.kind !== 'limite' ? 'on' : '') + '" data-a="' + pre + '-dk" data-v="pref">De préférence avant</button></div>' : '') +
      '<details class="st-dtxt mt"><summary class="xs">Taper ou scanner le texte de la date imprimée</summary><input type="text" id="' + pre + '-dt" data-c="' + pre + '-dt" class="mt" inputmode="text" autocomplete="off" placeholder="15.12.2026"><div class="xs muted">Touche le champ, puis « Scanner le texte » : l\'iPhone recopie la date. Je comprends 15.12.2026, 15/12/26, 12.2026, fin 12.2026.</div></details></div>';
  }
  function stIsLiquid(p, off) { return /\b(ml|cl|l)\b/i.test((off && off.quantity) || '') || /^(lait|boisson|jus|eau|huile)/i.test(Stock.norm((p && (p.s || p.n)) || '')); }
  function stUnitFor(p, code, off) { // poids (ou volume) par unité : mémorisé > Open Food Facts > catalogue > à vérifier
    const mem = code ? Stock.codeUnit(state, code) : null; if (mem) return { u: mem, guess: false };
    const og = off ? Stock.offPackG(off) : 0; if (og > 0) return { u: og, guess: false };
    if (p.free) return p.packG ? { u: p.packG, guess: false } : { u: 250, guess: true };
    const u = p.unit && p.unitLabel && !(p.pk > p.unit * 2) ? p.unit : (p.pk || p.unit || 0);
    return u ? { u, guess: false } : { u: 100, guess: true };
  }
  const stKgTxt = (g, U) => g >= 1000 ? String(Math.round(g / 100) / 10).replace('.', ',') + (U === 'ml' ? ' l' : ' kg') : fmtInt(g) + ' ' + U;
  function stTotHTML(c, U) { return 'Total ajouté : <b>' + c.n + ' × ' + fmtInt(c.u) + ' ' + U + ' = ' + stKgTxt(Math.round(c.n * c.u), U) + '</b>'; }
  function stShopIds() { // articles de la liste de courses en cours (pas encore achetés), dans l'ordre de la liste
    const S = stScanState(); const out = [];
    try { if (S.mode === 'ranger') stRangerList().filter(x => !S.done[x.key]).forEach(x => x.ids.forEach(id => { if (out.indexOf(id) < 0) out.push(id); })); } catch (e) {}
    try { shopPlan().rows.forEach(r => { if (!r.l.have && !r.l.covered && r.l.packs > 0 && out.indexOf(r.l.id) < 0) out.push(r.l.id); }); } catch (e) {}
    return out;
  }
  function stFindHTML(c) {
    const q = String(c.q || '').trim(); const n = Stock.norm(q); const words = n.split(/[^a-z0-9]+/).filter(Boolean);
    const hit = id => { if (!words.length) return true; const nm = Stock.norm(stName(id) + ' ' + ((CAT_INDEX[id] || {}).n || '')); return words.every(w => nm.split(/[^a-z0-9]+/).some(x => x.indexOf(w) === 0 || (w.length >= 4 && x.indexOf(w.replace(/s$/, '')) === 0))); };
    const shop = stShopIds().filter(hit).slice(0, q ? 6 : 8);
    const near = !q && c.off ? stAlts(c.off, stBestMatch(c.off) || null).filter(id => id && shop.indexOf(id) < 0).slice(0, 3) : [];
    const rest = q ? Stock.search(state, q, 12).map(p => p.id).concat(Object.keys(CAT_INDEX).filter(id => hit(id))).filter((id, k, a) => a.indexOf(id) === k && shop.indexOf(id) < 0).slice(0, 8) : [];
    const row = (id, tag) => '<button class="cell tap" data-a="st-find-pick" data-id="' + esc(id) + '">' + (CAT_INDEX[id] ? thumb(id) : '') + '<span class="grow">' + esc(stName(id)) + (tag ? '<span class="why">' + tag + '</span>' : '') + '</span></button>';
    let h = '';
    if (shop.length) h += '<div class="xs muted b600">🛒 Sur ta liste de courses</div><div class="group">' + shop.map(id => row(id, '')).join('') + '</div>';
    if (near.length) h += '<div class="xs muted b600 mt">Proches de « ' + esc(c.off.name || '') + ' »</div><div class="group">' + near.map(id => row(id, '')).join('') + '</div>';
    if (rest.length) h += '<div class="xs muted b600 mt">Tous les articles de l\'app</div><div class="group">' + rest.map(id => row(id, (Stock.prod(state, id) || {}).free ? 'produit à toi' : '')).join('') + '</div>';
    if (q && !shop.length && !rest.length) h += '<div class="xs muted">Rien de proche dans l\'app.</div>';
    h += '<button class="btn gray block mt" data-a="st-find-new">' + ic('plus') + ' Créer ' + (q ? '« ' + esc(q) + ' »' : (c.off && c.off.name ? '« ' + esc(c.off.name) + ' »' : 'un nouvel article')) + '</button>';
    return h;
  }
  function sscanCardHTML(c) {
    if (c.ask === 'match') return '<div class="st-card"><div class="small muted">' + esc(c.off.name || 'Produit') + (c.off.brand ? ' · ' + esc(c.off.brand) : '') + (c.off.quantity ? ' · ' + esc(c.off.quantity) : '') + '</div>' +
      '<div class="b600 mt">C\'est « ' + esc(stName(c.match)) + ' » ?</div><div class="row mt" style="gap:8px"><button class="btn grow" data-a="st-match-yes">Oui</button><button class="btn gray grow" data-a="st-match-no">Autre</button></div></div>';
    if (c.ask === 'find' || c.ask === 'other') return '<div class="st-card"><div class="b600">' + (c.off ? 'C\'est quel article de l\'app ?' : 'Code inconnu : c\'est quoi ?') + '</div>' +
      '<div class="xs muted">' + esc(c.code || '') + (c.off && c.off.name ? ' · ' + esc(c.off.name) : '') + ' · je retiens ce code pour la prochaine fois.</div>' +
      '<input type="search" id="st-find" data-c="st-find-q" class="mt" enterkeyhint="search" autocomplete="off" autocorrect="off" placeholder="Cherche : tomates pelées, skyr…" value="' + esc(c.q || '') + '" aria-label="Chercher un article">' +
      '<div id="st-find-res" class="mt" aria-live="polite">' + stFindHTML(c) + '</div></div>';
    if (c.ask === 'name') return '<div class="st-card"><label class="f"><span>Nouvel article : son nom</span><input id="st-newname" type="text" autocomplete="off" placeholder="ex. sauce tomate" value="' + esc(c.q || (c.off && c.off.name) || '') + '"></label><div class="xs muted mt">C\'est du…</div><div class="chips st-wrap">' + ST_CAT_BTN.map(x => '<button class="chip" data-a="st-new-cat" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div></div>';
    const p = Stock.prod(state, c.id); if (!p) return '';
    const place = c.place || shelfRow(p).place;
    const est = Stock.estimateEnd(p, place, todayISO());
    const alert = c.off ? offDietAlert(c.off) : (p.free ? '' : dietBlockCat(p));
    const red = /alert-red/.test(alert); const U = stIsLiquid(p, c.off) ? 'ml' : 'g';
    return '<div class="st-card"><div class="row" style="gap:8px;align-items:center">' + (p.free ? '' : thumb(p.id)) + '<div class="grow"><div class="b600">' + esc(pn(p.s || p.n)) + '</div><div class="xs muted">' + (c.learned ? 'code reconnu · ' : c.code ? 'code mémorisé à l\'ajout · ' : '') + esc(c.code || '') + '</div></div>' +
      (c.plus ? '<span class="st-plus" aria-live="polite">+1</span>' : '') + '</div>' + alert +
      (c.lots ? '<div class="xs ok-t mt">✓ ' + c.lots + ' lot' + (c.lots > 1 ? 's' : '') + ' déjà ajouté' + (c.lots > 1 ? 's' : '') + (c.lastTxt ? ' (' + esc(c.lastTxt) + ')' : '') + '. Lot suivant :</div>' : '') +
      '<div class="st-qrow mt"><span class="small grow">Nombre</span><button class="icon-btn" data-a="st-card-n" data-d="-1" aria-label="Un de moins">−</button><input type="number" inputmode="numeric" class="st-num" id="st-card-q" data-c="st-card-q" min="1" max="99" value="' + c.n + '" aria-label="Nombre d\'unités"><button class="icon-btn" data-a="st-card-n" data-d="1" aria-label="Un de plus">＋</button><button class="btn sm gray" data-a="st-card-x3">×3</button></div>' +
      '<div class="st-qrow mt"><span class="small grow">' + (U === 'ml' ? 'Volume' : 'Poids') + ' par unité' + (c.uGuess ? ' <span class="warn-t">· à vérifier</span>' : '') + '</span><input type="number" inputmode="decimal" class="st-num wide" id="st-card-u" data-c="st-card-u" min="1" max="5000" step="1" value="' + Math.round(c.u) + '" aria-label="' + (U === 'ml' ? 'Volume' : 'Poids') + ' par unité en ' + U + '"><span class="small">' + U + '</span></div>' +
      '<div class="small mt" id="st-card-tot">' + stTotHTML(c, U) + '</div>' +
      '<div class="chips st-wrap mt">' + Object.keys(SHELF_PLACES).map(k => '<button class="chip ' + (place === k ? 'on' : '') + '" data-a="st-card-place" data-v="' + k + '">' + SHELF_PLACES[k] + '</button>').join('') + '</div>' +
      stDateWidget(c, est, 'st-card') +
      (red ? '<button class="btn block mt" data-a="st-card-no">' + ic('x') + ' Ne pas ajouter</button><button class="link-btn st-anyway" data-a="st-card-ok">Ajouter quand même</button>' // V5.8 (V57-02) : refuser est le gros bouton
        : '<button class="btn block mt" data-a="st-card-ok">' + ic('check') + ' Ajouter au stock</button><button class="btn gray block mt" data-a="st-card-more">' + ic('plus') + ' Ajouter un autre lot (autre date)</button>') +
      '<button class="link-btn st-anyway" data-a="st-card-change">Pas le bon article ? Changer</button></div>';
  }
  function sscanPanel() { const el = $('#sscan-panel'); if (el) el.innerHTML = sscanPanelHTML(); const m = $('#scan-msg'); if (m) m.textContent = stScanState().msg; }
  function sscanStart() {
    const v = $('#scan-video'), frame = $('#scan-frame'), msg = $('#scan-msg');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { if (msg) msg.textContent = 'Caméra indisponible ici : « Taper le code » ou « Chercher par nom ».'; return; }
    Scanner.continuous = true;
    Scanner.start(v, frame, code => sscanGot(code), err => { if (msg) msg.textContent = 'Caméra refusée ou indisponible (' + (err && err.name || 'erreur') + ') : « Taper le code » ou « Chercher par nom ».'; },
      caps => { const t = $('#scan-tools'); if (t) t.innerHTML = (caps.torch ? '<button data-a="scan-torch" aria-label="Lampe"></button>' : '') + (caps.zoom ? '<button data-a="scan-zoom" aria-label="Zoom">2×</button>' : ''); });
  }
  function sscanFlash() { const f = $('#scan-frame'); if (f) { f.classList.add('ok'); setTimeout(() => f.classList.remove('ok'), 400); } try { Beep.play(1); } catch (e) {} if (navigator.vibrate) navigator.vibrate(40); }
  /* Un code lu (caméra, clavier ou test) */
  async function sscanGot(raw) {
    const S = stScanState(); const code = String(raw || '').replace(/\D/g, ''); if (code.length < 8) { S.msg = 'Code trop court : refais-le ou tape-le.'; sscanPanel(); return; }
    sscanFlash();
    // cas 7 : le même code deux fois de suite → +1, pas de doublon
    if (S.card && S.card.code === code && S.card.id) { S.card.n += 1; S.card.plus = true; S.msg = '+1'; sscanPanel(); return; }
    const prev = S.added.slice().reverse().find(x => x.code === code);
    if (!S.card && prev && S.mode !== 'ranger') { const l = Stock.lotByKey(state, prev.k); const p = Stock.prod(state, prev.id); if (l) { l.g += prev.u || Stock.unitG(p, l.g / Math.max(1, prev.n)); prev.n += 1; Stock.sync(state); save(true); } S.msg = '+1 ' + stName(prev.id) + ' (touche −1 pour annuler)'; S.undo = prev; sscanPanel(); stUndoChip(); return; }
    if (S.card && S.card.id && !S.card.ask) { // un autre code alors qu'une fiche attend : on la valide d'abord, sauf alerte de régime
      if (stRed(S.card.id, S.card.off)) { S.msg = 'Réponds d\'abord à l\'alerte : « Ne pas ajouter » ou « Ajouter quand même ».'; sscanPanel(); return; }
      stCardCommit();
    }
    // cas 1 : code déjà connu → la fiche s'ouvre, sans réseau (en mode « Ranger », il est rangé tout de suite)
    const known = Stock.knownCode(state, code);
    if (known) return stCardFor(code, known, { learned: true, commit: S.mode === 'ranger' && !stRed(known, null) });
    // cas 5 : pas de réseau → « À identifier », la caméra continue
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return stQueue(code);
    S.msg = 'Je cherche ' + code + '…'; sscanPanel();
    let off = null;
    try { off = await stFetchOFF(code); } catch (e) { return stQueue(code); }
    if (!off) { // cas 4 : inconnu d'Open Food Facts → V5.8 : recherche instantanée (ta liste de courses d'abord), ou « Créer »
      S.card = { code, ask: 'find', q: '' }; S.msg = 'Code inconnu : choisis l\'article, je le retiens.'; sscanPanel(); return;
    }
    if (S.mode === 'ranger') { // cas 9 : on coche la ligne la plus proche de ta liste, sans question
      const RL = stRangerList(); const todo = [].concat.apply([], RL.filter(x => !S.done[x.key]).map(x => x.ids)); const all = [].concat.apply([], RL.map(x => x.ids));
      const id = stBestMatch(off, todo) || stBestMatch(off, all);
      if (id) { Stock.learnCode(state, code, id); return stCardFor(code, id, { off, commit: !stRed(id, off) }); }
    }
    const match = stBestMatch(off);
    if (match) { S.card = { code, ask: 'match', off, match, alts: stAlts(off, match) }; S.msg = 'Trouvé : ' + (off.name || code); sscanPanel(); return; } // cas 2
    // cas 3 : trouvé mais pas au catalogue → produit à toi, avec sa catégorie
    const id = Stock.addFree(state, { n: off.name || ('Produit ' + code), cat: Stock.offCat(off), packG: Stock.offPackG(off), brand: off.brand, code });
    Stock.learnCode(state, code, id); return stCardFor(code, id, { off });
  }
  let stFetchOFF = code => fetchOFF(code); // remplaçable dans les tests
  function stSetFetch(fn) { stFetchOFF = fn; }
  /* cas 8 : alerte de régime (amande, champignon, thon, charcuterie, lait avec lactose…) */
  function stRed(id, off) { if (off) return /alert-red/.test(offDietAlert(off)); const p = CAT_INDEX[id]; return !!(p && (p.excl || p.traces)); }
  function stBestMatch(off, among) {
    // V5.7 : un mot du nom ne suffit plus (« Sauce tomate basilic » n'est pas « Haricots blancs sauce tomate »).
    // Il faut le mot principal : celui du produit scanné (« Amandes » grillées) ou celui du produit de l'app (« Poulet » dans « Blanc de poulet »),
    // sauf mot trop général (sauce, pâtes, jus, blanc…) ; sinon, tous les mots.
    const STOP = /^(delhaize|bio|nature|avec|sans|pour|les|des|aux|une|extra|classic|classique|original|maison|pack|format|familial|light|eco|boite|sachet)$/;
    const PREP = /^(sauce|soupe|jus|creme|pate|boisson|yaourt|pain|huile|plat|melange|preparation|pot|biscuit|lait|fromage|legume|fruit|puree|salade)$/; // un plat préparé : tous les mots doivent correspondre
    const CUT = /^(filet|blanc|morceau|tranche|escalope|cuisse|pave|dos|steak|hache|aiguillette)$/; // un morceau : le produit de l'app suffit (« Blanc de poulet »)
    const GEN = w => PREP.test(w) || CUT.test(w);
    const stem = w => w.replace(/(es|s|x)$/, '');
    const tok = t => Stock.norm(t || '').split(/[^a-z0-9]+/).filter(w => w.length > 2 && !STOP.test(w));
    const words = tok(off.name).slice(0, 4).map(stem); if (!words.length) return null;
    let best = null, score = 0;
    (among || Object.keys(CAT_INDEX)).forEach(id => {
      const p = CAT_INDEX[id]; if (!p) return;
      const nw = tok(p.s + ' ' + p.n + ' ' + id).map(stem), headP = tok(p.s || p.n).map(stem)[0];
      const hit = w => nw.some(x => x === w || (w.length >= 4 && x.indexOf(w) === 0));
      const sc = words.reduce((a, w) => a + (hit(w) ? 1 : 0), 0); if (!sc) return;
      const qh = hit(words[0]) && !GEN(words[0]), ph = !!headP && !GEN(headP) && words.some(w => w === headP || (w.length >= 4 && headP.indexOf(w) === 0));
      const all = sc === words.length;
      if (PREP.test(words[0]) ? !all : CUT.test(words[0]) ? !(ph || all) : !(qh || ph || all)) return;
      const v = sc + (qh ? 0.5 : 0) + (ph ? 0.5 : 0) - (p.lac === 'riche' && /lactose/.test(Stock.norm(off.name || '')) ? 1 : 0);
      if (v > score) { score = v; best = id; }
    });
    return best;
  }
  function stAlts(off, first) { const q = off.name || ''; return Array.from(new Set([first].concat(Stock.search(state, q, 5).map(p => p.id)))).filter(id => CAT_INDEX[id]).slice(0, 5); }
  function stQueue(code) {
    const S = stScanState(); const q = state.stock.queue.find(x => x.code === code);
    if (q) q.n += 1; else state.stock.queue.push({ code, at: todayISO(), n: 1, mode: S.mode });
    S.card = null; S.msg = 'Pas de réseau : ' + code + ' mis de côté dans « À identifier ». Continue.'; save(true); sscanPanel();
  }
  function stCardFor(code, id, o) {
    const S = stScanState(); o = o || {}; const p = Stock.prod(state, id); const U = stUnitFor(p || {}, code, o.off);
    S.card = { code, id, n: 1, u: U.u, uGuess: U.guess, place: null, dmode: 'est', date: null, dshort: 'est', kind: (p && shelfRow(p).printed) || 'pref', learned: !!o.learned, off: o.off || null, lots: 0 };
    if (o.commit && !U.guess) { stCardCommit(); return; }
    S.msg = stName(id) + ' : touche « Ajouter au stock » (ou vise le produit suivant)'; sscanPanel();
  }
  function stCardCommit(keep) {
    const S = stScanState(); const c = S.card; if (!c || !c.id) return;
    const p = Stock.prod(state, c.id) || {}; const liq = stIsLiquid(p, c.off);
    const g = Math.max(1, Math.round((c.n || 1) * (c.u || 100)));
    const lot = Stock.addLot(state, { id: c.id, g, place: c.place || undefined, printed: c.dmode === 'set' ? c.date : undefined, printedKind: c.kind, nodate: c.dmode === 'none', src: 'scan', ut: p.free && liq ? 'ml' : undefined }, todayISO());
    Stock.learnCode(state, c.code, c.id, c.u); // V5.8 : EAN → article + poids par unité, reconnu au prochain scan
    if (CAT_INDEX[c.id]) { state.bought[c.id] = todayISO(); if (state.week.checked) delete state.week.checked[c.id]; }
    if (S.mode === 'ranger') { const line = stRangerLineOf(c.id); if (line) S.done[line.key] = true; }
    S.added.push({ code: c.code, k: lot.k, id: c.id, n: c.n, u: c.u });
    const nm = stName(c.id); const U = liq ? 'ml' : 'g';
    const txt = c.n + ' × ' + fmtInt(c.u) + ' ' + U + ', ' + (c.dmode === 'none' ? 'sans date' : stShort(lot.end));
    if (keep) { // « Ajouter un autre lot (autre date) » : la fiche reste ouverte, même article, nouvelle date
      c.lots = (c.lots || 0) + 1; c.lastTxt = txt; c.n = 1; c.dmode = 'est'; c.date = null; c.dshort = 'est'; c.plus = false; c.learned = true;
      S.msg = '✓ Lot ' + c.lots + ' ajouté (' + txt + '). Choisis la date du lot suivant.';
    } else { S.card = null; S.msg = '✓ ' + nm + ' ' + stAgree(nm, S.mode === 'ranger' ? 'rangé' : 'ajouté') + ' (' + txt + '). Produit suivant.'; }
    Stock.sync(state); save(true); sscanPanel();
  }
  function stUndoChip() { const el = $('#sscan-panel'); if (!el || !stScanState().undo) return; el.insertAdjacentHTML('afterbegin', '<button class="btn sm gray st-undo" data-a="st-undo">−1</button>'); }
  /* les codes mis de côté se complètent quand le réseau revient */
  async function stockQueueResolve(silent) {
    if (!state.stock || !state.stock.queue.length || (typeof navigator !== 'undefined' && navigator.onLine === false)) return 0;
    let n = 0; const Q = state.stock.queue.slice();
    for (const q of Q) {
      let off = null; try { off = await stFetchOFF(q.code); } catch (e) { break; }
      const id = off ? (stBestMatch(off) || Stock.addFree(state, { n: off.name || 'Produit ' + q.code, cat: Stock.offCat(off), packG: Stock.offPackG(off), brand: off.brand, code: q.code })) : Stock.addFree(state, { n: 'Produit ' + q.code, cat: 'frais', code: q.code });
      Stock.learnCode(state, q.code, id); const p = Stock.prod(state, id);
      Stock.addLot(state, { id, g: q.n * ((p && (p.pk || p.unit)) || 100), src: 'scan' }, q.at || todayISO());
      state.stock.queue = state.stock.queue.filter(x => x.code !== q.code); n++;
    }
    if (n) { Stock.sync(state); save(true); render(); if (!silent) toast(n + ' code' + (n > 1 ? 's' : '') + ' identifié' + (n > 1 ? 's' : '') + ' : vérifie leur nom dans le stock'); }
    return n;
  }
  /* raccourci « Ranger mes courses » sur Aujourd'hui, le lundi et le jeudi (jours de courses) */
  function stockTodayCard() {
    const wd = parseDate(todayISO()).getDay(); if (wd !== 1 && wd !== 4) return '';
    return '<button class="cell tap card st-today" data-a="st-ranger"><span aria-hidden="true">🛍️</span><span class="grow"><b>Ranger mes courses</b><span class="xs muted">Scanne chaque produit en le rangeant : il entre dans ton stock avec sa date.</span></span>' + ic('chevR') + '</button>';
  }
  /* ---------- actions ---------- */
  function stockActions() {
    const t = () => todayISO();
    const after = (msg) => { Stock.sync(state); save(); render(); if (msg) toast(msg); };
    return {
      'st-add': () => { state.ui._sa = { txt: '', lines: null, q: '', pick: null }; openStockAdd(); },
      'st-parse': () => { const S = state.ui._sa; const el = $('#st-txt'); S.txt = el ? el.value : S.txt; S.lines = Stock.parsePhrase(state, S.txt).map(x => Object.assign(x, { cat: 'frais' })); openStockAdd(); },
      'st-line-del': el => { const S = state.ui._sa; S.lines.splice(+el.dataset.i, 1); openStockAdd(); },
      'st-line-cat': el => { const S = state.ui._sa; S.lines[+el.dataset.i].cat = el.dataset.v; openStockAdd(); },
      'st-lines-ok': () => { const S = state.ui._sa; const n = stAddLines(S.lines || [], 'texte'); state.ui._sa = null; closeSheet(); after(n + ' produit' + (n > 1 ? 's' : '') + ' ajouté' + (n > 1 ? 's' : '') + ' au stock'); },
      'st-pick': el => { const S = state.ui._sa; const p = Stock.prod(state, el.dataset.id); S.pick = { id: el.dataset.id, n: 1, dmode: 'est', dshort: 'est', kind: (p && shelfRow(p).printed) || 'pref' }; openStockAdd(); },
      'st-pick-ds': el => { const P = state.ui._sa && state.ui._sa.pick; if (!P) return; stDateApply(P, el.dataset.v); openStockAdd(); },
      'st-pick-dj': el => { const P = state.ui._sa && state.ui._sa.pick; if (!P) return; const p = Stock.prod(state, P.id); const cur = P.dmode === 'set' && P.date ? P.date : Stock.estimateEnd(p, P.place || shelfRow(p).place, todayISO()); P.date = Stock.addDays(cur, +el.dataset.d); if (P.date < todayISO()) P.date = todayISO(); P.dmode = 'set'; P.dshort = null; openStockAdd(); },
      'st-pick-dk': el => { const P = state.ui._sa && state.ui._sa.pick; if (P) { P.kind = el.dataset.v; openStockAdd(); } },
      'st-pick-n': el => { const P = state.ui._sa.pick; P.n = Math.max(1, (P.n || 1) + (+el.dataset.d)); openStockAdd(); },
      'st-pick-place': el => { state.ui._sa.pick.place = el.dataset.v; openStockAdd(); },
      'st-kind': el => { const P = state.ui._sa && state.ui._sa.pick; if (P) { P.kind = el.dataset.v; openStockAdd(); } },
      'st-pick-ok': () => {
        const P = state.ui._sa.pick; const p = Stock.prod(state, P.id); const unit = p.unit && p.unitLabel ? p.unit : (p.pk || 100);
        const printed = P.dmode === 'set' && P.date ? P.date : null;
        Stock.addLot(state, { id: P.id, g: (P.n || 1) * unit, place: P.place, printed, printedKind: P.kind, nodate: P.dmode === 'none', src: 'manuel' }, t()); if (CAT_INDEX[P.id]) state.bought[P.id] = t();
        state.ui._sa.pick = null; state.ui._sa.q = ''; closeSheet(); after('✓ ' + stName(P.id) + ' ajouté au stock');
      },
      'st-free': el => { const S = state.ui._sa; const q = ($('#st-search') && $('#st-search').value.trim()) || S.q; if (!q) return; const id = Stock.addFree(state, { n: q.charAt(0).toUpperCase() + q.slice(1), cat: el.dataset.v }); S.pick = { id, n: 1 }; S.q = ''; openStockAdd(); },
      'st-row': el => { const k = el.dataset.k; state.ui._stOpen = state.ui._stOpen === k ? null : k; render(); }, // V5.8 (V57-06)
      'st-card-no': () => { const S = stScanState(); const nm = S.card && S.card.id ? stName(S.card.id) : ''; S.card = null; S.msg = (nm ? nm + ' : pas ajouté' : 'Pas ajouté') + '. Vise le produit suivant.'; sscanPanel(); }, // V5.8 (V57-02)
      'st-pick-no': () => { if (state.ui._sa) state.ui._sa.pick = null; openStockAdd(); toast('Pas ajouté'); },
      'st-eat': el => { const l = Stock.lotByKey(state, el.dataset.k); if (!l) return; const nm = stName(l.id); Stock.eatLot(state, el.dataset.k); after('✓ ' + nm + ' : retiré du stock'); },
      'st-open': el => { const l = Stock.lotByKey(state, el.dataset.k); if (!l) return; const row = shelfRow(Stock.prod(state, l.id) || {}); Stock.openLot(state, l.k, t(), row.cooked != null && row.open == null); after('Date recalculée : ' + stShort(l.end)); },
      'st-freeze': el => { const l = Stock.freezeLot(state, el.dataset.k, t()); if (l) after('Au congélateur jusqu\'au ' + stShort(l.end)); },
      'st-thaw': el => { const l = Stock.thawLot(state, el.dataset.k, t()); if (l) after('Décongelé : à manger aujourd\'hui'); },
      'st-lose': el => { const l = Stock.lotByKey(state, el.dataset.k); if (!l) return; const p = CAT_INDEX[l.id]; const eur = p ? (p.pr || 0) * l.g / (p.pk || 1) : 0; const nm = stName(l.id); Stock.loseLot(state, l.k, t(), eur); after(nm + ' : compté comme perdu'); },
      'st-filter': el => { state.ui._sf = Object.assign(state.ui._sf || {}, { place: el.dataset.v }); render(); },
      'st-find': el => { state.ui._left = { day: guessLeftDay(), items: { [el.dataset.id]: +el.dataset.g || 200 } }; openLeftovers(); },
      'st-base-low': el => { const id = el.dataset.id; state.stock.base[id] = 'low'; delete state.stockHave[id]; const man = state.week.manual = state.week.manual || []; if (!man.some(x => x.base === id && !x.done)) man.push({ n: stName(id), done: false, base: id }); after(stName(id) + ' : ajouté à ta prochaine liste'); },
      'st-sunday': () => openSunday(),
      'st-inv': el => {
        const l = Stock.lotByKey(state, el.dataset.k); if (!l) return; const v = el.dataset.v;
        if (v === 'half') l.g = l.g / 2; else if (v === 'none') l.g = 0; l.src = l.src || 'dimanche'; l.checkedAt = t();
        state.stock.lots = state.stock.lots.filter(x => x.g > 0.5); Stock.sync(state); save(); openSunday(); render();
      },
      'st-queue': () => { stockQueueResolve().then(n => { if (!n) toast(navigator.onLine === false ? 'Toujours pas de réseau' : 'Rien à compléter'); }); },
      'st-scan': () => { state.ui._ss = null; stScanState().mode = 'scan'; state.ui._overlay = { type: 'sscan' }; renderOverlay0(); },
      'st-ranger': () => { state.ui._ss = null; const S = stScanState(); S.mode = 'ranger'; S.msg = 'Scanne chaque produit en le rangeant.'; state.ui._overlay = { type: 'sscan' }; renderOverlay0(); },
      'st-scan-end': () => { const S = stScanState(); if (S.card && S.card.id && !S.card.ask) stCardCommit(); const n = S.added.reduce((a, x) => a + x.n, 0); Scanner.continuous = false; Scanner.stop(); state.ui._overlay = null; state.ui._ss = null; renderOverlay0(); render(); if (n) toast(n + ' produit' + (n > 1 ? 's' : '') + ' rangé' + (n > 1 ? 's' : '') + ' dans ton stock'); },
      'st-ean': () => { stScanState().typing = true; sscanPanel(); const i = $('#st-ean'); if (i) i.focus(); },
      'st-ean-cancel': () => { stScanState().typing = false; sscanPanel(); },
      'st-ean-go': () => { const i = $('#st-ean'); const v = i ? i.value : ''; stScanState().typing = false; sscanGot(v); },
      'st-byname': () => { const S = stScanState(); S.byName = true; state.ui._sa = { txt: '', lines: null, q: '', pick: null }; Scanner.stop(); state.ui._overlay = null; renderOverlay0(); openStockAdd(); },
      'st-card-n': el => { const c = stScanState().card; if (!c) return; c.n = Math.max(1, Math.min(99, c.n + (+el.dataset.d))); c.plus = false; sscanPanel(); },
      'st-card-x3': () => { const c = stScanState().card; if (!c) return; c.n = 3; sscanPanel(); },
      'st-card-place': el => { const c = stScanState().card; if (!c) return; c.place = el.dataset.v; sscanPanel(); },
      'st-card-ok': () => { const c = stScanState().card; if (!c) return; stCardCommit(); },
      'st-match-yes': () => { const S = stScanState(); const c = S.card; Stock.learnCode(state, c.code, c.match); stCardFor(c.code, c.match, { off: c.off }); },
      'st-match-no': () => { const c = stScanState().card; c.ask = 'find'; c.q = ''; sscanPanel(); },
      'st-find-pick': el => { const S = stScanState(); const c = S.card; if (!c) return; stCardFor(c.code, el.dataset.id, { off: c.off }); },
      'st-find-new': () => { const c = stScanState().card; if (!c) return; const i = $('#st-find'); c.q = (i && i.value.trim()) || c.q || ''; c.ask = 'name'; sscanPanel(); const n = $('#st-newname'); if (n) n.focus(); },
      'st-card-change': () => { const S = stScanState(); const c = S.card; if (!c) return; S.card = { code: c.code, ask: 'find', q: '', off: c.off }; sscanPanel(); const i = $('#st-find'); if (i) i.focus(); },
      'st-card-more': () => { const c = stScanState().card; if (!c) return; if (stRed(c.id, c.off)) return; stCardCommit(true); },
      'st-card-ds': el => { const c = stScanState().card; if (!c) return; stDateApply(c, el.dataset.v); sscanPanel(); },
      'st-card-dj': el => { const c = stScanState().card; if (!c) return; const p = Stock.prod(state, c.id); const cur = c.dmode === 'set' && c.date ? c.date : Stock.estimateEnd(p, c.place || shelfRow(p).place, todayISO()); c.date = Stock.addDays(cur, +el.dataset.d); if (c.date < todayISO()) c.date = todayISO(); c.dmode = 'set'; c.dshort = null; sscanPanel(); },
      'st-card-dk': el => { const c = stScanState().card; if (!c) return; c.kind = el.dataset.v; sscanPanel(); },
      'st-match-pick': el => { const S = stScanState(); const c = S.card; Stock.learnCode(state, c.code, el.dataset.id); stCardFor(c.code, el.dataset.id, { off: c.off }); },
      'st-match-free': () => { const S = stScanState(); const c = S.card; const id = Stock.addFree(state, { n: (c.off && c.off.name) || ('Produit ' + c.code), cat: c.off ? Stock.offCat(c.off) : 'frais', packG: c.off ? Stock.offPackG(c.off) : 0, brand: c.off && c.off.brand, code: c.code }); Stock.learnCode(state, c.code, id); stCardFor(c.code, id, { off: c.off }); },
      'st-new-cat': el => { const S = stScanState(); const c = S.card; const i = $('#st-newname'); const nm = (i && i.value.trim()) || ('Produit ' + c.code); const id = Stock.addFree(state, { n: nm.charAt(0).toUpperCase() + nm.slice(1), cat: el.dataset.v, code: c.code }); Stock.learnCode(state, c.code, id); stCardFor(c.code, id, {}); },
      'st-undo': () => { const S = stScanState(); const u = S.undo; if (!u) return; const l = Stock.lotByKey(state, u.k); const p = Stock.prod(state, u.id); if (l && u.n > 1) { l.g -= u.u || Stock.unitG(p, l.g / u.n); u.n -= 1; } S.undo = null; Stock.sync(state); save(true); S.msg = '−1 ' + stName(u.id); sscanPanel(); }
    };
  }
  function stockListeners() {
    document.addEventListener('input', e => {
      const c = e.target.dataset && e.target.dataset.c;
      if (c === 'st-q') { state.ui._sf = Object.assign(state.ui._sf || {}, { q: e.target.value }); const pos = e.target.selectionStart; render(); const i = $('#st-q'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (x) {} } }
      else if (c === 'st-search') { const S = state.ui._sa || (state.ui._sa = {}); S.q = e.target.value; const r = $('#st-results'); if (r) r.innerHTML = stResults(S.q); }
      else if (c === 'st-find-q') { const C = stScanState().card; if (C) { C.q = e.target.value; const r = $('#st-find-res'); if (r) r.innerHTML = stFindHTML(C); } }
      else if (c === 'st-card-q' || c === 'st-card-u') { // V5.8 : saisie directe, total recalculé sans fermer le clavier
        const C = stScanState().card; if (!C) return; const v = parseFloat(String(e.target.value).replace(',', '.'));
        if (c === 'st-card-q' && v >= 1) C.n = Math.min(99, Math.round(v)); if (c === 'st-card-u' && v > 0) { C.u = Math.min(5000, v); C.uGuess = false; }
        const p = Stock.prod(state, C.id); const el = $('#st-card-tot'); if (el) el.innerHTML = stTotHTML(C, stIsLiquid(p, C.off) ? 'ml' : 'g');
      }
      else if (c === 'st-card-d' || c === 'st-pick-d') { const D = c === 'st-card-d' ? stScanState().card : state.ui._sa && state.ui._sa.pick; if (D && e.target.value) { D.date = e.target.value; D.dmode = 'set'; D.dshort = null; const p = Stock.prod(state, D.id); const el = $('#' + c + 'l'); if (el) el.innerHTML = 'Date : <b>' + esc(stDateLabel(D, null)) + '</b>'; document.querySelectorAll('[data-a="' + c + 's"]').forEach(b => b.classList.remove('on')); } }
      else if (c === 'st-card-dt' || c === 'st-pick-dt') { const D = c === 'st-card-dt' ? stScanState().card : state.ui._sa && state.ui._sa.pick; const d = Stock.parseDate(e.target.value, todayISO()); if (D && d) { D.date = d; D.dmode = 'set'; D.dshort = null; const el = $('#' + c.replace(/t$/, '') + 'l'); if (el) el.innerHTML = 'Date : <b>' + esc(stDateLabel(D, null)) + '</b>'; const di = $('#' + c.replace(/t$/, '')); if (di) di.value = d; } }
      else if (c === 'st-date') { const S = state.ui._sa; if (S && S.pick) { S.pick.dateTxt = e.target.value; const el = $('#st-date-line'); if (el) el.innerHTML = stDateLineHTML(S.pick); } }
    });
    window.addEventListener('online', () => { stockQueueResolve(); });
  }
