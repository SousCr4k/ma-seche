/* Ma sèche — V3.3
 * Onglets : Aujourd'hui · Repas · Courses · Sport · Réglages
 * Conserve toutes les fonctions des versions précédentes (SuperPlus, ruptures, stock, ±50 kcal, pause maintien,
 * sauvegarde 1 clic, badges vérifié/estimé, fiches produits, scanner, séance, mode cuisine…) et migre les données V1 → V3.
 */
(function () {
  'use strict';

  const STORE_KEY = 'seche.v1';
  const APP_VERSION = '3.3.0';
  const APP_LABEL = 'V3.3';
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const r0 = v => Math.round(v);
  const todayISO = () => fmtISO(new Date());
  const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const fmtN = (v, d) => (Math.round(v * Math.pow(10, d || 0)) / Math.pow(10, d || 0)).toString().replace('.', ',');
  const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  /* =====================================================================
   * ÉTAT & MIGRATION (V1 → V1.1 → V2 → V3, sans perte)
   * ===================================================================== */
  const OPTIMAL_WEEK = { dim: 'repos', lun: 'muscu', mar: 'repos', mer: 'muscu', jeu: 'repos', ven: 'muscu', sam: 'marche' };
  function defaultState() {
    const start = upcomingSunday(todayISO());
    const seed = Math.floor(Math.random() * 1e9);
    return {
      v: 3, created: new Date().toISOString(), lastBackup: null,
      profile: { weightKg: 60, heightCm: 160, phase: 1, mode: 'seche', kcalAdjust: 0, protG: 128, fatG: 48, superplus: 'gratuite', programStart: start, autoCheapest: true, goalWeight: 55, maintenanceKcal: 2100, dial: 6 },
      week: newWeekObj(start, seed, OPTIMAL_WEEK, {}, 0),
      stockHave: {}, priceOverrides: {}, macroOverrides: {}, off: {}, inventory: {}, urlOverrides: {}, month: { checked: {} },
      aisleOrder: RAYONS.map(r => r.id),
      sched: { targetWake: '07:30', sleepH: 8, waterGoal: 2400, vacuum: false },
      days: {}, log: {}, recoDismiss: {},
      sport: { plan: sportDefaults(), history: [], active: null, suggestions: [] },
      timers: [], flags: { v3week: true },
      ui: { tab: 'today', theme: 'auto', day: null, storeMode: false, hideChecked: false, catFilter: 'tous', coursesView: 'liste', sportView: 'train', seenVersion: APP_VERSION }
    };
  }
  function newWeekObj(start, seed, dayTypes, walkKm, cycle) {
    const hasCycle = cycle != null && typeof MONTH_CYCLE !== 'undefined';
    return { start, seed, cycle: hasCycle ? cycle : null, dinners: hasCycle ? MONTH_CYCLE[cycle].slice() : generateDinners(seed), dayTypes: Object.assign({}, dayTypes), walkKm: Object.assign({}, walkKm || {}), subs: {}, checked: {}, force: {} };
  }
  function migrate(s) {
    const d = defaultState();
    const fromVersion = s.v || 1;
    const oldModel = s.profile && !('phase' in s.profile);
    s.profile = Object.assign({}, d.profile, s.profile || {});
    if (oldModel) {
      s.profile.kcalAdjust = 0; s.profile.phase = 1; s.profile.mode = 'seche'; s.profile.protG = 128; s.profile.fatG = 48;
      ['age', 'pal', 'protPerKg', 'fatPerKg'].forEach(k => { delete s.profile[k]; });
    }
    const hadCycle = !!(s.week && 'cycle' in s.week);
    s.week = Object.assign({}, d.week, s.week || {});
    if (!hadCycle) s.week.cycle = null; // semaine créée avant la V3.2 : le cycle du mois démarre à la semaine suivante
    s.week.dayTypes = Object.assign({ dim: 'repos', sam: 'repos' }, s.week.dayTypes || {});
    if (s.week.dinners) s.week.dinners = s.week.dinners.map(id => ({ 'saumon-pdt': 'sardines-pdt', 'cabillaud-puree': 'colin-puree', 'cabillaud-tomate': 'colin-tomate' }[id] || id));
    if (!(s.week.dinners || []).every(id => DINNERS.find(x => x.id === id)) || (s.week.dinners || []).length !== 5) s.week.dinners = generateDinners(s.week.seed || 1);
    s.week.subs = s.week.subs || {}; s.week.checked = s.week.checked || {}; s.week.force = s.week.force || {};
    s.stockHave = s.stockHave || {}; s.priceOverrides = s.priceOverrides || {}; s.macroOverrides = s.macroOverrides || {}; s.off = s.off || {}; s.inventory = s.inventory || {}; s.urlOverrides = s.urlOverrides || {}; s.month = s.month || { checked: {} }; s.month.checked = s.month.checked || {};
    const known = RAYONS.map(r => r.id);
    s.aisleOrder = (s.aisleOrder || []).filter(id => known.indexOf(id) >= 0);
    known.forEach(id => { if (s.aisleOrder.indexOf(id) < 0) s.aisleOrder.push(id); });
    s.sched = Object.assign({}, d.sched, s.sched || {});
    s.days = s.days || {}; s.log = s.log || {}; s.recoDismiss = s.recoDismiss || {};
    s.sport = Object.assign({}, d.sport, s.sport || {});
    if (!Array.isArray(s.sport.plan) || !s.sport.plan.length) s.sport.plan = sportDefaults();
    s.sport.history = s.sport.history || []; s.sport.suggestions = s.sport.suggestions || [];
    s.timers = (s.timers || []).filter(t => t.end > Date.now() - 10 * 60000);
    s.flags = s.flags || {};
    // V3.3 : contraintes alimentaires — un remplacement manuel vers un produit exclu est annulé (le plan repasse sur l'original autorisé)
    Object.keys(s.week.subs).forEach(k => { const t = s.week.subs[k]; if (t && t.id && !isAllowedId(t.id)) delete s.week.subs[k]; });
    if (s.rem && typeof s.rem !== 'object') delete s.rem;
    // V3 : semaine sport optimale par défaut (3 séances espacées + 1 grosse marche) si elle n'était pas déjà réglée ainsi
    if (!s.flags.v3week) {
      const dt = s.week.dayTypes; const n = Object.values(dt).filter(t => t === 'muscu').length;
      const hasWalk = Object.values(dt).indexOf('marche') >= 0;
      if (n !== 3 || !hasWalk) { s.week.dayTypes = Object.assign({}, OPTIMAL_WEEK); s.flags.weekOptimized = true; }
      s.flags.v3week = true;
    }
    const seenBefore = s.ui && s.ui.seenVersion;
    s.ui = Object.assign({}, d.ui, s.ui || {});
    // mise à jour depuis une version précédente : on affichera la bannière « Mise à jour installée »
    s.ui.seenVersion = seenBefore || (fromVersion < 3 ? 'old' : APP_VERSION);
    if (s.ui.seenVersion !== APP_VERSION) s.ui.tab = 'today'; // 1er lancement après mise à jour : on ouvre sur la bannière
    if (s.ui.tab === 'catalogue') { s.ui.tab = 'courses'; s.ui.coursesView = 'catalogue'; }
    if (['today', 'repas', 'courses', 'sport', 'reglages'].indexOf(s.ui.tab) < 0) s.ui.tab = 'today';
    const keep = addDays(todayISO(), -90);
    Object.keys(s.days).forEach(k => { if (k < keep) delete s.days[k]; });
    s.v = 3;
    return s;
  }
  function load() {
    try { const raw = localStorage.getItem(STORE_KEY); return raw ? migrate(JSON.parse(raw)) : defaultState(); }
    catch (e) { console.error(e); return defaultState(); }
  }
  function noTemp(k, v) { return k && k[0] === '_' ? undefined : v; }
  let state = load();
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state, noTemp)); }
    catch (e) { toast('Mémoire pleine : exporte une sauvegarde.'); }
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  /* ---------- Photos (IndexedDB → URL locales) ---------- */
  const PHOTO_URLS = {};
  async function loadPhotos() {
    try { const keys = await PhotoDB.keys(); for (const k of keys) { const b = await PhotoDB.get(k); if (b) PHOTO_URLS[k] = URL.createObjectURL(b); } } catch (e) { /* pas d'IndexedDB */ }
  }
  function imgFor(id) {
    if (PHOTO_URLS[id]) return { url: PHOTO_URLS[id], src: 'Ta photo' };
    const o = state.off[id];
    if (o && (o.imgSmall || o.img)) return { url: o.img || o.imgSmall, small: o.imgSmall || o.img, src: 'Open Food Facts' };
    return null;
  }
  function thumb(id) {
    const im = imgFor(id); const pr = CAT_INDEX[id];
    const emo = RAYON_EMOJI[pr ? pr.r : ''] || '🛒';
    return '<span class="thumb">' + (im ? '<img loading="lazy" src="' + esc(im.small || im.url) + '" alt="" onerror="this.parentNode.textContent=\'' + emo + '\'">' : emo) + '</span>';
  }

  /* =====================================================================
   * UTILITAIRES D'INTERFACE
   * ===================================================================== */
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add('hidden'), 2600); }
  function openSheet(html, name) { state.ui._sheet = name || null; $('#sheet-card').innerHTML = '<div class="grab"></div>' + html; $('#sheet').classList.remove('hidden'); $('#sheet-card').scrollTop = 0; }
  function closeSheet() { state.ui._sheet = null; $('#sheet').classList.add('hidden'); $('#sheet-card').innerHTML = ''; }
  const NAMED_SHEETS = {};
  function refreshNamedSheet() {
    const n = state.ui._sheet; if (!n || !NAMED_SHEETS[n] || !sheetOpen()) return;
    const card = $('#sheet-card'); const st = card.scrollTop; NAMED_SHEETS[n](); card.scrollTop = st;
  }
  function sheetOpen() { return !$('#sheet').classList.contains('hidden'); }
  function applyTheme() {
    const t = state.ui.theme;
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme');
    const dark = t === 'dark' || (t !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', dark ? '#0f0f10' : '#f5f2ec');
  }
  function badgePrice(pr) { const s = priceStatusLabel(pr); return '<span class="b ' + s.cls + '" title="' + esc(s.txt) + '">' + (s.cls === 'ok' ? 'Prix ✓ ' + esc(fmtDayDate(pr.stDate)) : s.cls === 'user' ? 'Prix corrigé' : 'Prix ≈ estimé') + '</span>'; }
  function badgeMacro(pr) { const s = macroStatusLabel(pr); return '<span class="b ' + s.cls + '" title="' + esc(s.txt) + '">' + (s.cls === 'ok' ? 'Macros ✓ OFF' : s.cls === 'user' ? 'Macros étiquette' : 'Macros ≈') + '</span>'; }
  function badgeReco(id) { const r = RECO && RECO[id]; return r ? '<span class="b reco-b" title="' + esc(r.why) + '">★ Recommandé · ' + esc(r.why) + '</span>' : ''; }
  function nsBadge(ns) { return ns ? '<span class="ns ' + ns + '">' + ns + '</span>' : ''; }
  function daysSince(iso) { if (!iso) return Infinity; return (Date.now() - new Date(iso).getTime()) / 86400000; }
  const TYPE_ICON = { repos: '😴', muscu: '🏋️', marche: '🚶', marche2: '🥾' };
  const TYPE_NAME = { repos: 'Repos', muscu: 'Muscu', marche: 'Grosse marche', marche2: 'Marche modérée' };
  const WEEKDAY_KEYS = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
  const WD_NAMES = { dim: 'Dimanche', lun: 'Lundi', mar: 'Mardi', mer: 'Mercredi', jeu: 'Jeudi', ven: 'Vendredi', sam: 'Samedi' };
  function pbar(cls, label, v, target, unit) {
    const pct = target ? Math.min(100, v / target * 100) : 0;
    return '<div class="pbar ' + cls + '"><div class="lab"><span>' + label + '</span><span><b>' + r0(v) + '</b> / ' + r0(target) + ' ' + unit + '</span></div><div class="track"><i style="width:' + pct + '%"></i></div></div>';
  }
  function ring(v, target, label, color) {
    const pct = target ? Math.min(1, v / target) : 0; const R = 48, C = 2 * Math.PI * R;
    return '<div class="ring"><svg width="112" height="112" viewBox="0 0 112 112"><circle cx="56" cy="56" r="' + R + '" fill="none" stroke="var(--fill)" stroke-width="11"/><circle cx="56" cy="56" r="' + R + '" fill="none" stroke="' + (color || 'var(--accent)') + '" stroke-width="11" stroke-linecap="round" stroke-dasharray="' + C + '" stroke-dashoffset="' + (C * (1 - pct)) + '" style="transition:stroke-dashoffset .5s"/></svg><div class="in"><b>' + r0(v) + '</b><span>' + label + '</span></div></div>';
  }
  const ICONS = {
    today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><circle cx="12" cy="15" r="1.6" fill="currentColor"/></svg>',
    repas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10"/><path d="M17 21V3c-2.5 1.5-3.5 4-3.5 7.5V13H17"/></svg>',
    courses: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2.2l2.3 11h10.2l2.1-7.5H6.4"/><circle cx="9.5" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/></svg>',
    sport: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/></svg>',
    reglages: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>'
  };

  let plan = null, RECO = null;

  /* =====================================================================
   * JOURS, OBJECTIFS, REPAS MANGÉS, EXTRAS
   * ===================================================================== */
  function weekdayKey(dateISO) { return WEEKDAY_KEYS[parseDate(dateISO).getDay()]; }
  function planDayFor(dateISO) { const i = daysBetween(state.week.start, dateISO); return i >= 0 && i < DAY_KEYS.length ? plan.days[i] : null; }
  function dayTypeFor(dateISO) { const pd = planDayFor(dateISO); if (pd) return state.week.dayTypes[pd.key] || pd.type; return state.week.dayTypes[weekdayKey(dateISO)] || 'repos'; }
  function dayRec(dateISO) {
    if (!state.days[dateISO]) state.days[dateISO] = { wake: null, sportMode: 'soir', water: 0, wdone: {}, eaten: {}, vacuumDone: false, extras: [], trim: 0 };
    const r = state.days[dateISO]; r.wdone = r.wdone || {}; r.eaten = r.eaten || {}; r.extras = r.extras || [];
    return r;
  }
  function eatenMacros(dateISO) {
    const pd = planDayFor(dateISO); const rec = state.days[dateISO];
    let m = { kcal: 0, p: 0, c: 0, f: 0 };
    if (rec && rec.extras) rec.extras.forEach(x => { m.kcal += x.kcal || 0; m.p += x.p || 0; m.c += x.c || 0; m.f += x.f || 0; });
    if (!pd || !rec) return m;
    pd.meals.forEach(meal => { if (rec.eaten && rec.eaten[meal.slot]) { m.kcal += meal.mac.kcal; m.p += meal.mac.p; m.c += meal.mac.c; m.f += meal.mac.f; } });
    return m;
  }
  function isWeekendSouple(dateISO) {
    const wd = weekdayKey(dateISO);
    if (wd === 'sam') return true;
    if (wd === 'ven' && dateISO === todayISO() && nowMin() >= 14 * 60) return true;
    if (wd === 'dim' && dateISO === todayISO() && nowMin() < 17 * 60) return true;
    return !planDayFor(dateISO);
  }
  /* Stock réel : déduit quand on coche un repas mangé (seulement pour les produits suivis) */
  function applyInventory(date, slot, sign) {
    const pd = planDayFor(date); if (!pd) return;
    const meal = pd.meals.find(m => m.slot === slot); if (!meal) return;
    meal.items.forEach(it => {
      if (it.role === 'S' || !it.g) return;
      const inv = state.inventory[it.id]; if (!inv) return;
      inv.g = Math.max(0, inv.g - sign * it.g / (it.pr.ed || 1)); inv.date = todayISO();
    });
  }

  /* =====================================================================
   * RENDU PRINCIPAL
   * ===================================================================== */
  function render() {
    plan = buildWeek(state);
    RECO = recommendations(state);
    applyTheme();
    const tab = state.ui.tab;
    let body = '';
    if (tab === 'today') body = viewToday();
    else if (tab === 'repas') body = viewRepas();
    else if (tab === 'courses') body = viewCourses();
    else if (tab === 'sport') body = viewSport();
    else body = viewReglages();
    const tabs = [['today', 'Aujourd\'hui'], ['repas', 'Repas'], ['courses', 'Courses'], ['sport', 'Sport'], ['reglages', 'Réglages']];
    const nav = '<nav class="tabs">' + tabs.map(t => '<button class="' + (tab === t[0] ? 'on' : '') + '" data-a="tab" data-t="' + t[0] + '">' + ICONS[t[0]] + (t[0] === 'sport' && state.sport.active ? '<span class="dot-live"></span>' : '') + '<span>' + t[1] + '</span></button>').join('') + '</nav>';
    const changed = render._lastTab !== tab; render._lastTab = tab;
    $('#app').innerHTML = '<div class="' + (changed ? 'view' : '') + '">' + body + '</div>' + nav;
    if (tab === 'courses' && state.ui.coursesView === 'catalogue') applyCatalogueFilter();
    if (tab === 'sport' && state.ui.sportView === 'progress') bindChart();
    renderOverlay();
    refreshNamedSheet();
    tick();
  }
  function header(title, sub, acts) {
    const needBackup = daysSince(state.lastBackup) > 7;
    const TT = { Repas: 'Mes <span class="or">repas</span>', Courses: 'Mes <span class="or">courses</span>', Sport: 'Mon <span class="or">sport</span>', 'Réglages': '<span class="or">Réglages</span>' };
    return '<header class="head grad"><div class="grow"><h1>' + (TT[title] || title) + '</h1>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div><div class="acts">' + (acts || '') +
      '<button class="icon-btn ' + (needBackup ? 'warn' : '') + '" data-a="export" aria-label="Sauvegarder">💾</button></div></header>';
  }
  function versionBanner() {
    if (state.ui.seenVersion === APP_VERSION) return '';
    return '<div class="new-banner"><b>✓ Mise à jour ' + APP_LABEL + ' installée</b><ul><li>Plan sans lactose (ou presque), zéro amande, zéro champignon, couscous perlé.</li><li>Nouveau design, scanner avec alertes rouge/orange.</li><li>🔔 Rappels natifs + widgets iPhone (Scriptable) : touche la cloche.</li><li>Liens Delhaize revérifiés, bouton Marmiton sur chaque recette.</li></ul><div class="small">Toutes tes données sont conservées.</div>' +
      (state.flags.weekOptimized ? '<div class="small">Ta semaine sport est réglée sur lundi, mercredi, vendredi + grosse marche le samedi (modifiable dans Sport).</div>' : '') +
      '<button class="btn sm mt" data-a="seenversion">OK</button></div>';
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
    const remLeft = remindersToday(date).filter(r => r.t >= now).length;
    const name = (state.profile.name || '').trim();

    // En-tête : avatar, bonjour, cloche (rappels), sauvegarde
    let h = '<div class="hello"><span class="avatar" aria-hidden="true">' + esc(name ? name[0].toUpperCase() : TYPE_ICON[type]) + '</span>' +
      '<div class="who"><b>Bonjour' + (name ? ' ' + esc(name) : '') + ' 👋</b><span>' + WD_NAMES[weekdayKey(date)] + ' ' + esc(fmtDayDate(date)) + ' · ' + TYPE_ICON[type] + ' ' + TYPE_NAME[type] + '</span></div>' +
      '<button class="icon-btn" data-a="rem-open" aria-label="Rappels et widgets">🔔' + (remLeft ? '<span class="badge">' + remLeft + '</span>' : '') + '</button>' +
      '<button class="icon-btn ' + (needBackup ? 'warn' : '') + '" data-a="export" aria-label="Sauvegarder">💾</button></div>';
    const left = Math.max(0, r0(tg.kcal - eaten.kcal));
    h += '<div class="headline">' + (left > 0 ? 'Encore <span class="or">' + left.toLocaleString('fr-BE') + ' kcal</span><br>pour ta journée' : 'Journée <span class="or">bouclée</span><br>bravo ✓') + '</div>';
    h += '<main>';
    h += '<div class="searchrow"><button class="searchpill" data-a="gosearch">🔍 <span>Rechercher un produit…</span></button><button class="filterbtn" data-a="day-open" aria-label="Réglages du jour"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg></button></div>';

    // Cartes jours (semaine du dimanche au samedi, aujourd'hui en noir)
    h += '<div class="daycards">' + [0, 1, 2, 3, 4, 5, 6].map(i => {
      const d = addDays(state.week.start, i); const k = WEEKDAY_KEYS[parseDate(d).getDay()];
      const t = (i < DAY_KEYS.length ? state.week.dayTypes[DAY_KEYS[i]] : state.week.dayTypes[k]) || 'repos';
      return '<button class="daycard ' + (d === date ? 'today' : '') + '" data-a="goday" data-i="' + i + '"><b>' + (WD_NAMES[k] || '').slice(0, 3) + '</b><span class="n">' + parseDate(d).getDate() + '</span><span class="e">' + (TYPE_ICON[t] || '') + '</span></button>';
    }).join('') + '</div>';

    h += versionBanner() + activeSessionBanner();
    if (state.profile.mode === 'maintien') h += '<div class="banner info"><span style="font-size:22px">⚖️</span><div class="grow"><b>Pause maintien</b><span class="small">2 050 kcal par jour</span></div><button class="btn sm" data-a="mode" data-m="seche">Reprendre</button></div>';
    if (state.profile.mode === 'reverse') h += '<div class="banner info"><span style="font-size:22px">📈</span><div class="grow"><b>Sortie de sèche</b><span class="small">Semaine ' + tg.revWeek + ' · ' + tg.kcal + ' kcal aujourd\'hui</span></div></div>';

    // Ticket orange : prochain repas + compte à rebours
    h += nextMealTicket(date, sch, pd, rec, now);

    // Carte stats noire : anneau citron vert + macros + eau
    h += '<div class="statsb"><div class="s-row">' + ring(eaten.kcal, tg.kcal, '/ ' + tg.kcal + ' kcal', 'var(--lime)') + '<div class="side">' +
      '<div><span><i style="background:var(--p)"></i>Protéines</span><b>' + r0(eaten.p) + ' / ' + r0(tg.p) + ' g</b></div>' +
      '<div><span><i style="background:var(--c)"></i>Glucides</span><b>' + r0(eaten.c) + ' / ' + r0(tg.c) + ' g</b></div>' +
      '<div><span><i style="background:var(--f)"></i>Lipides</span><b>' + r0(eaten.f) + ' / ' + r0(tg.f) + ' g</b></div></div></div>' +
      '<div class="wlab"><span>💧 Eau (hors repas)</span><span><b>' + r0(rec.water) + '</b> / ' + r0(state.sched.waterGoal) + ' ml</span></div>' +
      '<div class="wbar"><i style="width:' + Math.min(100, rec.water / (state.sched.waterGoal || 1) * 100) + '%"></i></div>' +
      '<div class="row"><button class="btn lime sm grow" data-a="water" data-ml="250">+250 ml</button><button class="btn lime sm grow" data-a="water" data-ml="500">+500 ml</button><button class="btn sm" data-a="water" data-ml="-250" aria-label="Retirer 250 ml">−</button></div>' +
      '<div class="row mt" style="justify-content:space-between"><button class="link-btn" data-a="extra-open">＋ Extra / hors plan' + (rec.extras.length ? ' (' + rec.extras.length + ')' : '') + '</button><button class="link-btn" data-a="widget-sync">↻ Widget</button></div></div>';

    if (souple) h += weekendCard(tg, eaten);
    h += checkinRow(date);
    h += recoCards(date, 1);

    // Ma journée : réveil (1 ligne)
    h += '<div class="group mt2"><div class="cell"><span style="font-size:22px">☀️</span><button class="grow slim-row" style="text-align:left" data-a="day-open"><div class="grow"><div class="t">Réveil ' + hm(wake) + '</div><div class="s">' + TYPE_ICON[type] + ' ' + TYPE_NAME[type] + (type === 'muscu' ? ' · séance ' + (rec.sportMode === 'midi' ? 'le midi' : 'en fin de journée') : '') + ' ›</div></div></button><button class="btn sm tint" data-a="wakenow">Levé</button></div></div>';
    sch.warnings.forEach(w => { h += '<div class="banner warn"><span>⏰</span><div class="grow small">' + esc(w) + '</div></div>'; });

    // Puces de filtre (avec compteurs) + timeline : les étapes passées sont repliées
    const F = state.ui.tlf || 'all';
    const kindOf = it => it.kind === 'meal' ? 'meal' : it.kind === 'water' ? 'water' : (it.kind === 'sport' || it.kind === 'walk' || it.kind === 'vacuum') ? 'sport' : 'other';
    const cnt = k => sch.items.filter(it => k === 'all' || kindOf(it) === k).length;
    h += '<div class="sec-title"><b>Ma journée</b><span>' + hm(sch.times.wake) + ' → ' + hm(sch.times.bed) + '</span></div>';
    h += '<div class="chips" style="margin-bottom:10px">' + [['all', 'Tout'], ['meal', 'Repas'], ['water', 'Eau'], ['sport', 'Sport'], ['other', 'Rappels']].filter(c => c[0] === 'all' || cnt(c[0])).map(c => '<button class="chip ' + (F === c[0] ? 'on' : '') + '" data-a="tlf" data-f="' + c[0] + '">' + c[1] + '<span class="cnt">' + cnt(c[0]) + '</span></button>').join('') + '</div><div class="group tl">';
    const nextIdx = sch.items.findIndex(it => (it.end || it.t) >= now);
    const isPast = (it, i) => (it.end || it.t) < now && i !== nextIdx;
    const shown = (it) => F === 'all' || kindOf(it) === F;
    const nPast = sch.items.filter((it, i) => isPast(it, i) && shown(it)).length;
    const showPast = !!state.ui._showPast;
    if (nPast && !showPast) h += '<button class="past-toggle" data-a="showpast">✓ ' + nPast + ' étape' + (nPast > 1 ? 's' : '') + ' passée' + (nPast > 1 ? 's' : '') + ' · afficher</button>';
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
          title = '<a data-a="mealsheet" data-date="' + date + '" data-slot="' + it.slot + '">' + esc(it.title) + ' · ' + esc(meal.tpl.n) + '</a>';
          sub = (meal.estimated ? '≈ ' : '') + r0(meal.mac.kcal) + ' kcal · P ' + r0(meal.mac.p) + ' g';
          right = '<button class="check ' + (done ? 'on' : '') + '" data-a="eat" data-date="' + date + '" data-slot="' + it.slot + '" aria-label="Mangé"></button>';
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
    h += '</div>';
    return h + '</main>';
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
      '<div class="t-title">' + esc(meal ? meal.tpl.n : next.title) + '</div>' +
      '<div class="t-sub">' + esc(next.title) + (meal ? ' · ' + (meal.estimated ? '≈ ' : '') + r0(meal.mac.kcal) + ' kcal · P ' + r0(meal.mac.p) + ' g' : '') + '</div>' +
      '<div class="t-cut"></div><div class="t-bot"><div class="t-count"><b data-until="' + at.getTime() + '">' + (late ? 'maintenant' : untilTxt(at.getTime() - Date.now())) + '</b><span>' + (late ? 'c\'est l\'heure' : 'avant le repas') + '</span></div>' +
      (meal ? '<button class="check ' + (rec.eaten[next.slot] ? 'on' : '') + '" data-a="eat" data-date="' + date + '" data-slot="' + next.slot + '" aria-label="Mangé"></button>' : '') +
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
    openSheet('<button class="icon-btn sheet-close" data-a="close">✕</button><h2>Ma journée</h2>' +
      '<div class="group"><div class="cell"><span class="grow">Heure de réveil</span><input type="time" style="max-width:130px" value="' + hm(wake).replace('h', ':') + '" data-c="wake"></div>' +
      '<div class="cell"><span class="grow small muted">La journée (repas, eau, coucher) se recale sur cette heure.</span><button class="btn sm tint" data-a="wakenow">Levé maintenant</button></div></div>' +
      '<div class="sec-title">Type de journée</div><div class="seg">' + ['repos', 'muscu', 'marche', 'marche2'].map(t => '<button class="' + (type === t ? 'on' : '') + '" data-a="dtype-date" data-date="' + date + '" data-t="' + t + '">' + TYPE_ICON[t] + ' ' + TYPE_NAME[t].split(' ')[0] + '</button>').join('') + '</div>' +
      (type === 'muscu' ? '<div class="sec-title">Séance</div><div class="seg"><button class="' + (rec.sportMode !== 'midi' ? 'on' : '') + '" data-a="sportmode" data-m="soir">Fin de journée</button><button class="' + (rec.sportMode === 'midi' ? 'on' : '') + '" data-a="sportmode" data-m="midi">Le midi</button></div>' : '') +
      '<button class="btn block mt2" data-a="close">OK</button>', 'day');
  }
  NAMED_SHEETS.day = openDaySheet;
  function weekendCard(tg, eaten) {
    const left = Math.max(0, tg.p - eaten.p);
    return '<div class="card"><div class="kicker">Week-end souple</div>' +
      '<div class="stat3"><div><b>' + tg.p + ' g</b><span>protéines</span></div><div><b>' + (tg.kcal - 100) + '–' + (tg.kcal + 100) + '</b><span>kcal</span></div><div><b>' + r0(left) + ' g</b><span>prot. restantes</span></div></div>' +
      '<details class="more"><summary>3 repères</summary><ul class="small" style="margin:6px 0 0;padding-left:18px;line-height:1.55">' +
      '<li>Une vraie source de protéines à chaque repas : œufs, poulet, poisson, fromage blanc ou skyr sans lactose.</li>' +
      '<li>Assiette : moitié légumes, un quart protéines, un poing de féculents.</li>' +
      '<li>Un seul extra plaisir sur le week-end, sans jeûne pour compenser. On reprend dimanche soir.</li></ul></details></div>';
  }
  function checkinRow(date) {
    const L = state.log[date] || {};
    const filled = L.w > 0 && L.energy && L.sleepH && L.digestion;
    if (filled) return '<button class="card slim-row" style="width:100%;text-align:left;border:0;font:inherit;color:inherit" data-a="checkin-open"><span style="font-size:22px">⚖️</span><div class="grow"><div class="t">' + fmtN(L.w, 1) + ' kg · énergie ' + L.energy + '/5</div><div class="s">Sommeil ' + fmtN(L.sleepH, 1) + ' h · digestion ' + L.digestion + '/5 ✓</div></div><span class="chev">›</span></button>';
    const n = [L.w > 0, L.energy, L.sleepH, L.digestion].filter(Boolean).length;
    return '<button class="card slim-row" style="width:100%;text-align:left;border:0;font:inherit;color:inherit" data-a="checkin-open"><span style="font-size:22px">⚖️</span><div class="grow"><div class="t">Suivi du jour</div><div class="s">' + (n ? n + ' / 4 · à compléter' : 'Poids à jeun, énergie, sommeil, digestion · 10 s') + '</div></div><span class="btn sm">Remplir</span></button>';
  }
  function openCheckin() {
    const date = todayISO(); const L = state.log[date] || {};
    const last = Object.keys(state.log).filter(d => d < date && state.log[d].w > 0).sort().pop();
    const w = L.w > 0 ? L.w : (last ? state.log[last].w : state.profile.weightKg);
    const rate = (key, val, labels) => '<div class="rate">' + [1, 2, 3, 4, 5].map(n => '<button class="' + (val === n ? 'on' : '') + '" data-a="log" data-k="' + key + '" data-v="' + n + '">' + n + '</button>').join('') + '</div>' + (labels ? '<div class="rate-lab" style="margin-top:4px"><span>' + labels[0] + '</span><span>' + labels[1] + '</span></div>' : '');
    openSheet('<button class="icon-btn sheet-close" data-a="close">✕</button><h2>Suivi du jour</h2>' +
      '<div class="rate-lab"><span>Poids à jeun</span><span>' + (L.w > 0 ? '✓ enregistré' : '') + '</span></div>' +
      '<div class="big-stepper"><button data-a="wstep" data-d="-0.1">−</button><input type="number" inputmode="decimal" step="0.1" value="' + fmtN(w, 1).replace(',', '.') + '" data-c="weight"><button data-a="wstep" data-d="0.1">+</button></div>' +
      '<div class="center"><button class="btn sm ' + (L.w > 0 ? 'gray' : '') + '" data-a="wsave">' + (L.w > 0 ? 'Poids enregistré ✓' : 'Enregistrer ' + fmtN(w, 1) + ' kg') + '</button></div>' +
      '<div class="rate-lab"><span>Énergie</span></div>' + rate('energy', L.energy, ['vidé', 'en forme']) +
      '<div class="rate-lab"><span>Sommeil (heures)</span></div><div class="rate">' + [6, 6.5, 7, 7.5, 8, 8.5].map(n => '<button class="' + (L.sleepH === n ? 'on' : '') + '" data-a="log" data-k="sleepH" data-v="' + n + '">' + fmtN(n, 1) + '</button>').join('') + '</div>' +
      '<div class="rate-lab"><span>Qualité du sommeil</span></div>' + rate('sleepQ', L.sleepQ, ['mauvaise', 'excellente']) +
      '<div class="rate-lab"><span>Digestion</span></div>' + rate('digestion', L.digestion, ['lourde', 'parfaite']) +
      '<button class="btn block mt2" data-a="close">Terminé</button>', 'checkin');
  }
  NAMED_SHEETS.checkin = openCheckin;
  function recoCards(date, max) {
    let list = progressRecos(state, date).filter(r => !(state.recoDismiss[r.id] && daysBetween(state.recoDismiss[r.id], date) < 7));
    if (max) list = list.slice(0, max);
    return list.map(r => '<div class="reco ' + (r.tone || '') + '"><b>' + esc(r.title) + '</b><div class="small">' + esc(r.text) + '</div>' +
      (r.actions.length ? '<div class="row wrap">' + r.actions.map(a => '<button class="btn sm ' + (a.primary ? '' : 'tint') + '" data-a="reco-act" data-act="' + esc(a.act) + '" data-id="' + r.id + '">' + esc(a.label) + '</button>').join('') + '<button class="btn sm gray" data-a="reco-dismiss" data-id="' + r.id + '">Plus tard</button></div>' : '') + '</div>').join('');
  }
  function activeSessionBanner() {
    if (!state.sport.active) return '';
    return '<div class="banner info"><span style="font-size:22px">🏋️</span><div class="grow"><b>Séance en cours</b><span class="small" data-since="' + state.sport.active.start + '"></span></div><button class="btn sm" data-a="session-open">Reprendre</button></div>';
  }
  function backupBanner() {
    if (daysSince(state.lastBackup) <= 7) return '';
    const when = state.lastBackup ? 'il y a ' + Math.floor(daysSince(state.lastBackup)) + ' jours' : 'jamais';
    return '<div class="banner warn"><span style="font-size:22px">💾</span><div class="grow"><b>Sauvegarde conseillée</b><span class="small">Dernière : ' + when + '.</span></div><button class="btn sm" data-a="export">Exporter</button></div>';
  }

  /* ---------- Extras hors plan ---------- */
  function openExtra(prefill) {
    const date = todayISO(); const rec = dayRec(date);
    const p = prefill || {};
    let h = '<button class="icon-btn sheet-close" data-a="close">✕</button><h2>Extra / hors plan</h2><div class="small muted">Ce que tu as mangé en plus du plan. Tes barres du jour se mettent à jour.</div>' +
      '<div class="grid2 mt"><label class="f"><span>Quoi ?</span><input type="text" id="x-name" value="' + esc(p.name || '') + '" placeholder="ex. barre, pizza…"></label><label class="f"><span>Calories</span><input type="number" inputmode="numeric" id="x-kcal" value="' + (p.kcal || '') + '"></label>' +
      '<label class="f"><span>Protéines (g)</span><input type="number" inputmode="decimal" id="x-p" value="' + (p.p || '') + '"></label><label class="f"><span>Glucides (g)</span><input type="number" inputmode="decimal" id="x-c" value="' + (p.c || '') + '"></label></div>' +
      '<button class="btn block" data-a="extra-add">Ajouter</button>' +
      '<div class="row mt"><button class="btn tint grow" data-a="scan-open" data-for="extra">▦ Scanner</button><button class="btn tint grow" data-a="extra-cat">🏷️ Depuis le catalogue</button></div>';
    if (rec.extras.length) {
      const tot = rec.extras.reduce((s, x) => s + (x.kcal || 0), 0);
      h += '<div class="sec-title">Aujourd\'hui · ' + r0(tot) + ' kcal</div><div class="group">' + rec.extras.map((x, i) => '<div class="cell"><div class="grow"><div class="t">' + esc(x.name || 'Extra') + '</div><div class="s">' + r0(x.kcal) + ' kcal · P ' + r0(x.p || 0) + ' g</div></div><button class="icon-btn" data-a="extra-del" data-i="' + i + '">🗑</button></div>').join('') + '</div>';
      h += extraAdvice(date, tot);
    }
    openSheet(h);
  }
  function extraAdvice(date, tot) {
    const rec = dayRec(date); const pd = planDayFor(date);
    const remaining = pd ? pd.meals.filter(m => !rec.eaten[m.slot]) : [];
    if (!remaining.length) return '<div class="tip small">Plus de repas prévus aujourd\'hui : reprends simplement le plan demain, sans compenser par un jeûne.</div>';
    const trim = Math.min(r0(tot), 400);
    if (rec.trim) return '<div class="tip small">✓ Tes repas restants ont été allégés d\'environ ' + rec.trim + ' kcal (moins de féculents, mêmes protéines).</div><button class="btn gray block" data-a="trim" data-v="0">Annuler l\'ajustement</button>';
    return '<div class="tip small">Pour équilibrer : je peux retirer ~' + trim + ' kcal de féculents à tes repas restants (' + remaining.map(m => SLOT_NAMES[m.slot].toLowerCase()).join(', ') + '), en gardant tes protéines.</div><button class="btn block" data-a="trim" data-v="' + trim + '">Ajuster mes repas restants</button>';
  }

  /* ---------------------------------------------------------------------
   * ONGLET REPAS
   * --------------------------------------------------------------------- */
  function currentDayKey() {
    if (state.ui.day && DAY_KEYS.indexOf(state.ui.day) >= 0) return state.ui.day;
    const i = daysBetween(state.week.start, todayISO());
    return i >= 0 && i < DAY_KEYS.length ? DAY_KEYS[i] : 'dim';
  }
  function weekBanner() {
    const next = upcomingSunday(todayISO());
    if (daysBetween(state.week.start, next) >= 7) return '<div class="banner info"><span style="font-size:22px">📅</span><div class="grow"><b>Semaine terminée</b><span class="small">Prépare la semaine du ' + esc(fmtDayDate(next)) + '.</span></div><button class="btn sm" data-a="newweek">Préparer</button></div>';
    return '';
  }
  function modeLabel() { const pf = state.profile; return pf.mode === 'maintien' ? 'pause maintien' : pf.mode === 'reverse' ? 'sortie de sèche' : 'Phase ' + (pf.phase === 2 ? 2 : 1); }
  function viewRepas() {
    const key = currentDayKey(); const today = todayISO();
    const day = plan.days.find(d => d.key === key);
    let h = header('Repas', 'Semaine du ' + esc(fmtDayDate(state.week.start)) + ' · ' + modeLabel());
    h += '<main>' + weekBanner();
    h += '<div class="days">' + plan.days.map(d => '<button class="day ' + (d.key === key ? 'on ' : '') + (d.date === today ? 'today' : '') + '" data-a="day" data-k="' + d.key + '"><b>' + DAY_SHORT[d.key] + '</b><span class="n">' + parseDate(d.date).getDate() + '</span><span class="e">' + (TYPE_ICON[state.week.dayTypes[d.key]] || TYPE_ICON[d.type]) + '</span></button>').join('') + '</div>';
    const t = day.targets, st = day.slotTargets, m = day.mac;
    h += '<div class="card"><h2>' + DAY_NAMES[key] + ' ' + esc(fmtDayDate(day.date)) + '</h2>' +
      '<div class="seg mt">' + ['repos', 'muscu', 'marche', 'marche2'].map(ty => '<button class="' + ((state.week.dayTypes[key] || day.type) === ty ? 'on' : '') + '" data-a="dtype" data-k="' + key + '" data-t="' + ty + '">' + TYPE_ICON[ty] + '</button>').join('') + '</div>' +
      pbar('k', 'Calories prévues', m.kcal, st.kcal, 'kcal') +
      '<div class="macro-line">Protéines <b>' + r0(m.p) + '</b>/' + r0(st.p) + ' g · Glucides <b>' + r0(m.c) + '</b> g · Lipides <b>' + r0(m.f) + '</b> g</div>';
    if (day.partial) h += '<div class="xs muted mt">' + (key === 'dim' ? 'Dimanche : seul le dîner fait partie de ta semaine.' : 'Vendredi : petit-déjeuner et déjeuner, puis week-end souple.') + '</div>';
    h += '</div>';
    if (state.week.force && Object.keys(state.week.force).length) {
      h += '<div class="banner info"><span style="font-size:22px">🥡</span><div class="grow small"><b>Restes à finir</b>' + Object.keys(state.week.force).map(k => DAY_NAMES[k] + ' soir : ' + Object.keys(state.week.force[k]).map(id => esc(getProduct(id, state).n) + ' ' + state.week.force[k][id] + ' g').join(', ')).join(' · ') + '</div><button class="btn sm gray" data-a="force-clear">Retirer</button></div>';
    }
    day.meals.forEach(meal => { h += mealCard(meal, day); });
    h += '<button class="btn tint block" data-a="leftovers">🥡 Finir mes restes</button>';
    return h + '</main>';
  }
  function itemCell(it) {
    const pr = it.pr;
    if (it.role === 'S') return '<div class="cell"><span class="q small">' + esc(it.txt) + '</span><span class="n">' + esc(pr.n) + (it.opt ? ' <span class="why">facultatif</span>' : '') + '</span></div>';
    const why = [];
    if (it.label) why.push(esc(it.label));
    if (it.forced) why.push('🥡 reste à finir');
    if (it.replaced) {
      const o = getProduct(it.replaced, state);
      const auto = plan.autoSubs[it.replaced] && plan.autoSubs[it.replaced].id === it.id && !state.week.subs[it.replaced];
      why.push((auto ? 'meilleur choix à la place de : ' : 'remplace : ') + esc(o.n));
    }
    return '<button class="cell tap" data-a="prod" data-id="' + it.id + '" data-g="' + (it.g || 0) + '">' + thumb(it.id) + '<span class="n">' + esc(pr.n) + (why.length ? '<span class="why">' + why.join(' · ') + '</span>' : '') + '</span><span class="q small">' + esc(fmtQty(pr, it.g)) + '</span></button>';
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
  function mealSteps(meal, mode) {
    const tpl = meal.tpl; const portion = Object.fromEntries(meal.items.map(i => [i.id, i.g || 0]));
    if (mode === 'reheat') return fillSteps(tpl.reheat || [tpl.leftover || 'Réchauffe jusqu\'à ce que ce soit brûlant au centre.'], portion, portion, state);
    if (meal.slot === 'din') return fillSteps(tpl.steps, meal.cookTotals || portion, portion, state, { part: partText(meal) });
    return fillSteps(tpl.steps, portion, portion, state);
  }
  function stepsHTML(steps) {
    let n = 0;
    return '<div class="steps2">' + steps.map(s => s.indexOf('## ') === 0 ? '<div class="st-h">' + esc(s.slice(3)) + '</div>' :
      '<div class="st"><b>' + (++n) + '</b><span>' + esc(s) + '</span></div>').join('') + '</div>';
  }
  function countSteps(steps) { return steps.filter(s => s.indexOf('## ') !== 0).length; }
  function mealCard(meal, day) {
    const tpl = meal.tpl, m = meal.mac;
    const rec = state.days[day.date]; const eaten = rec && rec.eaten && rec.eaten[meal.slot];
    let h = '<div class="card meal"><div class="meal-head"><div class="grow"><div class="slot">' + SLOT_NAMES[meal.slot] + '</div><div class="title">' + esc(tpl.n) + '</div>' +
      '<div class="mline">' + (meal.estimated ? '≈ ' : '') + r0(m.kcal) + ' kcal · P ' + r0(m.p) + ' · G ' + r0(m.c) + ' · L ' + r0(m.f) + (tpl.time && meal.slot !== 'dej' ? ' · ⏱ ' + esc(tpl.time) : '') + '</div></div>' +
      '<button class="check ' + (eaten ? 'on' : '') + '" data-a="eat" data-date="' + day.date + '" data-slot="' + meal.slot + '" aria-label="Mangé"></button></div>';
    if (meal.slot === 'din' && meal.nextLunch) h += '<span class="tag cook">🍳 2 portions : la 2e = déjeuner de ' + DAY_NAMES[meal.nextLunch.day].toLowerCase() + '</span>';
    if (meal.slot === 'dej') h += '<span class="tag box">📦 Restes du dîner d\'hier</span>';
    h += '<div class="ing">' + meal.items.map(it => itemCell(it)).join('') + '</div>';
    if (meal.slot === 'din') {
      h += '<div class="row mt"><button class="btn grow" data-a="cook-open" data-date="' + day.date + '">👨‍🍳 Mode cuisine</button><button class="btn tint" data-a="swap-open" data-k="' + day.key + '">⇄ Échanger</button></div>';
      const steps = mealSteps(meal, 'cook');
      h += '<details class="steps-d"><summary>Recette pas à pas · ' + countSteps(steps) + ' étapes (' + (meal.nextLunch ? '2 portions' : '1 portion') + ')</summary>' + stepsHTML(steps) + '</details>';
      if (tpl.tip || (day.idx >= 2 && meal.items.some(i => i.pr.cold))) h += '<details class="more"><summary>Astuce</summary>' + (tpl.tip ? '<div class="tip">💡 ' + esc(tpl.tip) + '</div>' : '') + (day.idx >= 2 && meal.items.some(i => i.pr.cold) ? '<div class="tip">🧊 Frais acheté dimanche : vérifie la date.</div>' : '') + '</details>';
    } else if (meal.slot === 'dej') {
      h += '<button class="btn tint block" data-a="cook-open" data-date="' + day.date + '" data-slot="dej">🔥 Réchauffer pas à pas</button>';
      h += '<details class="steps-d"><summary>Réchauffage sur la taque</summary>' + stepsHTML(mealSteps(meal, 'reheat')) + '</details>';
    } else {
      const steps = mealSteps(meal, 'cook');
      if (meal.slot === 'pdj') h += '<button class="btn tint block" data-a="cook-open" data-date="' + day.date + '" data-slot="pdj">👨‍🍳 Mode cuisine</button>';
      h += '<details class="steps-d"><summary>Préparation · ' + countSteps(steps) + ' étapes</summary>' + stepsHTML(steps) + '</details>';
    }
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
    openSheet('<button class="icon-btn sheet-close" data-a="close">✕</button>' + mealCard(meal, pd).replace('class="card meal"', 'class="meal"'));
  }
  /* ---------- Échange de repas ---------- */
  function openSwap(key) {
    const idx = DAY_KEYS.indexOf(key); const cur = state.week.dinners[idx];
    let h = '<h2>Échanger le dîner de ' + DAY_NAMES[key].toLowerCase() + '</h2><div class="small muted">Le déjeuner du lendemain (les restes) suit automatiquement. La liste de courses se recalcule.</div>';
    h += '<div class="sec-title">Avec un autre jour de la semaine</div><div class="group">' + state.week.dinners.map((id, i) => i === idx ? '' : '<button class="cell tap" data-a="swap-do" data-k="' + key + '" data-j="' + i + '"><div class="grow"><div class="t">' + DAY_NAMES[DAY_KEYS[i]] + '</div><div class="s">' + esc(DINNERS.find(d => d.id === id).n) + '</div></div><span class="chev">⇄</span></button>').join('') + '</div>';
    const others = DINNERS.filter(d => state.week.dinners.indexOf(d.id) < 0);
    h += '<div class="sec-title">Par une autre recette</div><div class="group">' + others.map(d => '<button class="cell tap" data-a="swap-tpl" data-k="' + key + '" data-id="' + d.id + '"><div class="grow"><div class="t">' + esc(d.n) + '</div><div class="s">⏱ ' + esc(d.time) + '</div></div><span class="chev">›</span></button>').join('') + '</div>';
    h += '<button class="btn gray block" data-a="close">Annuler</button>';
    openSheet(h);
  }
  function swapWarnings() {
    const seq = state.week.dinners;
    return dinnersValid(seq) ? '' : 'Variété ou fraîcheur moins optimale cette semaine : vérifie les dates.';
  }
  /* ---------- Finir mes restes ---------- */
  function openLeftovers() {
    const sel = state.ui._left || (state.ui._left = { day: guessLeftDay(), items: {} });
    const inv = Object.keys(state.inventory).filter(id => state.inventory[id].g > 0 && CAT_INDEX[id] && !CAT_INDEX[id].stock);
    const common = ['poulet-filet', 'poulet-aig', 'poulet-cuisse', 'dinde', 'colin-s', 'pdt', 'courgette', 'poivron', 'brocoli-f', 'carotte', 'fb-sl', 'skyr-sl', 'oeufs6', 'tofu', 'epinard-s', 'hv-s'];
    const ids = Array.from(new Set(inv.concat(common))).filter(id => isAllowedId(id));
    let h = '<button class="icon-btn sheet-close" data-a="close">✕</button><h2>🥡 Finir mes restes</h2><div class="small muted">Coche ce qu\'il te reste au frigo. L\'app choisit le dîner qui les utilise et ajuste les quantités (dîner + déjeuner du lendemain).</div>' +
      '<label class="f mt"><span>Pour le dîner de</span><select id="left-day">' + DAY_KEYS.slice(0, 5).map(k => '<option value="' + k + '" ' + (sel.day === k ? 'selected' : '') + '>' + DAY_NAMES[k] + '</option>').join('') + '</select></label>' +
      '<div class="group">' + ids.map(id => {
        const pr = getProduct(id, state); const on = sel.items[id] != null;
        const def = state.inventory[id] ? r0(state.inventory[id].g) : (pr.unit ? pr.unit * 2 : 200);
        return '<div class="cell"><button class="check ' + (on ? 'on' : '') + '" data-a="left-toggle" data-id="' + id + '" data-def="' + def + '"></button>' + thumb(id) + '<div class="grow"><div class="t small">' + esc(pr.n) + '</div>' + (state.inventory[id] ? '<div class="s">en stock : ' + r0(state.inventory[id].g) + ' g</div>' : '') + '</div>' +
          (on ? '<input type="number" inputmode="numeric" style="max-width:90px" value="' + sel.items[id] + '" data-c="left-g" data-id="' + id + '"><span class="small muted">g</span>' : '') + '</div>';
      }).join('') + '</div>';
    const picks = Object.keys(sel.items);
    if (picks.length) {
      const ranked = rankDinnersForLeftovers(picks);
      h += '<div class="sec-title">Dîners proposés</div>' + ranked.slice(0, 3).map(r => '<div class="card"><div class="b600">' + esc(r.tpl.n) + '</div><div class="small muted">Utilise : ' + (r.used.length ? r.used.map(id => esc(getProduct(id, state).n)).join(', ') : 'aucun de tes restes directement') + '</div><button class="btn sm mt" data-a="left-apply" data-id="' + r.tpl.id + '">Choisir</button></div>').join('');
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
  function spName() { return { aucune: 'pas de carte', gratuite: 'formule gratuite', familles: 'Familles' }[state.profile.superplus] || ''; }
  function viewCourses() {
    const v = state.ui.coursesView;
    let h = header('Courses', 'Delhaize · SuperPlus ' + spName(), '<button class="icon-btn" data-a="scan-open" aria-label="Scanner">▦</button>');
    h += '<main><div class="seg" style="margin:6px 0 4px">' + [['liste', 'Semaine'], ['mois', 'Mois'], ['stock', 'Stock'], ['catalogue', 'Catalogue']].map(x => '<button class="' + (v === x[0] ? 'on' : '') + '" data-a="cview" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
    h += v === 'catalogue' ? viewCatalogue() : v === 'stock' ? viewStock() : v === 'mois' ? viewMois() : viewListe();
    return h + '</main>';
  }
  function viewListe() {
    const sl = shoppingList(state, plan);
    const T = sl.totals, store = state.ui.storeMode;
    let h = '<div class="card"><div class="row"><div class="grow"><div class="kicker">À payer cette semaine</div><div class="hero-k">' + euro(T.net) + '</div></div>' +
      '<button class="btn sm ' + (store ? '' : 'tint') + '" data-a="storemode">🛒 ' + (store ? 'Magasin : ON' : 'Mode magasin') + '</button></div>' +
      '<div class="macro-line">Frais ' + euro(T.fresh) + ' · Stock ' + euro(T.stock) + ' · <span style="color:var(--ok)">SuperPlus −' + euro(T.discount) + '</span></div>' +
      '<details class="more"><summary>Détails et options</summary><div class="xs muted">Ce que tu manges réellement cette semaine : ≈ ' + euro(T.consumed) + '. ' + (T.estimatedCount ? T.estimatedCount + ' prix estimés (≈) : touche un prix pour le corriger. ' : '') + 'Promos du ' + esc(fmtDayDate(CATALOGUE_DATE)) + ' non déduites.</div>' +
      '<div class="row mt"><label class="row grow small"><span class="toggle"><input type="checkbox" data-a="hidechecked" ' + (state.ui.hideChecked ? 'checked' : '') + '><span></span></span>Masquer le coché</label><button class="link-btn" data-a="uncheckall">Tout décocher</button></div></details></div>';
    const fresh = sl.lines.filter(l => !l.stock && !l.covered), stock = sl.lines.filter(l => l.stock && !l.covered), covered = sl.lines.filter(l => l.covered);
    const wrap = store ? ' store' : '';
    state.aisleOrder.forEach(rid => {
      let lines = fresh.filter(l => l.rayon === rid);
      if (!lines.length) return;
      const all = lines.length;
      if (state.ui.hideChecked) lines = lines.filter(l => !l.checked);
      const rn = RAYONS.find(r => r.id === rid).n;
      const sub = lines.reduce((s, l) => s + l.cost - l.discount, 0);
      h += '<div class="sec-title"><span>' + (RAYON_EMOJI[rid] || '') + ' ' + esc(rn) + '</span><span>' + (lines.length ? euro(sub) : '✓ ' + all) + '</span></div>';
      if (lines.length) h += '<div class="group' + wrap + '">' + lines.map(l => itemRow(l, false)).join('') + '</div>';
    });
    if (stock.length) {
      h += '<div class="sec-title"><span>🫙 Stock de base</span><span>' + euro(T.stock) + '</span></div>';
      const order = state.aisleOrder;
      const sorted = stock.slice().sort((a, b) => (a.have - b.have) || (order.indexOf(a.rayon) - order.indexOf(b.rayon)));
      const vis = state.ui.hideChecked ? sorted.filter(l => !l.checked || l.have) : sorted;
      h += '<div class="group' + wrap + '">' + vis.map(l => itemRow(l, true)).join('') + '</div>';
    }
    if (covered.length) {
      h += '<details class="mt2"><summary>✓ Déjà chez toi (' + covered.length + ')</summary><div class="group">' + covered.map(l => '<div class="cell">' + thumb(l.id) + '<div class="grow"><div class="t small">' + esc(l.pr.n) + '</div><div class="s">besoin ' + l.needAll + ' g · en stock ' + l.invG + ' g</div></div></div>').join('') + '</div></details>';
    }
    if (T.checkedItems) h += '<button class="btn block mt2" data-a="shop-done">✓ Courses terminées : ranger ' + T.checkedItems + ' article' + (T.checkedItems > 1 ? 's' : '') + ' dans mon stock</button>';
    const pct = T.items ? T.checkedItems / T.items * 100 : 0;
    h += '<div class="totalbar"><div><span class="muted xs">Panier · ' + T.checkedItems + '/' + T.items + ' articles</span><br><b>' + euro(T.cart) + '</b></div><div class="right"><span class="muted xs">Reste à prendre</span><br><b>' + euro(T.remaining) + '</b></div><div class="cart-bar"><i style="width:' + pct + '%"></i></div></div>';
    return '<div class="has-totalbar">' + h + '</div>';
  }
  function itemRow(l, isStock) {
    const pr = l.pr; const net = l.cost - l.discount; const store = state.ui.storeMode;
    let sub = l.packs + ' × ' + esc(pr.u);
    if (l.needG > 0) sub += ' · besoin ' + (pr.g === 'oeufs' ? Math.round(l.needG / pr.unit) + ' œufs' : pr.g === 'lait' ? l.needG + ' ml' : l.needG + ' g');
    if (l.invG > 0) sub += ' (déjà ' + l.invG + ' g)';
    const tags = [];
    if (l.rate) tags.push('<span class="sp">−10 %</span>');
    if (pr.promo) tags.push('<span class="pr">' + esc(pr.promo) + '</span>');
    if (l.freezeTip) tags.push('<span class="pr">à cuisiner ' + esc(DAY_NAMES[l.lastCookDay].toLowerCase()) + ' au plus tard</span>');
    let side = '<button class="price-btn" data-a="editprice" data-id="' + l.id + '">' + (pr.st === 'e' ? '≈ ' : '') + euro(net) + '</button>';
    if (isStock) side += '<button class="mini ' + (l.have ? 'on' : '') + '" data-a="have" data-id="' + l.id + '">' + (l.have ? '✓ J\'en ai' : 'J\'en ai') + '</button>';
    if (!l.have && store) side += '<button class="mini" data-a="rupture" data-id="' + l.id + '">Rupture ?</button>';
    side += extLink(l.id);
    return '<div class="item' + (l.checked ? ' checked' : '') + (l.have ? ' have-on' : '') + '" data-a="check" data-id="' + l.id + '"><span class="box"></span>' +
      '<button data-a="prod" data-id="' + l.id + '" aria-label="Fiche produit">' + thumb(l.id) + '</button>' +
      '<div class="main"><div class="name">' + (RECO[l.id] ? '<span class="star" title="' + esc(RECO[l.id].why) + '">★</span>' : '') + esc(pr.n) + '</div><div class="sub">' + sub + '</div>' + (tags.length ? '<div class="meta">' + tags.join(' · ') + '</div>' : '') + '</div><div class="side">' + side + '</div></div>';
  }
  /* ---------- Mois complet ---------- */
  function amountTxt(pr, g) {
    g = Math.round(g);
    if (pr.g === 'oeufs') return Math.round(g / pr.unit) + ' œufs';
    if (pr.g === 'lait') return g >= 1000 ? fmtN(g / 1000, 1) + ' L' : g + ' ml';
    if (pr.unit && pr.unitLabel) return Math.round(g / pr.unit) + ' ' + pr.unitLabel + (g / pr.unit >= 1.5 ? 's' : '') + ' (' + (g >= 1000 ? fmtN(g / 1000, 1) + ' kg' : g + ' g') + ')';
    return g >= 1000 ? fmtN(g / 1000, 2) + ' kg' : g + ' g';
  }
  function viewMois() {
    const weeks = monthWeeks(state, todayISO()); const M = monthPlan(state, weeks);
    const chk = state.month.checked || {};
    const end = addDays(weeks[3].start, 6);
    const order = state.aisleOrder;
    const sortA = (x, y) => (order.indexOf(x.pr.r) - order.indexOf(y.pr.r)) || x.pr.n.localeCompare(y.pr.n);
    const stock = M.items.filter(i => i.kind === 'stock').sort(sortA), fresh = M.items.filter(i => i.kind === 'frais').sort(sortA);
    const wk = weeks.map((w, k) => 'S' + (k + 1) + ' ' + esc(fmtDayDate(w.start)));
    let h = '<div class="card"><div class="kicker">Mois du ' + esc(fmtDayDate(weeks[0].start)) + ' au ' + esc(fmtDayDate(end)) + '</div><div class="hero-k">' + euro(M.totals.all) + '</div>' +
      '<div class="macro-line">🫙 Stock (1 fois) ' + euro(M.totals.stock) + ' · 🥬 Frais ' + euro(M.totals.frais) + ' (≈ ' + euro(M.totals.frais / 4) + '/sem.)</div>' +
      '<details class="more"><summary>Les dîners du mois</summary>' + weeks.map((w, k) => '<div class="small mt"><b>' + wk[k] + '</b> : ' + w.dinners.map(id => esc(DINNERS.find(d => d.id === id).n.split(',')[0])).join(' → ') + '</div>').join('') +
      '<div class="xs muted mt">Les 11 dîners tournent sur 4 semaines. Chaque nouvelle semaine suit ce cycle automatiquement.</div></details></div>';
    const row = (i, isStock) => {
      const pr = i.pr; const on = !!chk[i.id];
      let sub;
      if (i.spice) sub = '1 ' + esc(pr.u) + ' suffit pour le mois (quelques pincées)';
      else if (isStock) sub = i.packs + ' × ' + esc(pr.u) + ' · besoin ' + amountTxt(pr, i.monthG);
      else sub = i.weekPacks.map((n, k) => 'S' + (k + 1) + ' : ' + (n ? '<b>' + n + '</b>' : '–')).join(' · ') + ' <span class="muted">(' + i.packs + ' × ' + esc(pr.u) + ' au total)</span>';
      return '<div class="item' + (on ? ' checked' : '') + '" data-a="mcheck" data-id="' + i.id + '"><span class="box"></span>' +
        '<button data-a="prod" data-id="' + i.id + '" aria-label="Fiche produit">' + thumb(i.id) + '</button>' +
        '<div class="main"><div class="name">' + (RECO[i.id] ? '<span class="star">★</span>' : '') + esc(pr.n) + '</div><div class="sub">' + sub + '</div>' + (i.rate ? '<div class="meta"><span class="sp">SuperPlus −10 %</span></div>' : '') + '</div>' +
        '<div class="side"><span class="price-btn" style="pointer-events:none">' + (pr.st === 'e' ? '≈ ' : '') + euro(i.cost) + '</span>' + extLink(i.id) + '</div></div>';
    };
    h += '<div class="sec-title"><span>🫙 Stock sec, conserves & surgelés · 1 fois pour le mois</span><span>' + euro(M.totals.stock) + '</span></div><div class="group">' + stock.map(i => row(i, true)).join('') + '</div>';
    h += '<div class="sec-foot">Quantité totale sur le mois. Surgelés : directement au congélateur en rentrant.</div>';
    h += '<div class="sec-title"><span>🥬 Frais · à racheter chaque semaine</span><span>' + euro(M.totals.frais) + '</span></div><div class="group">' + fresh.map(i => row(i, false)).join('') + '</div>';
    h += '<div class="sec-foot">Nombre de paquets par semaine (' + wk.join(', ') + '). Chaque semaine, l\'onglet « Semaine » te donne la liste exacte.</div>';
    const nChk = stock.filter(i => chk[i.id]).length;
    if (nChk) h += '<button class="btn block mt2" data-a="month-done">✓ Stock du mois acheté : ranger ' + nChk + ' article' + (nChk > 1 ? 's' : '') + ' dans Mon stock</button>';
    h += '<button class="link-btn mt" data-a="month-uncheck">Tout décocher</button>';
    return h;
  }
  /* ---------- Stock réel ---------- */
  function viewStock() {
    const ids = Object.keys(state.inventory).filter(id => CAT_INDEX[id]).sort((a, b) => state.aisleOrder.indexOf(CAT_INDEX[a].r) - state.aisleOrder.indexOf(CAT_INDEX[b].r));
    let h = '<div class="card"><div class="small muted">Se remplit quand tu termines tes courses, se vide quand tu coches un repas. La liste n\'achète que ce qui manque.</div>' +
      '<button class="btn tint block" data-a="inv-add">＋ Ajouter un produit</button></div>';
    if (!ids.length) return h + '<div class="card small muted">Ton stock est vide. Il se remplit avec le bouton « Courses terminées » en bas de ta liste, ou avec « Ajouter ».</div>';
    h += '<div class="group">' + ids.map(id => {
      const pr = getProduct(id, state); const g = r0(state.inventory[id].g);
      const step = pr.unit && pr.g === 'oeufs' ? pr.unit : (pr.pk >= 500 ? 50 : 10);
      const label = pr.g === 'oeufs' ? Math.round(g / pr.unit) + ' œufs' : pr.g === 'lait' ? g + ' ml' : g + ' g';
      return '<div class="cell">' + thumb(id) + '<div class="grow"><div class="t small">' + esc(pr.n) + '</div><div class="s">' + label + (g <= 0 ? ' · épuisé' : '') + '</div></div>' +
        '<div class="stepper"><button data-a="inv-step" data-id="' + id + '" data-d="-' + step + '">−</button><button data-a="inv-step" data-id="' + id + '" data-d="' + step + '">+</button></div><button class="icon-btn" data-a="inv-edit" data-id="' + id + '">✎</button></div>';
    }).join('') + '</div>';
    return h;
  }
  function openInvEdit(id, isNew) {
    let h = '<h2>' + (isNew ? 'Ajouter au stock' : 'Quantité en stock') + '</h2>';
    if (isNew) h += '<label class="f"><span>Produit</span><select id="inv-id">' + CATALOGUE.map(p => '<option value="' + p.id + '">' + esc(p.n) + '</option>').join('') + '</select></label>';
    else h += '<div class="b600">' + esc(getProduct(id, state).n) + '</div>';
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
  function openRupture(id) {
    const sl = shoppingList(state, plan);
    const line = sl.lines.find(l => l.id === id);
    const pr = getProduct(id, state); const origin = originOf(id);
    const alts = alternativesFor(id, line ? line.needG : 100, state).filter(a => origin === id || a.id !== origin);
    let h = '<h2>« ' + esc(pr.n) + ' » introuvable ?</h2><p class="small muted">Meilleures alternatives chez Delhaize, de la moins chère à la plus chère. Quantités recalculées pour garder les mêmes ' + (pr.key === 'p' ? 'protéines' : pr.key === 'c' ? 'glucides' : 'quantités') + '.</p>';
    if (!alts.length) h += '<p>Aucune alternative équivalente dans le catalogue.</p>';
    alts.forEach(a => {
      h += '<div class="alt">' + thumb(a.id) + '<div class="main"><div class="b600">' + esc(a.pr.n) + '</div><div class="small muted">≈ ' + (a.pr.g === 'oeufs' ? Math.round(a.g / a.pr.unit) + ' œufs' : a.g + ' g') + ' · ' + a.packs + ' × ' + esc(a.pr.u) + ' · <b>' + euro(a.cost) + '</b>' + (a.sameGroup ? '' : ' · autre famille') + '</div><div>' + badgeReco(a.id) + badgePrice(a.pr) + (a.pr.promo ? '<span class="b promo">' + esc(a.pr.promo) + '</span>' : '') + '</div></div><button class="btn sm" data-a="dosub" data-from="' + origin + '" data-to="' + a.id + '">Prendre</button></div>';
    });
    const coreUse = plan.days.some(d => d.meals.some(m => m.items.some(i => i.id === id && (i.role === 'P' || i.role === 'C'))));
    if (pr.key === 'w' && !coreUse) h += '<button class="btn gray block" data-a="dosub" data-from="' + origin + '" data-to="">Je fais sans (retiré des recettes)</button>';
    if (state.week.subs[origin]) h += '<button class="btn gray block" data-a="unsub" data-from="' + origin + '">Revenir à ' + esc(getProduct(origin, state).n) + '</button>';
    h += '<button class="btn gray block" data-a="close">Fermer</button>';
    openSheet(h);
  }
  /* ---------- Prix ---------- */
  function openPrice(id) {
    const pr = getProduct(id, state); const base = CAT_INDEX[id]; const s = priceStatusLabel(pr);
    let h = '<h2>Prix</h2><div class="b600">' + esc(pr.n) + '</div><p class="small"><span class="b ' + s.cls + '">' + esc(s.txt) + '</span></p>' +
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
    let h = '<div class="card"><input type="search" id="cat-search" placeholder="Rechercher (poulet, skyr, riz…)" data-c="search">' +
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
        return '<button class="cell tap prod-row" data-a="prod" data-id="' + pr.id + '" data-s="' + esc((pr.n + ' ' + pr.id + ' ' + brandOf(pr)).toLowerCase()) + '">' + thumb(pr.id) + '<div class="grow"><div class="t">' + (RECO[pr.id] ? '<span class="star">★</span>' : '') + esc(pr.n) + dietBadges(pr) + '</div><div class="s">' + esc(pr.u) + ' · ' + euro(ppk) + (pr.g === 'lait' ? '/L' : '/kg') + (pr.promo ? ' · <span style="color:var(--warn)">' + esc(pr.promo) + '</span>' : '') + '</div></div><div class="right"><b>' + (pr.st === 'e' ? '≈ ' : '') + euro(pr.pr) + '</b><div>' + nsBadge(pr.ns) + '</div></div></button>';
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
    return { src: pr.ms === 'label' ? 'label' : 'e', rows: { kcal: pr.m[0], p: pr.m[1], c: pr.m[2], sugars: ex.x[0], f: pr.m[3], sat: ex.x[1], fiber: ex.x[2], salt: ex.x[3] } };
  }
  function openProduct(id, grams, from) {
    const pr = getProduct(id, state); if (!pr) return;
    const o = state.off[id] || null; const ex = EXTRA[id] || {}; const im = imgFor(id);
    const ps = priceStatusLabel(pr);
    const portion = grams ? +grams : portionFor(id);
    const sp = superPlusRate(pr, state); const nut = fullNutrition(pr); const src = SOURCES[pr.src];
    const link = productLink(id);
    const emo = RAYON_EMOJI[pr.r] || '🛒';
    let h = '<button class="icon-btn sheet-close" data-a="close">✕</button>';
    h += '<div class="ph">' + (im ? '<img src="' + esc(im.url) + '" alt="" onerror="this.parentNode.innerHTML=\'' + emo + '<span class=src>Photo indisponible hors ligne</span>\'"><span class="src">' + esc(im.src) + '</span>' : emo) + '</div>';
    h += '<div class="row mt"><label class="btn tint sm grow" style="position:relative">📷 ' + (PHOTO_URLS[id] ? 'Changer ma photo' : 'Prendre une photo') + '<input type="file" accept="image/*" capture="environment" data-c="photo" data-id="' + id + '" style="position:absolute;inset:0;opacity:0"></label>' +
      '<button class="btn tint sm grow" data-a="scan-open" data-id="' + id + '">▦ Scanner</button>' + (PHOTO_URLS[id] ? '<button class="btn gray sm" data-a="delphoto" data-id="' + id + '">🗑</button>' : '') + '</div>';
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
      '<details><summary>Recopier l\'étiquette (pour 100 g)</summary><div class="grid4">' + ['kcal', 'Prot.', 'Gluc.', 'Lip.'].map((lab, i) => '<label class="f"><span>' + lab + '</span><input id="m' + i + '" type="number" inputmode="decimal" step="0.1" value="' + pr.m[i] + '"></label>').join('') +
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
    if (red.length) h += '<div class="alert-red"><span style="font-size:22px">⛔</span><div><b>Attention : ' + esc(red.join(' · ')) + '</b>Allergie stricte aux amandes / pas de champignons : ne le prends pas.</div></div>';
    const lacFree = /no-lactose|lactose-free|sans lactose|lactose free|lactosevrij|laktosefrei|sin lactosa/.test(norm([o.name, (o.labels || []).join(' ')].join(' ')));
    const milkTxt = text.replace(/(lait|boisson|creme|yaourt|beurre) (de |d')?(coco|soja|avoine|riz|amande|cacahuetes?|arachides?)/g, ' ').replace(/beurre de cacahuetes?|beurre d'arachides?|creme de coco|en:coconut-milk|en:soy-milk/g, ' ');
    const milk = /en:milk|\blait\b|lactose|lactoserum|petit-lait|creme|beurre|fromage|yaourt|babeurre|\bmilk\b|whey|cream|butter|cheese|melk/.test(milkTxt);
    if (milk && !lacFree) h += '<div class="alert-or"><span style="font-size:20px">🥛</span><div><b>Contient du lait (lactose possible)</b>Info : petites doses OK, évite les grosses quantités. Préfère une version sans lactose.</div></div>';
    else if (lacFree) h += '<div class="alert-ok"><span>✓</span><div><b>Sans lactose</b></div></div>';
    if (!red.length && !milk && !(o.ingredients || '').trim() && !(o.allergens || []).length) h += '<div class="alert-or"><span>❔</span><div>Ingrédients non renseignés sur Open Food Facts : vérifie l\'étiquette (amande, champignon, lait).</div></div>';
    return h;
  }
  /* ---------- Open Food Facts ---------- */
  const ALLERGEN_FR = { 'en:gluten': 'gluten', 'en:milk': 'lait', 'en:eggs': 'œufs', 'en:fish': 'poisson', 'en:soybeans': 'soja', 'en:peanuts': 'arachides', 'en:nuts': 'fruits à coque', 'en:mustard': 'moutarde', 'en:celery': 'céleri', 'en:sesame-seeds': 'sésame', 'en:sulphur-dioxide-and-sulphites': 'sulfites', 'en:crustaceans': 'crustacés', 'en:molluscs': 'mollusques', 'en:lupin': 'lupin' };
  async function fetchOFF(code) {
    const res = await fetch('https://world.openfoodfacts.org/api/v2/product/' + code + '.json?fields=code,product_name,product_name_fr,brands,quantity,ingredients_text_fr,ingredients_text,allergens_tags,traces_tags,ingredients_tags,labels_tags,nova_group,origins,manufacturing_places,nutriments,nutriscore_grade,image_front_url,image_front_small_url');
    const js = await res.json();
    if (!js || js.status !== 1 || !js.product) return null;
    const p = js.product, n = p.nutriments || {};
    const kcal = n['energy-kcal_100g'] != null ? n['energy-kcal_100g'] : (n['energy_100g'] != null ? n['energy_100g'] / 4.184 : null);
    const num = v => (v == null || v === '' || isNaN(v)) ? null : Math.round(Number(v) * 10) / 10;
    return {
      code, name: p.product_name_fr || p.product_name || '', brand: p.brands || '', quantity: p.quantity || '',
      ingredients: p.ingredients_text_fr || p.ingredients_text || '', allergens: (p.allergens_tags || []).map(t => ALLERGEN_FR[t] || t.replace(/^\w+:/, '')),
      allergenTags: p.allergens_tags || [], traces: p.traces_tags || [], ingTags: (p.ingredients_tags || []).slice(0, 80), labels: p.labels_tags || [],
      nova: p.nova_group || null, origins: p.origins || p.manufacturing_places || '', ns: p.nutriscore_grade && /^[a-e]$/.test(p.nutriscore_grade) ? p.nutriscore_grade : null,
      img: p.image_front_url || null, imgSmall: p.image_front_small_url || null,
      nutri: { kcal: num(kcal), p: num(n.proteins_100g), c: num(n.carbohydrates_100g), sugars: num(n.sugars_100g), f: num(n.fat_100g), sat: num(n['saturated-fat_100g']), fiber: num(n.fiber_100g), salt: num(n.salt_100g) },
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
    if (out) out.textContent = 'Recherche sur Open Food Facts…';
    try {
      const off = await fetchOFF(code);
      if (!off) { const msg = 'Produit ' + code + ' introuvable sur Open Food Facts.'; if (purpose === 'extra') { openExtra({ name: 'Produit ' + code }); toast(msg + ' Entre les calories à la main.'); return; } if (out) out.textContent = msg; else toast(msg); return; }
      if (purpose === 'extra') { state.ui._xoff = off; openExtraPortion(); return; }
      state.ui._off = Object.assign({ target: id || null }, off);
      showOffResult();
    } catch (e) { const msg = 'Pas de connexion, ou Open Food Facts injoignable.'; if (out) out.textContent = msg; else toast(msg); }
  }
  function openExtraPortion() {
    const o = state.ui._xoff; const n = o.nutri;
    openSheet('<h2>' + esc(o.name || 'Produit scanné') + '</h2><div class="small muted">' + esc(o.brand) + ' · ' + (n.kcal != null ? n.kcal + ' kcal / 100 g' : 'valeurs inconnues') + '</div>' + offDietAlert(o) +
      '<label class="f mt"><span>Quantité mangée (g)</span><input id="xg" type="number" inputmode="numeric" value="100"></label><button class="btn block" data-a="extra-off-add">Ajouter à ma journée</button><button class="btn gray block" data-a="close">Annuler</button>');
  }
  function showOffResult() {
    const o = state.ui._off; if (!o) return;
    const n = o.nutri; const complete = [n.kcal, n.p, n.c, n.f].every(v => v != null);
    const target = o.target || bestCatalogueMatch(o);
    openSheet('<button class="icon-btn sheet-close" data-a="close">✕</button><h2>Trouvé sur Open Food Facts</h2>' +
      (o.imgSmall ? '<div class="ph" style="aspect-ratio:auto;height:180px"><img src="' + esc(o.img || o.imgSmall) + '" alt="" onerror="this.remove()"><span class="src">Open Food Facts</span></div>' : '') +
      '<div class="b600 mt">' + esc(o.name || 'Sans nom') + '</div><div class="small muted">' + esc(o.brand) + ' · ' + esc(o.quantity) + ' · ' + esc(o.code) + '</div>' + offDietAlert(o) +
      (complete ? '<div class="small mt">Pour 100 g : ' + n.kcal + ' kcal · P ' + n.p + ' · G ' + n.c + ' · L ' + n.f + '</div>' : '<div class="small mt" style="color:var(--warn)">Valeurs incomplètes : seules la photo et les infos seront enregistrées.</div>') +
      '<label class="f mt"><span>Associer à ce produit du catalogue</span><select id="off-target">' + CATALOGUE.map(p => '<option value="' + p.id + '" ' + (p.id === target ? 'selected' : '') + '>' + esc(p.n) + '</option>').join('') + '</select></label>' +
      '<div class="xs muted">Vérifie que c\'est le même produit, et que les valeurs sont pour l\'état où tu le pèses (sec, cru, égoutté).</div>' +
      '<button class="btn block" data-a="offuse">Utiliser ces infos</button><button class="btn gray block" data-a="close">Annuler</button>');
  }
  function cacheImage(url) { if (!url || !('caches' in window)) return; fetch(url, { mode: 'no-cors' }).then(res => caches.open('ma-seche-img').then(c => c.put(url, res))).catch(() => {}); }

  /* =====================================================================
   * ONGLET SPORT (entraînement · progrès)
   * ===================================================================== */
  function viewSport() {
    const v = state.ui.sportView || 'train';
    let h = header('Sport', v === 'progress' ? 'Poids, rythme et ajustements' : 'Poids du corps + haltères 12 kg');
    h += '<main>' + activeSessionBanner() + '<div class="seg" style="margin:6px 0 4px"><button class="' + (v !== 'progress' ? 'on' : '') + '" data-a="sview" data-v="train">Entraînement</button><button class="' + (v === 'progress' ? 'on' : '') + '" data-a="sview" data-v="progress">Progrès</button></div>';
    h += v === 'progress' ? viewProgress() : viewTrain();
    return h + '</main>';
  }
  function viewTrain() {
    const sp = state.sport; const est = estimatedMinutes(sp.plan), sets = effectiveSets(sp.plan);
    const order = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
    let h = '<div class="sec-title"><b>Ma semaine</b><button class="link-btn" data-a="week-optimal">Optimale</button></div><div class="week-strip">' + order.map(k => {
      const t = state.week.dayTypes[k] || 'repos';
      return '<button class="' + t + '" data-a="wd-cycle" data-k="' + k + '" aria-label="' + WD_NAMES[k] + ' : ' + TYPE_NAME[t] + '"><b>' + WD_NAMES[k].slice(0, 3) + '</b><span>' + TYPE_ICON[t] + '</span></button>';
    }).join('') + '</div>';
    const warns = planWarnings(state.week.dayTypes);
    h += warns.length ? warns.map(w => '<div class="banner warn"><span>⚠️</span><div class="grow small">' + esc(w) + '</div></div>').join('') : '<div class="sec-foot">Touche un jour pour changer : 😴 repos → 🏋️ muscu → 🚶 grosse marche → 🥾 marche modérée.</div>';
    if (sp.suggestions.length) {
      h += '<div class="sec-title"><b>Progression proposée</b></div>';
      sp.suggestions.forEach((s, i) => {
        h += '<div class="reco good"><div class="small">📈 ' + esc(s.text) + '</div><div class="row wrap">' +
          (s.kind === 'choice' ? '<button class="btn sm" data-a="sug" data-i="' + i + '" data-c="tempo">Tempo lent (3 s)</button>' + (s.next ? '<button class="btn sm tint" data-a="sug" data-i="' + i + '" data-c="variant">Variante supérieure</button>' : '') : '<button class="btn sm" data-a="sug" data-i="' + i + '" data-c="variant">Appliquer</button>') +
          '<button class="btn sm gray" data-a="sug" data-i="' + i + '" data-c="later">Plus tard</button></div></div>';
      });
    }
    h += '<div class="sec-title"><b>Ma séance</b><span>≈ ' + est + ' min · ' + fmtN(sets) + ' séries</span></div><div class="group">';
    sp.plan.forEach((ex, i) => {
      const prev = previousPerf(sp.history, ex.id);
      h += '<button class="cell tap" data-a="exsheet" data-i="' + i + '" style="' + (ex.enabled === false ? 'opacity:.45' : '') + '"><span class="thumb">' + (ex.kind === 'circuit' ? '🧘' : ex.kind === 'kg' ? '💪' : i === 1 ? '🚣' : '🤸') + '</span><div class="grow"><div class="t">' + esc(exerciseLabel(ex)) + (ex.tempo ? ' · tempo 3 s' : '') + '</div><div class="s">' + esc(targetText(ex)) + ' · repos ' + restText(ex.rest) + '</div>' + (prev ? '<div class="xs muted">Dernière fois : ' + esc(perfText(prev.item)) + '</div>' : '') + '</div><span class="chev">›</span></button>';
    });
    h += '</div>' +
      '<button class="btn block mt" data-a="' + (sp.active ? 'session-open' : 'session-start') + '">▶︎ ' + (sp.active ? 'Reprendre la séance' : 'Commencer (avec échauffement)') + '</button><button class="btn gray block" data-a="exadd">+ Ajouter un exercice</button>';
    h += '<div class="group mt2"><div class="cell"><button class="grow slim-row" style="text-align:left" data-a="vacsheet"><div class="grow"><div class="t">🫁 Stomach vacuum le matin</div><div class="s">4 à 5 × 15–20 s · voir la fiche ›</div></div></button><label class="toggle"><input type="checkbox" data-c="vacuum" ' + (state.sched.vacuum ? 'checked' : '') + '><span></span></label></div></div>';
    h += '<div class="sec-title"><b>Historique</b><span>' + sp.history.length + ' séance' + (sp.history.length > 1 ? 's' : '') + '</span></div>';
    if (!sp.history.length) h += '<div class="card small muted">Aucune séance enregistrée pour l\'instant.</div>';
    else {
      const list = sp.history.slice().reverse(); const shown = state.ui._histAll ? list.slice(0, 60) : list.slice(0, 3);
      h += '<div class="group">' + shown.map(s => { const n = s.items.reduce((a, it) => a + it.sets.filter(x => x.done).length, 0); return '<button class="cell tap" data-a="histo" data-id="' + s.id + '"><div class="grow"><div class="t">' + WD_NAMES[weekdayKey(s.date)] + ' ' + esc(fmtDayDate(s.date)) + '</div><div class="s">' + (s.durationMin || '?') + ' min · ' + n + ' séries</div></div><span class="chev">›</span></button>'; }).join('') + '</div>';
      if (list.length > 3) h += '<div class="center"><button class="link-btn" data-a="histall">' + (state.ui._histAll ? 'Réduire' : 'Tout voir (' + list.length + ')') + '</button></div>';
    }
    h += '<details class="more mt2"><summary>Règles de sécurité</summary><div class="card" style="margin-top:6px">' + SPORT_RULES.map(r => '<div class="small" style="margin:6px 0">⛔️ ' + esc(r) + '</div>').join('') + '</div><button class="btn gray block" data-a="sportreset">Réinitialiser le programme par défaut</button></details>';
    return h;
  }
  /* ---------- Fiche exercice ---------- */
  function exerciseSheetHTML(ex, stationIdx) {
    const sheets = exerciseSheetData(ex);
    const si = Math.min(stationIdx || 0, sheets.length - 1);
    const s = sheets[si];
    let h = '<button class="icon-btn sheet-close" data-a="close">✕</button><div class="kicker">' + esc(ex.name) + '</div><h2>' + esc(s.title) + '</h2>';
    if (sheets.length > 1) h += '<div class="seg station-tabs">' + sheets.map((x, i) => '<button class="' + (i === si ? 'on' : '') + '" data-a="exsheet-st" data-st="' + i + '">' + ({ plank: 'Gainage', hollow: 'Dead bug', side: 'Latéral' }[ex.stations[i].key] || esc(ex.stations[i].name.split(' ')[0])) + '</button>').join('') + '</div>';
    h += '<div class="small muted">' + esc(s.target ? s.target : targetText(ex)) + (ex.kind !== 'circuit' ? ' · repos ' + restText(ex.rest) : '') + '</div>';
    if (s.custom) {
      h += '<div class="tip small">Exercice ajouté par toi : pas de schéma intégré.</div>';
    } else {
      h += '<div class="card" style="margin-top:12px">' + movementSVG(s.move) + '</div>';
      h += '<div class="card">' + anatomySVG(s.muscles.p, s.muscles.s) +
        '<div class="mkey"><span><i style="background:var(--mp)"></i>Principaux</span><span><i style="background:var(--ms)"></i>Secondaires</span></div>' +
        '<div class="anat-names"><b>' + s.muscles.p.map(m => MUSCLE_NAMES[m]).join(', ') + '</b><br>' + s.muscles.s.map(m => MUSCLE_NAMES[m]).join(', ') + '</div></div>';
      h += '<div class="card guide"><h3>📍 Placement</h3><ul>' + s.setup.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
        '<h3>🎯 Rib flare & pectus</h3><ul class="pos">' + s.posture.slice(0, 2).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
        '<details class="more"><summary>Trajectoire, tempo, respiration</summary><div class="small"><b>Trajectoire.</b> ' + esc(s.path) + '</div><div class="small mt"><b>Tempo.</b> ' + esc(s.tempo) + '</div><div class="small mt"><b>Respiration.</b> ' + esc(s.breath) + '</div>' + (s.posture.length > 2 ? '<ul class="pos">' + s.posture.slice(2).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') + '</details>' +
        '<details class="more"><summary>Erreurs à éviter</summary><ul class="err">' + s.errors.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></details>' +
        (s.why ? '<details class="more"><summary>Pourquoi cette variante</summary><div class="small">' + esc(s.why) + '</div></details>' : '') + '</div>';
    }
    h += '<a class="btn tint block" href="' + esc(videoURL(s.video)) + '" target="_blank" rel="noopener">▶︎ Voir en vidéo</a>';
    return h;
  }
  function openExerciseSheet(i, st) {
    state.ui._exi = i;
    const ex = state.sport.plan[i];
    openSheet(exerciseSheetHTML(ex, st) + (state.ui._overlay ? '' : '<button class="btn gray block" data-a="exedit" data-i="' + i + '">⚙︎ Modifier (variante, séries, repos)</button>'));
  }
  function openVacuumSheet() {
    const s = buildSheet('vacuum', 0, 'Stomach vacuum', '4 à 5 × 15–20 s');
    openSheet('<button class="icon-btn sheet-close" data-a="close">✕</button><div class="kicker">Routine matinale</div><h2>Stomach vacuum</h2><div class="small muted">' + s.target + ' · à jeun</div>' +
      '<div class="card" style="margin-top:12px">' + movementSVG(s.move) + '</div>' +
      '<div class="card">' + anatomySVG(s.muscles.p, s.muscles.s) + '<div class="mkey"><span><i style="background:var(--mp)"></i>Principaux</span><span><i style="background:var(--ms)"></i>Secondaires</span></div></div>' +
      '<div class="card guide"><h3>📍 Placement</h3><ul>' + s.setup.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul><div class="small">' + esc(s.path) + '</div>' +
      '<details class="more"><summary>Tempo, respiration, erreurs</summary><div class="small"><b>Tempo.</b> ' + esc(s.tempo) + '</div><div class="small mt"><b>Respiration.</b> ' + esc(s.breath) + '</div><ul class="err">' + s.errors.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></details></div>' +
      '<a class="btn tint block" href="' + esc(videoURL(s.video)) + '" target="_blank" rel="noopener">▶︎ Voir en vidéo</a>');
  }
  function openExerciseEditor(i, isNew) {
    const ex = isNew ? { id: 'x' + Date.now(), name: '', kind: 'reps', sets: 3, min: 8, max: 12, rest: 90, variants: ['Nouvel exercice'], variant: 0, cue: '', bodyweight: true, custom: true } : state.sport.plan[i];
    state.ui._exEdit = { i, isNew, ex: JSON.parse(JSON.stringify(ex)) };
    let h = '<h2>' + (isNew ? 'Nouvel exercice' : esc(ex.name)) + '</h2>';
    if (isNew || ex.custom) h += '<label class="f"><span>Nom</span><input type="text" id="ex-name" value="' + esc(ex.custom ? ex.variants[0] : ex.name) + '" placeholder="ex. Pompes pike"></label>' +
      '<label class="f"><span>Type</span><select id="ex-kind"><option value="reps" ' + (ex.kind === 'reps' ? 'selected' : '') + '>Répétitions au poids du corps</option><option value="kg" ' + (ex.kind === 'kg' ? 'selected' : '') + '>Répétitions avec charge</option></select></label>';
    if (ex.kind === 'circuit') {
      h += ex.stations.map((st, k) => '<label class="f"><span>' + esc(st.name) + ' (' + st.min + '–' + st.max + ' s)</span><select id="st-' + k + '">' + st.variants.map((v, j) => '<option value="' + j + '" ' + (j === st.variant ? 'selected' : '') + '>' + esc(v) + '</option>').join('') + '</select></label>').join('');
      h += '<div class="grid2"><label class="f"><span>Tours</span><input type="number" id="ex-sets" min="1" max="6" value="' + ex.sets + '"></label><label class="f"><span>Repos entre tours (s)</span><input type="number" id="ex-rest" min="15" max="180" step="5" value="' + ex.rest + '"></label></div>';
    } else {
      if (!ex.custom && ex.variants && ex.variants.length > 1) h += '<label class="f"><span>Variante</span><select id="ex-variant">' + ex.variants.map((v, j) => '<option value="' + j + '" ' + (j === ex.variant ? 'selected' : '') + '>' + esc(v) + '</option>').join('') + '</select></label>';
      h += '<div class="grid2"><label class="f"><span>Séries</span><input type="number" id="ex-sets" min="1" max="6" value="' + ex.sets + '"></label><label class="f"><span>Repos (s)</span><input type="number" id="ex-rest" min="15" max="240" step="5" value="' + ex.rest + '"></label>' +
        '<label class="f"><span>Reps min</span><input type="number" id="ex-min" min="1" max="50" value="' + ex.min + '"></label><label class="f"><span>Reps max</span><input type="number" id="ex-max" min="1" max="50" value="' + ex.max + '"></label>' +
        '<label class="f"><span>Charge (kg) si haltères</span><input type="number" id="ex-kg" min="0" max="100" step="0.5" value="' + (ex.kg || 12) + '"></label>' +
        '<label class="f row" style="margin-top:28px"><span class="toggle"><input type="checkbox" id="ex-tempo" ' + (ex.tempo ? 'checked' : '') + '><span></span></span>Tempo lent</label></div>';
    }
    if (!isNew) h += '<label class="row mt"><span class="toggle"><input type="checkbox" id="ex-on" ' + (ex.enabled !== false ? 'checked' : '') + '><span></span></span>Exercice actif dans la séance</label>';
    h += '<button class="btn block mt" data-a="exsave">Enregistrer</button>' + (!isNew && i > 0 ? '<button class="btn gray block" data-a="exmove" data-d="-1">↑ Monter dans la séance</button>' : '') +
      (!isNew && ex.custom ? '<button class="btn red block" data-a="exdel">Supprimer cet exercice</button>' : '') + '<button class="btn gray block" data-a="close">Annuler</button>';
    openSheet(h);
  }
  function saveExercise() {
    const e = state.ui._exEdit; if (!e) return;
    const ex = e.ex; const val = id => { const el = $('#' + id); return el ? el.value : null; };
    const num = (id, d) => { const v = parseFloat(val(id)); return isNaN(v) ? d : v; };
    if (e.isNew || ex.custom) { const name = (val('ex-name') || '').trim(); if (!name) { toast('Donne un nom à l\'exercice'); return; } ex.name = name; ex.variants = [name]; ex.kind = val('ex-kind') || 'reps'; ex.bodyweight = ex.kind === 'reps'; }
    if (ex.kind === 'circuit') ex.stations.forEach((st, k) => { const v = val('st-' + k); if (v != null) st.variant = +v; });
    else { if ($('#ex-variant')) ex.variant = +val('ex-variant'); ex.min = Math.round(num('ex-min', ex.min)); ex.max = Math.max(ex.min, Math.round(num('ex-max', ex.max))); ex.kg = num('ex-kg', ex.kg || 12); ex.tempo = $('#ex-tempo') ? $('#ex-tempo').checked : ex.tempo; }
    ex.sets = Math.max(1, Math.round(num('ex-sets', ex.sets))); ex.rest = Math.max(10, Math.round(num('ex-rest', ex.rest)));
    if ($('#ex-on')) ex.enabled = $('#ex-on').checked;
    if (e.isNew) state.sport.plan.push(ex); else state.sport.plan[e.i] = ex;
    delete state.ui._exEdit; save(); closeSheet(); render(); toast('Exercice enregistré');
  }
  function openHistory(id) {
    const s = state.sport.history.find(x => x.id === id); if (!s) return;
    let h = '<h2>Séance du ' + esc(fmtDayDate(s.date)) + '</h2><div class="small muted">' + (s.durationMin || '?') + ' min</div>';
    s.items.forEach(it => { if (!it.sets.some(x => x.done)) return; h += '<div class="mt"><div class="b600">' + esc(it.label) + (it.tempo ? ' · tempo 3 s' : '') + '</div><div class="small muted">' + esc(perfText(it)) + '</div></div>'; });
    h += '<button class="btn red block mt" data-a="histodel" data-id="' + id + '">Supprimer cette séance</button><button class="btn gray block" data-a="close">Fermer</button>';
    openSheet(h);
  }
  /* ---------- Progrès (V5) ---------- */
  function viewProgress() {
    const today = todayISO(); const pf = state.profile; const log = state.log;
    const a = avg7(log, today), l1 = weeklyLoss(log, today);
    const st = rateStatus(l1); const wk = weekNumber(state);
    const nW = Object.keys(log).filter(d => log[d].w > 0).length;
    let h = '<div class="card"><div class="row"><div class="grow"><div class="kicker">Moyenne 7 jours</div><div class="hero-k">' + (a != null ? fmtN(a, 1) + ' kg' : '—') + '</div></div><div class="right"><div class="kicker">Rythme / semaine</div><div class="hero-k">' + (l1 != null ? (l1 >= 0 ? '−' : '+') + fmtN(Math.abs(l1), 2) : '—') + '</div></div></div>' +
      '<div class="row mt"><span class="b ' + (st.cls || '') + '">' + esc(st.txt) + '</span><span class="xs muted">cible −0,35 à −0,55 kg / semaine · objectif ' + fmtN(pf.goalWeight || 55, 1) + ' kg · semaine ' + wk + ' · ' + esc(modeLabel()) + '</span></div>';
    if (nW < 3) h += '<div class="tip small">Pèse-toi chaque matin à jeun (onglet Aujourd\'hui) : la courbe et les conseils apparaissent dès 3 pesées, et le rythme hebdomadaire après 2 semaines.</div>';
    h += '</div>';
    h += recoCards(today);
    // Graphique
    h += '<div class="sec-title"><b>Poids</b><span>8 dernières semaines</span></div><div class="card" style="margin-top:0"><div class="legend"><span><i class="kline"></i>Moyenne 7 jours</span><span><i class="kdot"></i>Pesée du matin</span></div><div class="chart-wrap" id="chart">' + chartSVG() + '<div class="tooltip hidden" id="tip"></div></div></div>';
    // Journal (vue tableau)
    const ents = logEntries(log).reverse().slice(0, 60);
    const row = e => '<tr><td>' + esc(fmtDayDate(e.date)) + '</td><td>' + (e.w ? '<b>' + fmtN(e.w, 1) + ' kg</b>' : '—') + ' · ' + (e.energy || '–') + '/5 · ' + (e.sleepH ? fmtN(e.sleepH, 1) + ' h' : '–') + ' · ' + (e.digestion || '–') + '/5 <button class="link-btn" data-a="log-del" data-d="' + e.date + '">✕</button></td></tr>';
    if (ents.length) h += '<details class="more mt2"><summary>Journal (' + ents.length + ' jours)</summary><div class="card" style="margin-top:6px"><table class="kv journal"><tr><td>Date</td><td>Poids · énergie · sommeil · digestion</td></tr>' + ents.map(row).join('') + '</table></div></details>';
    // Réglages du programme
    h += '<div class="sec-title"><b>Programme</b></div><div class="group">' +
      '<div class="cell"><span class="grow">Poids objectif</span><input type="number" inputmode="decimal" step="0.5" style="max-width:110px" value="' + (pf.goalWeight || 55) + '" data-c="pf" data-k="goalWeight"></div>' +
      '<div class="cell"><span class="grow">Maintien estimé (jour de repos)</span><input type="number" inputmode="numeric" step="50" style="max-width:110px" value="' + (pf.maintenanceKcal || 2100) + '" data-c="pf" data-k="maintenanceKcal"></div>' +
      '<div class="cell"><div class="seg grow"><button class="' + (pf.mode === 'seche' ? 'on' : '') + '" data-a="mode" data-m="seche">Sèche</button><button class="' + (pf.mode === 'maintien' ? 'on' : '') + '" data-a="mode" data-m="maintien">Pause 2 050</button><button class="' + (pf.mode === 'reverse' ? 'on' : '') + '" data-a="mode" data-m="reverse">Sortie</button></div></div></div>' +
      '<div class="sec-foot">Sortie de sèche : +100 kcal par semaine jusqu\'au maintien.</div>';
    return h;
  }
  function chartSVG() {
    const today = todayISO(); const series = avgSeries(state.log, 56, today);
    const pts = series.filter(s => s.w != null || s.avg != null);
    if (pts.length < 1) return '<div class="small muted" style="padding:20px 0;text-align:center">La courbe apparaîtra après tes premières pesées.</div>';
    const W = 340, H = 190, L = 34, R = 50, T = 12, B = 24;
    const vals = []; series.forEach(s => { if (s.w != null) vals.push(s.w); if (s.avg != null) vals.push(s.avg); });
    const goal = state.profile.goalWeight || 55;
    let lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    if (goal >= lo - 1.5) lo = Math.min(lo, goal);
    lo = Math.floor((lo - 0.3) * 2) / 2; hi = Math.ceil((hi + 0.3) * 2) / 2; if (hi - lo < 2) hi = lo + 2;
    const n = series.length;
    const x = i => L + (W - L - R) * i / (n - 1); const y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
    const step = (hi - lo) > 4 ? 1 : 0.5;
    let g = '<svg viewBox="0 0 ' + W + ' ' + H + '" id="chart-svg" role="img" aria-label="Courbe de poids">';
    for (let v = lo; v <= hi + 1e-9; v += step) g += '<line class="ch-grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="ch-axis" x="' + (L - 6) + '" y="' + (y(v) + 3) + '" text-anchor="end">' + fmtN(v, 1) + '</text>';
    for (let i = n - 1; i >= 0; i -= 14) g += '<text class="ch-axis" x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(fmtDayDate(series[i].date).replace(/\.$/, '')) + '</text>';
    if (goal >= lo && goal <= hi) g += '<line class="ch-goal" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(goal) + '" y2="' + y(goal) + '"/><text class="ch-axis" x="' + (W - R + 4) + '" y="' + (y(goal) + 3) + '">objectif</text>';
    let d = '', pen = false;
    series.forEach((s, i) => { if (s.avg != null) { d += (pen ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(s.avg).toFixed(1); pen = true; } else pen = false; });
    if (d) g += '<path class="ch-avg" d="' + d + '"/>';
    series.forEach((s, i) => { if (s.w != null) g += '<circle class="ch-dot" cx="' + x(i).toFixed(1) + '" cy="' + y(s.w).toFixed(1) + '" r="4"/>'; });
    const lastAvgI = (() => { for (let i = n - 1; i >= 0; i--) if (series[i].avg != null) return i; return -1; })();
    if (lastAvgI >= 0) g += '<circle class="ch-end" cx="' + x(lastAvgI) + '" cy="' + y(series[lastAvgI].avg) + '" r="4.5"/><text class="ch-lab" x="' + (x(lastAvgI) + 8) + '" y="' + (y(series[lastAvgI].avg) + 4) + '">' + fmtN(series[lastAvgI].avg, 1) + '</text>';
    g += '<line class="ch-cross hidden" id="ch-cross" x1="0" x2="0" y1="' + T + '" y2="' + (H - B) + '"/><rect x="' + L + '" y="0" width="' + (W - L - R) + '" height="' + H + '" fill="transparent" id="ch-hit"/></svg>';
    chartSVG._meta = { series, W, L, R, n, x, y };
    return g;
  }
  function bindChart() {
    const svg = $('#chart-svg'), hit = $('#ch-hit'), tip = $('#tip'), cross = $('#ch-cross');
    if (!svg || !hit || !chartSVG._meta) return;
    const m = chartSVG._meta;
    const show = ev => {
      const r = svg.getBoundingClientRect(); const px = (ev.clientX - r.left) * m.W / r.width;
      let i = Math.round((px - m.L) / ((m.W - m.L - m.R) / (m.n - 1))); i = Math.max(0, Math.min(m.n - 1, i));
      const s = m.series[i]; if (s.w == null && s.avg == null) { tip.classList.add('hidden'); cross.classList.add('hidden'); return; }
      cross.setAttribute('x1', m.x(i)); cross.setAttribute('x2', m.x(i)); cross.classList.remove('hidden');
      tip.textContent = '';
      const t1 = document.createElement('div'); t1.className = 'xs muted'; t1.textContent = fmtDayDate(s.date); tip.appendChild(t1);
      if (s.avg != null) { const d = document.createElement('div'); const k = document.createElement('span'); k.className = 'k'; k.style.background = 'var(--s1)'; const b = document.createElement('b'); b.textContent = fmtN(s.avg, 2) + ' kg'; d.appendChild(k); d.appendChild(b); d.appendChild(document.createTextNode(' moyenne 7 j')); tip.appendChild(d); }
      if (s.w != null) { const d = document.createElement('div'); const k = document.createElement('span'); k.className = 'k'; k.style.background = 'var(--s2)'; k.style.height = '6px'; k.style.width = '6px'; k.style.borderRadius = '3px'; const b = document.createElement('b'); b.textContent = fmtN(s.w, 1) + ' kg'; d.appendChild(k); d.appendChild(b); d.appendChild(document.createTextNode(' pesée')); tip.appendChild(d); }
      tip.style.left = Math.max(70, Math.min(r.width - 70, m.x(i) * r.width / m.W)) + 'px'; tip.style.top = '40px'; tip.classList.remove('hidden');
    };
    hit.addEventListener('pointermove', show); hit.addEventListener('pointerdown', show);
    hit.addEventListener('pointerleave', () => { tip.classList.add('hidden'); cross.classList.add('hidden'); });
  }

  /* =====================================================================
   * ÉCRANS PLEIN ÉCRAN : échauffement + séance, cuisine, scanner
   * ===================================================================== */
  let overlayMounted = null;
  function renderOverlay() {
    const ov = state.ui._overlay; const root = $('#overlay');
    if (!ov) { if (overlayMounted) { root.innerHTML = ''; overlayMounted = null; Scanner.stop(); } return; }
    if (ov.type === 'scan') { if (overlayMounted !== 'scan') { root.innerHTML = scanHTML(); overlayMounted = 'scan'; startScan(); } return; }
    const body = root.querySelector('.full-body'); const st = body ? body.scrollTop : 0;
    root.innerHTML = ov.type === 'session' ? sessionHTML() : cookHTML();
    overlayMounted = ov.type;
    const nb = root.querySelector('.full-body'); if (nb && ov.keepScroll !== false) nb.scrollTop = st;
    ov.keepScroll = true;
  }
  function openOverlay(o) { state.ui._overlay = Object.assign({ keepScroll: false }, o); render(); }
  function closeOverlay() { const t = state.ui._overlay && state.ui._overlay.type; state.ui._overlay = null; if (t !== 'scan') KeepAwake.off(); render(); }
  function awakeLabel() { return KeepAwake.mode ? '<span class="awake">● écran maintenu allumé</span>' : '<span class="xs muted">pense à ne pas verrouiller l\'écran</span>'; }

  /* ---------- Séance ---------- */
  function startSession() {
    if (!state.sport.active) { state.sport.active = newSession(state.sport.plan, todayISO()); state.sport.active.warmup = { done: {}, finished: false }; }
    save(); Beep.unlock();
    KeepAwake.on().then(() => renderOverlay());
    openOverlay({ type: 'session' });
  }
  function sessDefault(it, si, field) {
    const prev = previousPerf(state.sport.history, it.exId);
    if (field === 'reps') { if (prev && prev.item.sets[si] && prev.item.sets[si].reps) return prev.item.sets[si].reps; return it.min; }
    if (field === 'kg') return (prev && prev.item.sets[si] && prev.item.sets[si].kg) || it.kg || 12;
    return 0;
  }
  function warmupHTML(s) {
    const w = s.warmup; const tot = WARMUP.reduce((a, x) => a + x.d, 0);
    let h = '<div class="full"><div class="full-top"><button class="icon-btn" data-a="ov-close" aria-label="Réduire">⌄</button><div class="ttl"><b>Échauffement express</b><span>≈ ' + Math.round(tot / 60 * 10) / 10 + ' min · ' + awakeLabel() + '</span></div><button class="btn sm gray" data-a="wu-skip">Passer</button></div>';
    h += '<div class="timers" id="timers">' + timersHTML() + '</div><div class="full-body"><div class="card"><div class="small muted">Ouverture thoracique (pectus), épaules, poignets et activation du transverse. Touche ⏱ pour lancer le temps, ✓ quand c\'est fait.</div>';
    WARMUP.forEach((x, i) => {
      const done = !!w.done[i];
      h += '<div class="wu"><button class="check ' + (done ? 'on' : '') + '" data-a="wu-done" data-i="' + i + '"></button><div class="grow"><div class="t">' + esc(x.n) + ' <span class="pill">' + esc(x.txt) + '</span></div><div class="s">' + esc(x.cue) + '</div></div><button class="timer-chip" data-a="ctimer" data-sec="' + x.d + '" data-label="' + esc(x.n) + '">⏱ ' + x.d + ' s</button></div>';
    });
    h += '</div></div><div class="full-bottom"><button class="btn block" data-a="wu-finish">C\'est parti : 1er exercice →</button></div></div>';
    return h;
  }
  function sessionHTML() {
    const s = state.sport.active; if (!s) return '';
    if (s.warmup && !s.warmup.finished) return warmupHTML(s);
    const it = s.items[s.idx];
    const prev = previousPerf(state.sport.history, it.exId);
    const exIdx = state.sport.plan.findIndex(e => e.id === it.exId);
    const ex = state.sport.plan[exIdx] || {};
    let h = '<div class="full"><div class="full-top"><button class="icon-btn" data-a="ov-close" aria-label="Réduire">⌄</button><div class="ttl"><b>Séance</b><span data-since="' + s.start + '"></span> · ' + awakeLabel() + '</div><button class="btn sm" data-a="session-finish">Terminer</button></div>';
    h += '<div class="chips" style="padding:10px 16px 2px">' + s.items.map((x, i) => { const done = x.sets.every(z => z.done); return '<button class="ex-chip ' + (i === s.idx ? 'on' : done ? 'done' : '') + '" data-a="sess-go" data-i="' + i + '">' + (done ? '✓ ' : '') + esc(x.name.split(' ')[0]) + '</button>'; }).join('') + '</div>';
    h += '<div class="full-body"><div class="card"><div class="small muted">' + (s.idx + 1) + ' / ' + s.items.length + ' · ' + esc(it.name) + '</div><h2>' + esc(it.label) + (it.tempo ? ' · tempo 3 s' : '') + '</h2>' +
      '<div class="small">' + (it.kind === 'circuit' ? it.sets.length + ' tours · repos ' + restText(it.rest) + ' entre les tours' : it.sets.length + ' × ' + it.min + '–' + it.max + ' reps' + (it.perSide ? ' / bras' : '') + ' · repos ' + restText(it.rest)) + '</div>' +
      (ex.cue ? '<div class="tip small">💡 ' + esc(ex.cue) + '</div>' : '') +
      (exIdx >= 0 ? '<button class="btn tint sm mt" data-a="exsheet" data-i="' + exIdx + '">📖 Fiche : muscles, mouvement, posture</button>' : '') +
      (prev ? '<div class="prev mt">Séance précédente (' + esc(fmtDayDate(prev.date)) + ') : <b>' + esc(perfText(prev.item)) + '</b></div>' : '<div class="prev mt">Première fois : prends tes marques.</div>') + '</div>';
    const hold = state.ui._hold;
    if (hold && hold.item === s.idx) h += '<div class="card hold"><div class="small muted">' + esc(hold.label) + ' · objectif ' + hold.min + '–' + hold.max + ' s</div><div class="big" data-since-s="' + hold.start + '">0</div><div class="small muted">Côtes rentrées, bas du dos plaqué, respire.</div><button class="btn block mt" data-a="hold-stop">Stop</button></div>';
    h += '<div class="card">';
    if (it.kind === 'circuit') {
      it.sets.forEach((set, si) => {
        h += '<div class="b600 mt">Tour ' + (si + 1) + (set.done ? ' ✓' : '') + '</div>';
        it.stations.forEach(st => {
          const pv = prev && prev.item.sets[si] && prev.item.sets[si].vals ? prev.item.sets[si].vals[st.key] : null;
          const v = set.vals[st.key] != null ? set.vals[st.key] : (pv || st.min);
          h += '<div class="set ' + (set.done ? 'done' : '') + '"><div class="n"><b>' + esc(st.label) + '</b>' + st.min + '–' + st.max + ' s' + (pv ? ' · préc. ' + pv + ' s' : '') + '</div>' +
            '<div class="stepper"><button data-a="hv" data-s="' + si + '" data-k="' + st.key + '" data-d="-5">−</button><span class="v">' + v + '</span><button data-a="hv" data-s="' + si + '" data-k="' + st.key + '" data-d="5">+</button></div>' +
            '<button class="ok-btn" data-a="hold-start" data-s="' + si + '" data-k="' + st.key + '" aria-label="Chrono">⏱</button></div>';
        });
        h += '<button class="btn ' + (set.done ? 'gray' : '') + ' block" data-a="setdone" data-s="' + si + '">' + (set.done ? 'Tour validé ✓ (annuler)' : 'Valider le tour ' + (si + 1)) + '</button>';
      });
    } else {
      it.sets.forEach((set, si) => {
        const reps = set.reps != null ? set.reps : sessDefault(it, si, 'reps');
        const pv = prev && prev.item.sets[si] ? prev.item.sets[si] : null;
        h += '<div class="set ' + (set.done ? 'done' : '') + '"><div class="n"><b>Série ' + (si + 1) + '</b>' + (pv ? 'préc. ' + pv.reps + (it.usesKg && pv.kg ? '×' + pv.kg : '') : '') + '</div>' +
          '<div class="stepper"><button data-a="sv" data-s="' + si + '" data-f="reps" data-d="-1">−</button><span class="v">' + reps + '</span><button data-a="sv" data-s="' + si + '" data-f="reps" data-d="1">+</button></div>' +
          (it.usesKg ? '<div class="stepper kg"><button data-a="sv" data-s="' + si + '" data-f="kg" data-d="-1">−</button><span class="v">' + fmtN(set.kg != null ? set.kg : sessDefault(it, si, 'kg'), 1) + ' kg</span><button data-a="sv" data-s="' + si + '" data-f="kg" data-d="1">+</button></div>' : '') +
          '<button class="ok-btn" data-a="setdone" data-s="' + si + '" aria-label="Valider">✓</button></div>';
      });
      const th = progressionThreshold(Object.assign({}, ex, { variant: it.variant }));
      if (th && it.sets.every(z => z.done) && it.sets.every(z => (z.reps || 0) >= th)) h += '<div class="tip small">📈 ' + th + ' reps propres sur toutes tes séries : une progression te sera proposée à la fin de la séance.</div>';
    }
    h += '</div></div>';
    const rest = s.rest && s.rest.end > Date.now() ? s.rest : null;
    h += '<div class="full-bottom">';
    if (rest) h += '<div class="rest"><div><div class="xs muted">Repos</div><div class="big" data-end="' + rest.end + '" data-kind="rest"></div></div><div class="track"><i data-progress-end="' + rest.end + '" data-total="' + rest.total + '"></i></div><button class="btn sm gray" data-a="rest-add">+15 s</button><button class="btn sm" data-a="rest-skip">Passer</button></div>';
    else { const last = s.idx === s.items.length - 1; h += '<div class="row"><button class="btn gray" data-a="sess-go" data-i="' + Math.max(0, s.idx - 1) + '" ' + (s.idx === 0 ? 'disabled' : '') + '>←</button>' + (last ? '<button class="btn grow" data-a="session-finish">Terminer la séance</button>' : '<button class="btn grow" data-a="sess-go" data-i="' + (s.idx + 1) + '">Exercice suivant →</button>') + '</div>'; }
    return h + '</div></div>';
  }
  function finishSession() {
    const s = state.sport.active; if (!s) return;
    const doneSets = s.items.reduce((a, it) => a + it.sets.filter(x => x.done).length, 0);
    if (!doneSets) { state.sport.active = null; save(); state.ui._overlay = null; KeepAwake.off(); render(); toast('Séance annulée (aucune série validée)'); return; }
    const sugg = progressionSuggestions(s, state.sport.plan);
    const durationMin = Math.max(1, Math.round((Date.now() - s.start) / 60000));
    state.sport.history.push({ id: s.id, date: s.date, start: s.start, durationMin, items: s.items.map(it => Object.assign({}, it)) });
    sugg.forEach(n => { state.sport.suggestions = state.sport.suggestions.filter(o => !(o.exId === n.exId && o.station === n.station)); state.sport.suggestions.push(n); });
    state.sport.active = null; state.ui._hold = null; state.ui._overlay = null;
    KeepAwake.off(); save(); render();
    openSheet('<h2>Séance terminée 💪</h2><div class="small muted">' + durationMin + ' min · ' + doneSets + ' séries validées</div>' +
      (sugg.length ? '<div class="sec-title">Progression</div>' + sugg.map(x => '<div class="tip small">📈 ' + esc(x.text) + '</div>').join('') + '<div class="xs muted mt">Applique-les depuis l\'onglet Sport.</div>' : '<div class="tip small">Dès que tu atteins le seuil de reps sur toutes tes séries, l\'app te proposera de progresser.</div>') +
      '<button class="btn block mt" data-a="close">OK</button>');
  }
  /* ---------- Mode cuisine ---------- */
  function cookHTML() {
    const ov = state.ui._overlay; const pd = planDayFor(ov.date); if (!pd) return '';
    const slot = ov.slot || 'din';
    const meal = pd.meals.find(m => m.slot === slot); if (!meal) return '';
    const reheat = slot === 'dej';
    const steps = mealSteps(meal, reheat ? 'reheat' : 'cook');
    const qty = slot === 'din' ? (meal.cookTotals || {}) : Object.fromEntries(meal.items.map(i => [i.id, i.g || 0]));
    const doneSteps = ov.done || {};
    let h = '<div class="full"><div class="full-top"><button class="icon-btn" data-a="ov-close" aria-label="Fermer">✕</button><div class="ttl"><b>' + (reheat ? 'Réchauffer · ' : '') + esc(meal.tpl.n) + '</b>' + awakeLabel() + '</div></div>';
    h += '<div class="timers" id="timers">' + timersHTML() + '</div>';
    h += '<div class="full-body"><div class="card"><div class="small muted">' + (reheat ? 'Ta boîte de ce midi' : slot === 'din' ? 'Quantités pour ' + (meal.nextLunch ? '2 portions (ce soir + demain midi)' : '1 portion') : 'Ta portion') + '</div><div class="ing">' +
      meal.items.filter(i => i.role !== 'S').map(it => '<button class="cell tap" data-a="prod" data-id="' + it.id + '" data-g="' + (it.g || 0) + '">' + thumb(it.id) + '<span class="n">' + esc(it.pr.n) + '</span><span class="q small">' + esc(fmtQty(it.pr, qty[it.id] || it.g, { noCooked: true })) + '</span></button>').join('') +
      (reheat ? '' : meal.items.filter(i => i.role === 'S').map(it => '<div class="cell"><span class="n small">' + esc(it.pr.n) + '</span><span class="q small">' + esc(it.txt) + '</span></div>').join('')) + '</div></div>';
    let n = 0;
    h += '<div class="card">' + steps.map((st, i) => {
      if (st.indexOf('## ') === 0) return '<div class="cook-h">' + esc(st.slice(3)) + '</div>';
      n++;
      const m = /^Taque (\d)\s*—\s*/.exec(st);
      let txt = esc(m ? st.slice(m[0].length) : st);
      const label = (m ? 'Taque ' + m[1] + ' · ' : '') + 'étape ' + n;
      txt = txt.replace(/(\d+)(?:\s*[–-]\s*(\d+))?\s*min\b/g, (all, a) => '<button class="timer-chip" data-a="ctimer" data-sec="' + (+a * 60) + '" data-label="' + esc(label) + '">⏱ ' + all + '</button>');
      txt = txt.replace(/\b(\d+)\s*s\b(?![a-zé])/g, (all, a) => '<button class="timer-chip" data-a="ctimer" data-sec="' + (+a) + '" data-label="' + esc(label) + '">⏱ ' + all + '</button>');
      txt = txt.replace(/(feu [a-zé-]+ \(\d+ sur \d+\))/g, '<b class="heat">$1</b>');
      return '<div class="step-c ' + (doneSteps[i] ? 'done' : '') + '"><button class="num" data-a="cstep" data-i="' + i + '">' + (doneSteps[i] ? '✓' : n) + '</button><div class="txt">' + (m ? '<span class="taque t' + m[1] + '">Taque ' + m[1] + '</span><br>' : '') + txt + '</div></div>';
    }).join('') + '</div>';
    if (meal.tpl.tip && !reheat) h += '<div class="tip">💡 ' + esc(meal.tpl.tip) + '</div>';
    h += '<div class="xs muted mt">Une action par étape : touche le numéro quand c\'est fait. Touche un temps (⏱) pour lancer le minuteur. Taques électriques : elles mettent 2–3 min à chauffer et restent chaudes après extinction, d\'où les consignes « retire de la taque ».</div></div></div>';
    return h;
  }
  function timersHTML() {
    const ts = state.timers;
    if (!ts.length) return '<span class="xs muted" style="padding:6px 2px">Aucun minuteur en cours.</span>';
    return ts.map(t => '<div class="timer ' + (t.end <= Date.now() ? 'end' : '') + '" data-a="tdismiss" data-id="' + t.id + '"><b data-end="' + t.end + '" data-kind="timer" data-id="' + t.id + '"></b><span>' + esc(t.label) + ' · ✕</span></div>').join('');
  }
  /* ---------- Scanner ---------- */
  function scanHTML() {
    return '<div class="full" style="background:#000"><div class="full-top" style="background:rgba(0,0,0,.6);border:0;color:#fff"><button class="icon-btn" style="background:rgba(255,255,255,.2);color:#fff" data-a="ov-close">✕</button><div class="ttl"><b>Scanner un code-barres</b><span style="color:#ccc">EAN-13 ou EAN-8</span></div></div>' +
      '<div class="scan-wrap"><video id="scan-video" playsinline muted autoplay></video><div class="scan-frame" id="scan-frame"></div><div class="scan-msg" id="scan-msg">Place le code-barres dans le cadre, à 10–15 cm.</div><div class="scan-tools" id="scan-tools"></div></div>' +
      '<div style="padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:#111;display:flex;gap:8px"><label class="btn gray grow" style="position:relative;color:#fff;background:#333">📷 Photo du code<input type="file" accept="image/*" capture="environment" data-c="scanphoto" style="position:absolute;inset:0;opacity:0"></label><button class="btn gray grow" style="color:#fff;background:#333" data-a="scan-manual">⌨︎ Saisir</button></div></div>';
  }
  function startScan() {
    const v = $('#scan-video'), msg = $('#scan-msg'), frame = $('#scan-frame');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { msg.textContent = 'Caméra indisponible ici : utilise « Photo du code » ou « Saisir ».'; return; }
    Scanner.start(v, frame, code => onScanned(code), err => { msg.textContent = 'Caméra refusée ou indisponible (' + (err && err.name || 'erreur') + '). Utilise « Photo du code » ou « Saisir ».'; },
      caps => { const t = $('#scan-tools'); if (!t) return; t.innerHTML = (caps.torch ? '<button data-a="scan-torch" aria-label="Lampe">🔦</button>' : '') + (caps.zoom ? '<button data-a="scan-zoom" aria-label="Zoom">2×</button>' : ''); });
  }
  function onScanned(code) {
    const frame = $('#scan-frame'), msg = $('#scan-msg');
    if (frame) frame.classList.add('ok');
    if (msg) msg.textContent = '✓ ' + code;
    Beep.play(1); if (navigator.vibrate) navigator.vibrate(60);
    const ov = state.ui._overlay || {}; const target = ov.target; const purpose = ov.purpose;
    setTimeout(() => { state.ui._overlay = null; Scanner.stop(); render(); offLookup(target, code, purpose); }, 350);
  }

  /* ---------------------------------------------------------------------
   * ONGLET RÉGLAGES
   * --------------------------------------------------------------------- */
  function viewReglages() {
    const pf = state.profile;
    const standalone = window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
    let h = header('Réglages', 'Version ' + APP_LABEL + ' (' + APP_VERSION + ')');
    h += '<main><div class="card"><div class="row"><div class="grow"><div class="kicker">Version installée</div><div class="hero-k">' + APP_LABEL + '</div></div><span class="pill">✓ à jour</span></div></div>' + backupBanner();
    if (!standalone) h += '<div class="banner info"><span style="font-size:22px">📲</span><div class="grow small"><b>Installe l\'app</b>Dans Safari : Partager → « Sur l\'écran d\'accueil ».</div></div>';
    const when = state.lastBackup ? new Date(state.lastBackup).toLocaleString('fr-BE', { dateStyle: 'medium', timeStyle: 'short' }) : 'jamais';
    h += '<div class="sec-title"><b>💾 Sauvegarde</b></div><div class="card" style="margin-top:0"><div class="small">Dernière sauvegarde : <b>' + esc(when) + '</b></div><div class="xs muted">Données et photos restent sur ton iPhone. Exporte chaque semaine : 1 clic, puis « Enregistrer dans Fichiers ».</div>' +
      '<button class="btn block" data-a="export">Exporter une sauvegarde</button><button class="btn gray block" data-a="import">Importer une sauvegarde</button></div>';
    h += '<div class="sec-title"><b>Apparence</b></div><div class="group"><div class="cell"><div class="seg grow">' + [['auto', 'Auto'], ['light', 'Clair'], ['dark', 'Sombre']].map(t => '<button class="' + (state.ui.theme === t[0] ? 'on' : '') + '" data-a="theme" data-t="' + t[0] + '">' + t[1] + '</button>').join('') + '</div></div></div>';
    const T = { repos: dayTargets(state, 'repos'), muscu: dayTargets(state, 'muscu'), marche: dayTargets(state, 'marche') };
    const locked = pf.mode !== 'seche';
    h += '<div class="sec-title"><b>🎯 Objectifs</b><span>' + esc(modeLabel()) + '</span></div><div class="card" style="margin-top:0">' +
      '<div class="seg"><button class="' + (pf.phase !== 2 ? 'on' : '') + '" data-a="phase" data-p="1">Phase 1 · sem. 1–4</button><button class="' + (pf.phase === 2 ? 'on' : '') + '" data-a="phase" data-p="2">Phase 2 · mois 2–3</button></div>' +
      '<div class="xs muted mt">La Phase 2 t\'est proposée automatiquement si ta perte passe sous 300 g par semaine pendant 2 semaines (Sport → Progrès).</div>' +
      '<div class="row mt"><button class="btn gray" data-a="adj" data-d="-50" ' + (locked ? 'disabled' : '') + '>−50</button><div class="grow center"><div style="font-size:22px;font-weight:800">' + (pf.kcalAdjust > 0 ? '+' : '') + pf.kcalAdjust + ' kcal</div><div class="xs muted">réglage manuel, glucides uniquement</div></div><button class="btn gray" data-a="adj" data-d="50" ' + (locked ? 'disabled' : '') + '>+50</button></div>' +
      (pf.kcalAdjust ? '<div class="center"><button class="link-btn" data-a="adj" data-d="0">Remettre à 0</button></div>' : '') +
      '<table class="kv mt"><tr><td>Jour</td><td><b>kcal</b> · P · L · G</td></tr>' + ['repos', 'muscu', 'marche'].map(k => '<tr><td>' + TYPE_ICON[k] + ' ' + TYPE_NAME[k] + '</td><td><b>' + T[k].kcal + '</b> · ' + T[k].p + ' · ' + T[k].f + ' · ' + T[k].c + ' g' + (T[k].floored ? ' <span class="b est">plancher</span>' : '') + '</td></tr>').join('') + '</table>' +
      '<div class="grid2"><label class="f"><span>Protéines / jour</span><select data-c="pf" data-k="protG">' + [125, 126, 127, 128, 129, 130].map(v => '<option value="' + v + '" ' + (pf.protG == v ? 'selected' : '') + '>' + v + ' g</option>').join('') + '</select></label>' +
      '<label class="f"><span>Lipides / jour</span><select data-c="pf" data-k="fatG">' + [45, 46, 47, 48, 49, 50].map(v => '<option value="' + v + '" ' + (pf.fatG == v ? 'selected' : '') + '>' + v + ' g</option>').join('') + '</select></label></div>' +
      '<div class="xs muted">Jamais sous 1 500 kcal. Protéines fixes tous les jours.</div>' +
      '<h3>Mode</h3><div class="seg"><button class="' + (pf.mode === 'seche' ? 'on' : '') + '" data-a="mode" data-m="seche">Sèche</button><button class="' + (pf.mode === 'maintien' ? 'on' : '') + '" data-a="mode" data-m="maintien">Pause maintien</button><button class="' + (pf.mode === 'reverse' ? 'on' : '') + '" data-a="mode" data-m="reverse">Sortie de sèche</button></div>' +
      '<div class="xs muted mt">Pause maintien : 4 à 5 jours à 2 050 kcal (glucides). Sortie de sèche : +100 kcal par semaine jusqu\'au maintien.</div>' +
      '<div class="grid2 mt">' + numField('Poids de référence (kg)', 'weightKg', pf.weightKg, 0.1, 40, 120) + numField('Poids objectif (kg)', 'goalWeight', pf.goalWeight || 55, 0.5, 40, 120) + '</div></div>';
    const sc = state.sched;
    const dial = +pf.dial || 6;
    h += '<div class="sec-title"><b>🍳 Mes taques électriques</b></div><div class="card" style="margin-top:0"><div class="small">Le bouton de mes taques va de 1 à :</div><div class="seg mt">' + [6, 9, 12].map(v => '<button class="' + (dial === v ? 'on' : '') + '" data-a="dial" data-v="' + v + '">' + v + '</button>').join('') + '</div>' +
      '<div class="xs muted mt">Les recettes affichent alors le bon chiffre : ' + ['doux', 'moyen', 'vif'].map(l => esc(heatText(l, state))).join(' · ') + '.</div></div>';
    h += '<div class="sec-title"><b>🔔 Rappels & widgets iPhone</b></div><div class="group"><div class="cell"><span class="grow">Ton prénom (accueil)</span><input type="text" style="max-width:150px" value="' + esc(pf.name || '') + '" placeholder="facultatif" data-c="pname"></div>' +
      '<button class="cell tap" data-a="rem-open"><span>🔔</span><div class="grow"><div class="t">Rappels natifs, préréglages, widgets</div><div class="s">Scriptable (gratuit, sans Mac) ou calendrier .ics</div></div><span class="chev">›</span></button></div>';
    h += '<div class="sec-title"><b>⏰ Rythme & hydratation</b></div><div class="group">' +
      '<div class="cell"><span class="grow">Réveil cible</span><input type="time" style="max-width:120px" value="' + esc(sc.targetWake) + '" data-c="targetwake"></div>' +
      '<div class="cell"><span class="grow">Sommeil visé</span><select style="max-width:120px" data-c="sleeph">' + [7, 7.5, 8, 8.5, 9].map(v => '<option value="' + v + '" ' + (sc.sleepH == v ? 'selected' : '') + '>' + fmtN(v, 1) + ' h</option>').join('') + '</select></div>' +
      '<div class="cell"><span class="grow">Objectif d\'eau</span><select style="max-width:120px" data-c="watergoal">' + [2200, 2300, 2400, 2500].map(v => '<option value="' + v + '" ' + (sc.waterGoal == v ? 'selected' : '') + '>' + fmtN(v / 1000, 1) + ' L</option>').join('') + '</select></div>' +
      '<div class="cell"><span class="grow">Stomach vacuum le matin</span><label class="toggle"><input type="checkbox" data-c="vacuum" ' + (sc.vacuum ? 'checked' : '') + '><span></span></label></div></div>';
    h += '<div class="sec-title"><b>🦁 Carte SuperPlus</b></div><div class="card" style="margin-top:0"><select data-c="pf" data-k="superplus">' + [['gratuite', 'Gratuite (avec personnalisation)'], ['familles', 'Familles (payante)'], ['aucune', 'Pas de carte']].map(o => '<option value="' + o[0] + '" ' + (pf.superplus === o[0] ? 'selected' : '') + '>' + o[1] + '</option>').join('') + '</select>' +
      '<div class="xs muted mt">Gratuite : −10 % sur fruits et légumes Nutri-Score A/B et gamme végétale Delhaize. Familles : −10 % sur tout A/B.</div></div>';
    h += '<div class="sec-title"><b>📅 Semaine de repas</b></div><div class="card" style="margin-top:0"><div class="small muted">Dîners : ' + plan.dinners.map(id => esc(DINNERS.find(d => d.id === id).n.split(',')[0])).join(' → ') + '</div>' +
      '<button class="btn gray block" data-a="reroll">🔀 Autre combinaison de dîners</button><button class="btn gray block" data-a="newweek">⏭ Passer à la semaine suivante</button>' +
      '<label class="row mt small"><span class="toggle"><input type="checkbox" data-c="autocheap" ' + (pf.autoCheapest !== false ? 'checked' : '') + '><span></span></span><span class="grow">Choisir automatiquement le meilleur format (prix, composition, SuperPlus)</span></label></div>';
    h += '<details class="more mt2"><summary>🧭 Ordre des rayons en magasin</summary><div class="group">' + state.aisleOrder.map((rid, i) => '<div class="cell"><span class="grow">' + (RAYON_EMOJI[rid] || '') + ' ' + esc(RAYONS.find(r => r.id === rid).n) + '</span><button class="icon-btn" data-a="aisle" data-i="' + i + '" data-d="-1" ' + (i === 0 ? 'disabled' : '') + '>↑</button><button class="icon-btn" data-a="aisle" data-i="' + i + '" data-d="1" ' + (i === state.aisleOrder.length - 1 ? 'disabled' : '') + '>↓</button></div>').join('') + '</div></details>';
    h += '<div class="sec-title"><b>ℹ️ À propos</b></div><div class="card" style="margin-top:0"><div class="xs muted">Prix relevés sur delhaize.be le ' + esc(fmtDayDate(CATALOGUE_DATE)) + '. Macros moyennes tant que le produit n\'est pas scanné. Photos et infos détaillées : Open Food Facts ou tes photos. Tout fonctionne hors connexion, sauf Open Food Facts et les vidéos.</div>' +
      '<button class="btn tint block" data-a="goto-cat">🏷️ Ouvrir le catalogue</button><button class="btn red block" data-a="reset">Tout réinitialiser</button></div>';
    return h + '</main>';
  }
  function numField(label, k, v, step, min, max) { return '<label class="f"><span>' + label + '</span><input type="number" inputmode="decimal" step="' + step + '" min="' + min + '" max="' + max + '" value="' + v + '" data-c="pf" data-k="' + k + '"></label>'; }

  /* =====================================================================
   * SAUVEGARDE (avec photos)
   * ===================================================================== */
  async function doExport() {
    const photos = {};
    try { for (const k of await PhotoDB.keys()) { const b = await PhotoDB.get(k); if (b) photos[k] = await blobToDataURL(b); } } catch (e) { /* pas de photos */ }
    const data = JSON.stringify({ app: 'ma-seche', version: APP_VERSION, exportedAt: new Date().toISOString(), state, photos }, noTemp);
    const name = 'ma-seche-sauvegarde-' + todayISO() + '.json';
    const file = new File([data], name, { type: 'application/json' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Sauvegarde Ma sèche' }); markBackup(); return; } }
    catch (e) { if (e && e.name === 'AbortError') { toast('Sauvegarde annulée.'); return; } }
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
        const np = js.photos ? Object.keys(js.photos).length : 0;
        openSheet('<h2>Restaurer cette sauvegarde ?</h2><p>Sauvegarde du <b>' + esc(when) + '</b>' + (np ? ' (' + np + ' photo' + (np > 1 ? 's' : '') + ')' : '') + '. Elle remplacera toutes les données actuelles.</p><button class="btn block" data-a="confirmimport">Restaurer</button><button class="btn gray block" data-a="close">Annuler</button>');
      } catch (e) { toast('Ce fichier n\'est pas une sauvegarde Ma sèche.'); }
    };
    rd.readAsText(file);
  }
  async function confirmImport() {
    const js = state.ui._pendingImport; if (!js) return;
    state = migrate(js.state); state.lastBackup = js.exportedAt; state.ui.seenVersion = APP_VERSION;
    if (js.photos) {
      try { await PhotoDB.clear(); Object.keys(PHOTO_URLS).forEach(k => { URL.revokeObjectURL(PHOTO_URLS[k]); delete PHOTO_URLS[k]; }); for (const k of Object.keys(js.photos)) { const b = await dataURLToBlob(js.photos[k]); await PhotoDB.put(k, b); PHOTO_URLS[k] = URL.createObjectURL(b); } }
      catch (e) { toast('Photos non restaurées (stockage indisponible).'); }
    }
    save(); closeSheet(); render(); toast('Sauvegarde restaurée ✓');
  }

  /* =====================================================================
   * RAPPELS & WIDGETS (V3.3)
   * Préréglages 1 toucher, personnalisation complète, export vers Scriptable
   * (widget + notifications natives) et fichier .ics en secours.
   * ===================================================================== */
  const REM_PRESETS = {
    type: { label: 'Journée type 7h30', icon: '☀️', wake: '07:30', dt: 'repos', desc: 'Repas, eau hors repas, caféine 14h, coucher' },
    muscu: { label: 'Jour de muscu', icon: '🏋️', wake: '07:30', dt: 'muscu', desc: '+ collation pré-séance et séance' },
    marche: { label: 'Jour de grosse marche', icon: '🚶', wake: '07:30', dt: 'marche', desc: '+ départ marche, gourde pleine' },
    decale: { label: 'Réveil décalé', icon: '😴', wake: '09:30', dt: 'repos', desc: 'Tout se recale sur un lever à 9h30' }
  };
  const REM_KEYS = ['type', 'muscu', 'marche', 'decale'];
  const WD_SHORT = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  const MEAL_BODY = { pdj: 'Ouvre Ma sèche : ta portion est prête dans l\'onglet Repas.', dej: 'La boîte d\'hier soir : réchauffe-la jusqu\'à ce que ce soit brûlant.', col: 'Petite collation protéinée.', din: 'C\'est l\'heure de cuisiner (dîner + boîte de demain).' };
  /* Réveil prévu d'un jour : celui du préréglage de rappels de ce jour (sinon le réveil cible) */
  function plannedWake(date, fallback) {
    if (!state.rem || !state.rem.presets || !state.rem.week) return fallback;
    const k = state.rem.week[parseDate(date).getDay()]; const P = k && state.rem.presets[k];
    return P && parseHM(P.wake) != null ? parseHM(P.wake) : fallback;
  }
  function remLabel(k) { const r = remState(); return k === 'type' ? 'Journée type ' + hm(parseHM(r.presets.type.wake) || 450) : REM_PRESETS[k].label; }
  function remGenerate(key) {
    const P = REM_PRESETS[key]; const wakeStr = key === 'decale' ? P.wake : (state.sched.targetWake || P.wake); const wake = parseHM(wakeStr);
    const sch = buildSchedule({ wake, targetWake: (parseHM(state.sched.targetWake) || 450), sleepH: state.sched.sleepH, sportMode: 'soir', isMuscu: P.dt === 'muscu', isMarche: P.dt === 'marche', waterGoal: state.sched.waterGoal, vacuum: state.sched.vacuum });
    const base = buildSchedule({ wake, targetWake: (parseHM(state.sched.targetWake) || 450), sleepH: state.sched.sleepH, sportMode: 'soir', isMuscu: false, isMarche: false, waterGoal: state.sched.waterGoal });
    const out = [];
    sch.items.forEach(it => {
      const off = it.t - wake;
      if (it.kind === 'water' && !/séance/.test(it.sub || '')) { const bm = base.waterMarks[it.wi]; if (bm) it = Object.assign({}, it, { ml: bm.ml }); }
      if (it.kind === 'wake') out.push({ id: 'wake', on: true, mode: 'rel', off, at: hm(it.t), title: '☀️ Réveil', body: 'Un grand verre d\'eau, puis 10 min de lumière du jour.' });
      else if (it.kind === 'vacuum') out.push({ id: 'vacuum', on: true, mode: 'rel', off, at: hm(it.t), title: '🫁 Stomach vacuum', body: '4 à 5 × 15–20 s, à jeun.' });
      else if (it.kind === 'meal') out.push({ id: it.slot, on: true, mode: 'rel', off, at: hm(it.t), title: it.icon + ' ' + it.title, body: it.sub || MEAL_BODY[it.slot] || '' });
      else if (it.kind === 'sport') out.push({ id: 'sport', on: true, mode: 'rel', off: off - 10, at: hm(it.t - 10), title: '🏋️ Séance dans 10 min', body: 'Tenue, gourde, haltères. Échauffement d\'abord.' });
      else if (it.kind === 'walk') out.push({ id: 'walk', on: true, mode: 'rel', off: off - 15, at: hm(it.t - 15), title: '🚶 Grosse marche dans 15 min', body: 'Gourde pleine, chaussures, 6–7 km/h.' });
      else if (it.kind === 'water') out.push({ id: 'water' + it.wi, on: true, mode: 'rel', off, at: hm(it.t), title: '💧 Eau : ' + it.ml + ' ml', body: it.sub + ' — en dehors des repas.' });
      else if (it.kind === 'reminder' && /caf/i.test(it.title)) out.push({ id: 'cafe', on: true, mode: 'abs', off, at: '14h00', title: '☕ Stop caféine', body: 'Plus de café, thé noir ni cola après 14h (sommeil).' });
      else if (it.kind === 'reminder') out.push({ id: 'ecrans', on: true, mode: 'rel', off, at: hm(it.t), title: '📵 Réduis les écrans', body: it.sub || '' });
      else if (it.kind === 'bed') out.push({ id: 'bed', on: true, mode: 'rel', off, at: hm(it.t), title: '🌙 Au lit', body: '8 h de sommeil avant le réveil.' });
    });
    return { wake: wakeStr, items: out };
  }
  function remDefaultWeek() {
    const m = {};
    [0, 1, 2, 3, 4, 5, 6].forEach(i => { const t = state.week.dayTypes[WEEKDAY_KEYS[i]] || 'repos'; m[i] = t === 'muscu' ? 'muscu' : t === 'marche' ? 'marche' : 'type'; });
    return m;
  }
  function remState() {
    const r = state.rem = state.rem || {};
    r.presets = r.presets || {};
    REM_KEYS.forEach(k => { if (!r.presets[k] || !Array.isArray(r.presets[k].items)) r.presets[k] = remGenerate(k); });
    if (!r.week) r.week = remDefaultWeek();
    if (!r.edit || !REM_PRESETS[r.edit]) r.edit = 'type';
    return r;
  }
  function remTime(preset, it) {
    if (it.mode === 'abs') return parseHM(it.at) != null ? parseHM(it.at) : 0;
    return (((parseHM(preset.wake) || 450) + (+it.off || 0)) % 1440 + 1440) % 1440;
  }
  /* Rappels actifs d'un jour de la semaine (0 = dimanche) */
  function remindersFor(wd) {
    const r = remState(); const key = r.week[wd] || 'type'; const P = r.presets[key];
    return P.items.filter(it => it.on).map(it => ({ id: it.id, t: remTime(P, it), title: it.title, body: it.body, preset: key })).sort((a, b) => a.t - b.t);
  }
  function remindersToday(date) { return remindersFor(parseDate(date).getDay()); }
  /* Regroupe : identique les 7 jours → 1 rappel quotidien ; sinon → hebdomadaire par jour (limite iOS : 64) */
  function remNotifList() {
    const per = [0, 1, 2, 3, 4, 5, 6].map(d => remindersFor(d));
    const keyOf = x => x.t + '|' + x.title + '|' + x.body;
    const out = []; const daily = new Set();
    per[0].forEach(x => { const k = keyOf(x); if (per.every(list => list.some(y => keyOf(y) === k))) { daily.add(k); out.push({ id: 'd-' + x.id + '-' + x.t, h: Math.floor(x.t / 60), m: x.t % 60, wd: 0, title: x.title, body: x.body }); } });
    per.forEach((list, d) => list.forEach(x => { if (!daily.has(keyOf(x))) out.push({ id: 'w' + (d + 1) + '-' + x.id + '-' + x.t, h: Math.floor(x.t / 60), m: x.t % 60, wd: d + 1, title: x.title, body: x.body, water: /^💧/.test(x.title) }); }));
    let dropped = 0;
    const r = remState(); const freq = {}; [0, 1, 2, 3, 4, 5, 6].forEach(d => { freq[r.week[d]] = (freq[r.week[d]] || 0) + 1; });
    const rarity = o => freq[r.week[o.wd - 1]] || 0;
    while (out.length > 60) {
      let best = -1;
      out.forEach((o, i) => { if (o.water && o.wd > 0 && (best < 0 || rarity(o) < rarity(out[best]) || (rarity(o) === rarity(out[best]) && i > best))) best = i; });
      if (best < 0) break; out.splice(best, 1); dropped++;
    }
    if (out.length > 60) { dropped += out.length - 60; out.length = 60; }
    out.forEach(o => { delete o.water; });
    return { list: out, dropped, daily: out.filter(o => !o.wd).length };
  }
  /* Données pour le widget : 7 jours à partir d'aujourd'hui */
  function widgetPayload() {
    const r = remState(); const days = [];
    for (let i = 0; i < 7; i++) {
      const date = addDays(todayISO(), i); const wd = parseDate(date).getDay();
      const type = dayTypeFor(date); const tg = dayTargets(state, type);
      const P = r.presets[r.week[wd] || 'type'];
      let wake = parseHM(P.wake) || 450;
      if (i === 0 && parseHM(dayRec(date).wake) != null) wake = parseHM(dayRec(date).wake);
      const rec = state.days[date];
      const sch = buildSchedule({ wake, targetWake: (parseHM(state.sched.targetWake) || 450), sleepH: state.sched.sleepH, sportMode: (rec && rec.sportMode) || 'soir', isMuscu: type === 'muscu', isMarche: type === 'marche' || type === 'marche2', waterGoal: state.sched.waterGoal, vacuum: false });
      const pd = planDayFor(date);
      const meals = sch.items.filter(it => it.kind === 'meal').map(it => { const m = pd && pd.meals.find(x => x.slot === it.slot); return { s: it.slot, t: it.t, l: SLOT_NAMES[it.slot], n: m ? m.tpl.n : (isWeekendSouple(date) ? 'Week-end souple' : it.title), k: m ? r0(m.mac.kcal) : 0 }; });
      const sp = sch.items.find(it => it.kind === 'sport' || it.kind === 'walk');
      days.push({ d: date, type, icon: TYPE_ICON[type], label: TYPE_NAME[type], kcal: tg.kcal, p: r0(tg.p), c: r0(tg.c), f: r0(tg.f), water: state.sched.waterGoal, meals, sport: sp ? { t: sp.t, icon: sp.icon, title: sp.kind === 'sport' ? 'Muscu' : 'Marche' } : null });
    }
    const date = todayISO(); const e = eatenMacros(date); const rec = dayRec(date);
    return { v: 1, app: 'Ma sèche', gen: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 19), days, snap: { d: date, kcal: r0(e.kcal), p: r0(e.p), c: r0(e.c), f: r0(e.f), water: r0(rec.water), eaten: Object.keys(rec.eaten).filter(k => rec.eaten[k]) } };
  }
  function b64url(str) { const bytes = new TextEncoder().encode(str); let bin = ''; bytes.forEach(b => { bin += String.fromCharCode(b); }); return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  const SCRIPT_NAME = 'Ma seche';
  function scriptableURL(withNotif) {
    const data = widgetPayload();
    if (withNotif) data.notif = remNotifList().list;
    return 'scriptable:///run/' + encodeURIComponent(SCRIPT_NAME) + '?' + (withNotif ? '' : 'notif=0&') + 'd=' + b64url(JSON.stringify(data));
  }
  /* Fichier .ics (calendrier) : alarmes récurrentes, en secours */
  function icsText() {
    const { list } = remNotifList();
    const BY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
    const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const escI = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
    const fold = l => { const out = []; let s = l; while (s.length > 70) { out.push(s.slice(0, 70)); s = ' ' + s.slice(70); } out.push(s); return out.join('\r\n'); };
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ma seche//Rappels V3.3//FR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Ma sèche'];
    list.forEach(o => {
      let d = parseDate(todayISO());
      if (o.wd) { while (d.getDay() !== o.wd - 1) d.setDate(d.getDate() + 1); }
      const ds = fmtISO(d).replace(/-/g, '') + 'T' + String(o.h).padStart(2, '0') + String(o.m).padStart(2, '0') + '00';
      const end = new Date(d); end.setHours(o.h, o.m + 5, 0, 0);
      const de = fmtISO(end).replace(/-/g, '') + 'T' + String(end.getHours()).padStart(2, '0') + String(end.getMinutes()).padStart(2, '0') + '00';
      L.push('BEGIN:VEVENT', 'UID:' + o.id + '@ma-seche', 'DTSTAMP:' + stamp, 'DTSTART:' + ds, 'DTEND:' + de, 'RRULE:FREQ=' + (o.wd ? 'WEEKLY;BYDAY=' + BY[o.wd - 1] : 'DAILY'), fold('SUMMARY:' + escI(o.title)), fold('DESCRIPTION:' + escI(o.body)), 'TRANSP:TRANSPARENT',
        'BEGIN:VALARM', 'ACTION:DISPLAY', fold('DESCRIPTION:' + escI(o.title)), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
    });
    L.push('END:VCALENDAR');
    return L.join('\r\n') + '\r\n';
  }
  async function shareIcs() {
    const txt = icsText(); const name = 'ma-seche-rappels.ics';
    const file = new File([txt], name, { type: 'text/calendar' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Rappels Ma sèche' }); state.rem.lastIcs = new Date().toISOString(); save(); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(txt); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    state.rem.lastIcs = new Date().toISOString(); save();
  }
  let SCRIPT_TXT = null;
  function preloadScript() { if (SCRIPT_TXT) return; fetch('scriptable/ma-seche-widget.js').then(r => r.ok ? r.text() : null).then(t => { if (t) { SCRIPT_TXT = t; const ta = $('#script-ta'); if (ta) ta.value = t; } }).catch(() => {}); }
  function copyScript() {
    if (!SCRIPT_TXT) { toast('Script en cours de chargement… réessaie dans 1 s.'); preloadScript(); return; }
    const ta = $('#script-ta');
    const done = () => toast('Script copié ✓ Colle-le dans Scriptable.');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(SCRIPT_TXT).then(done).catch(() => { if (ta) { ta.focus(); ta.select(); document.execCommand('copy'); done(); } });
    else if (ta) { ta.focus(); ta.select(); document.execCommand('copy'); done(); }
  }
  function widgetPreviewHTML() {
    const p = widgetPayload(); const d = p.days[0]; const now = nowMin();
    const nx = d.meals.find(m => m.t > now && p.snap.eaten.indexOf(m.s) < 0) || (p.days[1] && p.days[1].meals[0]);
    const cd = nx ? (nx === d.meals.find(m => m === nx) ? untilTxt((nx.t - now) * 60000) : 'demain') : '';
    const pct = d.kcal ? Math.min(100, p.snap.kcal / d.kcal * 100) : 0;
    return '<div class="wprev">' +
      '<div class="wg"><div class="row" style="gap:4px"><span class="k grow">Ma sèche</span><span>' + d.icon + '</span></div><div class="muted2" style="margin-top:4px">Prochain · ' + (nx ? hm(nx.t) : '—') + '</div><div class="nm">' + esc(nx ? nx.n : 'Repas cochés ✓') + '</div><div class="big" style="color:#ff7a2e;font-size:18px">' + esc(cd) + '</div><div style="margin-top:auto"><b>' + p.snap.kcal + ' / ' + d.kcal + ' kcal</b><div class="bar" style="margin-top:4px"><i style="width:' + pct + '%"></i></div></div></div>' +
      '<div class="wg m"><div class="tk"><span style="font-size:10px;font-weight:800">PROCHAIN · ' + (nx ? hm(nx.t) : '—') + '</span><div class="nm">' + esc(nx ? nx.n : 'Repas cochés') + '</div><div class="big" style="margin-top:auto;font-size:18px">' + esc(cd) + '</div><span style="font-size:10px">' + esc(nx ? nx.l + (nx.k ? ' · ' + nx.k + ' kcal' : '') : '') + '</span></div>' +
      '<div class="col"><span class="k">' + d.icon + ' ' + esc(d.label) + '</span><b style="font-size:15px">' + p.snap.kcal + ' / ' + d.kcal + ' kcal</b><div class="bar"><i style="width:' + pct + '%"></i></div><span class="muted2">P ' + p.snap.p + '/' + d.p + ' · G ' + d.c + ' · L ' + d.f + '</span><span>💧 ' + fmtN(p.snap.water / 1000, 1) + ' / ' + fmtN(d.water / 1000, 1) + ' L</span><div class="bar"><i style="width:' + Math.min(100, p.snap.water / d.water * 100) + '%;background:#3fa7d6"></i></div><b>' + (d.sport ? d.sport.icon + ' ' + d.sport.title + ' ' + hm(d.sport.t) : '😴 Pas de séance') + '</b></div></div>' +
      '<div class="wg lock"><b>🍽 ' + esc(nx ? nx.l + ' · ' + hm(nx.t) : 'Journée bouclée') + '</b><span>' + esc(cd) + '</span><span class="muted2" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(nx ? nx.n : '') + '</span></div></div>';
  }
  function openRem() {
    preloadScript();
    const r = remState(); const key = r.edit; const P = r.presets[key]; const today = parseDate(todayISO()).getDay();
    const nl = remNotifList();
    let h = '<button class="icon-btn sheet-close" data-a="close">✕</button><h2>🔔 Rappels & widgets</h2>' +
      '<div class="small muted">Préréglages en 1 toucher, tout est modifiable. Les rappels sonnent app fermée via Scriptable (ou ton calendrier).</div>';
    h += '<div class="sec-title"><b>Préréglages</b><span>1 toucher</span></div><div class="presets">' + REM_KEYS.map(k => { const p = REM_PRESETS[k]; const days = [0, 1, 2, 3, 4, 5, 6].filter(d => r.week[d] === k).map(d => WD_SHORT[d]).join(' '); return '<button class="preset ' + (key === k ? 'on' : '') + '" data-a="rem-preset" data-k="' + k + '"><span class="pi">' + p.icon + '</span><b>' + esc(remLabel(k)) + '</b><span>' + esc(p.desc) + '</span><span>' + (days ? '📅 ' + days : 'non utilisé') + '</span></button>'; }).join('') + '</div>';
    h += '<div class="sec-title"><b>Ma semaine</b><button class="link-btn" data-a="rem-auto">Auto (planning sport)</button></div><div class="wd-pick">' + [1, 2, 3, 4, 5, 6, 0].map(d => '<button class="' + (r.week[d] === key ? 'on' : '') + '" data-a="rem-day" data-d="' + d + '" title="' + esc(REM_PRESETS[r.week[d]].label) + '">' + WD_SHORT[d] + '<br>' + REM_PRESETS[r.week[d]].icon + '</button>').join('') + '</div><div class="xs muted mt">Touche un jour pour lui appliquer « ' + esc(remLabel(key)) + ' ». Aujourd\'hui : ' + WD_SHORT[today] + '.</div>';
    h += '<div class="sec-title"><b>' + REM_PRESETS[key].icon + ' ' + esc(remLabel(key)) + '</b><button class="link-btn" data-a="rem-reset">Réinitialiser</button></div>' +
      '<div class="group"><div class="cell"><span class="grow">Réveil de ce préréglage</span><input type="time" style="max-width:120px" value="' + esc(P.wake) + '" data-c="rem-wake"></div><div class="cell"><span class="grow small muted">Les rappels « réveil + … » se décalent avec lui. Le stop caféine reste à 14h (heure fixe).</span></div></div>';
    h += '<div class="group mt">' + P.items.map((it, i) => '<div class="rem-row ' + (it.on ? '' : 'off') + '"><label class="toggle"><input type="checkbox" ' + (it.on ? 'checked' : '') + ' data-c="rem-on" data-i="' + i + '"><span></span></label><button class="rt" style="text-align:left" data-a="rem-edit" data-i="' + i + '"><b>' + esc(it.title) + '</b><span>' + (it.mode === 'abs' ? 'heure fixe' : 'réveil + ' + offTxt(it.off)) + ' · ' + esc(it.body).slice(0, 60) + '</span></button><span class="tm">' + hm(remTime(P, it)) + '</span></div>').join('') + '</div>' +
      '<div class="xs muted mt">Activer / couper un rappel s\'applique à tous les préréglages qui l\'ont.</div><button class="btn gray block" data-a="rem-add">＋ Ajouter un rappel</button>';
    h += '<div class="sec-title"><b>📲 Sur l\'iPhone</b><span>' + nl.list.length + ' rappels · ' + nl.daily + ' quotidiens</span></div>' +
      (nl.dropped ? '<div class="alert-or"><span>⚠️</span><div><b>Limite iOS : 64 rappels programmés</b>' + nl.dropped + ' rappels d\'eau retirés (d\'abord sur les jours au préréglage le plus rare). Un jour en « Réveil décalé » double presque le nombre de rappels : garde-le pour un seul jour, ou désactive quelques rappels d\'eau.</div></div>' : '') +
      '<button class="btn orange block" data-a="rem-send">Envoyer vers l\'iPhone (Scriptable) ↗</button>' +
      '<div class="xs muted mt">' + (r.lastSync ? 'Dernier envoi : ' + esc(new Date(r.lastSync).toLocaleString('fr-BE', { dateStyle: 'short', timeStyle: 'short' })) + '. ' : '') + 'À refaire après chaque changement de rappels ou nouvelle semaine.</div>' +
      '<button class="btn gray block" data-a="ics">📅 Exporter en calendrier (.ics) — secours</button>';
    h += '<div class="sec-title"><b>Aperçu des widgets</b><span>petit · moyen · verrouillé</span></div>' + widgetPreviewHTML();
    h += '<details class="more card"><summary>Installer en 2 minutes (une seule fois)</summary><ol class="guide-steps">' +
      '<li>App Store : installe <b>Scriptable</b> (gratuit, sans compte, pas besoin de Mac).</li>' +
      '<li>Touche <b>Copier le script</b> ci-dessous.</li>' +
      '<li>Ouvre Scriptable → <b>＋</b> en haut à droite → colle (appui long → Coller). Touche le titre « Untitled Script » et renomme-le exactement <b>Ma seche</b> (sans accent) → <b>Terminé</b>.</li>' +
      '<li>Reviens ici → <b>Envoyer vers l\'iPhone</b>. Scriptable s\'ouvre : autorise les notifications. Message « ✓ N rappels programmés ».</li>' +
      '<li>Widget : appui long sur l\'écran d\'accueil → <b>Modifier</b> → <b>Ajouter un widget</b> → Scriptable → petit ou moyen → Ajouter. Touche le widget → Script : <b>Ma seche</b>. Écran verrouillé : appui long → Personnaliser → widgets → Scriptable.</li>' +
      '<li>Ensuite : le compte à rebours avance tout seul. Pour mettre à jour eau / calories sur le widget : bouton <b>↻ Widget</b> sur l\'accueil (1 toucher, ne reprogramme pas les rappels).</li></ol>' +
      '<button class="btn block" data-a="copy-script">Copier le script</button><textarea id="script-ta" class="codebox mt" readonly rows="6" style="width:100%">' + esc(SCRIPT_TXT || 'Chargement…') + '</textarea>' +
      '<div class="xs muted mt">Les données vont dans iCloud Drive › Scriptable › ma-seche.json (ou sur l\'iPhone si iCloud est coupé). Rien n\'est envoyé ailleurs.</div></details>';
    h += '<details class="more card"><summary>Secours sans Scriptable : calendrier (.ics)</summary><ol class="guide-steps">' +
      '<li>Touche <b>Exporter en calendrier</b> → Enregistrer dans Fichiers (ou ouvre-le directement).</li>' +
      '<li>Ouvre le fichier : iOS propose « Ajouter tout » → choisis un calendrier dédié (ex. crée d\'abord un calendrier « Ma sèche » dans l\'app Calendrier).</li>' +
      '<li>Chaque rappel est un événement répété avec une alarme à l\'heure pile.</li>' +
      '<li>Pour modifier : supprime le calendrier « Ma sèche » puis réimporte, sinon les événements se doublent.</li></ol></details>';
    openSheet(h, 'rem');
  }
  NAMED_SHEETS.rem = openRem;
  function offTxt(off) { off = +off || 0; const s = off < 0 ? '−' : ''; off = Math.abs(off); return s + Math.floor(off / 60) + ' h ' + String(off % 60).padStart(2, '0'); }
  function openRemEdit(i, keep) {
    const r = remState(); const P = r.presets[r.edit]; const it = i === -1 ? { id: 'perso' + Date.now().toString(36), on: true, mode: 'abs', off: 0, at: '10h00', title: '⏰ Mon rappel', body: '' } : P.items[i];
    if (!keep || !state.ui._remEdit) state.ui._remEdit = { i, it: Object.assign({}, it) };
    const e = state.ui._remEdit.it;
    openSheet('<h2>' + (i === -1 ? 'Nouveau rappel' : 'Modifier le rappel') + '</h2>' +
      '<label class="f"><span>Titre (notification)</span><input type="text" id="re-title" value="' + esc(e.title) + '"></label>' +
      '<label class="f"><span>Texte</span><input type="text" id="re-body" value="' + esc(e.body) + '"></label>' +
      '<div class="seg mt"><button class="' + (e.mode === 'rel' ? 'on' : '') + '" data-a="re-mode" data-m="rel">Décalage après le réveil</button><button class="' + (e.mode === 'abs' ? 'on' : '') + '" data-a="re-mode" data-m="abs">Heure fixe</button></div>' +
      (e.mode === 'rel' ? '<div class="grid2 mt"><label class="f"><span>Heures</span><input type="number" inputmode="numeric" id="re-oh" value="' + Math.floor(Math.abs(e.off) / 60) * (e.off < 0 ? -1 : 1) + '"></label><label class="f"><span>Minutes</span><input type="number" inputmode="numeric" id="re-om" value="' + (Math.abs(e.off) % 60) + '"></label></div><div class="xs muted">Réveil ' + esc(P.wake) + ' + décalage. Négatif = avant le réveil.</div>'
        : '<label class="f mt"><span>Heure</span><input type="time" id="re-at" value="' + esc(hm(parseHM(e.at) || 600).replace('h', ':')) + '"></label>') +
      '<label class="row mt small"><span class="toggle"><input type="checkbox" id="re-all" ' + (s0all() ? 'checked' : '') + '><span></span></span><span class="grow">Appliquer aussi aux autres préréglages qui ont ce rappel (recommandé : moins de notifications à programmer)</span></label>' +
      '<button class="btn block mt" data-a="re-save">Enregistrer</button>' + (i >= 0 && /^perso/.test(e.id) ? '<button class="btn red block" data-a="re-del">Supprimer</button>' : '') + '<button class="btn gray block" data-a="rem-open">Annuler</button>');
  }
  function s0all() { const s = state.ui._remEdit; return !s || s.all !== false; }
  function readRemEdit() {
    const s = state.ui._remEdit; if (!s) return null; const e = s.it;
    const ra = $('#re-all'); if (ra) s.all = ra.checked;
    const t = $('#re-title'), b = $('#re-body'); if (t) e.title = t.value.trim() || e.title; if (b) e.body = b.value.trim();
    if (e.mode === 'rel' && $('#re-oh')) { const hh = parseInt($('#re-oh').value, 10) || 0; const mm = Math.abs(parseInt($('#re-om').value, 10) || 0); e.off = hh * 60 + (hh < 0 ? -mm : mm); }
    if (e.mode === 'abs' && $('#re-at') && $('#re-at').value) e.at = $('#re-at').value.replace(':', 'h');
    return s;
  }

  /* =====================================================================
   * ACTIONS
   * ===================================================================== */
  const today = () => todayISO();
  function applyRecoAction(act) {
    const [k, v] = act.split(':');
    if (k === 'phase') { state.profile.phase = +v; state.profile.kcalAdjust = 0; toast('Phase ' + v + ' activée'); }
    else if (k === 'adj') { const t = dayTargets(state, 'repos'); const d = +v; if (d < 0 && t.kcal + d < KCAL_FLOOR) { toast('Plancher de 1 500 kcal atteint'); return; } state.profile.kcalAdjust = (state.profile.kcalAdjust || 0) + d; toast((d > 0 ? '+' : '') + d + ' kcal de glucides'); }
    else if (k === 'mode') setMode(v);
    else if (k === 'walk2') {
      const dt = state.week.dayTypes; const order = ['mar', 'jeu', 'dim', 'lun', 'mer', 'ven'];
      const free = order.find(d => (dt[d] || 'repos') === 'repos'); if (free) { dt[free] = 'marche2'; toast('Marche modérée ajoutée le ' + WD_NAMES[free].toLowerCase()); }
    }
  }
  function setMode(m) {
    const pf = state.profile;
    if (m === 'maintien') { pf.maintienStart = todayISO(); pf.lastMaintien = todayISO(); }
    if (m === 'reverse' && pf.mode !== 'reverse') pf.reverseStart = state.week.start;
    pf.mode = m;
    toast(m === 'maintien' ? 'Pause maintien : 2 050 kcal/jour' : m === 'reverse' ? 'Sortie de sèche : +100 kcal par semaine' : 'Retour à la sèche');
  }
  const A = {
    /* V3.3 : accueil, rappels & widgets */
    gosearch: () => { state.ui.tab = 'courses'; state.ui.coursesView = 'catalogue'; save(); render(); window.scrollTo(0, 0); const i = $('#cat-search'); if (i) i.focus(); },
    goday: el => { const i = +el.dataset.i; if (i < DAY_KEYS.length) { state.ui.day = DAY_KEYS[i]; state.ui.tab = 'repas'; save(); render(); window.scrollTo(0, 0); } else toast('Samedi : week-end souple · grosse marche 🚶'); },
    tlf: el => { state.ui.tlf = el.dataset.f; save(); render(); },
    'rem-open': () => { state.ui._remEdit = null; openRem(); },
    'rem-preset': el => {
      const r = remState(); const k = el.dataset.k; r.edit = k;
      const dt = state.week.dayTypes; let days;
      if (k === 'muscu') days = [0, 1, 2, 3, 4, 5, 6].filter(d => dt[WEEKDAY_KEYS[d]] === 'muscu');
      else if (k === 'marche') days = [0, 1, 2, 3, 4, 5, 6].filter(d => dt[WEEKDAY_KEYS[d]] === 'marche');
      else if (k === 'decale') days = [parseDate(todayISO()).getDay()];
      else days = [0, 1, 2, 3, 4, 5, 6].filter(d => ['muscu', 'marche'].indexOf(dt[WEEKDAY_KEYS[d]]) < 0 && r.week[d] !== 'decale');
      days.forEach(d => { r.week[d] = k; });
      save(); render(); openRem();
      toast(remLabel(k) + (days.length ? ' → ' + days.map(d => WD_SHORT[d]).join(', ') : '') + ' ✓');
    },
    'rem-day': el => { const r = remState(); const d = +el.dataset.d; r.week[d] = r.week[d] === r.edit && r.edit !== 'type' ? 'type' : r.edit; save(); render(); openRem(); },
    'rem-auto': () => { const r = remState(); r.week = remDefaultWeek(); save(); render(); openRem(); toast('Jours calés sur ton planning sport ✓'); },
    'rem-reset': () => { const r = remState(); r.presets[r.edit] = remGenerate(r.edit); save(); render(); openRem(); toast('Préréglage réinitialisé'); },
    'rem-edit': el => openRemEdit(+el.dataset.i),
    'rem-add': () => openRemEdit(-1),
    're-mode': el => {
      const s = readRemEdit(); const r = remState(); const P = r.presets[r.edit]; const e = s.it; const m = el.dataset.m; if (e.mode === m) return;
      const t = remTime(P, e);
      if (m === 'abs') e.at = hm(t); else e.off = t - (parseHM(P.wake) || 450);
      e.mode = m; openRemEdit(s.i, true);
    },
    're-save': () => {
      const s = readRemEdit(); const r = remState(); const P = r.presets[r.edit]; if (s.i === -1) P.items.push(s.it); else P.items[s.i] = s.it;
      if (s.all !== false) REM_KEYS.forEach(k => { if (k === r.edit) return; const L = r.presets[k].items; const j = L.findIndex(x => x.id === s.it.id); const copy = Object.assign({}, s.it); if (j >= 0) L[j] = copy; else if (s.i === -1) L.push(copy); });
      state.ui._remEdit = null; save(); render(); openRem(); toast('Rappel enregistré ✓ Pense à « Envoyer vers l\'iPhone ».'); },
    're-del': () => { const s = state.ui._remEdit; const r = remState(); const id = r.presets[r.edit].items[s.i].id; REM_KEYS.forEach(k => { r.presets[k].items = r.presets[k].items.filter(x => x.id !== id); }); state.ui._remEdit = null; save(); render(); openRem(); },
    'rem-send': () => { const r = remState(); r.lastSync = new Date().toISOString(); save(); location.href = scriptableURL(true); },
    'widget-sync': () => { location.href = scriptableURL(false); toast('Ouverture de Scriptable… (installe-le via 🔔 si besoin)'); },
    ics: () => shareIcs(),
    'copy-script': () => copyScript(),
    tab: el => { state.ui.tab = el.dataset.t; save(); render(); window.scrollTo(0, 0); },
    seenversion: () => { state.ui.seenVersion = APP_VERSION; state.flags.weekOptimized = false; save(); render(); },
    day: el => { state.ui.day = el.dataset.k; save(); render(); },
    dtype: el => { state.week.dayTypes[el.dataset.k] = el.dataset.t; save(); render(); },
    'dtype-date': el => { const date = el.dataset.date; const i = daysBetween(state.week.start, date); const k = i >= 0 && i < DAY_KEYS.length ? DAY_KEYS[i] : weekdayKey(date); state.week.dayTypes[k] = el.dataset.t; save(); render(); },
    'week-optimal': () => { state.week.dayTypes = Object.assign({}, OPTIMAL_WEEK); save(); render(); toast('Semaine optimale : lun · mer · ven + marche le samedi'); },
    eat: el => {
      const date = el.dataset.date, slot = el.dataset.slot; const r = dayRec(date);
      const on = !r.eaten[slot]; r.eaten[slot] = on; applyInventory(date, slot, on ? 1 : -1);
      save(); render(); if (sheetOpen() && $('#sheet-card .meal')) openMealSheet(date, slot);
    },
    mealsheet: el => openMealSheet(el.dataset.date, el.dataset.slot),
    water: el => { const r = dayRec(today()); r.water = Math.max(0, (r.water || 0) + (+el.dataset.ml)); save(); render(); },
    wmark: el => { const r = dayRec(today()); const i = el.dataset.i; if (r.wdone[i]) { r.wdone[i] = false; r.water = Math.max(0, r.water - (+el.dataset.ml)); } else { r.wdone[i] = true; r.water += +el.dataset.ml; } save(); render(); },
    vacuum: () => { const r = dayRec(today()); r.vacuumDone = !r.vacuumDone; save(); render(); },
    wakenow: () => { const r = dayRec(today()); r.wake = hm(nowMin()).replace('h', ':'); save(); render(); toast('Journée recalée sur ' + hm(nowMin())); },
    sportmode: el => { dayRec(today()).sportMode = el.dataset.m; save(); render(); },
    // Suivi V5
    wstep: el => { const i = document.querySelector('input[data-c=weight]'); const v = Math.round((parseFloat(String(i.value).replace(',', '.')) + (+el.dataset.d)) * 10) / 10; i.value = v.toFixed(1); const b = document.querySelector('[data-a=wsave]'); if (b) { b.textContent = 'Enregistrer ' + fmtN(v, 1) + ' kg'; b.classList.remove('gray'); } },
    wsave: () => { const i = document.querySelector('input[data-c=weight]'); const v = parseFloat(String(i.value).replace(',', '.')); if (!(v > 30 && v < 200)) { toast('Poids invalide'); return; } const d = today(); state.log[d] = Object.assign(state.log[d] || {}, { w: Math.round(v * 10) / 10 }); state.profile.weightKg = Math.round(v * 10) / 10; save(); render(); toast('Poids enregistré ✓'); },
    log: el => { const d = today(); const k = el.dataset.k; const v = parseFloat(el.dataset.v); state.log[d] = Object.assign(state.log[d] || {}, { [k]: v }); save(); render(); },
    'checkin-open': () => openCheckin(),
    'day-open': () => openDaySheet(),
    showpast: () => { state.ui._showPast = !state.ui._showPast; render(); },
    'wd-cycle': el => { const k = el.dataset.k; const order = ['repos', 'muscu', 'marche', 'marche2']; const cur = state.week.dayTypes[k] || 'repos'; state.week.dayTypes[k] = order[(order.indexOf(cur) + 1) % order.length]; save(); render(); },
    histall: () => { state.ui._histAll = !state.ui._histAll; render(); },
    'log-del': el => { delete state.log[el.dataset.d]; save(); render(); },
    'reco-act': el => { applyRecoAction(el.dataset.act); state.recoDismiss[el.dataset.id] = today(); save(); render(); },
    'reco-dismiss': el => { state.recoDismiss[el.dataset.id] = today(); save(); render(); },
    // Extras
    'extra-open': () => openExtra(),
    'extra-add': () => {
      const kcal = parseFloat($('#x-kcal').value); if (!(kcal > 0)) { toast('Indique au moins les calories'); return; }
      const r = dayRec(today()); r.extras.push({ name: ($('#x-name').value || '').trim() || 'Extra', kcal, p: parseFloat($('#x-p').value) || 0, c: parseFloat($('#x-c').value) || 0, f: 0, at: Date.now() });
      save(); render(); openExtra(); toast('Ajouté à ta journée');
    },
    'extra-del': el => { const r = dayRec(today()); r.extras.splice(+el.dataset.i, 1); if (!r.extras.length) r.trim = 0; save(); render(); openExtra(); },
    'extra-cat': () => openSheet('<h2>Depuis le catalogue</h2><label class="f"><span>Produit</span><select id="xc-id">' + CATALOGUE.map(p => '<option value="' + p.id + '">' + esc(p.n) + '</option>').join('') + '</select></label><label class="f"><span>Quantité (g)</span><input id="xc-g" type="number" inputmode="numeric" value="100"></label><button class="btn block" data-a="extra-cat-add">Ajouter</button><button class="btn gray block" data-a="extra-open">Retour</button>'),
    'extra-cat-add': () => { const id = $('#xc-id').value, g = parseFloat($('#xc-g').value) || 0; const pr = getProduct(id, state); const k = g / 100; const r = dayRec(today()); r.extras.push({ name: pr.n + ' (' + g + ' g)', kcal: pr.m[0] * k, p: pr.m[1] * k, c: pr.m[2] * k, f: pr.m[3] * k, at: Date.now() }); save(); render(); openExtra(); },
    'extra-off-add': () => { const o = state.ui._xoff; const g = parseFloat($('#xg').value) || 0; const n = o.nutri; const k = g / 100; const r = dayRec(today()); r.extras.push({ name: (o.name || 'Produit') + ' (' + g + ' g)', kcal: (n.kcal || 0) * k, p: (n.p || 0) * k, c: (n.c || 0) * k, f: (n.f || 0) * k, at: Date.now() }); delete state.ui._xoff; save(); render(); openExtra(); toast('Ajouté à ta journée'); },
    trim: el => { const r = dayRec(today()); r.trim = +el.dataset.v; save(); render(); openExtra(); toast(r.trim ? 'Repas restants allégés' : 'Ajustement annulé'); },
    // Repas : échange & restes
    'swap-open': el => openSwap(el.dataset.k),
    'swap-do': el => { const i = DAY_KEYS.indexOf(el.dataset.k), j = +el.dataset.j; const d = state.week.dinners; [d[i], d[j]] = [d[j], d[i]]; save(); closeSheet(); render(); const w = swapWarnings(); toast(w ? 'Échangé. ' + w : 'Dîners échangés ✓ Liste recalculée.'); },
    'swap-tpl': el => { const i = DAY_KEYS.indexOf(el.dataset.k); state.week.dinners[i] = el.dataset.id; save(); closeSheet(); render(); const w = swapWarnings(); toast(w ? 'Remplacé. ' + w : 'Dîner remplacé ✓ Liste recalculée.'); },
    leftovers: () => { state.ui._left = null; openLeftovers(); },
    'left-toggle': el => { const s = state.ui._left; const id = el.dataset.id; if (s.items[id] != null) delete s.items[id]; else s.items[id] = +el.dataset.def; s.day = $('#left-day').value; openLeftovers(); },
    'left-apply': el => {
      const s = state.ui._left; const day = $('#left-day').value; const idx = DAY_KEYS.indexOf(day); const tplId = el.dataset.id;
      const d = state.week.dinners; const cur = d.indexOf(tplId);
      if (cur >= 0 && cur !== idx) [d[cur], d[idx]] = [d[idx], d[cur]]; else d[idx] = tplId;
      const tpl = DINNERS.find(x => x.id === tplId); const force = {};
      Object.keys(s.items).forEach(id => { const pr = CAT_INDEX[id]; if (tpl.items.some(i => i.role !== 'S' && (i.id === id || (CAT_INDEX[i.id] && CAT_INDEX[i.id].g === pr.g)))) force[id] = s.items[id]; });
      state.week.force[day] = force; state.ui.day = day; save(); closeSheet(); render(); toast('Dîner de ' + DAY_NAMES[day].toLowerCase() + ' ajusté pour finir tes restes ✓');
    },
    'force-clear': () => { state.week.force = {}; save(); render(); },
    // Courses
    storemode: () => { state.ui.storeMode = !state.ui.storeMode; save(); render(); },
    uncheckall: () => { state.week.checked = {}; save(); render(); },
    check: el => { const id = el.dataset.id; state.week.checked[id] = !state.week.checked[id]; save(); render(); },
    have: el => { const id = el.dataset.id; if (state.stockHave[id]) delete state.stockHave[id]; else state.stockHave[id] = true; save(); render(); },
    'shop-done': () => {
      const sl = shoppingList(state, plan); let n = 0;
      sl.lines.filter(l => l.checked && !l.have).forEach(l => { const inv = state.inventory[l.id] || (state.inventory[l.id] = { g: 0 }); inv.g += l.packs * l.pr.pk; inv.date = today(); n++; });
      state.week.checked = {}; save(); render(); toast(n + ' produit' + (n > 1 ? 's' : '') + ' rangé' + (n > 1 ? 's' : '') + ' dans ton stock ✓');
    },
    'inv-step': el => { const inv = state.inventory[el.dataset.id]; inv.g = Math.max(0, inv.g + (+el.dataset.d)); inv.date = today(); save(); render(); },
    'inv-edit': el => openInvEdit(el.dataset.id, false),
    'inv-add': () => openInvEdit(null, true),
    'inv-save': el => { const id = el.dataset.id || ($('#inv-id') && $('#inv-id').value); const g = parseFloat($('#inv-g').value); if (!id || isNaN(g)) { toast('Quantité invalide'); return; } state.inventory[id] = { g: Math.max(0, g), date: today() }; save(); closeSheet(); render(); },
    'inv-del': el => { delete state.inventory[el.dataset.id]; save(); closeSheet(); render(); },
    rupture: el => openRupture(el.dataset.id),
    mcheck: el => { const id = el.dataset.id; state.month.checked[id] = !state.month.checked[id]; save(); render(); },
    'month-uncheck': () => { state.month.checked = {}; save(); render(); },
    'month-done': () => {
      const M = monthPlan(state, monthWeeks(state, today())); let n = 0;
      M.items.filter(i => i.kind === 'stock' && state.month.checked[i.id]).forEach(i => { const inv = state.inventory[i.id] || (state.inventory[i.id] = { g: 0 }); inv.g += i.packs * i.pr.pk; inv.date = today(); n++; delete state.month.checked[i.id]; });
      save(); render(); toast(n + ' produit' + (n > 1 ? 's' : '') + ' rangé' + (n > 1 ? 's' : '') + ' dans ton stock ✓');
    },
    'url-save': el => { const id = el.dataset.id; const v = ($('#url-in').value || '').trim(); if (v && !/^https:\/\/(www\.)?delhaize\.be\//.test(v)) { toast('Colle une adresse qui commence par https://www.delhaize.be/'); return; } if (v) state.urlOverrides[id] = v; else delete state.urlOverrides[id]; save(); render(); openProduct(id); toast(v ? 'Lien enregistré ✓' : 'Lien retiré'); },
    'url-reset': el => { delete state.urlOverrides[el.dataset.id]; save(); render(); openProduct(el.dataset.id); },
    dial: el => { state.profile.dial = +el.dataset.v; save(); render(); toast('Repères de feu adaptés à tes taques (1 à ' + el.dataset.v + ')'); },
    dosub: el => { const from = el.dataset.from, to = el.dataset.to; state.week.subs[from] = { id: to || null, date: today() }; save(); closeSheet(); render(); toast(to ? 'Remplacé par ' + getProduct(to, state).n + ' : plan et liste recalculés.' : 'Retiré des recettes de la semaine.'); },
    unsub: el => { delete state.week.subs[el.dataset.from]; save(); closeSheet(); render(); toast('Produit d\'origine rétabli.'); },
    editprice: el => openPrice(el.dataset.id),
    saveprice: el => { const v = parseFloat(String($('#price-in').value).replace(',', '.')); if (!(v >= 0)) { toast('Prix invalide'); return; } state.priceOverrides[el.dataset.id] = { price: Math.round(v * 100) / 100, date: today() }; save(); closeSheet(); render(); toast('Prix enregistré ✓'); },
    resetprice: el => { delete state.priceOverrides[el.dataset.id]; save(); closeSheet(); render(); },
    cview: el => { state.ui.coursesView = el.dataset.v; save(); render(); },
    'goto-cat': () => { state.ui.tab = 'courses'; state.ui.coursesView = 'catalogue'; save(); render(); window.scrollTo(0, 0); },
    catfilter: el => { state.ui.catFilter = el.dataset.f; save(); render(); },
    prod: el => openProduct(el.dataset.id, el.dataset.g ? +el.dataset.g : null, el.closest('.item') ? 'list' : null),
    offlookup: el => offLookup(el.dataset.id, null, el.dataset.for),
    offuse: () => {
      const o = state.ui._off; if (!o) return;
      const id = ($('#off-target') && $('#off-target').value) || o.target; if (!id) return;
      const info = Object.assign({}, o); delete info.target; state.off[id] = info;
      const n = o.nutri; if ([n.kcal, n.p, n.c, n.f].every(v => v != null)) state.macroOverrides[id] = { m: [n.kcal, n.p, n.c, n.f], src: 'off', code: o.code, date: today(), name: o.name };
      cacheImage(o.img); cacheImage(o.imgSmall);
      delete state.ui._off; save(); render(); openProduct(id); toast('Fiche mise à jour avec Open Food Facts ✓');
    },
    savemacro: el => { const m = [0, 1, 2, 3].map(i => parseFloat(String($('#m' + i).value).replace(',', '.'))); if (m.some(v => !(v >= 0))) { toast('Valeurs invalides'); return; } state.macroOverrides[el.dataset.id] = { m, src: 'label', date: today() }; save(); render(); openProduct(el.dataset.id); toast('Macros enregistrées ✓'); },
    resetmacro: el => { delete state.macroOverrides[el.dataset.id]; save(); render(); openProduct(el.dataset.id); },
    delphoto: async el => { const id = el.dataset.id; await PhotoDB.del(id); if (PHOTO_URLS[id]) { URL.revokeObjectURL(PHOTO_URLS[id]); delete PHOTO_URLS[id]; } render(); openProduct(id); },
    // Scanner
    'scan-open': el => { closeSheet(); openOverlay({ type: 'scan', target: el.dataset.id || null, purpose: el.dataset.for || null }); },
    'scan-torch': async el => { const on = await Scanner.torch(); el.classList.toggle('on', on); },
    'scan-zoom': async el => { const on = await Scanner.zoom(); el.classList.toggle('on', on); },
    'scan-manual': () => {
      const ov = state.ui._overlay || {}; const target = ov.target, purpose = ov.purpose;
      state.ui._overlay = null; Scanner.stop(); render();
      openSheet('<h2>Saisir le code-barres</h2><input id="ean-in" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="Les chiffres sous les barres"><div id="off-res" class="small mt"></div><button class="btn block" data-a="offlookup" data-id="' + (target || '') + '"' + (purpose ? ' data-for="' + purpose + '"' : '') + '>Chercher</button><button class="btn gray block" data-a="close">Annuler</button>');
      setTimeout(() => { const i = $('#ean-in'); if (i) i.focus(); }, 80);
    },
    'ov-close': () => { if (state.ui._overlay && state.ui._overlay.type === 'scan') Scanner.stop(); closeOverlay(); },
    // Cuisine
    'cook-open': el => { closeSheet(); Beep.unlock(); KeepAwake.on().then(() => renderOverlay()); openOverlay({ type: 'cook', date: el.dataset.date, slot: el.dataset.slot || 'din', done: {} }); },
    cstep: el => { const ov = state.ui._overlay; ov.done = ov.done || {}; ov.done[el.dataset.i] = !ov.done[el.dataset.i]; renderOverlay(); },
    ctimer: el => { const sec = +el.dataset.sec; Beep.unlock(); state.timers.push({ id: 't' + Date.now(), label: el.dataset.label + ' · ' + mmss(sec), end: Date.now() + sec * 1000, total: sec }); save(); renderOverlay(); toast('Minuteur lancé : ' + mmss(sec)); },
    tdismiss: el => { state.timers = state.timers.filter(t => t.id !== el.dataset.id); save(); renderOverlay(); },
    // Sport
    sview: el => { state.ui.sportView = el.dataset.v; save(); render(); },
    exsheet: el => openExerciseSheet(+el.dataset.i, 0),
    'exsheet-st': el => openExerciseSheet(state.ui._exi, +el.dataset.st),
    vacsheet: () => openVacuumSheet(),
    'session-start': () => startSession(),
    'session-open': () => { KeepAwake.on().then(() => renderOverlay()); openOverlay({ type: 'session' }); },
    'session-finish': () => openSheet('<h2>Terminer la séance ?</h2><p class="small muted">Les séries validées seront enregistrées.</p><button class="btn block" data-a="session-finish-ok">Terminer et enregistrer</button><button class="btn red block" data-a="session-cancel">Abandonner sans enregistrer</button><button class="btn gray block" data-a="close">Continuer la séance</button>'),
    'session-finish-ok': () => { closeSheet(); finishSession(); },
    'session-cancel': () => { state.sport.active = null; state.ui._overlay = null; state.ui._hold = null; KeepAwake.off(); save(); closeSheet(); render(); toast('Séance abandonnée'); },
    'wu-done': el => { const w = state.sport.active.warmup; w.done[el.dataset.i] = !w.done[el.dataset.i]; save(); renderOverlay(); },
    'wu-skip': () => { state.sport.active.warmup.finished = true; state.sport.active.warmup.skipped = true; save(); state.ui._overlay.keepScroll = false; renderOverlay(); },
    'wu-finish': () => { state.sport.active.warmup.finished = true; save(); state.ui._overlay.keepScroll = false; renderOverlay(); },
    'sess-go': el => { const s = state.sport.active; s.idx = Math.max(0, Math.min(s.items.length - 1, +el.dataset.i)); state.ui._hold = null; state.ui._overlay.keepScroll = false; save(); renderOverlay(); },
    sv: el => { const s = state.sport.active, it = s.items[s.idx], si = +el.dataset.s, f = el.dataset.f, d = +el.dataset.d; const set = it.sets[si]; const cur = set[f] != null ? set[f] : sessDefault(it, si, f); set[f] = Math.max(0, Math.round((cur + d) * 2) / 2); save(); renderOverlay(); },
    hv: el => { const s = state.sport.active, it = s.items[s.idx], si = +el.dataset.s, k = el.dataset.k, d = +el.dataset.d; const st = it.stations.find(x => x.key === k); const set = it.sets[si]; const cur = set.vals[k] != null ? set.vals[k] : st.min; set.vals[k] = Math.max(0, cur + d); save(); renderOverlay(); },
    setdone: el => {
      const s = state.sport.active, it = s.items[s.idx], si = +el.dataset.s, set = it.sets[si];
      if (set.done) { set.done = false; save(); renderOverlay(); return; }
      if (it.kind === 'circuit') it.stations.forEach(st => { if (set.vals[st.key] == null) set.vals[st.key] = st.min; });
      else { if (set.reps == null) set.reps = sessDefault(it, si, 'reps'); if (it.usesKg && set.kg == null) set.kg = sessDefault(it, si, 'kg'); }
      set.done = true;
      const allDone = s.items.every(x => x.sets.every(z => z.done));
      if (!allDone) s.rest = { end: Date.now() + it.rest * 1000, total: it.rest, fired: false };
      if (it.sets.every(z => z.done) && s.idx < s.items.length - 1) toast('Exercice terminé ✓ Le suivant après le repos.');
      save(); renderOverlay();
    },
    'rest-add': () => { const r = state.sport.active.rest; if (r) { r.end += 15000; r.total += 15; save(); renderOverlay(); } },
    'rest-skip': () => { const s = state.sport.active; s.rest = null; const it = s.items[s.idx]; if (it.sets.every(z => z.done) && s.idx < s.items.length - 1) { s.idx++; state.ui._overlay.keepScroll = false; } save(); renderOverlay(); },
    'hold-start': el => { const s = state.sport.active, it = s.items[s.idx]; const st = it.stations.find(x => x.key === el.dataset.k); state.ui._hold = { item: s.idx, set: +el.dataset.s, key: st.key, label: st.label, min: st.min, max: st.max, start: Date.now() }; state.ui._overlay.keepScroll = false; renderOverlay(); },
    'hold-stop': () => { const hd = state.ui._hold; if (!hd) return; const s = state.sport.active; s.items[hd.item].sets[hd.set].vals[hd.key] = Math.round((Date.now() - hd.start) / 1000); state.ui._hold = null; save(); renderOverlay(); },
    sug: el => { const i = +el.dataset.i, c = el.dataset.c; const sg = state.sport.suggestions[i]; if (!sg) return; if (c !== 'later') applySuggestion(state.sport.plan, sg, c); state.sport.suggestions.splice(i, 1); save(); render(); if (c !== 'later') toast('Progression appliquée ✓'); },
    exedit: el => openExerciseEditor(+el.dataset.i, false),
    exadd: () => openExerciseEditor(state.sport.plan.length, true),
    exsave: () => saveExercise(),
    exdel: () => { const e = state.ui._exEdit; if (e) { state.sport.plan.splice(e.i, 1); delete state.ui._exEdit; save(); closeSheet(); render(); } },
    exmove: el => { const e = state.ui._exEdit; if (!e) return; const p = state.sport.plan; const j = e.i + (+el.dataset.d); if (j < 0) return; [p[e.i], p[j]] = [p[j], p[e.i]]; delete state.ui._exEdit; save(); closeSheet(); render(); },
    histo: el => openHistory(el.dataset.id),
    histodel: el => { state.sport.history = state.sport.history.filter(s => s.id !== el.dataset.id); save(); closeSheet(); render(); toast('Séance supprimée'); },
    sportreset: () => openSheet('<h2>Programme par défaut ?</h2><p class="small">Variantes, séries et exercices ajoutés seront remplacés par la séance type optimale. L\'historique est conservé.</p><button class="btn red block" data-a="sportreset-ok">Réinitialiser le programme</button><button class="btn gray block" data-a="close">Annuler</button>'),
    'sportreset-ok': () => { state.sport.plan = sportDefaults(); state.sport.suggestions = []; save(); closeSheet(); render(); },
    // Réglages
    theme: el => { state.ui.theme = el.dataset.t; save(); render(); },
    phase: el => { state.profile.phase = +el.dataset.p; save(); render(); toast('Phase ' + el.dataset.p + ' activée'); },
    adj: el => { const d = +el.dataset.d; state.profile.kcalAdjust = d === 0 ? 0 : Math.max(-500, Math.min(500, (state.profile.kcalAdjust || 0) + d)); save(); render(); },
    mode: el => { setMode(el.dataset.m); save(); render(); },
    export: () => doExport(),
    import: () => { const f = $('#import-file'); f.value = ''; f.click(); },
    confirmimport: () => confirmImport(),
    reroll: () => { state.week.seed = (state.week.seed + 7919) % 1e9; state.week.dinners = generateDinners(state.week.seed); state.week.subs = {}; state.week.force = {}; save(); render(); toast('Nouvelle combinaison de dîners'); },
    newweek: () => {
      let next = upcomingSunday(today()); if (daysBetween(state.week.start, next) < 7) next = addDays(state.week.start, 7);
      const nextCycle = state.week.cycle != null ? (state.week.cycle + 1) % 4 : 0;
      state.week = newWeekObj(next, (state.week.seed + 104729) % 1e9, state.week.dayTypes, state.week.walkKm, nextCycle);
      state.ui.day = null; save(); render(); toast('Semaine du ' + fmtDayDate(next) + ' prête');
    },
    aisle: el => { const i = +el.dataset.i, d = +el.dataset.d, o = state.aisleOrder; const j = i + d; if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; save(); render(); },
    reset: () => openSheet('<h2>Tout réinitialiser ?</h2><p>Toutes tes données seront effacées de cet iPhone. Exporte d\'abord une sauvegarde.</p><button class="btn red block" data-a="confirmreset">Oui, tout effacer</button><button class="btn gray block" data-a="close">Annuler</button>'),
    confirmreset: async () => { localStorage.removeItem(STORE_KEY); try { await PhotoDB.clear(); } catch (e) {} Object.keys(PHOTO_URLS).forEach(k => delete PHOTO_URLS[k]); state = defaultState(); save(); closeSheet(); render(); },
    close: () => closeSheet()
  };

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-a]'); if (!el) return;
    const fn = A[el.dataset.a]; if (!fn || el.tagName === 'INPUT') return;
    if (el.tagName === 'A' && el.getAttribute('href')) return;
    e.preventDefault(); fn(el, e);
  });
  document.addEventListener('change', async e => {
    const el = e.target;
    if (el.dataset.a === 'hidechecked') { state.ui.hideChecked = el.checked; save(); render(); return; }
    const c = el.dataset.c;
    if (c === 'pf') {
      const k = el.dataset.k; let v = el.value;
      if (k !== 'superplus') { v = parseFloat(String(v).replace(',', '.')); if (isNaN(v)) return; }
      if (k === 'protG') v = Math.min(130, Math.max(125, v));
      if (k === 'fatG') v = Math.min(50, Math.max(45, v));
      state.profile[k] = v; save(); render();
    } else if (c === 'rem-on') { const r = remState(); const id = r.presets[r.edit].items[+el.dataset.i].id; REM_KEYS.forEach(k => r.presets[k].items.forEach(it => { if (it.id === id) it.on = el.checked; })); save(); render(); }
    else if (c === 'rem-wake') { if (el.value) { const r = remState(); r.presets[r.edit].wake = el.value; save(); render(); } }
    else if (c === 'showexcl') { state.ui.showExcl = el.checked; save(); render(); }
    else if (c === 'pname') { state.profile.name = el.value.trim().slice(0, 20); save(); render(); }
    else if (c === 'autocheap') { state.profile.autoCheapest = el.checked; save(); render(); }
    else if (c === 'wake') { if (el.value) { dayRec(today()).wake = el.value; save(); render(); } }
    else if (c === 'targetwake') { if (el.value) { const old = state.sched.targetWake; state.sched.targetWake = el.value; if (state.rem && state.rem.presets) ['type', 'muscu', 'marche'].forEach(k => { const P = state.rem.presets[k]; if (P && P.wake === old) P.wake = el.value; }); save(); render(); } }
    else if (c === 'sleeph') { state.sched.sleepH = parseFloat(el.value); save(); render(); }
    else if (c === 'watergoal') { state.sched.waterGoal = +el.value; save(); render(); }
    else if (c === 'vacuum') { state.sched.vacuum = el.checked; save(); render(); }
    else if (c === 'weight') { const b = document.querySelector('[data-a=wsave]'); if (b) { b.textContent = 'Enregistrer ' + String(el.value).replace('.', ',') + ' kg'; b.classList.remove('gray'); } }
    else if (c === 'left-g') { const s = state.ui._left; s.items[el.dataset.id] = parseFloat(el.value) || 0; }
    else if (c === 'photo') {
      const f = el.files && el.files[0]; const id = el.dataset.id; if (!f) return;
      try { const blob = await compressImage(f, 700); await PhotoDB.put(id, blob); if (PHOTO_URLS[id]) URL.revokeObjectURL(PHOTO_URLS[id]); PHOTO_URLS[id] = URL.createObjectURL(blob); render(); openProduct(id); toast('Photo enregistrée ✓'); }
      catch (err) { toast('Impossible d\'enregistrer la photo.'); }
    } else if (c === 'scanphoto') {
      const f = el.files && el.files[0]; if (!f) return;
      const msg = $('#scan-msg'); if (msg) msg.textContent = 'Analyse de la photo…';
      const code = await Scanner.decodeFile(f);
      if (code) onScanned(code); else if (msg) msg.textContent = 'Code non lu sur cette photo. Rapproche-toi, évite les reflets, ou « Saisir ».';
    }
  });
  document.addEventListener('input', e => { if (e.target.dataset.c === 'search') { state.ui._q = e.target.value; filterCatalogue(e.target.value); } });
  $('#import-file').addEventListener('change', e => { const f = e.target.files && e.target.files[0]; if (f) doImportFile(f); });
  if (window.matchMedia('(prefers-color-scheme: dark)').addEventListener) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

  /* =====================================================================
   * HORLOGE : comptes à rebours, chronos, bips
   * ===================================================================== */
  function tick() {
    const now = Date.now();
    document.querySelectorAll('[data-end]').forEach(el => { const left = (+el.dataset.end - now) / 1000; el.textContent = left > 0 ? mmss(left) : (el.dataset.kind === 'timer' ? 'Terminé !' : '0:00'); });
    document.querySelectorAll('[data-progress-end]').forEach(el => { const left = (+el.dataset.progressEnd - now) / 1000; const tot = +el.dataset.total || 1; el.style.width = Math.max(0, Math.min(100, 100 - left / tot * 100)) + '%'; });
    document.querySelectorAll('[data-until]').forEach(el => { el.textContent = untilTxt(+el.dataset.until - now); });
    document.querySelectorAll('[data-since]').forEach(el => { el.textContent = mmss((now - +el.dataset.since) / 1000) + ' écoulées'; });
    document.querySelectorAll('[data-since-s]').forEach(el => { el.textContent = Math.floor((now - +el.dataset.sinceS) / 1000) + ' s'; });
    const s = state.sport.active;
    if (s && s.rest && !s.rest.fired && s.rest.end <= now) {
      s.rest.fired = true; Beep.play(3);
      const it = s.items[s.idx];
      if (it.sets.every(z => z.done) && s.idx < s.items.length - 1) { s.idx++; if (state.ui._overlay) state.ui._overlay.keepScroll = false; }
      s.rest = null; save();
      if (state.ui._overlay && state.ui._overlay.type === 'session') { renderOverlay(); const b = document.querySelector('.full-body'); if (b) b.classList.add('flash'); }
      toast('Repos terminé : série suivante !');
    }
    const hd = state.ui._hold;
    if (hd) { const el = (now - hd.start) / 1000; if (!hd.b1 && el >= hd.min) { hd.b1 = true; Beep.play(1); } if (!hd.b2 && el >= hd.max) { hd.b2 = true; Beep.play(2); } }
    let changed = false;
    state.timers.forEach(t => { if (!t.fired && t.end <= now) { t.fired = true; changed = true; Beep.play(4); toast('⏱ ' + t.label + ' : terminé !'); } });
    if (changed) { save(); const tb = $('#timers'); if (tb) { tb.innerHTML = timersHTML(); tick(); } }
  }
  setInterval(tick, 250);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !state.ui._overlay) render(); });

  /* =====================================================================
   * DÉMARRAGE
   * ===================================================================== */
  save();
  render();
  loadPhotos().then(() => { if (Object.keys(PHOTO_URLS).length) render(); });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').then(reg => {
      reg.addEventListener('updatefound', () => { const nw = reg.installing; if (!nw) return; nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) toast('Nouvelle version téléchargée : ferme et rouvre l\'app pour l\'activer.'); }); });
    }).catch(() => {});
  }
  window.__app = { get state() { return state; }, render, remNotifList, scriptableURL, icsText, widgetPayload };
})();
