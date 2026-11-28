/* Ma sèche — V1 : profil, plan de repas, courses Delhaize (mode magasin, ruptures), catalogue, sauvegarde. */
(function () {
  'use strict';

  const STORE_KEY = 'seche.v1';
  const APP_VERSION = '1.1.0';
  const $ = sel => document.querySelector(sel);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const todayISO = () => fmtISO(new Date());
  const r0 = v => Math.round(v);

  /* ---------- État ---------- */
  function defaultState() {
    const start = upcomingSunday(todayISO());
    const seed = Math.floor(Math.random() * 1e9);
    return {
      v: 1, created: new Date().toISOString(), lastBackup: null,
      profile: { weightKg: 60, heightCm: 160, phase: 1, mode: 'seche', kcalAdjust: 0, protG: 128, fatG: 48, superplus: 'gratuite', programStart: start, autoCheapest: true },
      week: newWeekObj(start, seed, { lun: 'muscu', mer: 'muscu', jeu: 'repos', mar: 'repos', ven: 'repos', dim: 'repos' }, {}),
      stockHave: {}, priceOverrides: {}, macroOverrides: {},
      aisleOrder: RAYONS.map(r => r.id),
      ui: { tab: 'repas', day: null, storeMode: false, hideChecked: false, catFilter: 'tous' }
    };
  }
  function newWeekObj(start, seed, dayTypes, walkKm) {
    return { start, seed, dinners: generateDinners(seed), dayTypes: Object.assign({}, dayTypes), walkKm: Object.assign({}, walkKm), subs: {}, checked: {} };
  }
  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaultState();
      return migrate(JSON.parse(raw));
    } catch (e) { console.error(e); return defaultState(); }
  }
  function migrate(s) {
    const d = defaultState();
    const oldModel = s.profile && !('phase' in s.profile); // V1.0 : ancien calcul (métabolisme − déficit)
    s.profile = Object.assign({}, d.profile, s.profile || {});
    if (oldModel) {
      s.profile.kcalAdjust = 0; s.profile.phase = 1; s.profile.mode = 'seche'; s.profile.protG = 128; s.profile.fatG = 48;
      ['age', 'pal', 'protPerKg', 'fatPerKg'].forEach(k => { delete s.profile[k]; });
    }
    if (s.week && s.week.dinners) s.week.dinners = s.week.dinners.map(id => ({ 'saumon-pdt': 'sardines-pdt', 'cabillaud-puree': 'colin-puree', 'cabillaud-tomate': 'colin-tomate' }[id] || id));
    s.week = Object.assign({}, d.week, s.week || {});
    if (!dinnersValid(s.week.dinners || [])) s.week.dinners = generateDinners(s.week.seed || 1);
    s.ui = Object.assign({}, d.ui, s.ui || {});
    s.stockHave = s.stockHave || {}; s.priceOverrides = s.priceOverrides || {}; s.macroOverrides = s.macroOverrides || {};
    const known = RAYONS.map(r => r.id);
    s.aisleOrder = (s.aisleOrder || []).filter(id => known.indexOf(id) >= 0);
    known.forEach(id => { if (s.aisleOrder.indexOf(id) < 0) s.aisleOrder.push(id); });
    return s;
  }
  // les clés commençant par « _ » sont temporaires (recherche, import en cours…) : jamais enregistrées
  function noTemp(k, v) { return k && k[0] === '_' ? undefined : v; }
  let state = load();
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state, noTemp)); }
    catch (e) { toast('Impossible d\'enregistrer : exporte une sauvegarde.'); }
  }
  if (navigator.storage && navigator.storage.persist) { navigator.storage.persist().catch(() => {}); }

  /* ---------- Utilitaires d'affichage ---------- */
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add('hidden'), 2600);
  }
  function openSheet(html) { $('#sheet-card').innerHTML = html; $('#sheet').classList.remove('hidden'); }
  function closeSheet() { $('#sheet').classList.add('hidden'); $('#sheet-card').innerHTML = ''; }
  function badgePrice(pr) { const s = priceStatusLabel(pr); return '<span class="b ' + s.cls + '" title="' + esc(s.txt) + '">' + (s.cls === 'ok' ? 'Prix ✓ ' + esc(fmtDayDate(pr.stDate)) : s.cls === 'user' ? 'Prix corrigé' : 'Prix ≈ estimé') + '</span>'; }
  function badgeMacro(pr) { const s = macroStatusLabel(pr); return '<span class="b ' + s.cls + '" title="' + esc(s.txt) + '">' + (s.cls === 'ok' ? 'Macros ✓ OFF' : s.cls === 'user' ? 'Macros étiquette' : 'Macros ≈') + '</span>'; }
  function daysSince(iso) { if (!iso) return Infinity; return (Date.now() - new Date(iso).getTime()) / 86400000; }
  const TYPE_ICON = { repos: '😴', muscu: '🏋️', marche: '🚶' };
  const TYPE_NAME = { repos: 'Repos', muscu: 'Muscu', marche: 'Marche' };

  let plan = null;

  /* ---------- Rendu principal ---------- */
  function render() {
    plan = buildWeek(state);
    const tab = state.ui.tab;
    let body = '';
    if (tab === 'repas') body = viewRepas();
    else if (tab === 'courses') body = viewCourses();
    else if (tab === 'catalogue') body = viewCatalogue();
    else body = viewReglages();
    const needBackup = daysSince(state.lastBackup) > 7;
    const head = '<header class="top"><div><h1>Ma sèche</h1><div class="sub">Semaine du ' + esc(fmtDayDate(state.week.start)) + ' · S' + plan.week + '</div></div>' +
      '<button class="pill-btn ' + (needBackup ? 'warn' : '') + '" data-a="export">' + (needBackup ? '💾 Sauvegarder' : '💾 OK') + '</button></header>';
    const nav = '<nav class="tabs">' + [['repas', '🍽️', 'Repas'], ['courses', '🛒', 'Courses'], ['catalogue', '🏷️', 'Catalogue'], ['reglages', '⚙️', 'Réglages']]
      .map(t => '<button class="' + (tab === t[0] ? 'on' : '') + '" data-a="tab" data-t="' + t[0] + '"><span class="ico">' + t[1] + '</span>' + t[2] + '</button>').join('') + '</nav>';
    $('#app').innerHTML = head + '<main class="' + (tab === 'courses' ? 'has-totalbar' : '') + '">' + body + '</main>' + nav;
    if (tab === 'catalogue') applyCatalogueFilter();
  }

  /* ---------- Vue Repas ---------- */
  function currentDayKey() {
    if (state.ui.day && DAY_KEYS.indexOf(state.ui.day) >= 0) return state.ui.day;
    const t = todayISO(); const i = daysBetween(state.week.start, t);
    return i >= 0 && i < DAY_KEYS.length ? DAY_KEYS[i] : 'dim';
  }
  function weekBanner() {
    const next = upcomingSunday(todayISO());
    if (daysBetween(state.week.start, next) >= 7) {
      return '<div class="banner info"><div>📅 Ta semaine du ' + esc(fmtDayDate(state.week.start)) + ' est terminée.</div><button class="btn" data-a="newweek">Préparer la suivante</button></div>';
    }
    return '';
  }
  function backupBanner() {
    if (daysSince(state.lastBackup) <= 7) return '';
    const when = state.lastBackup ? 'il y a ' + Math.floor(daysSince(state.lastBackup)) + ' jours' : 'jamais';
    return '<div class="banner warn"><div><b>Sauvegarde conseillée</b><div class="small">Dernière : ' + when + '. Un clic, puis « Enregistrer dans Fichiers ».</div></div><button class="btn" data-a="export">Exporter</button></div>';
  }
  function viewRepas() {
    const key = currentDayKey();
    const today = todayISO();
    const day = plan.days.find(d => d.key === key);
    let h = weekBanner() + backupBanner();
    if (state.profile.mode === 'maintien') h += '<div class="banner info"><div><b>Pause maintien active</b> : 2 050 kcal par jour, seuls les glucides montent. À garder 4 à 5 jours.</div><button class="btn" data-a="mode" data-m="seche">Reprendre la sèche</button></div>';
    h += '<div class="days">' + plan.days.map(d => {
      const dd = parseDate(d.date).getDate();
      return '<button class="day ' + (d.key === key ? 'on ' : '') + (d.date === today ? 'today' : '') + '" data-a="day" data-k="' + d.key + '"><b>' + DAY_SHORT[d.key] + ' ' + dd + '</b><span>' + TYPE_ICON[d.type] + '</span></button>';
    }).join('') + '</div>';

    // Carte du jour
    const t = day.targets, st = day.slotTargets, m = day.mac;
    h += '<div class="card"><div class="row-flex"><h2 style="margin:0">' + DAY_NAMES[key] + ' ' + esc(fmtDayDate(day.date)) + '</h2></div>';
    h += '<div class="seg" style="margin-top:10px">' + ['repos', 'muscu', 'marche'].map(ty => '<button class="' + (day.type === ty ? 'on' : '') + '" data-a="dtype" data-k="' + key + '" data-t="' + ty + '">' + TYPE_ICON[ty] + ' ' + TYPE_NAME[ty] + '</button>').join('') + '</div>';
    if (day.type === 'marche') {
      h += '<div class="small muted" style="margin-top:8px">🚶 Grosse marche de 15 à 20 km à 6–7 km/h : uniquement un jour de repos, jamais le même jour que la muscu, et jamais à la place d\'une séance. Pendant la marche, engage légèrement le transverse (20–30 % d\'effort), en respirant normalement.</div>';
    }
    const bar = (v, target) => { const pct = target ? Math.min(130, v / target * 100) : 0; return '<div class="bar"><i class="' + (pct > 110 ? 'over' : '') + '" style="width:' + Math.min(100, pct) + '%"></i></div>'; };
    h += '<div class="macros">' +
      '<div class="macro"><div class="v">' + r0(m.kcal) + '</div><div class="t">/ ' + r0(st.kcal) + ' kcal</div>' + bar(m.kcal, st.kcal) + '</div>' +
      '<div class="macro"><div class="v">' + r0(m.p) + ' g</div><div class="t">/ ' + r0(st.p) + ' prot.</div>' + bar(m.p, st.p) + '</div>' +
      '<div class="macro"><div class="v">' + r0(m.c) + ' g</div><div class="t">/ ' + r0(st.c) + ' gluc.</div>' + bar(m.c, st.c) + '</div>' +
      '<div class="macro"><div class="v">' + r0(m.f) + ' g</div><div class="t">/ ' + r0(st.f) + ' lip.</div>' + bar(m.f, st.f) + '</div></div>';
    if (day.partial) h += '<div class="small muted" style="margin-top:8px">' + (key === 'dim' ? 'Dimanche : seul le dîner fait partie de ta semaine.' : 'Vendredi : petit-déjeuner et déjeuner seulement (week-end ensuite).') + ' Les objectifs affichés correspondent à ces repas.</div>';
    h += '<div class="small muted" style="margin-top:8px">Objectif journée complète : <b>' + t.kcal + ' kcal</b> · ' + (t.maintien ? 'pause maintien' : 'Phase ' + t.phase + (t.adj ? ' (' + (t.adj > 0 ? '+' : '') + t.adj + ' kcal)' : '')) + ' · P ' + t.p + ' g · L ' + t.f + ' g · G ' + t.c + ' g · semaine ' + t.week + (t.floored ? ' · plancher de 1 500 kcal atteint' : '') + '.</div></div>';

    // Repas
    day.meals.forEach(meal => { h += mealCard(meal, day); });
    h += '<p class="small muted" style="padding:0 6px">≈ Les macros sont calculées à partir de valeurs moyennes tant qu\'un produit n\'est pas vérifié. Pour vérifier un produit : onglet Catalogue → produit → code-barres ou étiquette.</p>';
    return h;
  }
  function itemLine(it, opts) {
    const pr = it.pr;
    const why = [];
    if (it.label) why.push(esc(it.label));
    if (it.replaced) {
      const o = getProduct(it.replaced, state);
      const auto = plan.autoSubs[it.replaced] && plan.autoSubs[it.replaced].id === it.id && !(state.week.subs[it.replaced]);
      why.push((auto ? 'format le moins cher à la place de : ' : 'remplace : ') + esc(o.n));
    }
    if (it.role === 'S') {
      return '<li><span class="q">' + esc(it.txt) + '</span><span class="n">' + esc(pr.n) + (it.opt ? ' <span class="why">facultatif</span>' : '') + '</span></li>';
    }
    const qty = fmtQty(pr, it.g);
    return '<li><span class="q">' + esc(qty) + '</span><span class="n">' + esc(pr.n) + (why.length ? '<span class="why">' + why.join(' · ') + '</span>' : '') + '</span></li>';
  }
  function mealCard(meal, day) {
    const tpl = meal.tpl; const m = meal.mac;
    let h = '<div class="card meal"><div class="slot">' + SLOT_NAMES[meal.slot] + '</div><div class="title">' + esc(tpl.n) + '</div>';
    h += '<div class="mline">' + (meal.estimated ? '≈ ' : '') + r0(m.kcal) + ' kcal · P ' + r0(m.p) + ' g · G ' + r0(m.c) + ' g · L ' + r0(m.f) + ' g' + (tpl.time && meal.slot !== 'dej' ? ' · ⏱ ' + esc(tpl.time) : '') + '</div>';
    if (meal.slot === 'din' && meal.nextLunch) h += '<span class="tag cook">🍳 Cuisine 2 portions : la 2e = ton déjeuner de ' + DAY_NAMES[meal.nextLunch.day].toLowerCase() + '</span>';
    if (meal.slot === 'din' && !meal.nextLunch) h += '<span class="tag cook">🍳 1 portion</span>';
    if (meal.slot === 'dej') h += '<span class="tag box">📦 Restes du dîner d\'hier, en boîte</span>';
    if (meal.slot === 'din' && day.idx >= 2 && meal.items.some(i => i.pr.cold)) h += '<span class="tag">🧊 Produit frais acheté dimanche : vérifie la date limite</span>';
    h += '<ul class="ing">' + meal.items.map(it => itemLine(it)).join('') + '</ul>';
    if (meal.slot === 'din' && meal.cookTotals) {
      const steps = fillSteps(tpl.steps, meal.cookTotals, Object.fromEntries(meal.items.map(i => [i.id, i.g || 0])), state);
      h += '<details><summary>Recette pas à pas (quantités pour ' + (meal.nextLunch ? '2 portions' : '1 portion') + ')</summary><ol class="steps">' + steps.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol>';
      if (meal.nextLunch) {
        h += '<div class="tip"><b>Ta portion ce soir :</b> les quantités de la liste ci-dessus. Le reste va dans la boîte pour demain midi.</div>';
      }
      h += '</details>';
    } else if (meal.slot === 'dej') {
      if (tpl.leftover) h += '<div class="tip">📦 ' + esc(tpl.leftover) + '</div>';
    } else {
      const portion = Object.fromEntries(meal.items.map(i => [i.id, i.g || 0]));
      const steps = fillSteps(tpl.steps, portion, portion, state);
      h += '<details><summary>Préparation</summary><ol class="steps">' + steps.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol></details>';
    }
    if (tpl.tip && meal.slot === 'din') h += '<div class="tip">💡 ' + esc(tpl.tip) + '</div>';
    return h + '</div>';
  }

  /* ---------- Vue Courses ---------- */
  function viewCourses() {
    const sl = shoppingList(state, plan);
    const T = sl.totals;
    const store = state.ui.storeMode;
    let h = '';
    h += '<div class="card"><div class="row-flex"><h2 style="margin:0">Liste de la semaine</h2><span class="spacer"></span>' +
      '<button class="pill-btn ' + (store ? 'warn' : '') + '" data-a="storemode">' + (store ? '🛒 Mode magasin : ON' : '🛒 Mode magasin') + '</button></div>';
    h += '<div class="macros" style="grid-template-columns:repeat(3,1fr)">' +
      '<div class="macro"><div class="v">' + euro(T.net) + '</div><div class="t">à payer</div></div>' +
      '<div class="macro"><div class="v">' + euro(T.fresh) + '</div><div class="t">frais de la semaine</div></div>' +
      '<div class="macro"><div class="v">' + euro(T.stock) + '</div><div class="t">stock à racheter</div></div></div>';
    h += '<div class="small muted" style="margin-top:8px">SuperPlus (' + spName() + ') : −' + euro(T.discount) + ' déjà déduits. Ce que tu manges vraiment cette semaine coûte ≈ ' + euro(T.consumed) + ' (le reste des paquets sert les semaines suivantes).';
    if (T.estimatedCount) h += ' ' + T.estimatedCount + ' prix sont estimés (badge orange) : touche un prix pour le corriger en rayon.';
    h += ' Les promos (badge rouge) ont été vues le ' + esc(fmtDayDate(CATALOGUE_DATE)) + ' et ne sont pas déduites : vérifie en rayon.</div>';
    h += '<div class="row-flex" style="margin-top:10px"><label class="check" style="margin:0"><input type="checkbox" data-a="hidechecked" ' + (state.ui.hideChecked ? 'checked' : '') + '> Masquer ce qui est coché</label><span class="spacer"></span><button class="pill-btn" data-a="uncheckall">Tout décocher</button></div></div>';

    const fresh = sl.lines.filter(l => !l.stock);
    const stock = sl.lines.filter(l => l.stock);
    const wrap = store ? ' store' : '';
    state.aisleOrder.forEach(rid => {
      let lines = fresh.filter(l => l.rayon === rid);
      if (!lines.length) return;
      if (state.ui.hideChecked) lines = lines.filter(l => !l.checked);
      const sub = lines.reduce((s, l) => s + l.cost - l.discount, 0);
      const rn = RAYONS.find(r => r.id === rid).n;
      if (!lines.length) { h += '<div class="aisle"><h3>' + esc(rn) + ' ✓</h3></div>'; return; }
      h += '<div class="aisle"><h3>' + esc(rn) + '</h3><span class="small muted">' + euro(sub) + '</span></div><div class="list' + wrap + '">' + lines.map(l => itemRow(l, false)).join('') + '</div>';
    });
    if (stock.length) {
      h += '<div class="aisle" style="margin-top:22px"><h3>🫙 Stock de base</h3><span class="small muted">' + euro(T.stock) + '</span></div>';
      h += '<div class="small muted" style="padding:0 4px 6px">Produits qui durent des semaines. Touche « J\'en ai » pour ce qu\'il te reste à la maison : ils sortent du total et le restent les semaines suivantes. Le suivi précis des quantités arrive en V2.</div>';
      const order = state.aisleOrder;
      const sorted = stock.slice().sort((a, b) => (a.have - b.have) || (order.indexOf(a.rayon) - order.indexOf(b.rayon)));
      const vis = state.ui.hideChecked ? sorted.filter(l => !l.checked || l.have) : sorted;
      h += '<div class="list' + wrap + '">' + vis.map(l => itemRow(l, true)).join('') + '</div>';
    }
    h += '<div class="totalbar"><div>Reste à prendre<br><b>' + euro(T.remaining) + '</b></div><div style="text-align:right">Total ' + euro(T.net) + '<br><span class="small muted">SuperPlus −' + euro(T.discount) + '</span></div></div>';
    return h;
  }
  function spName() { return { aucune: 'pas de carte', gratuite: 'formule gratuite', familles: 'Familles' }[state.profile.superplus] || ''; }
  function itemRow(l, isStock) {
    const pr = l.pr;
    const net = l.cost - l.discount;
    let sub = l.packs + ' × ' + esc(pr.u);
    if (l.needG > 0) sub += ' · il te faut ' + (pr.g === 'oeufs' ? Math.round(l.needG / pr.unit) + ' œufs' : pr.g === 'lait' ? l.needG + ' ml' : l.needG + ' g');
    if (l.leftG != null && l.leftG > pr.pk * 0.2 && !isStock) sub += ' · il restera ~' + (pr.g === 'oeufs' ? Math.round(l.leftG / pr.unit) + ' œufs' : l.leftG + ' g');
    const uses = l.uses.length ? '<div class="sub">Pour : ' + esc(l.uses.slice(0, 3).join(' · ')) + (l.uses.length > 3 ? '…' : '') + '</div>' : '';
    let badges = badgePrice(pr);
    if (l.rate) badges += '<span class="b sp">SuperPlus −10 %</span>';
    if (pr.promo) badges += '<span class="b promo">' + esc(pr.promo) + '</span>';
    if (pr.ns) badges += '<span class="b ns">Nutri-Score ' + esc(pr.ns) + '</span>';
    if (l.auto) badges += '<span class="b user">Format le moins cher</span>';
    if (l.freezeTip) badges += '<span class="b est">À cuisiner au plus tard ' + esc(DAY_NAMES[l.lastCookDay].toLowerCase()) + ' : vérifie la date limite</span>';
    const cls = 'item' + (l.checked ? ' checked' : '') + (l.have ? ' have-on' : '');
    let right = '<button class="price" data-a="editprice" data-id="' + l.id + '">' + euro(net) + '</button>';
    if (isStock) right += '<button class="have ' + (l.have ? 'on' : '') + '" data-a="have" data-id="' + l.id + '">' + (l.have ? '✓ J\'en ai' : 'J\'en ai') + '</button>';
    if (!l.have) right += '<button class="rupt" data-a="rupture" data-id="' + l.id + '">Rupture ?</button>';
    return '<div class="' + cls + '" data-a="check" data-id="' + l.id + '"><span class="box"></span><div class="main"><div class="name">' + esc(pr.n) + '</div><div class="sub">' + sub + '</div>' + uses + '<div>' + badges + '</div></div><div class="right">' + right + '</div></div>';
  }

  /* ---------- Rupture ---------- */
  function originOf(id) {
    const user = state.week.subs || {};
    for (const k in user) if (user[k] && user[k].id === id) return k;
    for (const k in plan.autoSubs) if (plan.autoSubs[k].id === id) return k;
    return id;
  }
  function openRupture(id) {
    const sl = shoppingList(state, plan);
    const line = sl.lines.find(l => l.id === id);
    const pr = getProduct(id, state);
    const origin = originOf(id);
    const alts = alternativesFor(id, line ? line.needG : 100, state).filter(a => a.id !== origin || origin !== id);
    let h = '<h2>« ' + esc(pr.n) + ' » introuvable ?</h2><p class="small muted">Meilleures alternatives chez Delhaize, classées par prix. Les quantités sont recalculées pour garder les mêmes ' + (pr.key === 'p' ? 'protéines' : pr.key === 'c' ? 'glucides' : 'quantités') + ', et le plan de repas s\'adapte tout seul.</p>';
    if (!alts.length) h += '<p>Aucune alternative équivalente dans le catalogue.</p>';
    alts.forEach(a => {
      h += '<div class="alt"><div class="main"><div class="name"><b>' + esc(a.pr.n) + '</b></div><div class="small muted">≈ ' + (a.pr.g === 'oeufs' ? Math.round(a.g / a.pr.unit) + ' œufs' : a.g + ' g') + ' · ' + a.packs + ' × ' + esc(a.pr.u) + ' · <b>' + euro(a.cost) + '</b>' + (a.sameGroup ? '' : ' · autre famille') + '</div><div>' + badgePrice(a.pr) + (a.pr.promo ? '<span class="b promo">' + esc(a.pr.promo) + '</span>' : '') + '</div></div><button class="btn" data-a="dosub" data-from="' + origin + '" data-to="' + a.id + '">Prendre</button></div>';
    });
    const coreUse = plan.days.some(d => d.meals.some(m => m.items.some(i => i.id === id && (i.role === 'P' || i.role === 'C'))));
    if (pr.key === 'w' && !coreUse) h += '<button class="btn secondary block" data-a="dosub" data-from="' + origin + '" data-to="">Je fais sans (retiré des recettes)</button>';
    if (state.week.subs[origin]) h += '<button class="btn secondary block" data-a="unsub" data-from="' + origin + '">Revenir au produit d\'origine (' + esc(getProduct(origin, state).n) + ')</button>';
    h += '<button class="btn secondary block" data-a="close">Fermer</button>';
    openSheet(h);
  }

  /* ---------- Prix ---------- */
  function openPrice(id) {
    const pr = getProduct(id, state);
    const base = CAT_INDEX[id];
    const s = priceStatusLabel(pr);
    let h = '<h2>Prix : ' + esc(pr.n) + '</h2><p class="small"><span class="b ' + s.cls + '">' + esc(s.txt) + '</span></p>';
    h += '<p class="small muted">Prix relevé : ' + euro(base.pr) + ' pour ' + esc(base.u) + (base.st === 'e' ? ' (estimé)' : '') + '.</p>';
    h += '<label class="f"><span>Prix réel en rayon pour ' + esc(pr.u) + ' (€)</span><input id="price-in" type="number" inputmode="decimal" step="0.01" min="0" value="' + pr.pr.toFixed(2) + '"></label>';
    h += '<button class="btn block big" data-a="saveprice" data-id="' + id + '">Enregistrer ce prix</button>';
    if (state.priceOverrides[id]) h += '<button class="btn secondary block" data-a="resetprice" data-id="' + id + '">Revenir au prix relevé</button>';
    h += '<button class="btn secondary block" data-a="close">Annuler</button>';
    openSheet(h);
    setTimeout(() => { const i = $('#price-in'); if (i) { i.focus(); i.select(); } }, 50);
  }

  /* ---------- Vue Catalogue ---------- */
  function viewCatalogue() {
    const f = state.ui.catFilter;
    let h = '<div class="card"><h2>Catalogue Delhaize</h2><p class="small muted">' + CATALOGUE.length + ' produits sélectionnés selon tes règles : sans thon ni charcuterie industrielle, produits peu transformés. Prix relevés sur delhaize.be le ' + esc(fmtDayDate(CATALOGUE_DATE)) + '.</p>' +
      '<div class="small"><span class="b ok">Prix ✓</span> vu sur delhaize.be · <span class="b est">Prix ≈</span> estimé · <span class="b user">corrigé</span> par toi<br><span class="b est">Macros ≈</span> valeurs moyennes · <span class="b ok">Macros ✓ OFF</span> Open Food Facts · <span class="b user">Macros étiquette</span> recopiées</div>' +
      '<input type="search" id="cat-search" placeholder="Rechercher (poulet, skyr, riz…)" style="margin-top:10px" data-c="search">' +
      '<div class="chips">' + [['tous', 'Tous'], ['prixe', 'Prix estimés'], ['macrov', 'Macros vérifiées'], ['corr', 'Corrigés par moi']].map(c => '<button class="chip ' + (f === c[0] ? 'on' : '') + '" data-a="catfilter" data-f="' + c[0] + '">' + c[1] + '</button>').join('') + '</div></div>';
    state.aisleOrder.forEach(rid => {
      const prods = CATALOGUE.filter(p => p.r === rid).map(p => getProduct(p.id, state)).filter(pr => {
        if (f === 'prixe') return pr.st === 'e';
        if (f === 'macrov') return pr.ms !== 'e';
        if (f === 'corr') return pr.st === 'u' || pr.ms === 'label' || pr.ms === 'off';
        return true;
      });
      if (!prods.length) return;
      h += '<div class="aisle cat-aisle"><h3>' + esc(RAYONS.find(r => r.id === rid).n) + '</h3></div><div class="list">' + prods.map(pr => {
        const ppk = pr.pr / pr.pk * 1000;
        return '<div class="prod" data-a="prod" data-id="' + pr.id + '" data-s="' + esc((pr.n + ' ' + pr.id).toLowerCase()) + '"><div class="row-flex"><span class="name">' + esc(pr.n) + '</span><span class="spacer"></span><b>' + euro(pr.pr) + '</b></div><div class="small muted">' + esc(pr.u) + ' · ≈ ' + euro(ppk) + (pr.g === 'lait' ? '/L' : '/kg utilisable') + '</div><div>' + badgePrice(pr) + badgeMacro(pr) + (pr.ns ? '<span class="b ns">Nutri-Score ' + pr.ns + '</span>' : '') + (pr.promo ? '<span class="b promo">' + esc(pr.promo) + '</span>' : '') + '</div></div>';
      }).join('') + '</div>';
    });
    return h;
  }
  function applyCatalogueFilter() {
    const inp = $('#cat-search'); if (!inp) return;
    inp.value = state.ui._q || '';
    const q = (state.ui._q || '').trim().toLowerCase();
    document.querySelectorAll('.prod').forEach(el => { el.style.display = !q || el.dataset.s.indexOf(q) >= 0 ? '' : 'none'; });
  }
  function openProduct(id) {
    const pr = getProduct(id, state);
    const ps = priceStatusLabel(pr), ms = macroStatusLabel(pr);
    const src = SOURCES[pr.src];
    let h = '<h2>' + esc(pr.n) + '</h2>';
    h += '<table class="kv">' +
      '<tr><td>Format</td><td>' + esc(pr.u) + '</td></tr>' +
      '<tr><td>Prix</td><td><b>' + euro(pr.pr) + '</b><br><span class="b ' + ps.cls + '">' + esc(ps.txt) + '</span></td></tr>' +
      '<tr><td>Nutri-Score</td><td>' + (pr.ns || 'non affiché en ligne') + '</td></tr>' +
      '<tr><td>SuperPlus (' + spName() + ')</td><td>' + (superPlusRate(pr, state) ? '−10 %' : 'pas de réduction') + '</td></tr>' +
      '<tr><td>Pour 100 g ' + (pr.cf ? '(cru/sec)' : '') + '</td><td>' + pr.m[0] + ' kcal · P ' + pr.m[1] + ' · G ' + pr.m[2] + ' · L ' + pr.m[3] + '<br><span class="b ' + ms.cls + '">' + esc(ms.txt) + '</span></td></tr>' +
      (pr.note ? '<tr><td>Note</td><td>' + esc(pr.note) + '</td></tr>' : '') +
      (pr.promo ? '<tr><td>Promo vue</td><td>' + esc(pr.promo) + ' (le ' + esc(fmtDayDate(CATALOGUE_DATE)) + ')</td></tr>' : '') +
      '<tr><td>Source</td><td>' + (src ? '<a href="' + esc(src) + '" target="_blank" rel="noopener">Page Delhaize relevée</a>' : '—') + '</td></tr></table>';
    h += '<button class="btn block" data-a="editprice" data-id="' + id + '" style="margin-top:12px">Corriger le prix</button>';
    h += '<h3>Vérifier les macros</h3><p class="small muted">Tape le code-barres (les 13 chiffres sous les barres) : l\'app va chercher les valeurs sur Open Food Facts. Sinon, recopie l\'étiquette.</p>';
    h += '<div class="row-flex"><input id="ean-in" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="Code-barres EAN" style="flex:1" value="' + esc(pr.msCode || '') + '"><button class="btn" data-a="offlookup" data-id="' + id + '">Chercher</button></div><div id="off-res" class="small" style="margin-top:8px"></div>';
    h += '<details><summary>Recopier l\'étiquette (pour 100 g)</summary><div class="grid4">' +
      ['kcal', 'Prot.', 'Gluc.', 'Lip.'].map((lab, i) => '<label class="f"><span>' + lab + '</span><input id="m' + i + '" type="number" inputmode="decimal" step="0.1" value="' + pr.m[i] + '"></label>').join('') +
      '</div><button class="btn block" data-a="savemacro" data-id="' + id + '">Enregistrer ces macros</button></details>';
    if (state.macroOverrides[id]) h += '<button class="btn secondary block" data-a="resetmacro" data-id="' + id + '">Revenir aux valeurs moyennes</button>';
    h += '<button class="btn secondary block" data-a="close">Fermer</button>';
    openSheet(h);
  }
  async function offLookup(id) {
    const code = ($('#ean-in').value || '').replace(/\D/g, '');
    const out = $('#off-res');
    if (code.length < 8) { out.textContent = 'Code-barres trop court.'; return; }
    out.textContent = 'Recherche sur Open Food Facts…';
    try {
      const res = await fetch('https://world.openfoodfacts.org/api/v2/product/' + code + '.json?fields=product_name,brands,nutriments');
      const js = await res.json();
      if (!js || js.status !== 1 || !js.product) { out.textContent = 'Produit introuvable sur Open Food Facts. Recopie l\'étiquette ci-dessous.'; return; }
      const n = js.product.nutriments || {};
      const kcal = n['energy-kcal_100g'] != null ? n['energy-kcal_100g'] : (n['energy_100g'] != null ? n['energy_100g'] / 4.184 : null);
      const vals = [kcal, n.proteins_100g, n.carbohydrates_100g, n.fat_100g];
      if (vals.some(v => v == null || isNaN(v))) { out.textContent = 'Fiche trouvée (' + (js.product.product_name || '') + ') mais valeurs incomplètes. Recopie l\'étiquette.'; return; }
      const m = vals.map(v => Math.round(Number(v) * 10) / 10);
      state.ui._off = { id, code, m, name: (js.product.product_name || '') + (js.product.brands ? ' — ' + js.product.brands : '') };
      out.innerHTML = 'Trouvé : <b>' + esc(state.ui._off.name) + '</b><br>' + m[0] + ' kcal · P ' + m[1] + ' · G ' + m[2] + ' · L ' + m[3] + ' pour 100 g<br><button class="btn" style="margin-top:6px" data-a="offuse">Utiliser ces valeurs</button><div class="muted">Vérifie que c\'est bien le même produit, et que les valeurs sont pour l\'état où tu le pèses (sec ou cuit, égoutté ou non).</div>';
    } catch (e) {
      out.textContent = 'Pas de connexion ou Open Food Facts injoignable. Réessaie plus tard ou recopie l\'étiquette.';
    }
  }

  /* ---------- Vue Réglages ---------- */
  function viewReglages() {
    const pf = state.profile;
    const standalone = window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
    let h = '';
    if (!standalone) h += '<div class="banner info"><div><b>Installe l\'app sur ton iPhone</b><div class="small">Dans Safari : bouton Partager → « Sur l\'écran d\'accueil ». Elle s\'ouvrira en plein écran et marchera hors connexion.</div></div></div>';
    const when = state.lastBackup ? new Date(state.lastBackup).toLocaleString('fr-BE', { dateStyle: 'medium', timeStyle: 'short' }) : 'jamais';
    h += '<div class="card"><h2>💾 Sauvegarde</h2><p class="small muted">Tes données sont enregistrées sur ton iPhone uniquement. Exporte une sauvegarde chaque semaine : un clic, puis « Enregistrer dans Fichiers » (iCloud Drive). Pour restaurer : Importer, puis choisis le fichier.</p>' +
      '<div class="small">Dernière sauvegarde : <b>' + esc(when) + '</b></div>' +
      '<button class="btn block big" data-a="export">Exporter une sauvegarde</button><button class="btn secondary block" data-a="import">Importer une sauvegarde</button></div>';

    const T = { repos: dayTargets(state, 'repos'), muscu: dayTargets(state, 'muscu'), marche: dayTargets(state, 'marche') };
    const maint = pf.mode === 'maintien';
    h += '<div class="card"><h2>🎯 Objectifs de sèche</h2>' +
      '<div class="small muted">Phase</div><div class="seg" style="margin:4px 0 10px">' +
      '<button class="' + (pf.phase !== 2 ? 'on' : '') + '" data-a="phase" data-p="1">Phase 1 · semaines 1–4</button>' +
      '<button class="' + (pf.phase === 2 ? 'on' : '') + '" data-a="phase" data-p="2">Phase 2 · mois 2–3</button></div>' +
      '<div class="small muted">Passe en phase 2 quand ta perte descend sous 300 g par semaine. En V5, l\'app te le proposera d\'elle-même à partir de ta moyenne de poids sur 7 jours.</div>' +
      '<div class="small muted" style="margin-top:12px">Réglage manuel (glucides uniquement)</div>' +
      '<div class="row-flex" style="margin:4px 0"><button class="btn secondary" data-a="adj" data-d="-50" ' + (maint ? 'disabled' : '') + '>− 50 kcal</button><div class="spacer" style="text-align:center;font-weight:700;font-size:18px">' + (pf.kcalAdjust > 0 ? '+' : '') + pf.kcalAdjust + ' kcal</div><button class="btn secondary" data-a="adj" data-d="50" ' + (maint ? 'disabled' : '') + '>+ 50 kcal</button></div>' +
      (pf.kcalAdjust ? '<button class="pill-btn" data-a="adj" data-d="0">Remettre à 0</button>' : '') +
      '<table class="kv" style="margin-top:10px"><tr><td>Jour</td><td><b>kcal</b> · P · L · G</td></tr>' +
      ['repos', 'muscu', 'marche'].map(k => '<tr><td>' + TYPE_ICON[k] + ' ' + TYPE_NAME[k] + '</td><td><b>' + T[k].kcal + '</b> · ' + T[k].p + ' g · ' + T[k].f + ' g · ' + T[k].c + ' g' + (T[k].floored ? ' <span class="b est">plancher</span>' : '') + '</td></tr>').join('') + '</table>' +
      '<div class="grid2" style="margin-top:6px">' +
      '<label class="f"><span>Protéines / jour (g)</span><select data-c="pf" data-k="protG">' + [125, 126, 127, 128, 129, 130].map(v => '<option value="' + v + '" ' + (pf.protG == v ? 'selected' : '') + '>' + v + ' g</option>').join('') + '</select></label>' +
      '<label class="f"><span>Lipides / jour (g)</span><select data-c="pf" data-k="fatG">' + [45, 46, 47, 48, 49, 50].map(v => '<option value="' + v + '" ' + (pf.fatG == v ? 'selected' : '') + '>' + v + ' g</option>').join('') + '</select></label></div>' +
      '<div class="tip small">Les calories ne descendent jamais sous 1 500 kcal, quel que soit le réglage. Les protéines restent fixes tous les jours pour protéger le muscle.</div>' +
      '<h3>Pause maintien</h3><p class="small muted">Vers la semaine 7–8, ou en cas de grosse fatigue ou de muscles qui paraissent plats : 4 à 5 jours à 2 050 kcal. Seuls les glucides montent.</p>' +
      (maint ? '<button class="btn block" data-a="mode" data-m="seche">Terminer la pause et reprendre la sèche</button>' : '<button class="btn secondary block" data-a="mode" data-m="maintien">Démarrer une pause maintien (2 050 kcal)</button>') +
      '<div class="grid2" style="margin-top:6px">' + numField('Poids à jeun (kg)', 'weightKg', pf.weightKg, 0.1, 40, 120) + numField('Taille (cm)', 'heightCm', pf.heightCm, 1, 140, 210) + '</div>' +
      '<div class="small muted">La sortie de sèche (+100 kcal par semaine jusqu\'au maintien) et les ajustements automatiques selon ton poids arrivent en V5.</div></div>';

    h += '<div class="card"><h2>🦁 Carte SuperPlus</h2><select data-c="pf" data-k="superplus">' + [['gratuite', 'SuperPlus gratuite (avec personnalisation activée)'], ['familles', 'SuperPlus Familles (payante)'], ['aucune', 'Pas de carte / pas de personnalisation']].map(o => '<option value="' + o[0] + '" ' + (pf.superplus === o[0] ? 'selected' : '') + '>' + o[1] + '</option>').join('') + '</select>' +
      '<p class="small muted">Gratuite : −10 % sur les fruits et légumes Nutri-Score A/B et sur la gamme végétale Delhaize. Familles : −10 % sur tous les produits A/B. Hypothèse prudente : les légumes surgelés ne sont pas comptés.</p></div>';

    h += '<div class="card"><h2>📅 Semaine</h2><p class="small muted">Du dimanche soir au vendredi midi. Type de jour par défaut (modifiable jour par jour dans Repas) :</p>';
    ['lun', 'mar', 'mer', 'jeu', 'ven'].forEach(k => {
      const t = (state.week.dayTypes[k]) || 'repos';
      h += '<div class="row-flex" style="margin:6px 0"><span style="width:80px">' + DAY_NAMES[k] + '</span><div class="seg" style="flex:1">' + ['repos', 'muscu', 'marche'].map(ty => '<button class="' + (t === ty ? 'on' : '') + '" data-a="dtype" data-k="' + k + '" data-t="' + ty + '">' + TYPE_ICON[ty] + '</button>').join('') + '</div></div>';
    });
    h += '<div class="small muted">Dîners de la semaine : ' + plan.dinners.map(id => esc(DINNERS.find(d => d.id === id).n.split(',')[0])).join(' → ') + '</div>' +
      '<button class="btn secondary block" data-a="reroll">🔀 Autre combinaison de dîners</button><button class="btn secondary block" data-a="newweek">⏭ Passer à la semaine suivante</button>' +
      '<label class="check"><input type="checkbox" data-c="autocheap" ' + (pf.autoCheapest !== false ? 'checked' : '') + '> Choisir automatiquement le format ou la marque la moins chère (même produit)</label></div>';

    h += '<div class="card"><h2>🧭 Ordre des rayons de ton magasin</h2><p class="small muted">Range-les dans l\'ordre où tu passes : ta liste suivra cet ordre.</p>' +
      state.aisleOrder.map((rid, i) => '<div class="order-row"><span>' + esc(RAYONS.find(r => r.id === rid).n) + '</span><button data-a="aisle" data-i="' + i + '" data-d="-1" ' + (i === 0 ? 'disabled' : '') + '>↑</button><button data-a="aisle" data-i="' + i + '" data-d="1" ' + (i === state.aisleOrder.length - 1 ? 'disabled' : '') + '>↓</button></div>').join('') + '</div>';

    h += '<div class="card"><h2>ℹ️ À propos (V' + APP_VERSION + ')</h2><p class="small muted">Prix relevés sur delhaize.be le ' + esc(fmtDayDate(CATALOGUE_DATE)) + '. Les macros sont des valeurs moyennes tant que tu ne les as pas vérifiées. Les promos changent chaque semaine. Fonctionne hors connexion, sauf la recherche par code-barres.</p>' +
      '<button class="btn danger block" data-a="reset">Tout réinitialiser</button></div>';
    return h;
  }
  function numField(label, k, v, step, min, max) {
    return '<label class="f"><span>' + label + '</span><input type="number" inputmode="decimal" step="' + step + '" min="' + min + '" max="' + max + '" value="' + v + '" data-c="pf" data-k="' + k + '"></label>';
  }

  /* ---------- Sauvegarde ---------- */
  async function doExport() {
    const data = JSON.stringify({ app: 'ma-seche', version: APP_VERSION, exportedAt: new Date().toISOString(), state }, noTemp, 1);
    const name = 'ma-seche-sauvegarde-' + todayISO() + '.json';
    const file = new File([data], name, { type: 'application/json' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Sauvegarde Ma sèche' });
        markBackup(); return;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') { toast('Sauvegarde annulée.'); return; }
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
    markBackup();
  }
  function markBackup() { state.lastBackup = new Date().toISOString(); save(); render(); toast('Sauvegarde exportée ✓'); }
  function doImportFile(file) {
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const js = JSON.parse(rd.result);
        if (!js || js.app !== 'ma-seche' || !js.state) throw new Error('format');
        state.ui._pendingImport = js;
        const when = new Date(js.exportedAt).toLocaleString('fr-BE', { dateStyle: 'medium', timeStyle: 'short' });
        openSheet('<h2>Restaurer cette sauvegarde ?</h2><p>Sauvegarde du <b>' + esc(when) + '</b>. Elle remplacera toutes les données actuelles de l\'app.</p><button class="btn block big" data-a="confirmimport">Restaurer</button><button class="btn secondary block" data-a="close">Annuler</button>');
      } catch (e) { toast('Ce fichier n\'est pas une sauvegarde Ma sèche.'); }
    };
    rd.readAsText(file);
  }

  /* ---------- Actions ---------- */
  const A = {
    tab: el => { state.ui.tab = el.dataset.t; save(); render(); window.scrollTo(0, 0); },
    day: el => { state.ui.day = el.dataset.k; save(); render(); },
    dtype: el => { state.week.dayTypes[el.dataset.k] = el.dataset.t; save(); render(); },
    storemode: () => { state.ui.storeMode = !state.ui.storeMode; save(); render(); },
    hidechecked: el => { state.ui.hideChecked = el.checked; save(); render(); },
    uncheckall: () => { state.week.checked = {}; save(); render(); },
    check: el => { const id = el.dataset.id; state.week.checked[id] = !state.week.checked[id]; save(); render(); },
    have: el => { const id = el.dataset.id; if (state.stockHave[id]) delete state.stockHave[id]; else state.stockHave[id] = true; save(); render(); },
    rupture: el => openRupture(el.dataset.id),
    dosub: el => {
      const from = el.dataset.from, to = el.dataset.to;
      state.week.subs[from] = { id: to || null, date: todayISO() };
      save(); closeSheet(); render();
      toast(to ? 'Remplacé par ' + getProduct(to, state).n + ' : plan et liste recalculés.' : 'Retiré des recettes de la semaine.');
    },
    unsub: el => { delete state.week.subs[el.dataset.from]; save(); closeSheet(); render(); toast('Produit d\'origine rétabli.'); },
    editprice: el => openPrice(el.dataset.id),
    saveprice: el => {
      const v = parseFloat(String($('#price-in').value).replace(',', '.'));
      if (!(v >= 0)) { toast('Prix invalide'); return; }
      state.priceOverrides[el.dataset.id] = { price: Math.round(v * 100) / 100, date: todayISO() };
      save(); closeSheet(); render(); toast('Prix enregistré ✓');
    },
    resetprice: el => { delete state.priceOverrides[el.dataset.id]; save(); closeSheet(); render(); },
    catfilter: el => { state.ui.catFilter = el.dataset.f; save(); render(); },
    prod: el => openProduct(el.dataset.id),
    offlookup: el => offLookup(el.dataset.id),
    offuse: () => {
      const o = state.ui._off; if (!o) return;
      state.macroOverrides[o.id] = { m: o.m, src: 'off', code: o.code, date: todayISO(), name: o.name };
      delete state.ui._off; save(); closeSheet(); render(); toast('Macros vérifiées ✓');
    },
    savemacro: el => {
      const m = [0, 1, 2, 3].map(i => parseFloat(String($('#m' + i).value).replace(',', '.')));
      if (m.some(v => !(v >= 0))) { toast('Valeurs invalides'); return; }
      state.macroOverrides[el.dataset.id] = { m, src: 'label', date: todayISO() };
      save(); closeSheet(); render(); toast('Macros enregistrées ✓');
    },
    resetmacro: el => { delete state.macroOverrides[el.dataset.id]; save(); closeSheet(); render(); },
    export: () => doExport(),
    import: () => { const f = $('#import-file'); f.value = ''; f.click(); },
    confirmimport: () => {
      const js = state.ui._pendingImport; if (!js) return;
      state = migrate(js.state); state.lastBackup = js.exportedAt; save(); closeSheet(); render(); toast('Sauvegarde restaurée ✓');
    },
    phase: el => { state.profile.phase = +el.dataset.p; save(); render(); toast('Phase ' + el.dataset.p + ' activée'); },
    adj: el => { const d = +el.dataset.d; state.profile.kcalAdjust = d === 0 ? 0 : Math.max(-500, Math.min(500, (state.profile.kcalAdjust || 0) + d)); save(); render(); },
    mode: el => { state.profile.mode = el.dataset.m; if (el.dataset.m === 'maintien') state.profile.maintienStart = todayISO(); save(); render(); toast(el.dataset.m === 'maintien' ? 'Pause maintien : 2 050 kcal/jour' : 'Retour à la sèche'); },
    reroll: () => { state.week.seed = (state.week.seed + 7919) % 1e9; state.week.dinners = generateDinners(state.week.seed); state.week.subs = {}; save(); render(); toast('Nouvelle combinaison de dîners'); },
    newweek: () => {
      let next = upcomingSunday(todayISO());
      if (daysBetween(state.week.start, next) < 7) next = addDays(state.week.start, 7);
      state.week = newWeekObj(next, (state.week.seed + 104729) % 1e9, state.week.dayTypes, state.week.walkKm);
      state.ui.day = null; save(); render(); toast('Semaine du ' + fmtDayDate(next) + ' prête');
    },
    aisle: el => {
      const i = +el.dataset.i, d = +el.dataset.d, o = state.aisleOrder;
      const j = i + d; if (j < 0 || j >= o.length) return;
      [o[i], o[j]] = [o[j], o[i]]; save(); render();
    },
    reset: () => openSheet('<h2>Tout réinitialiser ?</h2><p>Toutes tes données seront effacées de cet iPhone. Exporte d\'abord une sauvegarde si tu veux pouvoir revenir en arrière.</p><button class="btn danger block big" data-a="confirmreset">Oui, tout effacer</button><button class="btn secondary block" data-a="close">Annuler</button>'),
    confirmreset: () => { localStorage.removeItem(STORE_KEY); state = defaultState(); save(); closeSheet(); render(); },
    close: () => closeSheet()
  };

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-a]');
    if (!el) return;
    const fn = A[el.dataset.a];
    if (!fn) return;
    if (el.tagName === 'INPUT') return; // les cases à cocher passent par « change »
    e.preventDefault();
    fn(el, e);
  });
  document.addEventListener('change', e => {
    const el = e.target;
    if (el.dataset.a === 'hidechecked') { A.hidechecked(el); return; }
    const c = el.dataset.c;
    if (c === 'pf') {
      const k = el.dataset.k;
      let v = el.value;
      if (k !== 'superplus') { v = parseFloat(String(v).replace(',', '.')); if (isNaN(v)) return; }
      if (k === 'protG') v = Math.min(130, Math.max(125, v));
      if (k === 'fatG') v = Math.min(50, Math.max(45, v));
      state.profile[k] = v; save(); render();
    } else if (c === 'km') {
      const v = parseFloat(el.value); if (v > 0) { state.week.walkKm[el.dataset.k] = v; save(); render(); }
    } else if (c === 'autocheap') {
      state.profile.autoCheapest = el.checked; save(); render();
    }
  });
  document.addEventListener('input', e => {
    if (e.target.dataset.c === 'search') {
      state.ui._q = e.target.value;
      const q = e.target.value.trim().toLowerCase();
      document.querySelectorAll('.prod').forEach(el => { el.style.display = !q || el.dataset.s.indexOf(q) >= 0 ? '' : 'none'; });
    }
  });
  $('#import-file').addEventListener('change', e => { const f = e.target.files && e.target.files[0]; if (f) doImportFile(f); });

  /* ---------- Démarrage ---------- */
  save();
  render();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').then(reg => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) toast('Nouvelle version installée : elle sera active à la prochaine ouverture.');
        });
      });
    }).catch(() => {});
  }
})();
