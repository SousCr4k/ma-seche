/* Ma sèche — V2.0
 * Onglets : Aujourd'hui · Repas · Courses · Sport · Réglages
 * Conserve toutes les fonctions de la V1.1 (SuperPlus, ruptures, stock, ±50 kcal, pause maintien, sauvegarde, badges…).
 */
(function () {
  'use strict';

  const STORE_KEY = 'seche.v1';
  const APP_VERSION = '2.0.0';
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const r0 = v => Math.round(v);
  const todayISO = () => fmtISO(new Date());
  const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const fmtN = (v, d) => (Math.round(v * Math.pow(10, d || 0)) / Math.pow(10, d || 0)).toString().replace('.', ',');
  const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  /* =====================================================================
   * ÉTAT & MIGRATION (les données V1 / V1.1 sont conservées)
   * ===================================================================== */
  function defaultState() {
    const start = upcomingSunday(todayISO());
    const seed = Math.floor(Math.random() * 1e9);
    return {
      v: 2, created: new Date().toISOString(), lastBackup: null,
      profile: { weightKg: 60, heightCm: 160, phase: 1, mode: 'seche', kcalAdjust: 0, protG: 128, fatG: 48, superplus: 'gratuite', programStart: start, autoCheapest: true },
      week: newWeekObj(start, seed, { dim: 'repos', lun: 'muscu', mar: 'repos', mer: 'muscu', jeu: 'repos', ven: 'muscu', sam: 'marche' }, {}),
      stockHave: {}, priceOverrides: {}, macroOverrides: {}, off: {},
      aisleOrder: RAYONS.map(r => r.id),
      sched: { targetWake: '07:30', sleepH: 8, waterGoal: 2400, vacuum: false },
      days: {},
      sport: { plan: sportDefaults(), history: [], active: null, suggestions: [] },
      timers: [],
      ui: { tab: 'today', theme: 'auto', day: null, storeMode: false, hideChecked: false, catFilter: 'tous', coursesView: 'liste' }
    };
  }
  function newWeekObj(start, seed, dayTypes, walkKm) {
    return { start, seed, dinners: generateDinners(seed), dayTypes: Object.assign({}, dayTypes), walkKm: Object.assign({}, walkKm || {}), subs: {}, checked: {} };
  }
  function migrate(s) {
    const d = defaultState();
    const oldModel = s.profile && !('phase' in s.profile);
    s.profile = Object.assign({}, d.profile, s.profile || {});
    if (oldModel) {
      s.profile.kcalAdjust = 0; s.profile.phase = 1; s.profile.mode = 'seche'; s.profile.protG = 128; s.profile.fatG = 48;
      ['age', 'pal', 'protPerKg', 'fatPerKg'].forEach(k => { delete s.profile[k]; });
    }
    s.week = Object.assign({}, d.week, s.week || {});
    s.week.dayTypes = Object.assign({ dim: 'repos', sam: 'repos' }, s.week.dayTypes || {});
    if (s.week.dinners) s.week.dinners = s.week.dinners.map(id => ({ 'saumon-pdt': 'sardines-pdt', 'cabillaud-puree': 'colin-puree', 'cabillaud-tomate': 'colin-tomate' }[id] || id));
    if (!dinnersValid(s.week.dinners || [])) s.week.dinners = generateDinners(s.week.seed || 1);
    s.week.subs = s.week.subs || {}; s.week.checked = s.week.checked || {};
    s.stockHave = s.stockHave || {}; s.priceOverrides = s.priceOverrides || {}; s.macroOverrides = s.macroOverrides || {}; s.off = s.off || {};
    const known = RAYONS.map(r => r.id);
    s.aisleOrder = (s.aisleOrder || []).filter(id => known.indexOf(id) >= 0);
    known.forEach(id => { if (s.aisleOrder.indexOf(id) < 0) s.aisleOrder.push(id); });
    s.sched = Object.assign({}, d.sched, s.sched || {});
    s.days = s.days || {};
    s.sport = Object.assign({}, d.sport, s.sport || {});
    if (!Array.isArray(s.sport.plan) || !s.sport.plan.length) s.sport.plan = sportDefaults();
    s.sport.history = s.sport.history || []; s.sport.suggestions = s.sport.suggestions || [];
    s.timers = (s.timers || []).filter(t => t.end > Date.now() - 10 * 60000);
    s.ui = Object.assign({}, d.ui, s.ui || {});
    if (s.ui.tab === 'catalogue') { s.ui.tab = 'courses'; s.ui.coursesView = 'catalogue'; }
    if (['today', 'repas', 'courses', 'sport', 'reglages'].indexOf(s.ui.tab) < 0) s.ui.tab = 'today';
    // ménage : on garde 90 jours de journal
    const keep = addDays(todayISO(), -90);
    Object.keys(s.days).forEach(k => { if (k < keep) delete s.days[k]; });
    s.v = 2;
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

  /* ---------- Photos en mémoire (IndexedDB → URL locales) ---------- */
  const PHOTO_URLS = {};
  async function loadPhotos() {
    try {
      const keys = await PhotoDB.keys();
      for (const k of keys) { const b = await PhotoDB.get(k); if (b) PHOTO_URLS[k] = URL.createObjectURL(b); }
    } catch (e) { /* IndexedDB indisponible : pas de photos perso */ }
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
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add('hidden'), 2600);
  }
  function openSheet(html) { $('#sheet-card').innerHTML = '<div class="grab"></div>' + html; $('#sheet').classList.remove('hidden'); $('#sheet-card').scrollTop = 0; }
  function closeSheet() { $('#sheet').classList.add('hidden'); $('#sheet-card').innerHTML = ''; }
  function sheetOpen() { return !$('#sheet').classList.contains('hidden'); }
  function applyTheme() {
    const t = state.ui.theme;
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
    else document.documentElement.removeAttribute('data-theme');
    const dark = t === 'dark' || (t !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', dark ? '#000000' : '#f2f2f7');
  }
  function badgePrice(pr) { const s = priceStatusLabel(pr); return '<span class="b ' + s.cls + '" title="' + esc(s.txt) + '">' + (s.cls === 'ok' ? 'Prix ✓ ' + esc(fmtDayDate(pr.stDate)) : s.cls === 'user' ? 'Prix corrigé' : 'Prix ≈ estimé') + '</span>'; }
  function badgeMacro(pr) { const s = macroStatusLabel(pr); return '<span class="b ' + s.cls + '" title="' + esc(s.txt) + '">' + (s.cls === 'ok' ? 'Macros ✓ OFF' : s.cls === 'user' ? 'Macros étiquette' : 'Macros ≈') + '</span>'; }
  function nsBadge(ns) { return ns ? '<span class="ns ' + ns + '">' + ns + '</span>' : ''; }
  function daysSince(iso) { if (!iso) return Infinity; return (Date.now() - new Date(iso).getTime()) / 86400000; }
  const TYPE_ICON = { repos: '😴', muscu: '🏋️', marche: '🚶' };
  const TYPE_NAME = { repos: 'Repos', muscu: 'Muscu', marche: 'Grosse marche' };
  const WEEKDAY_KEYS = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
  const WD_NAMES = { dim: 'Dimanche', lun: 'Lundi', mar: 'Mardi', mer: 'Mercredi', jeu: 'Jeudi', ven: 'Vendredi', sam: 'Samedi' };
  function pbar(cls, label, v, target, unit) {
    const pct = target ? Math.min(100, v / target * 100) : 0;
    return '<div class="pbar ' + cls + '"><div class="lab"><span>' + label + '</span><span><b>' + r0(v) + '</b> / ' + r0(target) + ' ' + unit + '</span></div><div class="track"><i style="width:' + pct + '%"></i></div></div>';
  }
  function ring(v, target, label) {
    const pct = target ? Math.min(1, v / target) : 0;
    const R = 48, C = 2 * Math.PI * R;
    return '<div class="ring"><svg width="112" height="112" viewBox="0 0 112 112"><circle cx="56" cy="56" r="' + R + '" fill="none" stroke="var(--fill)" stroke-width="11"/><circle cx="56" cy="56" r="' + R + '" fill="none" stroke="var(--k)" stroke-width="11" stroke-linecap="round" stroke-dasharray="' + C + '" stroke-dashoffset="' + (C * (1 - pct)) + '" style="transition:stroke-dashoffset .5s"/></svg><div class="in"><b>' + r0(v) + '</b><span>' + label + '</span></div></div>';
  }
  const ICONS = {
    today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><circle cx="12" cy="15" r="1.6" fill="currentColor"/></svg>',
    repas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10"/><path d="M17 21V3c-2.5 1.5-3.5 4-3.5 7.5V13H17"/></svg>',
    courses: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2.2l2.3 11h10.2l2.1-7.5H6.4"/><circle cx="9.5" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/></svg>',
    sport: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/></svg>',
    reglages: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>'
  };

  let plan = null;

  /* =====================================================================
   * JOURS, OBJECTIFS, REPAS MANGÉS
   * ===================================================================== */
  function weekdayKey(dateISO) { return WEEKDAY_KEYS[parseDate(dateISO).getDay()]; }
  function planDayFor(dateISO) {
    const i = daysBetween(state.week.start, dateISO);
    return i >= 0 && i < DAY_KEYS.length ? plan.days[i] : null;
  }
  function dayTypeFor(dateISO) {
    const pd = planDayFor(dateISO);
    if (pd) return pd.type;
    return state.week.dayTypes[weekdayKey(dateISO)] || 'repos';
  }
  function dayRec(dateISO) {
    if (!state.days[dateISO]) state.days[dateISO] = { wake: null, sportMode: 'soir', water: 0, wdone: {}, eaten: {}, vacuumDone: false };
    const r = state.days[dateISO]; r.wdone = r.wdone || {}; r.eaten = r.eaten || {};
    return r;
  }
  function eatenMacros(dateISO) {
    const pd = planDayFor(dateISO); const rec = state.days[dateISO];
    let m = { kcal: 0, p: 0, c: 0, f: 0 };
    if (!pd || !rec) return m;
    pd.meals.forEach(meal => { if (rec.eaten && rec.eaten[meal.slot]) { m = { kcal: m.kcal + meal.mac.kcal, p: m.p + meal.mac.p, c: m.c + meal.mac.c, f: m.f + meal.mac.f }; } });
    return m;
  }

  /* =====================================================================
   * RENDU PRINCIPAL
   * ===================================================================== */
  function render() {
    plan = buildWeek(state);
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
    renderOverlay();
    tick();
  }
  function header(title, sub, acts) {
    const needBackup = daysSince(state.lastBackup) > 7;
    return '<header class="head"><div class="grow"><h1>' + title + '</h1>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div><div class="acts">' + (acts || '') +
      '<button class="icon-btn ' + (needBackup ? 'warn' : '') + '" data-a="export" aria-label="Sauvegarder">💾</button></div></header>';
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
    const wake = parseHM(rec.wake) != null ? parseHM(rec.wake) : targetWake;
    const sch = buildSchedule({ wake, targetWake, sleepH: state.sched.sleepH, sportMode: rec.sportMode, isMuscu: type === 'muscu', isMarche: type === 'marche', waterGoal: state.sched.waterGoal, vacuum: state.sched.vacuum });
    const d = parseDate(date);
    let h = header('Aujourd\'hui', WD_NAMES[weekdayKey(date)] + ' ' + esc(fmtDayDate(date)) + ' · ' + TYPE_ICON[type] + ' ' + TYPE_NAME[type]);
    h += '<main>' + activeSessionBanner() + backupBanner();
    if (state.profile.mode === 'maintien') h += '<div class="banner info"><div class="grow"><b>Pause maintien active</b><span class="small">2 050 kcal par jour, seuls les glucides montent.</span></div><button class="btn sm" data-a="mode" data-m="seche">Reprendre</button></div>';

    // Résumé
    const eaten = eatenMacros(date);
    h += '<div class="card"><div class="summary">' + ring(eaten.kcal, tg.kcal, '/ ' + tg.kcal + ' kcal') + '<div class="bars">' +
      pbar('p', 'Protéines', eaten.p, tg.p, 'g') + pbar('c', 'Glucides', eaten.c, tg.c, 'g') + pbar('f', 'Lipides', eaten.f, tg.f, 'g') + '</div></div>' +
      pbar('w', '💧 Eau', rec.water, state.sched.waterGoal, 'ml') +
      '<div class="row mt"><button class="btn tint sm grow" data-a="water" data-ml="250">+250 ml</button><button class="btn tint sm grow" data-a="water" data-ml="500">+500 ml</button><button class="btn gray sm" data-a="water" data-ml="-250">−250</button></div>' +
      (pd ? '<div class="xs muted mt">Coche « mangé » sur chaque repas pour remplir les barres. Bois surtout en dehors des repas.</div>' : '<div class="xs muted mt">Week-end souple : pas de menu imposé. Vise environ ' + tg.kcal + ' kcal et ' + tg.p + ' g de protéines.</div>') + '</div>';

    // Réveil & type de jour
    h += '<div class="group">' +
      '<div class="cell"><span style="font-size:22px">☀️</span><div class="grow"><div class="t">Réveil ' + hm(wake) + (rec.wake && parseHM(rec.wake) !== targetWake ? '' : ' <span class="xs muted">(cible)</span>') + '</div><div class="s">Toute la journée se cale sur cette heure.</div></div>' +
      '<button class="btn sm tint" data-a="wakenow">Levé maintenant</button></div>' +
      '<div class="cell"><span class="grow small muted">Heure réelle</span><input type="time" style="max-width:130px" value="' + hm(wake).replace('h', ':') + '" data-c="wake"></div>' +
      '<div class="cell"><div class="seg grow">' + ['repos', 'muscu', 'marche'].map(t => '<button class="' + (type === t ? 'on' : '') + '" data-a="dtype-date" data-date="' + date + '" data-t="' + t + '">' + TYPE_ICON[t] + ' ' + (t === 'marche' ? 'Marche' : TYPE_NAME[t]) + '</button>').join('') + '</div></div>' +
      (type === 'muscu' ? '<div class="cell"><div class="seg grow"><button class="' + (rec.sportMode !== 'midi' ? 'on' : '') + '" data-a="sportmode" data-m="soir">Séance en fin de journée</button><button class="' + (rec.sportMode === 'midi' ? 'on' : '') + '" data-a="sportmode" data-m="midi">Séance le midi</button></div></div>' : '') +
      '</div>';
    sch.warnings.forEach(w => { h += '<div class="banner warn"><span>⏰</span><div class="grow small">' + esc(w) + '</div></div>'; });

    // Timeline
    const now = nowMin();
    let nextIdx = sch.items.findIndex(it => (it.end || it.t) >= now);
    h += '<div class="sec-title"><b>Ma journée</b><span>' + hm(sch.times.wake) + ' → ' + hm(sch.times.bed) + '</span></div><div class="group tl">';
    sch.items.forEach((it, i) => {
      const past = (it.end || it.t) < now && i !== nextIdx;
      let cls = 'tl-item ' + it.kind + (past ? ' past' : '') + (i === nextIdx ? ' now' : '');
      let right = '', title = esc(it.title), sub = it.sub ? esc(it.sub) : '';
      if (it.kind === 'water') {
        const done = !!rec.wdone[it.wi]; if (done) cls += ' done';
        right = '<button class="check ' + (done ? 'on' : '') + '" data-a="wmark" data-i="' + it.wi + '" data-ml="' + it.ml + '" aria-label="Bu"></button>';
      } else if (it.kind === 'meal') {
        const meal = pd && pd.meals.find(m => m.slot === it.slot);
        if (meal) {
          const done = !!rec.eaten[it.slot]; if (done) cls += ' done';
          title = esc(it.title) + ' · ' + esc(meal.tpl.n);
          sub = (meal.estimated ? '≈ ' : '') + r0(meal.mac.kcal) + ' kcal · P ' + r0(meal.mac.p) + ' g' + (it.sub ? ' · ' + esc(it.sub) : '');
          right = '<button class="check ' + (done ? 'on' : '') + '" data-a="eat" data-date="' + date + '" data-slot="' + it.slot + '" aria-label="Mangé"></button>';
          title = '<a data-a="mealsheet" data-date="' + date + '" data-slot="' + it.slot + '">' + title + '</a>';
        } else if (pd && it.slot === 'din' && !pd.meals.find(m => m.slot === 'din')) {
          sub = 'Week-end souple';
        } else if (!pd) sub = 'Week-end souple : repas libre et équilibré.';
      } else if (it.kind === 'sport') {
        right = state.sport.active ? '<button class="btn sm" data-a="session-open">Reprendre</button>' : '<button class="btn sm" data-a="session-start">Démarrer</button>';
      } else if (it.kind === 'vacuum') {
        right = '<button class="check ' + (rec.vacuumDone ? 'on' : '') + '" data-a="vacuum" aria-label="Fait"></button>';
        if (rec.vacuumDone) cls += ' done';
      }
      h += '<div class="' + cls + '"><div class="time">' + hm(it.t) + (it.end ? '<div class="xs muted">' + hm(it.end) + '</div>' : '') + '</div><div class="dot">' + it.icon + '</div><div class="body"><div class="t">' + title + '</div>' + (sub ? '<div class="s">' + sub + '</div>' : '') + '</div>' + right + '</div>';
    });
    h += '</div><div class="sec-foot">Les repas restent espacés de 3 h 30 à 4 h 30, avec le dîner au moins 2 h avant le coucher. L\'heure de coucher reste calée sur ton réveil cible de ' + esc(state.sched.targetWake.replace(':', 'h')) + ' pour stabiliser ton rythme.</div>';
    return h + '</main>';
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
  function viewRepas() {
    const key = currentDayKey();
    const today = todayISO();
    const day = plan.days.find(d => d.key === key);
    let h = header('Repas', 'Semaine du ' + esc(fmtDayDate(state.week.start)) + ' · S' + plan.week + ' · ' + (state.profile.mode === 'maintien' ? 'pause maintien' : 'Phase ' + (state.profile.phase === 2 ? 2 : 1)));
    h += '<main>' + weekBanner() + backupBanner();
    h += '<div class="days">' + plan.days.map(d => '<button class="day ' + (d.key === key ? 'on ' : '') + (d.date === today ? 'today' : '') + '" data-a="day" data-k="' + d.key + '"><b>' + DAY_SHORT[d.key] + '</b><span class="n">' + parseDate(d.date).getDate() + '</span><span class="e">' + TYPE_ICON[d.type] + '</span></button>').join('') + '</div>';
    const t = day.targets, st = day.slotTargets, m = day.mac;
    h += '<div class="card"><div class="row"><h2 class="grow">' + DAY_NAMES[key] + ' ' + esc(fmtDayDate(day.date)) + '</h2></div>' +
      '<div class="seg mt">' + ['repos', 'muscu', 'marche'].map(ty => '<button class="' + (day.type === ty ? 'on' : '') + '" data-a="dtype" data-k="' + key + '" data-t="' + ty + '">' + TYPE_ICON[ty] + ' ' + (ty === 'marche' ? 'Marche' : TYPE_NAME[ty]) + '</button>').join('') + '</div>' +
      pbar('k', 'Calories prévues', m.kcal, st.kcal, 'kcal') + pbar('p', 'Protéines', m.p, st.p, 'g') + pbar('c', 'Glucides', m.c, st.c, 'g') + pbar('f', 'Lipides', m.f, st.f, 'g');
    if (day.type === 'marche') h += '<div class="tip small">🚶 Grosse marche de 15 à 20 km à 6–7 km/h : uniquement un jour de repos, jamais à la place d\'une séance. Transverse engagé à 20–30 %, respiration fluide.</div>';
    if (day.partial) h += '<div class="xs muted mt">' + (key === 'dim' ? 'Dimanche : seul le dîner fait partie de ta semaine.' : 'Vendredi : petit-déjeuner et déjeuner seulement, puis week-end.') + ' Les objectifs affichés correspondent à ces repas.</div>';
    h += '<div class="xs muted mt">Journée complète : <b>' + t.kcal + ' kcal</b> · P ' + t.p + ' g · L ' + t.f + ' g · G ' + t.c + ' g' + (t.adj ? ' · réglage ' + (t.adj > 0 ? '+' : '') + t.adj + ' kcal' : '') + (t.floored ? ' · plancher 1 500 kcal' : '') + '</div></div>';
    day.meals.forEach(meal => { h += mealCard(meal, day); });
    h += '<p class="sec-foot">≈ = macros calculées à partir de valeurs moyennes. Touche un aliment pour ouvrir sa fiche, la vérifier avec un scan ou la prendre en photo.</p>';
    return h + '</main>';
  }
  function itemCell(it, meal) {
    const pr = it.pr;
    if (it.role === 'S') return '<div class="cell"><span class="q small">' + esc(it.txt) + '</span><span class="n">' + esc(pr.n) + (it.opt ? ' <span class="why">facultatif</span>' : '') + '</span></div>';
    const why = [];
    if (it.label) why.push(esc(it.label));
    if (it.replaced) {
      const o = getProduct(it.replaced, state);
      const auto = plan.autoSubs[it.replaced] && plan.autoSubs[it.replaced].id === it.id && !state.week.subs[it.replaced];
      why.push((auto ? 'format le moins cher, à la place de : ' : 'remplace : ') + esc(o.n));
    }
    return '<button class="cell tap" data-a="prod" data-id="' + it.id + '" data-g="' + (it.g || 0) + '">' + thumb(it.id) + '<span class="n">' + esc(pr.n) + (why.length ? '<span class="why">' + why.join(' · ') + '</span>' : '') + '</span><span class="q small">' + esc(fmtQty(pr, it.g)) + '</span></button>';
  }
  function mealCard(meal, day) {
    const tpl = meal.tpl, m = meal.mac;
    const rec = state.days[day.date]; const eaten = rec && rec.eaten && rec.eaten[meal.slot];
    let h = '<div class="card meal"><div class="meal-head"><div class="grow"><div class="slot">' + SLOT_NAMES[meal.slot] + '</div><div class="title">' + esc(tpl.n) + '</div>' +
      '<div class="mline">' + (meal.estimated ? '≈ ' : '') + r0(m.kcal) + ' kcal · P ' + r0(m.p) + ' · G ' + r0(m.c) + ' · L ' + r0(m.f) + (tpl.time && meal.slot !== 'dej' ? ' · ⏱ ' + esc(tpl.time) : '') + '</div></div>' +
      '<button class="check ' + (eaten ? 'on' : '') + '" data-a="eat" data-date="' + day.date + '" data-slot="' + meal.slot + '" aria-label="Mangé"></button></div>';
    if (meal.slot === 'din' && meal.nextLunch) h += '<span class="tag cook">🍳 2 portions : la 2e = déjeuner de ' + DAY_NAMES[meal.nextLunch.day].toLowerCase() + '</span>';
    if (meal.slot === 'dej') h += '<span class="tag box">📦 Restes du dîner d\'hier</span>';
    if (meal.slot === 'din' && day.idx >= 2 && meal.items.some(i => i.pr.cold)) h += '<span class="tag">🧊 Frais acheté dimanche : vérifie la date</span>';
    h += '<div class="ing">' + meal.items.map(it => itemCell(it, meal)).join('') + '</div>';
    if (meal.slot === 'din') {
      h += '<button class="btn block" data-a="cook-open" data-date="' + day.date + '">👨‍🍳 Mode cuisine</button>';
      const steps = fillSteps(tpl.steps, meal.cookTotals || {}, Object.fromEntries(meal.items.map(i => [i.id, i.g || 0])), state);
      h += '<details class="steps-d"><summary>Recette (' + (meal.nextLunch ? '2 portions' : '1 portion') + ')</summary><ol class="steps">' + steps.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol></details>';
      if (tpl.tip) h += '<div class="tip">💡 ' + esc(tpl.tip) + '</div>';
    } else if (meal.slot === 'dej') {
      if (tpl.leftover) h += '<div class="tip">📦 ' + esc(tpl.leftover) + '</div>';
    } else {
      const portion = Object.fromEntries(meal.items.map(i => [i.id, i.g || 0]));
      h += '<details class="steps-d"><summary>Préparation</summary><ol class="steps">' + fillSteps(tpl.steps, portion, portion, state).map(s => '<li>' + esc(s) + '</li>').join('') + '</ol></details>';
    }
    return h + '</div>';
  }
  function openMealSheet(date, slot) {
    const pd = planDayFor(date); if (!pd) return;
    const meal = pd.meals.find(m => m.slot === slot); if (!meal) return;
    openSheet('<button class="icon-btn sheet-close" data-a="close">✕</button>' + mealCard(meal, pd).replace('class="card meal"', 'class="meal"'));
  }

  /* ---------------------------------------------------------------------
   * ONGLET COURSES (liste + catalogue)
   * --------------------------------------------------------------------- */
  function spName() { return { aucune: 'pas de carte', gratuite: 'formule gratuite', familles: 'Familles' }[state.profile.superplus] || ''; }
  function viewCourses() {
    const v = state.ui.coursesView;
    let h = header('Courses', 'Delhaize · SuperPlus ' + spName(), '<button class="icon-btn" data-a="scan-open" aria-label="Scanner">▦</button>');
    h += '<main><div class="seg" style="margin:6px 0 4px"><button class="' + (v !== 'catalogue' ? 'on' : '') + '" data-a="cview" data-v="liste">Liste de la semaine</button><button class="' + (v === 'catalogue' ? 'on' : '') + '" data-a="cview" data-v="catalogue">Catalogue</button></div>';
    h += v === 'catalogue' ? viewCatalogue() : viewListe();
    return h + '</main>';
  }
  function viewListe() {
    const sl = shoppingList(state, plan);
    const T = sl.totals, store = state.ui.storeMode;
    let h = '<div class="card"><div class="row"><div class="grow"><div class="small muted">À payer cette semaine</div><div style="font-size:30px;font-weight:800;letter-spacing:-.02em">' + euro(T.net) + '</div></div>' +
      '<button class="btn sm ' + (store ? '' : 'tint') + '" data-a="storemode">🛒 ' + (store ? 'Magasin : ON' : 'Mode magasin') + '</button></div>' +
      '<div class="stat3"><div><b>' + euro(T.fresh) + '</b><span>frais</span></div><div><b>' + euro(T.stock) + '</b><span>stock à racheter</span></div><div><b>−' + euro(T.discount) + '</b><span>SuperPlus</span></div></div>' +
      '<div class="xs muted mt">Ce que tu manges réellement cette semaine coûte ≈ ' + euro(T.consumed) + '. ' + (T.estimatedCount ? T.estimatedCount + ' prix estimés (orange) : touche un prix pour le corriger. ' : '') + 'Promos vues le ' + esc(fmtDayDate(CATALOGUE_DATE)) + ', non déduites.</div>' +
      '<div class="row mt"><label class="row grow small"><span class="toggle"><input type="checkbox" data-a="hidechecked" ' + (state.ui.hideChecked ? 'checked' : '') + '><span></span></span>Masquer ce qui est coché</label><button class="link-btn" data-a="uncheckall">Tout décocher</button></div></div>';
    const fresh = sl.lines.filter(l => !l.stock), stock = sl.lines.filter(l => l.stock);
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
      h += '<div class="sec-foot">Ces produits durent plusieurs semaines. Touche « J\'en ai » pour ce qu\'il te reste : ils sortent du total, et le restent les semaines suivantes.</div>';
    }
    h += '<div class="totalbar"><div><span class="muted xs">Reste à prendre</span><br><b>' + euro(T.remaining) + '</b></div><div class="right"><span class="muted xs">Total</span><br><b>' + euro(T.net) + '</b></div></div>';
    return '<div class="has-totalbar">' + h + '</div>';
  }
  function itemRow(l, isStock) {
    const pr = l.pr; const net = l.cost - l.discount;
    let sub = l.packs + ' × ' + esc(pr.u);
    if (l.needG > 0) sub += ' · besoin ' + (pr.g === 'oeufs' ? Math.round(l.needG / pr.unit) + ' œufs' : pr.g === 'lait' ? l.needG + ' ml' : l.needG + ' g');
    if (l.leftG != null && l.leftG > pr.pk * 0.2 && !isStock) sub += ' · reste ~' + (pr.g === 'oeufs' ? Math.round(l.leftG / pr.unit) + ' œufs' : l.leftG + ' g');
    let badges = badgePrice(pr);
    if (l.rate) badges += '<span class="b sp">SuperPlus −10 %</span>';
    if (pr.promo) badges += '<span class="b promo">' + esc(pr.promo) + '</span>';
    if (l.auto) badges += '<span class="b user">Format le moins cher</span>';
    if (l.freezeTip) badges += '<span class="b est">À cuisiner au plus tard ' + esc(DAY_NAMES[l.lastCookDay].toLowerCase()) + '</span>';
    let side = '<button class="price-btn" data-a="editprice" data-id="' + l.id + '">' + euro(net) + '</button>';
    if (isStock) side += '<button class="mini ' + (l.have ? 'on' : '') + '" data-a="have" data-id="' + l.id + '">' + (l.have ? '✓ J\'en ai' : 'J\'en ai') + '</button>';
    if (!l.have) side += '<button class="mini" data-a="rupture" data-id="' + l.id + '">Rupture ?</button>';
    return '<div class="item' + (l.checked ? ' checked' : '') + (l.have ? ' have-on' : '') + '" data-a="check" data-id="' + l.id + '"><span class="box"></span>' +
      '<button data-a="prod" data-id="' + l.id + '" aria-label="Fiche produit">' + thumb(l.id) + '</button>' +
      '<div class="main"><div class="name">' + esc(pr.n) + '</div><div class="sub">' + sub + '</div><div>' + badges + '</div></div><div class="side">' + side + '</div></div>';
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
    let h = '<h2>« ' + esc(pr.n) + ' » introuvable ?</h2><p class="small muted">Meilleures alternatives chez Delhaize, de la moins chère à la plus chère. Les quantités sont recalculées pour garder les mêmes ' + (pr.key === 'p' ? 'protéines' : pr.key === 'c' ? 'glucides' : 'quantités') + ', et le plan s\'adapte tout seul.</p>';
    if (!alts.length) h += '<p>Aucune alternative équivalente dans le catalogue.</p>';
    alts.forEach(a => {
      h += '<div class="alt">' + thumb(a.id) + '<div class="main"><div class="b600">' + esc(a.pr.n) + '</div><div class="small muted">≈ ' + (a.pr.g === 'oeufs' ? Math.round(a.g / a.pr.unit) + ' œufs' : a.g + ' g') + ' · ' + a.packs + ' × ' + esc(a.pr.u) + ' · <b>' + euro(a.cost) + '</b>' + (a.sameGroup ? '' : ' · autre famille') + '</div><div>' + badgePrice(a.pr) + (a.pr.promo ? '<span class="b promo">' + esc(a.pr.promo) + '</span>' : '') + '</div></div><button class="btn sm" data-a="dosub" data-from="' + origin + '" data-to="' + a.id + '">Prendre</button></div>';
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
    let h = '<div class="card"><div class="small muted">' + CATALOGUE.length + ' produits choisis selon tes règles (ni thon, ni charcuterie industrielle, produits peu transformés). Prix relevés sur delhaize.be le ' + esc(fmtDayDate(CATALOGUE_DATE)) + '.</div>' +
      '<div class="xs mt"><span class="b ok">Prix ✓</span> vu en ligne · <span class="b est">≈</span> estimé · <span class="b user">corrigé</span> par toi · <span class="b ok">Macros ✓ OFF</span> scanné</div>' +
      '<input type="search" id="cat-search" class="mt" placeholder="Rechercher (poulet, skyr, riz…)" data-c="search">' +
      '<div class="chips mt">' + [['tous', 'Tous'], ['prixe', 'Prix estimés'], ['macrov', 'Vérifiés'], ['photo', 'Sans photo'], ['corr', 'Corrigés']].map(c => '<button class="chip ' + (f === c[0] ? 'on' : '') + '" data-a="catfilter" data-f="' + c[0] + '">' + c[1] + '</button>').join('') + '</div>' +
      '<button class="btn tint block" data-a="scan-open">▦ Scanner un produit en rayon</button></div>';
    state.aisleOrder.forEach(rid => {
      const prods = CATALOGUE.filter(p => p.r === rid).map(p => getProduct(p.id, state)).filter(pr => {
        if (f === 'prixe') return pr.st === 'e';
        if (f === 'macrov') return pr.ms !== 'e';
        if (f === 'photo') return !imgFor(pr.id);
        if (f === 'corr') return pr.st === 'u' || pr.ms === 'label' || pr.ms === 'off';
        return true;
      });
      if (!prods.length) return;
      h += '<div class="sec-title cat-sec"><span>' + (RAYON_EMOJI[rid] || '') + ' ' + esc(RAYONS.find(r => r.id === rid).n) + '</span></div><div class="group">' + prods.map(pr => {
        const ppk = pr.pr / pr.pk * 1000;
        return '<button class="cell tap prod-row" data-a="prod" data-id="' + pr.id + '" data-s="' + esc((pr.n + ' ' + pr.id + ' ' + brandOf(pr)).toLowerCase()) + '">' + thumb(pr.id) + '<div class="grow"><div class="t">' + esc(pr.n) + '</div><div class="s">' + esc(pr.u) + ' · ≈ ' + euro(ppk) + (pr.g === 'lait' ? '/L' : '/kg') + '</div><div>' + badgePrice(pr) + badgeMacro(pr) + (pr.promo ? '<span class="b promo">' + esc(pr.promo) + '</span>' : '') + '</div></div><div class="right"><b>' + euro(pr.pr) + '</b><div>' + nsBadge(pr.ns) + '</div></div></button>';
      }).join('') + '</div>';
    });
    return h;
  }
  function applyCatalogueFilter() {
    const inp = $('#cat-search'); if (!inp) return;
    inp.value = state.ui._q || '';
    filterCatalogue(state.ui._q || '');
  }
  function filterCatalogue(q) {
    q = q.trim().toLowerCase();
    document.querySelectorAll('.prod-row').forEach(el => { el.style.display = !q || el.dataset.s.indexOf(q) >= 0 ? '' : 'none'; });
  }

  /* ---------------------------------------------------------------------
   * FICHE PRODUIT (tiroir)
   * --------------------------------------------------------------------- */
  function portionFor(id) {
    for (const d of plan.days) for (const m of d.meals) { const it = m.items.find(i => i.id === id && i.g); if (it) return it.g; }
    return null;
  }
  function fullNutrition(pr) {
    const o = state.off[pr.id];
    const ex = EXTRA[pr.id] || { x: [null, null, null, null] };
    if (o && o.nutri && pr.ms === 'off') {
      const n = o.nutri;
      return { src: 'off', rows: { kcal: n.kcal, p: n.p, c: n.c, sugars: n.sugars, f: n.f, sat: n.sat, fiber: n.fiber, salt: n.salt } };
    }
    return { src: pr.ms === 'label' ? 'label' : 'e', rows: { kcal: pr.m[0], p: pr.m[1], c: pr.m[2], sugars: ex.x[0], f: pr.m[3], sat: ex.x[1], fiber: ex.x[2], salt: ex.x[3] } };
  }
  function openProduct(id, grams, from) {
    const pr = getProduct(id, state); if (!pr) return;
    const o = state.off[id] || null;
    const ex = EXTRA[id] || {};
    const im = imgFor(id);
    const ps = priceStatusLabel(pr), ms = macroStatusLabel(pr);
    const portion = grams ? +grams : portionFor(id);
    const sp = superPlusRate(pr, state);
    const nut = fullNutrition(pr);
    const src = SOURCES[pr.src];
    const dlzSearch = 'https://www.delhaize.be/fr/search?text=' + encodeURIComponent(pr.n.replace(/^Delhaize\s+/, ''));
    let h = '<button class="icon-btn sheet-close" data-a="close">✕</button>';
    const emo = RAYON_EMOJI[pr.r] || '🛒';
    h += '<div class="ph">' + (im ? '<img src="' + esc(im.url) + '" alt="" onerror="this.parentNode.innerHTML=\'' + emo + '<span class=src>Photo indisponible hors ligne</span>\'"><span class="src">' + esc(im.src) + '</span>' : emo) + '</div>';
    h += '<div class="row mt"><label class="btn tint sm grow" style="position:relative">📷 ' + (PHOTO_URLS[id] ? 'Changer ma photo' : 'Prendre une photo') + '<input type="file" accept="image/*" capture="environment" data-c="photo" data-id="' + id + '" style="position:absolute;inset:0;opacity:0"></label>' +
      '<button class="btn tint sm grow" data-a="scan-open" data-id="' + id + '">▦ Scanner</button>' + (PHOTO_URLS[id] ? '<button class="btn gray sm" data-a="delphoto" data-id="' + id + '">🗑</button>' : '') + '</div>';
    h += '<h2 class="mt">' + esc(o && o.name ? o.name : pr.n) + '</h2><div class="muted small">' + esc(o && o.brand ? o.brand : brandOf(pr)) + ' · ' + esc(o && o.quantity ? o.quantity : pr.u) + '</div>';
    h += '<div>' + badgePrice(pr) + badgeMacro(pr) + (sp ? '<span class="b sp">SuperPlus −10 %</span>' : '') + (pr.promo ? '<span class="b promo">' + esc(pr.promo) + '</span>' : '') + '</div>';

    // Prix & caractéristiques
    const ppk = pr.pr / pr.pk * 1000;
    const nova = o && o.nova ? { v: o.nova, s: 'ok' } : (ex.nova ? { v: ex.nova, s: 'est' } : null);
    const allergens = o && o.allergens && o.allergens.length ? { v: o.allergens.join(', '), s: 'ok' } : (o ? { v: 'aucun déclaré', s: 'ok' } : (ex.al ? { v: ex.al.join(', ') + ' (probable)', s: 'est' } : { v: 'aucun connu (à vérifier)', s: 'est' }));
    const origin = o && o.origins ? { v: o.origins, s: 'ok' } : (ex.origin ? { v: ex.origin, s: 'est' } : { v: 'Non indiquée en ligne : scanne le code-barres ou regarde l\'emballage.', s: 'est' });
    h += '<div class="sec-title">Caractéristiques</div><div class="card" style="margin-top:0"><table class="kv">' +
      '<tr><td>Prix</td><td><b>' + euro(pr.pr) + '</b> · ' + esc(pr.u) + '<br><span class="b ' + ps.cls + '">' + esc(ps.txt) + '</span></td></tr>' +
      '<tr><td>Prix au kilo</td><td>≈ ' + euro(ppk) + (pr.g === 'lait' ? ' / L' : ' / kg utilisable') + '</td></tr>' +
      '<tr><td>SuperPlus (' + spName() + ')</td><td>' + (sp ? '−10 % → ' + euro(pr.pr * 0.9) : 'pas de réduction') + '</td></tr>' +
      '<tr><td>Nutri-Score</td><td>' + (o && o.ns ? nsBadge(o.ns.toUpperCase()) + ' <span class="b ok">OFF</span>' : pr.ns ? nsBadge(pr.ns) + ' <span class="xs muted">vu sur delhaize.be</span>' : 'non affiché') + '</td></tr>' +
      '<tr><td>Transformation</td><td>' + (nova ? 'NOVA ' + nova.v + ' · ' + esc(NOVA_TXT[nova.v] || '') + ' <span class="b ' + nova.s + '">' + (nova.s === 'ok' ? 'OFF' : 'estimé') + '</span>' : '—') + '</td></tr>' +
      '<tr><td>Origine</td><td>' + esc(origin.v) + (origin.s === 'ok' ? ' <span class="b ok">OFF</span>' : '') + '</td></tr>' +
      '<tr><td>Allergènes</td><td>' + esc(allergens.v) + ' <span class="b ' + allergens.s + '">' + (allergens.s === 'ok' ? 'OFF' : 'estimé') + '</span></td></tr>' +
      '<tr><td>Ingrédients</td><td>' + (o && o.ingredients ? esc(o.ingredients) : '<span class="muted">Disponibles après un scan du code-barres (Open Food Facts).</span>') + '</td></tr>' +
      (pr.note ? '<tr><td>Note</td><td>' + esc(pr.note) + '</td></tr>' : '') +
      (o && o.code ? '<tr><td>Code-barres</td><td>' + esc(o.code) + '</td></tr>' : '') +
      '</table></div>';

    // Nutrition
    const nr = nut.rows;
    const val = (v, k) => v == null ? '—' : fmtN(v * k, v * k < 10 ? 1 : 0);
    const k = portion ? portion / 100 : null;
    const rows = [['Énergie (kcal)', nr.kcal, ''], ['Protéines', nr.p, ' g'], ['Glucides', nr.c, ' g'], ['dont sucres', nr.sugars, ' g', 1], ['Lipides', nr.f, ' g'], ['dont acides gras saturés', nr.sat, ' g', 1], ['Fibres', nr.fiber, ' g'], ['Sel', nr.salt, ' g']];
    h += '<div class="sec-title">Valeurs nutritionnelles <span class="b ' + (nut.src === 'off' ? 'ok' : nut.src === 'label' ? 'user' : 'est') + '">' + (nut.src === 'off' ? 'Open Food Facts' : nut.src === 'label' ? 'étiquette' : 'moyennes estimées') + '</span></div>' +
      '<div class="card" style="margin-top:0"><table class="nut"><tr><th></th><th>100 g' + (pr.cf ? ' ' + (pr.key === 'c' || pr.g === 'lentilles' ? 'sec' : 'cru') : '') + '</th>' + (k ? '<th>Ta portion<br>' + r0(portion) + ' g</th>' : '') + '</tr>' +
      rows.map(rw => '<tr class="' + (rw[3] ? 'sub' : '') + '"><td>' + rw[0] + '</td><td>' + val(rw[1], 1) + (rw[1] == null ? '' : rw[2]) + '</td>' + (k ? '<td><b>' + val(rw[1], k) + (rw[1] == null ? '' : rw[2]) + '</b></td>' : '') + '</tr>').join('') + '</table>' +
      (pr.cf ? '<div class="xs muted mt">Pesé ' + (pr.key === 'c' || pr.g === 'lentilles' ? 'sec' : 'cru') + '. ' + (portion ? r0(portion) + ' g ≈ ' + Math.round(portion * pr.cf / 5) * 5 + ' g une fois cuit.' : '') + '</div>' : '') + '</div>';

    // Vérifier
    h += '<div class="sec-title">Vérifier ou corriger</div><div class="card" style="margin-top:0">' +
      '<div class="row"><input id="ean-in" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="Code-barres (13 chiffres)" class="grow" value="' + esc((o && o.code) || pr.msCode || '') + '"><button class="btn sm" data-a="offlookup" data-id="' + id + '">Chercher</button></div><div id="off-res" class="small mt"></div>' +
      '<details><summary>Recopier l\'étiquette (pour 100 g)</summary><div class="grid4">' +
      ['kcal', 'Prot.', 'Gluc.', 'Lip.'].map((lab, i) => '<label class="f"><span>' + lab + '</span><input id="m' + i + '" type="number" inputmode="decimal" step="0.1" value="' + pr.m[i] + '"></label>').join('') +
      '</div><button class="btn block" data-a="savemacro" data-id="' + id + '">Enregistrer ces macros</button></details>' +
      '<button class="btn tint block" data-a="editprice" data-id="' + id + '">Corriger le prix</button>' +
      (state.macroOverrides[id] ? '<button class="btn gray block" data-a="resetmacro" data-id="' + id + '">Revenir aux valeurs moyennes</button>' : '') +
      (from === 'list' ? '<button class="btn gray block" data-a="rupture" data-id="' + id + '">Produit en rupture ?</button>' : '') + '</div>';
    h += '<div class="group">' +
      '<a class="cell tap" href="' + esc(dlzSearch) + '" target="_blank" rel="noopener"><span>🔎</span><span class="grow">Chercher sur delhaize.be</span><span class="chev">›</span></a>' +
      (src ? '<a class="cell tap" href="' + esc(src) + '" target="_blank" rel="noopener"><span>🏷️</span><span class="grow">Page du rayon où le prix a été relevé</span><span class="chev">›</span></a>' : '') +
      (o && o.code ? '<a class="cell tap" href="https://world.openfoodfacts.org/product/' + esc(o.code) + '" target="_blank" rel="noopener"><span>🌍</span><span class="grow">Fiche Open Food Facts</span><span class="chev">›</span></a>' : '') + '</div>';
    openSheet(h);
  }

  /* ---------- Open Food Facts ---------- */
  const ALLERGEN_FR = { 'en:gluten': 'gluten', 'en:milk': 'lait', 'en:eggs': 'œufs', 'en:fish': 'poisson', 'en:soybeans': 'soja', 'en:peanuts': 'arachides', 'en:nuts': 'fruits à coque', 'en:mustard': 'moutarde', 'en:celery': 'céleri', 'en:sesame-seeds': 'sésame', 'en:sulphur-dioxide-and-sulphites': 'sulfites', 'en:crustaceans': 'crustacés', 'en:molluscs': 'mollusques', 'en:lupin': 'lupin' };
  async function fetchOFF(code) {
    const res = await fetch('https://world.openfoodfacts.org/api/v2/product/' + code + '.json?fields=code,product_name,product_name_fr,brands,quantity,ingredients_text_fr,ingredients_text,allergens_tags,nova_group,origins,manufacturing_places,nutriments,nutriscore_grade,image_front_url,image_front_small_url');
    const js = await res.json();
    if (!js || js.status !== 1 || !js.product) return null;
    const p = js.product, n = p.nutriments || {};
    const kcal = n['energy-kcal_100g'] != null ? n['energy-kcal_100g'] : (n['energy_100g'] != null ? n['energy_100g'] / 4.184 : null);
    const num = v => (v == null || v === '' || isNaN(v)) ? null : Math.round(Number(v) * 10) / 10;
    return {
      code, name: p.product_name_fr || p.product_name || '', brand: p.brands || '', quantity: p.quantity || '',
      ingredients: p.ingredients_text_fr || p.ingredients_text || '', allergens: (p.allergens_tags || []).map(t => ALLERGEN_FR[t] || t.replace(/^\w+:/, '')),
      nova: p.nova_group || null, origins: p.origins || p.manufacturing_places || '', ns: p.nutriscore_grade && /^[a-e]$/.test(p.nutriscore_grade) ? p.nutriscore_grade : null,
      img: p.image_front_url || null, imgSmall: p.image_front_small_url || null,
      nutri: { kcal: num(kcal), p: num(n.proteins_100g), c: num(n.carbohydrates_100g), sugars: num(n.sugars_100g), f: num(n.fat_100g), sat: num(n['saturated-fat_100g']), fiber: num(n.fiber_100g), salt: num(n.salt_100g) },
      date: todayISO()
    };
  }
  function bestCatalogueMatch(off) {
    const words = (off.name + ' ' + off.brand).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/).filter(w => w.length > 2);
    let best = null, score = 0;
    CATALOGUE.forEach(p => {
      const n = (p.n + ' ' + p.id).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      const s = words.reduce((a, w) => a + (n.indexOf(w) >= 0 ? 1 : 0), 0);
      if (s > score) { score = s; best = p.id; }
    });
    return best;
  }
  async function offLookup(id, code) {
    code = (code || ($('#ean-in') && $('#ean-in').value) || '').replace(/\D/g, '');
    const out = $('#off-res');
    if (code.length < 8) { if (out) out.textContent = 'Code-barres trop court.'; else toast('Code-barres trop court.'); return; }
    if (out) out.textContent = 'Recherche sur Open Food Facts…';
    try {
      const off = await fetchOFF(code);
      if (!off) { const msg = 'Produit ' + code + ' introuvable sur Open Food Facts. Tu peux recopier l\'étiquette dans la fiche.'; if (out) out.textContent = msg; else toast(msg); return; }
      state.ui._off = Object.assign({ target: id || null }, off);
      showOffResult();
    } catch (e) {
      const msg = 'Pas de connexion, ou Open Food Facts injoignable. Réessaie plus tard.';
      if (out) out.textContent = msg; else toast(msg);
    }
  }
  function showOffResult() {
    const o = state.ui._off; if (!o) return;
    const n = o.nutri; const complete = [n.kcal, n.p, n.c, n.f].every(v => v != null);
    const target = o.target || bestCatalogueMatch(o);
    let h = '<button class="icon-btn sheet-close" data-a="close">✕</button><h2>Trouvé sur Open Food Facts</h2>' +
      (o.imgSmall ? '<div class="ph" style="aspect-ratio:auto;height:180px"><img src="' + esc(o.img || o.imgSmall) + '" alt=""><span class="src">Open Food Facts</span></div>' : '') +
      '<div class="b600 mt">' + esc(o.name || 'Sans nom') + '</div><div class="small muted">' + esc(o.brand) + ' · ' + esc(o.quantity) + ' · ' + esc(o.code) + '</div>' +
      (complete ? '<div class="small mt">Pour 100 g : ' + n.kcal + ' kcal · P ' + n.p + ' · G ' + n.c + ' · L ' + n.f + '</div>' : '<div class="small mt" style="color:var(--warn)">Valeurs nutritionnelles incomplètes : seules la photo et les infos seront enregistrées.</div>') +
      '<label class="f mt"><span>Associer à ce produit du catalogue</span><select id="off-target">' + CATALOGUE.map(p => '<option value="' + p.id + '" ' + (p.id === target ? 'selected' : '') + '>' + esc(p.n) + '</option>').join('') + '</select></label>' +
      '<div class="xs muted">Vérifie que c\'est bien le même produit, et que les valeurs sont données pour l\'état où tu le pèses (sec, cru, égoutté).</div>' +
      '<button class="btn block" data-a="offuse">Utiliser ces infos</button><button class="btn gray block" data-a="close">Annuler</button>';
    openSheet(h);
  }
  function cacheImage(url) {
    if (!url || !('caches' in window)) return;
    fetch(url, { mode: 'no-cors' }).then(res => caches.open('ma-seche-img').then(c => c.put(url, res))).catch(() => {});
  }

  /* =====================================================================
   * ONGLET SPORT
   * ===================================================================== */
  function viewSport() {
    const sp = state.sport;
    const est = estimatedMinutes(sp.plan), sets = effectiveSets(sp.plan);
    let h = header('Sport', 'Poids du corps + haltères 12 kg');
    h += '<main>' + activeSessionBanner();
    // Planning de la semaine
    const order = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
    h += '<div class="sec-title"><b>Ma semaine</b></div><div class="group">' + order.map(k => {
      const t = state.week.dayTypes[k] || 'repos';
      return '<div class="cell"><span style="width:84px" class="b600">' + WD_NAMES[k] + '</span><div class="seg grow">' + ['repos', 'muscu', 'marche'].map(ty => '<button class="' + (t === ty ? 'on' : '') + '" data-a="dtype" data-k="' + k + '" data-t="' + ty + '">' + TYPE_ICON[ty] + '</button>').join('') + '</div></div>';
    }).join('') + '</div>';
    const warns = planWarnings(state.week.dayTypes);
    h += warns.length ? warns.map(w => '<div class="banner warn"><span>⚠️</span><div class="grow small">' + esc(w) + '</div></div>').join('') : '<div class="sec-foot">✓ 3 séances espacées d\'au moins un jour. Les calories du jour suivent automatiquement (muscu 1 750, grosse marche 1 950 kcal en phase 1).</div>';

    // Suggestions de progression
    if (sp.suggestions.length) {
      h += '<div class="sec-title"><b>Progression proposée</b></div>';
      sp.suggestions.forEach((s, i) => {
        h += '<div class="card"><div class="small">📈 ' + esc(s.text) + '</div><div class="row mt wrap">' +
          (s.kind === 'choice' ? '<button class="btn sm" data-a="sug" data-i="' + i + '" data-c="tempo">Tempo lent (3 s)</button>' + (s.next ? '<button class="btn sm tint" data-a="sug" data-i="' + i + '" data-c="variant">Variante supérieure</button>' : '') : '<button class="btn sm" data-a="sug" data-i="' + i + '" data-c="variant">Appliquer</button>') +
          '<button class="btn sm gray" data-a="sug" data-i="' + i + '" data-c="later">Plus tard</button></div></div>';
      });
    }

    // Séance type
    h += '<div class="sec-title"><b>Ma séance</b><span>≈ ' + est + ' min · ' + fmtN(sets) + ' séries</span></div><div class="group">';
    sp.plan.forEach((ex, i) => {
      const prev = previousPerf(sp.history, ex.id);
      h += '<button class="cell tap" data-a="exedit" data-i="' + i + '" style="' + (ex.enabled === false ? 'opacity:.45' : '') + '"><span class="thumb">' + (ex.kind === 'circuit' ? '🧘' : ex.kind === 'kg' ? '💪' : i === 1 ? '🚣' : '🤸') + '</span><div class="grow"><div class="t">' + esc(exerciseLabel(ex)) + (ex.tempo ? ' · tempo 3 s' : '') + '</div><div class="s">' + esc(targetText(ex)) + ' · repos ' + restText(ex.rest) + '</div>' + (prev ? '<div class="xs muted">Dernière fois : ' + esc(perfText(prev.item)) + '</div>' : '') + '</div><span class="chev">›</span></button>';
    });
    h += '</div><button class="btn block mt" data-a="' + (sp.active ? 'session-open' : 'session-start') + '">▶︎ ' + (sp.active ? 'Reprendre la séance' : 'Commencer la séance') + '</button>' +
      '<button class="btn gray block" data-a="exadd">+ Ajouter un exercice</button>';

    // Option vacuum
    h += '<div class="sec-title"><b>Routine matinale</b></div><div class="group"><div class="cell"><div class="grow"><div class="t">Stomach vacuum à jeun</div><div class="s">' + esc(VACUUM.cue) + '</div></div><label class="toggle"><input type="checkbox" data-c="vacuum" ' + (state.sched.vacuum ? 'checked' : '') + '><span></span></label></div></div>' +
      '<div class="sec-foot">Une fois activée, elle s\'ajoute à ta timeline « Aujourd\'hui », juste après le réveil.</div>';

    // Règles
    h += '<div class="sec-title"><b>Règles de sécurité</b></div><div class="card" style="margin-top:0">' + SPORT_RULES.map(r => '<div class="small" style="margin:6px 0">⛔️ ' + esc(r) + '</div>').join('') + '</div>';

    // Historique
    h += '<div class="sec-title"><b>Historique</b><span>' + sp.history.length + ' séance' + (sp.history.length > 1 ? 's' : '') + '</span></div>';
    if (!sp.history.length) h += '<div class="card small muted">Aucune séance enregistrée pour l\'instant.</div>';
    else h += '<div class="group">' + sp.history.slice().reverse().slice(0, 30).map(s => {
      const nsets = s.items.reduce((a, it) => a + it.sets.filter(x => x.done).length, 0);
      return '<button class="cell tap" data-a="histo" data-id="' + s.id + '"><div class="grow"><div class="t">' + WD_NAMES[weekdayKey(s.date)] + ' ' + esc(fmtDayDate(s.date)) + '</div><div class="s">' + (s.durationMin || '?') + ' min · ' + nsets + ' séries</div></div><span class="chev">›</span></button>';
    }).join('') + '</div>';
    h += '<button class="btn gray block mt" data-a="sportreset">Réinitialiser le programme par défaut</button>';
    return h + '</main>';
  }
  function openExerciseEditor(i, isNew) {
    const ex = isNew ? { id: 'x' + Date.now(), name: '', kind: 'reps', sets: 3, min: 8, max: 12, rest: 90, variants: ['Nouvel exercice'], variant: 0, cue: '', bodyweight: true, custom: true } : state.sport.plan[i];
    state.ui._exEdit = { i, isNew, ex: JSON.parse(JSON.stringify(ex)) };
    let h = '<h2>' + (isNew ? 'Nouvel exercice' : esc(ex.name)) + '</h2>';
    if (ex.cue) h += '<div class="tip small">💡 ' + esc(ex.cue) + '</div>';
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
    h += '<button class="btn block mt" data-a="exsave">Enregistrer</button>' +
      (!isNew && i > 0 ? '<button class="btn gray block" data-a="exmove" data-d="-1">↑ Monter dans la séance</button>' : '') +
      (!isNew && ex.custom ? '<button class="btn red block" data-a="exdel">Supprimer cet exercice</button>' : '') +
      '<button class="btn gray block" data-a="close">Annuler</button>';
    openSheet(h);
  }
  function saveExercise() {
    const e = state.ui._exEdit; if (!e) return;
    const ex = e.ex; const val = id => { const el = $('#' + id); return el ? el.value : null; };
    const num = (id, d) => { const v = parseFloat(val(id)); return isNaN(v) ? d : v; };
    if (e.isNew || ex.custom) {
      const name = (val('ex-name') || '').trim(); if (!name) { toast('Donne un nom à l\'exercice'); return; }
      ex.name = name; ex.variants = [name]; ex.kind = val('ex-kind') || 'reps'; ex.bodyweight = ex.kind === 'reps';
    }
    if (ex.kind === 'circuit') ex.stations.forEach((st, k) => { const v = val('st-' + k); if (v != null) st.variant = +v; });
    else {
      if ($('#ex-variant')) ex.variant = +val('ex-variant');
      ex.min = Math.round(num('ex-min', ex.min)); ex.max = Math.max(ex.min, Math.round(num('ex-max', ex.max)));
      ex.kg = num('ex-kg', ex.kg || 12); ex.tempo = $('#ex-tempo') ? $('#ex-tempo').checked : ex.tempo;
    }
    ex.sets = Math.max(1, Math.round(num('ex-sets', ex.sets))); ex.rest = Math.max(10, Math.round(num('ex-rest', ex.rest)));
    if ($('#ex-on')) ex.enabled = $('#ex-on').checked;
    if (e.isNew) state.sport.plan.push(ex); else state.sport.plan[e.i] = ex;
    delete state.ui._exEdit; save(); closeSheet(); render(); toast('Exercice enregistré');
  }
  function openHistory(id) {
    const s = state.sport.history.find(x => x.id === id); if (!s) return;
    let h = '<h2>Séance du ' + esc(fmtDayDate(s.date)) + '</h2><div class="small muted">' + (s.durationMin || '?') + ' min</div>';
    s.items.forEach(it => {
      if (!it.sets.some(x => x.done)) return;
      h += '<div class="mt"><div class="b600">' + esc(it.label) + (it.tempo ? ' · tempo 3 s' : '') + '</div><div class="small muted">' + esc(perfText(it)) + '</div></div>';
    });
    h += '<button class="btn red block mt" data-a="histodel" data-id="' + id + '">Supprimer cette séance</button><button class="btn gray block" data-a="close">Fermer</button>';
    openSheet(h);
  }

  /* =====================================================================
   * ÉCRANS PLEIN ÉCRAN : séance, cuisine, scanner
   * ===================================================================== */
  let overlayMounted = null;
  function renderOverlay() {
    const ov = state.ui._overlay;
    const root = $('#overlay');
    if (!ov) { if (overlayMounted) { root.innerHTML = ''; overlayMounted = null; Scanner.stop(); } return; }
    if (ov.type === 'scan') { if (overlayMounted !== 'scan') { root.innerHTML = scanHTML(); overlayMounted = 'scan'; startScan(); } return; }
    const body = root.querySelector('.full-body'); const st = body ? body.scrollTop : 0;
    root.innerHTML = ov.type === 'session' ? sessionHTML() : cookHTML();
    overlayMounted = ov.type;
    const nb = root.querySelector('.full-body'); if (nb && ov.keepScroll !== false) nb.scrollTop = st;
    ov.keepScroll = true;
  }
  function openOverlay(o) { state.ui._overlay = Object.assign({ keepScroll: false }, o); render(); }
  function closeOverlay() {
    const t = state.ui._overlay && state.ui._overlay.type;
    state.ui._overlay = null;
    if (t !== 'scan') KeepAwake.off();
    render();
  }
  function awakeLabel() { return KeepAwake.mode ? '<span class="awake">● écran maintenu allumé</span>' : '<span class="xs muted">écran : pense à ne pas verrouiller</span>'; }

  /* ---------- Séance ---------- */
  function startSession() {
    if (!state.sport.active) state.sport.active = newSession(state.sport.plan, todayISO());
    save(); Beep.unlock();
    KeepAwake.on().then(() => renderOverlay());
    openOverlay({ type: 'session' });
  }
  function sessDefault(it, si, field) {
    const prev = previousPerf(state.sport.history, it.exId);
    if (field === 'reps') {
      if (prev && prev.item.sets[si] && prev.item.sets[si].reps) return prev.item.sets[si].reps;
      return it.min;
    }
    if (field === 'kg') return (prev && prev.item.sets[si] && prev.item.sets[si].kg) || it.kg || 12;
    return 0;
  }
  function sessionHTML() {
    const s = state.sport.active; if (!s) return '';
    const it = s.items[s.idx];
    const prev = previousPerf(state.sport.history, it.exId);
    const ex = state.sport.plan.find(e => e.id === it.exId) || {};
    let h = '<div class="full"><div class="full-top"><button class="icon-btn" data-a="ov-close" aria-label="Réduire">⌄</button><div class="ttl"><b>Séance</b><span data-since="' + s.start + '"></span> · ' + awakeLabel() + '</div><button class="btn sm" data-a="session-finish">Terminer</button></div>';
    h += '<div class="chips" style="padding:10px 16px 2px">' + s.items.map((x, i) => {
      const done = x.sets.every(z => z.done);
      return '<button class="ex-chip ' + (i === s.idx ? 'on' : done ? 'done' : '') + '" data-a="sess-go" data-i="' + i + '">' + (done ? '✓ ' : '') + esc(x.name.split(' ')[0]) + '</button>';
    }).join('') + '</div>';
    h += '<div class="full-body"><div class="card"><div class="small muted">' + (s.idx + 1) + ' / ' + s.items.length + ' · ' + esc(it.name) + '</div><h2>' + esc(it.label) + (it.tempo ? ' · tempo 3 s' : '') + '</h2>' +
      '<div class="small">' + (it.kind === 'circuit' ? it.sets.length + ' tours · repos ' + restText(it.rest) + ' entre les tours' : it.sets.length + ' × ' + it.min + '–' + it.max + ' reps' + (it.perSide ? ' / bras' : '') + ' · repos ' + restText(it.rest)) + '</div>' +
      (ex.cue ? '<div class="tip small">💡 ' + esc(ex.cue) + '</div>' : '') +
      (prev ? '<div class="prev mt">Séance précédente (' + esc(fmtDayDate(prev.date)) + ') : <b>' + esc(perfText(prev.item)) + '</b></div>' : '<div class="prev mt">Première fois : prends tes marques.</div>') + '</div>';
    const hold = state.ui._hold;
    if (hold && hold.item === s.idx) {
      h += '<div class="card hold"><div class="small muted">' + esc(hold.label) + ' · objectif ' + hold.min + '–' + hold.max + ' s</div><div class="big" data-since-s="' + hold.start + '">0</div><div class="small muted">Côtes rentrées, bas du dos plaqué, respire.</div><button class="btn block mt" data-a="hold-stop">Stop</button></div>';
    }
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
    // Bas d'écran : repos ou navigation
    const rest = s.rest && s.rest.end > Date.now() ? s.rest : null;
    h += '<div class="full-bottom">';
    if (rest) {
      h += '<div class="rest" id="rest-box"><div><div class="xs muted">Repos</div><div class="big" data-end="' + rest.end + '" data-kind="rest"></div></div><div class="track"><i data-progress-end="' + rest.end + '" data-total="' + rest.total + '"></i></div><button class="btn sm gray" data-a="rest-add">+15 s</button><button class="btn sm" data-a="rest-skip">Passer</button></div>';
    } else {
      const last = s.idx === s.items.length - 1;
      h += '<div class="row"><button class="btn gray" data-a="sess-go" data-i="' + Math.max(0, s.idx - 1) + '" ' + (s.idx === 0 ? 'disabled' : '') + '>←</button>' +
        (last ? '<button class="btn grow" data-a="session-finish">Terminer la séance</button>' : '<button class="btn grow" data-a="sess-go" data-i="' + (s.idx + 1) + '">Exercice suivant →</button>') + '</div>';
    }
    return h + '</div></div>';
  }
  function finishSession() {
    const s = state.sport.active; if (!s) return;
    const doneSets = s.items.reduce((a, it) => a + it.sets.filter(x => x.done).length, 0);
    if (!doneSets) { state.sport.active = null; save(); state.ui._overlay = null; KeepAwake.off(); render(); toast('Séance annulée (aucune série validée)'); return; }
    const sugg = progressionSuggestions(s, state.sport.plan);
    const durationMin = Math.max(1, Math.round((Date.now() - s.start) / 60000));
    state.sport.history.push({ id: s.id, date: s.date, start: s.start, durationMin, items: s.items.map(it => Object.assign({}, it)) });
    sugg.forEach(n => {
      state.sport.suggestions = state.sport.suggestions.filter(o => !(o.exId === n.exId && o.station === n.station));
      state.sport.suggestions.push(n);
    });
    state.sport.active = null; state.ui._hold = null; state.ui._overlay = null;
    KeepAwake.off(); save(); render();
    openSheet('<h2>Séance terminée 💪</h2><div class="small muted">' + durationMin + ' min · ' + doneSets + ' séries validées</div>' +
      (sugg.length ? '<div class="sec-title">Progression</div>' + sugg.map(x => '<div class="tip small">📈 ' + esc(x.text) + '</div>').join('') + '<div class="xs muted mt">Tu pourras appliquer ces propositions depuis l\'onglet Sport.</div>' : '<div class="tip small">Continue comme ça : dès que tu atteins le seuil de reps sur toutes tes séries, l\'app te proposera de progresser.</div>') +
      '<button class="btn block mt" data-a="close">OK</button>');
  }

  /* ---------- Mode cuisine ---------- */
  function cookHTML() {
    const ov = state.ui._overlay; const pd = planDayFor(ov.date); if (!pd) return '';
    const meal = pd.meals.find(m => m.slot === 'din'); if (!meal) return '';
    const steps = fillSteps(meal.tpl.steps, meal.cookTotals || {}, Object.fromEntries(meal.items.map(i => [i.id, i.g || 0])), state);
    const doneSteps = ov.done || {};
    let h = '<div class="full"><div class="full-top"><button class="icon-btn" data-a="ov-close" aria-label="Fermer">✕</button><div class="ttl"><b>' + esc(meal.tpl.n) + '</b>' + awakeLabel() + '</div></div>';
    h += '<div class="timers" id="timers">' + timersHTML() + '</div>';
    h += '<div class="full-body"><div class="card"><div class="small muted">Quantités pour ' + (meal.nextLunch ? '2 portions (ce soir + demain midi)' : '1 portion') + '</div><div class="ing">' +
      meal.items.filter(i => i.role !== 'S').map(it => '<button class="cell tap" data-a="prod" data-id="' + it.id + '" data-g="' + (it.g || 0) + '">' + thumb(it.id) + '<span class="n">' + esc(it.pr.n) + '</span><span class="q small">' + esc(fmtQty(it.pr, (meal.cookTotals || {})[it.id] || it.g, { noCooked: true })) + '</span></button>').join('') +
      meal.items.filter(i => i.role === 'S').map(it => '<div class="cell"><span class="n small">' + esc(it.pr.n) + '</span><span class="q small">' + esc(it.txt) + '</span></div>').join('') + '</div></div>';
    h += '<div class="card">' + steps.map((st, i) => {
      const m = /^Taque (\d)\s*—\s*/.exec(st);
      let txt = esc(m ? st.slice(m[0].length) : st);
      const label = (m ? 'Taque ' + m[1] + ' · ' : '') + 'étape ' + (i + 1);
      txt = txt.replace(/(\d+)(?:\s*[–-]\s*(\d+))?\s*min\b/g, (all, a, b) => '<button class="timer-chip" data-a="ctimer" data-sec="' + (+a * 60) + '" data-label="' + esc(label) + '">⏱ ' + all + '</button>');
      txt = txt.replace(/\b(\d+)\s*s\b(?![a-zé])/g, (all, a) => '<button class="timer-chip" data-a="ctimer" data-sec="' + (+a) + '" data-label="' + esc(label) + '">⏱ ' + all + '</button>');
      return '<div class="step-c ' + (doneSteps[i] ? 'done' : '') + '"><button class="num" data-a="cstep" data-i="' + i + '">' + (doneSteps[i] ? '✓' : i + 1) + '</button><div class="txt">' + (m ? '<span class="taque t' + m[1] + '">Taque ' + m[1] + '</span><br>' : '') + txt + '</div></div>';
    }).join('') + '</div>';
    if (meal.tpl.tip) h += '<div class="tip">💡 ' + esc(meal.tpl.tip) + '</div>';
    h += '<div class="xs muted mt">Touche un temps (⏱) pour lancer le minuteur correspondant. Il reste juste même si tu verrouilles l\'écran, mais l\'iPhone ne sonne que si l\'app est ouverte.</div></div></div>';
    return h;
  }
  function timersHTML() {
    const ts = state.timers;
    if (!ts.length) return '<span class="xs muted" style="padding:6px 2px">Aucun minuteur en cours.</span>';
    return ts.map(t => '<div class="timer ' + (t.end <= Date.now() ? 'end' : '') + '" data-a="tdismiss" data-id="' + t.id + '"><b data-end="' + t.end + '" data-kind="timer" data-id="' + t.id + '"></b><span>' + esc(t.label) + ' · ✕</span></div>').join('');
  }

  /* ---------- Scanner ---------- */
  function scanHTML() {
    return '<div class="full" style="background:#000"><div class="full-top" style="background:rgba(0,0,0,.6);border:0;color:#fff"><button class="icon-btn" style="background:rgba(255,255,255,.2);color:#fff" data-a="ov-close">✕</button><div class="ttl"><b>Scanner un code-barres</b><span style="color:#ccc">EAN-13, sur l\'emballage</span></div></div>' +
      '<div class="scan-wrap"><video id="scan-video" playsinline muted autoplay></video><div class="scan-frame"></div><div class="scan-msg" id="scan-msg">Aligne le code-barres dans le cadre, bien à plat et éclairé.</div></div>' +
      '<div style="padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:#111;display:flex;gap:8px"><label class="btn gray grow" style="position:relative;color:#fff;background:#333">📷 Photo du code<input type="file" accept="image/*" capture="environment" data-c="scanphoto" style="position:absolute;inset:0;opacity:0"></label><button class="btn gray grow" style="color:#fff;background:#333" data-a="scan-manual">⌨︎ Saisir</button></div></div>';
  }
  function startScan() {
    const v = $('#scan-video'); const msg = $('#scan-msg');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { msg.textContent = 'Caméra indisponible ici : utilise « Photo du code » ou « Saisir ».'; return; }
    Scanner.start(v, code => { onScanned(code); }, err => { msg.textContent = 'Caméra refusée ou indisponible (' + (err && err.name || 'erreur') + '). Utilise « Photo du code » ou « Saisir ».'; });
  }
  function onScanned(code) {
    const target = state.ui._overlay && state.ui._overlay.target;
    state.ui._overlay = null; Scanner.stop(); render();
    toast('Code ' + code + ' lu ✓');
    offLookup(target, code);
  }

  /* ---------------------------------------------------------------------
   * ONGLET RÉGLAGES
   * --------------------------------------------------------------------- */
  function viewReglages() {
    const pf = state.profile;
    const standalone = window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
    let h = header('Réglages', 'Version ' + APP_VERSION);
    h += '<main>';
    if (!standalone) h += '<div class="banner info"><span style="font-size:22px">📲</span><div class="grow small"><b>Installe l\'app</b>Dans Safari : Partager → « Sur l\'écran d\'accueil ».</div></div>';
    const when = state.lastBackup ? new Date(state.lastBackup).toLocaleString('fr-BE', { dateStyle: 'medium', timeStyle: 'short' }) : 'jamais';
    h += '<div class="sec-title"><b>💾 Sauvegarde</b></div><div class="card" style="margin-top:0"><div class="small">Dernière sauvegarde : <b>' + esc(when) + '</b></div><div class="xs muted">Tes données (et tes photos) restent sur ton iPhone. Exporte chaque semaine : 1 clic, puis « Enregistrer dans Fichiers ».</div>' +
      '<button class="btn block" data-a="export">Exporter une sauvegarde</button><button class="btn gray block" data-a="import">Importer une sauvegarde</button></div>';

    h += '<div class="sec-title"><b>Apparence</b></div><div class="group"><div class="cell"><div class="seg grow">' + [['auto', 'Auto'], ['light', 'Clair'], ['dark', 'Sombre']].map(t => '<button class="' + (state.ui.theme === t[0] ? 'on' : '') + '" data-a="theme" data-t="' + t[0] + '">' + t[1] + '</button>').join('') + '</div></div></div>';

    const T = { repos: dayTargets(state, 'repos'), muscu: dayTargets(state, 'muscu'), marche: dayTargets(state, 'marche') };
    const maint = pf.mode === 'maintien';
    h += '<div class="sec-title"><b>🎯 Objectifs de sèche</b></div><div class="card" style="margin-top:0">' +
      '<div class="seg"><button class="' + (pf.phase !== 2 ? 'on' : '') + '" data-a="phase" data-p="1">Phase 1 · sem. 1–4</button><button class="' + (pf.phase === 2 ? 'on' : '') + '" data-a="phase" data-p="2">Phase 2 · mois 2–3</button></div>' +
      '<div class="xs muted mt">Passe en phase 2 quand ta perte descend sous 300 g par semaine (proposé automatiquement en V5).</div>' +
      '<div class="row mt"><button class="btn gray" data-a="adj" data-d="-50" ' + (maint ? 'disabled' : '') + '>−50</button><div class="grow center"><div style="font-size:22px;font-weight:800">' + (pf.kcalAdjust > 0 ? '+' : '') + pf.kcalAdjust + ' kcal</div><div class="xs muted">réglage manuel, glucides uniquement</div></div><button class="btn gray" data-a="adj" data-d="50" ' + (maint ? 'disabled' : '') + '>+50</button></div>' +
      (pf.kcalAdjust ? '<div class="center"><button class="link-btn" data-a="adj" data-d="0">Remettre à 0</button></div>' : '') +
      '<table class="kv mt"><tr><td>Jour</td><td><b>kcal</b> · P · L · G</td></tr>' + ['repos', 'muscu', 'marche'].map(k => '<tr><td>' + TYPE_ICON[k] + ' ' + TYPE_NAME[k] + '</td><td><b>' + T[k].kcal + '</b> · ' + T[k].p + ' · ' + T[k].f + ' · ' + T[k].c + ' g' + (T[k].floored ? ' <span class="b est">plancher</span>' : '') + '</td></tr>').join('') + '</table>' +
      '<div class="grid2"><label class="f"><span>Protéines / jour</span><select data-c="pf" data-k="protG">' + [125, 126, 127, 128, 129, 130].map(v => '<option value="' + v + '" ' + (pf.protG == v ? 'selected' : '') + '>' + v + ' g</option>').join('') + '</select></label>' +
      '<label class="f"><span>Lipides / jour</span><select data-c="pf" data-k="fatG">' + [45, 46, 47, 48, 49, 50].map(v => '<option value="' + v + '" ' + (pf.fatG == v ? 'selected' : '') + '>' + v + ' g</option>').join('') + '</select></label></div>' +
      '<div class="xs muted">Jamais sous 1 500 kcal. Protéines fixes tous les jours.</div>' +
      '<h3>Pause maintien</h3><div class="xs muted">Vers la semaine 7–8, ou en cas de grosse fatigue ou de muscles « plats » : 4 à 5 jours à 2 050 kcal, seuls les glucides montent.</div>' +
      (maint ? '<button class="btn block" data-a="mode" data-m="seche">Terminer la pause</button>' : '<button class="btn tint block" data-a="mode" data-m="maintien">Démarrer une pause maintien</button>') +
      '<div class="grid2 mt">' + numField('Poids à jeun (kg)', 'weightKg', pf.weightKg, 0.1, 40, 120) + numField('Taille (cm)', 'heightCm', pf.heightCm, 1, 140, 210) + '</div></div>';

    const sc = state.sched;
    h += '<div class="sec-title"><b>⏰ Rythme & hydratation</b></div><div class="group">' +
      '<div class="cell"><span class="grow">Réveil cible</span><input type="time" style="max-width:120px" value="' + esc(sc.targetWake) + '" data-c="targetwake"></div>' +
      '<div class="cell"><span class="grow">Sommeil visé</span><select style="max-width:120px" data-c="sleeph">' + [7, 7.5, 8, 8.5, 9].map(v => '<option value="' + v + '" ' + (sc.sleepH == v ? 'selected' : '') + '>' + fmtN(v, 1) + ' h</option>').join('') + '</select></div>' +
      '<div class="cell"><span class="grow">Objectif d\'eau</span><select style="max-width:120px" data-c="watergoal">' + [2200, 2300, 2400, 2500].map(v => '<option value="' + v + '" ' + (sc.waterGoal == v ? 'selected' : '') + '>' + fmtN(v / 1000, 1) + ' L</option>').join('') + '</select></div>' +
      '<div class="cell"><span class="grow">Stomach vacuum le matin</span><label class="toggle"><input type="checkbox" data-c="vacuum" ' + (sc.vacuum ? 'checked' : '') + '><span></span></label></div></div>';

    h += '<div class="sec-title"><b>🦁 Carte SuperPlus</b></div><div class="card" style="margin-top:0"><select data-c="pf" data-k="superplus">' + [['gratuite', 'Gratuite (avec personnalisation)'], ['familles', 'Familles (payante)'], ['aucune', 'Pas de carte']].map(o => '<option value="' + o[0] + '" ' + (pf.superplus === o[0] ? 'selected' : '') + '>' + o[1] + '</option>').join('') + '</select>' +
      '<div class="xs muted mt">Gratuite : −10 % sur les fruits et légumes Nutri-Score A/B et sur la gamme végétale Delhaize. Familles : −10 % sur tout A/B. Les surgelés ne sont pas comptés (hypothèse prudente).</div></div>';

    h += '<div class="sec-title"><b>📅 Semaine de repas</b></div><div class="card" style="margin-top:0"><div class="small muted">Dîners : ' + plan.dinners.map(id => esc(DINNERS.find(d => d.id === id).n.split(',')[0])).join(' → ') + '</div>' +
      '<button class="btn gray block" data-a="reroll">🔀 Autre combinaison de dîners</button><button class="btn gray block" data-a="newweek">⏭ Passer à la semaine suivante</button>' +
      '<label class="row mt small"><span class="toggle"><input type="checkbox" data-c="autocheap" ' + (pf.autoCheapest !== false ? 'checked' : '') + '><span></span></span><span class="grow">Prendre automatiquement le format ou la marque la moins chère (même produit)</span></label>' +
      '<div class="xs muted mt">Le type de chaque jour (repos, muscu, marche) se règle dans l\'onglet Sport.</div></div>';

    h += '<div class="sec-title"><b>🧭 Ordre des rayons</b></div><div class="group">' + state.aisleOrder.map((rid, i) => '<div class="cell"><span class="grow">' + (RAYON_EMOJI[rid] || '') + ' ' + esc(RAYONS.find(r => r.id === rid).n) + '</span><button class="icon-btn" data-a="aisle" data-i="' + i + '" data-d="-1" ' + (i === 0 ? 'disabled' : '') + '>↑</button><button class="icon-btn" data-a="aisle" data-i="' + i + '" data-d="1" ' + (i === state.aisleOrder.length - 1 ? 'disabled' : '') + '>↓</button></div>').join('') + '</div>';

    h += '<div class="sec-title"><b>ℹ️ À propos</b></div><div class="card" style="margin-top:0"><div class="xs muted">Prix relevés sur delhaize.be le ' + esc(fmtDayDate(CATALOGUE_DATE)) + '. Macros moyennes tant que tu n\'as pas scanné le produit. Photos et infos détaillées : Open Food Facts (base ouverte) ou tes propres photos. Tout fonctionne hors connexion, sauf la recherche Open Food Facts.</div>' +
      '<button class="btn tint block" data-a="goto-cat">🏷️ Ouvrir le catalogue</button><button class="btn red block" data-a="reset">Tout réinitialiser</button></div>';
    return h + '</main>';
  }
  function numField(label, k, v, step, min, max) {
    return '<label class="f"><span>' + label + '</span><input type="number" inputmode="decimal" step="' + step + '" min="' + min + '" max="' + max + '" value="' + v + '" data-c="pf" data-k="' + k + '"></label>';
  }

  /* =====================================================================
   * SAUVEGARDE (avec photos)
   * ===================================================================== */
  async function doExport() {
    const photos = {};
    try { for (const k of await PhotoDB.keys()) { const b = await PhotoDB.get(k); if (b) photos[k] = await blobToDataURL(b); } } catch (e) { /* pas de photos */ }
    const data = JSON.stringify({ app: 'ma-seche', version: APP_VERSION, exportedAt: new Date().toISOString(), state, photos }, noTemp);
    const name = 'ma-seche-sauvegarde-' + todayISO() + '.json';
    const file = new File([data], name, { type: 'application/json' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Sauvegarde Ma sèche' }); markBackup(); return; }
    } catch (e) { if (e && e.name === 'AbortError') { toast('Sauvegarde annulée.'); return; } }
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
    state = migrate(js.state); state.lastBackup = js.exportedAt;
    if (js.photos) {
      try {
        await PhotoDB.clear(); Object.keys(PHOTO_URLS).forEach(k => { URL.revokeObjectURL(PHOTO_URLS[k]); delete PHOTO_URLS[k]; });
        for (const k of Object.keys(js.photos)) { const b = await dataURLToBlob(js.photos[k]); await PhotoDB.put(k, b); PHOTO_URLS[k] = URL.createObjectURL(b); }
      } catch (e) { toast('Photos non restaurées (stockage indisponible).'); }
    }
    save(); closeSheet(); render(); toast('Sauvegarde restaurée ✓');
  }

  /* =====================================================================
   * ACTIONS
   * ===================================================================== */
  function currentDate() { return todayISO(); }
  const A = {
    tab: el => { state.ui.tab = el.dataset.t; save(); render(); window.scrollTo(0, 0); },
    day: el => { state.ui.day = el.dataset.k; save(); render(); },
    dtype: el => { state.week.dayTypes[el.dataset.k] = el.dataset.t; save(); render(); },
    'dtype-date': el => {
      const date = el.dataset.date; const i = daysBetween(state.week.start, date);
      const k = i >= 0 && i < DAY_KEYS.length ? DAY_KEYS[i] : weekdayKey(date);
      state.week.dayTypes[k] = el.dataset.t; save(); render();
    },
    eat: el => { const r = dayRec(el.dataset.date); r.eaten[el.dataset.slot] = !r.eaten[el.dataset.slot]; save(); if (sheetOpen()) openMealSheet(el.dataset.date, el.dataset.slot); render(); },
    mealsheet: el => openMealSheet(el.dataset.date, el.dataset.slot),
    water: el => { const r = dayRec(currentDate()); r.water = Math.max(0, (r.water || 0) + (+el.dataset.ml)); save(); render(); },
    wmark: el => { const r = dayRec(currentDate()); const i = el.dataset.i; if (r.wdone[i]) { r.wdone[i] = false; r.water = Math.max(0, r.water - (+el.dataset.ml)); } else { r.wdone[i] = true; r.water += +el.dataset.ml; } save(); render(); },
    vacuum: () => { const r = dayRec(currentDate()); r.vacuumDone = !r.vacuumDone; save(); render(); },
    wakenow: () => { const r = dayRec(currentDate()); r.wake = hm(nowMin()).replace('h', ':'); save(); render(); toast('Journée recalée sur ' + hm(nowMin())); },
    sportmode: el => { dayRec(currentDate()).sportMode = el.dataset.m; save(); render(); },
    storemode: () => { state.ui.storeMode = !state.ui.storeMode; save(); render(); },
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
    cview: el => { state.ui.coursesView = el.dataset.v; save(); render(); },
    'goto-cat': () => { state.ui.tab = 'courses'; state.ui.coursesView = 'catalogue'; save(); render(); window.scrollTo(0, 0); },
    catfilter: el => { state.ui.catFilter = el.dataset.f; save(); render(); },
    prod: el => openProduct(el.dataset.id, el.dataset.g ? +el.dataset.g : null, el.closest('.item') ? 'list' : null),
    offlookup: el => offLookup(el.dataset.id),
    offuse: () => {
      const o = state.ui._off; if (!o) return;
      const id = ($('#off-target') && $('#off-target').value) || o.target; if (!id) return;
      const info = Object.assign({}, o); delete info.target;
      state.off[id] = info;
      const n = o.nutri;
      if ([n.kcal, n.p, n.c, n.f].every(v => v != null)) state.macroOverrides[id] = { m: [n.kcal, n.p, n.c, n.f], src: 'off', code: o.code, date: todayISO(), name: o.name };
      cacheImage(o.img); cacheImage(o.imgSmall);
      delete state.ui._off; save(); render(); openProduct(id); toast('Fiche mise à jour avec Open Food Facts ✓');
    },
    savemacro: el => {
      const m = [0, 1, 2, 3].map(i => parseFloat(String($('#m' + i).value).replace(',', '.')));
      if (m.some(v => !(v >= 0))) { toast('Valeurs invalides'); return; }
      state.macroOverrides[el.dataset.id] = { m, src: 'label', date: todayISO() };
      save(); render(); openProduct(el.dataset.id); toast('Macros enregistrées ✓');
    },
    resetmacro: el => { delete state.macroOverrides[el.dataset.id]; save(); render(); openProduct(el.dataset.id); },
    delphoto: async el => { const id = el.dataset.id; await PhotoDB.del(id); if (PHOTO_URLS[id]) { URL.revokeObjectURL(PHOTO_URLS[id]); delete PHOTO_URLS[id]; } render(); openProduct(id); },
    'scan-open': el => { closeSheet(); openOverlay({ type: 'scan', target: el.dataset.id || null }); },
    'scan-manual': () => {
      const target = state.ui._overlay && state.ui._overlay.target;
      state.ui._overlay = null; Scanner.stop(); render();
      openSheet('<h2>Saisir le code-barres</h2><input id="ean-in" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="13 chiffres sous les barres"><div id="off-res" class="small mt"></div><button class="btn block" data-a="offlookup" data-id="' + (target || '') + '">Chercher</button><button class="btn gray block" data-a="close">Annuler</button>');
      setTimeout(() => { const i = $('#ean-in'); if (i) i.focus(); }, 80);
    },
    'ov-close': () => { if (state.ui._overlay && state.ui._overlay.type === 'scan') Scanner.stop(); closeOverlay(); },
    'cook-open': el => { closeSheet(); Beep.unlock(); KeepAwake.on().then(() => renderOverlay()); openOverlay({ type: 'cook', date: el.dataset.date, done: {} }); },
    cstep: el => { const ov = state.ui._overlay; ov.done = ov.done || {}; ov.done[el.dataset.i] = !ov.done[el.dataset.i]; renderOverlay(); },
    ctimer: el => {
      const sec = +el.dataset.sec;
      state.timers.push({ id: 't' + Date.now(), label: el.dataset.label + ' · ' + mmss(sec), end: Date.now() + sec * 1000, total: sec });
      save(); renderOverlay(); toast('Minuteur lancé : ' + mmss(sec));
    },
    tdismiss: el => { state.timers = state.timers.filter(t => t.id !== el.dataset.id); save(); renderOverlay(); },
    'session-start': () => startSession(),
    'session-open': () => { KeepAwake.on().then(() => renderOverlay()); openOverlay({ type: 'session' }); },
    'session-finish': () => openSheet('<h2>Terminer la séance ?</h2><p class="small muted">Les séries validées seront enregistrées dans l\'historique.</p><button class="btn block" data-a="session-finish-ok">Terminer et enregistrer</button><button class="btn red block" data-a="session-cancel">Abandonner sans enregistrer</button><button class="btn gray block" data-a="close">Continuer la séance</button>'),
    'session-finish-ok': () => { closeSheet(); finishSession(); },
    'session-cancel': () => { state.sport.active = null; state.ui._overlay = null; state.ui._hold = null; KeepAwake.off(); save(); closeSheet(); render(); toast('Séance abandonnée'); },
    'sess-go': el => { const s = state.sport.active; s.idx = Math.max(0, Math.min(s.items.length - 1, +el.dataset.i)); state.ui._hold = null; state.ui._overlay.keepScroll = false; save(); renderOverlay(); },
    sv: el => {
      const s = state.sport.active, it = s.items[s.idx], si = +el.dataset.s, f = el.dataset.f, d = +el.dataset.d;
      const set = it.sets[si];
      const cur = set[f] != null ? set[f] : sessDefault(it, si, f);
      set[f] = Math.max(f === 'kg' ? 0 : 0, Math.round((cur + d) * 2) / 2);
      save(); renderOverlay();
    },
    hv: el => {
      const s = state.sport.active, it = s.items[s.idx], si = +el.dataset.s, k = el.dataset.k, d = +el.dataset.d;
      const st = it.stations.find(x => x.key === k); const set = it.sets[si];
      const cur = set.vals[k] != null ? set.vals[k] : st.min;
      set.vals[k] = Math.max(0, cur + d); save(); renderOverlay();
    },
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
    'rest-skip': () => {
      const s = state.sport.active; s.rest = null;
      const it = s.items[s.idx];
      if (it.sets.every(z => z.done) && s.idx < s.items.length - 1) { s.idx++; state.ui._overlay.keepScroll = false; }
      save(); renderOverlay();
    },
    'hold-start': el => {
      const s = state.sport.active, it = s.items[s.idx];
      const st = it.stations.find(x => x.key === el.dataset.k);
      state.ui._hold = { item: s.idx, set: +el.dataset.s, key: st.key, label: st.label, min: st.min, max: st.max, start: Date.now(), beeped: false };
      state.ui._overlay.keepScroll = false; renderOverlay();
    },
    'hold-stop': () => {
      const hd = state.ui._hold; if (!hd) return;
      const s = state.sport.active; const it = s.items[hd.item];
      it.sets[hd.set].vals[hd.key] = Math.round((Date.now() - hd.start) / 1000);
      state.ui._hold = null; save(); renderOverlay();
    },
    sug: el => {
      const i = +el.dataset.i, c = el.dataset.c; const sg = state.sport.suggestions[i]; if (!sg) return;
      if (c !== 'later') applySuggestion(state.sport.plan, sg, c);
      state.sport.suggestions.splice(i, 1); save(); render();
      if (c !== 'later') toast('Progression appliquée ✓');
    },
    exedit: el => openExerciseEditor(+el.dataset.i, false),
    exadd: () => openExerciseEditor(state.sport.plan.length, true),
    exsave: () => saveExercise(),
    exdel: () => { const e = state.ui._exEdit; if (e) { state.sport.plan.splice(e.i, 1); delete state.ui._exEdit; save(); closeSheet(); render(); } },
    exmove: el => { const e = state.ui._exEdit; if (!e) return; const p = state.sport.plan; const j = e.i + (+el.dataset.d); if (j < 0) return; [p[e.i], p[j]] = [p[j], p[e.i]]; delete state.ui._exEdit; save(); closeSheet(); render(); },
    histo: el => openHistory(el.dataset.id),
    histodel: el => { state.sport.history = state.sport.history.filter(s => s.id !== el.dataset.id); save(); closeSheet(); render(); toast('Séance supprimée'); },
    sportreset: () => openSheet('<h2>Programme par défaut ?</h2><p class="small">Les variantes, séries et exercices ajoutés seront remplacés par la séance type. L\'historique est conservé.</p><button class="btn red block" data-a="sportreset-ok">Réinitialiser le programme</button><button class="btn gray block" data-a="close">Annuler</button>'),
    'sportreset-ok': () => { state.sport.plan = sportDefaults(); state.sport.suggestions = []; save(); closeSheet(); render(); },
    theme: el => { state.ui.theme = el.dataset.t; save(); render(); },
    phase: el => { state.profile.phase = +el.dataset.p; save(); render(); toast('Phase ' + el.dataset.p + ' activée'); },
    adj: el => { const d = +el.dataset.d; state.profile.kcalAdjust = d === 0 ? 0 : Math.max(-500, Math.min(500, (state.profile.kcalAdjust || 0) + d)); save(); render(); },
    mode: el => { state.profile.mode = el.dataset.m; if (el.dataset.m === 'maintien') state.profile.maintienStart = todayISO(); save(); render(); toast(el.dataset.m === 'maintien' ? 'Pause maintien : 2 050 kcal/jour' : 'Retour à la sèche'); },
    export: () => doExport(),
    import: () => { const f = $('#import-file'); f.value = ''; f.click(); },
    confirmimport: () => confirmImport(),
    reroll: () => { state.week.seed = (state.week.seed + 7919) % 1e9; state.week.dinners = generateDinners(state.week.seed); state.week.subs = {}; save(); render(); toast('Nouvelle combinaison de dîners'); },
    newweek: () => {
      let next = upcomingSunday(todayISO());
      if (daysBetween(state.week.start, next) < 7) next = addDays(state.week.start, 7);
      state.week = newWeekObj(next, (state.week.seed + 104729) % 1e9, state.week.dayTypes, state.week.walkKm);
      state.ui.day = null; save(); render(); toast('Semaine du ' + fmtDayDate(next) + ' prête');
    },
    aisle: el => { const i = +el.dataset.i, d = +el.dataset.d, o = state.aisleOrder; const j = i + d; if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; save(); render(); },
    reset: () => openSheet('<h2>Tout réinitialiser ?</h2><p>Toutes tes données seront effacées de cet iPhone. Exporte d\'abord une sauvegarde.</p><button class="btn red block" data-a="confirmreset">Oui, tout effacer</button><button class="btn gray block" data-a="close">Annuler</button>'),
    confirmreset: async () => { localStorage.removeItem(STORE_KEY); try { await PhotoDB.clear(); } catch (e) {} Object.keys(PHOTO_URLS).forEach(k => delete PHOTO_URLS[k]); state = defaultState(); save(); closeSheet(); render(); },
    close: () => closeSheet()
  };

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-a]');
    if (!el) return;
    const fn = A[el.dataset.a];
    if (!fn || el.tagName === 'INPUT') return;
    if (el.tagName === 'A' && el.getAttribute('href')) return;
    e.preventDefault();
    fn(el, e);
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
    } else if (c === 'autocheap') { state.profile.autoCheapest = el.checked; save(); render(); }
    else if (c === 'wake') { if (el.value) { dayRec(currentDate()).wake = el.value; save(); render(); } }
    else if (c === 'targetwake') { if (el.value) { state.sched.targetWake = el.value; save(); render(); } }
    else if (c === 'sleeph') { state.sched.sleepH = parseFloat(el.value); save(); render(); }
    else if (c === 'watergoal') { state.sched.waterGoal = +el.value; save(); render(); }
    else if (c === 'vacuum') { state.sched.vacuum = el.checked; save(); render(); }
    else if (c === 'photo') {
      const f = el.files && el.files[0]; const id = el.dataset.id; if (!f) return;
      try {
        const blob = await compressImage(f, 700);
        await PhotoDB.put(id, blob);
        if (PHOTO_URLS[id]) URL.revokeObjectURL(PHOTO_URLS[id]);
        PHOTO_URLS[id] = URL.createObjectURL(blob);
        render(); openProduct(id); toast('Photo enregistrée ✓');
      } catch (err) { toast('Impossible d\'enregistrer la photo.'); }
    } else if (c === 'scanphoto') {
      const f = el.files && el.files[0]; if (!f) return;
      const msg = $('#scan-msg'); if (msg) msg.textContent = 'Analyse de la photo…';
      const code = await Scanner.decodeFile(f);
      if (code) onScanned(code); else if (msg) msg.textContent = 'Code non lu sur cette photo. Rapproche-toi, évite les reflets, ou utilise « Saisir ».';
    }
  });
  document.addEventListener('input', e => { if (e.target.dataset.c === 'search') { state.ui._q = e.target.value; filterCatalogue(e.target.value); } });
  $('#import-file').addEventListener('change', e => { const f = e.target.files && e.target.files[0]; if (f) doImportFile(f); });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener && window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

  /* =====================================================================
   * HORLOGE : comptes à rebours, chronos, bips
   * ===================================================================== */
  function tick() {
    const now = Date.now();
    document.querySelectorAll('[data-end]').forEach(el => {
      const left = (+el.dataset.end - now) / 1000;
      el.textContent = left > 0 ? mmss(left) : (el.dataset.kind === 'timer' ? 'Terminé !' : '0:00');
    });
    document.querySelectorAll('[data-progress-end]').forEach(el => {
      const left = (+el.dataset.progressEnd - now) / 1000; const tot = +el.dataset.total || 1;
      el.style.width = Math.max(0, Math.min(100, 100 - left / tot * 100)) + '%';
    });
    document.querySelectorAll('[data-since]').forEach(el => { el.textContent = mmss((now - +el.dataset.since) / 1000) + ' écoulées'; });
    document.querySelectorAll('[data-since-s]').forEach(el => { el.textContent = Math.floor((now - +el.dataset.sinceS) / 1000) + ' s'; });
    // fin du repos
    const s = state.sport.active;
    if (s && s.rest && !s.rest.fired && s.rest.end <= now) {
      s.rest.fired = true; Beep.play(3); save();
      const it = s.items[s.idx];
      if (it.sets.every(z => z.done) && s.idx < s.items.length - 1) { s.idx++; if (state.ui._overlay) state.ui._overlay.keepScroll = false; }
      s.rest = null; save();
      if (state.ui._overlay && state.ui._overlay.type === 'session') { renderOverlay(); const b = document.querySelector('.full-body'); if (b) b.classList.add('flash'); }
      toast('Repos terminé : série suivante !');
    }
    // chrono de gainage : bip à l'objectif mini puis maxi
    const hd = state.ui._hold;
    if (hd) {
      const el = (now - hd.start) / 1000;
      if (!hd.b1 && el >= hd.min) { hd.b1 = true; Beep.play(1); }
      if (!hd.b2 && el >= hd.max) { hd.b2 = true; Beep.play(2); }
    }
    // minuteurs de cuisine
    let changed = false;
    state.timers.forEach(t => { if (!t.fired && t.end <= now) { t.fired = true; changed = true; Beep.play(4); toast('⏱ ' + t.label + ' : terminé !'); } });
    if (changed) { save(); const tb = $('#timers'); if (tb) { tb.innerHTML = timersHTML(); tick(); } }
  }
  setInterval(tick, 250);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') render(); });

  /* =====================================================================
   * DÉMARRAGE
   * ===================================================================== */
  save();
  render();
  loadPhotos().then(() => { if (Object.keys(PHOTO_URLS).length) render(); });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').then(reg => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing; if (!nw) return;
        nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) toast('Nouvelle version installée : active à la prochaine ouverture.'); });
      });
    }).catch(() => {});
  }
  window.__app = { get state() { return state; }, render };
})();
