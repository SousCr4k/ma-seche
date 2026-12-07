/* Ma sèche — js/app/2-aujourdhui.js — Aujourd'hui : widgets, bilan du soir, préparation, report des repas
 * V5.5 (N3-17) : app.js découpé en scripts classiques chargés dans l'ordre (index.html) ; ils partagent la même portée globale.
 * Les fonctions sont déclarées dans les modules ; tout ce qui s'exécute au chargement est dans 8-main.js. */
'use strict';
  /* =====================================================================
   * V4.5 — « ⏭ Reporter les repas non pris à demain (+1 jour) »
   * Les repas non pris d'un jour passent au lendemain et toute la suite glisse d'un jour ;
   * un souper « placard » est absorbé pour que les courses du lundi / jeudi ne bougent pas.
   * Les repas déjà mangés restent dans l'historique du jour (avec leurs macros figées).
   * ===================================================================== */
  function unloggedOn(date) {
    const pd = planDayFor(date); if (!pd) return [];
    const r = state.days[date] || { eaten: {} };
    return pd.meals.filter(m => !(r.eaten && r.eaten[m.slot]) && !(r.postponed && r.postponed[m.slot]) && !(r.missed && r.missed[m.slot])).map(m => m.slot);
  }
  function unloggedToday() { return unloggedOn(todayISO()); }
  function postBtn() {
    const n = unloggedToday().length; if (!n) return '';
    const date = todayISO(); const now = nowMin(); // V5.1 : rien à reporter avant l'heure du premier repas manqué
    if (!unloggedToday().some(sl => { const t = mealTimeFor(date, sl); return t != null && now >= t + 45; })) return '';
    return '<button class="post-btn" data-a="postpone-day"><span class="pi">⏭</span><span class="grow"><b>Reporter les repas non pris à demain (+1 jour)</b><small>' + n + ' repas pas encore pris aujourd\'hui · toute la suite de la semaine glisse d\'un jour</small></span></button>';
  }
  /* fige dans le journal les repas déjà mangés (leurs macros ne bougent plus si le planning se décale) */
  function freezeEaten() {
    plan.days.forEach(d => {
      const r = state.days[d.date]; if (!r || !r.eaten) return;
      d.meals.forEach(m => {
        if (!r.eaten[m.slot] || (r.skip && r.skip[m.slot])) return;
        r.log = r.log || {};
        const lg = r.log[m.slot];
        if (!lg) r.log[m.slot] = { mode: 'fresh', pct: 100, at: mealTimeFor(d.date, m.slot) || 0, stars: 0, fav: false, memo: '', tpl: m.tpl.id, name: mealTitle(m), kcal: Math.round(m.mac.kcal), p: Math.round(m.mac.p), c: Math.round(m.mac.c), f: Math.round(m.mac.f), ts: Date.now() };
        else if (lg.c == null) { const f = (lg.pct || 100) / 100; lg.tpl = lg.tpl || m.tpl.id; lg.kcal = Math.round(m.mac.kcal * f); lg.p = Math.round(m.mac.p * f); lg.c = Math.round(m.mac.c * f); lg.f = Math.round(m.mac.f * f); }
      });
    });
  }
  function freshWeight(id) { const t = DINNERS.find(x => x.id === id); return t ? t.items.reduce((a, it) => { const pr = CAT_INDEX[it.id]; return a + (pr && shelfDays(pr) < 14 ? (it.g || 0) : 0); }, 0) : 999; }
  function isPlacard(id) { const t = DINNERS.find(x => x.id === id); return !!(t && stockDinner(t)); }
  /* Cœur du report : renvoie { moved, msg } */
  function postponeFrom(date, opts) {
    opts = opts || {};
    const i = daysBetween(state.week.start, date); const r = dayRec(date);
    const open = unloggedOn(date);
    if (!open.length) return { moved: 0, msg: 'Tous les repas du jour sont déjà pris ✓' };
    freezeEaten();
    const D = state.week.dinners.slice(); const n = D.length;
    const dinOpen = open.indexOf('din') >= 0 && i >= 0 && i < n; const dejOpen = open.indexOf('dej') >= 0 && i > 0;
    let msg = '';
    const dropTail = (arr, from) => {
      let k = -1; for (let j = arr.length - 1; j > from; j--) if (isPlacard(arr[j])) { k = j; break; }
      if (k < 0) { let best = Infinity; for (let j = arr.length - 1; j > from; j--) { const f = freshWeight(arr[j]); if (f < best) { best = f; k = j; } } }
      if (k < 0) k = arr.length - 1;
      const id = arr.splice(k, 1)[0]; const dt = DINNERS.find(x => x.id === id);
      const fr = dt ? dt.items.map(it => CAT_INDEX[it.id]).filter(pr => pr && shelfDays(pr) <= 3) : [];
      msg = dt ? ' · « ' + dt.n.split(',')[0] + ' » sort de la semaine' + (isPlacard(id) ? ' (placard : rien ne se perd)' : fr.length ? ' — congèle ' + fr.map(pr => pr.n.replace(/^Delhaize\s+/i, '')).join(', ') + ' si tu l\'as déjà acheté' : '') : '';
    };
    if (dinOpen && dejOpen) {
      // dîner + souper non pris → demain : dîner = le dîner d'aujourd'hui, souper = le souper d'aujourd'hui
      const nd = D.slice(0, i).concat([D[i - 1]], D.slice(i)); dropTail(nd, i + 1); state.week.dinners = nd;
    } else if (dinOpen) {
      // dîner déjà pris → demain : souper = le souper d'aujourd'hui ; le dîner de demain devient un plat « placard »
      let j = -1; for (let x = D.length - 1; x > i; x--) if (isPlacard(D[x]) && D[x] !== D[i]) { j = x; break; }
      if (j > 0) { const X = D[j]; const nd = D.slice(); nd.splice(j, 1); nd.splice(i, 0, X); state.week.dinners = nd; msg = ' · dîner du ' + DAY_NAMES[DAY_KEYS[i + 1]].toLowerCase() + ' : « ' + (DINNERS.find(x => x.id === X) || {}).n.split(',')[0] + ' » (placard, avancé)'; }
      else {
        const X = (DINNERS.find(t => stockDinner(t) && t.id !== D[i] && t.id !== D[i - 1]) || {}).id || D[i];
        const nd = D.slice(0, i).concat([X], D.slice(i)); dropTail(nd, i + 1); state.week.dinners = nd;
        msg = ' · dîner du ' + DAY_NAMES[DAY_KEYS[i + 1]].toLowerCase() + ' : « ' + (DINNERS.find(x => x.id === X) || {}).n.split(',')[0] + ' » (placard)' + msg;
      }
    } else if (dejOpen) {
      // souper déjà pris, dîner non pris → le dîner passe à demain midi
      const nd = D.slice(); nd[i] = D[i - 1]; state.week.dinners = nd;
    }
    if (open.indexOf('pdj') >= 0 && i >= 0) {
      // le déjeuner (matin) non pris glisse aussi : chaque jour suivant reprend celui de la veille
      const pf = state.week.pdjFrom = state.week.pdjFrom || {}; const src = k => pf[k] || k;
      for (let j = DAY_KEYS.length - 1; j > i; j--) pf[DAY_KEYS[j]] = src(DAY_KEYS[j - 1]);
    }
    r.postponed = r.postponed || {}; open.forEach(sl => { r.postponed[sl] = true; });
    if (state.fridge) state.fridge.forEach(f => { if (!f.used && f.for.date === date) f.for.date = addDays(date, 1); }); // un reste reste valable demain
    if (opts.shiftExpiry) shiftFreshExpiry(1);
    plan = buildWeek(state);
    return { moved: open.length, msg };
  }
  /* +1 jour sur les dates d'achat des produits frais en stock (seulement sur ta demande explicite) */
  function shiftFreshExpiry(days) {
    const ids = new Set(Object.keys(state.bought || {}));
    Object.keys(state.inventory || {}).forEach(id => { if (state.inventory[id].g > 0) ids.add(id); });
    try { shoppingList(state, plan).lines.forEach(l => ids.add(l.id)); } catch (e) { }
    ids.forEach(id => { const pr = CAT_INDEX[id]; if (!pr || shelfDays(pr) >= 14) return; state.bought[id] = addDays(boughtDate(id), days); });
  }
  /* V5.2 (N2-14) : le report demande confirmation, et le message qui suit a un bouton « Annuler » */
  function postponeAsk() {
    const date = todayISO(); const open = unloggedOn(date); if (!open.length) { toast('Tous les repas du jour sont déjà réglés ✓'); return; }
    const pd = planDayFor(date);
    openSheet('<h2>Reporter à demain ?</h2><div class="small">' + open.map(sl => { const m = pd && pd.meals.find(x => x.slot === sl); return '• <b>' + SLOT_NAMES[sl] + '</b>' + (m ? ' : ' + esc(mealTitle(m)) : ''); }).join('<br>') + '</div>' +
      '<div class="small mt">Ces repas passent à demain, et <b>toute la suite de la semaine glisse d\'un jour</b> (liste de courses comprise). Tu pourras annuler pendant quelques secondes.</div>' +
      '<div class="xs muted mt">Tu ne les mangeras pas du tout ? Marque-les plutôt « Je n\'ai pas mangé » (appui long sur le repas) : rien ne glisse.</div>' +
      '<button class="btn orange block mt" data-a="postpone-day-ok">Oui, reporter à demain</button><button class="btn gray block" data-a="close">Non, laisser comme ça</button>');
  }
  function postponeDay() {
    const date = todayISO();
    const snap = JSON.stringify({ week: state.week, fridge: state.fridge || null, bought: state.bought || {}, days: plan.days.map(d => d.date).concat([date, addDays(date, 1)]).reduce((o, d) => { o[d] = state.days[d] === undefined ? null : state.days[d]; return o; }, {}) });
    const res = postponeFrom(date);
    if (!res.moved) { toast(res.msg); return; }
    save(true); closeSheet(); render(); Haptic.tap();
    undoToast('⏭ ' + res.moved + ' repas reporté' + (res.moved > 1 ? 's' : '') + ' à demain' + res.msg, () => {
      const S = JSON.parse(snap); state.week = S.week; if (S.fridge) state.fridge = S.fridge; state.bought = S.bought;
      Object.keys(S.days).forEach(d => { if (S.days[d] === null) delete state.days[d]; else state.days[d] = S.days[d]; });
      plan = buildWeek(state); save(true); render(); toast('Report annulé : la semaine est revenue comme avant');
    });
  }
  /* V4.5 — correctif unique demandé : lundi 30 nov., seule la salade tiède sardines a été mangée.
   * Les autres repas du lundi passent au mardi 1er déc., toute la suite glisse d'un jour, et les dates
   * des produits frais sont décalées d'un jour. Ne s'applique qu'une fois, sur la semaine du 29 nov. */
  function oneTimeShift1130() {
    const F = state.flags = state.flags || {}; if (F.shift1130) return;
    const MON = '2026-11-30';
    if (!state.week || state.week.start !== '2026-11-29' || todayISO() < '2026-12-01' || todayISO() > '2026-12-04') { F.shift1130 = 'skip'; return; }
    const already = Object.keys(state.days).some(d => d >= MON && d <= '2026-12-04' && state.days[d].postponed && Object.keys(state.days[d].postponed).length);
    if (already) { F.shift1130 = 'already'; return; }
    const pd = planDayFor(MON); if (!pd) { F.shift1130 = 'noplan'; return; }
    const r = dayRec(MON);
    // 1) lundi : on ne garde QUE la salade
    const salad = pd.meals.find(m => m.tpl.id === 'sardines-pdt' && r.eaten[m.slot]) || pd.meals.find(m => m.tpl.id === 'sardines-pdt');
    pd.meals.forEach(m => {
      if (salad && m === salad) return;
      if (r.log && r.log[m.slot]) { unlog(MON, m.slot); }
      else if (r.eaten[m.slot] && !(r.skip && r.skip[m.slot])) { applyInventory(MON, m.slot, -1); r.eaten[m.slot] = false; }
    });
    if (salad) {
      if (!r.eaten[salad.slot]) applyInventory(MON, salad.slot, 1);
      r.eaten[salad.slot] = true; r.log = r.log || {};
      if (!r.log[salad.slot]) r.log[salad.slot] = { mode: 'fresh', pct: 100, at: mealTimeFor(MON, salad.slot) || 0, stars: 0, fav: false, memo: '', tpl: 'sardines-pdt', name: mealTitle(salad), kcal: Math.round(salad.mac.kcal), p: Math.round(salad.mac.p), c: Math.round(salad.mac.c), f: Math.round(salad.mac.f), ts: Date.now() };
    } else {
      const any = plan.days.reduce((a, d) => a || d.meals.find(m => m.tpl.id === 'sardines-pdt'), null);
      const mac = any ? any.mac : { kcal: 520, p: 30, c: 55, f: 18 };
      r.extras.push({ name: 'Salade tiède pommes de terre, sardines & haricots verts', kcal: mac.kcal, p: mac.p, c: mac.c, f: mac.f });
    }
    // 2) le reste du lundi → mardi, toute la suite +1 jour, produits frais +1 jour
    const res = postponeFrom(MON, { shiftExpiry: true });
    F.shift1130 = 'done';
    save(true);
    setTimeout(() => { render(); toast('⏭ Planning décalé de +1 jour : lundi = la salade sardines, ' + res.moved + ' repas du lundi passés à aujourd\'hui' + res.msg); }, 300);
  }
  /* ---------- Favoris : privilégiés à la création de la semaine suivante ---------- */
  function avgStars(tplId) { const a = []; Object.keys(state.days).forEach(d => { const lg = state.days[d].log; if (lg) Object.keys(lg).forEach(sl => { if (lg[sl].tpl === tplId && lg[sl].stars) a.push(lg[sl].stars); }); }); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : 3; }
  const EXILL = {};
  const TYPE_ICON = { repos: '😴', muscu: '🏋️', marche: '🚶', marche2: '🥾' };
  const TYPE_NAME = { repos: 'Repos', muscu: 'Muscu', marche: 'Grosse marche', marche2: 'Marche modérée' };
  const WEEKDAY_KEYS = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
  const WD_NAMES = { dim: 'Dimanche', lun: 'Lundi', mar: 'Mardi', mer: 'Mercredi', jeu: 'Jeudi', ven: 'Vendredi', sam: 'Samedi' };
  /* V5.5 (V54-04, règle 10) : icônes dessinées, même taille et même épaisseur partout ; jamais de caractère spécial dans un bouton */
  const SVGP = {
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', pause: '<path d="M9 6v12M15 6v12"/>', square: '<rect x="5" y="5" width="14" height="14" rx="3"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>', star: '<path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.8l-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/>',
    pin: '<path d="M9 4h6l-1 5 3 3H7l3-3zM12 15v5"/>', swap: '<path d="M7 4v14M4 15l3 3 3-3M17 20V6M14 9l3-3 3 3"/>', refresh: '<path d="M19 8a7.5 7.5 0 1 0 .5 6M19 3.5V8h-4.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', trash: '<path d="M4.5 7h15M10 11v6M14 11v6M6 7l1 12.5h10L18 7M9 7V4.5h6V7"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', chevL: '<path d="M15 5l-7 7 7 7"/>', chevR: '<path d="M9 5l7 7-7 7"/>', chevD: '<path d="M5 9l7 7 7-7"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.4"/>',
    lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>', unlock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 6.8-1.2"/>',
    timer: '<circle cx="12" cy="13.5" r="7"/><path d="M12 9.5v4l2.5 2M9.5 3h5"/>', play: '<path d="M8 5.5v13l10.5-6.5z"/>', stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2"/>',
    share: '<path d="M12 15V4M8 8l4-4 4 4M6 12v7h12v-7"/>', warn: '<path d="M12 4l9 16H3zM12 10v4.5M12 17.4v.4"/>', walk: '<circle cx="13" cy="4.8" r="1.8"/><path d="M10 21l2.2-6.5L15 17v4M12.2 14.5l.8-5.5-3.5 1.5L8 14M13 9l2.5 3.5H18"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', list: '<path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.1M4.5 12h.1M4.5 17.5h.1"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>', hand: '<path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V12M11 11V5a1.5 1.5 0 0 1 3 0v6M14 11V6.5a1.5 1.5 0 0 1 3 0v7c0 4-2.5 7-6 7-2.6 0-4.1-1.4-5.6-3.6L3.5 13a1.5 1.5 0 0 1 2.5-1.6L8 14"/>',
    dumbbell: '<path d="M3 10v4M6 7.5v9M18 7.5v9M21 10v4M6 12h12"/>', home: '<path d="M4 11l8-6.5 8 6.5M6.5 9.5V20h11V9.5"/>', bag: '<path d="M7 8V6a5 5 0 0 1 10 0v2M5 8h14l-1 12.5H6z"/>',
    volume: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>', mute: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4zM16 9.5l5 5M21 9.5l-5 5"/>',
    medal: '<circle cx="12" cy="15" r="5"/><path d="M8.5 11L6 3.5h4l2 4 2-4h4L15.5 11"/>', target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".6"/>',
    route: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h7.5a3 3 0 0 0 0-6h-7a3 3 0 0 1 0-6H16"/>', moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V5.5a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h3"/>', send: '<path d="M4 12l16-7.5-6 16-2.5-6.5z"/>',
    cam: '<path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    mic: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',
    scan: '<path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 8v8M11 8v8M14 8v8M17 8v8"/>',
    down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.5M12 18v2.5M3.5 12H6M18 12h2.5M6 6l1.8 1.8M16.2 16.2L18 18M6 18l1.8-1.8M16.2 7.8L18 6"/>',
    plate: '<circle cx="12" cy="13" r="7"/><circle cx="12" cy="13" r="3.5"/><path d="M4 3.5v4.5M2.5 3.5v3a1.5 1.5 0 0 0 3 0v-3"/>',
    book: '<path d="M4.5 5.5c3-1 5.5-.5 7.5 1v13c-2-1.5-4.5-2-7.5-1zM19.5 5.5c-3-1-5.5-.5-7.5 1v13c2-1.5 4.5-2 7.5-1z"/>',
    cart: '<path d="M3 4h2.2l2.3 11h10.2l2.1-7.5H6.4"/><circle cx="9.5" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>',
    rec: '<circle cx="12" cy="12" r="6" fill="currentColor"/>',
    box: '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>',
    undo: '<path d="M9 7L4.5 11.5 9 16M5 11.5h9a5.5 5.5 0 0 1 0 11h-2"/>',
    tag: '<path d="M4 4h7.5L20 12.5 12.5 20 4 11.5zM8 8h.1"/>',
    skip: '<path d="M5 6l8 6-8 6zM17 6v12"/>',
    map: '<path d="M9 5L3.5 7v12L9 17l6 2 5.5-2V5L15 7zM9 5v12M15 7v12"/>',
    image: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M20.5 16l-5-5-8 8"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    gesture: '<path d="M4 12h16M15 7l5 5-5 5M9 7l-5 5 5 5"/>', bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5h4"/>', save: '<path d="M5 4.5h11l3 3v12H5zM8 4.5V9h7V4.5M8 19.5v-5.5h8v5.5"/>', pot: '<path d="M4 10h16v6.5a3.5 3.5 0 0 1-3.5 3.5h-9A3.5 3.5 0 0 1 4 16.5zM2 10h20M9 6.5c0-1 1-1 1-2M14 6.5c0-1 1-1 1-2"/>'
  };
  const ICONS = {
    today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><circle cx="12" cy="15" r="1.6" fill="currentColor"/></svg>',
    repas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10"/><path d="M17 21V3c-2.5 1.5-3.5 4-3.5 7.5V13H17"/></svg>',
    courses: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2.2l2.3 11h10.2l2.1-7.5H6.4"/><circle cx="9.5" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/></svg>',
    sport: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/></svg>',
    reglages: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>'
  };
  function dayBalance(date) {
    const type = dayTypeFor(date); const tg = dayTargets(state, type); const e = eatenMacros(date); const rec = dayRec(date);
    const si = stepsInfo(date); const kpp = kcalPerStep();
    // V5.0 : dès que le coach a assez de données, on part de TA dépense mesurée (moyenne de tes journées réelles)
    const C = isV5() ? coachData() : null; const useCoach = !!(C && C.exp); // V5.1 : une seule dépense dans toute l'app
    const maint = useCoach ? C.exp.tdee : (state.profile.maintenanceKcal || 2100);
    const ref = useCoach ? Math.round(coachProfile().stepsAvg || 8000) : 8000; // la dépense de référence correspond à tes pas habituels
    const muscu = sessionKcal(date, useCoach);
    const trk = tracks().filter(t => t.date === date);
    const trkKm = trk.reduce((s, t) => s + t.dist, 0) / 1000;
    let stepsK = 0, basis = 'pas';
    if (si.n != null) stepsK = (si.n - ref) * kpp;
    else if (trk.length) { stepsK = trk.reduce((s, t) => s + ((t.kcal && t.kcal.net) || 0), 0); basis = 'trajets'; }
    else basis = 'aucune donnée de pas';
    const spend = Math.round(maint + stepsK + muscu);
    return { tg, e, water: rec.water || 0, si, trk, trkKm, spend, deficit: Math.round(spend - e.kcal), muscu, basis, type, maint, useCoach, ref, margin:useCoach ? C.exp.margin : null };
  }
  function dayBalanceCard(date) {
    const b = dayBalance(date); const tile = (ic, lab, v, goal, unit, cls) => { const pct = goal ? Math.min(100, v / goal * 100) : 0; return '<div class="bal-t"><span>' + ic + ' ' + lab + '</span><b>' + (v == null ? '—' : fmtInt(v)) + '<small> / ' + fmtInt(goal) + unit + '</small></b><i class="' + (cls || '') + '"><u style="width:' + pct + '%"></u></i></div>'; };
    const late = nowMin() >= 19 * 60 || ['pdj', 'dej', 'col', 'din'].every(s => dayRec(date).eaten[s]);
    const showDef = date < todayISO() || nowMin() >= 19 * 60 + 30; // V5.1 : pas de « victoire » à 8 h du matin
    return '<details class="card bal" ' + (late ? 'open' : '') + '><summary><b>📊 Bilan du jour</b><span>' + (showDef && (b.si.n != null || b.e.kcal) ? 'déficit estimé ≈ ' + fmtInt(b.deficit) + ' kcal' : showDef ? 'se remplit au fil de la journée' : 'bilan complet après 19 h 30') + '</span></summary>' +
      '<div class="bal-g">' + tile('🔥', 'Calories', r0(b.e.kcal), b.tg.kcal, '') + tile('🥩', 'Protéines', r0(b.e.p), b.tg.p, ' g') + tile('👟', 'Pas' + (b.si.n ? ' · ≈ ' + fmtInt(stepsKcal(b.si.n)) + ' kcal' : ''), b.si.n, b.si.goal, '') + tile('💧', 'Eau', b.water, (isV5() ? waterGoalFor(date) : state.sched.waterGoal), ' ml') + '</div>' +
      '<div class="bal-d"><div class="row"><span class="grow">Dépense estimée</span><b>≈ ' + fmtInt(b.spend) + ' kcal</b></div><div class="row"><span class="grow">Mangé</span><b>' + fmtInt(b.e.kcal) + ' kcal</b></div>' + (showDef ? '<div class="row"><span class="grow"><b>Déficit réel estimé</b></span><b>' + (b.deficit >= 0 ? '−' : '+') + fmtInt(Math.abs(b.deficit)) + ' kcal</b></div>' : '<div class="row"><span class="grow xs muted">Le déficit du jour s\'affiche après 19 h 30, quand la journée est presque complète.</span></div>') + '</div>' +
      (b.trk.length ? '<div class="small mt">🗺 ' + b.trk.length + ' trajet' + (b.trk.length > 1 ? 's' : '') + ' · ' + fmtN(b.trkKm, 1) + ' km <button class="link-btn" data-a="trk-open" data-id="' + b.trk[0].id + '">voir</button></div>' : '') +
      '<div class="xs muted mt">Estimation : ' + (b.useCoach ? 'ta dépense mesurée ' + fmtInt(b.maint) + ' ± ' + b.margin + ' kcal (avec tes ≈ ' + fmtInt(b.ref) + ' pas habituels) ' : 'maintien ' + fmtInt(state.profile.maintenanceKcal || 2100) + ' kcal (≈ 8 000 pas, sans séance) ') + (b.basis === 'pas' ? '± pas réels' : b.basis === 'trajets' ? '+ trajets enregistrés' : '(pas non synchronisés)') + (b.muscu ? ' + séance ≈ ' + b.muscu + ' kcal' : '') + '. À ±10–15 % près : ton poids moyen sur 2 semaines reste le vrai juge.</div></details>';
  }
  /* =====================================================================
   * V4.1 — PRÉPARATION À L'AVANCE : heure de début, marge, minuteur global
   * ===================================================================== */
  function prepMargin() { const m = +state.profile.prepMargin; return isNaN(m) ? 5 : Math.max(0, Math.min(15, m)); }
  /* Temps de la recette (préparation + cuisson) ; un dîner (midi) = réchauffer le reste de la veille */
  /* V5.3 (R-03) : temps affiché (« 15 à 20 min » + ⚡ pour les express) et durée en minutes (borne haute) */
  function tplTime(t) { return t && t.time ? (t.express ? '⚡ ' : '') + t.time : ''; }
  function tplMinutes(t) { const n = String((t && t.time) || '').match(/\d+/g); return n ? Math.max.apply(null, n.map(Number)) : 0; }
  function prepTimes(meal, date) {
    const tpl = meal.tpl || {};
    // V4.4 : « 5 min de réchauffage » UNIQUEMENT si un vrai reste a été loggé (cuisiné en double)
    if (date && leftoverFor(date, meal.slot)) return { prep: 1, cook: Math.min(5, tpl.reheatMin || 5), label: 'réchauffage' };
    const t = tplMinutes(tpl) || 10;
    const prep = tpl.prep != null ? tpl.prep : Math.min(10, Math.round(t / 3));
    const cook = tpl.cook != null ? tpl.cook : Math.max(0, t - prep);
    return { prep, cook, label: 'préparation' };
  }
  function mealTimeFor(date, slot) { const { sch } = daySchedule(date); const it = sch.items.find(i => i.kind === 'meal' && i.slot === slot); return it ? it.t : null; }
  function prepInfo(meal, date) {
    const pt = prepTimes(meal, date); const margin = prepMargin(); const total = pt.prep + pt.cook + margin;
    const at = mealTimeFor(date, meal.slot); if (at == null) return null;
    return { prep: pt.prep, cook: pt.cook, margin, total, at, start: at - total, label: pt.label };
  }
  function prepLine(meal, date) {
    const p = prepInfo(meal, date); if (!p) return '';
    const run = state.prep && state.prep.date === date && state.prep.slot === meal.slot && state.prep.end > Date.now() - 30 * 60000;
    return '<div class="prepline"><div class="grow"><b>🍳 Commencer à ' + hm(p.start) + '</b> <span>(' + p.total + ' min avec marge) pour manger à ' + hm(p.at) + '</span><div class="xs muted">' + p.prep + ' min de ' + (p.label === 'réchauffage' ? 'mise en place' : 'préparation') + ' + ' + p.cook + ' min de ' + (p.label === 'réchauffage' ? 'réchauffage' : 'cuisson') + ' + ' + p.margin + ' min de marge</div></div>' +
      (run ? '<button class="btn sm gray" data-a="prep-stop">' + ic('stop') + ' Arrêter</button>' : '<button class="btn sm orange" data-a="prep-start" data-date="' + date + '" data-slot="' + meal.slot + '">' + ic('play') + ' Lancer la prépa (' + p.total + ' min)</button>') + '</div>';
  }
  function prepBanner() {
    const P = state.prep; if (!P) return '';
    const now = Date.now(); if (now > P.end + 30 * 60000) return '';
    const done = now >= P.end;
    const late = P.end - P.planned;
    return '<div class="banner prepb ' + (done ? 'done' : '') + '"><span style="font-size:var(--t-20)">' + (done ? '🍽️' : '🍳') + '</span><div class="grow"><b>' + (done ? esc(P.label) + ' : à table !' : 'Prépa ' + esc(P.label.toLowerCase()) + ' · reste <span data-end="' + P.end + '">' + mmss((P.end - now) / 1000) + '</span>') + '</b>' +
      '<span class="small">' + esc(P.dish) + ' · prêt vers ' + new Date(P.end).toLocaleTimeString('fr-BE', { hour: '2-digit', minute: '2-digit' }).replace(':', 'h') + (Math.abs(late) >= 60000 ? ' (prévu ' + new Date(P.planned).toLocaleTimeString('fr-BE', { hour: '2-digit', minute: '2-digit' }).replace(':', 'h') + ', ' + (late > 0 ? '+' : '−') + Math.round(Math.abs(late) / 60000) + ' min)' : ' (pile à l\'heure)') + '</span>' +
      (done ? '' : '<div class="cart-bar"><i data-progress-end="' + P.end + '" data-total="' + (P.total * 60) + '" style="width:' + Math.min(100, (now - P.start) / (P.end - P.start) * 100) + '%"></i></div>') + '</div>' +
      '<button class="btn sm ' + (done ? '' : 'gray') + '" data-a="prep-stop">' + (done ? 'OK' : '■') + '</button></div>';
  }
  function startPrep(date, slot) {
    const pd = planDayFor(date); const meal = pd && pd.meals.find(m => m.slot === slot); if (!meal) return;
    const p = prepInfo(meal, date); if (!p) return;
    const now = Date.now(); const planned = new Date(parseDate(date)); planned.setHours(Math.floor(p.at / 60), p.at % 60, 0, 0);
    const end = now + p.total * 60000;
    state.timers = (state.timers || []).filter(t => t.id !== 'prep');
    state.timers.push({ id: 'prep', label: SLOT_NAMES[slot] + ' prêt', end, total: p.total * 60 });
    state.prep = { date, slot, start: now, end, planned: planned.getTime(), total: p.total, label: SLOT_NAMES[slot], dish: mealTitle(meal) };
    Beep.unlock(); save(); render();
    toast('🍳 Prépa lancée : prêt vers ' + new Date(end).toLocaleTimeString('fr-BE', { hour: '2-digit', minute: '2-digit' }).replace(':', 'h'));
  }
  /* =====================================================================
   * V5.0 — WIDGETS DE L'ÉCRAN « AUJOURD'HUI » (réorganiser / masquer / épingler par appui long)
   * ===================================================================== */
  const WIDGETS = {
    daytype: 'Type de journée', reste: 'Reste du jour', next: 'Prochain repas', poids: 'Poids tendance', depense: 'Dépense estimée',
    objectif: 'Objectif', constance: 'Constance', eau: 'Hydratation', activite: 'Activité (pas, séance)', bilan: 'Bilan hebdo & conseils',
    courses: 'Courses', ressenti: 'Pesée & ressenti du jour', journee: 'Ma journée (planning)'
  };
  const WIDGET_DEFAULT = ['reste', 'next', 'eau', 'journee', 'activite', 'soir', 'bilan', 'poids', 'depense', 'objectif', 'constance', 'daytype', 'courses', 'ressenti'];
  const WIDGET_HIDDEN = ['poids', 'depense', 'objectif', 'constance', 'daytype', 'courses', 'ressenti'];
 // V5.1 : 6 blocs à l'écran, le reste dans « Personnaliser »
  function widgetCfg() {
    const w = state.ui.widgets = state.ui.widgets || {}; w.hidden = w.hidden || {};
    if (w.v !== 2) { w.order = WIDGET_DEFAULT.slice(); w.hidden = {}; WIDGET_HIDDEN.forEach(k => { w.hidden[k] = true; }); w.v = 2; }
    const order = (w.order || []).filter(k => WIDGETS[k]); WIDGET_DEFAULT.forEach(k => { if (order.indexOf(k) < 0) order.push(k); });
    w.order = order; return w;
  }
  function assembleWidgets(W) {
    const cfg = widgetCfg(); let h = '';
    cfg.order.forEach(k => { if (cfg.hidden[k] || !W[k]) return; h += '<section class="wdg" data-lp="wdg" data-w="' + k + '">' + W[k] + '</section>'; });
    h += '<button class="link-btn wdg-edit" data-a="wdg-edit">' + ic('gear') + '︎ Personnaliser cet écran</button>';
    return h;
  }
  function openWidgetEdit() {
    const cfg = widgetCfg();
    openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>Personnaliser « Aujourd\'hui »</h2><div class="small muted">Monte, descends ou masque chaque bloc. Astuce : appui long sur un bloc pour le déplacer directement.</div>' +
      '<div class="group mt">' + cfg.order.map((k, i) => '<div class="cell"><button class="mini ' + (cfg.hidden[k] ? '' : 'on') + '" data-a="wdg-tog" data-w="' + k + '">' + (cfg.hidden[k] ? 'Masqué' : 'Visible') + '</button><span class="grow small' + (cfg.hidden[k] ? ' muted' : '') + '">' + esc(WIDGETS[k]) + '</span><button class="mini" data-a="wdg-move" data-w="' + k + '" data-d="-1" ' + (i ? '' : 'disabled') + ' aria-label="Monter">' + ic('up') + '</button><button class="mini" data-a="wdg-move" data-w="' + k + '" data-d="1" ' + (i < cfg.order.length - 1 ? '' : 'disabled') + ' aria-label="Descendre">' + ic('down') + '</button></div>').join('') + '</div>' +
      '<div class="sec-title"><b>Affichage</b></div><div class="group"><div class="cell"><span class="grow small">Calories</span><div class="seg" style="max-width:220px">' + [['reste', 'Restant'], ['conso', 'Consommé']].map(x => '<button class="' + ((state.ui.remainMode || 'reste') === x[0] ? 'on' : '') + '" data-a="remain-mode" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div></div>' +
      '<label class="cell"><span class="grow small">Masquer les chiffres de poids (suivre seulement la tendance, les mensurations et les photos)</span><span class="toggle"><input type="checkbox" data-c="hide-weight" ' + (state.ui.hideWeight ? 'checked' : '') + '><span></span></span></label></div>' +
      '<button class="btn gray block mt" data-a="wdg-reset">Revenir à l\'ordre par défaut</button>', 'wdgedit');
  }
  function coachData() {
    const key = todayISO() + '|' + (state.savedAt || 0);
    if (_coachMemo && _coachMemo.key === key) return _coachMemo;
    const today = todayISO();
    const series = COACH.trend(state.log, today);
    const days = [];
    for (let i = 42; i >= 1; i--) { const d = addDays(today, -i); const c = dayComplete(d); days.push({ date: d, kcal: eatenMacros(d).kcal, complete: c, untracked: !c && untrackedByChoice(d) }); }
    const exp = COACH.expenditure(days, series, coachProfile(), today);
    const pf = state.profile;
    const proj = COACH.projection(series, pf.goalWeight, pf.ratePct || 0.6);
    _coachMemo = { key, series, days, exp, proj, now: series.length ? series[series.length - 1] : null };
    return _coachMemo;
  }
  /* V5.2 (N2-09, N4-05) : une seule source pour le poids et la dépense.
   *  • profile.weightKg suit ton POIDS TENDANCE dès la première pesée (kcal des pas, trajets, g de protéines par kg…) ;
   *  • profile.tdeeLive = ta dépense mesurée (arrondie à 50) dès 50 % de calibrage : la pause maintien et la sortie
   *    de sèche visent ce chiffre au lieu des 2 050 kcal fixes / de la maintenance du profil. */
  function syncFromCoach() {
    let C; try { C = coachData(); } catch (e) { return false; }
    const pf = state.profile; let changed = false;
    const live = C.exp && C.exp.measured != null && C.exp.calib >= 0.5 ? Math.round(C.exp.tdee / 50) * 50 : 0;
    if ((pf.tdeeLive || 0) !== live) { if (live) pf.tdeeLive = live; else delete pf.tdeeLive; changed = true; }
    if (C.now) { const w = Math.round(C.now.t * 10) / 10; if (Math.abs((pf.weightKg || 0) - w) >= 0.05) { pf.weightKg = w; changed = true; } pf.weightFromTrend = true; }
    return changed;
  }
  function coachProfile() {
    const pf = state.profile; const st = stepsState(); const vals = Object.keys(st.log || {}).sort().slice(-14).map(d => st.log[d].n).filter(n => n > 0);
    return Object.assign({}, pf, { stepsAvg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : (pf.stepsAvg || 8000), sessionsWk: pf.sessionsWk || (state.sport && state.sport.plan ? 3 : 0) });
  }
  /* Une journée compte pour le calcul de la dépense si tu l'as vraiment enregistrée */
  /* V5.2 (N2-03, N3-14) : une journée ne compte pour la dépense mesurée que si
   *  • chaque repas prévu est RÉGLÉ : mangé (comme prévu ou autre chose), reporté, ou « je n'ai pas mangé » ;
   *  • et, les jours où une partie est hors plan (vendredi, dimanche, samedi), si tu as répondu « oui, j'ai tout noté ».
   * Un repas simplement oublié ne fait donc plus croire au coach que tu manges moins.
   * Les journées notées avant la V5.2 gardent l'ancienne règle, pour ne pas perdre ton calibrage. */
  function mealSettled(r, slot) { return !!(r && ((r.eaten && r.eaten[slot]) || (r.postponed && r.postponed[slot]) || (r.missed && r.missed[slot]))); }
  function plannedSlots(date) { const pd = planDayFor(date); if (pd) return pd.meals.map(m => m.slot); const r = state.days[date]; return r && r.snapSlots ? r.snapSlots : null; }
  function unsettledOn(date) { const sl = plannedSlots(date); const r = state.days[date] || {}; return sl ? sl.filter(s => !mealSettled(r, s)) : []; }
  function partialDay(date) { const pd = planDayFor(date); if (pd) return !!pd.partial; const r = state.days[date]; return r && r.snapSlots ? !!r.snapPartial : true; }
  /* V5.3 (V52-01) : jour que tu as CHOISI de ne pas suivre (le coach ne le compte pas comme un oubli) :
   * une pause (vacances, maladie…), ou le week-end en mode « Sans suivi » (vendredi soir, samedi, dimanche avant le souper). */
  function untrackedByChoice(date) {
    if (isPaused(date)) return true;
    if (state.profile.weekendMode === 'off') { const k = weekdayKey(date); return k === 'sam' || k === 'ven' || k === 'dim'; }
    return false;
  }
  function dayComplete(date) {
    const r = state.days[date]; if (!r) return false;
    if (isPaused(date) || r.incomplete) return false;
    if (r.complete) return true; // « oui, j'ai tout noté »
    if (state.profile.weekendMode === 'off' && weekdayKey(date) === 'sam') return false;
    const pd = planDayFor(date);
    if (date < (state.flags.v52from || '0000-00-00')) { // ancienne règle (V5.1), seulement pour les jours d'avant la mise à jour
      const cov = pd ? (pd.meals.length ? pd.meals.filter(m => (r.eaten && r.eaten[m.slot]) || (r.postponed && r.postponed[m.slot])).length / pd.meals.length : 0) : (r.snapCov || 0);
      const partial = pd ? !!pd.partial : !!r.snapPartial;
      const ext = (r.extras || []).reduce((s, x) => s + (x.kcal || 0), 0);
      if (cov >= 0.75) return partial ? ext >= 400 : true;
      return ext >= 1200;
    }
    if (!plannedSlots(date)) return false;        // jour hors planning (samedi…) : seulement sur ta réponse
    if (unsettledOn(date).length) return false;   // un repas n'est ni mangé, ni reporté, ni « pas mangé »
    return !partialDay(date);                     // vendredi / dimanche : il faut aussi ta réponse du soir
  }
  /* V5.2 : la question du soir (et du lendemain matin si tu l'as ratée) */
  function settleCard() {
    const now = nowMin(); const today = todayISO();
    const ask = [];
    if (now >= 20 * 60) ask.push(today);
    if (now < 14 * 60) ask.push(addDays(today, -1));
    for (const date of ask) {
      const r = state.days[date]; if (isPaused(date)) continue;
      if (r && (r.complete || r.incomplete)) continue;
      if (!r && date !== today) continue;
      const open = unsettledOn(date); const pd = planDayFor(date);
      const needNoted = !plannedSlots(date) || partialDay(date);
      if (!open.length && !needNoted) continue;
      const when = date === today ? 'aujourd\'hui' : 'hier';
      let h = '<div class="card wcard settle"><div class="kicker">' + (date === today ? 'Ce soir' : 'Hier, ' + esc(fmtDayDate(date))) + '</div>';
      if (open.length) {
        const sl = open[0]; const m = pd && pd.meals.find(x => x.slot === sl);
        h += '<b>Ton ' + SLOT_NAMES[sl].toLowerCase() + (m ? ' (' + esc(mealTitle(m)) + ')' : '') + ', tu l\'as mangé ?</b>' + (open.length > 1 ? '<div class="xs muted">Encore ' + (open.length - 1) + ' autre' + (open.length > 2 ? 's' : '') + ' repas à régler ensuite.</div>' : '') +
          '<div class="row wrap mt">' + (m ? '<button class="btn sm" data-a="eat-planned" data-date="' + date + '" data-slot="' + sl + '">Oui, comme prévu</button>' : '') + '<button class="btn sm tint" data-a="eat-other" data-date="' + date + '" data-slot="' + sl + '">Autre chose</button><button class="btn sm gray" data-a="meal-missed" data-date="' + date + '" data-slot="' + sl + '">Je n\'ai pas mangé</button></div>';
      } else {
        h += '<b>Tu as tout noté ' + when + ' ?</b><div class="xs muted">Une partie de la journée était hors plan. Si oui, elle compte pour mesurer ta dépense ; sinon, elle est simplement mise de côté.</div>' +
          '<div class="row wrap mt"><button class="btn sm" data-a="day-noted" data-date="' + date + '" data-v="1">Oui, tout est noté</button><button class="btn sm tint" data-a="journal-open-d" data-date="' + date + '">Compléter</button><button class="btn sm gray" data-a="day-noted" data-date="' + date + '" data-v="0">Non, il manque des choses</button></div>';
      }
      return h + '</div>';
    }
    return '';
  }
  function isPaused(date) { return (state.pauses || []).some(p => p.from && date >= p.from && (!p.to || date <= p.to)); }
  function constance(date) { let n = 0; for (let i = 0; i < 7; i++) { const d = addDays(date, -i); const r = state.days[d]; if (r && ((r.log && Object.keys(r.log).length) || (r.extras && r.extras.length) || (r.eaten && Object.values(r.eaten).some(Boolean)))) n++; } return n; }
  /* ---------- Widgets ---------- */
  function wPoids() {
    const C = coachData(); const now = C.now;
    if (!now) return '<div class="card wcard"><div class="kicker">Poids tendance</div><div class="small muted">Pèse-toi le matin, après les toilettes, avant de manger : la tendance apparaît dès la première pesée.</div><button class="btn sm mt" data-a="checkin-open">' + ic('plus') + ' Pesée du jour</button></div>';
    const w7 = COACH.trendAt(C.series, addDays(todayISO(), -7));
    const dlt = w7 ? now.t - w7.t : 0;
    const last30 = C.series.slice(-30);
    const hide = state.ui.hideWeight;
    const todayW = state.log[todayISO()] && state.log[todayISO()].w > 0;
    return '<div class="card wcard"><div class="row"><div class="grow"><div class="kicker">Poids tendance ' + qmark('tendance') + '</div><div class="hero-k">' + (hide ? (dlt <= 0 ? '↘︎' : '↗︎') : fmtN(now.t, 1) + ' kg') + '</div>' +
      '<div class="small ' + (dlt <= 0 ? '' : 'muted') + '">' + (dlt <= 0 ? '↘︎ ' : '↗︎ ') + (hide ? fmtN(Math.abs(dlt / now.t * 100), 1) + ' %' : fmtN(Math.abs(dlt), 2) + ' kg') + ' sur 7 jours</div></div>' + spark(last30.map(p => p.t), 120, 44) + '</div>' +
      (todayW ? '<div class="xs muted mt">✓ Pesée du jour enregistrée</div>' : '<button class="btn sm mt" data-a="checkin-open">' + ic('plus') + ' Pesée du jour</button>') + '</div>';
  }
  function wDepense() {
    const C = coachData(); const e = C.exp;
    return '<div class="card wcard tapcard" role="button" tabindex="0" data-a="exp-why"><div class="kicker">Dépense estimée ' + qmark('depense') + '</div><div class="row"><div class="hero-k grow">' + fmtInt(e.tdee) + ' <small>± ' + e.margin + ' kcal/j</small></div></div>' +
      '<div class="xs muted">' + (e.calib < 1 ? 'Calibrage : ' + e.nDays + ' journée' + (e.nDays > 1 ? 's' : '') + ' complète' + (e.nDays > 1 ? 's' : '') + ' sur 14–21 · ' + Math.round(e.calib * 100) + ' % mesuré, le reste par formule' : 'Mesurée sur tes ' + e.nDays + ' dernières journées complètes') + ' · voir pourquoi ›</div></div>';
  }
  function wObjectif() {
    const C = coachData(); const pf = state.profile; const goal = pf.goalWeight; if (!goal || !C.now) return '';
    const start = pf.startWeight || (C.series[0] && C.series[0].t) || C.now.t;
    const pct = Math.max(0, Math.min(100, (start - C.now.t) / Math.max(0.1, start - goal) * 100));
    const pj = C.proj;
    const when = pj && !pj.reached ? fmtDayDate(addDays(todayISO(), pj.days)) + ' (entre ' + fmtDayDate(addDays(todayISO(), pj.early)) + ' et ' + fmtDayDate(addDays(todayISO(), pj.late)) + ')' : pj && pj.reached ? 'atteint 🎉' : '—';
    return '<div class="card wcard"><div class="kicker">Objectif ' + (state.ui.hideWeight ? '' : fmtN(goal, 1) + ' kg') + '</div><div class="pbar5"><i style="width:' + pct + '%"></i></div><div class="row mt"><b class="grow">' + Math.round(pct) + ' % parcouru</b><span class="small muted">arrivée estimée</span></div><div class="small">' + esc(when) + (pj && !pj.fromData && !pj.reached ? ' <span class="b est">estimé au rythme visé</span>' : '') + '</div></div>';
  }
  function wConstance() {
    const n = constance(todayISO());
    return '<div class="card wcard"><div class="row"><div class="grow"><div class="kicker">Constance</div><b>' + n + ' jour' + (n > 1 ? 's' : '') + ' enregistré' + (n > 1 ? 's' : '') + ' sur 7</b><div class="xs muted">Pas de série qui retombe à zéro : chaque jour compte, rien ne se perd.</div></div><div class="dots7">' +
      [6, 5, 4, 3, 2, 1, 0].map(i => { const d = addDays(todayISO(), -i); const r = state.days[d]; const on = r && ((r.log && Object.keys(r.log).length) || (r.extras && r.extras.length) || (r.eaten && Object.values(r.eaten).some(Boolean))); return '<i class="' + (on ? 'on' : '') + '" title="' + esc(fmtDayDate(d)) + '"></i>'; }).join('') + '</div></div></div>';
  }
  function wCourses() {
    try {
      const SP = shopPlan(); const cfg = shopCfg(); const k = cfg.split ? cfg.course : 1;
      const left = SP.rows.filter(r => !r.l.covered && !r.l.have && (cfg.split ? (k === 1 ? r.p1 : r.p2) : r.l.packs) > 0 && !(cfg.split ? cfg.checked['c' + k + ':' + r.l.id] : state.week.checked[r.l.id]));
      const promos = SP.rows.filter(r => r.pr.promo && !r.l.covered).length;
      return '<button class="card wcard tapcard" data-a="go-courses"><div class="row"><div class="grow"><div class="kicker">Courses' + (cfg.split ? ' · course ' + k : '') + '</div><b>' + left.length + ' article' + (left.length > 1 ? 's' : '') + ' à prendre</b>' + (promos ? '<div class="small">🏷 ' + promos + ' promo' + (promos > 1 ? 's' : '') + ' utile' + (promos > 1 ? 's' : '') + ' pour ton plan</div>' : '') + '</div><span class="arrow-btn">↗</span></div></button>';
    } catch (e) { return ''; }
  }
  function wBilan() {
    const pend = reviewPending();
    let h = '';
    if (pend) h += '<div class="card wcard coach"><div class="kicker">Bilan de la semaine</div><div class="small">' + esc(pend.text) + '</div><div class="row mt wrap">' + (pend.delta || pend.status === 'goal' || pend.status === 'fast' ? '<button class="btn sm" data-a="rv-accept">Accepter</button><button class="btn sm tint" data-a="rv-modify">Modifier</button><button class="btn sm gray" data-a="rv-refuse">Refuser</button>' : '<button class="btn sm gray" data-a="rv-refuse">OK, noté</button>') + '</div>' + (pend.status === 'floor' ? floorLevers() : '') + '</div>';
    return h + recoCards(todayISO(), 1);
  }
  /* V5.8 (EA-04) : l'hydratation se compte en bouteilles. « Bouteille vidée ✓ » ajoute exactement la taille de ta bouteille. */
  function wEau(date, rec) {
    const goal = waterGoalFor(date); const W = waterCfg(); const B = W.bottle; const P = waterBottlePlan(date);
    const done = (rec.water || 0) / B, of = goal / B; const n1 = x => String(Math.round(x * 10) / 10).replace('.', ',');
    const now = nowMin(); const due = date === todayISO() ? P.list.filter(x => x.t <= now && (rec.water || 0) < P.list.slice(0, x.i).reduce((a, y) => a + y.ml, 0) - 100) : [];
    const next = P.list.find(x => (rec.water || 0) < P.list.slice(0, x.i).reduce((a, y) => a + y.ml, 0) - 100);
    return '<div class="card wcard water-card' + (due.length ? ' due' : '') + '" id="eau"><div class="wlab"><span>💧 Hydratation (hors repas)</span><span><b>' + n1(done) + ' bouteille' + (done >= 2 ? 's' : '') + '</b> sur ' + n1(of) + '</span></div>' +
      '<div class="wbar"><i style="width:' + Math.min(100, (rec.water || 0) / (goal || 1) * 100) + '%"></i></div>' +
      (due.length ? '<div class="small b600 mt">💧 Bouteille ' + due[due.length - 1].i + ' vidée ?</div>' : '') +
      '<div class="row water-btns"><button class="btn lime sm grow" data-a="water" data-ml="' + B + '">' + ic('check') + ' Bouteille vidée</button><button class="btn lime sm" data-a="water" data-ml="' + Math.round(B / 2) + '">½ bouteille</button><button class="btn sm gray" data-a="water-other">Autre quantité</button></div>' +
      '<div class="xs muted mt">' + fmtInt(rec.water || 0) + ' / ' + fmtInt(goal) + ' ml · bouteille de ' + litres(B) + (next ? ' · bouteille ' + next.i + ' vide vers ' + hm(next.t) + (next.ml < B ? ' (remplie à ' + litres(next.ml) + ')' : '') : ' · objectif atteint') + '. Cible ' + (state.profile.waterAuto === false ? 'fixe' : 'selon ton poids, plus haute les jours de séance et de grosse marche') + '.</div></div>';
  }
  function openWaterOther() { // V5.8 (EA-04) : « Autre quantité »
    const r = dayRec(today()); const B = waterCfg().bottle;
    openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>💧 Autre quantité</h2><div class="small muted">Aujourd\'hui : ' + fmtInt(r.water || 0) + ' ml. Un verre ≈ 250 ml, une canette 330 ml.</div>' +
      '<div class="chips st-wrap mt">' + [250, 330, 500, 750].map(ml => '<button class="chip" data-a="water-add" data-ml="' + ml + '">+ ' + ml + ' ml</button>').join('') + '</div>' +
      '<div class="row mt"><input type="number" inputmode="numeric" id="water-ml" min="0" max="3000" step="50" placeholder="ml" style="max-width:120px"><button class="btn sm" data-a="water-add-in">Ajouter</button><button class="btn sm gray" data-a="water-add" data-ml="-250">− 250 ml</button></div>' +
      '<div class="xs muted mt">Bouteille de ' + litres(B) + ' : change sa taille dans 🔔 Rappels.</div>', 'water');
  }
  function waterGoalFor(date) {
    const pf = state.profile;
    if (pf.waterAuto === false) return state.sched.waterGoal || 2400;
    const w = (coachData().now && coachData().now.t) || pf.weightKg || 60;
    const t = dayTypeFor(date);
    return Math.round((w * 33 + (t === 'muscu' ? 500 : t === 'marche' ? 750 : t === 'marche2' ? 400 : 0)) / 50) * 50;
  }
  function spark(vals, wd, ht) {
    const v = vals.filter(x => x != null); if (v.length < 2) return '';
    const mn = Math.min.apply(null, v), mx = Math.max.apply(null, v), rg = (mx - mn) || 1;
    const pts = v.map((x, i) => (i / (v.length - 1) * (wd - 4) + 2).toFixed(1) + ',' + (ht - 4 - (x - mn) / rg * (ht - 8)).toFixed(1)).join(' ');
    return '<svg class="spark" width="' + wd + '" height="' + ht + '" viewBox="0 0 ' + wd + ' ' + ht + '" role="img" aria-label="Tendance sur 30 jours"><polyline points="' + pts + '" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  /* « ? » : explication en 2 lignes */
  const QHELP = {
    tendance: ['Poids tendance', 'Une moyenne lissée de tes pesées : l\'eau, le sel et la digestion font bouger la balance de ±1 kg d\'un jour à l\'autre, la tendance ne garde que la vraie direction. Une pesée qui s\'écarte de plus de 2 % compte beaucoup moins.'],
    depense: ['Dépense estimée (TDEE)', 'Ce que ton corps brûle par jour, mesuré à partir de ce que tu manges et de l\'évolution de ton poids tendance. La marge (±) se réduit avec les semaines de données. Les calories de montre ne sont jamais ajoutées : l\'activité est déjà dans la mesure.'],
    deficit: ['Déficit', 'La différence entre ta dépense et ce que tu manges. 7 700 kcal de déficit ≈ 1 kg de gras (approximation).'],
    calib: ['Calibrage', 'Les 2 à 3 premières semaines, l\'app part d\'une formule (taille, poids, âge, pas) et la remplace petit à petit par ta dépense réelle mesurée.']
  };
  /* V5.2 (N5-04) : date en fin de phrase sans double point (« le 28 nov. » et pas « le 28 nov.. ») */
  function dateEnd(d) { const t = fmtDayDate(d); return /\.$/.test(t) ? t : t + '.'; }
  function qmark(k) { return '<button class="qmark" data-a="qhelp" data-k="' + k + '" aria-label="Explication">?</button>'; }
  /* =====================================================================
   * V5.0 — ÉCRAN « AUJOURD'HUI » EN WIDGETS
   * ===================================================================== */
  function weekAvgTarget() { const ks = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam']; return ks.reduce((s, k) => s + dayTargets(state, state.week.dayTypes[k] || 'repos').kcal, 0) / 7; }
  function ring2(v, target, center, label, color) { return ringHTML(target ? v / target : 0, center, label, color); }
  function miniRing(v, target, color, lab, conso) {
    const pct = target ? Math.max(0, Math.min(1, v / target)) : 0; const R = 17, C = 2 * Math.PI * R;
    const val = conso ? r0(v) : Math.max(0, r0(target - v));
    return '<div class="mring"><svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="' + R + '" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="5"/><circle cx="22" cy="22" r="' + R + '" fill="none" stroke="' + color + '" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + C + '" stroke-dashoffset="' + (C * (1 - pct)) + '"/></svg><div><b class="tab">' + val + ' g</b><span>' + lab + (conso ? ' / ' + target : ' restants') + '</span></div></div>';
  }
  function wReste(date, tg, eaten, rec) {
    const conso = state.ui.remainMode === 'conso'; const left = tg.kcal - eaten.kcal;
    const center = conso ? fmtInt(eaten.kcal) : fmtInt(Math.max(0, left));
    const lab = conso ? ['sur ' + fmtInt(tg.kcal), 'kcal'] : (left >= 0 ? ['kcal', 'restantes'] : ['cible', 'atteinte']); // V55-11 : deux lignes courtes
    return '<div class="statsb"><div class="s-row">' + ring2(eaten.kcal, tg.kcal, center, lab, 'var(--lime)') + '<div class="side mrings">' +
      miniRing(eaten.p, tg.p, 'var(--p)', 'Protéines', conso) + miniRing(eaten.c, tg.c, 'var(--c)', 'Glucides', conso) + miniRing(eaten.f, tg.f, 'var(--f)', 'Lipides', conso) + '</div></div>' +
      (left < -50 ? '<div class="small mt" style="color:rgba(255,255,255,.75)">+' + fmtInt(-left) + ' kcal par rapport à la cible du jour. C\'est la moyenne de la semaine qui compte : rien à rattraper.</div>' : '') +
      weightLine() +
      '<div class="row mt" style="justify-content:space-between"><button class="link-btn" data-a="remain-mode" data-v="' + (conso ? 'reste' : 'conso') + '">' + (conso ? 'Afficher le restant' : 'Afficher le consommé') + '</button><button class="link-btn" data-a="journal-tab">Détail par repas ›</button></div></div>';
  }
  const TYPE_SHORT = { repos: 'Repos', muscu: 'Muscu', marche: 'Marche', marche2: 'Modérée' };
  function wDaytype(date, type, tg) {
    return '<div class="card wcard"><div class="row"><div class="grow"><div class="kicker">Type de journée</div><b>' + TYPE_ICON[type] + ' ' + TYPE_NAME[type] + '</b> <span class="small muted">· ' + fmtInt(tg.kcal) + ' kcal · P ' + tg.p + ' g</span></div></div>' +
      '<div class="seg sm mt">' + ['repos', 'muscu', 'marche', 'marche2'].map(t => '<button class="' + (type === t ? 'on' : '') + '" data-a="dtype-date" data-date="' + date + '" data-t="' + t + '" aria-label="' + TYPE_NAME[t] + '">' + TYPE_ICON[t] + ' ' + TYPE_SHORT[t] + '</button>').join('') + '</div>' +
      '<div class="xs muted mt">Moyenne de la semaine : ' + fmtInt(weekAvgTarget()) + ' kcal/jour. Jamais de rattrapage : un jour au-dessus ne retire rien aux jours suivants.</div></div>';
  }
  function weightLine() {
    const C = coachData(); const now = C.now; const hide = state.ui.hideWeight;
    const w7 = now ? COACH.trendAt(C.series, addDays(todayISO(), -7)) : null; const todayW = state.log[todayISO()] && state.log[todayISO()].w > 0;
    return '<div class="wline"><span class="grow">⚖️ ' + (now ? (hide ? 'Tendance' : '<b class="tab">' + fmtN(now.t, 1) + ' kg</b>') + (w7 ? ' · ' + sgn(now.t - w7.t, hide, now.t) + ' sur 7 j' : '') : 'Pas encore de pesée') + '</span>' +
      (todayW ? '<span class="xs">✓ pesé aujourd\'hui</span>' : '<button class="link-btn" data-a="checkin-open">' + ic('plus') + ' Pesée</button>') + '</div>';
  }
  function wNext(date, sch, pd, rec, now) {
    const meals = sch.items.filter(it => it.kind === 'meal');
    const open = it => !rec.eaten[it.slot] && !(rec.postponed && rec.postponed[it.slot]);
    const next = meals.find(it => open(it) && it.t >= now - 45) || meals.find(open);
    if (!next) return '<div class="nextcard done"><div class="nc-top">🌙 Ce soir</div><div class="nc-title">Tous tes repas sont notés</div><div class="nc-sub">Coucher prévu à ' + hm(sch.times.bed) + ' · écrans réduits 45 min avant.</div></div>';
    const meal = pd && pd.meals.find(m => m.slot === next.slot);
    if (!meal) return '<div class="nextcard done"><div class="nc-top">🧺 ' + (pd ? 'Repas libre' : 'Week-end') + '</div><div class="nc-title">Pas de repas planifié</div><div class="nc-sub">Touche ＋ pour noter ce que tu manges : la cible du jour reste ' + fmtInt(dayTargets(state, dayTypeFor(date)).kcal) + ' kcal.</div></div>';
    const at = new Date(); at.setHours(Math.floor(next.t / 60), next.t % 60, 0, 0);
    const p = prepInfo(meal, date); const running = state.prep && state.prep.date === date && state.prep.slot === next.slot;
    return '<div class="nextcard"><div class="nc-top">' + next.icon + ' ' + esc(SLOT_NAMES[next.slot]) + ' · ' + hm(next.t) + ' · <b data-until="' + at.getTime() + '">' + (next.t < now ? 'maintenant' : untilTxt(at.getTime() - Date.now())) + '</b></div>' +
      '<button class="nc-title" data-a="mealsheet" data-date="' + date + '" data-slot="' + next.slot + '">' + esc(mealTitle(meal)) + ' <span>›</span></button>' +
      '<div class="nc-sub tab">' + (meal.estimated ? '≈ ' : '') + fmtInt(meal.mac.kcal) + ' kcal · P ' + r0(meal.mac.p) + ' g' + (p && p.total > 8 ? ' · ' + (running ? '🍳 prépa en cours' : '<a data-a="prep-start" data-date="' + date + '" data-slot="' + next.slot + '">🍳 commencer à ' + hm(p.start) + '</a>') : '') + '</div>' +
      '<button class="btn block nc-eat" data-a="eat-planned" data-date="' + date + '" data-slot="' + next.slot + '">Mangé ✓</button>' +
      '<button class="link-btn nc-other" data-a="eat-other" data-date="' + date + '" data-slot="' + next.slot + '">J\'ai mangé autre chose</button></div>';
  }
  function wJournee(jour, sch, pd, rec) {
    const pb = postBtn(); if (pb) jour = jour.replace(pb, '');
    const nMeals = pd ? pd.meals.length : 0; const done = pd ? pd.meals.filter(m => rec.eaten[m.slot]).length : 0;
    return pb + '<details class="card jday"' + (state.ui.jdayOpen ? ' open' : '') + '><summary><b>Ma journée</b><span>' + (nMeals ? done + '/' + nMeals + ' repas notés · ' : '') + hm(sch.times.wake) + ' → ' + hm(sch.times.bed) + '</span></summary>' + jour + '</details>';
  }
  function wSoir(date, tg, eaten, rec) {
    if (!state.profile.eveningCard || nowMin() < 19 * 60 + 30) return '';
    const st = stepsState().log[date];
    return '<div class="card wcard"><div class="kicker">Résumé du soir</div><div class="stat4"><div><b>' + fmtInt(eaten.kcal) + '</b><span>kcal / ' + fmtInt(tg.kcal) + '</span></div><div><b>' + r0(eaten.p) + '</b><span>g prot. / ' + tg.p + '</span></div><div><b>' + fmtN(rec.water / 1000, 1) + '</b><span>L d\'eau</span></div><div><b>' + (st && st.n ? fmtInt(st.n) : '—') + '</b><span>pas</span></div></div>' +
      '<div class="xs muted mt">' + (eaten.p >= tg.p - 10 ? 'Protéines au rendez-vous.' : 'Protéines un peu sous la cible : rien à rattraper, demain est un autre jour.') + ' Constance : ' + constance(date) + '/7.</div></div>';
  }
  function pauseBanner() {
    const p = currentPause(); if (!p) return '';
    return '<div class="banner info"><span style="font-size:var(--t-20)">⏸</span><div class="grow small"><b>Mode pause depuis le ' + esc(fmtDayDate(p.from)) + '</b>' + (p.to ? 'jusqu\'au ' + esc(dateEnd(p.to)) + ' ' : '') + 'Ces jours ne comptent ni dans la constance ni dans le calcul de ta dépense.</div><button class="btn sm" data-a="pause-end">Reprendre</button></div>';
  }
  function viewTodayV5() {
    const date = todayISO(); const rec = dayRec(date); const type = dayTypeFor(date); const pd = planDayFor(date); const tg = dayTargets(state, type);
    const targetWake = parseHM(state.sched.targetWake) || 450;
    const wake = parseHM(rec.wake) != null ? parseHM(rec.wake) : plannedWake(date, targetWake);
    const sch = buildSchedule({ wake, targetWake, sleepH: state.sched.sleepH, sportMode: rec.sportMode, isMuscu: type === 'muscu', isMarche: type === 'marche' || type === 'marche2', waterGoal: waterGoalFor(date), vacuum: state.sched.vacuum });
    const eaten = eatenMacros(date); const now = nowMin();
    const needBackup = daysSince(state.lastBackup) > 7; const remLeft = remAction(date, now);
    const name = (state.profile.name || '').trim(); const paused = isPaused(date);
    let h = '<div class="hello"><span class="avatar" aria-hidden="true">' + esc(name ? name[0].toUpperCase() : TYPE_ICON[type]) + '</span>' +
      '<div class="who"><b>Bonjour' + (name ? ' ' + esc(name) : '') + ' 👋</b><span>' + WD_NAMES[weekdayKey(date)] + ' ' + esc(fmtDayDate(date)) + ' · ' + TYPE_ICON[type] + ' ' + TYPE_NAME[type] + '</span></div>' +
      '<button class="icon-btn" data-a="rem-open" aria-label="Rappels et widgets' + (remLeft ? ' : ' + remLeft + ' à faire' : '') + '">' + ic('bell') + (remLeft ? '<span class="badge">' + (remLeft > 9 ? '9+' : remLeft) + '</span>' : '') + '</button>' +
      '<button class="icon-btn ' + (needBackup ? 'warn' : '') + '" data-a="export" aria-label="Sauvegarder">' + ic('save') + '</button></div>';
    const left = r0(tg.kcal - eaten.kcal);
    h += '<div class="headline">' + (paused ? 'Mode <span class="or">pause</span><br>souffle un peu' : left > 0 ? 'Encore <span class="or">' + fmtInt(left) + ' kcal</span><br>pour ta journée' : left > -50 ? 'Cible du jour <span class="or">atteinte</span><br>bien joué ✓' : 'Cible du jour <span class="or">passée</span><br>la semaine compte, pas le jour') + '</div>';
    // V5.2 (V51-03) : une seule ligne pour les kcal (le titre) ; la ligne du dessous ne répète jamais le même chiffre
    const none = eaten.kcal < 1;
    if (!paused) h += '<div class="head-sub tab">' + (pd && pd.partial ? fmtInt(pd.mac.kcal) + ' kcal planifiés · ' + fmtInt(Math.max(0, tg.kcal - pd.mac.kcal)) + ' libres pour la suite' + (none ? '' : ' · mangé ' + fmtInt(eaten.kcal)) : !pd ? 'Journée hors planning' + (none ? ' · protéines visées ' + tg.p + ' g' : ' · mangé ' + fmtInt(eaten.kcal) + ' kcal') : none ? 'Protéines visées ' + tg.p + ' g · rien noté pour l\'instant' : 'Mangé ' + fmtInt(eaten.kcal) + ' / ' + fmtInt(tg.kcal) + ' kcal · P ' + r0(eaten.p) + ' / ' + tg.p + ' g') + '</div>';
    h += '<main>';
    h += onboardCard();
    h += '<div class="searchrow"><button class="searchpill" data-a="plus-mode" data-v="search">' + ic('search') + ' <span class="grow">Ajouter un aliment…</span></button><button class="scanbtn" data-a="scan-open" data-for="food" aria-label="Scanner un article">' + ic('scan') + '</button><button class="filterbtn" data-a="day-open" aria-label="Réglages du jour">' + ic('sun') + '</button></div>';
    h += '<div class="daycards">' + [0, 1, 2, 3, 4, 5, 6].map(i => {
      const d = addDays(state.week.start, i); const k = WEEKDAY_KEYS[parseDate(d).getDay()];
      const t = (i < DAY_KEYS.length ? state.week.dayTypes[DAY_KEYS[i]] : state.week.dayTypes[k]) || 'repos';
      return '<button class="daycard ' + (d === date ? 'today' : '') + '" data-a="goday" data-i="' + i + '"><b>' + (WD_NAMES[k] || '').slice(0, 3) + '</b><span class="n">' + parseDate(d).getDate() + '</span><span class="e">' + (TYPE_ICON[t] || '') + '</span></button>';
    }).join('') + '</div>';
    h += versionBanner() + pauseBanner() + backupWeekBanner() + activeSessionBanner() + recBanner() + prepBanner() + expiryAdviceHTML() + stockTodayCard() + settleCard() + weekReadyBanner() + rateCard();
    if (state.profile.mode === 'maintien') h += '<div class="banner info"><span style="font-size:var(--t-20)">⚖️</span><div class="grow"><b>Pause maintien</b><span class="small">' + fmtInt(tg.kcal) + ' kcal aujourd\'hui</span></div><button class="btn sm" data-a="mode" data-m="seche">Reprendre</button></div>';
    if (state.profile.mode === 'reverse') h += '<div class="banner info"><span style="font-size:var(--t-20)">📈</span><div class="grow"><b>Sortie de sèche</b><span class="small">Semaine ' + tg.revWeek + ' · ' + tg.kcal + ' kcal aujourd\'hui</span></div></div>';
    const souple = isWeekendSouple(date); const wm = state.profile.weekendMode || 'souple';
    viewToday.part = true; const jour = viewToday();
    const W = {
      daytype: wDaytype(date, type, tg), reste: wReste(date, tg, eaten, rec), next: wNext(date, sch, pd, rec, now), soir: now >= 19 * 60 + 30 ? dayBalanceCard(date) : '',
      poids: wPoids(), depense: wDepense(), objectif: wObjectif(), constance: wConstance(), eau: wEau(date, rec),
      activite: stepsCard(date) + (souple && wm === 'souple' ? weekendCard(tg, eaten) : souple && wm === 'leger' ? '<div class="card wcard"><div class="kicker">Week-end léger</div><b>Seulement les protéines : ' + tg.p + ' g</b><div class="xs muted">Pas de calories à suivre ce week-end, juste une vraie source de protéines à chaque repas.</div></div>' : ''),
      bilan: wBilan(), courses: wCourses(), ressenti: checkinRow(date), journee: wJournee(jour, sch, pd, rec)
    };
    h += assembleWidgets(W);
    return h + '</main>';
  }
  /* ---------- Snapshot quotidien : les repas mangés restent comptés quand la semaine change ---------- */
  function snapshotDays() {
    if (!plan) return;
    plan.days.forEach(pd => {
      const r = state.days[pd.date]; if (!r || !r.eaten) return;
      let m = { kcal: 0, p: 0, c: 0, f: 0 }; let done = 0;
      pd.meals.forEach(meal => {
        if ((r.eaten && r.eaten[meal.slot]) || (r.postponed && r.postponed[meal.slot]) || (r.missed && r.missed[meal.slot])) done++;
        if (!r.eaten[meal.slot] || (r.skip && r.skip[meal.slot])) return;
        const lg = r.log && r.log[meal.slot];
        if (lg && lg.c != null) { m.kcal += lg.kcal; m.p += lg.p; m.c += lg.c; m.f += lg.f; return; }
        const f = lg && lg.pct != null ? lg.pct / 100 : 1; m.kcal += meal.mac.kcal * f; m.p += meal.mac.p * f; m.c += meal.mac.c * f; m.f += meal.mac.f * f;
      });
      r.snapPlan = { kcal: Math.round(m.kcal), p: Math.round(m.p), c: Math.round(m.c), f: Math.round(m.f) };
      r.snapCov = pd.meals.length ? Math.round(done / pd.meals.length * 100) / 100 : 0; r.snapPartial = !!pd.partial; r.snapSlots = pd.meals.map(x => x.slot); // V5.2 : pour savoir plus tard quels repas étaient prévus
    });
  }
  /* Jours en pause (plusieurs périodes conservées) */
  function pauses() { return state.pauses = state.pauses || []; }
  function currentPause() { const t = todayISO(); return pauses().find(p => p.from <= t && (!p.to || p.to >= t)) || null; }
  /* — déplacé ici depuis les autres modules (N3-17) — */
 // V5.5 (M-17) : objectif fixe pendant toute la sèche
  function daySchedule(date) {
    const rec = dayRec(date); const type = dayTypeFor(date);
    const targetWake = parseHM(state.sched.targetWake) || 450;
    const wake = parseHM(rec.wake) != null ? parseHM(rec.wake) : plannedWake(date, targetWake);
    return { type, sch: buildSchedule({ wake, targetWake, sleepH: state.sched.sleepH, sportMode: rec.sportMode, isMuscu: type === 'muscu', isMarche: type === 'marche' || type === 'marche2', waterGoal: state.sched.waterGoal, vacuum: state.sched.vacuum }) };
  }
  /* ---------------------------------------------------------------------
   * ONGLET AUJOURD'HUI
   * --------------------------------------------------------------------- */
  function viewToday() {
    const date = todayISO();
    const rec = dayRec(date);
    const type = dayTypeFor(date);
    const pd = planDayFor(date);
    const tg = dayTargets(state, type);
    const targetWake = parseHM(state.sched.targetWake) || 450;
    const wake = parseHM(rec.wake) != null ? parseHM(rec.wake) : plannedWake(date, targetWake);
    const sch = buildSchedule({ wake, targetWake, sleepH: state.sched.sleepH, sportMode: rec.sportMode, isMuscu: type === 'muscu', isMarche: type === 'marche' || type === 'marche2', waterGoal: state.sched.waterGoal, vacuum: state.sched.vacuum });
    const eaten = eatenMacros(date);
    const souple = isWeekendSouple(date);
    const now = nowMin();
    const needBackup = daysSince(state.lastBackup) > 7;
    const remLeft = remAction(date, now);
    const name = (state.profile.name || '').trim();

    // En-tête : avatar, bonjour, cloche (rappels), sauvegarde
    let h = '<div class="hello"><span class="avatar" aria-hidden="true">' + esc(name ? name[0].toUpperCase() : TYPE_ICON[type]) + '</span>' +
      '<div class="who"><b>Bonjour' + (name ? ' ' + esc(name) : '') + ' 👋</b><span>' + WD_NAMES[weekdayKey(date)] + ' ' + esc(fmtDayDate(date)) + ' · ' + TYPE_ICON[type] + ' ' + TYPE_NAME[type] + '</span></div>' +
      '<button class="icon-btn" data-a="rem-open" aria-label="Rappels et widgets' + (remLeft ? ' : ' + remLeft + ' à faire' : '') + '">' + ic('bell') + (remLeft ? '<span class="badge">' + (remLeft > 9 ? '9+' : remLeft) + '</span>' : '') + '</button>' +
      '<button class="icon-btn ' + (needBackup ? 'warn' : '') + '" data-a="export" aria-label="Sauvegarder">' + ic('save') + '</button></div>';
    const left = Math.max(0, r0(tg.kcal - eaten.kcal));
    h += '<div class="headline">' + (left > 0 ? 'Encore <span class="or">' + fmtInt(left) + ' kcal</span><br>pour ta journée' : 'Journée <span class="or">bouclée</span><br>bravo ✓') + '</div>';
    h += '<main>';
    h += '<div class="searchrow"><button class="searchpill" data-a="gosearch">' + ic('search') + ' <span class="grow">Rechercher un produit…</span></button><button class="scanbtn" data-a="scan-open" data-for="food" aria-label="Scanner un article">' + ic('scan') + '</button><button class="filterbtn" data-a="day-open" aria-label="Réglages du jour"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg></button></div>';

    // Cartes jours (semaine du dimanche au samedi, aujourd'hui en noir)
    h += '<div class="daycards">' + [0, 1, 2, 3, 4, 5, 6].map(i => {
      const d = addDays(state.week.start, i); const k = WEEKDAY_KEYS[parseDate(d).getDay()];
      const t = (i < DAY_KEYS.length ? state.week.dayTypes[DAY_KEYS[i]] : state.week.dayTypes[k]) || 'repos';
      return '<button class="daycard ' + (d === date ? 'today' : '') + '" data-a="goday" data-i="' + i + '"><b>' + (WD_NAMES[k] || '').slice(0, 3) + '</b><span class="n">' + parseDate(d).getDate() + '</span><span class="e">' + (TYPE_ICON[t] || '') + '</span></button>';
    }).join('') + '</div>';

    h += versionBanner() + activeSessionBanner() + recBanner() + prepBanner();
    if (state.profile.mode === 'maintien') h += '<div class="banner info"><span style="font-size:var(--t-20)">⚖️</span><div class="grow"><b>Pause maintien</b><span class="small">' + fmtInt(tg.kcal) + ' kcal aujourd\'hui · ' + (state.profile.tdeeLive ? 'ta dépense mesurée' : 'ta maintenance estimée') + '</span></div><button class="btn sm" data-a="mode" data-m="seche">Reprendre</button></div>';
    if (state.profile.mode === 'reverse') h += '<div class="banner info"><span style="font-size:var(--t-20)">📈</span><div class="grow"><b>Sortie de sèche</b><span class="small">Semaine ' + tg.revWeek + ' · ' + tg.kcal + ' kcal aujourd\'hui</span></div></div>';

    // Ticket orange : prochain repas + compte à rebours
    h += nextMealTicket(date, sch, pd, rec, now);

    // Carte stats noire : anneau citron vert + macros + eau
    h += '<div class="statsb"><div class="s-row">' + ring(eaten.kcal, tg.kcal, ['sur ' + fmtInt(tg.kcal), 'kcal'], 'var(--lime)') + '<div class="side">' +
      '<div><span><i style="background:var(--p)"></i>Protéines</span><b>' + r0(eaten.p) + ' / ' + r0(tg.p) + ' g</b></div>' +
      '<div><span><i style="background:var(--c)"></i>Glucides</span><b>' + r0(eaten.c) + ' / ' + r0(tg.c) + ' g</b></div>' +
      '<div><span><i style="background:var(--f)"></i>Lipides</span><b>' + r0(eaten.f) + ' / ' + r0(tg.f) + ' g</b></div></div></div>' +
      '<div class="wlab"><span>💧 Eau (hors repas)</span><span><b>' + r0(rec.water) + '</b> / ' + r0(state.sched.waterGoal) + ' ml</span></div>' +
      '<div class="wbar"><i style="width:' + Math.min(100, rec.water / (state.sched.waterGoal || 1) * 100) + '%"></i></div>' +
      '<div class="row"><button class="btn lime sm grow" data-a="water" data-ml="250">+250 ml</button><button class="btn lime sm grow" data-a="water" data-ml="500">+500 ml</button><button class="btn sm" data-a="water" data-ml="-250" aria-label="Retirer 250 ml">' + ic('minus') + '</button></div>' +
      '<div class="row mt" style="justify-content:space-between"><button class="link-btn" data-a="extra-open">' + ic('plus') + ' Extra / hors plan' + (rec.extras.length ? ' (' + rec.extras.length + ')' : '') + '</button><button class="link-btn" data-a="widget-sync">' + ic('refresh') + ' Widget</button></div></div>';

    h += stepsCard(date) + dayBalanceCard(date);
    if (souple) h += weekendCard(tg, eaten);
    h += checkinRow(date);
    h += recoCards(date, 1);

    // Ma journée : réveil (1 ligne)
    const h0 = h; h = '';
    h += '<div class="group mt2"><div class="cell"><span style="font-size:var(--t-20)">☀️</span><button class="grow slim-row" style="text-align:left" data-a="day-open"><div class="grow"><div class="t">Réveil ' + hm(wake) + '</div><div class="s">' + TYPE_ICON[type] + ' ' + TYPE_NAME[type] + (type === 'muscu' ? ' · séance ' + (rec.sportMode === 'midi' ? 'le midi' : 'en fin de journée') : '') + ' ›</div></div></button><button class="btn sm tint" data-a="wakenow">Levé</button></div></div>';
    sch.warnings.forEach(w => { h += '<div class="banner warn"><span>⏰</span><div class="grow small">' + esc(w) + '</div></div>'; });

    // Puces de filtre (avec compteurs) + timeline : les étapes passées sont repliées
    const F = state.ui.tlf || 'all';
    const kindOf = it => it.kind === 'meal' ? 'meal' : it.kind === 'water' ? 'water' : (it.kind === 'sport' || it.kind === 'walk' || it.kind === 'vacuum') ? 'sport' : 'other';
    const cnt = k => sch.items.filter(it => k === 'all' || kindOf(it) === k).length;
    h += '<div class="sec-title"><b>Ma journée</b><span>' + hm(sch.times.wake) + ' → ' + hm(sch.times.bed) + '</span></div>' + postBtn();
    h += '<div class="chips" style="margin-bottom:8px">' + [['all', 'Tout'], ['meal', 'Repas'], ['water', 'Eau'], ['sport', 'Sport'], ['other', 'Rappels']].filter(c => c[0] === 'all' || cnt(c[0])).map(c => '<button class="chip ' + (F === c[0] ? 'on' : '') + '" data-a="tlf" data-f="' + c[0] + '">' + c[1] + '<span class="cnt">' + cnt(c[0]) + '</span></button>').join('') + '</div><div class="group tl">';
    const nextIdx = sch.items.findIndex(it => (it.end || it.t) >= now);
    const isPast = (it, i) => (it.end || it.t) < now && i !== nextIdx;
    const shown = (it) => F === 'all' || kindOf(it) === F;
    const nPast = sch.items.filter((it, i) => isPast(it, i) && shown(it)).length;
    const showPast = !!state.ui._showPast;
    if (nPast && !showPast) h += '<button class="past-toggle" data-a="showpast">' + ic('check') + ' ' + nPast + ' étape' + (nPast > 1 ? 's' : '') + ' passée' + (nPast > 1 ? 's' : '') + ' · afficher</button>';
    sch.items.forEach((it, i) => {
      if (!shown(it)) return;
      const past = isPast(it, i);
      if (past && !showPast) return;
      let cls = 'tl-item ' + it.kind + (past ? ' past' : '') + (i === nextIdx ? ' now' : '');
      let right = '', title = esc(it.title), sub = '';
      if (it.kind === 'water') {
        const done = !!rec.wdone[it.wi]; if (done) cls += ' done';
        right = '<button class="check ' + (done ? 'on' : '') + '" data-a="wmark" data-i="' + it.wi + '" data-ml="' + it.ml + '" aria-label="Bu"></button>';
      } else if (it.kind === 'meal') {
        const meal = pd && pd.meals.find(m => m.slot === it.slot);
        if (meal) {
          const done = !!rec.eaten[it.slot]; if (done) cls += ' done';
          title = '<a data-a="mealsheet" data-date="' + date + '" data-slot="' + it.slot + '">' + esc(it.title) + ' · ' + esc(mealTitle(meal)) + '</a>';
          const pi = prepInfo(meal, date);
          sub = (meal.estimated ? '≈ ' : '') + r0(meal.mac.kcal) + ' kcal · P ' + r0(meal.mac.p) + ' g' + (pi && pi.total > 8 ? ' · 🍳 commencer ' + hm(pi.start) : '');
          right = logBtn(date, it.slot, true);
        }
      } else if (it.kind === 'sport') {
        right = state.sport.active ? '<button class="btn sm" data-a="session-open">Reprendre</button>' : '<button class="btn sm" data-a="session-start">Démarrer</button>';
      } else if (it.kind === 'walk' && type === 'marche2') {
        title = 'Marche modérée (8–10 km)';
      } else if (it.kind === 'vacuum') {
        right = '<button class="check ' + (rec.vacuumDone ? 'on' : '') + '" data-a="vacuum" aria-label="Fait"></button>'; if (rec.vacuumDone) cls += ' done';
      }
      h += '<div class="' + cls + '"><div class="time">' + hm(it.t) + '</div><div class="dot">' + it.icon + '</div><div class="body"><div class="t">' + title + '</div>' + (sub ? '<div class="s">' + sub + '</div>' : '') + '</div>' + right + '</div>';
    });
    if (nPast && showPast) h += '<button class="past-toggle" data-a="showpast">Masquer les étapes passées</button>';
    h += '<div class="row mt day-tools"><button class="btn sm gray grow" data-a="journal-open">' + ic('book') + ' Journal des repas</button></div>';
    h += '</div>';
    if (viewToday.part) { viewToday.part = null; return h; } // V5 : bloc « Ma journée » des widgets
    return h0 + h + '</main>';
  }
  /* Ticket orange « prochain repas » (encoches + pilule noire « J'y vais ↗ ») */
  function nextMealTicket(date, sch, pd, rec, now) {
    const meals = sch.items.filter(it => it.kind === 'meal');
    const next = meals.find(it => !rec.eaten[it.slot] && it.t >= now - 45) || meals.find(it => !rec.eaten[it.slot]);
    if (!next) {
      return '<div class="ticket"><div class="t-top">🌙 Ce soir</div><div class="t-title">Tous tes repas sont cochés</div><div class="t-sub">Coucher prévu à ' + hm(sch.times.bed) + ' · écrans réduits 45 min avant.</div></div>';
    }
    const meal = pd && pd.meals.find(m => m.slot === next.slot);
    const at = new Date(); at.setHours(Math.floor(next.t / 60), next.t % 60, 0, 0);
    const late = next.t < now;
    return '<div class="ticket"><div class="t-top">' + next.icon + ' Prochain repas · ' + hm(next.t) + '</div>' +
      '<div class="t-title">' + esc(meal ? mealTitle(meal) : next.title) + '</div>' +
      '<div class="t-sub">' + esc(next.title) + (meal ? ' · ' + (meal.estimated ? '≈ ' : '') + r0(meal.mac.kcal) + ' kcal · P ' + r0(meal.mac.p) + ' g' : '') + '</div>' +
      (meal ? (() => { const p = prepInfo(meal, date); return p ? '<div class="t-prep">🍳 Commencer à <b>' + hm(p.start) + '</b> (' + p.total + ' min avec marge)' + (state.prep && state.prep.date === date && state.prep.slot === next.slot ? '' : ' <button class="mini-pill" data-a="prep-start" data-date="' + date + '" data-slot="' + next.slot + '">' + ic('play') + ' Lancer la prépa</button>') + '</div>' : ''; })() : '') +
      '<div class="t-cut"></div><div class="t-bot"><div class="t-count"><b data-until="' + at.getTime() + '">' + (late ? 'maintenant' : untilTxt(at.getTime() - Date.now())) + '</b><span>' + (late ? 'c\'est l\'heure' : 'avant le repas') + '</span></div>' +
      (meal ? logBtn(date, next.slot, true) : '') +
      (meal ? '<button class="grab-pill" data-a="mealsheet" data-date="' + date + '" data-slot="' + next.slot + '">J\'y vais <i>↗</i></button>' : '') + '</div></div>';
  }
  function untilTxt(ms) {
    if (ms <= 0) return 'maintenant';
    const m = Math.ceil(ms / 60000); const hh = Math.floor(m / 60), mm = m % 60;
    return 'dans ' + (hh ? hh + ' h ' + String(mm).padStart(2, '0') : mm + ' min');
  }
  function openDaySheet() {
    const date = todayISO(); const rec = dayRec(date); const type = dayTypeFor(date);
    const targetWake = parseHM(state.sched.targetWake) || 450;
    const wake = parseHM(rec.wake) != null ? parseHM(rec.wake) : plannedWake(date, targetWake);
    openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>Ma journée</h2>' +
      '<div class="group"><div class="cell"><span class="grow">Heure de réveil</span><input type="time" style="max-width:130px" value="' + hm(wake).replace('h', ':') + '" data-c="wake"></div>' +
      '<div class="cell"><span class="grow small muted">La journée (repas, eau, coucher) se recale sur cette heure.</span><button class="btn sm tint" data-a="wakenow">Levé maintenant</button></div></div>' +
      '<div class="sec-title">Type de journée</div><div class="seg">' + ['repos', 'muscu', 'marche', 'marche2'].map(t => '<button class="' + (type === t ? 'on' : '') + '" data-a="dtype-date" data-date="' + date + '" data-t="' + t + '">' + TYPE_ICON[t] + ' ' + TYPE_NAME[t].split(' ')[0] + '</button>').join('') + '</div>' +
      (type === 'muscu' ? '<div class="sec-title">Séance</div><div class="seg"><button class="' + (rec.sportMode !== 'midi' ? 'on' : '') + '" data-a="sportmode" data-m="soir">Fin de journée</button><button class="' + (rec.sportMode === 'midi' ? 'on' : '') + '" data-a="sportmode" data-m="midi">Le midi</button></div>' : '') +
      '<button class="btn block mt2" data-a="close">OK</button>', 'day');
  }
  function weekendCard(tg, eaten) {
    const left = Math.max(0, tg.p - eaten.p);
    return '<div class="card"><div class="kicker">Week-end souple</div>' +
      '<div class="stat3"><div><b>' + tg.p + ' g</b><span>protéines</span></div><div><b>' + (tg.kcal - 100) + '–' + (tg.kcal + 100) + '</b><span>kcal</span></div><div><b>' + r0(left) + ' g</b><span>prot. restantes</span></div></div>' +
      '<details class="more"><summary>3 repères</summary><ul class="small" style="margin:4px 0 0;padding-left:16px;line-height:1.55">' +
      '<li>Une vraie source de protéines à chaque repas : œufs, poulet, poisson, fromage blanc ou skyr sans lactose.</li>' +
      '<li>Assiette : moitié légumes, un quart protéines, un poing de féculents.</li>' +
      '<li>Un seul extra plaisir sur le week-end, sans jeûne pour compenser. On reprend dimanche soir.</li></ul></details></div>';
  }
  function checkinRow(date) {
    const L = state.log[date] || {};
    const filled = L.w > 0 && L.energy && L.sleepH && L.digestion;
    if (filled) return '<button class="card slim-row" style="width:100%;text-align:left;border:0;font:inherit;color:inherit" data-a="checkin-open"><span style="font-size:var(--t-20)">⚖️</span><div class="grow"><div class="t">' + fmtN(L.w, 1) + ' kg · énergie ' + L.energy + '/5</div><div class="s">Sommeil ' + fmtN(L.sleepH, 1) + ' h · digestion ' + L.digestion + '/5 ✓</div></div><span class="chev">›</span></button>';
    const n = [L.w > 0, L.energy, L.sleepH, L.digestion].filter(Boolean).length;
    return '<button class="card slim-row" style="width:100%;text-align:left;border:0;font:inherit;color:inherit" data-a="checkin-open"><span style="font-size:var(--t-20)">⚖️</span><div class="grow"><div class="t">Suivi du jour</div><div class="s">' + (n ? n + ' / 4 · à compléter' : 'Poids à jeun, énergie, sommeil, digestion · 10 s') + '</div></div><span class="btn sm">Remplir</span></button>';
  }
  function openCheckin() {
    const date = todayISO(); const L = state.log[date] || {};
    const last = Object.keys(state.log).filter(d => d < date && state.log[d].w > 0).sort().pop();
    const w = L.w > 0 ? L.w : (last ? state.log[last].w : state.profile.weightKg);
    const rate = (key, val, labels) => '<div class="rate">' + [1, 2, 3, 4, 5].map(n => '<button class="' + (val === n ? 'on' : '') + '" data-a="log" data-k="' + key + '" data-v="' + n + '">' + n + '</button>').join('') + '</div>' + (labels ? '<div class="rate-lab" style="margin-top:4px"><span>' + labels[0] + '</span><span>' + labels[1] + '</span></div>' : '');
    openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>Suivi du jour</h2>' +
      '<div class="rate-lab"><span>Poids à jeun</span><span>' + (L.w > 0 ? '✓ enregistré' : '') + '</span></div>' +
      '<div class="big-stepper"><button data-a="wstep" data-d="-0.1">' + ic('minus') + '</button><input type="number" inputmode="decimal" step="0.1" value="' + fmtN(w, 1).replace(',', '.') + '" data-c="weight"><button data-a="wstep" data-d="0.1">+</button></div>' +
      '<div class="center"><button class="btn sm ' + (L.w > 0 ? 'gray' : '') + '" data-a="wsave">' + (L.w > 0 ? 'Poids enregistré ✓' : 'Enregistrer ' + fmtN(w, 1) + ' kg') + '</button></div>' +
      '<div class="rate-lab"><span>Énergie</span></div>' + rate('energy', L.energy, ['vidé', 'en forme']) +
      '<div class="rate-lab"><span>Sommeil (heures)</span></div><div class="rate">' + [6, 6.5, 7, 7.5, 8, 8.5].map(n => '<button class="' + (L.sleepH === n ? 'on' : '') + '" data-a="log" data-k="sleepH" data-v="' + n + '">' + fmtN(n, 1) + '</button>').join('') + '</div>' +
      '<div class="rate-lab"><span>Qualité du sommeil</span></div>' + rate('sleepQ', L.sleepQ, ['mauvaise', 'excellente']) +
      '<div class="rate-lab"><span>Digestion</span></div>' + rate('digestion', L.digestion, ['lourde', 'parfaite']) +
      '<button class="btn block mt2" data-a="close">Terminé</button>', 'checkin');
  }
  function recoCards(date, max) {
    let list = progressRecos(state, date).filter(r => !(state.recoDismiss[r.id] && daysBetween(state.recoDismiss[r.id], date) < 7));
    if (max) list = list.slice(0, max);
    return list.map(r => '<div class="reco ' + (r.tone || '') + '"><b>' + esc(r.title) + '</b><div class="small">' + esc(r.text) + '</div>' +
      (r.actions.length ? '<div class="row wrap">' + r.actions.map(a => '<button class="btn sm ' + (a.primary ? '' : 'tint') + '" data-a="reco-act" data-act="' + esc(a.act) + '" data-id="' + r.id + '">' + esc(a.label) + '</button>').join('') + '<button class="btn sm gray" data-a="reco-dismiss" data-id="' + r.id + '">Plus tard</button></div>' : '') + '</div>').join('');
  }
  function activeSessionBanner() {
    if (!state.sport.active) return '';
    return '<div class="banner info"><span style="font-size:var(--t-20)">🏋️</span><div class="grow"><b>Séance en cours</b><span class="small" data-since="' + state.sport.active.start + '"></span></div><button class="btn sm" data-a="session-open">Reprendre</button></div>';
  }
  function rescueBanner() {
    let raw = null; try { raw = localStorage.getItem(STORE_KEY + '.rescue'); } catch (e) { }
    if (!raw) return '';
    return '<div class="banner warn"><span style="font-size:var(--t-20)">🛟</span><div class="grow"><b>Données de secours trouvées</b><span class="small">Une ancienne sauvegarde n\'a pas pu être lue au démarrage. Récupère-la ici.</span><div class="row mt"><button class="btn sm" data-a="rescue-restore">Restaurer</button><button class="btn sm gray" data-a="rescue-drop">Ignorer</button></div></div></div>';
  }
  function extraAdvice(date, tot) {
    const rec = dayRec(date); const pd = planDayFor(date);
    const remaining = pd ? pd.meals.filter(m => !rec.eaten[m.slot]) : [];
    if (!remaining.length) return '<div class="tip small">Plus de repas prévus aujourd\'hui : reprends simplement le plan demain, sans compenser par un jeûne.</div>';
    const trim = Math.min(r0(tot), 400);
    if (rec.trim) return '<div class="tip small">✓ Tes repas restants ont été allégés d\'environ ' + rec.trim + ' kcal (moins de féculents, mêmes protéines).</div><button class="btn gray block" data-a="trim" data-v="0">Annuler l\'ajustement</button>';
    return '<div class="tip small">Pour équilibrer : je peux retirer ~' + trim + ' kcal de féculents à tes repas restants (' + remaining.map(m => SLOT_NAMES[m.slot].toLowerCase()).join(', ') + '), en gardant tes protéines.</div><button class="btn block" data-a="trim" data-v="' + trim + '">Ajuster mes repas restants</button>';
  }
  function weekBanner() {
    const next = upcomingSunday(todayISO());
    if (daysBetween(state.week.start, next) >= 7) return '<div class="banner info"><span style="font-size:var(--t-20)">🗓</span><div class="grow"><b>Semaine terminée</b><span class="small">Prépare la semaine du ' + esc(dateEnd(next)) + '</span></div><button class="btn sm" data-a="newweek">Préparer</button></div>';
    return '';
  }
