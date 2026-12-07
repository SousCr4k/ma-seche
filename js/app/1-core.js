/* Ma sèche — js/app/1-core.js — cœur : état, migration, utilitaires, rendu, navigation
 * V5.5 (N3-17) : app.js découpé en scripts classiques chargés dans l'ordre (index.html) ; ils partagent la même portée globale.
 * Les fonctions sont déclarées dans les modules ; tout ce qui s'exécute au chargement est dans 8-main.js. */
'use strict';
  const STORE_KEY = 'seche.v1';
  const APP_VERSION = '5.8.0';
  const APP_LABEL = 'V5.8';
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const r0 = v => Math.round(v);
  const pn = n => String(n == null ? '' : n).replace(/^Delhaize\s+/i, '');
 // V5.1 : la marque du magasin n'est affichée qu'une fois, en haut
  const todayISO = () => fmtISO(new Date());
  const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  // V5.6 (V55-01) : LA fonction d'affichage des nombres : virgule décimale, espace fine insécable (U+202F) pour les milliers.
  const nf = (v, d) => { const k = Math.pow(10, d || 0), x = Math.round((+v || 0) * k) / k, s = String(Math.abs(x)).split('.'); return (x < 0 ? '-' : '') + s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f') + (s[1] ? ',' + s[1] : ''); };
  const fmtN = nf;
  const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  /* =====================================================================
   * ÉTAT & MIGRATION (V1 → V1.1 → V2 → V3, sans perte)
   * ===================================================================== */
  const OPTIMAL_WEEK = { dim: 'marche', lun: 'muscu', mar: 'marche2', mer: 'marche2', jeu: 'muscu', ven: 'repos', sam: 'muscu' };
 // V5.5 : A lundi, B jeudi (kot), C samedi (maison)
  const OPTIMAL_WEEK_V3 = { dim: 'repos', lun: 'muscu', mar: 'repos', mer: 'muscu', jeu: 'repos', ven: 'muscu', sam: 'marche' };
  function defaultState() {
    const start = upcomingSunday(todayISO());
    const seed = Math.floor(Math.random() * 1e9);
    return {
      v: 3, created: new Date().toISOString(), lastBackup: null,
      profile: { weightKg: 60, heightCm: 160, phase: 1, mode: 'seche', kcalAdjust: 0, protG: 128, fatG: 48, superplus: 'gratuite', programStart: start, autoCheapest: true, goalWeight: 55, maintenanceKcal: 2100, dial: 6, ratePct: 0.6, sex: 'h', startWeight: 60 },
      week: newWeekObj(start, seed, OPTIMAL_WEEK, {}, []), weekHist: [],
      stockHave: {}, priceOverrides: {}, macroOverrides: {}, off: {}, inventory: {}, urlOverrides: {}, month: { checked: {} },
      aisleOrder: RAYONS.map(r => r.id),
      sched: { targetWake: '07:30', sleepH: 8, waterGoal: 2400, vacuum: false },
      days: {}, log: {}, recoDismiss: {},
      sport: { plan: sportDefaults(), history: [], active: null, suggestions: [] },
      timers: [], flags: { v3week: true, v5snap: true, shift1130: 'done' },
      coach: { history: [], flags: {} }, body: { meas: {}, photos: [] }, trash: [], myRecipes: [], favFoods: {}, pauses: [],
      ui: { tab: 'today', theme: 'auto', day: null, storeMode: false, hideChecked: false, catFilter: 'tous', coursesView: 'liste', sportView: 'train', seenVersion: APP_VERSION, layout: 'v5', planView: 'repas', progView: 'poids' }
    };
  }
  /* V5.3 (R-01) : la semaine suit la règle de rotation (engine.js : generateDinners), plus le cycle fixe MONTH_CYCLE.
   * hist = soupers des semaines précédentes (pas deux fois le même plat en moins de 4 semaines). */
  function rotHist() { return (state && state.weekHist || []).filter(Array.isArray).slice(-8); }
 // 8 semaines en mémoire, 3 interdites
  function rotGen(seed, hist, fixed, prio) { return generateDinners(seed, Object.assign(rotOpts(state), { hist: hist || rotHist(), fixed, prio, urgent: stockUrgentIdx(state.week.start) })); }
 // V5.4 : prio = plat d'essai d'un aliment recoché
  function newWeekObj(start, seed, dayTypes, walkKm, hist) {
    const dinners = generateDinners(seed, { hist: hist || [], thuFresh: true });
    return { start, seed, cycle: null, rot: true, dinners, dayTypes: Object.assign({}, dayTypes), walkKm: Object.assign({}, walkKm || {}), subs: {}, checked: {}, force: {}, status: 'proposal', proposal: { dinners: dinners.slice(), m: null }, mealOv: {} }; // V5.4 : semaine proposée, à valider
  }
  function migrate(s) {
    // V5.4 (V53-05) : « tofu-boulgour » s'appelle maintenant « tofu-couscous » (semaine, historique, favoris, journal, frigo, notes)
    if (s && JSON.stringify(s).indexOf('tofu-boulgour') >= 0) s = JSON.parse(JSON.stringify(s).replace(/tofu-boulgour/g, 'tofu-couscous'));
    const d = defaultState();
    const fromVersion = s.v || 1;
    const oldModel = s.profile && !('phase' in s.profile);
    s.profile = Object.assign({}, d.profile, s.profile || {});
    if (oldModel) {
      s.profile.kcalAdjust = 0; s.profile.phase = 1; s.profile.mode = 'seche'; s.profile.protG = 128; s.profile.fatG = 48;
      ['pal', 'protPerKg', 'fatPerKg'].forEach(k => { delete s.profile[k]; }); // V5.2 (N4-07) : l'âge est gardé
    }
    const hadCycle = !!(s.week && 'cycle' in s.week);
    const hadStatus = !!(s.week && s.week.status); // V5.4
    s.week = Object.assign({}, d.week, s.week || {});
    if (!hadCycle) s.week.cycle = null; // semaine créée avant la V3.2 : le cycle du mois démarre à la semaine suivante
    s.week.dayTypes = Object.assign({ dim: 'repos', sam: 'repos' }, s.week.dayTypes || {});
    if (s.week.dinners) s.week.dinners = s.week.dinners.map(id => ({ 'saumon-pdt': 'sardines-pdt', 'cabillaud-puree': 'colin-puree', 'cabillaud-tomate': 'colin-tomate' }[id] || id));
    s.weekHist = (s.weekHist || []).filter(Array.isArray).slice(-8); // V5.3 : historique de la rotation (8 semaines)
    if (!(s.week.dinners || []).every(id => DINNERS.find(x => x.id === id)) || (s.week.dinners || []).length !== 5) s.week.dinners = generateDinners(s.week.seed || 1, { hist: s.weekHist, thuFresh: !(s.shop && s.shop.split === false) });
    s.week.subs = s.week.subs || {}; s.week.checked = s.week.checked || {}; s.week.force = s.week.force || {};
    s.stockHave = s.stockHave || {}; s.priceOverrides = s.priceOverrides || {}; s.macroOverrides = s.macroOverrides || {}; s.off = s.off || {}; s.inventory = s.inventory || {}; s.urlOverrides = s.urlOverrides || {}; s.month = s.month || { checked: {} }; s.month.checked = s.month.checked || {};
    const known = RAYONS.map(r => r.id);
    s.aisleOrder = (s.aisleOrder || []).filter(id => known.indexOf(id) >= 0);
    known.forEach(id => { if (s.aisleOrder.indexOf(id) < 0) s.aisleOrder.push(id); });
    s.sched = Object.assign({}, d.sched, s.sched || {});
    s.days = s.days || {}; s.log = s.log || {}; s.recoDismiss = s.recoDismiss || {};
    s.sport = Object.assign({}, d.sport, s.sport || {});
    if (!Array.isArray(s.sport.plan) || !s.sport.plan.length) s.sport.plan = sportDefaults();
    // V5.2 (N3-15) : les 2 exercices de jambes rejoignent ton programme (désactivés : c'est toi qui choisis de les activer)
    if (!s.flags || !s.flags.legs52) { LEG_IDS.forEach(id => { if (!s.sport.plan.some(e => e.id === id)) { const d = SPORT_DEFAULT.find(e => e.id === id); if (d) s.sport.plan.push(JSON.parse(JSON.stringify(d))); } }); s.flags = s.flags || {}; s.flags.legs52 = true; }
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
    // V5.5 (SP-01 à SP-12) : séances A · B · C (kot sans poids / maison 12 kg), échelles, sac à dos ; plus de hollow jambes tendues
    s.sport.v55 = Object.assign({ levels: {}, pending: [], bag: { bottles: 2, base: 1 }, safety: {}, voice: true, loads: [], bottleHint: false, place: null }, s.sport.v55 || {});
    (s.sport.plan || []).forEach(e => { if (e.kind === 'circuit' && e.stations) e.stations.forEach(st => { if (st.key === 'hollow') { st.name = 'Dead bug'; st.variants = DEADBUG_VARIANTS.slice(); } }); });
    // V5.5 (M-01 à M-17) : réglages de marche, objectif de pas fixe pendant la sèche
    s.mealFavs = s.mealFavs || []; // V5.5 (C-02) : repas habituels
    s.walk = Object.assign({ voiceEvery: 1000, zone: { on: false, lat: null, lon: null, r: 300 }, goals: { weekKm: 20, monthKm: 80 } }, s.walk || {});
    s.steps = s.steps || {}; if (s.steps.fixed == null) { s.steps.fixed = true; s.steps.fixedGoal = s.steps.fixedGoal || 10000; }
    if (!s.flags.sp55) {
      const dt = s.week.dayTypes || {};
      if (['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'].every(k => (dt[k] || 'repos') === OPTIMAL_WEEK_V3[k])) s.flags.week55next = true; // V5.6 (V55-02) : la semaine en cours garde ses 7 types de jours ; le calendrier A · B · C s'applique à la semaine suivante (ou dès maintenant si tu le demandes)
      s.flags.sp55 = true;
    }
    const seenBefore = s.ui && s.ui.seenVersion;
    s.ui = Object.assign({}, d.ui, s.ui || {});
    // mise à jour depuis une version précédente : on affichera la bannière « Mise à jour installée »
    s.ui.seenVersion = seenBefore || (fromVersion < 3 ? 'old' : APP_VERSION);
    if (s.ui.seenVersion !== APP_VERSION) s.ui.tab = 'today'; // 1er lancement après mise à jour : on ouvre sur la bannière
    if (s.ui.tab === 'catalogue') { s.ui.tab = 'courses'; s.ui.coursesView = 'catalogue'; }
    if (['today', 'repas', 'courses', 'sport', 'reglages', 'journal', 'plan', 'progres'].indexOf(s.ui.tab) < 0) s.ui.tab = 'today';
    // V5.0 : coach adaptatif, corps, journal, recettes perso, pauses — rien n'est retiré, on ajoute
    s.coach = s.coach && typeof s.coach === 'object' ? s.coach : {}; s.coach.history = Array.isArray(s.coach.history) ? s.coach.history : []; s.coach.flags = s.coach.flags || {};
    s.body = s.body || {}; s.body.meas = s.body.meas || {}; s.body.photos = Array.isArray(s.body.photos) ? s.body.photos : [];
    s.trash = Array.isArray(s.trash) ? s.trash.filter(t => t && t.at && Date.now() - t.at < 30 * 864e5) : [];
    s.myRecipes = Array.isArray(s.myRecipes) ? s.myRecipes : []; s.favFoods = s.favFoods || {}; s.pauses = Array.isArray(s.pauses) ? s.pauses : [];
    s.week.locked = s.week.locked || {}; s.week.manual = Array.isArray(s.week.manual) ? s.week.manual : [];
    if (!s.ui.layout) s.ui.layout = 'v5';
    if (!s.ui.planView) s.ui.planView = 'repas'; if (!s.ui.progView) s.ui.progView = 'poids';
    if (s.profile.ratePct == null) s.profile.ratePct = 0.6;
    if (s.profile.startWeight == null) { const ws = Object.keys(s.log || {}).sort().filter(d => s.log[d].w > 0); s.profile.startWeight = ws.length ? s.log[ws[0]].w : s.profile.weightKg; }
    if (!s.profile.sex) s.profile.sex = 'h';
    if (!s.flags.v5snap) { // V5.0 : les repas déjà loggés des semaines passées comptent pour la dépense mesurée
      Object.keys(s.days).forEach(d => {
        const r = s.days[d]; if (!r || r.snapPlan || !r.log) return; const m = { kcal: 0, p: 0, c: 0, f: 0 }; let n = 0;
        Object.keys(r.log).forEach(sl => { const lg = r.log[sl]; if (!lg || !r.eaten || !r.eaten[sl] || (r.skip && r.skip[sl]) || lg.kcal == null) return; n++; m.kcal += lg.kcal; m.p += lg.p || 0; m.c += lg.c || 0; m.f += lg.f || 0; });
        if (!n) return; const wk = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'][parseDate(d).getDay()];
        r.snapPlan = m; r.snapCov = Math.round(n / slotsFor(wk).length * 100) / 100; r.snapPartial = wk === 'dim' || wk === 'ven';
      });
      s.flags.v5snap = true;
    }
    // V5.2 (N1-05) : le journal n'est JAMAIS effacé, quel que soit son âge (l'ancienne purge des jours de plus de 90 jours est supprimée).
    if (!s.flags.v52) {
      // V5.2 (N2-02) : la Phase 2 retire désormais 100 kcal PAR-DESSUS tes cibles personnalisées. Avant, elle était ignorée
      // quand tu en avais : on compense une fois pour que tes cibles de ce jour restent exactement les mêmes.
      const pf = s.profile; if (pf.phase === 2 && pf.customKcal) ['repos', 'muscu', 'marche'].forEach(t => { if (pf.customKcal[t] > 0) pf.customKcal[t] += 100; });
      s.flags.v52 = true;
    }
    if (!s.flags.v52from) s.flags.v52from = todayISO(); // V5.2 (N2-03) : nouvelle règle « journée complète » à partir d'aujourd'hui
    s.rawCooked = s.rawCooked || {}; // V5.2 (N2-12) : ton choix cru / cuit par aliment, pour la saisie en texte libre
    if (!s.flags.v53) {
      // V5.3 : la semaine EN COURS ne change pas (tes courses sont faites) ; la rotation démarre à la semaine suivante.
      // L'ancien filtre « ≤ 15 min » devient « Express (≤ 20 min) » (temps réalistes pour un débutant, R-03).
      if (s.ui && s.ui.rf && s.ui.rf.t === 15) s.ui.rf.t = 20;
      s.flags.v53 = true;
    }
    if (!s.flags.v54) {
      // V5.4 : « Mes aliments » reprend tes exclusions de l'assistant (thon, charcuterie, porc…) ; la semaine EN COURS
      // est considérée comme validée (tes courses sont faites) ; le rythme visé est plafonné à 0,8 % par semaine.
      s.prefs = s.prefs || { foods: {}, dishes: {}, unlock: {} };
      (s.profile.exclusions || []).forEach(x => ({ thon: ['thon'], 'charcuterie industrielle': ['jambon', 'lardons', 'bacon', 'saucisse', 'salami', 'chorizo'], porc: ['jambon', 'lardons', 'bacon', 'saucisse', 'salami', 'chorizo'], saumon: ['saumon'], crevettes: ['crevettes'], 'œufs': ['oeufs'], tofu: ['tofu', 'tofu-en-lamelles'] }[x] || []).forEach(k => { s.prefs.foods[k] = { st: 'off', src: 'profil' }; }));
      s.flags.v54 = true;
    }
    s.prefs = s.prefs || {}; s.prefs.foods = s.prefs.foods || {}; s.prefs.dishes = s.prefs.dishes || {}; s.prefs.unlock = s.prefs.unlock || {};
    if (!hadStatus) { s.week.status = 'validated'; s.week.valid = { at: new Date().toISOString(), auto: true, migrated: true }; s.week.proposal = { dinners: (s.week.dinners || []).slice(), m: null }; s.week.mealOv = {}; } // semaine en cours d'une ancienne version : courses faites
    s.week.mealOv = s.week.mealOv || {};
    if (s.profile.ratePct > 0.8) s.profile.ratePct = 0.8; // V5.4 : vitesse de perte limitée à 0,8 % du poids par semaine
    s.v = 3;
    return s;
  }
  function load() {
    let raw = null;
    try { raw = localStorage.getItem(STORE_KEY); if (!raw) { const f = migrate(defaultState()); f.flags.fresh = true; return f; } return migrate(JSON.parse(raw)); }
    catch (e) {
      // V4.2 : jamais de perte silencieuse — copie brute de secours avant de repartir à zéro
      console.warn('Ma sèche : données illisibles, copie de secours conservée', e);
      try { if (raw) localStorage.setItem(STORE_KEY + '.rescue', raw); } catch (e2) { }
      const d = defaultState(); d.ui._rescued = true; return d;
    }
  }
  function noTemp(k, v) { return k && k[0] === '_' ? undefined : v; }
  function save(now) {
    state.savedAt = Date.now();
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state, noTemp)); }
    catch (e) { toast('Mémoire pleine : rien n\'a été effacé. Exporte une sauvegarde (Moi → Données).'); }
    mirrorSave(now); // V4.2 : copie miroir IndexedDB (sécurité si iOS ferme l'app brutalement)
  }
  /* ---------- Photos (IndexedDB → URL locales) ---------- */
  const PHOTO_URLS = {};
  async function loadPhotos() {
    try { const keys = await PhotoDB.keys(); for (const k of keys) { const b = await PhotoDB.get(k); if (b) PHOTO_URLS[k] = URL.createObjectURL(b); } } catch (e) { /* pas d'IndexedDB */ }
    if (PHOTO_URLS['rec-tofu-boulgour'] && !PHOTO_URLS['rec-tofu-couscous']) PHOTO_URLS['rec-tofu-couscous'] = PHOTO_URLS['rec-tofu-boulgour']; // V5.4 (V53-05) : ta photo suit le plat renommé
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
  function syncScrollLock() {
    const sheet = document.getElementById('sheet');
    const open = (sheet && !sheet.classList.contains('hidden')) || !!document.querySelector('.full');
    const html = document.documentElement;
    if (open && _lockY === null) {
      _lockY = window.scrollY;
      document.body.style.top = -_lockY + 'px';
      html.classList.add('scroll-lock');
    } else if (!open && _lockY !== null) {
      html.classList.remove('scroll-lock');
      document.body.style.top = '';
      window.scrollTo(0, _lockY);
      _lockY = null;
    }
  }
  function openSheet(html, name) { state.ui._sheet = name || null; $('#sheet-card').innerHTML = '<div class="grab"></div>' + html; $('#sheet').classList.remove('hidden'); $('#sheet-card').scrollTop = 0; syncScrollLock(); }
  function closeSheet() { state.ui._sheet = null; $('#sheet').classList.add('hidden'); $('#sheet-card').innerHTML = ''; syncScrollLock(); }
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
  /* V5.5 (UX-05) : une seule ligne grise par carte ; les explications vont dans un ⓘ qui ouvre un menu */
  function infoBtn(title, text) { return '<button class="icon-btn info-btn" data-a="info" data-t="' + esc(title) + '" data-x="' + esc(text) + '" aria-label="Explications : ' + esc(title) + '">' + ic('info') + '</button>'; }
  const EMO_IC = {"✕": "x", "＋": "plus", "✓": "check", "−": "minus", "▦": "scan", "↓": "down", "✎": "edit", "⏱": "timer", "⚙": "gear", "🍽": "plate", "▶": "play", "🗑": "trash", "⏸": "pause", "📖": "book", "↻": "refresh", "👨\u200d🍳": "pot", "↑": "up", "⌄": "chevD", "■": "stop", "☐": "square", "🛒": "cart", "📸": "cam", "→": "chevR", "🔍": "search", "🗓": "calendar", "●": "rec", "⇩": "down", "🎙": "mic", "⇅": "swap", "📲": "share", "📦": "box", "↩": "undo", "⭐": "star", "🏷️": "tag", "⇄": "swap", "←": "chevL", "🔀": "swap", "⏭": "skip", "🔁": "refresh", "🗺": "map", "◎": "target", "🍳": "pot", "📍": "pin", "💾": "save", "📋": "copy", "📷": "cam", "🖼": "image", "📤": "share", "📌": "pin", "🎲": "refresh", "🔄": "refresh", "☰": "list", "◐": "moon", "☀️": "sun", "🎤": "mic", "🔔": "bell", "🗺️": "map", "✏️": "edit", "🗑️": "trash", "⚙️": "gear"};
  function lpItem(icon, label, attrs, sub) { return '<button class="lp-it" ' + attrs + '><span class="lp-ic">' + (EMO_IC[icon] ? ic(EMO_IC[icon]) : icon) + '</span><span class="grow"><b>' + label + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span><span class="chev">›</span></button>'; }
  function openLpMenu(el) {
    const kind = el.dataset.lp; let title = '', items = '';
    if (kind === 'jline') { openQtySlider(el.dataset.date, +el.dataset.i); return; }
    if (kind === 'wkdin') { openXchg(el.dataset.k); return; } // V5.4 : échanger deux soirs (appui long dans « Ma semaine »)
    if (kind === 'wdg') {
      const k = el.dataset.w; const c = widgetCfg(); const i = c.order.indexOf(k);
      openSheet('<div class="lp-head"><span class="kicker">Bloc</span><h2>' + esc(WIDGETS[k] || k) + '</h2></div><div class="lp-list">' +
        lpItem('📌', 'Épingler tout en haut', 'data-a="wdg-pin" data-w="' + k + '"') + (i > 0 ? lpItem('↑', 'Monter', 'data-a="wdg-move" data-w="' + k + '" data-d="-1"') : '') + (i < c.order.length - 1 ? lpItem('↓', 'Descendre', 'data-a="wdg-move" data-w="' + k + '" data-d="1"') : '') +
        lpItem('🙈', 'Masquer ce bloc', 'data-a="wdg-hide" data-w="' + k + '"') + lpItem('⚙︎', 'Personnaliser l\'écran', 'data-a="wdg-edit"') + '</div><button class="btn gray block mt" data-a="close">Fermer</button>', null);
      return;
    }
    if (kind === 'shop') {
      const id = el.dataset.id; const pr = getProduct(id, state); const cfg = shopCfg(); const SP = shopPlan(); const r = SP.rows.find(x => x.l.id === id);
      title = pn(pr.n);
      items = lpItem('🚫', 'Indisponible en rayon → remplaçant prêt', 'data-a="rupture" data-id="' + id + '"', '2–3 options, seule cette ligne change') +
        lpItem('💶', 'Corriger le prix', 'data-a="editprice" data-id="' + id + '"', (pr.st === 'e' ? 'prix estimé' : pr.st === 'u' ? 'corrigé par toi' : 'relevé le ' + fmtDayDate(pr.stDate)) + ' · ' + euro(pr.pr)) +
        lpItem('📦', r && r.l.have ? 'Remettre « À acheter »' : 'Basculer en « Déjà en stock »', 'data-a="have-toggle" data-id="' + id + '"') +
        (cfg.split && r && (r.p1 || r.p2) ? lpItem('🔀', r.p1 ? 'Déplacer vers jeudi (course 2)' : 'Déplacer vers lundi (course 1)', 'data-a="shop-move" data-id="' + id + '" data-to="' + (r.p1 ? 2 : 1) + '"') : '') +
        lpItem('🧾', 'Fiche nutrition', 'data-a="prod" data-id="' + id + '"') +
        '<a class="lp-it" href="' + esc(productLink(id).url) + '" target="_blank" rel="noopener"><span class="lp-ic">🛒</span><span class="grow"><b>Ouvrir sur Delhaize</b><small>' + (productLink(id).kind === 'search' ? 'recherche exacte' : 'lien direct') + '</small></span><span class="chev">↗</span></a>';
    } else if (kind === 'meal') {
      const date = el.dataset.date, slot = el.dataset.slot; const pd = planDayFor(date); const meal = pd && pd.meals.find(m => m.slot === slot); if (!meal) return;
      const rec = dayRec(date); const i = daysBetween(state.week.start, date); const key = DAY_KEYS[i];
      title = SLOT_NAMES[slot] + ' · ' + mealTitle(meal);
      const pt = prepTimes(meal, date);
      items = (slot === 'din' && key ? lpItem('⇄', 'Changer ce plat', 'data-a="swap-open" data-k="' + key + '"', 'avec contrôle de péremption') :
        slot === 'dej' && i > 0 ? lpItem('⇄', 'Changer ce plat', 'data-a="swap-open" data-k="' + DAY_KEYS[i - 1] + '"', 'c\'est le reste du souper de la veille : on change ce souper') :
          lpItem('🍽', 'Changer : je mange autre chose', 'data-a="meal-skip" data-date="' + date + '" data-slot="' + slot + '"', 'avec contrôle de péremption')) +
        (slot === 'din' && key && i < 5 ? lpItem('🎲', 'Proposer un autre souper', 'data-a="regen-din" data-k="' + key + '"', 'au hasard, en gardant variété et fraîcheur') + lpItem('📌', state.week.locked && state.week.locked[key] ? 'Désépingler ce souper' : 'Épingler ce souper', 'data-a="lock-din" data-k="' + key + '"', '« Tout regénérer » ne le changera pas') : '') +
        lpItem('📋', 'Détail des ingrédients & temps de prépa', 'data-a="mealsheet" data-date="' + date + '" data-slot="' + slot + '"', pt ? 'prépa ' + pt.prep + ' min · cuisson ' + pt.cook + ' min' : '') +
        lpItem(rec.eaten[slot] ? '✎' : '＋', rec.eaten[slot] ? 'Modifier ce repas noté' : 'Noter ce repas (mangé)', 'data-a="log-open" data-date="' + date + '" data-slot="' + slot + '"', 'préparation, quantité, note, favori') +
        (rec.missed && rec.missed[slot] ? lpItem('↩︎', 'Finalement pas « pas mangé »', 'data-a="meal-unmissed" data-date="' + date + '" data-slot="' + slot + '"', 'le repas redevient « prévu »') : lpItem('🚫', 'Je n\'ai pas mangé', 'data-a="meal-missed" data-date="' + date + '" data-slot="' + slot + '"', '0 kcal pour ce repas · rien ne glisse · annulable')) +
        (date === todayISO() && unloggedToday().length ? lpItem('⏭', 'Reporter les repas non pris à demain (+1 jour)', 'data-a="postpone-day"', unloggedToday().length + ' repas · toute la suite de la semaine glisse d\'un jour · confirmation demandée') : '');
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
    if (!pd && rec && rec.snapPlan) { m.kcal += rec.snapPlan.kcal; m.p += rec.snapPlan.p; m.c += rec.snapPlan.c; m.f += rec.snapPlan.f; return m; } // V5 : semaines passées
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
  /* =====================================================================
   * RENDU PRINCIPAL
   * ===================================================================== */
  function render() {
    applyUserExclusions(); expirePromos(todayISO());
    if (daysBetween(state.week.start, todayISO()) >= 7) { const nx = prepareNextWeek(); save(true); setTimeout(() => toast('🗓 Ta semaine du ' + fmtDayDate(nx) + ' est prête : à valider avant lundi 8 h'), 300); } // V5.4
    stockPrep(); // V5.7 : stock en lots à jour, produits à finir (ST-30) pour une semaine encore à valider
    plan = buildWeek(state);
    if (syncFromCoach()) plan = buildWeek(state);
    weekAuto(); // V5.4 : validation automatique le lundi à 8 h
    RECO = recommendations(state);
    snapshotDays();
    applyTheme();
    normTab();
    const tab = state.ui.tab;
    let body = '';
    if (tab === 'today') body = isV5() ? viewTodayV5() : viewToday();
    else if (tab === 'journal') body = viewJournal();
    else if (tab === 'plan') body = viewPlan();
    else if (tab === 'progres') body = viewProgres();
    else if (tab === 'repas') body = viewRepas();
    else if (tab === 'courses') body = viewCourses();
    else if (tab === 'sport') body = viewSport();
    else body = viewReglages();
    const tabs = [['today', 'Aujourd\'hui'], ['repas', 'Repas'], ['courses', 'Courses'], ['sport', 'Sport'], ['reglages', 'Réglages']];
    const nav = isV5() ? navV5(tab) : '<nav class="tabs">' + tabs.map(t => '<button class="' + (tab === t[0] ? 'on' : '') + '" data-a="tab" data-t="' + t[0] + '">' + ICONS[t[0]] + (t[0] === 'sport' && state.sport.active ? '<span class="dot-live"></span>' : '') + '<span>' + t[1] + '</span></button>').join('') + '</nav>';
    const changed = render._lastTab !== tab; render._lastTab = tab;
    const keepY = changed ? 0 : window.scrollY; // V4.3 : on ne remonte jamais en haut sur une simple action
    $('#app').innerHTML = '<div class="' + (changed ? 'view' : '') + '">' + body + '</div>' + nav;
    const tbar = document.querySelector('#app main .totalbar:not(.inpage)'); if (tbar) $('#app').appendChild(tbar); // V5.5 (S-01) : la barre fixe ne glisse pas avec la page
    fitNav(); requestAnimationFrame(fitNav);
    if (!changed && Math.abs(window.scrollY - keepY) > 1) window.scrollTo(0, keepY);
    if (state.ui._flash) { const f = state.ui._flash; state.ui._flash = null; document.querySelectorAll('[data-flash="' + f + '"]').forEach(el => { el.classList.add('flash'); }); }
    const subTab = tab === 'plan' ? (state.ui.planView || 'repas') : tab;
    if (subTab === 'courses' && state.ui.coursesView === 'catalogue') applyCatalogueFilter();
    if ((subTab === 'sport' && state.ui.sportView === 'progress') || (tab === 'progres' && (state.ui.progView || 'poids') === 'poids')) bindChart();
    renderOverlay();
    refreshNamedSheet();
    tick();
  }
  /* V5.5 (S-02) : si les noms des onglets ne tiennent pas (petit écran, texte agrandi), seul l'onglet ouvert garde son nom */
  function fitNav() {
    const n = document.querySelector('nav.tabs.v5'); if (!n) return;
    n.classList.remove('compact');
    if ([...n.querySelectorAll('button:not(.plus-tab) span:not(.dot-live)')].some(sp => sp.getBoundingClientRect().width > sp.parentElement.getBoundingClientRect().width + 0.5)) n.classList.add('compact');
    n.classList.remove('tiny'); if (n.scrollWidth > n.clientWidth + 1 || n.getBoundingClientRect().right > document.documentElement.clientWidth) n.classList.add('tiny');
  }
  function header(title, sub, acts) {
    const needBackup = daysSince(state.lastBackup) > 7;
    const TT = { Repas: 'Mes <span class="or">repas</span>', Courses: 'Mes <span class="or">courses</span>', Sport: 'Mon <span class="or">sport</span>', 'Réglages': '<span class="or">Réglages</span>', Moi: '<span class="or">Moi</span>', Journal: 'Mon <span class="or">journal</span>', 'Progrès': 'Mes <span class="or">progrès</span>', Recettes: 'Mes <span class="or">recettes</span>' };
    return '<header class="head grad"><div class="grow"><h1>' + (TT[title] || title) + '</h1>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div><div class="acts">' + (acts || '') +
      '<button class="icon-btn ' + (needBackup ? 'warn' : '') + '" data-a="export" aria-label="Sauvegarder">' + ic('save') + '</button></div></header>';
  }
  function versionBanner() {
    if (state.ui.seenVersion === APP_VERSION) return '';
    return '<div class="new-banner"><b>✓ Mise à jour ' + APP_LABEL + ' installée · tes données et réglages sont conservés</b><ul>' +
      '<li><b>Budget des courses</b> par tranches de 5 € (Plan → Courses, Moi) : la semaine proposée est construite pour le tenir, sans toucher à la sèche (protéines, énergie, lipides, règles). Trop bas ? L\'app te dit le minimum.</li>' +
      '<li><b>L\'eau par bouteille</b> : un rappel par bouteille (1,5 L par défaut) au lieu de 7 par jour ; « Bouteille vidée ✓ » dans Aujourd\'hui.</li>' +
      '<li><b>Scan refait</b> : code inconnu → recherche dans ta liste de courses et tous les articles ; nombre, poids par unité, date au toucher (+3 j, +7 j, +1 mois…), plusieurs lots sans rescanner.</li>' +
      '<li>Les restes cuits restent dans le stock jusqu\'au dîner du lendemain ; « Ne pas ajouter » pour une alerte de régime ; lignes du stock plus compactes.</li></ul>' +
      '<button class="btn sm mt" data-a="seenversion">OK</button></div>';
  }
  /* ---------------------------------------------------------------------
   * ONGLET REPAS
   * --------------------------------------------------------------------- */
  function currentDayKey() {
    if (state.ui.day && DAY_KEYS.indexOf(state.ui.day) >= 0) return state.ui.day;
    const i = daysBetween(state.week.start, todayISO());
    return i >= 0 && i < DAY_KEYS.length ? DAY_KEYS[i] : 'dim';
  }
  function modeLabel() { const pf = state.profile; return pf.mode === 'maintien' ? 'pause maintien' : pf.mode === 'reverse' ? 'sortie de sèche' : 'Phase ' + (pf.phase === 2 ? 2 : 1); }
  /* V5.5 (UX-02) : nom simple dans les repas (« Cannelle », « Skyr ») ; la marque et le meilleur choix restent dans Courses */
  function ingName(pr) { return pr && pr.s && !pr.user ? pr.s : pn(pr ? pr.n : ''); }
  /* V4.3 : le nom du plat suit le remplaçant (ex. « Crevettes tomate-paprika… ») */
  /* V5.1 : le titre suit l'ingrédient réellement choisi (remplacement manuel, rupture OU meilleur choix automatique) */
  const TITLE_WORD = { 'fb-sl': 'fromage blanc', 'skyr-sl': 'skyr', skyr: 'skyr', 'skyr-arla': 'skyr', 'soja-yaourt': 'yaourt soja', 'ff-maigre': 'fromage frais', 'ff-bio': 'fromage frais', yaourt: 'yaourt', grec: 'yaourt grec',
    spaghetti: 'spaghetti', pipe: 'pâtes', basmati: 'riz', jasmin: 'riz', couscous: 'couscous', 'couscous-compl': 'couscous complet', tofu: 'tofu', 'tofu-lam': 'tofu', tempeh: 'tempeh',
    sardines: 'sardines', 'sardines-dlz': 'sardines', maquereau: 'maquereau', 'maquereau-nat': 'maquereau', dinde: 'dinde', 'poulet-filet': 'poulet', 'poulet-aig': 'poulet', 'poulet-cubes': 'poulet', 'poulet-cuisse': 'poulet',
    sebaste: 'sébaste', 'cabillaud-f': 'cabillaud', 'cabillaud-s': 'cabillaud', 'cabillaud-s675': 'cabillaud', 'colin-s': 'colin', 'pangasius-s': 'pangasius', banane: 'banane', pomme: 'pomme', gala: 'pomme', mandarine: 'mandarine', orange: 'orange',
    'hv-s': 'haricots verts', 'haricot-pr': 'haricots verts', 'brocoli-s': 'brocoli', 'brocoli-f': 'brocoli', 'epinard-s': 'épinards', 'pois-s': 'petits pois', 'carotte-s': 'carottes', carotte: 'carottes', 'choufleur-s': 'chou-fleur', courgette: 'courgette', poivron: 'poivron',
    'lent-corail': 'lentilles corail', 'lent-rouges-bio': 'lentilles corail', 'lent-vertes': 'lentilles vertes', pchiche: 'pois chiches', 'pchiche-bio': 'pois chiches', framboise: 'framboises', 'framboise-s': 'framboises', 'fruitsrouges-s': 'fruits rouges' };
  /* ---------- Open Food Facts ---------- */
  const ALLERGEN_FR = { 'en:gluten': 'gluten', 'en:milk': 'lait', 'en:eggs': 'œufs', 'en:fish': 'poisson', 'en:soybeans': 'soja', 'en:peanuts': 'arachides', 'en:nuts': 'fruits à coque', 'en:mustard': 'moutarde', 'en:celery': 'céleri', 'en:sesame-seeds': 'sésame', 'en:sulphur-dioxide-and-sulphites': 'sulfites', 'en:crustaceans': 'crustacés', 'en:molluscs': 'mollusques', 'en:lupin': 'lupin' };
  /* =====================================================================
   * ACTIONS
   * ===================================================================== */
  const today = () => todayISO();
  /* V5.2 (N4-06) : UNE seule fonction modifie l'ajustement — boutons ±50, conseils, bilan du coach.
   * Mêmes limites partout : ±800 kcal au total, et jamais un jour sous ton plancher. Un ajustement déjà hors des
   * bornes (ancienne version) n'est jamais « ramené » d'un coup : seul le pas demandé est appliqué, s'il va dans le bon sens. */
  const ADJ_LIMIT = 800;
  function applyAdjust(d, opts) {
    const pf = state.profile; const cur = pf.kcalAdjust || 0; opts = opts || {};
    let next = opts.reset ? 0 : cur + d;
    if (next > ADJ_LIMIT && next > cur) next = Math.max(cur, ADJ_LIMIT);
    if (next < -ADJ_LIMIT && next < cur) next = Math.min(cur, -ADJ_LIMIT);
    let floorHit = false;
    if (next < cur) {
      const fl = Math.max(KCAL_FLOOR, pf.kcalFloor || 0);
      const minBase = Math.min.apply(null, ['repos', 'muscu', 'marche'].map(t => dayTargets(state, t).base));
      const lowest = Math.ceil((fl - minBase) / 25) * 25;
      if (next < lowest) { next = Math.min(cur, lowest); floorHit = true; }
    }
    const applied = next - cur;
    if (applied) pf.kcalAdjust = next;
    if (!opts.silent) toast(applied ? (applied > 0 ? '+' : '−') + Math.abs(applied) + ' kcal/jour (ajustement total ' + (next > 0 ? '+' : next < 0 ? '−' : '') + Math.abs(next) + ')' + (floorHit ? ' · limité par ton plancher' : '') : floorHit ? 'Plancher de ' + fmtInt(Math.max(KCAL_FLOOR, pf.kcalFloor || 0)) + ' kcal atteint : rien à baisser' : 'Limite de ±' + ADJ_LIMIT + ' kcal atteinte');
    return applied;
  }
  function applyRecoAction(act) {
    const [k, v] = act.split(':');
    if (k === 'phase') { state.profile.phase = +v; toast('Phase ' + v + ' : ' + (+v === 2 ? '−100 kcal sur toutes tes cibles' : 'décalage de phase retiré') + ' · tes ajustements sont gardés'); } // V5.2 (N2-02) : rien n'est remis à 0
    else if (k === 'adj') { applyAdjust(+v); return; }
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
    toast(m === 'maintien' ? 'Pause maintien : ' + fmtInt(maintienKcal(pf, 'repos', state.week.dayTypes)) + ' kcal les jours de repos (' + (pf.tdeeLive ? 'ta dépense mesurée' : 'ta maintenance estimée') + ')' : m === 'reverse' ? 'Sortie de sèche : +100 kcal par semaine' : 'Retour à la sèche');
  }
  const A = {
    /* V4.1 : préparation, historique des pas, boucles */
    'prep-start': el => startPrep(el.dataset.date, el.dataset.slot),
    'prep-stop': () => { state.prep = null; state.timers = (state.timers || []).filter(t => t.id !== 'prep'); save(); render(); },
    'steps-hist': () => openStepsHist(),
    'sthist-days': el => { state.ui.stepsHistDays = +el.dataset.v; save(); openStepsHist(); },
    'sthist-import': () => { state.ui._awaitHist = Date.now(); location.href = 'scriptable:///run/' + encodeURIComponent(SCRIPT_NAME) + '?export=pas'; },
    'loop-open': () => openLoops(),
    /* V5.5 — marche (M-01 à M-17) */
    'loop-mode': el => { loopState().mode = el.dataset.v; loopState().res = []; mapPanel(); loopDraw(false); },
    'loop-min': el => { loopState().min = +el.dataset.v; mapPanel(); },
    'loop-via': () => { const L = loopState(); L.pick = L.pick === 'via' ? 'start' : 'via'; mapPanel(); },
    'loop-via-clear': () => { const L = loopState(); L.via = null; L.pick = 'start'; loopDraw(false); mapPanel(); },
    'loop-explore': () => { const L = loopState(); L.explore = !L.explore; mapPanel(); },
    'loop-offline': () => loopOffline(),
    'loop-warn': () => { const L = loopState(); const o = L.res[L.sel]; walkWarn(o ? o.dist : null, o ? (L.mode === 'time' ? o.st.sec : o.st.sec60) : null, L.start); },
    'walk-warn': () => { const left = REC.guide && REC.g ? REC.g.remaining / 1000 * walkPace() : null; walkWarn(REC.guide && REC.g ? REC.g.remaining : null, left, REC.me ? [REC.me.lat, REC.me.lon] : null); },
    'pocket-on': () => pocketOn(),
    'walk-voice': el => { walkSet().voiceEvery = +el.dataset.v; if (REC.on) { const e = walkSet().voiceEvery; REC.nextAnn = e ? (Math.floor(((REC.sum && REC.sum.dist) || 0) / e) + 1) * e : 0; } save(); mapPanel(); if (+el.dataset.v) Speak.say('Annonce tous les ' + (+el.dataset.v === 500 ? '500 mètres' : 'kilomètres')); },
    'walk-records': () => openWalkRecords(),
    'walk-segments': () => openSegments(),
    'walk-goals': () => { const g = walkSet().goals; openSheet('<h2>Objectifs de marche</h2><div class="small muted">Pas de rouge : juste une barre qui se remplit.</div><div class="grid2 mt"><label class="f"><span>km par semaine</span><input type="number" inputmode="decimal" id="wg-w" value="' + g.weekKm + '"></label><label class="f"><span>défi du mois (km)</span><input type="number" inputmode="decimal" id="wg-m" value="' + g.monthKm + '"></label></div><button class="btn block" data-a="walk-goals-save">Enregistrer</button>'); },
    'walk-goals-save': () => { const g = walkSet().goals; const w = parseFloat(($('#wg-w').value || '').replace(',', '.')), m = parseFloat(($('#wg-m').value || '').replace(',', '.')); if (w >= 1 && w <= 200) g.weekKm = w; if (m >= 1 && m <= 800) g.monthKm = m; save(); closeSheet(); render(); },
    'zone-open': () => openZone(),
    'zone-toggle': () => { const z = walkSet().zone; if (!z.on && z.lat == null) { toast('Règle d\'abord le centre : « Je suis au kot »'); return; } z.on = !z.on; save(); openZone(); render(); },
    'zone-r': el => { walkSet().zone.r = +el.dataset.v; save(); openZone(); },
    'zone-here': () => { if (!navigator.geolocation) { toast('GPS indisponible'); return; } navigator.geolocation.getCurrentPosition(p => { const z = walkSet().zone; z.lat = Math.round(p.coords.latitude * 1e5) / 1e5; z.lon = Math.round(p.coords.longitude * 1e5) / 1e5; z.on = true; save(); openZone(); render(); toast('Zone privée réglée autour du kot'); }, () => toast('Position introuvable'), { enableHighAccuracy: true, timeout: 15000 }); },
    'trk-img': el => trackImage(el.dataset.id),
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
    'steps-fixed': el => { const s = stepsState(); s.fixed = !s.fixed; el.classList.toggle('on', s.fixed); save(); render(); },
    'steps-goals': () => { const s = stepsState(); const fg = $('#sg-fixed') ? parseInt($('#sg-fixed').value, 10) : 0; if (fg >= 1000 && fg <= 60000) s.fixedGoal = fg; ['repos', 'muscu', 'marche', 'marche2'].forEach(k => { const v = parseInt($('#sg-' + k).value, 10); if (v >= 1000 && v <= 60000) s.goals[k] = v; }); const sc = ($('#st-sc').value || '').trim(); s.scName = sc && sc !== SHORTCUT_NAME ? sc : undefined; save(); closeSheet(); render(); toast('Objectifs de pas enregistrés ✓'); },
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
    tab: el => { if (el.dataset.t === 'reglages' && state.ui.tab === 'reglages') state.ui.moiPage = ''; state.ui.tab = el.dataset.t; save(); render(); window.scrollTo(0, 0); },
    seenversion: () => { state.ui.seenVersion = APP_VERSION; state.flags.weekOptimized = false; save(); render(); },
    day: el => { state.ui.day = el.dataset.k; save(); render(); },
    dtype: el => { state.week.dayTypes[el.dataset.k] = el.dataset.t; save(); render(); },
    'dtype-date': el => { const date = el.dataset.date; const i = daysBetween(state.week.start, date); const k = i >= 0 && i < DAY_KEYS.length ? DAY_KEYS[i] : weekdayKey(date); state.week.dayTypes[k] = el.dataset.t; save(); render(); },
    'week55-now': () => { state.week.dayTypes = Object.assign({}, OPTIMAL_WEEK); state.flags.week55next = false; state.flags.week55 = true; save(); render(); toast('Calendrier A · B · C appliqué dès cette semaine'); },
    'week55-later': () => { state.flags.week55ask = 'later'; save(); render(); },
    'week-optimal': () => { state.week.dayTypes = Object.assign({}, OPTIMAL_WEEK); save(); render(); toast('Semaine optimale : séance A lundi, B jeudi, C samedi, marche mardi et mercredi, grosse marche le dimanche'); },
    'gear55-ok': () => { state.flags.gear55 = true; save(); render(); },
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
    // V5.8 (EA-01, EA-04, EA-05) : eau par bouteille
    'water-other': () => openWaterOther(),
    'water-add': el => { const r = dayRec(today()); r.water = Math.max(0, (r.water || 0) + (+el.dataset.ml)); save(); closeSheet(); render(); toast('💧 ' + (+el.dataset.ml > 0 ? '+' : '') + el.dataset.ml + ' ml'); },
    'water-add-in': () => { const v = Math.round(+(($('#water-ml') || {}).value || 0)); if (!(v > 0 && v <= 3000)) { toast('Entre une quantité en ml'); return; } const r = dayRec(today()); r.water = (r.water || 0) + v; save(); closeSheet(); render(); toast('💧 +' + v + ' ml'); },
    'water-mode': el => { waterCfg().mode = el.dataset.v === 'aucun' ? 'aucun' : 'bouteille'; save(); openRem(); },
    'water-bottle': el => { const w = waterCfg(); w.bottle = Math.max(500, Math.min(2000, w.bottle + (+el.dataset.d))); save(); openRem(); render(); },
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
      // V5.2 (N2-10) : les lipides sont saisis, ou déduits des calories — plus jamais 0 g d'office
      const p = parseFloat(String($('#x-p').value).replace(',', '.')) || 0, c = parseFloat(String($('#x-c').value).replace(',', '.')) || 0;
      const fIn = parseFloat(String(($('#x-f') || {}).value || '').replace(',', '.'));
      const f = fIn >= 0 ? fIn : Math.max(0, Math.round((kcal - 4 * p - 4 * c) / 9 * 10) / 10);
      const r = dayRec(today()); r.extras.push({ name: ($('#x-name').value || '').trim() || 'Extra', kcal, p, c, f, fCalc: !(fIn >= 0), at: Date.now() });
      save(); render(); openExtra(); toast('Ajouté à ta journée' + (fIn >= 0 ? '' : ' · lipides déduits : ' + fmtN(f, 0) + ' g'));
    },
    'extra-del': el => { const r = dayRec(today()); r.extras.splice(+el.dataset.i, 1); if (!r.extras.length) r.trim = 0; save(); render(); openExtra(); },
    'extra-cat': () => openSheet('<h2>Depuis le catalogue</h2><label class="f"><span>Produit</span><select id="xc-id">' + CATALOGUE.map(p => '<option value="' + p.id + '">' + esc(pn(p.n)) + '</option>').join('') + '</select></label><label class="f"><span>Quantité (g)</span><input id="xc-g" type="number" inputmode="numeric" value="100"></label><button class="btn block" data-a="extra-cat-add">Ajouter</button><button class="btn gray block" data-a="extra-open">Retour</button>'),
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
    'shop-detail': el => { state.ui.shopDetail = el.dataset.v === '1'; save(); render(); },
    storemode: () => { state.ui.storeMode = !state.ui.storeMode; save(); render(); if (state.ui.storeMode) KeepAwake.on(); else if (!REC.on) KeepAwake.off(); toast(state.ui.storeMode ? 'Mode en rayon : écran toujours allumé' : 'Mode en rayon coupé'); },
    uncheckall: () => { state.week.checked = {}; save(); render(); },
    check: el => { const id = el.dataset.id; state.week.checked[id] = !state.week.checked[id]; save(); render(); },
    have: el => { const id = el.dataset.id; if (state.stockHave[id]) delete state.stockHave[id]; else state.stockHave[id] = true; save(); render(); },
    'shop-done': () => {
      budEnsureEst(); // V5.8 (BU-08) : l'estimation d'avant les courses, pour la comparer au ticket
      const sl = shoppingList(state, plan); let n = 0;
      sl.lines.filter(l => l.checked && !l.have).forEach(l => { Stock.addLot(state, { id: l.id, g: l.packs * l.pr.pk, src: 'courses' }, today()); state.bought[l.id] = today(); n++; }); Stock.sync(state); // V5.7 (ST-12) : chaque ligne reçoit sa date estimée et son lieu
      state.week.checked = {}; save(); render(); toast(n + ' produit' + (n > 1 ? 's' : '') + ' rangé' + (n > 1 ? 's' : '') + ' dans ton stock ✓');
    },
    'inv-step': el => { const d = +el.dataset.d; if (d > 0) Stock.addLot(state, { id: el.dataset.id, g: d, src: 'manuel' }, today()); else Stock.consume(state, el.dataset.id, -d, today()); Stock.sync(state); save(); render(); },
    'inv-edit': el => openInvEdit(el.dataset.id, false),
    'inv-add': () => openInvEdit(null, true),
    'inv-save': el => { const id = el.dataset.id || ($('#inv-id') && $('#inv-id').value); const g = parseFloat($('#inv-g').value); if (!id || isNaN(g)) { toast('Quantité invalide'); return; } const cur = Stock.availOn(state, id, '0000-00-00'); if (g > cur) Stock.addLot(state, { id, g: g - cur, src: 'manuel' }, today()); else if (g < cur) Stock.consume(state, id, cur - g, today()); Stock.sync(state); save(); closeSheet(); render(); },
    'inv-del': el => { Stock.ensure(state, today()); state.stock.lots = state.stock.lots.filter(l => l.id !== el.dataset.id); Stock.sync(state); save(); closeSheet(); render(); },
    rupture: el => openRupture(el.dataset.id),
    mcheck: el => { const id = el.dataset.id; state.month.checked[id] = !state.month.checked[id]; save(); render(); },
    'month-uncheck': () => { state.month.checked = {}; save(); render(); },
    'month-done': () => {
      const M = monthPlan(state, monthWeeks(state, today())); let n = 0;
      M.items.filter(i => i.kind === 'stock' && state.month.checked[i.id]).forEach(i => { Stock.addLot(state, { id: i.id, g: i.packs * i.pr.pk, src: 'courses' }, today()); n++; delete state.month.checked[i.id]; }); Stock.sync(state);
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
    'st-goto': () => { state.ui.tab = 'courses'; state.ui.coursesView = 'stock'; save(); render(); window.scrollTo(0, 0); }, // V5.7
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
    savemacro: el => { const m = [0, 1, 2, 3].map(i => parseFloat(String($('#m' + i).value).replace(',', '.'))); if (m.some(v => !(v >= 0))) { toast('Valeurs invalides'); return; }
      const x = [0, 1, 2, 3].map(i => { const e = $('#mx' + i); const v = e ? parseFloat(String(e.value).replace(',', '.')) : NaN; return v >= 0 ? v : null; });
      state.macroOverrides[el.dataset.id] = { m, x: x.some(v => v != null) ? x : undefined, src: 'label', date: today() }; save(); render(); openProduct(el.dataset.id); toast('Valeurs de l\'étiquette enregistrées ✓ (badge Étiquette)'); },
    'verify-label': el => { const id = el.dataset.id; const mo = state.macroOverrides[id]; if (!mo) return; const r = fullNutrition(getProduct(id, state)).rows; mo.src = 'label'; mo.x = [r.sugars, r.sat, r.fiber, r.salt]; mo.verified = today(); save(); render(); openProduct(id); toast('✓ Vérifié sur ton emballage : badge Étiquette'); },
    'verify-open': () => openVerify(),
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
    sv: el => { const s = state.sport.active, it = s.items[s.idx], si = +el.dataset.s, f = el.dataset.f, d = +el.dataset.d; const set = it.sets[si]; const cur = set[f] != null ? set[f] : s.v55 ? spDefaultReps(it, si) : sessDefault(it, si, f); set[f] = Math.max(0, Math.round((cur + d) * 2) / 2); save(); renderOverlay(); },
    hv: el => { const s = state.sport.active, it = s.items[s.idx], si = +el.dataset.s, k = el.dataset.k, d = +el.dataset.d; const st = it.stations.find(x => x.key === k); const set = it.sets[si]; const cur = set.vals[k] != null ? set.vals[k] : st.min; set.vals[k] = Math.max(0, cur + d); save(); renderOverlay(); },
    setdone: el => {
      const s = state.sport.active, it = s.items[s.idx], si = +el.dataset.s, set = it.sets[si];
      if (s.v55) { spSetDone(s, it, si); return; } // V5.5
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
    'rest-skip': () => { const s = state.sport.active; if (s.v55) { spRestEnd(s); state.ui._overlay.keepScroll = false; save(); renderOverlay(); return; } s.rest = null; const it = s.items[s.idx]; if (it.sets.every(z => z.done) && s.idx < s.items.length - 1) { s.idx++; state.ui._overlay.keepScroll = false; } save(); renderOverlay(); },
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
    'legs-on': () => { state.sport.plan.forEach(e => { if (e.legs) e.enabled = true; }); save(); render(); toast('🦵 Jambes activées · tu peux les retirer dans la fiche de chaque exercice'); },
    'legs-later': () => { state.flags.legsLater = todayISO(); save(); render(); },
    'sportreset-ok': () => { state.sport.plan = sportDefaults(); state.sport.suggestions = []; save(); closeSheet(); render(); },
    // Réglages
    theme: el => { state.ui.theme = el.dataset.t; save(); render(); },
    // V5.2 (N2-02) : la phase ne touche plus ni aux cibles personnalisées ni à l'ajustement du coach
    phase: el => { applyRecoAction('phase:' + el.dataset.p); save(); render(); },
    adj: el => { const d = +el.dataset.d; applyAdjust(d, { reset: d === 0 }); save(); render(); },
    // V5.2 (N3-13) : cibles recalculées depuis ta dépense mesurée (dépense − déficit visé)
    'tg-recalc': () => {
      const C = coachData(); const pf = state.profile; if (!(C.exp && C.exp.calib >= 0.5)) { toast('Il faut d\'abord environ 2 semaines de journées complètes.'); return; }
      const T = targetsFromTdee(pf, C.exp.tdee, C.now && C.now.t);
      const was = { repos: dayTargets(state, 'repos').kcal, muscu: dayTargets(state, 'muscu').kcal, marche: dayTargets(state, 'marche').kcal };
      state.ui._tgRecalc = { T, was, adj: pf.kcalAdjust || 0, tdee: C.exp.tdee, margin:C.exp.margin };
      const ph = pf.phase === 2 ? PHASE2_DELTA : 0;
      openSheet('<h2>Recalculer mes cibles</h2><div class="small">Ta dépense mesurée : <b>' + fmtInt(C.exp.tdee) + ' ± ' + C.exp.margin + ' kcal</b>. Déficit visé : <b>' + fmtInt(T.deficit) + ' kcal/jour</b> (' + fmtN(pf.ratePct || 0.6, 1) + ' % de ton poids par semaine).</div>' +
        '<table class="kv mt"><tr><td>Jour</td><td>Avant → <b>après</b></td></tr>' + ['repos', 'muscu', 'marche'].map(k => '<tr><td>' + TYPE_ICON[k] + ' ' + TYPE_NAME[k] + '</td><td>' + fmtInt(was[k]) + ' → <b>' + fmtInt(Math.max(KCAL_FLOOR, pf.kcalFloor || 0, T[k] + ph)) + '</b></td></tr>').join('') + '</table>' +
        (pf.kcalAdjust ? '<div class="xs muted mt">Ton ajustement actuel (' + (pf.kcalAdjust > 0 ? '+' : '−') + Math.abs(pf.kcalAdjust) + ' kcal) est intégré dans ces nouvelles cibles : il repart de 0.</div>' : '') +
        '<button class="btn orange block mt" data-a="tg-recalc-ok">Appliquer ces cibles</button><button class="btn gray block" data-a="close">Annuler</button>');
    },
    'tg-recalc-ok': () => { const R = state.ui._tgRecalc; if (!R) return; const pf = state.profile; pf.customKcal = { repos: R.T.repos, muscu: R.T.muscu, marche: R.T.marche }; pf.customFrom = { tdee: R.tdee, date: todayISO(), prevAdjust: R.adj }; pf.kcalAdjust = 0; state.ui._tgRecalc = null; save(true); closeSheet(); render(); toast('✓ Cibles recalculées · plan, portions et courses mis à jour'); },
    mode: el => { setMode(el.dataset.m); save(); render(); },
    export: () => doExport(),
    import: () => { const f = $('#import-file'); f.value = ''; f.click(); },
    confirmimport: () => confirmImport(),
    reroll: () => { state.week.seed = (state.week.seed + 7919) % 1e9; state.week.dinners = rotGen(state.week.seed); state.week.subs = {}; state.week.force = {}; save(); render(); toast('Nouvelle combinaison de soupers'); },
    newweek: () => {
      let next = upcomingSunday(today()); if (daysBetween(state.week.start, next) < 7) next = addDays(state.week.start, 7);
      state.weekHist = rotHist().concat([state.week.dinners.slice()]).slice(-8); // V5.3 : mémoire de la rotation
      budRecordWeek(state.week); // V5.8 (BU-08)
      state.week = newWeekObj(next, (state.week.seed + 104729) % 1e9, state.week.dayTypes, state.week.walkKm, state.weekHist);
      state.week.dinners = rotGen(state.week.seed, state.weekHist) || state.week.dinners; // avec la 2e course du jeudi si elle est active
      state.week.dinners = favBoost(state.week.dinners); // V4.4 : tes plats ❤️ favoris sont privilégiés
      if (budVal() > 0) budgetApplyWeek(); budEnsureEst(); // V5.8 (BU-03) : la semaine proposée tient le budget
      if (state.shop) { state.shop.checked = {}; state.shop.sent = {}; state.shop.course = 1; state.shop.move = {}; }
      state.ui.day = null; save(); render(); toast('Semaine du ' + fmtDayDate(next) + ' prête');
    },
    aisle: el => { const i = +el.dataset.i, d = +el.dataset.d, o = state.aisleOrder; const j = i + d; if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; save(); render(); },
    // V5.2 (N4-08) : « Exporter puis tout effacer », et l'effacement vide aussi les trajets GPS
    reset: () => openSheet('<h2>Tout réinitialiser ?</h2><p class="small">Journal, pesées, photos, trajets GPS, réglages : tout sera effacé de cet iPhone. Ta clé IA aussi (elle n\'est jamais dans les sauvegardes).</p><button class="btn orange block" data-a="export-reset">' + ic('save') + ' Exporter une sauvegarde, puis tout effacer</button><button class="btn red block" data-a="confirmreset">Tout effacer sans sauvegarde</button><button class="btn gray block" data-a="close">Annuler</button>'),
    'export-reset': async () => { const ok = await doExport(); if (!ok) return; openSheet('<h2>Sauvegarde exportée ✓</h2><p class="small">Vérifie qu\'elle est bien dans Fichiers ou iCloud Drive, puis efface.</p><button class="btn red block" data-a="confirmreset">Tout effacer maintenant</button><button class="btn gray block" data-a="close">Plus tard</button>'); },
    confirmreset: async () => {
      localStorage.removeItem(STORE_KEY); try { localStorage.removeItem(STORE_KEY + '.rescue'); localStorage.removeItem(AI_KEY); } catch (e) { }
      try { await PhotoDB.clear(); } catch (e) { } Object.keys(PHOTO_URLS).forEach(k => delete PHOTO_URLS[k]);
      try { await TrackDB.clear(); } catch (e) { }
      state = defaultState(); state.flags = state.flags || {}; state.flags.fresh = true; save(true); closeSheet(); render(); toast('Tout est effacé · trajets GPS compris');
    },

    // ——— V4.4 ———
    'log-open': el => { state.ui._log = null; openLog(el.dataset.date, el.dataset.slot); },
    'log-set': el => { const L = state.ui._log; if (!L) return; const k = el.dataset.k; const v = el.dataset.v; L[k] = k === 'mode' ? v : k === 'fav' ? v === '1' : +v; L.memo = ($('#log-memo') || {}).value != null ? $('#log-memo').value : L.memo; openLog(L.date, L.slot); },
    'log-pct-custom': () => { const L = state.ui._log; if (!L) return; const v = prompt('Pourcentage mangé (10 à 200)', L.pct || 100); const n = parseInt(v, 10); if (n >= 10 && n <= 200) L.pct = n; L.memo = ($('#log-memo') || {}).value || L.memo; openLog(L.date, L.slot); },
    'log-save': () => { const L = state.ui._log; if (L) L.memo = ($('#log-memo') || {}).value || ''; saveLog(); },
    'meal-unlog': el => { unlog(el.dataset.date, el.dataset.slot); state.ui._log = null; save(true); closeSheet(); render(); toast('Log annulé : ingrédients remis dans le stock'); },
    'batch-tog': el => { const r = dayRec(el.dataset.date); r.batch = r.batch || {}; r.batch.din = !r.batch.din; save(true); render(); toast(r.batch.din ? '🍳 Recette affichée pour 2 portions (×2)' : 'Recette affichée pour 1 portion'); },
    'mep-chk': el => { const r = dayRec(el.dataset.date); r.mep = r.mep || {}; const m = r.mep[el.dataset.slot] = r.mep[el.dataset.slot] || {}; m[el.dataset.k] = !m[el.dataset.k]; el.classList.toggle('on', !!m[el.dataset.k]); save(true); const box = el.closest('.mep'); if (box) { const h = box.querySelector('.mep-h span'); if (h) h.textContent = box.querySelectorAll('.mep-it.on').length + '/' + box.querySelectorAll('.mep-it').length; } },
    'postpone-day': () => postponeAsk(),
    'postpone-day-ok': () => postponeDay(),
    // V5.2 (N2-03) : « Je n'ai pas mangé » — le repas est réglé à 0 kcal, rien ne glisse
    'meal-missed': el => {
      const date = el.dataset.date, slot = el.dataset.slot; const r = dayRec(date);
      const was = { eaten: !!r.eaten[slot], skip: !!(r.skip && r.skip[slot]), post: !!(r.postponed && r.postponed[slot]), log: r.log && r.log[slot] ? JSON.parse(JSON.stringify(r.log[slot])) : null };
      if (r.eaten[slot] && !(r.skip && r.skip[slot])) unlog(date, slot);
      r.eaten[slot] = false; if (r.skip) delete r.skip[slot]; if (r.postponed) delete r.postponed[slot];
      r.missed = r.missed || {}; r.missed[slot] = true; save(true); closeSheet(); render();
      undoToast(SLOT_NAMES[slot] + ' : pas mangé (0 kcal)', () => { const rr = dayRec(date); delete rr.missed[slot]; if (was.log) { rr.log = rr.log || {}; rr.log[slot] = was.log; rr.eaten[slot] = true; if (!was.skip) applyInventory(date, slot, 1); } else rr.eaten[slot] = was.eaten; if (was.skip) { rr.skip = rr.skip || {}; rr.skip[slot] = true; } if (was.post) { rr.postponed = rr.postponed || {}; rr.postponed[slot] = true; } save(true); render(); });
    },
    'meal-unmissed': el => { const r = dayRec(el.dataset.date); if (r.missed) delete r.missed[el.dataset.slot]; save(true); closeSheet(); render(); toast('Repas remis « prévu »'); },
    // V5.2 (N3-14) : réponse à « Tu as tout noté aujourd'hui ? »
    'day-noted': el => { const r = dayRec(el.dataset.date); const yes = el.dataset.v === '1'; r.complete = yes; r.incomplete = !yes; r.notedAt = Date.now(); save(true); render(); toast(yes ? '✓ Journée complète : elle compte pour ta dépense mesurée' : 'Noté : cette journée ne compte pas dans le calcul (rien n\'est faussé)'); },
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
    'extra-detail': el => { const x = dayRec(todayISO()).extras[+el.dataset.i]; if (!x) return; openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>' + esc(x.name || 'Hors-plan') + '</h2><table class="kv"><tr><td>Calories</td><td><b>' + fmtInt(x.kcal || 0) + ' kcal</b></td></tr><tr><td>Protéines</td><td>' + fmtN(x.p || 0, 0) + ' g</td></tr><tr><td>Glucides</td><td>' + fmtN(x.c || 0, 0) + ' g</td></tr><tr><td>Lipides</td><td>' + fmtN(x.f || 0, 0) + ' g</td></tr></table><div class="xs muted mt">' + (x.out ? 'Estimation à partir de la base hors-plan (±15 %).' : 'Valeurs saisies.') + '</div>'); },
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
      budEnsureEst();
      const cfg = shopCfg(); const SP = shopPlan(); const k = cfg.split ? cfg.course : 1; let n = 0;
      SP.rows.forEach(r => {
        const id = r.l.id; const q = cfg.split ? (k === 1 ? r.p1 : r.p2) : r.l.packs; const on = cfg.split ? cfg.checked['c' + k + ':' + id] : state.week.checked[id];
        if (!on || !q) return;
        Stock.addLot(state, { id, g: q * r.pr.pk, src: 'courses' }, today()); state.bought[id] = today(); n++; // V5.7 (ST-12)
        if (cfg.split) delete cfg.checked['c' + k + ':' + id]; else delete state.week.checked[id];
      });
      if (cfg.split && k === 1) cfg.course = 2;
      save(true); render(); toast(n + ' produit' + (n > 1 ? 's' : '') + ' rangé' + (n > 1 ? 's' : '') + ' dans ton stock ✓' + (cfg.split && k === 1 ? ' · prochaine : course 2 (jeudi)' : ''));
    },
    'shop-bags': () => { const c = shopCfg(); openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>🎒 Mes sacs</h2><div class="small muted">Poids que tu portes confortablement sur 9 min de marche.</div><div class="grid2 mt"><label class="f"><span>Sac à dos Eastpak (kg)</span><input type="number" inputmode="decimal" step="0.5" id="bag-b" value="' + c.bagBack + '"></label><label class="f"><span>Cabas (kg)</span><input type="number" inputmode="decimal" step="0.5" id="bag-t" value="' + c.bagTote + '"></label></div><button class="btn block" data-a="shop-bags-save">Enregistrer</button>'); },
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
      openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>Colle la réponse de l\'IA</h2><textarea id="ai-txt" rows="6" placeholder="… MS-REPAS;640;32;70;22;Pâtes bolognaise"></textarea><button class="btn block" data-a="ai-parse">Lire la réponse</button>', 'aipaste');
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
  /* =====================================================================
   * V5.0 — NAVIGATION 5 ONGLETS + BOUTON « + » CENTRAL (ancienne disposition disponible dans Moi)
   * ===================================================================== */
  const V5_TABS = [['today', 'Aujourd\'hui'], ['journal', 'Journal'], ['plus', ''], ['plan', 'Plan'], ['progres', 'Progrès'], ['reglages', 'Moi']];
  const V5_ICONS = {
    journal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h10.5a2 2 0 0 1 2 2V20.5H8a2 2 0 0 1-2-2z"/><path d="M6 18.5a2 2 0 0 1 2-2h10.5M10 8h5M10 11.5h4"/></svg>',
    plan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="16" rx="3"/><path d="M3.5 9.5h17M8.5 3v3M15.5 3v3M7.5 13.5h3M13.5 13.5h3M7.5 17h3"/></svg>',
    progres: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5h16"/><path d="M5.5 15l4-4.5 3.5 3 5.5-6.5"/><path d="M15 7h3.5v3.5"/></svg>',
    reglages: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20.5c1.2-3.8 4-5.6 7.5-5.6s6.3 1.8 7.5 5.6"/></svg>'
  };
  function isV5() { return state.ui.layout !== 'classic'; }
  /* Normalise l'onglet selon la disposition choisie */
  function normTab() {
    const u = state.ui;
    if (isV5()) {
      if (u.tab === 'sport' && u.sportView === 'progress') { u.tab = 'progres'; u.sportView = 'train'; }
      else if (u.tab === 'repas' || u.tab === 'courses' || u.tab === 'sport') { u.planView = u.tab; u.tab = 'plan'; }
    } else {
      if (u.tab === 'plan') u.tab = u.planView === 'recettes' ? 'repas' : (u.planView || 'repas');
      if (u.tab === 'journal') u.tab = 'today';
      if (u.tab === 'progres') { u.tab = 'sport'; u.sportView = 'progress'; }
    }
  }
  function navV5(tab) {
    return '<nav class="tabs v5">' + V5_TABS.map(t => t[0] === 'plus'
      ? '<button class="plus-tab" data-a="plus-open" aria-label="Ajouter un repas, un aliment, de l\'eau…"><span>' + ic('plus') + '</span></button>'
      : '<button class="' + (tab === t[0] ? 'on' : '') + '" data-a="tab" data-t="' + t[0] + '">' + (V5_ICONS[t[0]] || ICONS[t[0]]) + (t[0] === 'plan' && state.sport.active ? '<span class="dot-live"></span>' : '') + '<span>' + t[1] + '</span></button>').join('') + '</nav>';
  }
  function planSeg() {
    const v = state.ui.planView || 'repas';
    return '<div class="seg plan-seg">' + [['repas', 'Repas'], ['recettes', 'Recettes'], ['courses', 'Courses'], ['sport', 'Sport']].map(x => '<button class="' + (v === x[0] ? 'on' : '') + '" data-a="plan-view" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  }
  function withSeg(html, seg) { const i = html.indexOf('<main>'); return i < 0 ? seg + html : html.slice(0, i + 6) + seg + html.slice(i + 6); }
  /* =====================================================================
   * HORLOGE : comptes à rebours, chronos, bips
   * ===================================================================== */
  function tick() {
    const now = Date.now();
    document.querySelectorAll('[data-end]').forEach(el => { const left = (+el.dataset.end - now) / 1000; el.textContent = left > 0 ? mmss(left) : (el.dataset.kind === 'timer' ? 'Terminé !' : '0:00'); });
    document.querySelectorAll('[data-progress-end]').forEach(el => { const left = (+el.dataset.progressEnd - now) / 1000; const tot = +el.dataset.total || 1; el.style.width = Math.max(0, Math.min(100, 100 - left / tot * 100)) + '%'; });
    const rt = document.getElementById('rec-time'); if (rt && REC.on) rt.textContent = fmtDur(recElapsed());
    if (REC.pocket) pocketUpdate(); // V5.5 (M-01)
    document.querySelectorAll('[data-until]').forEach(el => { el.textContent = untilTxt(+el.dataset.until - now); });
    document.querySelectorAll('[data-since]').forEach(el => { el.textContent = mmss((now - +el.dataset.since) / 1000) + ' écoulées'; });
    document.querySelectorAll('[data-since-s]').forEach(el => { el.textContent = Math.floor((now - +el.dataset.sinceS) / 1000) + ' s'; });
    const s = state.sport.active;
    if (s && s.rest && !s.rest.fired && s.rest.end <= now) {
      s.rest.fired = true; Beep.play(3);
      const it = s.items[s.idx];
      if (s.v55) { const prevIdx = s.idx; spRestEnd(s); if (state.ui._overlay && s.idx !== prevIdx) state.ui._overlay.keepScroll = false; } // V5.5 : enchaîne sur l'exercice suivant (alternance) + voix
      else if (it.sets.every(z => z.done) && s.idx < s.items.length - 1) { s.idx++; if (state.ui._overlay) state.ui._overlay.keepScroll = false; }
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
  const onScrollTop = () => document.documentElement.classList.toggle('scrolled', window.scrollY > 6);
  /* — déplacé ici depuis les autres modules (N3-17) — */
  function a11yPass() {
    _a11yQ = false;
    document.querySelectorAll('button:not([aria-label]), [data-a]:not(button):not([aria-label])').forEach(b => {
      const txt = (b.textContent || '').replace(/[^A-Za-zÀ-ÿ0-9]/g, '');
      if (txt.length >= 3) return;
      const lab = A11Y[b.dataset.a] || b.title || (b.dataset.a ? b.dataset.a.replace(/-/g, ' ') : '');
      if (lab) b.setAttribute('aria-label', lab + (txt ? ' ' + b.textContent.trim() : ''));
    });
  }
  // V5.2 (V51-03) : espace des milliers garanti (« 1 650 »), même si le navigateur ne groupe pas les nombres à 4 chiffres
  function fmtInt(n) { return nf(n, 0); }
  /* V5.6 (V55-01) : passage typographique sur tout le texte affiché (après chaque affichage, menus, plein écran, minuteurs) :
     espace insécable entre un nombre et son unité, même à travers une balise (« <b>49</b> g ») ; espace fine insécable
     pour les milliers (« 1 650 ») ; plus jamais d'espace normale ni de nombre collé. Une unité ne peut plus passer seule à la ligne. */
  const TYPO_U = "(?:kcal|kg|mg|µg|g|ml|cl|l|L|€|%|min|km|m|cm|s|h|j|pas|reps)(?![\\p{L}\\d'’])";
  const TYPO_SP = new RegExp('(\\d)[ \\u202f](?=' + TYPO_U + ')', 'gu');
  const TYPO_LEAD = new RegExp('^ (?=' + TYPO_U + ')', 'u');
  const TYPO_K = /(^|[^\d,.\u202f])(\d{1,3})((?:[ \u00a0]\d{3})+)(?!\d)/g;
  const TYPO_4 = /(^|[^\d\p{L}.,:\/\-\u202f#])(\d{4,6})(?![\d\p{L}:\/\-])(\s?(?:kcal|kg|mg|µg|g|ml|cl|l|€|%|km|m|pas)(?![\p{L}]))?/gu;
  function typoText(t, afterDigit) {
    let s = t;
    if (afterDigit) s = s.replace(TYPO_LEAD, '\u00a0');
    s = s.replace(TYPO_K, (m, a, b, c) => a + b + c.replace(/[ \u00a0]/g, '\u202f'));
    s = s.replace(TYPO_4, (m, a, n, u) => (/^(19|20)\d\d$/.test(n) && !u) ? m : a + n.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f') + (u || ''));
    s = s.replace(TYPO_LAB, '$1\u00a0').replace(/(\d) \/ (?=\d)/g, '$1\u00a0/\u00a0');
    return s.replace(TYPO_SP, '$1\u00a0');
  }
  // V5.7 (V56-03) : un libellé ne se sépare plus de sa valeur (« Lipides 39 g », « Protéines 0 / 128 g »)
  // V5.7 (V56-03) : dans les gros titres, l'espace fine est invisible à 34 px : espace insécable normale à la place
  const TYPO_BIG = '.headline, .hero-k, h1, .ring .in b, .big-n';
  const TYPO_LAB = /((?<![\p{L}])(?:Protéines|Glucides|Lipides|Fibres|Sucres|Saturés|Sel|Énergie|Calories|Kcal|Eau|Poids|Pas))[ ](?=[≈~]?\s?\d)/gu;
  const TYPO_LAB_END = /((?<![\p{L}])(?:Protéines|Glucides|Lipides|Fibres|Sucres|Saturés|Sel|Énergie|Calories|Kcal|Eau|Poids|Pas))[ ]$/u;
  function typoFix(root) {
    if (!root || !root.ownerDocument) return;
    const skip = n => n.parentElement && n.parentElement.closest('script, style, textarea, input, [data-raw], svg');
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n, prev = '';
    let prevNode = null;
    while ((n = tw.nextNode())) {
      const t = n.textContent; if (!t || skip(n)) continue;
      const ad = /\d$/.test(prev);
      if (/\d/.test(t) || ad) { let s = typoText(t, ad); if (n.parentElement.closest(TYPO_BIG)) s = s.replace(/(\d)\u202f(?=\d{3})/g, '$1\u00a0'); if (s !== t) n.textContent = s; }
      // libellé en fin de nœud, valeur dans le nœud suivant (« Protéines <b>0</b> ») : l'espace devient insécable
      if (prevNode && /^[≈~]?\s?\d/.test(n.textContent) && TYPO_LAB_END.test(prevNode.textContent)) prevNode.textContent = prevNode.textContent.replace(/ $/, '\u00a0');
      if (t.trim()) { prev = n.textContent; prevNode = n; }
    }
  }
  const TYPO_OBS = typeof MutationObserver !== 'undefined' ? new MutationObserver(recs => {
    const roots = new Set(); for (const r of recs) { const el = r.target.nodeType === 3 ? r.target.parentElement : r.target; if (el) roots.add(el.closest('p, li, .cell, .card, .group, main, #sheet-card, #overlay, #toast, #app') || el); }
    for (const el of roots) { let inside = false; for (const o of roots) if (o !== el && o.contains(el)) { inside = true; break; } if (!inside) typoFix(el); }
    TYPO_OBS.takeRecords();
  }) : null;
  function typoWatch() { if (!TYPO_OBS) return; for (const id of ['app', 'sheet-card', 'overlay', 'toast']) { const el = document.getElementById(id); if (el) { typoFix(el); TYPO_OBS.observe(el, { childList: true, subtree: true, characterData: true }); } } }
  function isDark() { const t = state.ui.theme; return t === 'dark' || (t !== 'light' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); }
  function renderOverlay() { renderOverlay0(); syncScrollLock(); }
 // V5.3 (G-01) : sur tous les chemins de sortie
  function renderOverlay0() {
    const ov = state.ui._overlay; const root = $('#overlay');
    if ((!ov || ov.type !== 'cook') && VOICE.on) voiceStop();
    if (!ov || ov.type !== 'pcam') pcamStop();
    if (!ov) { if (overlayMounted) { if (MAP) { MAP.destroy(); MAP = null; } root.innerHTML = ''; overlayMounted = null; Scanner.stop(); } return; }
    if (ov.type === 'pcam') { if (overlayMounted !== 'pcam') { root.innerHTML = pcamHTML(); overlayMounted = 'pcam'; pcamStart(); } return; }
    if (ov.type === 'gestes') { if (overlayMounted !== 'gestes') { if (MAP) { MAP.destroy(); MAP = null; } root.innerHTML = gestesHTML(); overlayMounted = 'gestes'; gestesStart(); } return; } // V5.5 (S-01)
    if (ov.type === 'sscan') { if (MAP) { MAP.destroy(); MAP = null; } if (overlayMounted !== 'sscan') { root.innerHTML = sscanHTML(); overlayMounted = 'sscan'; sscanStart(); } else sscanPanel(); return; } // V5.7 (ST-10)
    if (ov.type === 'scan') { if (MAP) { MAP.destroy(); MAP = null; } if (overlayMounted !== 'scan') { root.innerHTML = scanHTML(); overlayMounted = 'scan'; startScan(); } return; }
    if (ov.type === 'map') { const key = 'map:' + ov.mode + ':' + (ov.id || ''); if (overlayMounted !== key) { overlayMounted = key; mountMap(ov); } else { if (MAP) MAP.setDark(isDark()); mapPanel(); } return; }
    if (MAP) { MAP.destroy(); MAP = null; }
    const body = root.querySelector('.full-body'); const st = body ? body.scrollTop : 0;
    const again = overlayMounted === ov.type;
    root.innerHTML = ov.type === 'session' ? sessionHTML() : cookHTML();
    if (again) { const f = root.querySelector('.full'); if (f) f.classList.add('stay'); } // pas de nouvelle animation d'entrée à chaque étape
    overlayMounted = ov.type;
    const nb = root.querySelector('.full-body'); if (nb && ov.keepScroll !== false) nb.scrollTop = st;
    ov.keepScroll = true;
  }
  function openOverlay(o) { state.ui._overlay = Object.assign({ keepScroll: false }, o); render(); }
  function closeOverlay() { const t = state.ui._overlay && state.ui._overlay.type; state.ui._overlay = null; if (t !== 'scan' && !(t === 'map' && REC.on) && !state.ui.storeMode) KeepAwake.off(); render(); syncScrollLock(); }
  function awakeLabel() { return KeepAwake.mode ? '<span class="awake">● écran maintenu allumé</span>' : '<span class="xs muted">pense à ne pas verrouiller l\'écran</span>'; }
  function timersHTML() {
    const ts = state.timers;
    if (!ts.length) return '<span class="xs muted" style="padding:4px 2px">Aucun minuteur en cours.</span>';
    return ts.map(t => '<div class="timer ' + (t.end <= Date.now() ? 'end' : '') + '" data-a="tdismiss" data-id="' + t.id + '"><b data-end="' + t.end + '" data-kind="timer" data-id="' + t.id + '"></b><span>' + esc(t.label) + ' · ✕</span></div>').join('');
  }
  function swipePageList() {
    return isV5() ? [{ tab: 'today', name: 'Aujourd\'hui' }, { tab: 'journal', name: 'Journal' }, { tab: 'plan', view: 'repas', name: 'Repas' }, { tab: 'plan', view: 'recettes', name: 'Recettes' },
      { tab: 'plan', view: 'courses', name: 'Courses' }, { tab: 'plan', view: 'sport', name: 'Sport' }, { tab: 'progres', name: 'Progrès' }, { tab: 'reglages', name: 'Moi' }]
      : [{ tab: 'today', name: 'Aujourd\'hui' }, { tab: 'repas', name: 'Repas' }, { tab: 'courses', name: 'Courses' }, { tab: 'sport', name: 'Sport' }, { tab: 'reglages', name: 'Réglages' }];
  }
  function swipeCurrent(PAGES) { const u = state.ui; return PAGES.findIndex(p => p.tab === u.tab && (!p.view || p.view === (u.planView || 'repas'))); }
  function swipeGo(PAGES, i) {
    const p = PAGES[i]; state.ui.tab = p.tab; if (p.view) state.ui.planView = p.view;
    if (p.tab === 'reglages') state.ui.moiPage = '';
    save(); render(); window.scrollTo(0, 0);
  }
  /* Pourquoi un geste qui démarre ici ne changerait pas de page (null = il peut) : partagé avec « Tester les gestes » */
  function swipeBlockReason(target, x) {
    swipeBlockReason.strict = false;
    const s = document.getElementById('sheet');
    if ((s && !s.classList.contains('hidden')) || document.querySelector('#overlay .full')) return 'un menu ou un plein écran est ouvert';
    if (x < SWIPE.EDGE || x > innerWidth - SWIPE.EDGE) return 'à moins de 20 px du bord (retour arrière de Safari)';
    if (!target.closest || !target.closest('main')) return 'hors du contenu de la page';
    let b = target.closest(SWIPE.BLOCK);
    // V5.6 (V55-08) : sur un graphique, un geste qui démarre dans la marge (24 px de chaque côté) et reste très horizontal change quand même de page
    if (b && b.matches('.chart-wrap, .wchart')) { const r = b.getBoundingClientRect(); if (x - r.left < 24 || r.right - x < 24) { swipeBlockReason.strict = true; b = null; } }
    if (b) return 'zone qui a déjà son geste (' + (b.className && typeof b.className === 'string' ? '.' + b.className.split(' ')[0] : b.tagName.toLowerCase()) + ')';
    for (let e = target; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (/(auto|scroll)/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 2) return 'zone qui défile sur le côté'; }
    if (swipeCurrent(swipePageList()) < 0) return 'page hors de la suite';
    return null;
  }
  function gestLog(o) { o.at = new Date(); GESTLOG.unshift(o); if (GESTLOG.length > 20) GESTLOG.pop(); if (state.ui._overlay && state.ui._overlay.type === 'gestes') gestesRefresh(); }
  function gestesHTML() {
    return '<div class="full gestes"><div class="full-top"><button class="icon-btn" data-a="ov-close" aria-label="Fermer">' + ic('x') + '</button><div class="ttl"><b>Tester les gestes</b><span>ce que l\'app reçoit de ton iPhone</span></div><button class="btn sm gray" data-a="gestes-copy">Copier</button></div>' +
      '<div class="full-body"><p class="small">Glisse dans la zone grise, en ligne droite puis un peu en diagonale. La carte doit suivre ton doigt. Si un geste ne marche pas sur une page, refais-le, reviens ici et envoie une capture.</p>' +
      '<p class="small"><b>Sur les pages, glisse sur un espace vide, pas sur un graphique ou une ligne du journal</b> : ils gardent leur propre geste. Sur un graphique, tu peux aussi partir de sa marge, tout près du bord, et glisser bien à plat.</p>' + // V5.6 (V55-08)
      '<div class="gest-zone" id="gz"><div class="gest-card" id="gz-card">' + ic('gesture') + '<span>Glisse ici</span></div></div>' +
      '<div class="card" id="gz-stats"></div><div class="sec-title"><b>Derniers gestes sur les pages</b></div><div class="group" id="gz-log"></div></div></div>';
  }
  function gestesRefresh() {
    const st = document.getElementById('gz-stats'), lg = document.getElementById('gz-log'); if (!st || !lg) return;
    const z = GZ || {};
    const row = (k, v) => '<div class="cell"><span class="grow">' + k + '</span><b class="num">' + v + '</b></div>';
    st.innerHTML = '<div class="group">' + row('Début du geste (touchstart)', z.start ? 'reçu' : '—') + row('Déplacements reçus (touchmove)', z.moves || 0) +
      row('Déplacement', (z.dx || 0) + ' px · ' + (z.dy || 0) + ' px') + row('Sens détecté', z.mode === 'h' ? 'horizontal' : z.mode === 'v' ? 'vertical' : '—') +
      row('preventDefault appelé', z.prevented ? 'oui' : 'non') + row('Annulations (touchcancel)', z.tcancel || 0) + row('pointercancel (Safari)', z.pcancel || 0) +
      row('Résultat', z.res || '—') + '</div>';
    lg.innerHTML = GESTLOG.length ? GESTLOG.map(o => '<div class="cell"><div class="grow"><div class="t">' + esc(o.page) + ' · ' + o.dx + ' px</div><div class="s">' + esc(o.res) + '</div></div><span class="xs num">' + o.at.toLocaleTimeString('fr-BE') + '</span></div>').join('') : '<div class="cell"><span class="grow small muted">Aucun geste horizontal sur les pages depuis l\'ouverture de l\'app.</span></div>';
  }
  function gestesStart() {
    const zone = document.getElementById('gz'), card = document.getElementById('gz-card'); if (!zone) return;
    GZ = { moves: 0, tcancel: 0, pcancel: 0 }; gestesRefresh();
    let x0 = 0, y0 = 0, t0 = 0;
    zone.addEventListener('touchstart', e => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; t0 = Date.now(); Object.assign(GZ, { start: true, moves: 0, dx: 0, dy: 0, mode: null, prevented: false, res: 'en cours' }); card.style.transition = 'none'; gestesRefresh(); }, { passive: true });
    zone.addEventListener('touchmove', e => {
      const t = e.touches[0]; GZ.moves++; GZ.dx = Math.round(t.clientX - x0); GZ.dy = Math.round(t.clientY - y0);
      if (!GZ.mode && (Math.abs(GZ.dx) >= SWIPE.LOCK || Math.abs(GZ.dy) >= SWIPE.LOCK)) GZ.mode = Math.abs(GZ.dx) > Math.abs(GZ.dy) ? 'h' : 'v';
      if (GZ.mode === 'h') { if (e.cancelable) { e.preventDefault(); GZ.prevented = true; } card.style.transform = 'translateX(' + GZ.dx + 'px)'; }
      gestesRefresh();
    }, { passive: false });
    const fin = cancel => { const v = Math.abs(GZ.dx || 0) / Math.max(1, Date.now() - t0); const w = zone.clientWidth || innerWidth;
      GZ.res = cancel ? 'annulé (touchcancel)' : GZ.mode !== 'h' ? 'pas un geste horizontal' : Math.abs(GZ.dx) > w * SWIPE.COMMIT || v > SWIPE.FLICK ? '✓ la page changerait (' + (GZ.dx < 0 ? 'suivante' : 'précédente') + ')' : 'trop court : la page reviendrait';
      card.style.transition = 'transform .2s ease-out'; card.style.transform = ''; gestesRefresh(); };
    zone.addEventListener('touchend', () => fin(false), { passive: true });
    zone.addEventListener('touchcancel', () => { GZ.tcancel++; fin(true); }, { passive: true });
    zone.addEventListener('pointercancel', () => { GZ.pcancel++; gestesRefresh(); }, { passive: true });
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
  function pbar(cls, label, v, target, unit) {
    const pct = target ? Math.min(100, v / target * 100) : 0;
    return '<div class="pbar ' + cls + '"><div class="lab"><span>' + label + '</span><span><b>' + r0(v) + '</b> / ' + r0(target) + ' ' + unit + '</span></div><div class="track"><i style="width:' + pct + '%"></i></div></div>';
  }
  /* V5.6 (V55-11) : un seul anneau. 128 px (en rem : il suit la taille du texte de l'iPhone), trait de 10 px,
     libellé sur deux lignes courtes ; le texte reste à 8 px ou plus du trait (test layout56). */
  function ringHTML(pct, center, lines, color) {
    const R = 59, C = 2 * Math.PI * R; pct = Math.max(0, Math.min(1, +pct || 0));
    return '<div class="ring"><svg viewBox="0 0 128 128" aria-hidden="true"><circle cx="64" cy="64" r="' + R + '" fill="none" stroke="var(--fill)" stroke-width="10"/><circle cx="64" cy="64" r="' + R + '" fill="none" stroke="' + (color || 'var(--accent)') + '" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + C + '" stroke-dashoffset="' + (C * (1 - pct)) + '" style="transition:stroke-dashoffset .5s"/></svg><div class="in"><b class="tab">' + center + '</b>' + lines.map(l => '<span>' + l + '</span>').join('') + '</div></div>';
  }
  function ring(v, target, label, color) { return ringHTML(target ? v / target : 0, fmtInt(v), [].concat(label), color); }
  function ic(name, cls) { return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (SVGP[name] || '') + '</svg>'; }
