/* Ma sèche — V4.5
 * Onglets : Aujourd'hui · Repas · Courses · Sport · Réglages
 * Conserve toutes les fonctions des versions précédentes (SuperPlus, ruptures, stock, ±50 kcal, pause maintien,
 * sauvegarde 1 clic, badges vérifié/estimé, fiches produits, scanner, séance, mode cuisine…) et migre les données V1 → V3.
 */
(function () {
  'use strict';

  const STORE_KEY = 'seche.v1';
  const APP_VERSION = '4.5.0';
  const APP_LABEL = 'V4.5';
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
    // V4.2 : courses à pied, dates d'achat (anti-gaspillage)
    s.shop = s.shop || {}; s.bought = s.bought || {};
    s.week.have = s.week.have || {}; // V4.3 : « déjà au kot » cette semaine (frais compris)
    s.fridge = s.fridge || []; s.favs = s.favs || {}; s.consumed = s.consumed || {}; // V4.4 : restes réels, favoris, produits consommés
    // V4.0 : nouveaux modules (pas, trajets, Mes aliments, ajouts aux repas)
    s.foods = s.foods && typeof s.foods === 'object' ? s.foods : {}; s.scanHist = Array.isArray(s.scanHist) ? s.scanHist : [];
    s.tracks = Array.isArray(s.tracks) ? s.tracks : []; s.addons = Array.isArray(s.addons) ? s.addons : []; s.permSubs = s.permSubs || {};
    s.steps = s.steps || {}; s.steps.log = s.steps.log || {};
    registerFoods(s);
    if (!s.flags.be41) {
      const be = t => String(t || '').replace(/(petit-d[ée]j(?:euner)?)|(d[ée]jeuner)|(d[îi]ner)/gi, (m, a, b, c) => { const up = m[0] === m[0].toUpperCase(); const r = a ? 'déjeuner' : b ? 'dîner' : 'souper'; return up ? r[0].toUpperCase() + r.slice(1) : r; });
      if (s.rem && s.rem.presets) Object.keys(s.rem.presets).forEach(k => (s.rem.presets[k].items || []).forEach(it => { it.title = be(it.title); it.body = be(it.body); }));
      s.flags.be41 = true;
    }
    if (s.profile.prepMargin == null) s.profile.prepMargin = 5;
    Object.keys(s.permSubs).forEach(k => { const t = s.permSubs[k]; if (!t || !t.id || !isAllowedId(t.id)) delete s.permSubs[k]; });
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
    let raw = null;
    try { raw = localStorage.getItem(STORE_KEY); return raw ? migrate(JSON.parse(raw)) : defaultState(); }
    catch (e) {
      // V4.2 : jamais de perte silencieuse — copie brute de secours avant de repartir à zéro
      console.warn('Ma sèche : données illisibles, copie de secours conservée', e);
      try { if (raw) localStorage.setItem(STORE_KEY + '.rescue', raw); } catch (e2) { }
      const d = defaultState(); d.ui._rescued = true; return d;
    }
  }
  function noTemp(k, v) { return k && k[0] === '_' ? undefined : v; }
  let state = load();
  function save(now) {
    state.savedAt = Date.now();
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state, noTemp)); }
    catch (e) { toast('Mémoire pleine : exporte une sauvegarde.'); }
    mirrorSave(now); // V4.2 : copie miroir IndexedDB (sécurité si iOS ferme l'app brutalement)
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
  /* =====================================================================
   * V4.2 — SAUVEGARDE ROBUSTE : copie miroir dans IndexedDB
   * (iOS peut perdre la dernière écriture localStorage si l'app est fermée d'un coup)
   * ===================================================================== */
  const StateDB = {
    _db: null,
    open() {
      if (this._db) return Promise.resolve(this._db);
      return new Promise((res, rej) => { const rq = indexedDB.open('ma-seche-state', 1); rq.onupgradeneeded = () => rq.result.createObjectStore('kv'); rq.onsuccess = () => { this._db = rq.result; res(this._db); }; rq.onerror = () => rej(rq.error); });
    },
    async put(v) { const db = await this.open(); return new Promise((res, rej) => { const tx = db.transaction('kv', 'readwrite', { durability: 'strict' }); tx.objectStore('kv').put(v, 'state'); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); },
    async get() { const db = await this.open(); return new Promise(res => { const rq = db.transaction('kv').objectStore('kv').get('state'); rq.onsuccess = () => res(rq.result || null); rq.onerror = () => res(null); }); }
  };
  let _mirrorT = null;
  function mirrorSave(now) {
    clearTimeout(_mirrorT);
    const run = () => { try { const raw = localStorage.getItem(STORE_KEY); if (raw && raw.charAt(raw.length - 1) === '}') StateDB.put(raw).catch(() => {}); } catch (e) { } };
    if (now) run(); else _mirrorT = setTimeout(run, 250);
  }
  /* Au démarrage : si la copie IndexedDB est plus récente que localStorage (écriture perdue par iOS),
   * ou si localStorage était illisible, on reprend la copie IndexedDB. */
  async function reconcileStorage(loadedAt, rescued) {
    try {
      const raw = await StateDB.get(); if (!raw) { mirrorSave(true); return; }
      const idb = JSON.parse(raw); if (!idb || !idb.savedAt) { mirrorSave(true); return; }
      if ((loadedAt > 0 || rescued) && idb.savedAt > loadedAt + 500) {
        state = migrate(idb); save(); if (rescued) { try { localStorage.removeItem(STORE_KEY + '.rescue'); } catch (e) { } } render();
        toast('Tes dernières modifications ont été récupérées ✓');
      }
    } catch (e) { /* pas d'IndexedDB */ }
  }

  /* =====================================================================
   * V4.2 — PAS 100 % AUTOMATIQUES : relais ntfy.sh (facultatif, sans compte)
   * Scriptable (lancé par le raccourci, même iPhone verrouillé) publie la ligne MS-PAS
   * sur un canal secret ; l'app la relit en silence à l'ouverture.
   * ===================================================================== */
  const RELAY_HOST = 'https://ntfy.sh/';
  function relayTopic() { return (state.steps && state.steps.relay) || null; }
  function newRelayTopic() { const a = new Uint8Array(12); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => { a[i] = Math.random() * 256; }); return 'ms-' + Array.from(a).map(b => b.toString(16).padStart(2, '0')).join(''); }
  let _relayBusy = false, _relayLast = 0;
  async function relayPull(force) {
    const t = relayTopic(); if (!t || _relayBusy) return null;
    if (!force && Date.now() - _relayLast < 90000) return null;
    _relayBusy = true; _relayLast = Date.now();
    const S = stepsState();
    try {
      const since = S.relayLast ? S.relayLast : '12h';
      const res = await fetch(RELAY_HOST + encodeURIComponent(t) + '/json?poll=1&since=' + encodeURIComponent(since), { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const txt = await res.text(); const lines = [];
      txt.split('\n').forEach(l => { try { const m = JSON.parse(l); if (m.event === 'message' && m.message) { lines.push(m.message); S.relayLast = m.id; } } catch (e) { } });
      S.relayOk = Date.now(); S.relayErr = null;
      const list = parseStepsHist(lines.join('\n'));
      if (list.length) { mergeSteps(list, 'auto'); save(); render(); }
      else { save(); if (force) render(); }
      _relayBusy = false; return list.length;
    } catch (e) { S.relayErr = String(e.message || e); _relayBusy = false; if (force) render(); return null; }
  }
  function syncChip(date) {
    const S = stepsState(); const L = S.log[date]; const t = relayTopic();
    const when = L && L.at != null ? hm(L.at) : null;
    if (t) return '<button class="sync-chip ' + (S.relayErr ? 'err' : 'ok') + '" data-a="steps-force" aria-label="Synchroniser maintenant"><i></i>' + (S.relayErr ? 'Synchro en attente' : 'Auto' + (when ? ' · ' + when : '')) + '</button>';
    return '<button class="sync-chip" data-a="steps-force" aria-label="Synchroniser"><i></i>' + (when ? 'Mis à jour ' + when : 'Synchro manuelle') + '</button>';
  }
  function openStepsForce() {
    const t = relayTopic();
    openSheet('<button class="icon-btn sheet-close" data-a="close">✕</button><h2>👟 Synchroniser mes pas</h2>' +
      (t ? '<div class="small muted">Synchro automatique active : l\'app relit tes pas à chaque ouverture.</div><button class="btn orange block mt" data-a="steps-relay-pull">↻ Relire maintenant</button>' :
        '<div class="alert-or"><span>💡</span><div><b>Active la synchro automatique</b>Plus besoin de coller : tes pas arrivent seuls (⚙︎ → Synchro automatique).</div></div>') +
      '<div class="row mt"><button class="btn gray grow" data-a="steps-sync">Lancer le raccourci</button><button class="btn gray grow" data-a="steps-paste">↓ Coller</button><button class="btn gray grow" data-a="steps-manual">✎ Saisir</button></div>' +
      '<button class="link-btn mt" data-a="steps-guide">⚙︎ Réglages et guide du raccourci</button>');
  }

  /* =====================================================================
   * V4.2 — COURSES À PIED : 2 courses (lundi / jeudi), poids des sacs, priorités
   * ===================================================================== */
  const COURSE_DAY = [1, 4]; // lundi (index 1 depuis dimanche), jeudi
  function shopCfg() { const s = state.shop = state.shop || {}; if (s.split == null) s.split = true; s.bagBack = s.bagBack || 9; s.bagTote = s.bagTote || 8; s.course = s.course === 2 ? 2 : 1; s.checked = s.checked || {}; s.sent = s.sent || {}; return s; }
  function packWeight(pr, packs) { const g = (pr.pk || 0) * packs; return pr.g === 'oeufs' ? g * 1.1 : g * 1.04; } // + emballage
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
      '<button class="btn sm ' + (store ? '' : 'tint') + '" data-a="storemode">🛒 ' + (store ? 'Magasin ON' : 'Magasin') + '</button></div>' +
      '<div class="xs muted store-cap">' + (store ? '🟢 ' : '') + 'Mode en rayon : grandes cases, tri par allée, bouton « Rupture ? » et écran toujours allumé.</div>' +
      '<div class="macro-line">Semaine : ' + euro(T.net) + ' · Frais ' + euro(T.fresh) + ' · Stock ' + euro(T.stock) + ' · <span style="color:var(--ok)">SuperPlus −' + euro(T.discount) + '</span></div>' +
      '<label class="row small mt"><span class="toggle"><input type="checkbox" data-c="shop-split" ' + (cfg.split ? 'checked' : '') + '><span></span></span><span class="grow"><b>🚶 Diviser en 2 courses (à pied)</b> · lundi + jeudi</span></label>' +
      (cfg.split ? '<div class="seg mt"><button class="' + (k === 1 ? 'on' : '') + '" data-a="shop-course" data-v="1">Course 1 · Lundi</button><button class="' + (k === 2 ? 'on' : '') + '" data-a="shop-course" data-v="2">Course 2 · Jeudi</button></div>' : '') +
      '<div class="bags"><div class="bag ' + (bags.wb > cfg.bagBack * 1000 ? 'over' : '') + '"><span>🎒 Eastpak</span><b>' + kg(bags.wb) + '</b><i><u style="width:' + Math.min(100, bags.wb / (cfg.bagBack * 10)) + '%"></u></i><small>max ' + cfg.bagBack + ' kg</small></div>' +
      '<div class="bag ' + (bags.wt > cfg.bagTote * 1000 ? 'over' : '') + '"><span>🛍 Cabas</span><b>' + kg(bags.wt) + '</b><i><u style="width:' + Math.min(100, bags.wt / (cfg.bagTote * 10)) + '%"></u></i><small>max ' + cfg.bagTote + ' kg</small></div></div>' +
      (bags.over ? '<div class="alert-or"><span>⚠️</span><div><b>Trop lourd pour un seul trajet</b>' + (cfg.split ? 'Passe les réserves non urgentes à la course 2, ou fais un aller-retour.' : 'Active « Diviser en 2 courses ».') + '</div></div>' : '') +
      '<div class="row mt"><button class="btn orange grow" data-a="express-open">📲 Envoyer vers l\'app Delhaize</button><button class="btn gray" data-a="shop-bags" aria-label="Taille des sacs">⚙︎</button></div></div>';
    // 1. À acheter maintenant
    h += '<div class="sec-title"><b>1. À acheter maintenant</b><span>' + todo.length + ' article' + (todo.length > 1 ? 's' : '') + '</span></div>';
    if (!buy.length) h += '<div class="card small muted">Rien à acheter pour cette course ✓</div>';
    const order = state.aisleOrder; const list = (state.ui.hideChecked ? todo : todo.concat(done));
    order.forEach(rid => {
      const L = list.filter(r => r.pr.r === rid).sort((a, b) => ((k === 1 ? b.urg1 : b.urg2) - (k === 1 ? a.urg1 : a.urg2)) || a.pr.n.localeCompare(b.pr.n));
      if (!L.length) return;
      h += '<div class="aisle">' + (RAYON_EMOJI[rid] || '') + ' ' + esc((RAYONS.find(r => r.id === rid) || {}).n || rid) + '</div><div class="group' + (store ? ' store' : '') + '">' + L.map(r => {
        const urg = k === 1 ? r.urg1 : r.urg2; const id = r.l.id; const on = isChk(id);
        return '<div class="item buy' + (on ? ' checked' : '') + '" data-a="shopchk" data-id="' + id + '" data-lp="shop" data-flash="' + id + '"><span class="box"></span><button data-a="prod" data-id="' + id + '" aria-label="Fiche produit">' + thumb(id) + '</button>' +
          '<div class="main"><div class="name">' + (RECO && RECO[id] ? '<span class="star" title="' + esc(RECO[id].why) + '">★</span>' : '') + esc(r.pr.n) + '</div><div class="sub">' + qtyTxt(r.pr, qty(r)) + ' · ' + kg(k === 1 ? r.w1 : r.w2) + '</div>' +
          '<div class="meta"><span class="prio ' + (urg ? 'u' : 'r') + '">' + (urg ? 'Urgent' : 'Réserve') + '</span> <span class="bagic">' + (r.bagNow === 'tote' ? '🛍' : '🎒') + '</span>' + (r.moved ? ' <span class="xs muted">déplacé (poids)</span>' : '') + ' <button class="mini have-b" data-a="have-toggle" data-id="' + id + '">📦 J\'en ai</button>' + (cfg.split && r.shelf >= 4 ? ' <button class="mini" data-a="shop-move" data-id="' + id + '" data-to="' + (k === 1 ? 2 : 1) + '">' + (k === 1 ? '→ jeudi' : '→ lundi') + '</button>' : '') + (r.shelf <= 3 ? ' <span class="xs muted">se garde ' + r.shelf + ' j</span>' : '') + (r.l.rate ? ' <span class="sp">−10 %</span>' : '') + (r.pr.promo ? ' <span class="pr">' + esc(r.pr.promo) + '</span>' : '') + (r.l.freezeTip && k === 1 ? ' <span class="pr">à cuisiner ' + esc(DAY_NAMES[r.l.lastCookDay].toLowerCase()) + ' au plus tard</span>' : '') + '</div></div>' +
          '<div class="side"><button class="price-btn" data-a="editprice" data-id="' + id + '">' + (r.pr.st === 'e' ? '≈ ' : '') + euro(cost(r)) + '</button>' + (store ? '<button class="mini" data-a="rupture" data-id="' + id + '">Rupture ?</button>' : '') + extLink(id) + '</div></div>';
      }).join('') + '</div>';
    });
    if (done.length) h += '<button class="btn block mt2" data-a="shop-done2">✓ Course terminée : ranger ' + done.length + ' article' + (done.length > 1 ? 's' : '') + ' dans mon stock</button>';
    // 2. Déjà en stock (1 toucher pour basculer Stock ↔ À acheter)
    const haveRows = SP.rows.filter(r => r.l.have && !r.l.covered);
    const covRows = SP.rows.filter(r => r.l.covered);
    const checkRows = SP.rows.filter(r => r.l.stock && !r.l.have && !r.l.covered);
    h += '<details class="card mt2" id="stock-det"' + (state.ui._stockOpen ? ' open' : '') + '><summary><b>2. Déjà en stock</b> <span class="muted small">(' + (haveRows.length + covRows.length) + ')</span></summary>' +
      '<div class="small muted">Touche « 📦 J\'en ai » sur un article à acheter pour le ranger ici ; « ↩ À acheter » pour le remettre dans la liste. Appui long sur un article = plus d\'actions.</div><div class="group mt">' +
      haveRows.map(r => '<div class="cell" data-lp="shop" data-id="' + r.l.id + '" data-flash="' + r.l.id + '">' + thumb(r.l.id) + '<div class="grow"><div class="t small">' + esc(r.pr.n) + '</div><div class="s">besoin ' + amountTxt(r.pr, r.l.needAll) + ' · ' + (r.l.stock ? 'stock de base' : 'cette semaine') + '</div></div><button class="mini on" data-a="have-toggle" data-id="' + r.l.id + '">↩ À acheter</button></div>').join('') +
      covRows.map(r => '<div class="cell">' + thumb(r.l.id) + '<div class="grow"><div class="t small">' + esc(r.pr.n) + '</div><div class="s">couvert par ton stock (' + amountTxt(r.pr, r.l.invG) + ')</div></div><span class="okc">✓</span></div>').join('') +
      (!haveRows.length && !covRows.length ? '<div class="cell small muted">Rien pour l\'instant.</div>' : '') + '</div>' +
      (checkRows.length ? '<div class="xs muted mt">Stock de base à vérifier au kot :</div><div class="group mt">' + checkRows.map(r => '<div class="cell" data-lp="shop" data-id="' + r.l.id + '">' + thumb(r.l.id) + '<div class="grow"><div class="t small">' + esc(r.pr.n) + '</div><div class="s">besoin ' + amountTxt(r.pr, r.l.needAll) + (r.l.invG ? ' · en stock ' + amountTxt(r.pr, r.l.invG) : '') + '</div></div><button class="mini" data-a="have-toggle" data-id="' + r.l.id + '">J\'en ai</button></div>').join('') + '</div>' : '') + '</details>';
    // 3. Liste du mois
    h += '<button class="card slim-row" style="width:100%;text-align:left;font:inherit;color:inherit" data-a="cview" data-v="mois"><span style="font-size:24px">🗓️</span><div class="grow"><div class="t">3. Liste du mois</div><div class="s">Vue globale : stock à acheter 1 fois + frais par semaine</div></div><span class="arrow-btn">↗</span></button>';
    h += '<details class="more card"><summary>Options</summary><div class="row"><label class="row grow small"><span class="toggle"><input type="checkbox" data-a="hidechecked" ' + (state.ui.hideChecked ? 'checked' : '') + '><span></span></span>Masquer le coché</label><button class="link-btn" data-a="shop-uncheck">Tout décocher</button></div><div class="xs muted mt">Promos SuperPlus et prix : touche un prix pour le corriger. Total semaine (2 courses) : ' + euro(T.net) + '.</div></details>';
    const pct = buy.length ? done.length / buy.length * 100 : 0;
    h += '<div class="totalbar"><div><span class="muted xs">Panier · ' + done.length + '/' + buy.length + '</span><br><b>' + euro(done.reduce((s, r) => s + cost(r), 0)) + '</b></div><div class="right"><span class="muted xs">Poids du sac</span><br><b>' + kg(bags.wb + bags.wt) + '</b></div><div class="cart-bar"><i style="width:' + pct + '%"></i></div></div>';
    return '<div class="has-totalbar">' + h + '</div>';
  }
  /* Mode « Courses Express Delhaize » : un article à la fois, ouverture dans l'app Delhaize, retour = article suivant */
  function expressItems() {
    const cfg = shopCfg(); const SP = shopPlan(); const k = cfg.split ? cfg.course : 1;
    const qty = r => (cfg.split ? (k === 1 ? r.p1 : r.p2) : r.l.packs);
    const order = state.aisleOrder;
    return SP.rows.filter(r => !r.l.covered && !r.l.have && qty(r) > 0).sort((a, b) => order.indexOf(a.pr.r) - order.indexOf(b.pr.r)).map(r => ({ r, q: qty(r), k }));
  }
  function openExpress() {
    const E = state.ui._exp || (state.ui._exp = { i: 0 }); const items = expressItems(); const cfg = shopCfg();
    if (E.i >= items.length) {
      openSheet('<button class="icon-btn sheet-close" data-a="close">✕</button><h2>📲 Liste envoyée ✓</h2><div class="small">Les ' + items.length + ' articles sont passés. Ouvre ta liste dans l\'app Delhaize pour vérifier, puis bonne course !</div><button class="btn block mt" data-a="express-restart">Recommencer</button><button class="btn gray block" data-a="close">Fermer</button>', 'express');
      return;
    }
    const it = items[E.i]; const pr = it.r.pr; const link = productLink(pr.id); const im = imgFor(pr.id);
    const sent = items.filter(x => cfg.sent[x.r.l.id]).length;
    openSheet('<button class="icon-btn sheet-close" data-a="close">✕</button><div class="kicker">Article ' + (E.i + 1) + ' / ' + items.length + (cfg.split ? ' · course ' + it.k : '') + '</div>' +
      '<div class="exp-bar"><i style="width:' + (E.i / items.length * 100) + '%"></i></div>' +
      '<div class="exp-card">' + (im ? '<img src="' + esc(im.url) + '" alt="" onerror="this.remove()">' : '<span style="font-size:64px">' + (RAYON_EMOJI[pr.r] || '🛒') + '</span>') + '<h2>' + esc(pr.n) + '</h2><div class="hero-k" style="font-size:22px">' + qtyTxt(pr, it.q) + '</div>' +
      '<div class="small muted">' + (link.kind === 'direct' ? '✓ Lien direct vérifié' : '🔎 Recherche Delhaize') + '</div></div>' +
      '<a class="btn orange block" data-exp="1" href="' + esc(link.url) + '" target="_blank" rel="noopener">Ouvrir dans Delhaize ↗</a>' +
      '<div class="xs muted center mt">Ajoute-le à ta liste dans l\'app Delhaize, puis reviens ici : l\'article suivant s\'affiche tout seul.</div>' +
      '<div class="row mt"><button class="btn gray grow" data-a="express-prev" ' + (E.i ? '' : 'disabled') + '>‹ Précédent</button><button class="btn gray grow" data-a="express-next">Passer ›</button></div>' +
      '<div class="xs muted center mt">' + sent + ' déjà envoyé' + (sent > 1 ? 's' : '') + '</div>', 'express');
  }
  NAMED_SHEETS.express = openExpress;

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
    openSheet('<h2>⚠️ Attention au gaspillage</h2><div class="alert-red"><span style="font-size:22px">🗑️</span><div><b>Ton ' + esc(names) + ' périme ' + when + '</b>Mange-le ce soir ou congèle-le avant de ' + esc(label) + ' !</div></div>' +
      '<div class="small mt">Astuce : viande et poisson crus se congèlent tels quels (sachet bien fermé, date dessus). Décongélation la veille au frigo.</div>' +
      '<button class="btn block mt" data-a="close">Garder ce plat</button><button class="btn gray block" data-a="' + okAction + '" ' + okData + ' data-force="1">Je congèle, ' + esc(label) + ' quand même</button>');
  }

  /* =====================================================================
   * V4.2 — HORS-PLAN : texte libre, « Que choisir à table », analyse photo par IA
   * ===================================================================== */
  function dayLeft(date, excludeSlot) {
    const type = dayTypeFor(date); const tg = dayTargets(state, type); const e = eatenMacros(date); const rec = dayRec(date); const pd = planDayFor(date);
    const planned = pd ? pd.meals.filter(m => !rec.eaten[m.slot] && !(rec.postponed && rec.postponed[m.slot]) && m.slot !== excludeSlot) : [];
    const pk = planned.reduce((s, m) => s + m.mac.kcal, 0), pp = planned.reduce((s, m) => s + m.mac.p, 0);
    return { kcal: Math.round(tg.kcal - e.kcal - pk), p: Math.round(tg.p - e.p - pp), tg, e };
  }
  function outItemsHTML(items) {
    if (!items.length) return '';
    const T = OutParse.total(items);
    return '<div class="group mt">' + items.map((it, i) => it.e ? '<div class="cell"><div class="grow"><div class="t small">' + esc(it.name) + (it.flags.indexOf('alm') >= 0 || it.flags.indexOf('mush') >= 0 ? ' <span class="b red">' + (it.flags.indexOf('alm') >= 0 ? 'amande' : 'champignon') + '</span>' : '') + (it.flags.indexOf('lac') >= 0 ? ' <span class="b est">lactose</span>' : '') + (it.flags.indexOf('nut') >= 0 ? ' <span class="b red">fruits à coque ?</span>' : '') + '</div><div class="s">« ' + esc(it.text) + ' » · ' + fmtN(it.units, it.units % 1 ? 2 : 0) + ' × ' + esc(it.unit) + '</div></div>' +
      '<div class="stepper"><button data-a="out-step" data-i="' + i + '" data-d="-1">−</button><button data-a="out-step" data-i="' + i + '" data-d="1">+</button></div><b class="out-k">' + fmtInt(it.kcal) + '</b></div>'
      : '<div class="cell"><div class="grow"><div class="t small">❔ « ' + esc(it.text) + ' »</div><div class="s">non reconnu : reformule (ex. « 2 parts de pizza ») ou saisis les kcal plus bas</div></div></div>').join('') + '</div>' +
      '<div class="out-tot"><b>' + fmtInt(T.kcal) + ' kcal</b> · P ' + fmtN(T.p, 0) + ' g · G ' + fmtN(T.c, 0) + ' g · L ' + fmtN(T.f, 0) + ' g</div>';
  }
  function openOutside(text) {
    const O = state.ui._out || (state.ui._out = { text: '', items: [] });
    if (text != null) { O.text = text; O.items = OutParse.parse(text); }
    const L = dayLeft(todayISO()); const T = OutParse.total(O.items);
    const red = O.items.filter(i => i.e && (i.flags.indexOf('alm') >= 0 || i.flags.indexOf('mush') >= 0));
    openSheet('<button class="icon-btn sheet-close" data-a="close">✕</button><h2>🍣 Hors-plan : décris ce que tu as mangé</h2><div class="small muted">En langage normal. Ex. « 8 California thon avocat et 8 California poulet concombre », « 1 assiette de pâtes bolognaise avec un peu de gruyère », « 2 boulets, frites, mayo, 2 Jupiler ».</div>' +
      '<textarea id="out-text" rows="3" class="mt" placeholder="Qu\'as-tu mangé ?">' + esc(O.text) + '</textarea><button class="btn block" data-a="out-parse">Calculer</button>' +
      outItemsHTML(O.items) +
      (red.length ? '<div class="alert-red"><span>⛔</span><div><b>Attention : ' + esc(red.map(i => i.name).join(', ')) + '</b>Contient ' + (red.some(i => i.flags.indexOf('alm') >= 0) ? 'des amandes (allergie stricte)' : 'des champignons') + '. Si c\'est bien ça, vérifie / évite.</div></div>' : '') +
      (O.items.some(i => i.e) ? '<div class="impact"><b>Impact : ' + (L.kcal - T.kcal >= 0 ? 'il te restera ' + fmtInt(L.kcal - T.kcal) + ' kcal aujourd\'hui' : 'tu dépasses de ' + fmtInt(T.kcal - L.kcal) + ' kcal') + '</b><div class="small">avec tes repas encore prévus · ≈ ' + fmtInt(Math.max(0, T.kcal) / kcalPerStep()) + ' pas pour compenser entièrement</div></div>' +
        '<label class="f mt"><span>Ça remplace un repas du plan ?</span><select id="out-slot"><option value="">Non, c\'est en plus</option>' + ['pdj', 'dej', 'col', 'din'].map(s => '<option value="' + s + '">Oui : ' + SLOT_NAMES[s].toLowerCase() + '</option>').join('') + '</select></label>' +
        '<button class="btn orange block" data-a="out-add">Ajouter à ma journée</button>' : '') +
      '<div class="row mt"><button class="btn tint grow" data-a="table-open">🍽 Que choisir à table ?</button><button class="btn tint grow" data-a="photo-open">📸 Photo du plat</button></div>' +
      '<div class="xs muted mt">' + OUT_DB.length + ' aliments courants (sushis, plats belges, snacks, boissons). Valeurs estimées à ±15 %.</div>', 'outside');
  }
  NAMED_SHEETS.outside = () => openOutside();
  function openTable() {
    const S = state.ui._tbl || (state.ui._tbl = { sel: {}, slot: nowMin() < 15 * 60 ? 'dej' : 'din' });
    const L = dayLeft(todayISO(), S.slot);
    const budget = { kcal: Math.max(350, Math.min(1100, L.kcal)), p: Math.max(25, Math.min(60, L.p)) };
    const ids = Object.keys(S.sel).filter(k => S.sel[k]);
    let h = '<button class="icon-btn sheet-close" data-a="close">✕</button><h2>🍽 Que choisir à table ?</h2><div class="small muted">Coche ce qu\'il y a sur la table : je te dis quoi privilégier, quoi limiter et en quelles quantités.</div>' +
      '<div class="seg mt">' + [['dej', 'Dîner (midi)'], ['din', 'Souper']].map(x => '<button class="' + (S.slot === x[0] ? 'on' : '') + '" data-a="tbl-slot" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
      '<div class="impact"><b>Ton budget pour ce repas : ≈ ' + fmtInt(budget.kcal) + ' kcal · ' + budget.p + ' g de protéines</b><div class="small">calculé avec ce qu\'il te reste aujourd\'hui</div></div>';
    Object.keys(TABLE_CHOICES).forEach(cat => {
      h += '<div class="sec-title"><b>' + esc(cat) + '</b></div><div class="chips">' + TABLE_CHOICES[cat].map(id => { const e = OutAdvisor.byId(id); return e ? '<button class="chip ' + (S.sel[id] ? 'on' : '') + '" data-a="tbl-tog" data-id="' + id + '">' + esc(e.n.replace(/ \(.+\)$/, '')) + '</button>' : ''; }).join('') + '</div>';
    });
    h += '<div class="row mt"><input type="text" id="tbl-other" class="grow" placeholder="Autre chose ? (ex. lasagne, couscous)"><button class="btn sm" data-a="tbl-add">＋</button></div>';
    if (ids.length) {
      const A = OutAdvisor.advise(ids, budget); state.ui._tblRes = A;
      h += '<div class="sec-title"><b>Ton assiette idéale</b><span>≈ ' + fmtInt(A.kcal) + ' kcal · P ' + fmtInt(A.p) + ' g</span></div><div class="card plate">' + A.plate.map(x => '<div class="row"><span class="grow"><b>' + esc(x.e.n) + '</b><br><span class="xs muted">' + esc(x.why) + '</span></span><span class="small">' + fmtN(x.units, x.units % 1 ? 2 : 0) + ' × ' + esc(x.e.u) + '<br><b>' + fmtInt(x.kcal) + ' kcal</b></span></div>').join('') +
        '<div class="xs muted mt">Assiette : ½ légumes · ¼ protéines · ¼ féculent. Mange lentement, pose la fourchette entre les bouchées.</div></div>';
      if (A.dessertTxt) h += '<div class="tip small">' + esc(A.dessertTxt) + '</div>';
      h += '<div class="tbl-cols"><div><b class="okc">✅ À privilégier</b>' + A.yes.map(e => '<div class="small">' + esc(e.n) + '</div>').join('') + '</div><div><b style="color:var(--warn)">⚖️ À limiter</b>' + A.limit.map(e => '<div class="small">' + esc(e.n) + '</div>').join('') + '</div></div>';
      if (A.no.length) h += '<div class="alert-red"><span>⛔</span><div><b>À éviter : ' + esc(A.no.map(e => e.n).join(', ')) + '</b>Amande ou champignons.</div></div>';
      if (A.lac.length) h += '<div class="alert-or"><span>🥛</span><div>Riche en lactose : ' + esc(A.lac.map(e => e.n).join(', ')) + ' → petite quantité.</div></div>';
      h += '<div class="small mt">🥤 Boisson : ' + (A.drink ? esc(A.drink.n) : 'eau ou soda zéro') + '. Alcool : 1 verre max, compté.</div>' +
        '<button class="btn orange block mt" data-a="tbl-eat">J\'ai mangé cette assiette → ajouter</button>';
    }
    openSheet(h, 'table');
  }
  NAMED_SHEETS.table = openTable;
  /* ---------- Analyse photo ---------- */
  const AI_KEY = 'seche.ai';
  function aiCfg() { try { return JSON.parse(localStorage.getItem(AI_KEY) || '{}'); } catch (e) { return {}; } }
  function aiSave(c) { try { localStorage.setItem(AI_KEY, JSON.stringify(c)); } catch (e) { } }
  function aiPrompt(withLine) {
    const L = dayLeft(todayISO());
    return 'Analyse la photo de mon repas. Identifie chaque aliment visible, estime sa quantité en grammes (assiette standard), et calcule calories, protéines, glucides et lipides. ' +
      'Contexte : je suis en sèche, il me reste ≈ ' + Math.max(0, L.kcal) + ' kcal et ' + Math.max(0, L.p) + ' g de protéines aujourd\'hui. Allergie stricte aux amandes, pas de champignons, intolérance modérée au lactose : signale-les si tu les vois. ' +
      (withLine ? 'Réponds en français, puis termine OBLIGATOIREMENT par une seule ligne exactement au format : MS-REPAS;kcal;protéines_g;glucides_g;lipides_g;nom court du plat (exemple : MS-REPAS;640;32;70;22;Pâtes bolognaise).'
        : 'Réponds UNIQUEMENT en JSON : {"plat":"nom court","items":[{"nom":"","grammes":0,"kcal":0,"p":0,"g":0,"l":0}],"total":{"kcal":0,"p":0,"g":0,"l":0},"alertes":["amande|champignon|lactose"],"confiance":"faible|moyenne|haute","conseil":"1 phrase pour la suite de ma journée"}');
  }
  function parseAiReply(txt) {
    txt = String(txt || '');
    const m = /MS-REPAS\s*;\s*([\d.,]+)\s*;\s*([\d.,]+)\s*;\s*([\d.,]+)\s*;\s*([\d.,]+)\s*;?\s*([^\n]*)/i.exec(txt);
    const n = v => parseFloat(String(v).replace(',', '.')) || 0;
    if (m) return { plat: (m[5] || 'Repas (photo)').trim(), total: { kcal: n(m[1]), p: n(m[2]), g: n(m[3]), l: n(m[4]) }, items: [] };
    const j = /\{[\s\S]*\}/.exec(txt); if (j) { try { const o = JSON.parse(j[0]); if (o && o.total) return o; } catch (e) { } }
    return null;
  }
  async function imageB64(file) { const blob = await compressImage(file, 1024); return new Promise(res => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.readAsDataURL(blob); }); }
  async function aiAnalyze(file) {
    const c = aiCfg(); const P = state.ui._photo = state.ui._photo || {};
    P.busy = true; P.err = null; openPhoto();
    try {
      const b64 = await imageB64(file); let text = '';
      if (c.provider === 'claude') {
        const res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': c.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
          body: JSON.stringify({ model: c.model || 'claude-haiku-5-5', max_tokens: 900, messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } }, { type: 'text', text: aiPrompt(false) }] }] }) });
        const js = await res.json(); if (!res.ok) throw new Error((js.error && js.error.message) || 'HTTP ' + res.status);
        text = (js.content || []).map(x => x.text || '').join('\n');
      } else {
        const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(c.model || 'gemini-flash-latest') + ':generateContent', { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': c.key },
          body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: aiPrompt(false) }, { inline_data: { mime_type: 'image/jpeg', data: b64 } }] }], generationConfig: { responseMimeType: 'application/json' } }) });
        const js = await res.json(); if (!res.ok) throw new Error((js.error && js.error.message) || 'HTTP ' + res.status);
        text = ((((js.candidates || [])[0] || {}).content || {}).parts || []).map(x => x.text || '').join('\n');
      }
      const r = parseAiReply(text); if (!r) throw new Error('réponse illisible');
      P.res = r;
    } catch (e) { P.err = String(e.message || e); }
    P.busy = false; openPhoto();
  }
  function openPhoto() {
    const c = aiCfg(); const P = state.ui._photo = state.ui._photo || {};
    let h = '<button class="icon-btn sheet-close" data-a="close">✕</button><h2>📸 Analyse photo du plat</h2>';
    if (c.key) h += '<div class="small muted">Analyse directe avec ' + (c.provider === 'claude' ? 'Claude' : 'Gemini') + ' (ta clé, Réglages → Analyse photo).</div><label class="btn orange block mt" style="position:relative">📷 Prendre / choisir une photo<input type="file" accept="image/*" capture="environment" data-c="ai-photo" style="position:absolute;inset:0;opacity:0"></label>';
    else h += '<div class="small muted">Mode gratuit sans clé : je copie une demande précise (avec tes macros restantes), tu la colles dans ton assistant IA avec la photo, puis tu colles sa réponse ici.</div>' +
      '<ol class="guide-steps"><li>Touche <b>Copier la demande</b> (ton assistant s\'ouvre).</li><li>Colle la demande, ajoute la photo de ton assiette, envoie.</li><li>Copie toute la réponse, reviens ici → <b>Coller la réponse</b>.</li></ol>' +
      '<div class="row"><button class="btn orange grow" data-a="ai-copy" data-v="claude">Copier → Claude</button><button class="btn gray grow" data-a="ai-copy" data-v="gemini">→ Gemini</button><button class="btn gray grow" data-a="ai-copy" data-v="chatgpt">→ ChatGPT</button></div>' +
      '<button class="btn tint block mt" data-a="ai-paste">↓ Coller la réponse</button>';
    if (P.busy) h += '<div class="card center mt"><div class="spin"></div><div class="small">Analyse en cours…</div></div>';
    if (P.err) h += '<div class="alert-or mt"><span>⚠️</span><div><b>Analyse impossible</b>' + esc(P.err) + '</div></div>';
    if (P.res) {
      const r = P.res; const t = r.total || {}; const L = dayLeft(todayISO());
      h += '<div class="sec-title"><b>' + esc(r.plat || 'Ton repas') + '</b>' + (r.confiance ? '<span>confiance ' + esc(r.confiance) + '</span>' : '') + '</div>' +
        ((r.items || []).length ? '<div class="group">' + r.items.map(i => '<div class="cell"><div class="grow"><div class="t small">' + esc(i.nom || '') + '</div><div class="s">' + (i.grammes ? Math.round(i.grammes) + ' g · ' : '') + 'P ' + fmtN(+i.p || 0, 0) + ' · G ' + fmtN(+i.g || 0, 0) + ' · L ' + fmtN(+i.l || 0, 0) + '</div></div><b>' + fmtInt(+i.kcal || 0) + '</b></div>').join('') + '</div>' : '') +
        '<div class="grid2 mt"><label class="f"><span>kcal</span><input type="number" id="ai-k" value="' + Math.round(+t.kcal || 0) + '"></label><label class="f"><span>Protéines</span><input type="number" id="ai-p" value="' + Math.round(+t.p || 0) + '"></label><label class="f"><span>Glucides</span><input type="number" id="ai-g" value="' + Math.round(+t.g || 0) + '"></label><label class="f"><span>Lipides</span><input type="number" id="ai-l" value="' + Math.round(+t.l || 0) + '"></label></div>' +
        ((r.alertes || []).filter(Boolean).length ? '<div class="alert-red"><span>⚠️</span><div><b>À vérifier : ' + esc(r.alertes.join(', ')) + '</b></div></div>' : '') +
        (r.conseil ? '<div class="tip small">' + esc(r.conseil) + '</div>' : '') +
        '<div class="impact"><b>Il te restera ≈ ' + fmtInt(L.kcal - (+t.kcal || 0)) + ' kcal aujourd\'hui</b></div>' +
        '<button class="btn orange block" data-a="ai-add">Ajouter à ma journée</button>';
    }
    openSheet(h, 'photo');
  }
  NAMED_SHEETS.photo = openPhoto;

  /* =====================================================================
   * V4.2 — ILLUSTRATIONS D'EXERCICES : nouveau style + ta propre image / GIF
   * ===================================================================== */
  /* =====================================================================
   * V4.3 — APPUI LONG (~450 ms) + RETOUR HAPTIQUE iPhone + menus d'actions rapides
   * iOS 17.4+ : basculer un <input type="checkbox" switch> déclenche le Taptic Engine ;
   * navigator.vibrate() en secours (Android). Sans effet sur un iPhone plus ancien : rien ne casse.
   * ===================================================================== */
  const Haptic = {
    lab: null,
    init() {
      if (this.lab) return;
      const l = document.createElement('label'); l.setAttribute('aria-hidden', 'true'); l.className = 'hap-l';
      const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1;
      l.appendChild(i); document.body.appendChild(l); this.lab = l;
    },
    tap() { try { this.init(); this.lab.click(); } catch (e) { } try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) { } }
  };
  const LP = { t: null, x: 0, y: 0, el: null, fired: 0 };
  function lpCancel() { clearTimeout(LP.t); LP.t = null; if (LP.el) LP.el.classList.remove('lp-press'); LP.el = null; }
  document.addEventListener('pointerdown', e => {
    if (state.ui.storeMode && !KeepAwake.wanted) KeepAwake.on();
    const el = e.target.closest('[data-lp]'); if (!el || e.button > 0) return;
    lpCancel(); LP.el = el; LP.x = e.clientX; LP.y = e.clientY;
    el.classList.add('lp-press');
    LP.t = setTimeout(() => { LP.t = null; el.classList.remove('lp-press'); LP.fired = Date.now(); LP.hold = true; LP.el = null; Haptic.tap(); openLpMenu(el); }, 450);
  }, { passive: true });
  document.addEventListener('pointermove', e => { if (LP.t && Math.hypot(e.clientX - LP.x, e.clientY - LP.y) > 10) lpCancel(); }, { passive: true });
  ['pointerup', 'pointercancel', 'scroll'].forEach(ev => document.addEventListener(ev, () => { if (LP.t) lpCancel(); if (LP.hold && ev !== 'scroll') { LP.hold = false; LP.ghost = true; LP.fired = Date.now(); } }, { passive: true, capture: true }));
  // le « clic fantôme » qui suit un appui long ne doit rien déclencher (ni fermer le menu)
  document.addEventListener('click', e => {
    if (e.target.closest && e.target.closest('.hap-l')) return;
    if (LP.hold || (LP.ghost && Date.now() - LP.fired < 350)) { LP.ghost = false; e.preventDefault(); e.stopPropagation(); return; }
    LP.ghost = false;
  }, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest('[data-lp]')) e.preventDefault(); });
  document.addEventListener('toggle', e => { if (e.target && e.target.id === 'stock-det') state.ui._stockOpen = e.target.open; }, true);
  function lpItem(icon, label, attrs, sub) { return '<button class="lp-it" ' + attrs + '><span class="lp-ic">' + icon + '</span><span class="grow"><b>' + label + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span><span class="chev">›</span></button>'; }
  function openLpMenu(el) {
    const kind = el.dataset.lp; let title = '', items = '';
    if (kind === 'shop') {
      const id = el.dataset.id; const pr = getProduct(id, state); const cfg = shopCfg(); const SP = shopPlan(); const r = SP.rows.find(x => x.l.id === id);
      title = pr.n;
      items = lpItem('🚫', 'Indisponible en rayon → remplaçant prêt', 'data-a="rupture" data-id="' + id + '"', '2–3 options, seule cette ligne change') +
        lpItem('📦', r && r.l.have ? 'Remettre « À acheter »' : 'Basculer en « Déjà en stock »', 'data-a="have-toggle" data-id="' + id + '"') +
        (cfg.split && r && (r.p1 || r.p2) ? lpItem('🔀', r.p1 ? 'Déplacer vers jeudi (course 2)' : 'Déplacer vers lundi (course 1)', 'data-a="shop-move" data-id="' + id + '" data-to="' + (r.p1 ? 2 : 1) + '"') : '') +
        lpItem('🧾', 'Fiche nutrition', 'data-a="prod" data-id="' + id + '"') +
        '<a class="lp-it" href="' + esc(productLink(id).url) + '" target="_blank" rel="noopener"><span class="lp-ic">🛒</span><span class="grow"><b>Ouvrir sur Delhaize</b><small>' + (productLink(id).kind === 'search' ? 'recherche exacte' : 'lien direct') + '</small></span><span class="chev">↗</span></a>';
    } else if (kind === 'meal') {
      const date = el.dataset.date, slot = el.dataset.slot; const pd = planDayFor(date); const meal = pd && pd.meals.find(m => m.slot === slot); if (!meal) return;
      const rec = dayRec(date); const i = daysBetween(state.week.start, date); const key = DAY_KEYS[i];
      title = SLOT_NAMES[slot] + ' · ' + meal.tpl.n;
      const pt = prepTimes(meal, date);
      items = (slot === 'din' && key ? lpItem('⇄', 'Changer ce plat', 'data-a="swap-open" data-k="' + key + '"', 'avec contrôle de péremption') :
        slot === 'dej' && i > 0 ? lpItem('⇄', 'Changer ce plat', 'data-a="swap-open" data-k="' + DAY_KEYS[i - 1] + '"', 'c\'est le reste du souper de la veille : on change ce souper') :
          lpItem('🍽', 'Changer : je mange autre chose', 'data-a="meal-skip" data-date="' + date + '" data-slot="' + slot + '"', 'avec contrôle de péremption')) +
        lpItem('📋', 'Détail des ingrédients & temps de prépa', 'data-a="mealsheet" data-date="' + date + '" data-slot="' + slot + '"', pt ? 'prépa ' + pt.prep + ' min · cuisson ' + pt.cook + ' min' : '') +
        lpItem(rec.eaten[slot] ? '✎' : '＋', rec.eaten[slot] ? 'Modifier le log' : 'Logger ce repas (mangé)', 'data-a="log-open" data-date="' + date + '" data-slot="' + slot + '"', 'préparation, quantité, note, favori') +
        (date === todayISO() && unloggedToday().length ? lpItem('⏭', 'Reporter les repas non pris à demain (+1 jour)', 'data-a="postpone-day"', unloggedToday().length + ' repas · toute la suite de la semaine glisse d\'un jour') : '');
    } else if (kind === 'ex') {
      const i = +el.dataset.i; const ex = state.sport.plan[i]; if (!ex) return;
      const sheets = exerciseSheetData(ex).filter(x => !x.custom);
      title = ex.name;
      items = lpItem('📖', 'Exécution détaillée & muscles ciblés', 'data-a="exsheet" data-i="' + i + '"') +
        sheets.map(x => '<label class="lp-it"><span class="lp-ic">📷</span><span class="grow"><b>Importer mon illustration' + (sheets.length > 1 ? ' · ' + esc(x.title) : '') + '</b><small>image ou GIF, remplace le dessin</small></span><span class="chev">›</span><input type="file" accept="image/*" data-c="eximg" data-k="' + esc(x.key) + '" hidden></label>').join('') +
        lpItem('🔁', 'Variante d\'exercice', 'data-a="exedit" data-i="' + i + '"');
    } else if (kind === 'food') {
      const code = el.dataset.code; const f = foodsState()[code]; if (!f) return;
      title = f.name || 'Aliment';
      items = lpItem('➕', 'Ajouter au compteur du jour', 'data-a="food-eat" data-code="' + code + '"') + lpItem('🔬', 'Fiche complète : composition & additifs', 'data-a="food-open" data-code="' + code + '"');
    } else if (kind === 'extra') {
      const i = +el.dataset.i; const x = dayRec(todayISO()).extras[i]; if (!x) return;
      title = x.name || 'Hors-plan';
      items = lpItem('➕', 'Ajouter encore au compteur du jour', 'data-a="extra-dup" data-i="' + i + '"', fmtInt(x.kcal || 0) + ' kcal') +
        lpItem('🔬', 'Détail des valeurs', 'data-a="extra-detail" data-i="' + i + '"');
    } else return;
    openSheet('<div class="lp-head"><span class="kicker">Actions rapides</span><h2>' + esc(title) + '</h2></div><div class="lp-list">' + items + '</div><button class="btn gray block mt" data-a="close">Fermer</button>', null);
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

  /* =====================================================================
   * V4.4 — « + Logger » façon Letterboxd : mode de préparation, quantité, heure, note, ❤️, mémo, photo
   * ===================================================================== */
  function logBtn(date, slot, small) {
    const r = state.days[date]; const lg = r && r.log && r.log[slot];
    if (r && r.postponed && r.postponed[slot]) return '<span class="log-chip post">⏭ demain</span>';
    if (r && r.skip && r.skip[slot]) return '<button class="log-chip done" data-a="eat" data-date="' + date + '" data-slot="' + slot + '">🍽 hors-plan</button>';
    if (lg) return '<button class="log-chip done" data-a="log-open" data-date="' + date + '" data-slot="' + slot + '">✓ ' + (lg.stars ? '★'.repeat(lg.stars) : 'Loggé') + (lg.fav ? ' ❤️' : '') + (lg.pct && lg.pct !== 100 ? ' · ' + lg.pct + ' %' : '') + '</button>';
    if (r && r.eaten && r.eaten[slot]) return '<button class="log-chip done" data-a="log-open" data-date="' + date + '" data-slot="' + slot + '">✓ Mangé</button>';
    return '<button class="log-btn' + (small ? ' sm' : '') + '" data-a="log-open" data-date="' + date + '" data-slot="' + slot + '">+ Logger</button>';
  }
  const LOG_MODES = { fresh: 'Cuisiné à l\'instant (1 portion)', batch: 'Cuisiné en double (×2 — batch cooking)', reheat: 'Réchauffé depuis le frigo' };
  function openLog(date, slot) {
    const pd = planDayFor(date); const meal = pd && pd.meals.find(m => m.slot === slot); if (!meal) return;
    const r = dayRec(date); const prev = r.log && r.log[slot];
    const lo = leftoverFor(date, slot) || (prev && prev.mode === 'reheat' ? (state.fridge || []).find(f => f.id === prev.lo) : null);
    const bt = batchTarget(meal, date);
    let L = state.ui._log;
    if (!L || L.date !== date || L.slot !== slot) {
      const nowM = new Date().getHours() * 60 + new Date().getMinutes();
      L = state.ui._log = prev ? Object.assign({ date, slot }, prev) : { date, slot, mode: lo ? 'reheat' : (isBatch(date, meal) && bt ? 'batch' : 'fresh'), pct: 100, at: (mealTimeFor(date, slot) != null && date !== todayISO()) ? mealTimeFor(date, slot) : nowM, stars: 0, fav: !!state.favs[meal.tpl.id], memo: '' };
    }
    const modes = ['fresh'].concat(bt || L.mode === 'batch' ? ['batch'] : []).concat(lo ? ['reheat'] : []);
    const f = (L.pct || 100) / 100;
    let h = '<button class="icon-btn sheet-close" data-a="close">✕</button><div class="kicker">' + esc(SLOT_NAMES[slot]) + ' · ' + esc(fmtDayDate(date)) + '</div><h2>' + esc(mealTitle(meal)) + '</h2>' +
      '<div class="sec-title"><b>1. Préparation</b></div><div class="lp-list">' + modes.map(m => '<button class="lp-it ' + (L.mode === m ? 'sel' : '') + '" data-a="log-set" data-k="mode" data-v="' + m + '"><span class="lp-ic">' + (m === 'fresh' ? '🍳' : m === 'batch' ? '🍳×2' : '📦') + '</span><span class="grow"><b>' + LOG_MODES[m] + '</b>' +
        (m === 'batch' && bt ? '<small>Crée un vrai reste au frigo pour le ' + esc(SLOT_NAMES[bt.slot].toLowerCase()) + ' de ' + esc(fmtDayDate(bt.date).toLowerCase()) + ' (« 5 min de réchauffage »)</small>' : m === 'reheat' && lo ? '<small>Reste cuisiné ' + esc(fmtDayDate(lo.from.date).toLowerCase()) + '</small>' : '<small>Les ingrédients sont déduits de ton stock</small>') + '</span>' + (L.mode === m ? '<span class="okc">✓</span>' : '') + '</button>').join('') + '</div>' +
      '<div class="sec-title"><b>2. Quantité mangée</b><span>' + r0(meal.mac.kcal * f) + ' kcal · P ' + r0(meal.mac.p * f) + ' g</span></div><div class="seg">' + [100, 75, 50].map(v => '<button class="' + (L.pct === v ? 'on' : '') + '" data-a="log-set" data-k="pct" data-v="' + v + '">' + v + ' %</button>').join('') +
      '<button class="' + ([100, 75, 50].indexOf(L.pct) < 0 ? 'on' : '') + '" data-a="log-pct-custom">' + ([100, 75, 50].indexOf(L.pct) < 0 ? L.pct + ' %' : 'Autre…') + '</button></div>' +
      '<div class="sec-title"><b>3. Heure, note & favori</b></div><div class="row"><label class="f grow" style="margin:0"><span>Heure du repas</span><input type="time" id="log-at" value="' + hm(L.at).replace('h', ':') + '" data-c="log-at"></label>' +
      '<button class="heart ' + (L.fav ? 'on' : '') + '" data-a="log-set" data-k="fav" data-v="' + (L.fav ? 0 : 1) + '" aria-label="Favori">' + (L.fav ? '❤️' : '🤍') + '<small>Favori</small></button></div>' +
      '<div class="stars">' + [1, 2, 3, 4, 5].map(n => '<button class="' + (n <= L.stars ? 'on' : '') + '" data-a="log-set" data-k="stars" data-v="' + (L.stars === n ? 0 : n) + '" aria-label="' + n + ' étoile' + (n > 1 ? 's' : '') + '">★</button>').join('') + '</div>' +
      '<label class="f"><span>Mémo cuisine</span><textarea id="log-memo" rows="2" data-c="log-memo" placeholder="Ex. : cuire les pommes de terre 15 min avant les haricots">' + esc(L.memo || '') + '</textarea></label>' +
      '<label class="btn gray block" style="position:relative">' + (L.photoTmp || (prev && prev.photo) ? '📷 Photo ajoutée ✓ (changer)' : '📷 Ajouter une photo (facultatif)') + '<input type="file" accept="image/*" data-c="log-photo" style="position:absolute;inset:0;opacity:0"></label>' +
      '<div class="xs muted mt">Valider déduit les ingrédients de ton stock (fin des alertes de péremption sur ces produits) et ajoute le repas à ton journal.</div>' +
      '<button class="btn orange block mt" data-a="log-save">' + (prev ? 'Mettre à jour le log' : '✓ Valider le log') + '</button>' +
      (prev || r.eaten[slot] ? '<button class="btn gray block" data-a="log-del" data-date="' + date + '" data-slot="' + slot + '">Annuler ce log</button>' : '');
    openSheet(h, 'log');
  }
  NAMED_SHEETS.log = () => { const L = state.ui._log; if (L) openLog(L.date, L.slot); };
  function unlog(date, slot) {
    const r = dayRec(date); const lg = r.log && r.log[slot];
    if (lg) {
      if (lg.mode === 'reheat') { const lo = (state.fridge || []).find(f => f.id === lg.lo); if (lo) lo.used = false; }
      else {
        applyInventory(date, slot, -1);
        // reste pas encore mangé → il disparaît et ses ingrédients reviennent ; déjà mangé → on le garde (le dîner reste loggé)
        if (lg.mode === 'batch' && lg.lo) { const lo = state.fridge.find(f => f.id === lg.lo); if (lo && !lo.used) { applyInventory(lo.for.date, lo.for.slot, -1); state.fridge = state.fridge.filter(f => f !== lo); } }
      }
      delete r.log[slot];
    } else if (r.eaten[slot]) applyInventory(date, slot, -1);
    r.eaten[slot] = false;
  }
  async function saveLog() {
    const L = state.ui._log; if (!L) return;
    const { date, slot } = L; const pd = planDayFor(date); const meal = pd && pd.meals.find(m => m.slot === slot); if (!meal) return;
    const r = dayRec(date);
    if ((r.log && r.log[slot]) || r.eaten[slot]) unlog(date, slot);
    r.log = r.log || {};
    const f = (L.pct || 100) / 100;
    const entry = { mode: L.mode, pct: L.pct || 100, at: L.at, stars: L.stars || 0, fav: !!L.fav, memo: (L.memo || '').trim(), tpl: meal.tpl.id, name: mealTitle(meal), kcal: Math.round(meal.mac.kcal * f), p: Math.round(meal.mac.p * f), c: Math.round(meal.mac.c * f), f: Math.round(meal.mac.f * f), ts: Date.now() };
    if (L.mode === 'reheat') { const lo = leftoverFor(date, slot); if (lo) { lo.used = true; entry.lo = lo.id; } }
    else {
      applyInventory(date, slot, 1);
      const bt = L.mode === 'batch' && batchTarget(meal, date);
      if (bt) {
        const lo = { id: 'lo-' + Date.now(), tpl: meal.tpl.id, name: mealTitle(meal), from: { date, slot }, for: bt, at: Date.now(), used: false };
        state.fridge.push(lo); entry.lo = lo.id; applyInventory(bt.date, bt.slot, 1);
      }
    }
    if (L.photoTmp) { try { await PhotoDB.put('log-' + date + '-' + slot, L.photoTmp); if (PHOTO_URLS['log-' + date + '-' + slot]) URL.revokeObjectURL(PHOTO_URLS['log-' + date + '-' + slot]); PHOTO_URLS['log-' + date + '-' + slot] = URL.createObjectURL(L.photoTmp); entry.photo = true; } catch (e) { } }
    else if (L.photo) entry.photo = true;
    r.log[slot] = entry; r.eaten[slot] = true;
    if (r.skip) delete r.skip[slot]; if (r.postponed) delete r.postponed[slot];
    if (L.fav) state.favs[meal.tpl.id] = true; else delete state.favs[meal.tpl.id];
    state.fridge = (state.fridge || []).filter(x => !x.used || daysBetween(x.for.date, todayISO()) < 14);
    state.ui._log = null; save(true); closeSheet(); render(); Haptic.tap();
    toast('✓ ' + SLOT_NAMES[slot] + ' loggé' + (entry.lo && L.mode === 'batch' ? ' · reste prêt au frigo pour demain' : '') + (entry.pct !== 100 ? ' (' + entry.pct + ' %)' : ''));
  }

  /* ---------- Journal des repas ---------- */
  function openJournal() {
    const days = Object.keys(state.days).filter(d => state.days[d].log && Object.keys(state.days[d].log).length).sort().reverse();
    const favs = Object.keys(state.favs).filter(k => state.favs[k]).map(k => DINNERS.find(d => d.id === k) || BREAKFASTS.find(d => d.id === k) || SNACKS.find(d => d.id === k)).filter(Boolean);
    let h = '<button class="icon-btn sheet-close" data-a="close">✕</button><h2>📖 Journal des repas</h2>';
    if (favs.length) h += '<div class="sec-title"><b>❤️ Mes favoris</b><span>privilégiés dans les prochains plannings</span></div><div class="chips">' + favs.map(t => '<span class="chip on">' + esc(t.n.split(',')[0]) + '</span>').join('') + '</div>';
    if (!days.length) h += '<div class="card small muted">Aucun repas loggé pour l\'instant. Touche « + Logger » sur un repas.</div>';
    days.slice(0, 60).forEach(d => {
      const lg = state.days[d].log;
      h += '<div class="sec-title"><b>' + esc(fmtDayDate(d)) + '</b></div><div class="group">' + ['pdj', 'dej', 'col', 'din'].filter(sl => lg[sl]).map(sl => {
        const e = lg[sl]; const ph = PHOTO_URLS['log-' + d + '-' + sl];
        return '<div class="cell jr">' + (ph ? '<img class="jr-ph" src="' + ph + '" alt="">' : '<span class="jr-ic">' + (e.mode === 'batch' ? '🍳×2' : e.mode === 'reheat' ? '📦' : '🍳') + '</span>') +
          '<div class="grow"><div class="t small">' + esc(SLOT_NAMES[sl]) + ' · ' + esc(e.name || '') + (e.fav ? ' ❤️' : '') + '</div><div class="s">' + hm(e.at) + ' · ' + esc(LOG_MODES[e.mode] || '') + (e.pct !== 100 ? ' · ' + e.pct + ' %' : '') + ' · ' + fmtInt(e.kcal || 0) + ' kcal' + (e.stars ? ' · <span class="jr-st">' + '★'.repeat(e.stars) + '</span>' : '') + '</div>' +
          (e.memo ? '<div class="xs jr-memo">📝 ' + esc(e.memo) + '</div>' : '') + '</div></div>';
      }).join('') + '</div>';
    });
    openSheet(h, 'journal');
  }
  NAMED_SHEETS.journal = openJournal;

  /* =====================================================================
   * V4.5 — « ⏭ Reporter les repas non pris à demain (+1 jour) »
   * Les repas non pris d'un jour passent au lendemain et toute la suite glisse d'un jour ;
   * un souper « placard » est absorbé pour que les courses du lundi / jeudi ne bougent pas.
   * Les repas déjà mangés restent dans l'historique du jour (avec leurs macros figées).
   * ===================================================================== */
  function unloggedOn(date) {
    const pd = planDayFor(date); if (!pd) return [];
    const r = state.days[date] || { eaten: {} };
    return pd.meals.filter(m => !(r.eaten && r.eaten[m.slot]) && !(r.postponed && r.postponed[m.slot])).map(m => m.slot);
  }
  function unloggedToday() { return unloggedOn(todayISO()); }
  function postBtn() {
    const n = unloggedToday().length; if (!n) return '';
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
  function postponeDay() {
    const res = postponeFrom(todayISO());
    if (!res.moved) { toast(res.msg); return; }
    save(true); closeSheet(); render(); Haptic.tap();
    toast('⏭ ' + res.moved + ' repas reporté' + (res.moved > 1 ? 's' : '') + ' à demain' + res.msg);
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
  function favBoost(dinners) {
    const favs = Object.keys(state.favs).filter(k => state.favs[k] && DINNERS.find(d => d.id === k) && dinners.indexOf(k) < 0).sort((a, b) => avgStars(b) - avgStars(a));
    let D = dinners.slice(), n = 0;
    favs.forEach(fid => {
      if (n >= 2) return;
      const cand = D.map((id, i) => ({ id, i })).filter(x => x.i >= 1 && !state.favs[x.id]).sort((a, b) => avgStars(a.id) - avgStars(b.id));
      for (const c of cand) { const T = D.slice(); T[c.i] = fid; if (dinnersValid(T)) { D = T; n++; break; } }
    });
    return D;
  }
  function doOutAdd(items, label, slot) {
    const T = OutParse.total(items); const r = dayRec(todayISO());
    r.extras.push({ name: label, kcal: T.kcal, p: T.p, c: T.c, f: T.f, out: true });
    if (slot) { r.skip = r.skip || {}; r.skip[slot] = true; r.eaten[slot] = true; }
    state.ui._out = null; save(true); closeSheet(); render(); toast('✓ ' + fmtInt(T.kcal) + ' kcal ajoutées à ta journée');
  }
  const EXILL = {};
  function exIllustration(s) {
    EXILL[s.key] = s;
    const key = 'ex-' + s.key; const own = PHOTO_URLS[key];
    return '<div class="card exill" style="margin-top:12px">' + (own ? '<img class="ex-own" src="' + own + '" alt="Ma démonstration">' : movementSVG(s.move, s.muscles)) +
      '<div class="row mt" style="justify-content:space-between"><label class="link-btn" style="position:relative">📷 ' + (own ? 'Changer mon image / GIF' : 'Mettre ma propre image / GIF') + '<input type="file" accept="image/*" data-c="eximg" data-k="' + esc(s.key) + '" style="position:absolute;inset:0;opacity:0"></label>' +
      (own ? '<button class="link-btn" data-a="eximg-del" data-k="' + esc(s.key) + '">Revenir au dessin</button>' : '<span class="xs muted">orange = muscles qui travaillent</span>') + '</div></div>';
  }
  function refreshNamedSheet() {
    const n = state.ui._sheet; if (!n || !NAMED_SHEETS[n] || !sheetOpen()) return;
    const card = $('#sheet-card'); const st = card.scrollTop; NAMED_SHEETS[n](); card.scrollTop = st;
  }
  function sheetOpen() { return !$('#sheet').classList.contains('hidden'); }
  function applyTheme() {
    const t = state.ui.theme;
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme');
    const dark = t === 'dark' || (t !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.querySelectorAll('meta[name=theme-color]').forEach(m => m.setAttribute('content', dark ? '#0E0E0E' : '#FAF7F2'));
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
    pd.meals.forEach(meal => {
      if (rec.eaten && rec.eaten[meal.slot] && !(rec.skip && rec.skip[meal.slot])) {
        const lg = rec.log && rec.log[meal.slot];
        if (lg && lg.c != null) { m.kcal += lg.kcal; m.p += lg.p; m.c += lg.c; m.f += lg.f; return; } // V4.5 : macros figées au moment du log
        const f = lg && lg.pct != null ? lg.pct / 100 : 1; // V4.4 : quantité réellement mangée
        m.kcal += meal.mac.kcal * f; m.p += meal.mac.p * f; m.c += meal.mac.c * f; m.f += meal.mac.f * f;
      }
    });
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
      if (sign > 0 && shelfDays(it.pr) <= 7) state.consumed[it.id] = todayISO(); // V4.4 : cuisiné → plus d'alerte de péremption
      else if (sign < 0 && state.consumed[it.id] === todayISO()) delete state.consumed[it.id];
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
    const keepY = changed ? 0 : window.scrollY; // V4.3 : on ne remonte jamais en haut sur une simple action
    $('#app').innerHTML = '<div class="' + (changed ? 'view' : '') + '">' + body + '</div>' + nav;
    if (!changed && Math.abs(window.scrollY - keepY) > 1) window.scrollTo(0, keepY);
    if (state.ui._flash) { const f = state.ui._flash; state.ui._flash = null; document.querySelectorAll('[data-flash="' + f + '"]').forEach(el => { el.classList.add('flash'); }); }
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
    return '<div class="new-banner"><b>✓ Mise à jour ' + APP_LABEL + ' installée</b><ul><li>⏭ Planning décalé de +1 jour : lundi = la salade sardines uniquement, les autres repas du lundi sont passés à aujourd\'hui.</li><li>⏭ Bouton « Reporter les repas non pris à demain (+1 jour) » en haut du planning du jour.</li><li>🍳 Aucun repas n\'est jamais compté comme cuisiné ou mangé sans ton log ; recette complète de zéro.</li><li>＋ Logger façon Letterboxd, Journal des repas, Mise en place, cuissons kot (V4.4).</li></ul><div class="small">Toutes tes données sont conservées.</div>' +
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
    h += '<div class="searchrow"><button class="searchpill" data-a="gosearch">🔍 <span class="grow">Rechercher un produit…</span></button><button class="scanbtn" data-a="scan-open" data-for="food" aria-label="Scanner un article">▦</button><button class="filterbtn" data-a="day-open" aria-label="Réglages du jour"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg></button></div>';

    // Cartes jours (semaine du dimanche au samedi, aujourd'hui en noir)
    h += '<div class="daycards">' + [0, 1, 2, 3, 4, 5, 6].map(i => {
      const d = addDays(state.week.start, i); const k = WEEKDAY_KEYS[parseDate(d).getDay()];
      const t = (i < DAY_KEYS.length ? state.week.dayTypes[DAY_KEYS[i]] : state.week.dayTypes[k]) || 'repos';
      return '<button class="daycard ' + (d === date ? 'today' : '') + '" data-a="goday" data-i="' + i + '"><b>' + (WD_NAMES[k] || '').slice(0, 3) + '</b><span class="n">' + parseDate(d).getDate() + '</span><span class="e">' + (TYPE_ICON[t] || '') + '</span></button>';
    }).join('') + '</div>';

    h += versionBanner() + activeSessionBanner() + recBanner() + prepBanner();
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

    h += stepsCard(date) + dayBalanceCard(date);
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
    h += '<div class="sec-title"><b>Ma journée</b><span>' + hm(sch.times.wake) + ' → ' + hm(sch.times.bed) + '</span></div>' + postBtn();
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
    h += '<div class="row mt day-tools"><button class="btn sm gray grow" data-a="journal-open">📖 Journal des repas</button></div>';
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
      (meal ? (() => { const p = prepInfo(meal, date); return p ? '<div class="t-prep">🍳 Commencer à <b>' + hm(p.start) + '</b> (' + p.total + ' min avec marge)' + (state.prep && state.prep.date === date && state.prep.slot === next.slot ? '' : ' <button class="mini-pill" data-a="prep-start" data-date="' + date + '" data-slot="' + next.slot + '">▶ Lancer la prépa</button>') + '</div>' : ''; })() : '') +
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
  function rescueBanner() {
    let raw = null; try { raw = localStorage.getItem(STORE_KEY + '.rescue'); } catch (e) { }
    if (!raw) return '';
    return '<div class="banner warn"><span style="font-size:22px">🛟</span><div class="grow"><b>Données de secours trouvées</b><span class="small">Une ancienne sauvegarde n\'a pas pu être lue au démarrage. Récupère-la ici.</span><div class="row mt"><button class="btn sm" data-a="rescue-restore">Restaurer</button><button class="btn sm gray" data-a="rescue-drop">Ignorer</button></div></div></div>';
  }
  function backupBanner() {
    const rb = rescueBanner(); if (rb) return rb;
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
      '<div class="row mt"><button class="btn orange grow" data-a="outside-open">🍣 Décrire en texte libre</button><button class="btn tint" data-a="table-open">🍽 À table</button><button class="btn tint" data-a="photo-open">📸</button></div>' +
      foodsListHTML() + '<div class="row mt"><button class="btn tint grow" data-a="foods-open">⭐ Mes aliments</button></div>' + '<div class="row mt"><button class="btn tint grow" data-a="scan-open" data-for="extra">▦ Scanner</button><button class="btn tint grow" data-a="extra-cat">🏷️ Depuis le catalogue</button></div>';
    if (rec.extras.length) {
      const tot = rec.extras.reduce((s, x) => s + (x.kcal || 0), 0);
      h += '<div class="sec-title">Aujourd\'hui · ' + r0(tot) + ' kcal</div><div class="group">' + rec.extras.map((x, i) => '<div class="cell" data-lp="extra" data-i="' + i + '"><div class="grow"><div class="t">' + esc(x.name || 'Extra') + '</div><div class="s">' + r0(x.kcal) + ' kcal · P ' + r0(x.p || 0) + ' g</div></div><button class="icon-btn" data-a="extra-del" data-i="' + i + '">🗑</button></div>').join('') + '</div>';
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
    h += '<main>' + prepBanner() + weekBanner();
    h += '<div class="days">' + plan.days.map(d => '<button class="day ' + (d.key === key ? 'on ' : '') + (d.date === today ? 'today' : '') + '" data-a="day" data-k="' + d.key + '"><b>' + DAY_SHORT[d.key] + '</b><span class="n">' + parseDate(d.date).getDate() + '</span><span class="e">' + (TYPE_ICON[state.week.dayTypes[d.key]] || TYPE_ICON[d.type]) + '</span></button>').join('') + '</div>';
    const t = day.targets, st = day.slotTargets, m = day.mac;
    if (day.date === today) h += postBtn();
    h += '<div class="card"><h2>' + DAY_NAMES[key] + ' ' + esc(fmtDayDate(day.date)) + '</h2>' +
      '<div class="seg mt">' + ['repos', 'muscu', 'marche', 'marche2'].map(ty => '<button class="' + ((state.week.dayTypes[key] || day.type) === ty ? 'on' : '') + '" data-a="dtype" data-k="' + key + '" data-t="' + ty + '">' + TYPE_ICON[ty] + '</button>').join('') + '</div>' +
      pbar('k', 'Calories prévues', m.kcal, st.kcal, 'kcal') +
      '<div class="macro-line">Protéines <b>' + r0(m.p) + '</b>/' + r0(st.p) + ' g · Glucides <b>' + r0(m.c) + '</b> g · Lipides <b>' + r0(m.f) + '</b> g</div>';
    if (day.partial) h += '<div class="xs muted mt">' + (key === 'dim' ? 'Dimanche : seul le souper fait partie de ta semaine.' : 'Vendredi : déjeuner et dîner, puis week-end souple.') + '</div>';
    h += '<div class="row mt"><button class="btn sm gray grow" data-a="journal-open">📖 Journal des repas</button></div>';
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
      why.push((auto ? 'meilleur choix à la place de : ' : it.lockSub ? '🔄 remplace (rupture) : ' : 'remplace : ') + esc(o.n));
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
  /* V4.3 : le nom du plat suit le remplaçant (ex. « Crevettes tomate-paprika… ») */
  function mealTitle(meal) {
    let n = meal.tpl.n;
    meal.items.filter(i => i.replaced && (i.lockSub || state.week.subs[i.replaced])).forEach(i => {
      const A = COOK_PROFILES[i.replaced], B = COOK_PROFILES[i.id]; if (!A || !B || A.w === B.w) return;
      n = n.replace(new RegExp('\\b' + A.w + '\\b', 'i'), m => /^[A-Z]/.test(m) ? capFirst(B.w) : B.w);
    });
    return n;
  }
  function mealStepsRaw(meal, mode, date) {
    const tpl = meal.tpl; const portion = Object.fromEntries(meal.items.map(i => [i.id, i.g || 0]));
    if (mode === 'reheat') return fillSteps(tpl.reheat || [tpl.leftover || 'Réchauffe jusqu\'à ce que ce soit brûlant au centre.'], portion, portion, state);
    // V4.4 : par défaut, cuisson complète de zéro pour 1 portion ; ×2 seulement si tu choisis « Cuisiner en double »
    const batch = isBatch(date, meal);
    const st = fillSteps(tpl.steps, batch ? (meal.cookTotals || portion) : portion, portion, state, { part: partText(meal) });
    return batch ? st : servingOnly(st);
  }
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
  function stepsHTML(steps) {
    let n = 0;
    return '<div class="steps2">' + steps.map(s => s.indexOf('## ') === 0 ? '<div class="st-h">' + esc(s.slice(3)) + '</div>' :
      (s.indexOf('🔄 ') === 0 ? '<div class="st adapted"><b>' + (++n) + '</b><span>' + esc(s.slice(3)) + ' <i class="adapt-tag">adapté au remplaçant</i></span></div>' : '<div class="st"><b>' + (++n) + '</b><span>' + esc(s) + '</span></div>')).join('') + '</div>';
  }
  function countSteps(steps) { return steps.filter(s => s.indexOf('## ') !== 0).length; }
  function mealCard(meal, day) {
    const tpl = meal.tpl, m = meal.mac;
    const rec = state.days[day.date]; const eaten = rec && rec.eaten && rec.eaten[meal.slot];
    let h = '<div class="card meal" data-lp="meal" data-date="' + day.date + '" data-slot="' + meal.slot + '"><div class="meal-head"><div class="grow"><div class="slot">' + SLOT_NAMES[meal.slot] + '</div><div class="title">' + esc(mealTitle(meal)) + '</div>' +
      '<div class="mline">' + (meal.estimated ? '≈ ' : '') + r0(m.kcal) + ' kcal · P ' + r0(m.p) + ' · G ' + r0(m.c) + ' · L ' + r0(m.f) + (tpl.time && meal.slot !== 'dej' ? ' · ⏱ ' + esc(tpl.time) : '') + '</div></div>' +
      logBtn(day.date, meal.slot) + '</div>';
    if (rec && rec.postponed && rec.postponed[meal.slot]) h += '<span class="tag box">⏭ Reporté à demain</span>';
    if (meal.slot === 'din' && meal.nextLunch && !eaten) { const bt = isBatch(day.date, meal); h += '<button class="tag-btn ' + (bt ? 'on' : '') + '" data-a="batch-tog" data-date="' + day.date + '">' + (bt ? '🍳 ×2 prévu : la 2e portion = dîner de ' + DAY_NAMES[meal.nextLunch.day].toLowerCase() + ' ✓' : '🍳 Cuisiner en double (×2) pour ' + DAY_NAMES[meal.nextLunch.day].toLowerCase() + ' midi ?') + '</button>'; }
    if (meal.slot === 'dej') { const lo = leftoverFor(day.date, 'dej'); h += lo ? '<span class="tag box">📦 Reste prêt au frigo (cuisiné ×2 ' + esc(fmtDayDate(lo.from.date).toLowerCase()) + ')</span>' : '<span class="tag cook">🍳 À cuisiner (pas de reste loggé)</span>'; }
    h += prepLine(meal, day.date);
    h += '<div class="ing">' + meal.items.map(it => itemCell(it)).join('') + '</div>';
    if (meal.slot === 'din') {
      h += '<div class="row mt"><button class="btn grow" data-a="cook-open" data-date="' + day.date + '">👨‍🍳 Mode cuisine</button><button class="btn tint" data-a="swap-open" data-k="' + day.key + '">⇄ Changer de plat</button></div>';
      if (day.date >= todayISO() && day.date <= addDays(todayISO(), 1)) { const wr = wasteRisk(tpl.id, day.date); if (wr.length) h += '<div class="alert-or mt"><span>⏳</span><div><b>' + esc(wr.map(r => r.n.replace(/^Delhaize\s+/i, '')).join(' et ')) + ' : à manger ' + (wr.some(r => r.d <= 0) ? 'aujourd\'hui' : 'au plus tard demain') + '</b>Ou congèle-le si tu changes de plat.</div></div>'; }
      const steps = mealSteps(meal, 'cook', day.date); const bt = isBatch(day.date, meal);
      h += '<details class="steps-d"><summary>Recette pas à pas · ' + countSteps(steps) + ' étapes (' + (bt ? '×2 : 2 portions' : '1 portion, de zéro') + ')</summary>' + mepHTML(meal, day.date, bt) + stepsHTML(steps) + '</details>';
      if (tpl.tip || (day.idx >= 2 && meal.items.some(i => i.pr.cold))) h += '<details class="more"><summary>Astuce</summary>' + (tpl.tip ? '<div class="tip">💡 ' + esc(tpl.tip) + '</div>' : '') + (day.idx >= 2 && meal.items.some(i => i.pr.cold) ? '<div class="tip">🧊 Frais acheté dimanche : vérifie la date.</div>' : '') + '</details>';
    } else if (meal.slot === 'dej' && leftoverFor(day.date, 'dej')) {
      h += '<button class="btn tint block" data-a="cook-open" data-date="' + day.date + '" data-slot="dej">🔥 Réchauffer pas à pas (5 min)</button>';
      h += '<details class="steps-d"><summary>Réchauffage sur la taque</summary>' + stepsHTML(mealSteps(meal, 'reheat', day.date)) + '</details>';
    } else if (meal.slot === 'dej') {
      const steps = mealSteps(meal, 'cook', day.date);
      h += '<button class="btn tint block" data-a="cook-open" data-date="' + day.date + '" data-slot="dej">👨‍🍳 Mode cuisine</button>';
      h += '<details class="steps-d"><summary>Recette pas à pas · ' + countSteps(steps) + ' étapes (1 portion, de zéro)</summary>' + mepHTML(meal, day.date, false) + stepsHTML(steps) + '</details>';
    } else {
      const steps = mealSteps(meal, 'cook', day.date);
      if (meal.slot === 'pdj') h += '<button class="btn tint block" data-a="cook-open" data-date="' + day.date + '" data-slot="pdj">👨‍🍳 Mode cuisine</button>';
      h += '<details class="steps-d"><summary>Préparation · ' + countSteps(steps) + ' étapes</summary>' + mepHTML(meal, day.date, false) + stepsHTML(steps) + '</details>';
    }
    if (rec && rec.skip && rec.skip[meal.slot]) h += '<div class="tip small">🍽 Remplacé par un repas hors-plan · touche ✓ pour rétablir le plan.</div>';
    else if (day.date >= todayISO()) h += '<button class="link-btn mt" data-a="meal-skip" data-date="' + day.date + '" data-slot="' + meal.slot + '">🍽 Je mange autre chose / ailleurs</button>';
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
    let h = '<h2>Échanger le souper de ' + DAY_NAMES[key].toLowerCase() + '</h2><div class="small muted">Le dîner du lendemain (les restes) suit automatiquement. La liste de courses se recalcule.</div>';
    h += '<div class="sec-title">Avec un autre jour de la semaine</div><div class="group">' + state.week.dinners.map((id, i) => i === idx ? '' : '<button class="cell tap" data-a="swap-do" data-k="' + key + '" data-j="' + i + '"><div class="grow"><div class="t">' + DAY_NAMES[DAY_KEYS[i]] + '</div><div class="s">' + esc(DINNERS.find(d => d.id === id).n) + '</div></div><span class="chev">⇄</span></button>').join('') + '</div>';
    const others = DINNERS.filter(d => state.week.dinners.indexOf(d.id) < 0);
    h += '<div class="sec-title">Par une autre recette</div><div class="group">' + others.map(d => '<button class="cell tap" data-a="swap-tpl" data-k="' + key + '" data-id="' + d.id + '"><div class="grow"><div class="t">' + esc(d.n) + '</div><div class="s">⏱ ' + esc(d.time) + '</div></div><span class="chev">›</span></button>').join('') + '</div>';
    h += '<button class="btn tint block mt" data-a="meal-skip" data-date="' + addDays(state.week.start, idx) + '" data-slot="din">🍽 Je mange ailleurs ce soir (hors-plan)</button>';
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
    let h = '<button class="icon-btn sheet-close" data-a="close">✕</button><h2>🥡 Finir mes restes</h2><div class="small muted">Coche ce qu\'il te reste au frigo. L\'app choisit le souper qui les utilise et ajuste les quantités (souper + dîner du lendemain).</div>' +
      '<label class="f mt"><span>Pour le souper de</span><select id="left-day">' + DAY_KEYS.slice(0, 5).map(k => '<option value="' + k + '" ' + (sel.day === k ? 'selected' : '') + '>' + DAY_NAMES[k] + '</option>').join('') + '</select></label>' +
      '<div class="group">' + ids.map(id => {
        const pr = getProduct(id, state); const on = sel.items[id] != null;
        const def = state.inventory[id] ? r0(state.inventory[id].g) : (pr.unit ? pr.unit * 2 : 200);
        return '<div class="cell"><button class="check ' + (on ? 'on' : '') + '" data-a="left-toggle" data-id="' + id + '" data-def="' + def + '"></button>' + thumb(id) + '<div class="grow"><div class="t small">' + esc(pr.n) + '</div>' + (state.inventory[id] ? '<div class="s">en stock : ' + r0(state.inventory[id].g) + ' g</div>' : '') + '</div>' +
          (on ? '<input type="number" inputmode="numeric" style="max-width:90px" value="' + sel.items[id] + '" data-c="left-g" data-id="' + id + '"><span class="small muted">g</span>' : '') + '</div>';
      }).join('') + '</div>';
    const picks = Object.keys(sel.items);
    if (picks.length) {
      const ranked = rankDinnersForLeftovers(picks);
      h += '<div class="sec-title">Soupers proposés</div>' + ranked.slice(0, 3).map(r => '<div class="card"><div class="b600">' + esc(r.tpl.n) + '</div><div class="small muted">Utilise : ' + (r.used.length ? r.used.map(id => esc(getProduct(id, state).n)).join(', ') : 'aucun de tes restes directement') + '</div><button class="btn sm mt" data-a="left-apply" data-id="' + r.tpl.id + '">Choisir</button></div>').join('');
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
      '<details class="more"><summary>Les soupers du mois</summary>' + weeks.map((w, k) => '<div class="small mt"><b>' + wk[k] + '</b> : ' + w.dinners.map(id => esc(DINNERS.find(d => d.id === id).n.split(',')[0])).join(' → ') + '</div>').join('') +
      '<div class="xs muted mt">Les 11 soupers tournent sur 4 semaines. Chaque nouvelle semaine suit ce cycle automatiquement.</div></details></div>';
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
    let h = '<button class="icon-btn sheet-close" data-a="close">✕</button><h2>🚫 « ' + esc(pr.n.replace(/^Delhaize\s+/i, '')) + ' » indisponible ?</h2>' +
      '<div class="small muted">Remplaçants prêts chez Delhaize. Seule cette ligne de ta liste et ses étapes de cuisson changent ; tes autres articles (même cochés) restent identiques. Quantité recalculée pour garder tes ' + keep + '.</div>';
    if (!prep.length) h += '<p class="small">Aucun remplaçant compatible dans le catalogue.</p>';
    prep.forEach((a, i) => {
      h += '<div class="card rsub"><div class="row">' + thumb(a.id) + '<div class="grow"><div class="b600">' + (i === 0 ? '⭐ ' : '') + esc(a.pr.n) + '</div>' +
        '<div class="small"><b>' + esc(fmtQty(a.pr, a.g)) + '</b> pour la semaine <span class="muted">(au lieu de ' + esc(fmtQty(po, baseNeed)) + ')</span> · ' + a.packs + ' × ' + esc(a.pr.u) + ' · <b>' + (a.pr.st === 'e' ? '≈ ' : '') + euro(a.cost) + '</b></div>' +
        '<div class="xs muted">' + (keep === 'protéines' ? 'Protéines identiques (' + a.p + ' g)' : keep === 'glucides' ? 'Glucides identiques' : 'Calories proches') + (a.dk ? ' · ' + (a.dk > 0 ? '+' : '−') + Math.abs(a.dk) + ' kcal sur la semaine' : '') + (a.cook ? ' · 🍳 ' + esc(a.cook) : '') + '</div></div></div>' +
        '<div class="row mt"><button class="btn sm orange grow" data-a="rsub" data-from="' + origin + '" data-to="' + a.id + '">Je prends celui-ci</button>' + extLink(a.id) + '</div></div>';
    });
    const alts = alternativesFor(id, line ? line.needG : 100, state).filter(a => (origin === id || a.id !== origin) && !prep.some(x => x.id === a.id));
    if (alts.length) h += '<details class="more"><summary>Autres options (recalcule toute la journée)</summary>' + alts.map(a => '<div class="alt">' + thumb(a.id) + '<div class="main"><div class="b600">' + esc(a.pr.n) + '</div><div class="small muted">≈ ' + esc(fmtQty(a.pr, a.g)) + ' · ' + a.packs + ' × ' + esc(a.pr.u) + ' · <b>' + euro(a.cost) + '</b></div></div><button class="btn sm" data-a="dosub" data-from="' + origin + '" data-to="' + a.id + '">Choisir</button></div>').join('') + '</details>';
    const coreUse = plan.days.some(d => d.meals.some(m => m.items.some(i => i.id === id && (i.role === 'P' || i.role === 'C'))));
    if (pr.key === 'w' && !coreUse) h += '<button class="btn gray block" data-a="dosub" data-from="' + origin + '" data-to="">Je fais sans (retiré des recettes)</button>';
    if (curSub) h += '<button class="btn gray block" data-a="unsub" data-from="' + origin + '">Revenir à ' + esc(po.n) + '</button>';
    openSheet(h, null);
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
 let h = '<button class="card slim-row" style="width:100%;text-align:left;font:inherit;color:inherit" data-a="foods-open"><span style="font-size:24px">⭐</span><div class="grow"><div class="t">Mes aliments</div><div class="s">' + Object.keys(foodsState()).length + ' scannés ou saisis · analyse, journal rapide, recettes</div></div><span class="arrow-btn">↗</span></button>';
    h += '<div class="card"><input type="search" id="cat-search" placeholder="Rechercher (poulet, skyr, riz…)" data-c="search">' +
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
    h += '<main>' + activeSessionBanner() + '<div class="seg" style="margin:6px 0 4px"><button class="' + (v !== 'progress' && v !== 'activite' ? 'on' : '') + '" data-a="sview" data-v="train">Entraînement</button><button class="' + (v === 'progress' ? 'on' : '') + '" data-a="sview" data-v="progress">Progrès</button><button class="' + (v === 'activite' ? 'on' : '') + '" data-a="sview" data-v="activite">Activité</button></div>';
    h += v === 'progress' ? viewProgress() : v === 'activite' ? viewActivity() : viewTrain();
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
      h += '<button class="cell tap" data-a="exsheet" data-lp="ex" data-i="' + i + '" style="' + (ex.enabled === false ? 'opacity:.45' : '') + '"><span class="thumb">' + (ex.kind === 'circuit' ? '🧘' : ex.kind === 'kg' ? '💪' : i === 1 ? '🚣' : '🤸') + '</span><div class="grow"><div class="t">' + esc(exerciseLabel(ex)) + (ex.tempo ? ' · tempo 3 s' : '') + '</div><div class="s">' + esc(targetText(ex)) + ' · repos ' + restText(ex.rest) + '</div>' + (prev ? '<div class="xs muted">Dernière fois : ' + esc(perfText(prev.item)) + '</div>' : '') + '</div><span class="chev">›</span></button>';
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
      h += exIllustration(s);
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
      exIllustration(s) +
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
    if (!ov) { if (overlayMounted) { if (MAP) { MAP.destroy(); MAP = null; } root.innerHTML = ''; overlayMounted = null; Scanner.stop(); } return; }
    if (ov.type === 'scan') { if (MAP) { MAP.destroy(); MAP = null; } if (overlayMounted !== 'scan') { root.innerHTML = scanHTML(); overlayMounted = 'scan'; startScan(); } return; }
    if (ov.type === 'map') { const key = 'map:' + ov.mode + ':' + (ov.id || ''); if (overlayMounted !== key) { overlayMounted = key; mountMap(ov); } else { if (MAP) MAP.setDark(isDark()); mapPanel(); } return; }
    if (MAP) { MAP.destroy(); MAP = null; }
    const body = root.querySelector('.full-body'); const st = body ? body.scrollTop : 0;
    root.innerHTML = ov.type === 'session' ? sessionHTML() : cookHTML();
    overlayMounted = ov.type;
    const nb = root.querySelector('.full-body'); if (nb && ov.keepScroll !== false) nb.scrollTop = st;
    ov.keepScroll = true;
  }
  function openOverlay(o) { state.ui._overlay = Object.assign({ keepScroll: false }, o); render(); }
  function closeOverlay() { const t = state.ui._overlay && state.ui._overlay.type; state.ui._overlay = null; if (t !== 'scan' && !(t === 'map' && REC.on) && !state.ui.storeMode) KeepAwake.off(); render(); }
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
    const reheat = slot === 'dej' && !!leftoverFor(ov.date, 'dej');
    const steps = mealSteps(meal, reheat ? 'reheat' : 'cook', ov.date); const bt = isBatch(ov.date, meal);
    const qty = bt ? (meal.cookTotals || {}) : Object.fromEntries(meal.items.map(i => [i.id, i.g || 0]));
    const doneSteps = ov.done || {};
    let h = '<div class="full"><div class="full-top"><button class="icon-btn" data-a="ov-close" aria-label="Fermer">✕</button><div class="ttl"><b>' + (reheat ? 'Réchauffer · ' : '') + esc(meal.tpl.n) + '</b>' + awakeLabel() + '</div></div>';
    h += '<div class="timers" id="timers">' + timersHTML() + '</div>';
    h += '<div class="full-body"><div class="card"><div class="small muted">' + (reheat ? 'Ton reste de ce midi' : bt ? 'Quantités pour 2 portions (ce soir + demain midi)' : 'Ta portion (cuisinée de zéro)') + '</div><div class="ing">' +
      meal.items.filter(i => i.role !== 'S').map(it => '<button class="cell tap" data-a="prod" data-id="' + it.id + '" data-g="' + (it.g || 0) + '">' + thumb(it.id) + '<span class="n">' + esc(it.pr.n) + '</span><span class="q small">' + esc(fmtQty(it.pr, qty[it.id] || it.g, { noCooked: true })) + '</span></button>').join('') +
      (reheat ? '' : meal.items.filter(i => i.role === 'S').map(it => '<div class="cell"><span class="n small">' + esc(it.pr.n) + '</span><span class="q small">' + esc(it.txt) + '</span></div>').join('')) + '</div></div>';
    if (!reheat) h += '<div class="card">' + mepHTML(meal, ov.date, bt) + '</div>';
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
    h += '<div class="card small"><b>📱 Plein écran sous la Dynamic Island</b><div class="muted">iOS mémorise le style de la barre du haut au moment où l\'icône est ajoutée. Si une bande ou une délimitation reste en haut : fais d\'abord une sauvegarde 💾, ouvre l\'adresse de l\'app dans <b>Safari</b> (pas Chrome) et recharge-la une fois (Réglages doit afficher \'' + APP_LABEL + '\'), supprime l\'icône « Ma sèche » de l\'écran d\'accueil, puis ré-ajoute-la depuis Safari (Partager → « Sur l\'écran d\'accueil »). À faire une seule fois ; tes données restent dans l\'iPhone tant que tu ne vides pas Safari, et ta sauvegarde est là au cas où.</div></div>';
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
    h += '<div class="sec-title"><b>⏱️ Préparation des repas</b></div><div class="group"><div class="cell"><span class="grow">Marge de sécurité<div class="xs muted">ajoutée au temps de la recette pour manger pile à l\'heure</div></span><select style="max-width:110px" data-c="pf" data-k="prepMargin">' + Array.from({ length: 16 }, (_, i) => '<option value="' + i + '" ' + (prepMargin() === i ? 'selected' : '') + '>+' + i + ' min</option>').join('') + '</select></div></div>';
    h += '<div class="sec-title"><b>🍳 Mes taques électriques</b></div><div class="card" style="margin-top:0"><div class="small">Le bouton de mes taques va de 1 à :</div><div class="seg mt">' + [6, 9, 12].map(v => '<button class="' + (dial === v ? 'on' : '') + '" data-a="dial" data-v="' + v + '">' + v + '</button>').join('') + '</div>' +
      '<div class="xs muted mt">Les recettes affichent alors le bon chiffre : ' + ['doux', 'moyen', 'vif'].map(l => esc(heatText(l, state))).join(' · ') + '.</div></div>';
    h += '<div class="sec-title"><b>🔔 Rappels & widgets iPhone</b></div><div class="group"><div class="cell"><span class="grow">Ton prénom (accueil)</span><input type="text" style="max-width:150px" value="' + esc(pf.name || '') + '" placeholder="facultatif" data-c="pname"></div>' +
      '<button class="cell tap" data-a="rem-open"><span>🔔</span><div class="grow"><div class="t">Rappels natifs, préréglages, widgets</div><div class="s">Scriptable (gratuit, sans Mac) ou calendrier .ics</div></div><span class="chev">›</span></button></div>';
    h += '<div class="sec-title"><b>⏰ Rythme & hydratation</b></div><div class="group">' +
      '<div class="cell"><span class="grow">Réveil cible</span><input type="time" style="max-width:120px" value="' + esc(sc.targetWake) + '" data-c="targetwake"></div>' +
      '<div class="cell"><span class="grow">Sommeil visé</span><select style="max-width:120px" data-c="sleeph">' + [7, 7.5, 8, 8.5, 9].map(v => '<option value="' + v + '" ' + (sc.sleepH == v ? 'selected' : '') + '>' + fmtN(v, 1) + ' h</option>').join('') + '</select></div>' +
      '<div class="cell"><span class="grow">Objectif d\'eau</span><select style="max-width:120px" data-c="watergoal">' + [2200, 2300, 2400, 2500].map(v => '<option value="' + v + '" ' + (sc.waterGoal == v ? 'selected' : '') + '>' + fmtN(v / 1000, 1) + ' L</option>').join('') + '</select></div>' +
      '<div class="cell"><span class="grow">Stomach vacuum le matin</span><label class="toggle"><input type="checkbox" data-c="vacuum" ' + (sc.vacuum ? 'checked' : '') + '><span></span></label></div></div>';
    const S = stepsState(); const ai = aiCfg();
    h += '<div class="sec-title"><b>👟 Synchro automatique des pas</b></div><div class="card" style="margin-top:0">' +
      (S.relay ? '<div class="row"><span class="grow small"><b class="okc">● Activée</b> · ' + (S.relayOk ? 'dernier contact ' + new Date(S.relayOk).toLocaleTimeString('fr-BE', { hour: '2-digit', minute: '2-digit' }) : 'en attente du 1er envoi') + (S.relayErr ? ' · <span class="warnc">' + esc(S.relayErr) + '</span>' : '') + '</span></div>' +
        '<div class="row mt"><a class="btn sm grow" href="' + esc(scriptableURL(false)) + '">Renvoyer vers Scriptable ↗</a><button class="btn sm gray" data-a="relay-test">Tester</button><button class="btn sm gray" data-a="relay-off">Couper</button></div>'
        : '<div class="small">Tes pas arrivent tout seuls dans l\'app, sans coller ni fenêtre : le script Scriptable les dépose sur un canal secret (ntfy.sh, gratuit, sans compte) et l\'app les relit à l\'ouverture.</div><button class="btn orange block mt" data-a="relay-on">Activer la synchro automatique</button>') +
      '<div class="xs muted mt">Seules tes lignes de pas (date, heure, pas, km) transitent, sur un canal au nom aléatoire, effacé après 12 h. Sans cette option : bouton de synchro → Coller.</div></div>';
    h += '<div class="sec-title"><b>📸 Analyse photo des repas (IA)</b></div><div class="card" style="margin-top:0">' +
      '<div class="small muted">Facultatif. Sans clé : l\'app copie une demande prête à coller dans ton assistant IA. Avec une clé : analyse directe dans l\'app.</div>' +
      '<div class="grid2 mt"><label class="f"><span>Service</span><select id="ai-prov"><option value="gemini" ' + (ai.provider !== 'claude' ? 'selected' : '') + '>Google Gemini (offre gratuite)</option><option value="claude" ' + (ai.provider === 'claude' ? 'selected' : '') + '>Claude (API payante)</option></select></label>' +
      '<label class="f"><span>Modèle (facultatif)</span><input type="text" id="ai-model" value="' + esc(ai.model || '') + '" placeholder="' + (ai.provider === 'claude' ? 'claude-haiku-5-5' : 'gemini-flash-latest') + '"></label></div>' +
      '<label class="f"><span>Clé API</span><input type="password" id="ai-key" autocomplete="off" value="' + esc(ai.key || '') + '" placeholder="colle ta clé ici"></label>' +
      '<div class="row"><button class="btn sm grow" data-a="ai-save">Enregistrer</button>' + (ai.key ? '<button class="btn sm gray" data-a="ai-clear">Effacer la clé</button>' : '') + '</div>' +
      '<div class="xs muted mt">La clé reste uniquement sur cet iPhone et n\'est jamais incluse dans tes sauvegardes exportées. Clé Gemini : aistudio.google.com → Get API key.</div></div>';
    h += '<div class="sec-title"><b>🦁 Carte SuperPlus</b></div><div class="card" style="margin-top:0"><select data-c="pf" data-k="superplus">' + [['gratuite', 'Gratuite (avec personnalisation)'], ['familles', 'Familles (payante)'], ['aucune', 'Pas de carte']].map(o => '<option value="' + o[0] + '" ' + (pf.superplus === o[0] ? 'selected' : '') + '>' + o[1] + '</option>').join('') + '</select>' +
      '<div class="xs muted mt">Gratuite : −10 % sur fruits et légumes Nutri-Score A/B et gamme végétale Delhaize. Familles : −10 % sur tout A/B.</div></div>';
    h += '<div class="sec-title"><b>📅 Semaine de repas</b></div><div class="card" style="margin-top:0"><div class="small muted">Soupers : ' + plan.dinners.map(id => esc(DINNERS.find(d => d.id === id).n.split(',')[0])).join(' → ') + '</div>' +
      '<button class="btn gray block" data-a="reroll">🔀 Autre combinaison de soupers</button><button class="btn gray block" data-a="newweek">⏭ Passer à la semaine suivante</button>' +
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
    const trk = {};
    try { for (const t of (state.tracks || [])) { const pts = await TrackDB.get(t.id); if (pts) trk[t.id] = pts; } } catch (e) { /* pas de traces */ }
    const data = JSON.stringify({ app: 'ma-seche', version: APP_VERSION, exportedAt: new Date().toISOString(), state, photos, tracks: trk }, noTemp);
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
    if (js.tracks) { try { await TrackDB.clear(); for (const k of Object.keys(js.tracks)) await TrackDB.put(k, js.tracks[k]); } catch (e) { toast('Trajets non restaurés (stockage indisponible).'); } }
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
  const MEAL_BODY = { pdj: 'Ouvre Ma sèche : ta portion est prête dans l\'onglet Repas.', dej: 'La boîte d\'hier soir : réchauffe-la jusqu\'à ce que ce soit brûlant.', col: 'Petite collation protéinée.', din: 'C\'est l\'heure de cuisiner (souper + boîte de demain).' };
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
    const day = plan && plan.days.find(d => parseDate(d.date).getDay() === wd);
    return P.items.filter(it => it.on).map(it => {
      const o = { id: it.id, t: remTime(P, it), title: it.title, body: it.body, preset: key };
      if (r.prepAlerts !== false && (it.id === 'dej' || it.id === 'din') && day) {
        const meal = day.meals.find(m => m.slot === it.id);
        if (meal) {
          const pt = prepTimes(meal); const total = pt.prep + pt.cook + prepMargin(); const nm = SLOT_NAMES[it.id].toLowerCase();
          o.t = (o.t - total + 1440) % 1440; o.prep = true;
          o.title = '🍳 Commence ton ' + nm + ' maintenant (' + total + ' min avec marge)';
          o.body = 'pour être prêt à ' + hm(remTime(P, it)) + ' : ' + meal.tpl.n;
        }
      }
      return o;
    }).sort((a, b) => a.t - b.t);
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
      const meals = sch.items.filter(it => it.kind === 'meal').map(it => { const m = pd && pd.meals.find(x => x.slot === it.slot); const pt = m ? prepTimes(m, date) : null; const tot = pt ? pt.prep + pt.cook + prepMargin() : 0; return { s: it.slot, t: it.t, l: SLOT_NAMES[it.slot], n: m ? m.tpl.n : (isWeekendSouple(date) ? 'Week-end souple' : it.title), k: m ? r0(m.mac.kcal) : 0, ps: tot > 8 ? it.t - tot : null, pm: tot }; });
      const sp = sch.items.find(it => it.kind === 'sport' || it.kind === 'walk');
      const wk = sch.items.find(it => it.kind === 'walk');
      days.push({ d: date, type, icon: TYPE_ICON[type], label: TYPE_NAME[type], kcal: tg.kcal, p: r0(tg.p), c: r0(tg.c), f: r0(tg.f), water: state.sched.waterGoal, meals, sport: sp ? { t: sp.t, icon: sp.icon, title: sp.kind === 'sport' ? 'Muscu' : 'Marche' } : null,
        sg: stepsState().goals[type] || 10000, w: sch.times.wake, b: sch.times.bed, wk: wk ? [wk.t, wk.end || wk.t + 180] : null, ws: walkShare(type) });
    }
    const date = todayISO(); const e = eatenMacros(date); const rec = dayRec(date);
    const stl = stepsState().log[date];
    return { v: 3, app: 'Ma sèche', relay: relayTopic() || undefined, kpp: Math.round(kcalPerStep() * 10000) / 10000, steps: stl ? { d: date, n: stl.n, km: stl.km, at: stl.at } : null, gen: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 19), days, snap: { d: date, kcal: r0(e.kcal), p: r0(e.p), c: r0(e.c), f: r0(e.f), water: r0(rec.water), eaten: Object.keys(rec.eaten).filter(k => rec.eaten[k]) } };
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
      '<label class="row mt small"><span class="toggle"><input type="checkbox" data-c="rem-prep" ' + (r.prepAlerts !== false ? 'checked' : '') + '><span></span></span><span class="grow">Dîner et souper : sonner au <b>début de la préparation</b> (avec le nom du plat de la semaine et ta marge de ' + prepMargin() + ' min). Renvoie vers l\'iPhone chaque dimanche.</span></label>' +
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
   * V4.0 — PAS (pont Raccourcis ↔ Apple Santé), objectif dynamique, rythme idéal
   * ===================================================================== */
  const STEP_GOALS_DEF = { repos: 10000, muscu: 11000, marche: 22000, marche2: 15000 };
  const SHORTCUT_NAME = 'Ma sèche – Pas';
  function stepsState() { const s = state.steps = state.steps || {}; s.goals = Object.assign({}, STEP_GOALS_DEF, s.goals || {}); s.log = s.log || {}; return s; }
  function stepGoal(date) { return stepsState().goals[dayTypeFor(date)] || 10000; }
  function daySchedule(date) {
    const rec = dayRec(date); const type = dayTypeFor(date);
    const targetWake = parseHM(state.sched.targetWake) || 450;
    const wake = parseHM(rec.wake) != null ? parseHM(rec.wake) : plannedWake(date, targetWake);
    return { type, sch: buildSchedule({ wake, targetWake, sleepH: state.sched.sleepH, sportMode: rec.sportMode, isMuscu: type === 'muscu', isMarche: type === 'marche' || type === 'marche2', waterGoal: state.sched.waterGoal, vacuum: state.sched.vacuum }) };
  }
  /* Pas « idéaux » à la minute t : linéaire entre réveil et coucher ; les jours de marche, une grosse part pendant le créneau de marche */
  function walkShare(type) { return type === 'marche' ? 0.6 : type === 'marche2' ? 0.4 : 0; }
  function idealSteps(goal, t, sch, type) {
    const W = sch.times.wake, B = sch.times.bed; if (t <= W) return 0; if (t >= B) return goal;
    const walk = sch.items.find(i => i.kind === 'walk'); const share = walk ? walkShare(type) : 0;
    let v = (1 - share) * goal * (t - W) / (B - W);
    if (share) v += share * goal * Math.min(1, Math.max(0, (t - walk.t) / ((walk.end || walk.t + 180) - walk.t)));
    return Math.round(v);
  }
  function kcalPerStep() { const kg = state.profile.weightKg || 60; const stepsKm = 1000 / (0.415 * (state.profile.heightCm || 160) / 100); return 0.5 * kg / stepsKm; } // net, ≈ 0,02 kcal/pas
  function stepsInfo(date) {
    const L = stepsState().log[date]; const goal = stepGoal(date);
    if (!L) return { goal, n: null };
    const { type, sch } = daySchedule(date);
    const at = L.at != null ? L.at : (date === todayISO() ? nowMin() : 24 * 60);
    const ideal = idealSteps(goal, at, sch, type);
    return { goal, n: L.n, km: L.km, at, src: L.src, ideal, diff: L.n - ideal, type };
  }
  function fmtInt(n) { return Math.round(n).toLocaleString('fr-BE'); }
  function stepsCard(date) {
    const si = stepsInfo(date); const rec = dayRec(date);
    let h = '<div class="card stepcard"><div class="row"><div class="grow"><div class="kicker">👟 Pas · objectif ' + fmtInt(si.goal) + '</div>';
    if (si.n == null) {
      h += '<div class="hero-k">0 <span class="muted" style="font-size:16px;font-weight:600">/ ' + fmtInt(si.goal) + '</span></div></div>' + syncChip(date) + '</div>' +
        '<div class="stbar"><i style="width:0%"></i></div><div class="small muted mt">Nouveau jour : compteur à 0. ' + (relayTopic() ? 'Tes pas arrivent tout seuls dès que ton automatisation tourne.' : 'Pas encore synchronisés aujourd\'hui.') + '</div>';
    } else {
      const pct = Math.min(100, si.n / si.goal * 100), ip = Math.min(100, si.ideal / si.goal * 100);
      const ahead = si.diff >= 0;
      h += '<div class="hero-k">' + fmtInt(si.n) + ' <span class="muted" style="font-size:16px;font-weight:600">/ ' + fmtInt(si.goal) + '</span></div></div>' + syncChip(date) + '</div>' +
        '<div class="stbar"><i style="width:' + pct + '%"></i><b style="left:' + ip + '%" title="rythme idéal"></b></div>' +
        '<div class="small mt"><b class="' + (ahead ? 'okc' : 'warnc') + '">' + (ahead ? '+' : '−') + fmtInt(Math.abs(si.diff)) + ' pas ' + (ahead ? 'd\'avance' : 'de retard') + '</b> sur ton rythme idéal (' + fmtInt(si.ideal) + ' à ' + hm(si.at) + ')' + (si.km ? ' · ' + fmtN(si.km, 1) + ' km' : '') + '</div>' +
        '<div class="small"><b>≈ ' + fmtInt(stepsKcal(si.n)) + ' kcal brûlées</b> <span class="muted">(nettes, en plus du repos)</span></div>' +
        '<div class="xs muted">' + (si.src === 'manuel' ? 'Saisie manuelle' : 'Apple Santé via Raccourcis') + ' · mis à jour à ' + hm(si.at) + '</div>';
      if (si.type === 'repos' && si.n > 16000 && !rec.stepsNoMarche) h += '<div class="alert-or mt"><span>🚶</span><div><b>Plus de 16 000 pas un jour de repos</b>Passer la journée en « Grosse marche » ? Tu gagnes les glucides d\'un jour de marche (' + dayTargets(state, 'marche').kcal + ' kcal).<div class="row mt"><button class="btn sm" data-a="dtype-date" data-date="' + date + '" data-t="marche">Passer en Grosse marche</button><button class="btn sm gray" data-a="steps-nomarche">Non merci</button></div></div></div>';
    }
    h += '<div class="row mt step-tools"><button class="link-btn" data-a="steps-hist">📈 Historique</button><span class="grow"></span><button class="link-btn" data-a="steps-manual">✎ Saisir</button><button class="link-btn" data-a="steps-guide" aria-label="Réglages des pas">⚙︎</button></div></div>';
    return h;
  }
  function parseStepsLine(txt) {
    const m = /MS-PAS\s*;\s*(\d{4}-\d{2}-\d{2})\s*;\s*(\d{1,2})[:h.](\d{2})\s*;\s*([\d\s.,  ]+?)\s*;\s*([\d\s.,  ]*)/.exec(String(txt || ''));
    if (!m) return null;
    const n = parseInt(m[4].replace(/[^\d]/g, ''), 10); const km = parseFloat(m[5].replace(/[\s  ]/g, '').replace(',', '.'));
    if (!(n >= 0 && n < 200000)) return null;
    return { date: m[1], at: (+m[2]) * 60 + (+m[3]), n, km: isNaN(km) ? null : Math.round(km * 100) / 100 };
  }
  function saveSteps(date, n, km, at, src) {
    stepsState().log[date] = { n: Math.round(n), km: km == null ? null : km, at, src, g: stepGoal(date) };
    const keep = addDays(todayISO(), -400); Object.keys(state.steps.log).forEach(k => { if (k < keep) delete state.steps.log[k]; });
    save(); render();
  }
  async function pasteSteps() {
    try {
      if (!navigator.clipboard || !navigator.clipboard.readText) throw new Error('no clipboard');
      const txt = await navigator.clipboard.readText(); const list = parseStepsHist(txt);
      if (!list.length) { toast('Rien à coller : lance d\'abord le raccourci « ' + SHORTCUT_NAME + ' ».'); return; }
      const res = mergeSteps(list, 'raccourci'); save(); closeSheet(); render();
      const t = list.find(x => x.date === todayISO());
      toast(list.length > 1 ? '👟 Historique : ' + res.added + ' jour(s) ajouté(s), ' + res.updated + ' mis à jour' : '👟 ' + fmtInt(list[0].n) + ' pas enregistrés (' + hm(list[0].at) + ')');
      if (state.ui._sheet === 'stepshist' || list.length > 2) openStepsHist();
    } catch (e) { openStepsManual('Le presse-papiers n\'est pas accessible : saisis tes pas ici (ou colle la ligne « MS-PAS… »).'); }
  }
  function openStepsManual(msg) {
    const L = stepsState().log[todayISO()] || {};
    openSheet('<button class="icon-btn sheet-close" data-a="close">✕</button><h2>👟 Mes pas du jour</h2>' + (msg ? '<div class="small muted">' + esc(msg) + '</div>' : '') +
      '<div class="grid2 mt"><label class="f"><span>Pas</span><input type="number" inputmode="numeric" id="st-n" value="' + (L.n || '') + '"></label><label class="f"><span>Distance (km)</span><input type="number" inputmode="decimal" step="0.1" id="st-km" value="' + (L.km || '') + '"></label></div>' +
      '<label class="f"><span>…ou colle la ligne du raccourci</span><input type="text" id="st-line" placeholder="MS-PAS;2026-11-30;15:42;6420;4,8"></label>' +
      '<button class="btn block" data-a="steps-save">Enregistrer</button><button class="btn gray block" data-a="close">Annuler</button>');
  }
  function openStepsGuide() {
    const g = stepsState().goals;
    openSheet('<button class="icon-btn sheet-close" data-a="close">✕</button><h2>👟 Pas depuis Apple Santé</h2>' +
      (relayTopic() ? '<div class="alert-or"><span>✓</span><div><b>Synchro automatique active</b>Une fois le raccourci créé et l\'automatisation réglée, tes pas arrivent seuls dans l\'app.</div></div>' : '<div class="alert-or"><span>💡</span><div><b>Astuce : synchro automatique</b>Après avoir créé le raccourci, active-la (Réglages → Synchro automatique des pas) : plus rien à coller.<button class="btn sm mt" data-a="relay-on">Activer maintenant</button></div></div>') +
      '<div class="small muted">Une app web ne peut pas lire Apple Santé : l\'app <b>Raccourcis</b> d\'iOS fait le pont. À créer une fois (3 min), il s\'appelle exactement <b>' + esc(SHORTCUT_NAME) + '</b>.</div>' +
      '<div class="sec-title"><b>Créer le raccourci</b></div><ol class="guide-steps">' +
      '<li>Raccourcis → <b>＋</b> → renomme-le <b>' + esc(SHORTCUT_NAME) + '</b> (tiret long « – », ou change le nom plus bas).</li>' +
      '<li><b>Rechercher des échantillons de santé</b> : Type = <b>Nombre de pas</b>, filtre <b>Date de début</b> = <b>Aujourd\'hui</b> → <b>Calculer les statistiques</b> : <b>Somme</b> → <b>Définir une variable</b> <b>Pas</b>.</li>' +
      '<li>Pareil avec Type = <b>Distance (marche et course)</b> → Somme → variable <b>Km</b>.</li>' +
      '<li>Pareil pour <b>hier</b> (filtre Date de début = <b>Hier</b>) : variables <b>PasHier</b> et <b>KmHier</b>. Ainsi la journée d\'hier est toujours complète, même si un passage a échoué.</li>' +
      '<li><b>Date actuelle</b> → <b>Formater la date</b> personnalisé <code>yyyy-MM-dd;HH:mm</code> ; puis <b>Ajuster la date</b> −1 jour → format <code>yyyy-MM-dd</code> (variable <b>Hier</b>).</li>' +
      '<li><b>Texte</b> sur 2 lignes : <code>MS-PAS;</code>[Date formatée]<code>;</code>[Pas]<code>;</code>[Km] puis <code>MS-PAS;</code>[Hier]<code>;23:59;</code>[PasHier]<code>;</code>[KmHier]</li>' +
      '<li><b>Exécuter le script</b> (action de l\'app <b>Scriptable</b>) : Script = <b>' + esc(SCRIPT_NAME) + '</b>, Paramètre = le <b>Texte</b>, <b>Exécuter dans l\'app : désactivé</b>. Le script écrit tes pas et l\'historique (iCloud Drive › Scriptable › ma-seche-pas-historique.json) pour le widget.</li>' +
      '<li><b>Si</b> <b>Entrée du raccourci</b> · <b>a une valeur</b> → <b>Copier dans le presse-papiers</b> (le Texte). Les automatisations n\'y touchent donc jamais.</li></ol>' +
      '<div class="sec-title"><b>100 % automatique, même verrouillé</b></div><ol class="guide-steps">' +
      '<li>Raccourcis → <b>Automatisation</b> → <b>＋</b> → <b>Heure de la journée</b> (ex. 08:00, Tous les jours) → <b>Exécuter immédiatement</b> et coupe <b>Me notifier lors de l\'exécution</b> → <b>Exécuter le raccourci</b> : ' + esc(SHORTCUT_NAME) + '.</li>' +
      '<li>Répète toutes les 2 h (10:00, 12:00, 14:00, 16:00, 18:00, 20:00, 22:00) et une dernière à <b>23:55</b> pour figer la journée.</li>' +
      '<li>À minuit, le compteur du jour repart à 0 ; la veille est archivée dans l\'historique (📈).</li>' +
      '<li>Limite iOS : quand l\'iPhone est verrouillé, iOS peut refuser l\'accès aux données Santé (elles sont chiffrées). Le passage échoue alors en silence, le suivant rattrape ; la ligne « hier » complète la veille au 1er passage du lendemain.</li></ol>' +
      '<div class="sec-title"><b>Dans l\'app</b></div><div class="small">Touche <b>↻ Pas</b> : le raccourci s\'exécute et copie tes pas, reviens dans Ma sèche (en haut à gauche « ◀ ») et touche <b>Coller</b>. Pour tout l\'historique d\'un coup : 📈 → <b>Importer l\'historique</b>.</div>' +
      '<label class="f mt"><span>Nom du raccourci</span><input type="text" id="st-sc" value="' + esc(stepsState().scName || SHORTCUT_NAME) + '"></label>' +
      '<div class="sec-title"><b>Objectifs de pas</b></div><div class="grid2">' + [['repos', 'Repos'], ['muscu', 'Muscu'], ['marche', 'Grosse marche'], ['marche2', 'Marche modérée']].map(t => '<label class="f"><span>' + TYPE_ICON[t[0]] + ' ' + t[1] + '</span><input type="number" inputmode="numeric" step="500" id="sg-' + t[0] + '" value="' + g[t[0]] + '"></label>').join('') + '</div>' +
      '<button class="btn block" data-a="steps-goals">Enregistrer</button>', 'stepsguide');
  }

  /* =====================================================================
   * V4.0 — ACTIVITÉ : enregistrement GPS, import GPX, historique, carte
   * ===================================================================== */
  let MAP = null;
  const REC = { watch: null, on: false, paused: false, pts: [], start: 0, pausedMs: 0, pauseAt: 0, me: null, acc: null, gaps: 0, hiddenAt: 0, lastSave: 0, sum: null, sumAt: 0, err: null };
  const REC_KEY = 'seche.rec';
  function isDark() { const t = state.ui.theme; return t === 'dark' || (t !== 'light' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); }
  function tracks() { return state.tracks = state.tracks || []; }
  function fmtDur(sec) { if (sec == null) return '—'; sec = Math.round(sec); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return h ? h + ' h ' + String(m).padStart(2, '0') : m + ':' + String(s).padStart(2, '0'); }
  function fmtPace(spk) { if (!spk || !isFinite(spk)) return '—'; const m = Math.floor(spk / 60), s = Math.round(spk % 60); return (s === 60 ? (m + 1) + ':00' : m + ':' + String(s).padStart(2, '0')) + ' /km'; }
  function fmtKm(m) { return fmtN((m || 0) / 1000, (m || 0) < 10000 ? 2 : 1) + ' km'; }
  function recElapsed() { if (!REC.start) return 0; const now = Date.now(); return (now - REC.start - REC.pausedMs - (REC.paused ? now - REC.pauseAt : 0)) / 1000; }
  function recPersist(force) {
    const now = Date.now(); if (!force && now - REC.lastSave < 15000) return; REC.lastSave = now;
    try { localStorage.setItem(REC_KEY, JSON.stringify({ start: REC.start, pausedMs: REC.pausedMs, gaps: REC.gaps, pts: REC.pts })); } catch (e) { /* plein */ }
  }
  function recStart() {
    if (!navigator.geolocation) { toast('GPS indisponible sur cet appareil.'); return; }
    if (REC.on) { openOverlay({ type: 'map', mode: 'rec' }); return; }
    const guide = REC.guide; Object.assign(REC, { on: true, paused: false, pts: [], start: Date.now(), pausedMs: 0, gaps: 0, err: null, me: null, sum: null, hiddenAt: 0, guide: guide || null });
    REC.watch = navigator.geolocation.watchPosition(recPos, recErr, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
    KeepAwake.on().then(() => mapPanel());
    recPersist(true);
    openOverlay({ type: 'map', mode: 'rec' });
  }
  function recPos(p) {
    const c = p.coords; REC.me = { lat: c.latitude, lon: c.longitude, acc: c.accuracy }; REC.acc = c.accuracy; REC.err = null;
    if (REC.on && !REC.paused && c.accuracy <= 40) {
      const pt = [c.latitude, c.longitude, c.altitude != null ? c.altitude : null, p.timestamp || Date.now()];
      const last = REC.pts[REC.pts.length - 1]; let ok = true;
      if (last) { const d = Track.dist(last, pt); const dt = (pt[3] - last[3]) / 1000; if (dt <= 0 || d / dt > 12 || (d < 4 && dt < 15)) ok = false; }
      if (ok) { REC.pts.push(pt); recPersist(); }
    }
    mapLive();
  }
  function recErr(e) { REC.err = e && e.code === 1 ? 'Accès à la position refusé : Réglages iPhone → Confidentialité → Service de localisation → Safari / Sites web → « Lorsque l\'app est active ».' : 'Signal GPS faible : reste à découvert quelques secondes.'; mapPanel(); }
  function recStopWatch() { if (REC.watch != null && navigator.geolocation) navigator.geolocation.clearWatch(REC.watch); REC.watch = null; }
  async function recFinish() {
    const pts = REC.pts.slice(); recStopWatch(); REC.on = false; KeepAwake.off();
    try { localStorage.removeItem(REC_KEY); } catch (e) { }
    if (pts.length < 2) { REC.pts = []; closeOverlay(); toast('Trace trop courte : rien n\'a été enregistré.'); return; }
    const meta = await saveTrack(pts, null, 'gps', { gaps: REC.gaps });
    REC.pts = []; REC.guide = null; openOverlay({ type: 'map', mode: 'track', id: meta.id });
    toast('Trajet enregistré ✓ ' + fmtKm(meta.dist));
  }
  function recCancel() { recStopWatch(); REC.on = false; REC.pts = []; REC.guide = null; KeepAwake.off(); try { localStorage.removeItem(REC_KEY); } catch (e) { } closeOverlay(); toast('Enregistrement supprimé'); }
  function recPending() { try { const r = JSON.parse(localStorage.getItem(REC_KEY) || 'null'); return r && Array.isArray(r.pts) && !REC.on ? r : null; } catch (e) { return null; } }
  function recBanner() {
    if (REC.on) return '<div class="banner info"><span style="font-size:22px">🔴</span><div class="grow"><b>Enregistrement GPS en cours</b><span class="small">' + fmtKm(REC.sum ? REC.sum.dist : 0) + ' · garde l\'écran allumé</span></div><button class="btn sm" data-a="rec-open">Voir</button></div>';
    const p = recPending(); if (!p) return '';
    return '<div class="banner warn"><span style="font-size:22px">⚠️</span><div class="grow"><b>Enregistrement interrompu</b><span class="small">' + p.pts.length + ' points (app fermée ou rechargée)</span></div><button class="btn sm" data-a="rec-recover">Garder</button><button class="btn sm gray" data-a="rec-drop">Suppr.</button></div>';
  }
  function trackName(start, dist) {
    const d = new Date(start || Date.now()); const hr = d.getHours();
    const moment = hr < 11 ? 'du matin' : hr < 14 ? 'du midi' : hr < 18 ? 'de l\'après-midi' : 'du soir';
    return (dist >= 12000 ? 'Grosse marche ' : 'Marche ') + moment;
  }
  async function saveTrack(rawPts, name, src, extra) {
    const pts = Track.round(Track.simplify(rawPts, src === 'gps' ? 2 : 1.5));
    const s = Track.summary(pts, state.profile.weightKg || 60);
    const start = s.start || Date.now();
    const step = Math.max(1, Math.ceil(pts.length / 80)); const th = [];
    for (let i = 0; i < pts.length; i += step) th.push([Math.round(pts[i][0] * 1e5) / 1e5, Math.round(pts[i][1] * 1e5) / 1e5]);
    th.push([Math.round(pts[pts.length - 1][0] * 1e5) / 1e5, Math.round(pts[pts.length - 1][1] * 1e5) / 1e5]);
    const meta = Object.assign({ id: 't' + Date.now().toString(36), name: name || trackName(start, s.dist), date: fmtISO(new Date(start)), src, created: new Date().toISOString(), th, timed: !!s.start }, s, extra || {});
    await TrackDB.put(meta.id, pts);
    tracks().push(meta); state.tracks.sort((a, b) => (b.start || 0) - (a.start || 0) || (b.created > a.created ? 1 : -1));
    save(); render();
    return meta;
  }
  async function importGPXFile(file) {
    try {
      const txt = await file.text(); const r = Track.parseGPX(txt);
      if (r.pts.length < 2) { toast('Aucune trace trouvée dans ce fichier.'); return; }
      const meta = await saveTrack(r.pts, r.name || file.name.replace(/\.gpx$/i, ''), 'gpx');
      openOverlay({ type: 'map', mode: 'track', id: meta.id });
      toast('Trace importée ✓ ' + fmtKm(meta.dist) + (meta.timed ? '' : ' (sans horaires : pas d\'allure)'));
    } catch (e) { toast('Fichier illisible (GPX attendu).'); }
  }
  async function exportGPX(id) {
    const m = tracks().find(t => t.id === id); const pts = await TrackDB.get(id); if (!m || !pts) return;
    const name = (m.name || 'trace').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') + '-' + m.date + '.gpx';
    const file = new File([Track.toGPX(m.name, pts)], name, { type: 'application/gpx+xml' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: m.name }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }
  function actStats() {
    const T = tracks(); const now = Date.now(); const mStart = todayISO().slice(0, 7);
    const wk = T.filter(t => t.start ? now - t.start < 7 * 864e5 : daysBetween(t.date, todayISO()) < 7);
    const mo = T.filter(t => t.date.slice(0, 7) === mStart);
    const sum = a => a.reduce((s, t) => s + (t.dist || 0), 0);
    const paced = T.filter(t => t.pace && t.dist >= 1000);
    const best = paced.length ? paced.reduce((a, b) => (a.pace < b.pace ? a : b)) : null;
    const longest = T.length ? T.reduce((a, b) => (a.dist > b.dist ? a : b)) : null;
    return { week: sum(wk), weekN: wk.length, month: sum(mo), monthN: mo.length, total: sum(T), n: T.length, best, longest, kcalWeek: wk.reduce((s, t) => s + ((t.kcal && t.kcal.net) || 0), 0) };
  }
  function thumbOf(t) { return t.th && t.th.length > 1 ? Track.thumbSVG(t.th.map(p => [p[0], p[1], null, null]), 64, 52) : '<span style="font-size:24px">🚶</span>'; }
  function viewActivity() {
    const S = actStats(); const T = tracks();
    let h = recBanner();
    h += '<div class="statsb"><div class="kicker" style="color:var(--lime)">7 derniers jours</div><div class="row" style="align-items:flex-end"><div class="grow"><div class="hero-k" style="color:#fff">' + fmtKm(S.week) + '</div><div class="small" style="color:rgba(255,255,255,.65)">' + S.weekN + ' trajet' + (S.weekN > 1 ? 's' : '') + ' · ≈ ' + fmtInt(S.kcalWeek) + ' kcal nettes</div></div></div>' +
      '<div class="act3"><div><b>' + fmtKm(S.month) + '</b><span>ce mois (' + S.monthN + ')</span></div><div><b>' + fmtKm(S.total) + '</b><span>au total (' + S.n + ')</span></div><div><b>' + (S.best ? fmtPace(S.best.pace).replace(' /km', '') : '—') + '</b><span>meilleure allure</span></div></div></div>';
    h += '<div class="row"><button class="btn orange grow" data-a="rec-start">● Enregistrer</button><label class="btn gray grow" style="position:relative">⇪ Importer .gpx<input type="file" data-c="gpx" style="position:absolute;inset:0;opacity:0"></label></div>';
    h += '<button class="btn block" data-a="loop-open">🔁 Générer une boucle de marche</button>';
    if (T.length) h += '<button class="btn tint block" data-a="map-all">🗺 Carte de tous mes trajets</button>';
    h += '<button class="card slim-row" style="width:100%;text-align:left;font:inherit;color:inherit" data-a="steps-hist"><span style="font-size:24px">👟</span><div class="grow"><div class="t">Historique des pas</div><div class="s">7 et 30 jours, moyenne, km, kcal, objectifs atteints</div></div><span class="arrow-btn">↗</span></button>';
    h += '<details class="more card"><summary>GPS écran verrouillé : comment avoir tes vraies grosses marches</summary><div class="small" style="line-height:1.5">iOS met l\'app en pause dès que l\'écran se verrouille : l\'enregistrement direct ici marche <b>écran allumé</b> (l\'app le garde allumé). Pour 15–20 km poche, enregistre avec <b>Forme</b> (Apple Watch), <b>Strava</b>, <b>Komoot</b> ou <b>WorkOutDoors</b>, puis exporte le <b>.gpx</b> (Strava : ⋯ → Exporter GPX ; Komoot : ⋯ → Télécharger GPX ; Forme : via une app comme « HealthFit » ou « RunGap ») → « Enregistrer dans Fichiers » → ici <b>Importer .gpx</b>.</div></details>';
    if (!T.length) return h + '<div class="card center"><div style="font-size:40px">🗺️</div><b>Aucun trajet pour l\'instant</b><div class="small muted">Enregistre une marche ou importe un fichier .gpx.</div></div>';
    let cur = '';
    T.forEach(t => {
      const mo = t.date.slice(0, 7);
      if (mo !== cur) { cur = mo; const md = parseDate(t.date + ''); h += '<div class="sec-title"><b>' + md.toLocaleDateString('fr-BE', { month: 'long', year: 'numeric' }) + '</b><span>' + fmtKm(T.filter(x => x.date.slice(0, 7) === mo).reduce((s, x) => s + x.dist, 0)) + '</span></div>'; }
      h += '<button class="card trk" data-a="trk-open" data-id="' + t.id + '"><span class="tth">' + thumbOf(t) + '</span><div class="grow" style="text-align:left"><div class="t">' + esc(t.name) + '</div><div class="s">' + esc(fmtDayDate(t.date)) + (t.start ? ' · ' + new Date(t.start).toLocaleTimeString('fr-BE', { hour: '2-digit', minute: '2-digit' }) : '') + ' · ' + (t.src === 'gpx' ? 'GPX' : 'GPS') + '</div>' +
        '<div class="trk-k"><b>' + fmtKm(t.dist) + '</b><span>' + fmtDur(t.moving || t.total) + '</span><span>' + fmtPace(t.pace) + '</span>' + (t.gain != null ? '<span>↗ ' + t.gain + ' m</span>' : '') + '</div></div><span class="arrow-btn">↗</span></button>';
    });
    return h;
  }
  /* V4.2 : fenêtre de navigation en 3 zones qui ne se chevauchent jamais :
   * barre du haut (gros bouton Quitter / Terminer) · carte · panneau d'infos en bas */
  function mapOverlayHTML(ov) {
    const rec = ov && ov.mode === 'rec';
    return '<div class="full mapfull nav42">' +
      '<div class="nav-bar">' + (rec ? '<button class="nav-quit stop" data-a="rec-finish">■ Terminer</button><button class="nav-min" data-a="ov-close" aria-label="Réduire (l\'enregistrement continue)">⌄</button>'
        : '<button class="nav-quit" data-a="ov-close">✕ Quitter</button>') +
      '<div class="map-ttl" id="map-ttl"></div></div>' +
      '<div class="nav-map"><div class="map-wrap" id="map-wrap"></div>' +
      '<div class="map-zoom"><button data-a="map-center" aria-label="Recentrer">◎</button><button data-a="map-zoom" data-d="1" aria-label="Zoomer">＋</button><button data-a="map-zoom" data-d="-1" aria-label="Dézoomer">−</button></div></div>' +
      '<div class="map-panel" id="map-panel"></div></div>';
  }
  async function mountMap(ov) {
    const root = $('#overlay'); if (MAP) { MAP.destroy(); MAP = null; }
    root.innerHTML = mapOverlayHTML(ov);
    const last = tracks()[0]; const c = REC.me || (last && last.bbox ? { lat: (last.bbox[0] + last.bbox[2]) / 2, lon: (last.bbox[1] + last.bbox[3]) / 2 } : null);
    const LS = ov.mode === 'loop' ? loopState() : null;
    const c0 = LS && LS.start ? { lat: LS.start[0], lon: LS.start[1] } : c;
    const m = await createMap($('#map-wrap'), { dark: isDark(), lat: c0 ? c0.lat : 50.85, lon: c0 ? c0.lon : 4.35, zoom: c0 ? 14 : 8 });
    if (!state.ui._overlay || state.ui._overlay !== ov || !$('#map-wrap')) { m.destroy(); return; }
    MAP = m;
    if (MAP.fallback) { const w = $('#map-wrap'); if (w && !w.querySelector('.map-note')) { const d = document.createElement('div'); d.className = 'map-note'; d.textContent = 'Carte simplifiée (Leaflet non chargé : hors ligne ?)'; w.appendChild(d); } }
    if (ov.mode === 'loop') { MAP.onClick = (lat, lon) => { const L = loopState(); L.start = [lat, lon]; L.res = []; L.msg = ''; loopDraw(false); mapPanel(); }; loopDraw(true); }
    if (ov.mode === 'rec') { MAP.follow = true; mapLive(); }
    else if (ov.mode === 'track') {
      const m = tracks().find(t => t.id === ov.id); const pts = await TrackDB.get(ov.id);
      if (!MAP || !m) return;
      ov._pts = pts || [];
      MAP.lines = [{ pts: ov._pts, color: '#f26419', width: 5 }];
      if (ov._pts.length) MAP.markers = [{ lat: ov._pts[0][0], lon: ov._pts[0][1], color: '#2f8a3a', r: 8 }, { lat: ov._pts[ov._pts.length - 1][0], lon: ov._pts[ov._pts.length - 1][1], color: '#141414', r: 8 }];
      setTimeout(() => { if (MAP) MAP.fit(m.bbox, 40); }, 30);
    } else if (ov.mode === 'all') {
      const lines = []; let bb = null;
      for (const t of tracks()) { const pts = await TrackDB.get(t.id); if (!pts) continue; lines.push({ pts, color: '#f26419', width: 4, alpha: 0.75 }); if (t.bbox) bb = bb ? [Math.min(bb[0], t.bbox[0]), Math.min(bb[1], t.bbox[1]), Math.max(bb[2], t.bbox[2]), Math.max(bb[3], t.bbox[3])] : t.bbox.slice(); }
      if (!MAP) return; MAP.lines = lines; setTimeout(() => { if (MAP) MAP.fit(bb, 40); }, 30);
    }
    mapPanel(); MAP.draw();
  }
  function mapLive() {
    const ov = state.ui._overlay; if (!MAP || !ov || ov.type !== 'map' || ov.mode !== 'rec') return;
    MAP.lines = (REC.guide && REC.guide.length > 1 ? [{ pts: REC.guide, color: '#0a84ff', width: 6, alpha: 0.75 }] : []).concat([{ pts: REC.pts, color: '#f26419', width: 6 }]);
    MAP.markers = REC.pts.length ? [{ lat: REC.pts[0][0], lon: REC.pts[0][1], color: '#2f8a3a', r: 7 }] : [];
    MAP.me = REC.me;
    if (MAP.follow && REC.me) MAP.setView(REC.me.lat, REC.me.lon, Math.max(MAP.zoom, 15)); else MAP.draw();
    const now = Date.now(); if (!REC.sum || now - REC.sumAt > 4000) { REC.sum = REC.pts.length > 1 ? Track.summary(REC.pts, state.profile.weightKg || 60) : null; REC.sumAt = now; }
    mapPanel();
  }
  function mapPanel() {
    const ov = state.ui._overlay; const P = $('#map-panel'), T = $('#map-ttl'); if (!P || !ov || ov.type !== 'map') return;
    if (ov.mode === 'rec') {
      const s = REC.sum; const el = recElapsed(); const dist = s ? s.dist : 0;
      const pace = dist > 50 ? el / (dist / 1000) : null;
      T.innerHTML = '<b>' + (REC.paused ? '⏸ En pause' : '🔴 Enregistrement') + '</b><span>' + (KeepAwake.mode ? '● écran maintenu allumé' : 'ne verrouille pas l\'écran') + (REC.acc ? ' · GPS ±' + Math.round(REC.acc) + ' m' : '') + '</span>';
      P.innerHTML = (REC.err ? '<div class="alert-or"><span>📡</span><div>' + esc(REC.err) + '</div></div>' : '') +
        (!REC.me && !REC.err ? '<div class="small muted center">Recherche du signal GPS…</div>' : '') +
        '<div class="live4"><div><b id="rec-time">' + fmtDur(el) + '</b><span>durée</span></div><div><b>' + fmtKm(dist) + '</b><span>distance</span></div><div><b>' + fmtPace(pace).replace(' /km', '') + '</b><span>min/km</span></div><div><b>' + (pace ? fmtN(3600 / pace, 1) : '—') + '</b><span>km/h</span></div></div>' +
        '<div class="live4 sm"><div><b>' + (s && s.gain != null ? '↗ ' + s.gain + ' m' : '—') + '</b><span>dénivelé +</span></div><div><b>' + (s && s.kcal.net ? '≈ ' + s.kcal.net : '—') + '</b><span>kcal nettes</span></div><div><b>' + REC.pts.length + '</b><span>points</span></div><div><b>' + (REC.gaps || 0) + '</b><span>coupures</span></div></div>' +
        '<div class="row mt"><button class="btn gray grow" data-a="rec-pause">' + (REC.paused ? '▶ Reprendre' : '⏸ Pause') + '</button><button class="btn orange grow" data-a="rec-finish">■ Terminer</button></div><button class="link-btn mt" data-a="rec-cancel">Supprimer cet enregistrement</button><div class="xs muted mt">⌄ en haut : réduire la carte, l\'enregistrement continue.</div>';
    } else if (ov.mode === 'track') {
      const m = tracks().find(t => t.id === ov.id); if (!m) return;
      const pts = ov._pts || [];
      T.innerHTML = '<b>' + esc(m.name) + '</b><span>' + esc(fmtDayDate(m.date)) + (m.start ? ' · ' + new Date(m.start).toLocaleTimeString('fr-BE', { hour: '2-digit', minute: '2-digit' }) : '') + ' · ' + (m.src === 'gpx' ? 'import GPX' : 'GPS') + '</span>';
      const sp = pts.length && m.timed ? Track.splits(pts, Track.cumul(pts)) : [];
      const L = state.log[m.date] || {}; const st = stepsState().log[m.date]; const dt = dayTypeFor(m.date);
      P.innerHTML = '<div class="live4"><div><b>' + fmtKm(m.dist) + '</b><span>distance</span></div><div><b>' + fmtDur(m.moving || m.total) + '</b><span>' + (m.moving && m.total && m.total - m.moving > 120 ? 'en mouvement' : 'durée') + '</span></div><div><b>' + fmtPace(m.pace).replace(' /km', '') + '</b><span>min/km</span></div><div><b>' + (m.pace ? fmtN(3600 / m.pace, 1) : '—') + '</b><span>km/h</span></div></div>' +
        '<div class="live4 sm"><div><b>' + (m.gain != null ? '↗ ' + m.gain + ' m' : '—') + '</b><span>D+</span></div><div><b>' + (m.loss != null ? '↘ ' + m.loss + ' m' : '—') + '</b><span>D−</span></div><div><b>' + (m.kcal && m.kcal.net ? '≈ ' + m.kcal.net : '—') + '</b><span>kcal nettes</span></div><div><b>' + (m.kcal && m.kcal.gross ? m.kcal.gross : '—') + '</b><span>kcal brutes</span></div></div>' +
        (m.total && m.moving && m.total - m.moving > 120 ? '<div class="xs muted">Durée totale ' + fmtDur(m.total) + ' (pauses comprises)' + (m.gaps ? ' · ' + m.gaps + ' coupure(s) écran verrouillé' : '') + '</div>' : '') +
        '<div class="row mt"><button class="btn sm grow" data-a="trk-gpx" data-id="' + m.id + '">⇪ Exporter .gpx</button><button class="btn sm gray" data-a="trk-rename" data-id="' + m.id + '">✎</button><button class="btn sm gray" data-a="trk-del" data-id="' + m.id + '">🗑</button></div>' +
        (pts.length ? '<div class="sec-title"><b>Profil d\'altitude</b>' + (m.eleMax != null ? '<span>' + Math.round(m.eleMin) + '–' + Math.round(m.eleMax) + ' m</span>' : '') + '</div>' + (Track.profileSVG(pts, 340, 120) || '<div class="small muted">Pas d\'altitude dans cette trace.</div>') : '') +
        (sp.length ? '<div class="sec-title"><b>Temps de passage</b><span>au km</span></div><table class="nut splits"><tr><th>km</th><th>temps</th><th>allure</th><th>dénivelé</th></tr>' + sp.map(x => '<tr><td>' + (x.partial ? fmtN(x.km, 2) : x.km) + '</td><td>' + fmtDur(x.sec) + '</td><td>' + fmtPace(x.partial ? x.sec / (x.km % 1 || 1) : x.sec) + '</td><td>' + (x.dEle != null ? (x.dEle >= 0 ? '+' : '') + Math.round(x.dEle) + ' m' : '—') + '</td></tr>').join('') + '</table>' : (m.timed ? '' : '<div class="xs muted mt">Fichier sans horaires : distance et dénivelé seulement.</div>')) +
        '<div class="sec-title"><b>Ma journée du ' + esc(fmtDayDate(m.date)) + '</b></div><div class="card" style="margin-top:0"><div class="small">' + TYPE_ICON[dt] + ' ' + TYPE_NAME[dt] + (L.w ? ' · ' + fmtN(L.w, 1) + ' kg' : '') + (st ? ' · 👟 ' + fmtInt(st.n) + ' pas' : '') + (L.energy ? ' · énergie ' + L.energy + '/5' : '') + '</div>' +
        (m.dist >= 12000 && dt !== 'marche' && daysBetween(state.week.start, m.date) >= 0 && daysBetween(state.week.start, m.date) < 7 ? '<button class="btn sm mt" data-a="dtype-date" data-date="' + m.date + '" data-t="marche">Passer ce jour en « Grosse marche »</button>' : '') + '</div>';
    } else if (ov.mode === 'loop') {
      T.innerHTML = '<b>🔁 Boucle de marche</b><span>autour de ' + (loopState().start ? 'ton départ' : 'ta position') + ' · ' + loopState().dist + ' km</span>';
      P.innerHTML = loopPanelHTML();
    } else if (ov.mode === 'all') {
      const S = actStats();
      T.innerHTML = '<b>Tous mes trajets</b><span>' + S.n + ' trajets · ' + fmtKm(S.total) + '</span>';
      P.innerHTML = '<div class="live4"><div><b>' + fmtKm(S.week) + '</b><span>7 jours</span></div><div><b>' + fmtKm(S.month) + '</b><span>ce mois</span></div><div><b>' + fmtKm(S.total) + '</b><span>total</span></div><div><b>' + (S.longest ? fmtKm(S.longest.dist) : '—') + '</b><span>le plus long</span></div></div>' +
        '<div class="small muted mt">Touche « ✕ Quitter » en haut pour revenir à la liste.</div>';
    }
  }

  /* =====================================================================
   * V4.0 — SCANNER INTELLIGENT : Mes aliments, analyse, journal rapide
   * ===================================================================== */
  /* Additifs : niveau de risque INDICATIF (0 sans risque connu · 1 limité · 2 modéré · 3 à éviter),
   * d'après les réévaluations EFSA, le CIRC et les études publiées. Ce n'est pas l'algorithme de Yuka. */
  const ADDITIVES = {
    e100: ['Curcumine', 0], e101: ['Riboflavine', 0], e102: ['Tartrazine', 2], e104: ['Jaune de quinoléine', 2], e110: ['Jaune orangé S', 2], e120: ['Carmin', 1], e122: ['Azorubine', 2], e124: ['Ponceau 4R', 2], e129: ['Rouge allura', 2], e131: ['Bleu patenté V', 1], e133: ['Bleu brillant', 1], e140: ['Chlorophylles', 0], e141: ['Complexes cuivriques de chlorophylles', 0],
    e150a: ['Caramel ordinaire', 0], e150b: ['Caramel de sulfite caustique', 1], e150c: ['Caramel ammoniacal', 2], e150d: ['Caramel au sulfite d\'ammonium', 2], e153: ['Charbon végétal', 1], e160a: ['Caroténoïdes', 0], e160b: ['Rocou', 1], e160c: ['Extrait de paprika', 0], e162: ['Rouge de betterave', 0], e163: ['Anthocyanes', 0], e170: ['Carbonate de calcium', 0], e171: ['Dioxyde de titane (interdit dans l\'UE depuis 2022)', 3], e172: ['Oxydes de fer', 0],
    e200: ['Acide sorbique', 1], e202: ['Sorbate de potassium', 1], e210: ['Acide benzoïque', 2], e211: ['Benzoate de sodium', 2], e212: ['Benzoate de potassium', 2], e220: ['Dioxyde de soufre', 2], e221: ['Sulfite de sodium', 2], e223: ['Disulfite de sodium', 2], e224: ['Disulfite de potassium', 2], e228: ['Bisulfite de potassium', 2], e234: ['Nisine', 1],
    e249: ['Nitrite de potassium', 3], e250: ['Nitrite de sodium', 3], e251: ['Nitrate de sodium', 3], e252: ['Nitrate de potassium', 3], e260: ['Acide acétique', 0], e262: ['Acétates de sodium', 0], e270: ['Acide lactique', 0], e281: ['Propionate de sodium', 1], e282: ['Propionate de calcium', 1], e290: ['Dioxyde de carbone', 0], e296: ['Acide malique', 0],
    e300: ['Acide ascorbique (vit. C)', 0], e301: ['Ascorbate de sodium', 0], e306: ['Tocophérols (vit. E)', 0], e307: ['Alpha-tocophérol', 0], e310: ['Gallate de propyle', 2], e316: ['Érythorbate de sodium', 0], e319: ['TBHQ', 2], e320: ['BHA', 3], e321: ['BHT', 2], e322: ['Lécithines', 0], e325: ['Lactate de sodium', 0], e330: ['Acide citrique', 0], e331: ['Citrates de sodium', 0], e332: ['Citrates de potassium', 0], e333: ['Citrates de calcium', 0], e334: ['Acide tartrique', 0],
    e338: ['Acide phosphorique', 2], e339: ['Phosphates de sodium', 2], e340: ['Phosphates de potassium', 2], e341: ['Phosphates de calcium', 1], e385: ['EDTA', 2], e392: ['Extraits de romarin', 0], e400: ['Acide alginique', 0], e401: ['Alginate de sodium', 0], e406: ['Agar-agar', 0], e407: ['Carraghénanes', 2], e407a: ['Algues Eucheuma transformées', 2], e410: ['Farine de caroube', 0], e412: ['Gomme guar', 0], e414: ['Gomme arabique', 0], e415: ['Gomme xanthane', 0], e418: ['Gomme gellane', 0],
    e420: ['Sorbitol', 1], e421: ['Mannitol', 1], e422: ['Glycérol', 0], e433: ['Polysorbate 80', 2], e440: ['Pectines', 0], e450: ['Diphosphates', 2], e451: ['Triphosphates', 2], e452: ['Polyphosphates', 2], e460: ['Cellulose', 0], e461: ['Méthylcellulose', 1], e464: ['Hydroxypropylméthylcellulose', 1], e466: ['Carboxyméthylcellulose', 2],
    e471: ['Mono- et diglycérides d\'acides gras', 1], e472e: ['Esters monoacétyltartriques', 1], e476: ['Polyricinoléate de polyglycérol', 1], e481: ['Stéaroyl-2-lactylate de sodium', 1], e500: ['Carbonates de sodium', 0], e501: ['Carbonates de potassium', 0], e503: ['Carbonates d\'ammonium', 0], e504: ['Carbonates de magnésium', 0], e508: ['Chlorure de potassium', 0], e509: ['Chlorure de calcium', 0], e551: ['Dioxyde de silicium', 1], e570: ['Acides gras', 0], e575: ['Glucono-delta-lactone', 0],
    e620: ['Acide glutamique', 1], e621: ['Glutamate monosodique', 1], e627: ['Guanylate disodique', 1], e631: ['Inosinate disodique', 1], e635: ['Ribonucléotides disodiques', 1], e640: ['Glycine', 0], e901: ['Cire d\'abeille', 0], e903: ['Cire de carnauba', 0], e904: ['Shellac', 0], e920: ['L-cystéine', 0], e941: ['Azote', 0], e948: ['Oxygène', 0],
    e950: ['Acésulfame K', 2], e951: ['Aspartame', 2], e952: ['Cyclamates', 2], e954: ['Saccharine', 1], e955: ['Sucralose', 2], e960: ['Glycosides de stéviol', 0], e965: ['Maltitol', 1], e967: ['Xylitol', 1], e968: ['Érythritol', 1], e1100: ['Amylase', 0], e1400: ['Dextrine', 0], e1404: ['Amidon oxydé', 1], e1412: ['Phosphate de diamidon', 1], e1414: ['Phosphate de diamidon acétylé', 1], e1420: ['Amidon acétylé', 1], e1422: ['Adipate de diamidon acétylé', 1], e1442: ['Phosphate de diamidon hydroxypropylé', 1], e1450: ['Octényle succinate d\'amidon', 1], e1520: ['Propylène glycol', 1]
  };
  const RISK = [['Sans risque connu', 'r0'], ['Risque limité', 'r1'], ['Risque modéré', 'r2'], ['À éviter', 'r3']];
  function additiveInfo(tag) {
    const k = String(tag).replace(/^\w+:/, '').toLowerCase();
    const a = ADDITIVES[k] || ADDITIVES[k.replace(/(\d+)[a-z]+$/, '$1')] || ADDITIVES[k.replace(/(\d+[a-z]?).*$/, '$1')];
    return { code: k.toUpperCase(), name: a ? a[0] : 'Additif', risk: a ? a[1] : null };
  }
  const FT = {
    boisson: { label: 'Boisson', icon: '🥤' }, soft: { label: 'Boisson / Soft', icon: '🥤' }, proteine: { label: 'Source de protéines', icon: '🍗' }, feculent: { label: 'Féculent', icon: '🍝' },
    legume: { label: 'Légume', icon: '🥦' }, fruit: { label: 'Fruit', icon: '🍎' }, laitier: { label: 'Laitage', icon: '🥛' }, gras: { label: 'Matière grasse', icon: '🫒' }, snack: { label: 'Snack / Extra', icon: '🍫' }
  };
  const normTxt = v => String(v || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  function isDrinkFood(f) {
    const cats = (f.cats || []).join(' ');
    return !!f.forceDrink || /en:beverages|en:drinks|en:sodas|en:waters|en:juices|en:soft-drinks|en:energy-drinks|en:iced-teas|en:carbonated-drinks/.test(cats) || /\d\s*(ml|cl|l)\b/i.test(f.quantity || '') && !/en:yogurts|en:cheeses|en:creams/.test(cats);
  }
  function foodType(f) {
    if (f.typeOverride && FT[f.typeOverride]) return f.typeOverride;
    const cats = (f.cats || []).join(' '); const name = normTxt(f.name); const n = f.nutri || {}; const kcal = n.kcal || 0;
    const pr = kcal ? (n.p || 0) * 4 / kcal : 0, cr = kcal ? (n.c || 0) * 4 / kcal : 0, fr = kcal ? (n.f || 0) * 9 / kcal : 0;
    const lacFree = /no-lactose|lactose-free/.test((f.labels || []).join(' ')) || /sans lactose|lactose free/.test(name);
    if (/en:dairies|en:yogurts|en:cheeses|en:fresh-cheeses|en:skyr|en:fromages-blancs|en:milks/.test(cats) || /\b(skyr|yaourt|fromage blanc|fromage frais|lait|kefir)\b/.test(name) || (lacFree && /en:plant-based/.test(cats) === false && /lait|yaourt|skyr|fromage/.test(name))) return 'laitier';
    if (isDrinkFood(f)) return (n.sugars || 0) > 2.5 || /en:sodas|en:soft-drinks|en:energy-drinks|en:iced-teas/.test(cats) ? 'soft' : 'boisson';
    if (/en:fats|en:vegetable-oils|en:olive-oils|en:butters|en:nut-butters|en:peanut-butters/.test(cats) || (kcal > 300 && fr > 0.7)) return 'gras';
    if (/en:snacks|en:sweet-snacks|en:biscuits|en:chocolates|en:confectioneries|en:chips|en:crisps|en:desserts|en:candies|en:cakes|en:salty-snacks|en:ice-creams|en:pastries/.test(cats) || ((n.sugars || 0) > 20 && pr < 0.25)) return 'snack';
    if (pr >= 0.3 || /en:meats|en:poultries|en:fishes|en:seafood|en:eggs|en:tofu|en:meat-analogues/.test(cats)) return 'proteine';
    if (/en:fruits|en:fresh-fruits|en:frozen-fruits|en:dried-fruits/.test(cats) && !/en:fruit-juices/.test(cats)) return 'fruit';
    if (/en:vegetables|en:frozen-vegetables|en:canned-vegetables|en:salads/.test(cats) && kcal < 120) return 'legume';
    if (cr >= 0.5 || /en:cereals-and-potatoes|en:pastas|en:rices|en:breads|en:breakfast-cereals|en:potatoes|en:legumes|en:cereals/.test(cats)) return 'feculent';
    return 'snack';
  }
  function foodsState() { state.foods = state.foods || {}; state.scanHist = state.scanHist || []; return state.foods; }
  function foodProduct(f) {
    const t = foodType(f); const n = f.nutri || {};
    const lacFree = /no-lactose|lactose-free/.test((f.labels || []).join(' ')) || /sans lactose|lactose free|lactosevrij/.test(normTxt(f.name));
    const pack = f.packG || f.prodQ || 100;
    const pr = { id: 'u-' + f.code, user: true, code: f.code, n: ((f.brand || '').split(',')[0].trim() + ' ' + (f.name || 'Produit ' + f.code)).trim(), r: 'mesaliments', u: f.quantity || (pack + (isDrinkFood(f) ? ' ml' : ' g')), pk: pack, pr: f.price != null ? f.price : 0, st: f.price != null ? 'u' : 'e', ns: f.ns ? String(f.ns).toUpperCase() : null, g: 'u-' + t, key: t === 'proteine' || t === 'laitier' ? 'p' : t === 'feculent' ? 'c' : 'w', m: [n.kcal || 0, n.p || 0, n.c || 0, n.f || 0], src: null, stock: t === 'feculent' || t === 'gras' };
    if (lacFree) pr.lac = 'sans';
    const al = f.alertRed; if (al) pr.excl = 'Alerte scanner : ' + al;
    if (isDrinkFood(f)) pr.unitMl = true;
    return pr;
  }
  function registerFoods(s) {
    const F = (s && s.foods) || {};
    Object.keys(F).forEach(code => { const f = F[code]; if (!f || !f.code) return; const p = foodProduct(f); registerProduct(p); if (typeof EXTRA !== 'undefined') EXTRA[p.id] = { nova: f.nova || null, x: [f.nutri && f.nutri.sugars, f.nutri && f.nutri.sat, f.nutri && f.nutri.fiber, f.nutri && f.nutri.salt], al: f.allergens || [] }; });
  }
  function redAlertOf(o) {
    const html = offDietAlert(o); const m = /Attention : ([^<]+)<\/b>/.exec(html); return m ? m[1].replace(/&#39;/g, '\'').replace(/&amp;/g, '&') : null;
  }
  function foodFromOff(off, prev) {
    const f = Object.assign({}, prev || {}, off, { code: off.code, src: 'off', updated: todayISO() });
    if (prev && prev.price != null) f.price = prev.price; if (prev && prev.packG) f.packG = prev.packG; if (prev && prev.typeOverride) f.typeOverride = prev.typeOverride;
    if (!f.packG && off.prodQ) f.packG = Math.round(off.prodQ);
    f.alertRed = redAlertOf(f);
    return f;
  }
  function rememberScan(code) { const H = (foodsState(), state.scanHist); const i = H.findIndex(x => x.code === code); if (i >= 0) H.splice(i, 1); H.unshift({ code, t: Date.now() }); H.length = Math.min(H.length, 40); }
  async function smartScan(code, purpose) {
    foodsState();
    const catId = Object.keys(state.off || {}).find(id => !/^u-/.test(id) && state.off[id] && state.off[id].code === code);
    const prev = state.foods[code];
    let off = null;
    try { off = await fetchOFF(code); } catch (e) { off = null; if (!prev && !catId) { toast('Pas de connexion : saisis le produit à la main.'); openFoodEdit({ code }); return; } }
    if (catId && !prev) { toast('C\'est un produit de ton catalogue ✓'); openProduct(catId); return; }
    if (!off && !prev) { openFoodEdit({ code }, 'Produit absent d\'Open Food Facts : complète-le à la main (l\'étiquette suffit).'); return; }
    const f = off ? foodFromOff(off, prev) : prev;
    state.foods[code] = f; registerFoods({ foods: { [code]: f } }); rememberScan(code); save();
    cacheImage(f.img); cacheImage(f.imgSmall);
    if (purpose === 'extra') openPortion(code); else openFood(code);
  }
  function level(v, lo, hi) { if (v == null) return ''; return v <= lo ? '<span class="lv l0">faible</span>' : v > hi ? '<span class="lv l2">élevé</span>' : '<span class="lv l1">modéré</span>'; }
  function addedSugarsTxt(f) {
    const n = f.nutri || {}; if (n.addedSugars != null) return fmtN(n.addedSugars, 1) + ' g';
    const ing = normTxt(f.ingredients);
    if (!ing) return 'inconnu';
    return /sucre|sirop|glucose|fructose|dextrose|saccharose|miel|maltodextrine/.test(ing) ? 'oui (dans les ingrédients)' : 'aucun dans les ingrédients';
  }
  function openFood(code) {
    const f = foodsState()[code]; if (!f) return;
    const t = foodType(f); const drink = isDrinkFood(f); const n = f.nutri || {}; const u = drink ? 'ml' : 'g'; const id = 'u-' + code;
    const im = PHOTO_URLS[id] ? PHOTO_URLS[id] : (f.img || f.imgSmall);
    let h = '<button class="icon-btn sheet-close" data-a="close">✕</button>';
    h += '<div class="ph" style="aspect-ratio:auto;height:190px">' + (im ? '<img src="' + esc(im) + '" alt="" onerror="this.remove()">' : '<span style="font-size:64px">' + FT[t].icon + '</span>') + '</div>';
    h += '<div class="row mt"><span class="chip on">' + FT[t].icon + ' ' + FT[t].label + '</span>' + (f.ns ? nsBadge(String(f.ns).toUpperCase()) : '') + (f.nova ? '<span class="pill">NOVA ' + f.nova + '</span>' : '') + '</div>';
    h += '<h2 class="mt">' + esc(f.name || 'Produit ' + code) + '</h2><div class="muted small">' + esc(f.brand || '') + (f.quantity ? ' · ' + esc(f.quantity) : '') + ' · ' + esc(code) + '</div>';
    h += offDietAlert(f);
    h += '<div class="row mt"><button class="btn orange grow" data-a="food-eat" data-code="' + code + '">' + (drink ? '🥤 Je le bois' : '🍽 Je le mange') + ' maintenant</button></div>' +
      '<div class="row mt"><button class="btn gray grow" data-a="food-integrate" data-code="' + code + '">🍳 Intégrer à mes repas</button><button class="btn gray" data-a="food-edit" data-code="' + code + '">✎</button></div>';
    // Nutrition
    const k = f.servingQ ? f.servingQ / 100 : null;
    const row = (lab, v, unit, lv) => '<tr><td>' + lab + '</td><td>' + (v == null ? '—' : fmtN(v, v < 10 ? 1 : 0) + unit) + '</td>' + (k ? '<td>' + (v == null ? '—' : fmtN(v * k, v * k < 10 ? 1 : 0) + unit) + '</td>' : '') + '<td>' + (lv || '') + '</td></tr>';
    h += '<div class="sec-title"><b>Analyse</b><span>' + (f.src === 'manuel' ? 'saisie manuelle' : 'Open Food Facts') + '</span></div><div class="card" style="margin-top:0"><table class="nut"><tr><th></th><th>100 ' + u + '</th>' + (k ? '<th>portion ' + Math.round(f.servingQ) + ' ' + u + '</th>' : '') + '<th></th></tr>' +
      row('Énergie', n.kcal, ' kcal') + row('Protéines', n.p, ' g') + row('Glucides', n.c, ' g') + row('dont sucres', n.sugars, ' g', drink ? level(n.sugars, 2.5, 11.25) : level(n.sugars, 5, 22.5)) +
      row('Lipides', n.f, ' g', drink ? '' : level(n.f, 3, 17.5)) + row('dont saturés', n.sat, ' g', drink ? level(n.sat, 0.75, 2.5) : level(n.sat, 1.5, 5)) + row('Fibres', n.fiber, ' g', n.fiber != null ? (n.fiber >= 6 ? '<span class="lv l0">riche</span>' : n.fiber >= 3 ? '<span class="lv l0">source</span>' : '') : '') + row('Sel', n.salt, ' g', drink ? level(n.salt, 0.3, 0.75) : level(n.salt, 0.3, 1.5)) +
      '</table><div class="xs muted mt">Sucres ajoutés : ' + esc(addedSugarsTxt(f)) + ' · repères faible / élevé de l\'étiquetage « feux tricolores » (FSA, Royaume-Uni).</div></div>';
    const adds = (f.additives || []).map(additiveInfo);
    h += '<div class="sec-title"><b>Additifs</b><span>' + adds.length + '</span></div><div class="card" style="margin-top:0">' + (adds.length ? adds.map(a => '<div class="add-row"><span class="rk ' + (a.risk != null ? RISK[a.risk][1] : 'rq') + '"></span><b>' + esc(a.code) + '</b><span class="grow">' + esc(a.name) + '</span><span class="xs muted">' + (a.risk != null ? RISK[a.risk][0] : 'non évalué ici') + '</span></div>').join('') + '<div class="xs muted mt">Niveaux indicatifs (EFSA, CIRC, études publiées) — pas l\'algorithme de Yuka.</div>' : '<div class="small">' + (f.src === 'manuel' ? 'Non renseignés.' : 'Aucun additif déclaré ✓') + '</div>') + '</div>';
    h += '<div class="sec-title"><b>Composition & origine</b></div><div class="card" style="margin-top:0"><table class="kv">' +
      '<tr><td>Ingrédients</td><td>' + (f.ingredients ? esc(f.ingredients) : '<span class="muted">non renseignés</span>') + '</td></tr>' +
      '<tr><td>Allergènes</td><td>' + esc((f.allergens || []).join(', ') || 'aucun déclaré') + ((f.traces || []).length ? '<br><span class="small">Traces : ' + esc(f.traces.map(x => ALLERGEN_FR[x] || x.replace(/^\w+:/, '')).join(', ')) + '</span>' : '') + '</td></tr>' +
      '<tr><td>Origine</td><td>' + esc(f.origins || '—') + '</td></tr><tr><td>Fabriqué à</td><td>' + esc(f.manuf || '—') + '</td></tr>' +
      (f.countries ? '<tr><td>Vendu en</td><td>' + esc(f.countries) + '</td></tr>' : '') +
      '<tr><td>Transformation</td><td>' + (f.nova ? 'NOVA ' + f.nova + ' · ' + esc(NOVA_TXT[f.nova] || '') : '—') + '</td></tr>' +
      '<tr><td>Prix</td><td>' + (f.price != null ? euro(f.price) + (f.packG ? ' · ' + f.packG + ' ' + u : '') : '<span class="muted">non saisi (✎)</span>') + '</td></tr></table>' +
      (f.src !== 'manuel' ? '<a class="link-btn" href="https://world.openfoodfacts.org/product/' + esc(code) + '" target="_blank" rel="noopener">Fiche Open Food Facts ↗</a>' : '') + '</div>';
    h += '<div class="row mt"><button class="btn gray grow" data-a="food-assoc" data-code="' + code + '">Associer à un produit du catalogue</button><button class="btn red" data-a="food-del" data-code="' + code + '">🗑</button></div>';
    openSheet(h, 'food:' + code);
  }
  function portionsFor(f) {
    const t = foodType(f); const P = [];
    if (f.servingQ) P.push([(f.serving || 'portion') + '', Math.round(f.servingQ)]);
    if (t === 'soft' || t === 'boisson') P.push(['Canette 33 cl', 330], ['Verre 25 cl', 250], ['Bouteille 50 cl', 500], ['Petit verre 15 cl', 150]);
    else if (t === 'laitier') P.push(['Petit pot 125 g', 125], ['Bol 200 g', 200], ['250 g', 250]);
    else if (t === 'fruit') P.push(['1 pièce ≈ 150 g', 150], ['100 g', 100]);
    else if (t === 'snack') { if (f.prodQ && f.prodQ <= 120) P.push(['1 paquet ' + Math.round(f.prodQ) + ' g', Math.round(f.prodQ)]); P.push(['30 g', 30], ['50 g', 50], ['100 g', 100]); }
    else P.push(['50 g', 50], ['100 g', 100], ['150 g', 150], ['200 g', 200]);
    if (f.prodQ && f.prodQ <= 600 && (t === 'soft' || t === 'boisson') && !P.some(p => p[1] === Math.round(f.prodQ))) P.unshift(['Bouteille entière ' + Math.round(f.prodQ) + ' ml', Math.round(f.prodQ)]);
    const seen = {}; return P.filter(p => p[1] > 0 && !seen[p[1]] && (seen[p[1]] = 1)).slice(0, 6);
  }
  function impactFor(f, g) {
    const n = f.nutri || {}; const k = g / 100; const date = todayISO();
    const tg = dayTargets(state, dayTypeFor(date)); const eaten = eatenMacros(date);
    const pd = planDayFor(date); const rec = dayRec(date);
    const planned = pd ? pd.meals.filter(m => !rec.eaten[m.slot]).reduce((s, m) => s + m.mac.kcal, 0) : 0;
    const kcal = (n.kcal || 0) * k; const left = tg.kcal - eaten.kcal - planned - kcal;
    const steps = Math.round(kcal / kcalPerStep() / 100) * 100;
    return { kcal, p: (n.p || 0) * k, c: (n.c || 0) * k, f: (n.f || 0) * k, sugars: n.sugars != null ? n.sugars * k : null, left, steps, planned };
  }
  function impactHTML(f, g) {
    const im = impactFor(f, g); const drink = isDrinkFood(f); const name = foodType(f) === 'soft' ? 'Ce soft' : drink ? 'Cette boisson' : 'Ce produit';
    return '<div class="impact"><b>' + name + ' : ' + fmtInt(im.kcal) + ' kcal' + (im.sugars != null ? ' et ' + fmtN(im.sugars, im.sugars < 10 ? 1 : 0) + ' g de sucres' : '') + '</b>' +
      '<div class="small">P ' + fmtN(im.p, 1) + ' g · G ' + fmtN(im.c, 1) + ' g · L ' + fmtN(im.f, 1) + ' g</div>' +
      '<div class="small mt">' + (im.left >= 0 ? 'Avec tes repas encore prévus, il te restera <b>' + fmtInt(im.left) + ' kcal</b> aujourd\'hui.' : 'Avec tes repas prévus, tu dépasses de <b>' + fmtInt(-im.left) + ' kcal</b> : je peux alléger tes féculents restants.') +
      (im.kcal > 30 ? ' Pour compenser : ≈ <b>' + fmtInt(im.steps) + ' pas</b> en plus.' : '') + '</div></div>';
  }
  function openPortion(code, g) {
    const f = foodsState()[code]; if (!f) return; const drink = isDrinkFood(f); const u = drink ? 'ml' : 'g';
    const P = portionsFor(f); g = g || (P[0] ? P[0][1] : 100); state.ui._portion = { code, g };
    const n = f.nutri || {}; const hyd = drink && (n.sugars == null || n.sugars <= 2.5) && !/en:alcoholic/.test((f.cats || []).join(' ')) && foodType(f) !== 'laitier';
    openSheet('<button class="icon-btn sheet-close" data-a="close">✕</button><h2>' + FT[foodType(f)].icon + ' ' + esc(f.name || 'Produit') + '</h2><div class="small muted">' + esc(f.brand || '') + ' · ' + (n.kcal != null ? fmtN(n.kcal, 0) + ' kcal / 100 ' + u : 'valeurs inconnues') + '</div>' + offDietAlert(f) +
      '<div class="chips mt">' + P.map(p => '<button class="chip ' + (p[1] === g ? 'on' : '') + '" data-a="portion-pick" data-g="' + p[1] + '">' + esc(p[0]) + '</button>').join('') + '</div>' +
      '<label class="f mt"><span>Quantité (' + u + ')</span><input type="number" inputmode="numeric" id="pg-in" value="' + g + '" data-c="portion-g"></label>' +
      '<div id="impact">' + impactHTML(f, g) + '</div>' +
      (hyd ? '<div class="alert-ok"><span>💧</span><div>Boisson peu sucrée : comptée aussi dans ton eau du jour.</div></div>' : '') +
      '<button class="btn orange block" data-a="portion-add">Ajouter à ma journée</button><button class="btn gray block" data-a="food-open" data-code="' + code + '">Voir l\'analyse complète</button>', 'portion');
  }
  function addPortion() {
    const P = state.ui._portion; if (!P) return; const f = state.foods[P.code]; const g = parseFloat($('#pg-in') && $('#pg-in').value) || P.g;
    const im = impactFor(f, g); const drink = isDrinkFood(f); const r = dayRec(todayISO()); const n = f.nutri || {};
    r.extras.push({ name: (f.name || 'Produit') + ' (' + Math.round(g) + (drink ? ' ml' : ' g') + ')', kcal: im.kcal, p: im.p, c: im.c, f: im.f, sugars: im.sugars, code: f.code, g });
    const hyd = drink && (n.sugars == null || n.sugars <= 2.5) && !/en:alcoholic/.test((f.cats || []).join(' ')) && foodType(f) !== 'laitier';
    if (hyd) r.water = Math.max(0, (r.water || 0) + Math.round(g));
    rememberScan(f.code); save(); render(); openExtra();
    toast('✓ ' + fmtInt(im.kcal) + ' kcal ajoutées' + (hyd ? ' · +' + Math.round(g) + ' ml d\'eau' : ''));
  }
  function openFoodEdit(f0, msg) {
    const f = Object.assign({ nutri: {} }, f0); const n = f.nutri || {};
    const num = (id, lab, v, step) => '<label class="f"><span>' + lab + '</span><input type="number" inputmode="decimal" step="' + (step || 0.1) + '" id="fe-' + id + '" value="' + (v == null ? '' : v) + '"></label>';
    openSheet('<h2>' + (f.name ? 'Modifier l\'aliment' : 'Nouvel aliment') + '</h2>' + (msg ? '<div class="small muted">' + esc(msg) + '</div>' : '') +
      '<label class="f"><span>Nom</span><input type="text" id="fe-name" value="' + esc(f.name || '') + '"></label><label class="f"><span>Marque</span><input type="text" id="fe-brand" value="' + esc(f.brand || '') + '"></label>' +
      '<label class="f"><span>Type</span><select id="fe-type"><option value="">Détection automatique</option>' + Object.keys(FT).map(k => '<option value="' + k + '" ' + (f.typeOverride === k ? 'selected' : '') + '>' + FT[k].icon + ' ' + FT[k].label + '</option>').join('') + '</select></label>' +
      '<div class="small b600 mt">Pour 100 g (ou 100 ml)</div><div class="grid3">' + num('kcal', 'kcal', n.kcal, 1) + num('p', 'Protéines', n.p) + num('c', 'Glucides', n.c) + num('sugars', 'dont sucres', n.sugars) + num('f', 'Lipides', n.f) + num('sat', 'dont saturés', n.sat) + num('fiber', 'Fibres', n.fiber) + num('salt', 'Sel', n.salt, 0.01) + '</div>' +
      '<div class="grid2">' + num('pack', 'Format (g ou ml)', f.packG || f.prodQ, 1) + num('price', 'Prix (€)', f.price, 0.01) + '</div>' +
      '<label class="row small mt"><span class="toggle"><input type="checkbox" id="fe-drink" ' + (isDrinkFood(f) ? 'checked' : '') + '><span></span></span><span class="grow">C\'est une boisson (quantités en ml)</span></label>' +
      '<label class="f"><span>Ingrédients (facultatif, pour les alertes amande / champignon / lait)</span><textarea id="fe-ing" rows="3">' + esc(f.ingredients || '') + '</textarea></label>' +
      '<button class="btn block" data-a="food-save" data-code="' + esc(f.code) + '">Enregistrer dans Mes aliments</button><button class="btn gray block" data-a="close">Annuler</button>');
  }
  function saveFoodEdit(code) {
    const F = foodsState(); const prev = F[code] || { code, src: 'manuel', cats: [], labels: [], additives: [], allergens: [], traces: [] };
    const v = id => { const el = $('#fe-' + id); if (!el || el.value === '') return null; const x = parseFloat(String(el.value).replace(',', '.')); return isNaN(x) ? null : x; };
    const f = Object.assign({}, prev, { code, name: ($('#fe-name').value || '').trim() || prev.name || 'Produit ' + code, brand: ($('#fe-brand').value || '').trim(), typeOverride: $('#fe-type').value || null, ingredients: $('#fe-ing').value.trim() || prev.ingredients || '', forceDrink: $('#fe-drink').checked, packG: v('pack'), price: v('price') });
    f.nutri = Object.assign({}, prev.nutri || {}, { kcal: v('kcal'), p: v('p'), c: v('c'), sugars: v('sugars'), f: v('f'), sat: v('sat'), fiber: v('fiber'), salt: v('salt') });
    if (f.nutri.kcal == null && f.nutri.p != null) f.nutri.kcal = Math.round((f.nutri.p || 0) * 4 + (f.nutri.c || 0) * 4 + (f.nutri.f || 0) * 9);
    if (!f.forceDrink && prev.forceDrink) f.forceDrink = false;
    f.alertRed = redAlertOf(f); f.updated = todayISO();
    F[code] = f; registerFoods({ foods: { [code]: f } }); rememberScan(code); save(); render(); openFood(code); toast('Enregistré dans Mes aliments ✓');
  }
  /* Intégration : remplacer un ingrédient de mes recettes, ajouter à un repas, ajouter aux courses */
  function openIntegrate(code) {
    const f = foodsState()[code]; if (!f) return; const id = 'u-' + code; const pr = CAT_INDEX[id]; const t = foodType(f);
    if (!pr) return;
    if (pr.excl) { openSheet('<button class="icon-btn sheet-close" data-a="close">✕</button><h2>Intégration bloquée</h2>' + offDietAlert(f) + '<div class="small">Ce produit déclenche une alerte rouge : il n\'est jamais proposé dans tes repas.</div>'); return; }
    const role = t === 'proteine' || t === 'laitier' ? 'P' : t === 'feculent' ? 'C' : t === 'legume' ? 'V' : t === 'gras' ? 'F' : null;
    const ids = {}; const DAIRY = ['laitier-sl', 'laitier-maigre', 'yaourt', 'lait'];
    const fits = it => { if (!role || it.role !== role || it.id === id || (CAT_INDEX[it.id] && CAT_INDEX[it.id].user)) return false; const g = it.pr && it.pr.g; if (t === 'laitier') return DAIRY.indexOf(g) >= 0; if (t === 'proteine') return DAIRY.indexOf(g) < 0; return true; };
    // la clé de remplacement est l'ingrédient d'origine de la recette (avant un éventuel « meilleur choix » automatique)
    plan.days.forEach(d => d.meals.forEach(m => m.items.forEach(it => { if (fits(it)) { const k = it.replaced || it.id; (ids[k] = ids[k] || { cur: it.id, uses: new Set() }).uses.add(m.tpl.n); } })));
    const subsTo = Object.keys(userSubs(state)).filter(k => { const s = userSubs(state)[k]; return s && s.id === id; });
    let h = '<button class="icon-btn sheet-close" data-a="close">✕</button><h2>🍳 Intégrer « ' + esc(f.name || code) + ' »</h2><div class="small muted">' + FT[t].icon + ' ' + FT[t].label + ' · ' + fmtN((f.nutri || {}).kcal || 0, 0) + ' kcal · P ' + fmtN((f.nutri || {}).p || 0, 1) + ' g / 100 ' + (isDrinkFood(f) ? 'ml' : 'g') + '</div>';
    if (subsTo.length) h += '<div class="alert-ok"><span>✓</span><div>Remplace déjà : ' + subsTo.map(k => esc(CAT_INDEX[k] ? CAT_INDEX[k].n : k) + (state.permSubs && state.permSubs[k] ? ' (toutes les semaines)' : ' (cette semaine)') + ' <button class="link-btn" data-a="food-unsub" data-from="' + k + '">annuler</button>').join('<br>') + '</div></div>';
    if (role && Object.keys(ids).length) {
      h += '<div class="sec-title"><b>Remplacer dans mes recettes</b><span>grammages recalculés</span></div><div class="small muted">' + (pr.key === 'p' ? 'La quantité est recalculée pour garder tes protéines.' : pr.key === 'c' ? 'La quantité est recalculée pour garder tes glucides.' : 'Même quantité.') + '</div>' +
        '<div class="seg mt"><button class="' + (state.ui._intPerm ? '' : 'on') + '" data-a="int-perm" data-v="0">Cette semaine</button><button class="' + (state.ui._intPerm ? 'on' : '') + '" data-a="int-perm" data-v="1">Toutes les semaines</button></div><div class="group mt">' +
        Object.keys(ids).map(k => '<button class="cell tap" data-a="food-sub" data-from="' + k + '" data-code="' + code + '">' + thumb(ids[k].cur) + '<div class="grow"><div class="t small">' + esc(CAT_INDEX[ids[k].cur].n) + '</div><div class="s">' + esc(Array.from(ids[k].uses).slice(0, 2).join(' · ')) + '</div></div><span class="chev">⇄</span></button>').join('') + '</div>';
    } else h += '<div class="small muted mt">' + (role ? 'Aucun ingrédient de la même famille cette semaine.' : 'Ce type de produit ne remplace pas un ingrédient : ajoute-le plutôt à un repas.') + '</div>';
    const unit = isDrinkFood(f) ? 'ml' : 'g';
    h += '<div class="sec-title"><b>Ajouter à un repas</b><span>les autres quantités s\'ajustent</span></div><div class="seg" id="int-slot">' + [['pdj', 'Déjeuner'], ['col', 'Collation'], ['dej', 'Dîner'], ['din', 'Souper']].map(s => '<button class="' + ((state.ui._intSlot || 'col') === s[0] ? 'on' : '') + '" data-a="int-slot" data-v="' + s[0] + '">' + s[1] + '</button>').join('') + '</div>' +
      '<div class="grid2 mt"><label class="f"><span>Quantité (' + unit + ')</span><input type="number" inputmode="numeric" id="int-g" value="' + (portionsFor(f)[0] ? portionsFor(f)[0][1] : 100) + '"></label><label class="f"><span>Jours</span><select id="int-days"><option value="all">Tous les jours</option>' + DAY_KEYS.map(k => '<option value="' + k + '">' + DAY_NAMES[k] + ' seulement</option>').join('') + '</select></label></div>' +
      '<button class="btn block" data-a="food-addon" data-code="' + code + '">Ajouter au repas</button>';
    const ad = (state.addons || []).filter(a => a.id === id);
    if (ad.length) h += '<div class="small mt">' + ad.map((a, i) => '✓ ' + SLOT_NAMES[a.slot] + ' · ' + a.g + ' ' + unit + ' · ' + (a.days && a.days.length ? DAY_NAMES[a.days[0]] : 'tous les jours') + ' <button class="link-btn" data-a="food-addon-del" data-code="' + code + '" data-i="' + (state.addons.indexOf(a)) + '">retirer</button>').join('<br>') + '</div>';
    const inList = state.week.shopExtra && state.week.shopExtra[id];
    h += '<div class="sec-title"><b>Liste de courses</b></div>' + (inList ? '<div class="alert-ok"><span>🛒</span><div>Dans ta liste de la semaine (' + inList + ' ' + unit + '). <button class="link-btn" data-a="food-shop" data-code="' + code + '" data-g="0">retirer</button></div></div>' : '<button class="btn gray block" data-a="food-shop" data-code="' + code + '" data-g="' + (f.packG || f.prodQ || 100) + '">🛒 Ajouter 1 paquet à ma liste</button>');
    openSheet(h, 'integrate:' + code);
  }
  function foodsListHTML() {
    const F = foodsState(); const codes = Object.keys(F); const H = state.scanHist.filter(x => F[x.code]).slice(0, 10);
    let h = '';
    if (H.length) h += '<div class="sec-title"><b>Scannés récemment</b><span>1 toucher = ajouter à ma journée</span></div><div class="chips">' + H.map(x => { const f = F[x.code]; return '<button class="chip" data-a="food-quick" data-lp="food" data-code="' + x.code + '">' + FT[foodType(f)].icon + ' ' + esc((f.name || x.code).slice(0, 24)) + '</button>'; }).join('') + '</div>';
    return h + (codes.length ? '' : '');
  }
  function openFoodsList() {
    const F = foodsState(); const codes = Object.keys(F).sort((a, b) => String(F[a].name || '').localeCompare(String(F[b].name || '')));
    openSheet('<button class="icon-btn sheet-close" data-a="close">✕</button><h2>⭐ Mes aliments</h2><div class="small muted">Tout ce que tu as scanné ou saisi. Sauvegardé dans l\'export 💾.</div>' +
      '<div class="row mt"><button class="btn orange grow" data-a="scan-open" data-for="food">▦ Scanner un article</button><button class="btn gray" data-a="food-new">✎ Saisir</button></div>' +
      '<div class="row mt"><input id="food-ean" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="…ou tape le code-barres" class="grow"><button class="btn sm" data-a="food-lookup">Chercher</button></div>' + foodsListHTML() +
      (codes.length ? '<div class="group mt">' + codes.map(c => { const f = F[c]; const t = foodType(f); return '<button class="cell tap" data-a="food-open" data-lp="food" data-code="' + c + '"><span class="thumb">' + (f.imgSmall ? '<img src="' + esc(f.imgSmall) + '" alt="" onerror="this.parentNode.textContent=\'' + FT[t].icon + '\'">' : FT[t].icon) + '</span><div class="grow"><div class="t small">' + esc(f.name || c) + (f.alertRed ? ' <span class="b red">⛔</span>' : '') + '</div><div class="s">' + FT[t].label + ' · ' + fmtN((f.nutri || {}).kcal || 0, 0) + ' kcal/100</div></div><span class="chev">›</span></button>'; }).join('') + '</div>' : '<div class="card center mt"><div style="font-size:36px">▦</div><div class="small muted">Scanne n\'importe quel aliment ou boisson : il est analysé et rangé ici.</div></div>'), 'foods');
  }

  /* =====================================================================
   * V4.0 — BILAN DE FIN DE JOURNÉE
   * ===================================================================== */
  function dayBalance(date) {
    const type = dayTypeFor(date); const tg = dayTargets(state, type); const e = eatenMacros(date); const rec = dayRec(date);
    const si = stepsInfo(date); const kpp = kcalPerStep();
    const maint = state.profile.maintenanceKcal || 2100;
    const ref = 8000; // la dépense de maintien de référence correspond à ~8 000 pas, sans séance
    const muscu = (state.sport.history || []).some(s => s.date === date) ? 150 : 0;
    const trk = tracks().filter(t => t.date === date);
    const trkKm = trk.reduce((s, t) => s + t.dist, 0) / 1000;
    let stepsK = 0, basis = 'pas';
    if (si.n != null) stepsK = (si.n - ref) * kpp;
    else if (trk.length) { stepsK = trk.reduce((s, t) => s + ((t.kcal && t.kcal.net) || 0), 0); basis = 'trajets'; }
    else basis = 'aucune donnée de pas';
    const spend = Math.round(maint + stepsK + muscu);
    return { tg, e, water: rec.water || 0, si, trk, trkKm, spend, deficit: Math.round(spend - e.kcal), muscu, basis, type };
  }
  function dayBalanceCard(date) {
    const b = dayBalance(date); const tile = (ic, lab, v, goal, unit, cls) => { const pct = goal ? Math.min(100, v / goal * 100) : 0; return '<div class="bal-t"><span>' + ic + ' ' + lab + '</span><b>' + (v == null ? '—' : fmtInt(v)) + '<small> / ' + fmtInt(goal) + unit + '</small></b><i class="' + (cls || '') + '"><u style="width:' + pct + '%"></u></i></div>'; };
    const late = nowMin() >= 19 * 60 || ['pdj', 'dej', 'col', 'din'].every(s => dayRec(date).eaten[s]);
    return '<details class="card bal" ' + (late ? 'open' : '') + '><summary><b>📊 Bilan du jour</b><span>' + (b.si.n != null || b.e.kcal ? 'déficit estimé ≈ ' + fmtInt(b.deficit) + ' kcal' : 'se remplit au fil de la journée') + '</span></summary>' +
      '<div class="bal-g">' + tile('🔥', 'Calories', r0(b.e.kcal), b.tg.kcal, '') + tile('🥩', 'Protéines', r0(b.e.p), b.tg.p, ' g') + tile('👟', 'Pas' + (b.si.n ? ' · ≈ ' + fmtInt(stepsKcal(b.si.n)) + ' kcal' : ''), b.si.n, b.si.goal, '') + tile('💧', 'Eau', b.water, state.sched.waterGoal, ' ml') + '</div>' +
      '<div class="bal-d"><div class="row"><span class="grow">Dépense estimée</span><b>≈ ' + fmtInt(b.spend) + ' kcal</b></div><div class="row"><span class="grow">Mangé</span><b>' + fmtInt(b.e.kcal) + ' kcal</b></div><div class="row"><span class="grow"><b>Déficit réel estimé</b></span><b class="' + (b.deficit >= 0 ? 'okc' : 'warnc') + '">' + (b.deficit >= 0 ? '−' : '+') + fmtInt(Math.abs(b.deficit)) + ' kcal</b></div></div>' +
      (b.trk.length ? '<div class="small mt">🗺 ' + b.trk.length + ' trajet' + (b.trk.length > 1 ? 's' : '') + ' · ' + fmtN(b.trkKm, 1) + ' km <button class="link-btn" data-a="trk-open" data-id="' + b.trk[0].id + '">voir</button></div>' : '') +
      '<div class="xs muted mt">Estimation : maintien ' + fmtInt(state.profile.maintenanceKcal || 2100) + ' kcal (≈ 8 000 pas, sans séance) ' + (b.basis === 'pas' ? '± pas réels' : b.basis === 'trajets' ? '+ trajets enregistrés' : '(pas non synchronisés)') + (b.muscu ? ' + séance ≈ 150 kcal' : '') + '. À ±10–15 % près : ton poids moyen sur 2 semaines reste le vrai juge.</div></details>';
  }

  /* =====================================================================
   * V4.1 — PRÉPARATION À L'AVANCE : heure de début, marge, minuteur global
   * ===================================================================== */
  function prepMargin() { const m = +state.profile.prepMargin; return isNaN(m) ? 5 : Math.max(0, Math.min(15, m)); }
  /* Temps de la recette (préparation + cuisson) ; un dîner (midi) = réchauffer le reste de la veille */
  function prepTimes(meal, date) {
    const tpl = meal.tpl || {};
    // V4.4 : « 5 min de réchauffage » UNIQUEMENT si un vrai reste a été loggé (cuisiné en double)
    if (date && leftoverFor(date, meal.slot)) return { prep: 1, cook: Math.min(5, tpl.reheatMin || 5), label: 'réchauffage' };
    const t = parseInt(tpl.time, 10) || 10;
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
      (run ? '<button class="btn sm gray" data-a="prep-stop">■ Arrêter</button>' : '<button class="btn sm orange" data-a="prep-start" data-date="' + date + '" data-slot="' + meal.slot + '">▶ Lancer la prépa (' + p.total + ' min)</button>') + '</div>';
  }
  function prepBanner() {
    const P = state.prep; if (!P) return '';
    const now = Date.now(); if (now > P.end + 30 * 60000) return '';
    const done = now >= P.end;
    const late = P.end - P.planned;
    return '<div class="banner prepb ' + (done ? 'done' : '') + '"><span style="font-size:24px">' + (done ? '🍽️' : '🍳') + '</span><div class="grow"><b>' + (done ? esc(P.label) + ' : à table !' : 'Prépa ' + esc(P.label.toLowerCase()) + ' · reste <span data-end="' + P.end + '">' + mmss((P.end - now) / 1000) + '</span>') + '</b>' +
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
    state.prep = { date, slot, start: now, end, planned: planned.getTime(), total: p.total, label: SLOT_NAMES[slot], dish: meal.tpl.n };
    Beep.unlock(); save(); render();
    toast('🍳 Prépa lancée : prêt vers ' + new Date(end).toLocaleTimeString('fr-BE', { hour: '2-digit', minute: '2-digit' }).replace(':', 'h'));
  }

  /* =====================================================================
   * V4.1 — HISTORIQUE DES PAS (import Scriptable, graphiques 7 / 30 jours)
   * ===================================================================== */
  function stepsKcal(n) { return Math.round((n || 0) * kcalPerStep()); }
  function parseStepsHist(txt) {
    const out = [];
    String(txt || '').split(/[\n\r]+/).forEach(line => { const r = parseStepsLine(line); if (r) out.push(r); });
    const m = /MS-HIST\s*;(.*)$/m.exec(String(txt || ''));
    if (m) m[1].split(';').forEach(e => {
      const p = e.split(','); if (p.length < 2 || !/^\d{4}-\d{2}-\d{2}$/.test(p[0].trim())) return;
      const at = p[3] ? parseHM(p[3].trim().replace('h', ':')) : 1439;
      const n = parseInt(p[1], 10); const km = parseFloat(p[2]);
      if (n >= 0) out.push({ date: p[0].trim(), n, km: isNaN(km) ? null : km, at: at == null ? 1439 : at });
    });
    return out;
  }
  function mergeSteps(list, src) {
    const log = stepsState().log; let added = 0, updated = 0;
    list.forEach(r => {
      const cur = log[r.date];
      if (!cur) { log[r.date] = { n: r.n, km: r.km, at: r.at, src, g: stepGoal(r.date) }; added++; return; }
      const newer = (r.at || 0) >= (cur.at || 0) || (cur.src === 'manuel' && src !== 'manuel'); // Apple Santé prime sur une saisie manuelle
      if (newer || (r.date < todayISO() && r.n > cur.n)) { log[r.date] = { n: r.n, km: r.km != null ? r.km : cur.km, at: (cur.src === 'manuel' && src !== 'manuel') ? r.at : Math.max(r.at || 0, cur.at || 0), src, g: cur.g || stepGoal(r.date) }; updated++; }
    });
    const keep = addDays(todayISO(), -400); Object.keys(log).forEach(k => { if (k < keep) delete log[k]; });
    return { added, updated };
  }
  function stepsHistData(days) {
    const out = []; const log = stepsState().log;
    for (let i = days - 1; i >= 0; i--) { const d = addDays(todayISO(), -i); const L = log[d]; out.push({ d, n: L ? L.n : null, km: L ? L.km : null, g: (L && L.g) || stepGoal(d) }); }
    return out;
  }
  function stepsChartSVG(rows) {
    const W = 340, H = 150, padL = 4, padR = 30, padB = 18, padT = 14; const n = rows.length;
    const max = Math.max(1000, ...rows.map(r => Math.max(r.n || 0, r.g || 0))) * 1.08;
    const bw = (W - padL - padR) / n; const y = v => padT + (H - padT - padB) * (1 - v / max);
    let s = '<svg class="stchart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Pas par jour">';
    [0.5, 1].forEach(f => { const v = Math.round(max * f / 1000) * 1000; s += '<line x1="0" x2="' + (W - padR + 4) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="ch-grid"/><text x="' + W + '" y="' + (y(v) + 3) + '" class="ch-axis" text-anchor="end">' + (v / 1000) + ' k</text>'; });
    rows.forEach((r, i) => {
      const x = padL + i * bw + bw * 0.18, w = Math.max(2, bw * 0.64);
      if (r.n != null && r.n > 0) { const top = y(r.n); s += '<rect x="' + x.toFixed(1) + '" y="' + top.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + Math.max(1, (H - padB) - top).toFixed(1) + '" rx="' + Math.min(4, w / 2).toFixed(1) + '" class="' + (r.n >= r.g ? 'bar-ok' : 'bar') + '"><title>' + esc(fmtDayDate(r.d)) + ' : ' + fmtInt(r.n) + ' pas (objectif ' + fmtInt(r.g) + ')</title></rect>'; }
      s += '<line x1="' + (x - 1).toFixed(1) + '" x2="' + (x + w + 1).toFixed(1) + '" y1="' + y(r.g).toFixed(1) + '" y2="' + y(r.g).toFixed(1) + '" class="goal-tick"/>';
      if (n <= 7 || i % 5 === 4 || i === n - 1) s += '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (H - 4) + '" class="ch-axis" text-anchor="middle">' + (n <= 7 ? (WD_NAMES[WEEKDAY_KEYS[parseDate(r.d).getDay()]] || '').slice(0, 3) : parseDate(r.d).getDate()) + '</text>';
    });
    return s + '</svg>';
  }
  function openStepsHist() {
    const days = state.ui.stepsHistDays === 30 ? 30 : 7; const rows = stepsHistData(days); const withData = rows.filter(r => r.n != null);
    const tot = withData.reduce((s, r) => s + r.n, 0); const km = withData.reduce((s, r) => s + (r.km || 0), 0);
    const ok = withData.filter(r => r.n >= r.g).length; const avg = withData.length ? tot / withData.length : 0;
    const all = Object.keys(stepsState().log).length;
    let h = '<button class="icon-btn sheet-close" data-a="close">✕</button><h2>👟 Historique des pas</h2><div class="small muted">' + all + ' jour' + (all > 1 ? 's' : '') + ' enregistré' + (all > 1 ? 's' : '') + '. Chaque jour repart de 0 à minuit ; la veille est archivée.</div>' +
      '<div class="seg mt"><button class="' + (days === 7 ? 'on' : '') + '" data-a="sthist-days" data-v="7">7 jours</button><button class="' + (days === 30 ? 'on' : '') + '" data-a="sthist-days" data-v="30">30 jours</button></div>' +
      '<div class="card" style="margin-top:10px">' + stepsChartSVG(rows) + '<div class="mkey"><span><i style="background:var(--c)"></i>pas du jour</span><span><i style="background:var(--ok)"></i>objectif atteint</span><span><i style="background:var(--ink);height:3px;vertical-align:3px"></i>objectif</span></div></div>' +
      '<div class="bal-g"><div class="bal-t"><span>Moyenne / jour</span><b>' + fmtInt(avg) + '</b></div><div class="bal-t"><span>Objectif atteint</span><b>' + ok + '<small> / ' + withData.length + ' jours</small></b></div><div class="bal-t"><span>Total km</span><b>' + fmtN(km, 1) + '<small> km</small></b></div><div class="bal-t"><span>Kcal brûlées (nettes)</span><b>≈ ' + fmtInt(stepsKcal(tot)) + '</b></div></div>' +
      '<div class="row mt"><button class="btn orange grow" data-a="sthist-import">⇩ Importer l\'historique (Scriptable)</button><button class="btn gray" data-a="steps-paste">↓ Coller</button></div>' +
      '<div class="xs muted mt">« Importer » ouvre Scriptable, qui copie tout l\'historique enregistré par ton raccourci ; reviens ici et touche « Coller ».</div>' +
      '<div class="sec-title"><b>Jour par jour</b></div><div class="group">' + rows.slice().reverse().map(r => '<div class="cell"><div class="grow"><div class="t small">' + esc(WD_NAMES[WEEKDAY_KEYS[parseDate(r.d).getDay()]]) + ' ' + esc(fmtDayDate(r.d)) + '</div><div class="s">' + (r.n == null ? 'pas de données' : (r.km ? fmtN(r.km, 1) + ' km · ' : '') + '≈ ' + fmtInt(stepsKcal(r.n)) + ' kcal · objectif ' + fmtInt(r.g)) + '</div></div><b class="' + (r.n != null && r.n >= r.g ? 'okc' : '') + '">' + (r.n == null ? '—' : fmtInt(r.n) + (r.n >= r.g ? ' ✓' : '')) + '</b></div>').join('') + '</div>';
    openSheet(h, 'stepshist');
  }
  NAMED_SHEETS.stepshist = openStepsHist;

  /* =====================================================================
   * V4.1 — GÉNÉRATEUR DE BOUCLES DE MARCHE
   * ===================================================================== */
  const LOOP_COLORS = ['#0a84ff', '#8e5cf7', '#14a3a3'];
  function loopState() { return state.ui._loop = state.ui._loop || { dist: 12, dir: null, start: null, busy: false, res: [], sel: 0, msg: '' }; }
  function openLoops() { loopState(); openOverlay({ type: 'map', mode: 'loop' }); locateForLoop(); }
  function locateForLoop() {
    const L = loopState(); if (!navigator.geolocation) { L.msg = 'GPS indisponible : touche la carte pour choisir le départ.'; mapPanel(); return; }
    L.msg = 'Recherche de ta position…'; mapPanel();
    navigator.geolocation.getCurrentPosition(p => { L.start = [p.coords.latitude, p.coords.longitude]; L.msg = ''; loopDraw(true); mapPanel(); }, () => { L.msg = 'Position introuvable : touche la carte pour choisir le départ.'; mapPanel(); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  }
  function loopDraw(center) {
    if (!MAP) return; const L = loopState();
    MAP.lines = L.res.map((o, i) => ({ pts: o.pts, color: LOOP_COLORS[i % 3], width: i === L.sel ? 6 : 4, alpha: i === L.sel ? 1 : 0.45 }));
    if (L.res[L.sel]) MAP.lines.push(MAP.lines.splice(L.sel, 1)[0]); // la boucle choisie au-dessus
    MAP.markers = L.start ? [{ lat: L.start[0], lon: L.start[1], color: '#2f8a3a', r: 9 }] : [];
    MAP.draw();
    if (center && L.res[L.sel]) { const b = L.res[L.sel].pts; const la = b.map(p => p[0]), lo = b.map(p => p[1]); MAP.fit([Math.min(...la), Math.min(...lo), Math.max(...la), Math.max(...lo)], 40); }
    else if (center && L.start) MAP.setView(L.start[0], L.start[1], 14);
  }
  async function runLoops() {
    const L = loopState(); if (L.busy) return;
    if (!L.start) { toast('Choisis d\'abord le départ (GPS ou touche la carte).'); return; }
    if (!navigator.onLine) { L.msg = 'Pas de connexion : le calcul des boucles a besoin d\'internet.'; mapPanel(); return; }
    L.busy = true; L.res = []; L.msg = 'Calcul des itinéraires…'; mapPanel();
    try {
      const res = await Loops.generate(L.start, L.dist * 1000, L.dir, state.profile.weightKg || 60, (u, o) => fetch(u, o), n => { L.msg = 'Calcul des itinéraires… (' + n + ')'; mapPanel(); });
      L.res = res; L.sel = 0; L.msg = res.length ? '' : 'Aucune boucle trouvée ici : essaie une autre direction ou distance.';
    } catch (e) { L.msg = 'Service d\'itinéraires indisponible (' + (e && e.message ? e.message : 'erreur') + '). Réessaie dans un instant.'; }
    L.busy = false; loopDraw(true); mapPanel();
  }
  function loopPanelHTML() {
    const L = loopState();
    let h = '<div class="row wrap" style="gap:6px">' + [5, 8, 12, 15, 20].map(d => '<button class="chip ' + (L.dist === d ? 'on' : '') + '" data-a="loop-dist" data-v="' + d + '">' + d + ' km</button>').join('') +
      '<input type="number" inputmode="decimal" min="2" max="40" step="0.5" value="' + L.dist + '" data-c="loop-km" style="max-width:84px;min-height:40px" aria-label="Distance libre (km)"></div>' +
      '<div class="seg mt">' + [[null, 'Aléatoire'], [0, 'Nord'], [90, 'Est'], [180, 'Sud'], [270, 'Ouest']].map(d => '<button class="' + (L.dir === d[0] ? 'on' : '') + '" data-a="loop-dir" data-v="' + (d[0] == null ? '' : d[0]) + '">' + d[1] + '</button>').join('') + '</div>' +
      '<div class="row mt"><button class="btn gray" data-a="loop-gps">📍 Ma position</button><button class="btn orange grow" data-a="loop-go" ' + (L.busy ? 'disabled' : '') + '>' + (L.busy ? 'Calcul…' : '🔁 Proposer des boucles') + '</button></div>' +
      '<div class="xs muted mt">' + (L.start ? 'Départ : ' + L.start[0].toFixed(4) + ', ' + L.start[1].toFixed(4) + ' · touche la carte pour le déplacer.' : 'Touche la carte pour choisir un départ.') + '</div>' +
      (L.msg ? '<div class="small mt">' + esc(L.msg) + '</div>' : '');
    L.res.forEach((o, i) => {
      const s = o.st; const sel = i === L.sel;
      h += '<button class="card loopc ' + (sel ? 'sel' : '') + '" data-a="loop-sel" data-i="' + i + '" style="--lc:' + LOOP_COLORS[i % 3] + '"><div class="row"><b class="grow">Boucle ' + 'ABC'[i] + ' · ' + fmtKm(o.dist) + '</b><span class="small muted">' + fmtDur(s.sec65) + '–' + fmtDur(s.sec60) + '</span></div>' +
        '<div class="trk-k"><span>↗ ' + (s.gain != null ? s.gain + ' m' : '—') + '</span><span>↘ ' + (s.loss != null ? s.loss + ' m' : '—') + '</span><span>≈ ' + s.kcal.net + ' kcal nettes</span><span>' + s.kcal.gross + ' brutes</span></div>' +
        (o.router !== 'piéton' ? '<div class="xs" style="color:var(--warn)">Serveur piéton indisponible : itinéraire calculé sur le réseau routier, vérifie les trottoirs.</div>' : '') +
        (o.eleErr ? '<div class="xs muted">Altitudes indisponibles pour cette boucle.</div>' : '') + '</button>';
    });
    const o = L.res[L.sel];
    if (o) {
      h += (o.pts3 && !o.eleErr ? '<div class="sec-title"><b>Profil de la boucle ' + 'ABC'[L.sel] + '</b><span>' + Math.round(o.st.min) + '–' + Math.round(o.st.max) + ' m</span></div>' + Track.profileSVG(o.pts3, 340, 110) : '') +
        '<div class="row mt"><button class="btn grow" data-a="loop-follow">▶ Suivre en direct</button><button class="btn gray grow" data-a="loop-gpx">⇩ .gpx</button></div>' +
        '<div class="xs muted mt">Durée à 6–6,5 km/h. Calories : équation de marche ACSM avec le coût de la montée (D+), pour ' + fmtN(state.profile.weightKg || 60, 1) + ' kg. Itinéraires © OpenStreetMap (FOSSGIS OSRM), altitudes Open-Meteo.</div>';
    }
    return h;
  }
  async function loopGPX() {
    const L = loopState(); const o = L.res[L.sel]; if (!o) return;
    const name = 'Boucle ' + fmtN(o.dist / 1000, 1) + ' km'; const fname = 'boucle-' + Math.round(o.dist / 100) / 10 + 'km.gpx';
    const file = new File([Track.toGPX(name, o.pts3 || o.pts.map(p => [p[0], p[1], null, null]))], fname, { type: 'application/gpx+xml' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = fname; document.body.appendChild(a); a.click(); a.remove();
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
    /* V4.1 : préparation, historique des pas, boucles */
    'prep-start': el => startPrep(el.dataset.date, el.dataset.slot),
    'prep-stop': () => { state.prep = null; state.timers = (state.timers || []).filter(t => t.id !== 'prep'); save(); render(); },
    'steps-hist': () => openStepsHist(),
    'sthist-days': el => { state.ui.stepsHistDays = +el.dataset.v; save(); openStepsHist(); },
    'sthist-import': () => { state.ui._awaitHist = Date.now(); location.href = 'scriptable:///run/' + encodeURIComponent(SCRIPT_NAME) + '?export=pas'; },
    'loop-open': () => openLoops(),
    'loop-dist': el => { loopState().dist = +el.dataset.v; mapPanel(); },
    'loop-dir': el => { loopState().dir = el.dataset.v === '' ? null : +el.dataset.v; mapPanel(); },
    'loop-gps': () => locateForLoop(),
    'loop-go': () => runLoops(),
    'loop-sel': el => { loopState().sel = +el.dataset.i; loopDraw(true); mapPanel(); },
    'loop-gpx': () => loopGPX(),
    'loop-follow': () => { const L = loopState(); const o = L.res[L.sel]; if (!o) return; REC.guide = o.pts; recStart(); },
    /* V4.0 : pas */
    'steps-sync': () => { const name = stepsState().scName || SHORTCUT_NAME; state.ui._awaitPaste = relayTopic() ? null : Date.now(); state.ui._awaitRelay = relayTopic() ? Date.now() : null; location.href = 'shortcuts://run-shortcut?name=' + encodeURIComponent(name) + '&input=text&text=app'; },
    'steps-paste': () => { pasteSteps(); },
    'steps-manual': () => openStepsManual(),
    'steps-save': () => {
      const line = parseStepsLine($('#st-line') && $('#st-line').value);
      if (line) { saveSteps(line.date, line.n, line.km, line.at, 'raccourci'); closeSheet(); toast('👟 ' + fmtInt(line.n) + ' pas enregistrés'); return; }
      const n = parseInt(String($('#st-n').value).replace(/\D/g, ''), 10); const km = parseFloat(String($('#st-km').value).replace(',', '.'));
      if (!(n >= 0)) { toast('Nombre de pas invalide'); return; }
      saveSteps(todayISO(), n, isNaN(km) ? null : km, nowMin(), 'manuel'); closeSheet(); toast('👟 ' + fmtInt(n) + ' pas enregistrés');
    },
    'steps-guide': () => openStepsGuide(),
    'steps-goals': () => { const s = stepsState(); ['repos', 'muscu', 'marche', 'marche2'].forEach(k => { const v = parseInt($('#sg-' + k).value, 10); if (v >= 1000 && v <= 60000) s.goals[k] = v; }); const sc = ($('#st-sc').value || '').trim(); s.scName = sc && sc !== SHORTCUT_NAME ? sc : undefined; save(); closeSheet(); render(); toast('Objectifs de pas enregistrés ✓'); },
    'steps-nomarche': () => { dayRec(todayISO()).stepsNoMarche = true; save(); render(); },
    /* V4.0 : activité / carte */
    'rec-start': () => { if (!REC.on) REC.guide = null; recStart(); },
    'rec-open': () => openOverlay({ type: 'map', mode: 'rec' }),
    'rec-pause': () => { const now = Date.now(); if (REC.paused) { REC.pausedMs += now - REC.pauseAt; REC.paused = false; } else { REC.paused = true; REC.pauseAt = now; } mapPanel(); },
    'rec-finish': () => recFinish(),
    'rec-cancel': () => openSheet('<h2>Supprimer cet enregistrement ?</h2><p class="small">Le tracé en cours sera perdu.</p><button class="btn red block" data-a="rec-cancel-ok">Supprimer</button><button class="btn gray block" data-a="close">Continuer l\'enregistrement</button>'),
    'rec-cancel-ok': () => { closeSheet(); recCancel(); },
    'rec-recover': async () => { const p = recPending(); try { localStorage.removeItem(REC_KEY); } catch (e) { } if (p && p.pts.length > 1) { const m = await saveTrack(p.pts, null, 'gps', { gaps: (p.gaps || 0) + 1 }); toast('Trace récupérée ✓ ' + fmtKm(m.dist)); } else { render(); toast('Trace trop courte'); } },
    'rec-drop': () => { try { localStorage.removeItem(REC_KEY); } catch (e) { } render(); },
    'map-all': () => openOverlay({ type: 'map', mode: 'all' }),
    'trk-open': el => { closeSheet(); openOverlay({ type: 'map', mode: 'track', id: el.dataset.id }); },
    'trk-gpx': el => exportGPX(el.dataset.id),
    'trk-rename': el => { const m = tracks().find(t => t.id === el.dataset.id); if (!m) return; openSheet('<h2>Renommer</h2><label class="f"><span>Nom du trajet</span><input type="text" id="trk-name" value="' + esc(m.name) + '"></label><button class="btn block" data-a="trk-rename-ok" data-id="' + m.id + '">Enregistrer</button><button class="btn gray block" data-a="close">Annuler</button>'); },
    'trk-rename-ok': el => { const m = tracks().find(t => t.id === el.dataset.id); const v = ($('#trk-name').value || '').trim(); if (m && v) { m.name = v.slice(0, 60); save(); } closeSheet(); mapPanel(); render(); },
    'trk-del': el => openSheet('<h2>Supprimer ce trajet ?</h2><p class="small">Le tracé est effacé de l\'iPhone (pense à exporter le .gpx si besoin).</p><button class="btn red block" data-a="trk-del-ok" data-id="' + el.dataset.id + '">Supprimer</button><button class="btn gray block" data-a="close">Annuler</button>'),
    'trk-del-ok': async el => { const id = el.dataset.id; state.tracks = tracks().filter(t => t.id !== id); await TrackDB.del(id); save(); closeSheet(); closeOverlay(); toast('Trajet supprimé'); },
    'map-center': () => { const ov = state.ui._overlay; if (!MAP || !ov) return; if (ov.mode === 'rec' && REC.me) { MAP.follow = true; MAP.setView(REC.me.lat, REC.me.lon, Math.max(MAP.zoom, 16)); } else if (ov.mode === 'track') { const m = tracks().find(t => t.id === ov.id); if (m) MAP.fit(m.bbox, 40); } else mountMap(ov); },
    'map-zoom': el => { if (MAP) MAP.zoomAround(Math.round(MAP.zoom) + (+el.dataset.d), MAP.w / 2, MAP.h / 2); },
    /* V4.0 : scanner intelligent */
    'foods-open': () => openFoodsList(),
    'food-lookup': () => { const c = ($('#food-ean').value || '').replace(/\D/g, ''); if (c.length < 8) { toast('Code-barres trop court'); return; } toast('Recherche sur Open Food Facts…'); smartScan(c, 'food'); },
    'food-open': el => openFood(el.dataset.code),
    'food-eat': el => openPortion(el.dataset.code),
    'food-quick': el => openPortion(el.dataset.code),
    'food-integrate': el => { state.ui._intPerm = false; openIntegrate(el.dataset.code); },
    'food-edit': el => openFoodEdit(foodsState()[el.dataset.code]),
    'food-new': () => openFoodEdit({ code: 'm' + Date.now().toString(36) }, 'Aliment sans code-barres (marché, boulangerie…).'),
    'food-save': el => saveFoodEdit(el.dataset.code),
    'food-del': el => openSheet('<h2>Retirer de Mes aliments ?</h2><p class="small">Il sera aussi retiré de tes repas et de ta liste de courses.</p><button class="btn red block" data-a="food-del-ok" data-code="' + esc(el.dataset.code) + '">Retirer</button><button class="btn gray block" data-a="close">Annuler</button>'),
    'food-del-ok': el => {
      const code = el.dataset.code; const id = 'u-' + code; delete state.foods[code]; unregisterProduct(id);
      [state.week.subs, state.permSubs || {}].forEach(S => Object.keys(S).forEach(k => { if (S[k] && S[k].id === id) delete S[k]; }));
      state.addons = (state.addons || []).filter(a => a.id !== id); if (state.week.shopExtra) delete state.week.shopExtra[id];
      state.scanHist = state.scanHist.filter(x => x.code !== code); save(); closeSheet(); render(); toast('Aliment retiré');
    },
    'food-assoc': el => { const f = state.foods[el.dataset.code]; state.ui._off = Object.assign({ target: null }, f); showOffResult(); },
    'portion-pick': el => { const g = +el.dataset.g; const i = $('#pg-in'); if (i) i.value = g; state.ui._portion.g = g; document.querySelectorAll('[data-a=portion-pick]').forEach(b => b.classList.toggle('on', b === el)); const f = state.foods[state.ui._portion.code]; const im = $('#impact'); if (im) im.innerHTML = impactHTML(f, g); },
    'portion-add': () => addPortion(),
    'int-perm': el => { state.ui._intPerm = el.dataset.v === '1'; const s = state.ui._sheet || ''; openIntegrate(s.split(':')[1]); },
    'int-slot': el => { state.ui._intSlot = el.dataset.v; document.querySelectorAll('[data-a=int-slot]').forEach(b => b.classList.toggle('on', b === el)); },
    'food-sub': el => { const id = 'u-' + el.dataset.code; const from = el.dataset.from; const S = state.ui._intPerm ? (state.permSubs = state.permSubs || {}) : state.week.subs; S[from] = { id, date: todayISO() }; save(); render(); openIntegrate(el.dataset.code); toast('Remplacé ✓ quantités recalculées' + (state.ui._intPerm ? ' (toutes les semaines)' : '')); },
    'food-unsub': el => { const k = el.dataset.from; delete state.week.subs[k]; if (state.permSubs) delete state.permSubs[k]; save(); render(); const s = state.ui._sheet || ''; openIntegrate(s.split(':')[1]); },
    'food-addon': el => { const id = 'u-' + el.dataset.code; const g = parseFloat($('#int-g').value) || 0; if (g <= 0) { toast('Quantité ?'); return; } const d = $('#int-days').value; (state.addons = state.addons || []).push({ id, slot: state.ui._intSlot || 'col', g: Math.round(g), days: d === 'all' ? [] : [d] }); save(); render(); openIntegrate(el.dataset.code); toast('Ajouté ✓ les autres aliments du repas s\'ajustent'); },
    'food-addon-del': el => { state.addons.splice(+el.dataset.i, 1); save(); render(); openIntegrate(el.dataset.code); },
    'food-shop': el => { const id = 'u-' + el.dataset.code; const g = +el.dataset.g; state.week.shopExtra = state.week.shopExtra || {}; if (g > 0) state.week.shopExtra[id] = g; else delete state.week.shopExtra[id]; save(); render(); openIntegrate(el.dataset.code); toast(g > 0 ? 'Ajouté à ta liste de courses ✓' : 'Retiré de la liste'); },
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
      // V4.4 : plus de simple coche — on ouvre « + Logger » (le hors-plan se rétablit ici)
      if (!(r.skip && r.skip[slot]) && !el.dataset.lpclose) { state.ui._log = null; openLog(date, slot); return; }
      if (r.skip && r.skip[slot]) { delete r.skip[slot]; r.eaten[slot] = false; save(true); render(); toast('Repas du plan rétabli'); return; }
      const on = !r.eaten[slot]; r.eaten[slot] = on; applyInventory(date, slot, on ? 1 : -1);
      if (el.dataset.lpclose) { closeSheet(); toast(on ? '✓ Marqué comme mangé' : 'Repas remis à faire'); }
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
    'swap-do': el => { const i = DAY_KEYS.indexOf(el.dataset.k), j = +el.dataset.j;
      if (!el.dataset.force) { const date = addDays(state.week.start, i); const wr = wasteRisk(state.week.dinners[i], date); if (wr.length) { wasteSheet(wr, 'swap-do', 'data-k="' + el.dataset.k + '" data-j="' + j + '"', 'changer de plat'); return; } } const d = state.week.dinners; [d[i], d[j]] = [d[j], d[i]]; save(); closeSheet(); render(); const w = swapWarnings(); toast(w ? 'Échangé. ' + w : 'Soupers échangés ✓ Liste recalculée.'); },
    'swap-tpl': el => { const i = DAY_KEYS.indexOf(el.dataset.k);
      if (!el.dataset.force) { const date = addDays(state.week.start, i); const wr = wasteRisk(state.week.dinners[i], date); if (wr.length) { wasteSheet(wr, 'swap-tpl', 'data-k="' + el.dataset.k + '" data-id="' + el.dataset.id + '"', 'changer de plat'); return; } } state.week.dinners[i] = el.dataset.id; save(); closeSheet(); render(); const w = swapWarnings(); toast(w ? 'Remplacé. ' + w : 'Souper remplacé ✓ Liste recalculée.'); },
    leftovers: () => { state.ui._left = null; openLeftovers(); },
    'left-toggle': el => { const s = state.ui._left; const id = el.dataset.id; if (s.items[id] != null) delete s.items[id]; else s.items[id] = +el.dataset.def; s.day = $('#left-day').value; openLeftovers(); },
    'left-apply': el => {
      const s = state.ui._left; const day = $('#left-day').value; const idx = DAY_KEYS.indexOf(day); const tplId = el.dataset.id;
      const d = state.week.dinners; const cur = d.indexOf(tplId);
      if (cur >= 0 && cur !== idx) [d[cur], d[idx]] = [d[idx], d[cur]]; else d[idx] = tplId;
      const tpl = DINNERS.find(x => x.id === tplId); const force = {};
      Object.keys(s.items).forEach(id => { const pr = CAT_INDEX[id]; if (tpl.items.some(i => i.role !== 'S' && (i.id === id || (CAT_INDEX[i.id] && CAT_INDEX[i.id].g === pr.g)))) force[id] = s.items[id]; });
      state.week.force[day] = force; state.ui.day = day; save(); closeSheet(); render(); toast('Souper de ' + DAY_NAMES[day].toLowerCase() + ' ajusté pour finir tes restes ✓');
    },
    'force-clear': () => { state.week.force = {}; save(); render(); },
    // Courses
    storemode: () => { state.ui.storeMode = !state.ui.storeMode; save(); render(); if (state.ui.storeMode) KeepAwake.on(); else if (!REC.on) KeepAwake.off(); toast(state.ui.storeMode ? 'Mode en rayon : écran toujours allumé' : 'Mode en rayon coupé'); },
    uncheckall: () => { state.week.checked = {}; save(); render(); },
    check: el => { const id = el.dataset.id; state.week.checked[id] = !state.week.checked[id]; save(); render(); },
    have: el => { const id = el.dataset.id; if (state.stockHave[id]) delete state.stockHave[id]; else state.stockHave[id] = true; save(); render(); },
    'shop-done': () => {
      const sl = shoppingList(state, plan); let n = 0;
      sl.lines.filter(l => l.checked && !l.have).forEach(l => { const inv = state.inventory[l.id] || (state.inventory[l.id] = { g: 0 }); inv.g += l.packs * l.pr.pk; inv.date = today(); state.bought[l.id] = today(); n++; });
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
    prod: el => (CAT_INDEX[el.dataset.id] && CAT_INDEX[el.dataset.id].user) ? openFood(CAT_INDEX[el.dataset.id].code) : openProduct(el.dataset.id, el.dataset.g ? +el.dataset.g : null, el.closest('.item') ? 'list' : null),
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
    reroll: () => { state.week.seed = (state.week.seed + 7919) % 1e9; state.week.dinners = generateDinners(state.week.seed); state.week.subs = {}; state.week.force = {}; save(); render(); toast('Nouvelle combinaison de soupers'); },
    newweek: () => {
      let next = upcomingSunday(today()); if (daysBetween(state.week.start, next) < 7) next = addDays(state.week.start, 7);
      const nextCycle = state.week.cycle != null ? (state.week.cycle + 1) % 4 : 0;
      state.week = newWeekObj(next, (state.week.seed + 104729) % 1e9, state.week.dayTypes, state.week.walkKm, nextCycle);
      state.week.dinners = favBoost(state.week.dinners); // V4.4 : tes plats ❤️ favoris sont privilégiés
      if (state.shop) { state.shop.checked = {}; state.shop.sent = {}; state.shop.course = 1; state.shop.move = {}; }
      state.ui.day = null; save(); render(); toast('Semaine du ' + fmtDayDate(next) + ' prête');
    },
    aisle: el => { const i = +el.dataset.i, d = +el.dataset.d, o = state.aisleOrder; const j = i + d; if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; save(); render(); },
    reset: () => openSheet('<h2>Tout réinitialiser ?</h2><p>Toutes tes données seront effacées de cet iPhone. Exporte d\'abord une sauvegarde.</p><button class="btn red block" data-a="confirmreset">Oui, tout effacer</button><button class="btn gray block" data-a="close">Annuler</button>'),
    confirmreset: async () => { localStorage.removeItem(STORE_KEY); try { await PhotoDB.clear(); } catch (e) {} Object.keys(PHOTO_URLS).forEach(k => delete PHOTO_URLS[k]); state = defaultState(); save(); closeSheet(); render(); },

    // ——— V4.4 ———
    'log-open': el => { state.ui._log = null; openLog(el.dataset.date, el.dataset.slot); },
    'log-set': el => { const L = state.ui._log; if (!L) return; const k = el.dataset.k; const v = el.dataset.v; L[k] = k === 'mode' ? v : k === 'fav' ? v === '1' : +v; L.memo = ($('#log-memo') || {}).value != null ? $('#log-memo').value : L.memo; openLog(L.date, L.slot); },
    'log-pct-custom': () => { const L = state.ui._log; if (!L) return; const v = prompt('Pourcentage mangé (10 à 200)', L.pct || 100); const n = parseInt(v, 10); if (n >= 10 && n <= 200) L.pct = n; L.memo = ($('#log-memo') || {}).value || L.memo; openLog(L.date, L.slot); },
    'log-save': () => { const L = state.ui._log; if (L) L.memo = ($('#log-memo') || {}).value || ''; saveLog(); },
    'log-del': el => { unlog(el.dataset.date, el.dataset.slot); state.ui._log = null; save(true); closeSheet(); render(); toast('Log annulé : ingrédients remis dans le stock'); },
    'batch-tog': el => { const r = dayRec(el.dataset.date); r.batch = r.batch || {}; r.batch.din = !r.batch.din; save(true); render(); toast(r.batch.din ? '🍳 Recette affichée pour 2 portions (×2)' : 'Recette affichée pour 1 portion'); },
    'mep-chk': el => { const r = dayRec(el.dataset.date); r.mep = r.mep || {}; const m = r.mep[el.dataset.slot] = r.mep[el.dataset.slot] || {}; m[el.dataset.k] = !m[el.dataset.k]; el.classList.toggle('on', !!m[el.dataset.k]); save(true); const box = el.closest('.mep'); if (box) { const h = box.querySelector('.mep-h span'); if (h) h.textContent = box.querySelectorAll('.mep-it.on').length + '/' + box.querySelectorAll('.mep-it').length; } },
    'postpone-day': () => postponeDay(),
    'journal-open': () => openJournal(),
    // ——— V4.3 ———
    rsub: el => {
      const from = el.dataset.from, to = el.dataset.to; const cfg = shopCfg();
      state.week.subs[from] = { id: to, lock: true, rupture: true, date: today() };
      if (cfg.move && cfg.move[from]) cfg.move[to] = cfg.move[from];
      state.ui._flash = to; save(true); closeSheet(); render();
      toast('Remplacé par ' + getProduct(to, state).n.replace(/^Delhaize\s+/i, '') + ' : seule cette ligne et ses étapes de cuisson ont changé');
    },
    'have-toggle': el => {
      const id = el.dataset.id; const pr = getProduct(id, state); let now;
      if (pr.stock) { if (state.stockHave[id]) delete state.stockHave[id]; else state.stockHave[id] = true; now = !!state.stockHave[id]; }
      else { const w = state.week.have = state.week.have || {}; if (w[id]) delete w[id]; else w[id] = 1; now = !!w[id]; }
      Haptic.tap(); state.ui._flash = id; save(true); if (el.closest('#sheet-card')) closeSheet(); render();
      toast(now ? '📦 « ' + pr.n.replace(/^Delhaize\s+/i, '') + ' » rangé dans Déjà en stock' : '↩ Remis dans « À acheter »');
    },
    'extra-dup': el => { const r = dayRec(todayISO()); const x = r.extras[+el.dataset.i]; if (!x) return; r.extras.push(Object.assign({}, x)); save(true); closeSheet(); render(); toast('✓ +' + fmtInt(x.kcal || 0) + ' kcal ajoutées'); },
    'extra-detail': el => { const x = dayRec(todayISO()).extras[+el.dataset.i]; if (!x) return; openSheet('<button class="icon-btn sheet-close" data-a="close">✕</button><h2>' + esc(x.name || 'Hors-plan') + '</h2><table class="kv"><tr><td>Calories</td><td><b>' + fmtInt(x.kcal || 0) + ' kcal</b></td></tr><tr><td>Protéines</td><td>' + fmtN(x.p || 0, 0) + ' g</td></tr><tr><td>Glucides</td><td>' + fmtN(x.c || 0, 0) + ' g</td></tr><tr><td>Lipides</td><td>' + fmtN(x.f || 0, 0) + ' g</td></tr></table><div class="xs muted mt">' + (x.out ? 'Estimation à partir de la base hors-plan (±15 %).' : 'Valeurs saisies.') + '</div>'); },
    // ——— V4.2 ———
    shopchk: el => {
      const cfg = shopCfg(); const id = el.dataset.id;
      if (cfg.split) { const k = 'c' + cfg.course + ':' + id; if (cfg.checked[k]) delete cfg.checked[k]; else cfg.checked[k] = 1; }
      else state.week.checked[id] = !state.week.checked[id];
      save(true); el.classList.toggle('checked'); render();
    },
    'shop-move': el => { const c = shopCfg(); c.move = c.move || {}; const to = +el.dataset.to; const id = el.dataset.id; if (c.move[id] && c.move[id] !== to) delete c.move[id]; else c.move[id] = to; save(true); render(); toast(to === 2 ? 'Reporté à la course du jeudi' : 'Remis à la course du lundi'); },
    'shop-course': el => { shopCfg().course = +el.dataset.v; state.ui._exp = null; save(true); render(); },
    'shop-uncheck': () => { const cfg = shopCfg(); if (cfg.split) Object.keys(cfg.checked).filter(k => k.indexOf('c' + cfg.course + ':') === 0).forEach(k => delete cfg.checked[k]); else state.week.checked = {}; save(true); render(); },
    'shop-done2': () => {
      const cfg = shopCfg(); const SP = shopPlan(); const k = cfg.split ? cfg.course : 1; let n = 0;
      SP.rows.forEach(r => {
        const id = r.l.id; const q = cfg.split ? (k === 1 ? r.p1 : r.p2) : r.l.packs; const on = cfg.split ? cfg.checked['c' + k + ':' + id] : state.week.checked[id];
        if (!on || !q) return;
        const inv = state.inventory[id] || (state.inventory[id] = { g: 0 }); inv.g += q * r.pr.pk; inv.date = today(); state.bought[id] = today(); n++;
        if (cfg.split) delete cfg.checked['c' + k + ':' + id]; else delete state.week.checked[id];
      });
      if (cfg.split && k === 1) cfg.course = 2;
      save(true); render(); toast(n + ' produit' + (n > 1 ? 's' : '') + ' rangé' + (n > 1 ? 's' : '') + ' dans ton stock ✓' + (cfg.split && k === 1 ? ' · prochaine : course 2 (jeudi)' : ''));
    },
    'shop-bags': () => { const c = shopCfg(); openSheet('<button class="icon-btn sheet-close" data-a="close">✕</button><h2>🎒 Mes sacs</h2><div class="small muted">Poids que tu portes confortablement sur 9 min de marche.</div><div class="grid2 mt"><label class="f"><span>Sac à dos Eastpak (kg)</span><input type="number" inputmode="decimal" step="0.5" id="bag-b" value="' + c.bagBack + '"></label><label class="f"><span>Cabas (kg)</span><input type="number" inputmode="decimal" step="0.5" id="bag-t" value="' + c.bagTote + '"></label></div><button class="btn block" data-a="shop-bags-save">Enregistrer</button>'); },
    'shop-bags-save': () => { const c = shopCfg(); const b = parseFloat(String($('#bag-b').value).replace(',', '.')), t = parseFloat(String($('#bag-t').value).replace(',', '.')); if (b >= 2 && b <= 25) c.bagBack = b; if (t >= 2 && t <= 25) c.bagTote = t; save(); closeSheet(); render(); },
    'express-open': () => { state.ui._exp = { i: 0 }; const items = expressItems(); const cfg = shopCfg(); const first = items.findIndex(x => !cfg.sent[x.r.l.id]); state.ui._exp.i = first < 0 ? 0 : first; if (!items.length) { toast('Rien à envoyer pour cette course ✓'); return; } openExpress(); },
    'express-next': () => { const E = state.ui._exp || (state.ui._exp = { i: 0 }); E.i++; openExpress(); },
    'express-prev': () => { const E = state.ui._exp || (state.ui._exp = { i: 0 }); E.i = Math.max(0, E.i - 1); openExpress(); },
    'express-restart': () => { shopCfg().sent = {}; save(); state.ui._exp = { i: 0 }; openExpress(); },
    'steps-force': () => { if (relayTopic()) relayPull(true).then(n => { if (n) toast('👟 Pas mis à jour ✓'); else if (stepsState().relayErr) openStepsForce(); else toast('Déjà à jour · prochaine synchro par ton automatisation'); }); else openStepsForce(); },
    'steps-relay-pull': () => { relayPull(true).then(n => { closeSheet(); toast(n ? '👟 Pas mis à jour ✓' : (stepsState().relayErr ? 'Relais injoignable (hors ligne ?)' : 'Rien de nouveau : lance le raccourci une fois')); }); },
    'relay-on': () => { const S = stepsState(); S.relay = newRelayTopic(); S.relayLast = null; S.relayErr = null; save(); render(); openSheet('<h2>✓ Synchro automatique activée</h2><div class="small">Dernière étape : envoie ce réglage à Scriptable (1 fois).</div><a class="btn orange block mt" href="' + esc(scriptableURL(false)) + '">Envoyer vers Scriptable ↗</a><div class="xs muted mt">Ensuite, chaque fois que ton automatisation « ' + esc(stepsState().scName || SHORTCUT_NAME) + ' » tourne (même iPhone verrouillé), tes pas arrivent ici sans rien coller.</div><button class="btn gray block" data-a="close">OK</button>'); },
    'relay-off': () => { const S = stepsState(); S.relay = null; S.relayLast = null; save(); render(); toast('Synchro automatique coupée (renvoie vers Scriptable pour l\'arrêter aussi là-bas)'); },
    'relay-test': () => { relayPull(true).then(n => toast(stepsState().relayErr ? '⚠️ ' + stepsState().relayErr : '✓ Relais joignable' + (n ? ' · ' + n + ' jour(s) reçu(s)' : ''))); },
    'outside-open': () => { state.ui._out = null; openOutside(); },
    'out-parse': () => { openOutside(($('#out-text') || {}).value || ''); },
    'out-step': el => { const O = state.ui._out; const it = O && O.items[+el.dataset.i]; if (!it || !it.e) return; const step = it.e.u === 'pièce' || it.e.u === 'tranche' ? 1 : 0.25; const u = Math.max(step, Math.round((it.units + step * (+el.dataset.d)) * 100) / 100); O.items[+el.dataset.i] = OutParse.make(it.text, it.e, u); openOutside(); },
    'out-add': () => { const O = state.ui._out; if (!O || !O.items.some(i => i.e)) return; const slot = ($('#out-slot') || {}).value || ''; const label = O.items.filter(i => i.e).map(i => (i.units % 1 ? fmtN(i.units, 2) : i.units) + ' ' + i.name).join(', ').slice(0, 80); doOutAdd(O.items.filter(i => i.e), label, slot); },
    'meal-skip': el => {
      const date = el.dataset.date, slot = el.dataset.slot;
      if (!el.dataset.force && (slot === 'din' || slot === 'dej')) {
        const pd = planDayFor(date); const m = pd && pd.meals.find(x => x.slot === 'din');
        const wr = slot === 'din' && m ? wasteRisk(m.tpl.id, date) : [];
        if (wr.length) { wasteSheet(wr, 'meal-skip', 'data-date="' + date + '" data-slot="' + slot + '"', 'sauter ce repas'); return; }
      }
      const r = dayRec(date); r.skip = r.skip || {}; r.skip[slot] = true; r.eaten[slot] = true; save(true); render();
      if (date === todayISO()) { state.ui._out = { text: '', items: [], slot }; openOutside(); } else { closeSheet(); toast('Repas marqué « hors-plan » ✓'); }
    },
    'table-open': () => openTable(),
    'tbl-slot': el => { state.ui._tbl.slot = el.dataset.v; openTable(); },
    'tbl-tog': el => { const S = state.ui._tbl; S.sel[el.dataset.id] = !S.sel[el.dataset.id]; refreshNamedSheet(); },
    'tbl-add': () => { const v = ($('#tbl-other') || {}).value || ''; const items = OutParse.parse(v).filter(i => i.e); if (!items.length) { toast('Pas reconnu : essaie un autre mot'); return; } items.forEach(i => { state.ui._tbl.sel[i.id] = true; }); openTable(); },
    'tbl-eat': () => { const A = state.ui._tblRes; if (!A) return; const items = A.plate.map(x => OutParse.make(x.e.n, x.e, x.units)); doOutAdd(items, 'À table : ' + A.plate.map(x => x.e.n.replace(/ \(.+\)$/, '')).join(', ').slice(0, 70), state.ui._tbl.slot && dayRec(todayISO()).eaten[state.ui._tbl.slot] ? '' : state.ui._tbl.slot); },
    'photo-open': () => { state.ui._photo = {}; openPhoto(); },
    'ai-copy': el => {
      const v = el.dataset.v; const txt = aiPrompt(true);
      const url = v === 'gemini' ? 'https://gemini.google.com/app' : v === 'chatgpt' ? 'https://chatgpt.com/' : 'https://claude.ai/new';
      const go = () => { state.ui._awaitAi = Date.now(); window.open(url, '_blank'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => { toast('Demande copiée ✓ Colle-la avec ta photo'); go(); }, () => { openSheet('<h2>Copie la demande</h2><textarea rows="8" readonly>' + esc(txt) + '</textarea><a class="btn block" href="' + url + '" target="_blank">Ouvrir l\'assistant ↗</a>'); });
      else openSheet('<h2>Copie la demande</h2><textarea rows="8" readonly>' + esc(txt) + '</textarea><a class="btn block" href="' + url + '" target="_blank">Ouvrir l\'assistant ↗</a>');
    },
    'ai-paste': async () => {
      let txt = '';
      try { txt = await navigator.clipboard.readText(); } catch (e) { }
      const r = parseAiReply(txt);
      if (r) { state.ui._photo = { res: r }; openPhoto(); return; }
      openSheet('<button class="icon-btn sheet-close" data-a="close">✕</button><h2>Colle la réponse de l\'IA</h2><textarea id="ai-txt" rows="6" placeholder="… MS-REPAS;640;32;70;22;Pâtes bolognaise"></textarea><button class="btn block" data-a="ai-parse">Lire la réponse</button>', 'aipaste');
    },
    'ai-parse': () => { const r = parseAiReply(($('#ai-txt') || {}).value); if (!r) { toast('Ligne MS-REPAS introuvable dans le texte'); return; } state.ui._photo = { res: r }; openPhoto(); },
    'ai-add': () => {
      const n = id => parseFloat(String(($('#' + id) || {}).value || '0').replace(',', '.')) || 0;
      const P = state.ui._photo || {}; const T = { kcal: n('ai-k'), p: n('ai-p'), c: n('ai-g'), f: n('ai-l') };
      if (!T.kcal) { toast('Calories manquantes'); return; }
      const r = dayRec(todayISO()); r.extras.push({ name: '📸 ' + ((P.res && P.res.plat) || 'Repas (photo)'), kcal: T.kcal, p: T.p, c: T.c, f: T.f, out: true });
      save(true); closeSheet(); render(); toast('✓ ' + fmtInt(T.kcal) + ' kcal ajoutées');
    },
    'ai-save': () => {
      const c = { provider: ($('#ai-prov') || {}).value || 'gemini', key: (($('#ai-key') || {}).value || '').trim(), model: (($('#ai-model') || {}).value || '').trim() };
      aiSave(c); render(); toast(c.key ? 'Clé enregistrée sur cet iPhone ✓' : 'Clé effacée');
    },
    'ai-clear': () => { aiSave({}); render(); toast('Clé effacée'); },
    'eximg-del': async el => { const k = el.dataset.k; try { await PhotoDB.del('ex-' + k); } catch (e) { } if (PHOTO_URLS['ex-' + k]) URL.revokeObjectURL(PHOTO_URLS['ex-' + k]); delete PHOTO_URLS['ex-' + k]; const box = el.closest('.exill'); if (box && EXILL[k]) box.outerHTML = exIllustration(EXILL[k]); toast('Dessin rétabli'); },
    'rescue-restore': () => {
      const raw = localStorage.getItem(STORE_KEY + '.rescue'); if (!raw) return;
      try { state = migrate(JSON.parse(raw)); save(true); localStorage.removeItem(STORE_KEY + '.rescue'); render(); toast('Données restaurées ✓'); }
      catch (e) { const blob = new Blob([raw], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'ma-seche-secours.json'; a.click(); toast('Restauration impossible : fichier de secours téléchargé (envoie-le moi).'); }
    },
    'rescue-drop': () => { localStorage.removeItem(STORE_KEY + '.rescue'); render(); },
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
    else if (c === 'rem-prep') { remState().prepAlerts = el.checked; save(); render(); }
    else if (c === 'loop-km') { const v = parseFloat(String(el.value).replace(',', '.')); if (v >= 2 && v <= 40) { loopState().dist = v; mapPanel(); } }
    else if (c === 'rem-wake') { if (el.value) { const r = remState(); r.presets[r.edit].wake = el.value; save(); render(); } }
    else if (c === 'gpx') { const f = el.files && el.files[0]; el.value = ''; if (f) importGPXFile(f); }
    else if (c === 'showexcl') { state.ui.showExcl = el.checked; save(); render(); }
    else if (c === 'pname') { state.profile.name = el.value.trim().slice(0, 20); save(); render(); }
    else if (c === 'log-at') { const L = state.ui._log; if (L && el.value) { const [hh, mm] = el.value.split(':').map(Number); L.at = hh * 60 + mm; } }
    else if (c === 'log-memo') { const L = state.ui._log; if (L) L.memo = el.value; }
    else if (c === 'log-photo') { const f0 = el.files && el.files[0]; el.value = ''; const L = state.ui._log; if (f0 && L) { try { L.photoTmp = await compressImage(f0, 1200); } catch (e) { L.photoTmp = f0; } L.memo = ($('#log-memo') || {}).value || L.memo; openLog(L.date, L.slot); } }
    else if (c === 'shop-split') { shopCfg().split = el.checked; state.ui._exp = null; save(true); render(); }
    else if (c === 'ai-photo') { const f = el.files && el.files[0]; el.value = ''; if (f) aiAnalyze(f); }
    else if (c === 'eximg') {
      const f = el.files && el.files[0]; const k = el.dataset.k; el.value = ''; if (!f) return;
      if (f.size > 12 * 1024 * 1024) { toast('Fichier trop lourd (max 12 Mo)'); return; }
      try {
        const blob = /gif/i.test(f.type) ? f : await compressImage(f, 900);
        await PhotoDB.put('ex-' + k, blob); if (PHOTO_URLS['ex-' + k]) URL.revokeObjectURL(PHOTO_URLS['ex-' + k]); PHOTO_URLS['ex-' + k] = URL.createObjectURL(blob);
        const box = el.closest('.exill'); if (box && EXILL[k]) box.outerHTML = exIllustration(EXILL[k]); else if (el.closest('.lp-list')) closeSheet(); toast('Image enregistrée ✓');
      } catch (err) { toast('Impossible d\'enregistrer l\'image.'); }
    }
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
  document.addEventListener('input', e => {
    if (e.target.dataset.c === 'portion-g' && state.ui._portion) { const g = parseFloat(e.target.value) || 0; state.ui._portion.g = g; const f = state.foods[state.ui._portion.code]; const im = $('#impact'); if (im && f) im.innerHTML = impactHTML(f, g); document.querySelectorAll('[data-a=portion-pick]').forEach(b => b.classList.toggle('on', +b.dataset.g === g)); }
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
    const rt = document.getElementById('rec-time'); if (rt && REC.on) rt.textContent = fmtDur(recElapsed());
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
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { mirrorSave(true); if (REC.on) { REC.hiddenAt = Date.now(); recPersist(true); } return; }
    if (REC.on && REC.hiddenAt && Date.now() - REC.hiddenAt > 60000) { REC.gaps++; toast('⚠️ Coupure de ' + Math.round((Date.now() - REC.hiddenAt) / 60000) + ' min : iOS a mis le GPS en pause (écran verrouillé).'); }
    REC.hiddenAt = 0;
    if (!state.ui._overlay) render();
    // V4.2 : plus de fenêtre surgissante pour les pas — synchro silencieuse
    relayPull(!!state.ui._awaitRelay); state.ui._awaitRelay = null;
    if (state.ui._awaitPaste && Date.now() - state.ui._awaitPaste < 180000) { state.ui._awaitPaste = null; toast('👟 Touche l\'indicateur de synchro pour coller tes pas'); }
    if (state.ui._awaitHist && Date.now() - state.ui._awaitHist < 180000) { state.ui._awaitHist = null; openSheet('<h2>📈 Importer l\'historique</h2><div class="small muted">Scriptable a copié ton historique de pas.</div><button class="btn orange block mt" data-a="steps-paste">↓ Coller l\'historique</button><button class="btn gray block" data-a="close">Plus tard</button>'); }
    const E = state.ui._exp; if (E && E.waiting) { E.waiting = false; E.i++; if (sheetOpen() && state.ui._sheet === 'express') openExpress(); }
    if (state.ui._awaitAi && Date.now() - state.ui._awaitAi < 900000 && state.ui._sheet === 'photo') { state.ui._awaitAi = null; toast('Copie la réponse de l\'IA puis touche « Coller la réponse »'); }
  });

  /* =====================================================================
   * DÉMARRAGE
   * ===================================================================== */
  window.addEventListener('pagehide', () => mirrorSave(true));
  const onScrollTop = () => document.documentElement.classList.toggle('scrolled', window.scrollY > 6); window.addEventListener('scroll', onScrollTop, { passive: true }); onScrollTop();
  const loadedAt = state.savedAt || 0, wasRescued = !!state.ui._rescued;
  document.addEventListener('click', e => { const a = e.target.closest('a[data-exp]'); if (!a) return; const E = state.ui._exp; const it = expressItems()[E ? E.i : 0]; if (it) { shopCfg().sent[it.r.l.id] = Date.now(); save(true); } if (E) E.waiting = true; }, true);
  if (state.ui._rescued) { state.ui._rescued = false; }
  else save();
  render();
  reconcileStorage(loadedAt, wasRescued);
  try { oneTimeShift1130(); } catch (e) { console.warn('décalage unique', e); }
  relayPull(true);
  if (window.caches) caches.keys().then(k => k.filter(n => n === 'ma-seche-tiles').forEach(n => caches.delete(n))).catch(() => {});
  setInterval(() => { if (document.visibilityState === 'visible') relayPull(false); }, 10 * 60000);
  loadPhotos().then(() => { if (Object.keys(PHOTO_URLS).length) render(); });
  setTimeout(() => { if (navigator.onLine !== false) ensureLeaflet(20000); }, 5000); // précharge la carte (mise en cache pour l'usage hors ligne)
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').then(reg => {
      reg.addEventListener('updatefound', () => { const nw = reg.installing; if (!nw) return; nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) toast('Nouvelle version téléchargée : ferme et rouvre l\'app pour l\'activer.'); }); });
    }).catch(() => {});
  }
  window.__app = { get state() { return state; }, render, remNotifList, scriptableURL, icsText, widgetPayload, get plan() { return plan; }, shoppingList: () => shoppingList(state, plan), get REC() { return REC; }, wasteRisk, shopPlan, OutParse };
})();
