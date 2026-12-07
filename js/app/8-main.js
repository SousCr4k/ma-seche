/* Ma sèche — js/app/8-main.js — démarrage : tables, actions, écouteurs et lancement (chargé en dernier)
 * V5.5 (N3-17) : app.js découpé en scripts classiques chargés dans l'ordre (index.html) ; ils partagent la même portée globale.
 * Les fonctions sont déclarées dans les modules ; tout ce qui s'exécute au chargement est dans 8-main.js. */
'use strict';
  let state = load();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  /* V5.3 (G-01) : bloque la page du fond tant qu'un menu ou un plein écran est ouvert */
  let _lockY = null;
  let _mirrorT = null;
  let _relayBusy = false, _relayLast = 0;
  NAMED_SHEETS.express = openExpress;
  NAMED_SHEETS.outside = () => openOutside();
  NAMED_SHEETS.table = openTable;
  NAMED_SHEETS.photo = openPhoto;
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
    if (LP.ghost && e.target.closest && e.target.closest('#toast')) { LP.ghost = false; return; } // V5.4 : « Annuler » juste après un glissement n'est jamais avalé
    if (LP.hold || (LP.ghost && Date.now() - LP.fired < 350)) { LP.ghost = false; e.preventDefault(); e.stopPropagation(); return; }
    LP.ghost = false;
  }, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest('[data-lp]')) e.preventDefault(); });
  document.addEventListener('toggle', e => { if (e.target && e.target.id === 'stock-det') state.ui._stockOpen = e.target.open; if (e.target && e.target.classList && e.target.classList.contains('jday')) state.ui.jdayOpen = e.target.open; }, true);
  NAMED_SHEETS.log = () => { const L = state.ui._log; if (L) openLog(L.date, L.slot); };
  NAMED_SHEETS.journal = openJournal;
  let plan = null, RECO = null;
  window.addEventListener('resize', () => fitNav());
  NAMED_SHEETS.day = openDaySheet;
  NAMED_SHEETS.checkin = openCheckin;
  /* =====================================================================
   * ÉCRANS PLEIN ÉCRAN : échauffement + séance, cuisine, scanner
   * ===================================================================== */
  let overlayMounted = null;
  let SCRIPT_TXT = null;
  NAMED_SHEETS.rem = openRem;
  /* =====================================================================
   * V4.0 — ACTIVITÉ : enregistrement GPS, import GPX, historique, carte
   * ===================================================================== */
  let MAP = null;
  NAMED_SHEETS.stepshist = openStepsHist;
  NAMED_SHEETS.wdgedit = openWidgetEdit;
  /* ---------- Calculs partagés (mémorisés pendant un rendu) ---------- */
  let _coachMemo = null;
  let _f5 = null, _f5key = '';
  NAMED_SHEETS.verify = openVerify;
  NAMED_SHEETS.plus = () => openPlus();
  /* V5.2 (N3-08) : tes produits remontent en tête — plan de la semaine et liste de courses, favoris, derniers ajouts */
  let _boost = null, _boostKey = '';
  NAMED_SHEETS.search = () => openSearch();
  NAMED_SHEETS.food5 = () => { if (state.ui._f5d) openFood5(state.ui._f5d.key); };
  NAMED_SHEETS.text5 = openText5;
  NAMED_SHEETS.quick5 = openQuick5;
  NAMED_SHEETS.recipe5 = openRecipe5;
  /* Gestes de glissement sur les lignes du journal.
   * V5.5 (S-01) : sur iPhone, événements TACTILES + preventDefault dès que le geste est horizontal (Safari annule un
   * geste horizontal en « pointer events » dès que le doigt dévie : pointercancel). La souris garde les pointer events. */
  (function swipeJournal() {
    let sw = null;
    const begin = (el, x, y) => { sw = { el, x, y, dx: 0, on: false }; };
    const move = (x, y, ev) => {
      if (!sw) return; const dx = x - sw.x, dy = y - sw.y;
      if (!sw.on) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dy) >= Math.abs(dx)) { sw = null; return; } // défilement vertical : on laisse faire
        sw.on = true; sw.el.style.transition = 'none';
      }
      if (ev && ev.cancelable) ev.preventDefault(); // le geste est à nous
      sw.dx = dx; sw.el.style.transform = 'translateX(' + dx + 'px)'; sw.el.classList.toggle('sw-del', dx < -60); sw.el.classList.toggle('sw-dup', dx > 60);
    };
    const end = cancel => {
      if (!sw) return; const s = sw; sw = null;
      s.el.style.transition = ''; s.el.style.transform = ''; s.el.classList.remove('sw-del', 'sw-dup');
      if (!s.on) return;
      LP.fired = Date.now(); LP.ghost = true; // pas de clic fantôme après un glissement
      if (cancel) return;
      if (s.dx < -70) deleteEntry(s.el.dataset.date, +s.el.dataset.i);
      else if (s.dx > 70) openDupEntry(s.el.dataset.date, +s.el.dataset.i);
    };
    document.addEventListener('touchstart', e => { if (e.touches.length !== 1) { sw = null; return; } const el = e.target.closest('.jline'); if (!el) return; begin(el, e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    document.addEventListener('touchmove', e => { if (sw) move(e.touches[0].clientX, e.touches[0].clientY, e); }, { passive: false });
    document.addEventListener('touchend', () => end(false), { passive: true });
    document.addEventListener('touchcancel', () => end(true), { passive: true });
    // souris ou stylet (ordinateur) : pointer events
    document.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; const el = e.target.closest('.jline'); if (!el) return; begin(el, e.clientX, e.clientY); }, { passive: true });
    document.addEventListener('pointermove', e => { if (e.pointerType !== 'touch' && sw) move(e.clientX, e.clientY, null); }, { passive: true });
    document.addEventListener('pointerup', e => { if (e.pointerType !== 'touch') end(false); }, { passive: true });
    document.addEventListener('pointercancel', e => { if (e.pointerType !== 'touch') end(true); }, { passive: true });
  })();
  /* V5.3 (G-01) : tirer la barre grise vers le bas ferme le menu.
     V5.5 (S-01) : au doigt, événements tactiles (Safari annule les pointer events quand il reprend le geste) ; souris et stylet restent en pointer events. */
  (function sheetDrag() {
    const card = document.getElementById('sheet-card'); let d = null;
    const start = (y, target) => { if (!target || !target.closest || !target.closest('.grab')) return; d = { y: y, t: Date.now(), dy: 0 }; card.style.transition = 'none'; };
    const move = y => { if (!d) return false; d.dy = Math.max(0, y - d.y); card.style.transform = 'translateY(' + d.dy + 'px)'; return true; };
    const cancel = () => { d = null; card.style.transition = ''; card.style.transform = ''; };
    const up = () => {
      if (!d) return; const s = d; d = null; card.style.transition = ''; card.style.transform = '';
      const fast = s.dy / Math.max(1, Date.now() - s.t) > 0.6;
      if (s.dy > 120 || (fast && s.dy > 40)) closeSheet();
    };
    card.addEventListener('touchstart', e => { if (e.touches.length === 1) start(e.touches[0].clientY, e.target); else cancel(); }, { passive: true });
    card.addEventListener('touchmove', e => { if (!d) return; if (e.touches.length !== 1) { cancel(); return; } if (move(e.touches[0].clientY) && e.cancelable) e.preventDefault(); }, { passive: false });
    card.addEventListener('touchend', up);
    card.addEventListener('touchcancel', cancel);
    card.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') start(e.clientY, e.target); }, { passive: true });
    card.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') move(e.clientY); }, { passive: true });
    card.addEventListener('pointerup', e => { if (e.pointerType !== 'touch') up(); });
    card.addEventListener('pointercancel', e => { if (e.pointerType !== 'touch') cancel(); });
  })();
  (function swipePages() {
    const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    let peek = null;
    function showPeek(txt, side, k) {
      if (!peek) { peek = document.createElement('div'); peek.className = 'swipe-peek'; peek.setAttribute('aria-hidden', 'true'); document.body.appendChild(peek); }
      peek.textContent = txt; peek.dataset.side = side; peek.style.opacity = Math.min(1, k * 2.5);
    }
    function hidePeek() { if (peek) peek.style.opacity = 0; }
    let g = null, probe = null;
    document.addEventListener('touchstart', e => {
      g = null; probe = null;
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      const why = swipeBlockReason(e.target, t.clientX);
      if (why) { probe = { x: t.clientX, y: t.clientY, why, dx: 0, dy: 0 }; return; }
      const PAGES = swipePageList(); const i = swipeCurrent(PAGES); if (i < 0) return;
      g = { x: t.clientX, y: t.clientY, t: Date.now(), i, PAGES, mode: null, dx: 0, main: document.querySelector('#app main'), strict: !!swipeBlockReason.strict };
      if (!g.main) g = null;
    }, { passive: true });
    document.addEventListener('touchmove', e => {
      if (probe && e.touches.length) { probe.dx = e.touches[0].clientX - probe.x; probe.dy = e.touches[0].clientY - probe.y; }
      if (!g) return;
      if (e.touches.length !== 1) { end(true); return; } // zoom à deux doigts : on rend la main
      const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
      if (!g.mode) {
        if (Math.abs(dx) < SWIPE.LOCK && Math.abs(dy) < SWIPE.LOCK) return;
        g.mode = Math.abs(dx) > (g.strict ? 2.5 : 1) * Math.abs(dy) ? 'h' : 'v'; // V5.6 (V55-08) : depuis la marge d'un graphique, il faut un geste très horizontal
        if (g.mode === 'v') { g = null; return; }
        g.main.style.transition = 'none';
      }
      if (e.cancelable) e.preventDefault(); // le geste est à nous : Safari ne peut plus l'annuler
      const j = g.i + (dx < 0 ? 1 : -1), edge = j < 0 || j >= g.PAGES.length;
      g.dx = edge ? dx / 3 : dx; // résistance au bout de la suite
      g.main.style.transform = 'translateX(' + g.dx + 'px)';
      if (!edge) showPeek(g.PAGES[j].name, dx < 0 ? 'r' : 'l', Math.abs(dx) / innerWidth); else hidePeek();
    }, { passive: false });
    function end(cancel) {
      if (!g || g.mode !== 'h') { g = null; return; }
      const s = g; g = null; hidePeek();
      const v = Math.abs(s.dx) / Math.max(1, Date.now() - s.t);
      const j = s.i + (s.dx < 0 ? 1 : -1);
      const ok = !cancel && j >= 0 && j < s.PAGES.length && (Math.abs(s.dx) > innerWidth * SWIPE.COMMIT || v > SWIPE.FLICK);
      gestLog({ page: s.PAGES[s.i].name, dx: Math.round(s.dx), res: ok ? '✓ → ' + s.PAGES[j].name : cancel ? 'annulé par l\'iPhone (touchcancel)' : j < 0 || j >= s.PAGES.length ? 'bout de la suite, la page revient' : 'trop court, la page revient' });
      LP.fired = Date.now(); LP.ghost = true; // pas de clic fantôme après le geste
      const m = s.main;
      if (!ok || reduce()) { m.style.transition = ok ? '' : 'transform .18s ease-out'; m.style.transform = ''; if (ok) swipeGo(s.PAGES, j); return; }
      const out = s.dx < 0 ? -innerWidth : innerWidth;
      m.style.transition = 'transform .16s ease-in'; m.style.transform = 'translateX(' + out + 'px)';
      setTimeout(() => {
        swipeGo(s.PAGES, j);
        const n = document.querySelector('#app main'); if (!n) return;
        n.style.transition = 'none'; n.style.transform = 'translateX(' + (-out * 0.35) + 'px)';
        requestAnimationFrame(() => requestAnimationFrame(() => { n.style.transition = 'transform .2s ease-out'; n.style.transform = ''; }));
      }, 160);
    }
    const endProbe = () => { if (probe && Math.abs(probe.dx) > 30 && Math.abs(probe.dx) > Math.abs(probe.dy)) gestLog({ page: (swipePageList()[swipeCurrent(swipePageList())] || {}).name || '?', dx: Math.round(probe.dx), res: 'pas de changement : ' + probe.why }); probe = null; };
    document.addEventListener('touchend', () => { endProbe(); end(false); }, { passive: true });
    document.addEventListener('touchcancel', () => { endProbe(); end(true); }, { passive: true });
  })();
  let GZ = null;
  /* Lecture tactile des graphiques */
  document.addEventListener('pointermove', chartRead, { passive: true });
  document.addEventListener('pointerdown', chartRead, { passive: true });
  let PCAM = null;
  NAMED_SHEETS.ob = () => openOnboarding();
  WIDGETS.soir = 'Bilan du soir (après 19 h 30)';
  /* =====================================================================
   * V5.0 — RECETTES : bibliothèque, filtres, coût par portion et par 30 g de protéines
   * ===================================================================== */
  let _rmMemo = null;
  NAMED_SHEETS.rb = openRecipeBuilder;
  let _a11yQ = false;
  new MutationObserver(() => { if (!_a11yQ) { _a11yQ = true; requestAnimationFrame(a11yPass); } }).observe(document.body, { childList: true, subtree: true });
  /* =====================================================================
   * V5.0 — ACTIONS (s'ajoutent aux actions existantes, rien n'est retiré)
   * ===================================================================== */
  const A_REROLL = A.reroll;
  /* V5.5 — actions du sport (SP-01 à SP-12) */
  Object.assign(A, {
    'sp-tab': el => { state.ui.spTab = el.dataset.k; render(); },
    'sp-place-set': el => { sp5().place = { date: todayISO(), p: el.dataset.p }; save(); render(); },
    'sp-start': el => { const k = el.dataset.k, sh = !!el.dataset.short; if (state.sport.active) { toast('Une séance est déjà en cours'); return; } openSheet(spPlaceSheet(k, sh)); },
    'sp-place': el => {
      const p = el.dataset.p, sh = !!el.dataset.short; sp5().place = { date: todayISO(), p }; save();
      const k = spPickForPlace(el.dataset.k, p, spDoneKinds()); if (k !== el.dataset.k) toast('Pas d\'haltères au kot : séance ' + k + ' à la place');
      const need = spMeubles(k, sh); if (need.length) { state.ui._spChk = {}; openSheet(spSafetySheet(need, { k, sh, p })); return; }
      spBegin(k, sh, p);
    },
    'sp-choose': () => openSheet(spChooseSheet()),
    'sp-demo': el => openSheet(spDemoSheet(el.dataset.ex), 'spdemo'),
    'sp-level': el => { const v = sp5(); v.levels[el.dataset.ex] = +el.dataset.i; v.pending = v.pending.filter(p => p.ex !== el.dataset.ex); save(); render(); openSheet(spDemoSheet(el.dataset.ex), 'spdemo'); toast('Niveau changé'); },
    'sp-safety': el => { state.ui._spChk = {}; openSheet(spSafetySheet([el.dataset.m], null)); },
    'sp-safe-chk': el => { const c = state.ui._spChk = state.ui._spChk || {}; const key = el.dataset.m + el.dataset.i; c[key] = !c[key]; el.querySelector('.check').classList.toggle('on', !!c[key]); },
    'sp-safe-ok': el => { const v = sp5(); el.dataset.m.split(',').forEach(m => { v.safety[m] = todayISO(); }); save(); const n = state.ui._spNext; state.ui._spNext = null; closeSheet(); if (n) spBegin(n.k, n.sh, n.p); else render(); },
    'sp-bag': el => { const v = sp5(); v.bag.bottles = Math.max(0, Math.min(12, v.bag.bottles + (+el.dataset.d))); if (+el.dataset.d > 0) v.bottleHint = false; save(); if (state.ui._overlay && state.ui._overlay.type === 'session') renderOverlay(); else render(); },
    'sp-rir': el => { const s = state.sport.active, it = s.items[s.idx]; it.sets[+el.dataset.s].rir = +el.dataset.v; save(); renderOverlay(); },
    'sp-voice': () => { const v = sp5(); v.voice = !v.voice; save(); if (v.voice) Speak.say('Voix activée'); renderOverlay(); },
    'sp-ann-ok': () => { state.sport.active.annSeen = true; save(); renderOverlay(); },
    'sp-ann-undo': el => {
      const s = state.sport.active, v = sp5(), ex = el.dataset.ex; const c = (s.announce || []).find(x => x.ex === ex); if (!c) return;
      v.levels[ex] = c.from; s.announce = s.announce.filter(x => x.ex !== ex);
      s.items.forEach(it => { if (it.ladder === ex && !it.sets.some(z => z.done)) { const lv = spLevelInfo(v.levels, ex); Object.assign(it, { level: lv.idx, label: lv.n, pose: lv.pose, bag: !!lv.bag, tempo: !!lv.tempo, meuble: lv.meuble || SP_LADDERS[ex].meuble || null }); } });
      save(); renderOverlay(); toast('Ancien niveau gardé');
    }
  });
  Object.assign(A, {
    'plus-open': el => { state.ui._plus = { slot: el.dataset.slot || slotByTime(), date: el.dataset.date || todayISO() }; openPlus(); },
    'plus-slot': el => { plusCtx().slot = el.dataset.v; openPlus(); },
    'plus-back': () => openPlus(),
    'plus-recent': el => { const x = recentFoods(plusCtx().slot)[+el.dataset.i]; if (!x) return; addToCart({ name: x.name, g: x.g, unit: x.unit, kcal: x.kcal, p: x.p, c: x.c, f: x.f, conf: FOOD5.CONF[x.conf] || FOOD5.CONF.perso, key: x.key }); openPlus(); },
    'plus-mode': el => {
      const v = el.dataset.v;
      if (v === 'search') { state.ui._srch = { q: '', f: 'all' }; openSearch(); setTimeout(() => { const i = $('#s5-q'); if (i) i.focus(); }, 60); }
      else if (v === 'scan') { closeSheet(); A['scan-open']({ dataset: { for: 'extra' } }); }
      else if (v === 'text') { state.ui._t5 = null; openText5(); }
      else if (v === 'photo') A['photo-open'](el);
      else if (v === 'label') { state.ui._l5 = null; openLabel5(); }
      else if (v === 'recipe') openRecipe5();
      else if (v === 'quick') openQuick5();
      else if (v === 'copy') openCopy5();
      else if (v === 'table') A['table-open'](el);
      else if (v === 'out') A['outside-open'](el);
      else if (v === 'water') { const r = dayRec(todayISO()); r.water = (r.water || 0) + 250; save(); render(); toast('💧 +250 ml'); }
      else if (v === 'more') openMore5();
    },
    'cart-del': el => { cart().splice(+el.dataset.i, 1); refreshNamedSheet(); },
    'cart-commit-force': () => commitCart(true),
    'cart-oil': () => { const e = foodIndex().find(x => x.key === 'gen:g-huile-olive'); addToCart(e ? Object.assign(entryFromFood(e, 4, 'c. à café', 1), { name: 'Huile de cuisson (1 c. à café)' }) : { name: 'Huile de cuisson (1 c. à café)', g: 4, kcal: 36, p: 0, c: 0, f: 4, conf: FOOD5.CONF.est }); refreshNamedSheet(); },
    'cart-commit': () => commitCart(),
    undo: () => { const u = state.ui._undo; state.ui._undo = null; $('#toast').classList.add('hidden'); if (u) { u(); toast('Annulé'); } },
    's5-f': el => { state.ui._srch.f = el.dataset.v; openSearch(); },
    food5: el => { state.ui._f5d = null; openFood5(el.dataset.k); },
    'f5-step': el => { const F = state.ui._f5d; const step = F.unit === 'g' ? 10 : 0.5; F.qty = Math.max(step, Math.round((F.qty + step * (+el.dataset.d)) * 10) / 10); openFood5(F.key); },
    'f5-unit': el => { const F = state.ui._f5d; const e = foodIndex().find(x => x.key === F.key); const g = FOOD5.toGrams(e, F.qty, F.unit); F.unit = el.dataset.v; F.qty = F.unit === 'g' ? Math.round(g) : Math.max(0.5, Math.round(g / (e.units[F.unit] || FOOD5.UNIT_G[F.unit] || 100) * 2) / 2); openFood5(F.key); },
    'f5-add': () => { const F = state.ui._f5d; const e = foodIndex().find(x => x.key === F.key); if (!e) return; const inp = $('#f5-qty'); if (inp) F.qty = parseFloat(String(inp.value).replace(',', '.')) || F.qty; const g = FOOD5.toGrams(e, F.qty, F.unit); addToCart(entryFromFood(e, g, F.unit, F.qty)); state.ui._f5d = null; if (state.ui._srch) openSearch(); else openPlus(); toast('Ajouté au panier · ' + fmtInt(FOOD5.macrosFor(e, g).kcal) + ' kcal'); },
    'f5-fav': () => { const F = state.ui._f5d; const k = F.key.toLowerCase(); state.favFoods = state.favFoods || {}; if (state.favFoods[k]) delete state.favFoods[k]; else state.favFoods[k] = true; save(); openFood5(F.key); },
    't5-parse': () => { const T = state.ui._t5; T.text = ($('#t5-text') || {}).value || T.text; T.res = t5Parse(T.text); openText5(); },
    't5-voice': () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return;
      const r = new SR(); r.lang = 'fr-FR'; r.interimResults = false; toast('🎙 Je t\'écoute…');
      r.onresult = e => { const T = state.ui._t5; T.text = ((T.text || '') + ' ' + e.results[0][0].transcript).trim(); T.res = t5Parse(T.text); openText5(); };
      r.onerror = () => toast('Dictée indisponible : utilise le micro du clavier'); try { r.start(); } catch (e) { }
    },
    't5-alt': el => { const T = state.ui._t5; const x = T.res[+el.dataset.i]; const a = x && x.alt[+el.dataset.j]; if (!a) return; x.alt = [x.e].concat(x.alt.filter(z => z !== a)); x.e = a; x.mac = FOOD5.macrosFor(a, x.g); x.ask = false; x.big = x.mac.kcal > FOOD5.BIG_KCAL || (x.g > FOOD5.BIG_G && x.mac.kcal > 150); openText5(); },
    // V5.2 (N2-12) : cru / cuit choisi pour la ligne, et retenu pour les prochaines fois
    't5-st': el => { const T = state.ui._t5; const i = +el.dataset.i; const x = T.res[i]; if (!x || !x.e) return; const nx = FOOD5.setState(foodIndex(), x, el.dataset.v); nx.okBig = x.okBig; T.res[i] = nx; if (nx.pairKey) { state.rawCooked = state.rawCooked || {}; state.rawCooked[nx.pairKey] = el.dataset.v; save(); } openText5(); },
    't5-okbig': el => { const x = state.ui._t5.res[+el.dataset.i]; if (x) x.okBig = true; openText5(); },
    't5-unk': el => { const x = state.ui._t5.res[+el.dataset.i]; const o = x && x.unk && x.unk.opts[+el.dataset.j]; if (!o) return; x.g = o.g; if (o.unit === 'g') { x.unit = 'g'; x.qty = o.g; } else x.unit = o.unit; x.unk = null; x.mac = FOOD5.macrosFor(x.e, x.g); x.big = x.mac.kcal > FOOD5.BIG_KCAL || (x.g > FOOD5.BIG_G && x.mac.kcal > 150); openText5(); }, // V5.3 (V52-02)
    't5-edit': el => { const T = state.ui._t5; const x = T.res[+el.dataset.i]; if (!x || !x.e) return; const v = prompt('Poids en grammes pour « ' + x.text + ' »', String(Math.round(x.g))); const g = parseFloat(String(v || '').replace(',', '.')); if (!(g > 0)) return; x.g = Math.round(g); x.unit = 'g'; x.qty = x.g; x.unk = null; x.mac = FOOD5.macrosFor(x.e, x.g); x.big = x.mac.kcal > FOOD5.BIG_KCAL || (x.g > FOOD5.BIG_G && x.mac.kcal > 150); x.okBig = false; openText5(); },
    't5-search': el => { const x = state.ui._t5.res[+el.dataset.i]; openSearch(x ? x.text.replace(/[\d.,]+\s*(g|kg|ml|cl|l)?\b/gi, ' ').trim() : ''); },
    't5-add': () => { const T = state.ui._t5; if (T.res.some(x => x.e && (x.ask || x.unk || (x.big && !x.okBig)))) { toast('Réponds d\'abord aux questions de la liste.'); return; } T.res.filter(x => x.e).forEach(x => addToCart(Object.assign(entryFromFood(x.e, x.g, x.unit, x.qty), { okBig: !!x.okBig }))); state.ui._t5 = null; openPlus(); },
    'q5-mode': el => { state.ui._q5m = el.dataset.v; openQuick5(); },
    'q5-add': () => {
      const v = id => { const e = $('#' + id); return e ? parseFloat(String(e.value).replace(',', '.')) : NaN; };
      const n = (($('#q5-n') || {}).value || '').trim() || 'Ajout rapide';
      if ((state.ui._q5m || 'exact') === 'range') { const a = v('q5-min'), b = v('q5-max'); if (!(a > 0) || !(b >= a)) { toast('Indique une fourchette, ex. 650 à 850'); return; } const p = v('q5-p') || 0; const mid = (a + b) / 2; addToCart({ name: n, kcal: Math.round(mid), p, c: Math.max(0, Math.round((mid - p * 4) * 0.55 / 4)), f: Math.max(0, Math.round((mid - p * 4) * 0.45 / 9)), range: [a, b], conf: FOOD5.CONF.est }); }
      else { const k = v('q5-k'); if (!(k >= 0)) { toast('Indique au moins les calories'); return; } const p = v('q5-p') || 0, c = v('q5-c') || 0, fi = v('q5-f'); addToCart({ name: n, kcal: Math.round(k), p, c, f: fi >= 0 ? fi : Math.max(0, Math.round((k - 4 * p - 4 * c) / 9 * 10) / 10), conf: FOOD5.CONF.perso }); } // V5.2 (N2-10) : lipides vides → déduits
      openPlus();
    },
    'l5-add': () => {
      const v = id => { const e = $('#' + id); return e ? parseFloat(String(e.value).replace(',', '.')) : NaN; };
      const n = (($('#l5-n') || {}).value || '').trim(); const k = v('l5-k');
      if (!n || !(k >= 0)) { toast('Nom et kcal pour 100 g, au minimum'); return; }
      const code = 'lbl-' + Date.now().toString(36); const unitG = v('l5-u');
      foodsState()[code] = { name: n, kcal: k, p: v('l5-p') || 0, c: v('l5-c') || 0, f: v('l5-f') || 0, per: 100, unitG: unitG > 0 ? unitG : null, src: 'label', updated: todayISO() };
      state.foodsV = (state.foodsV || 0) + 1; save(true);
      const e = foodIndex().find(x => x.key === 'usr:' + code); const g = v('l5-g') || 100;
      if (e) addToCart(entryFromFood(e, g, 'g', g)); state.ui._l5 = null; openPlus(); toast('Aliment « ' + n + ' » créé (badge Étiquette)');
    },
    copy5: el => { copyFromYesterday(el.dataset.slot); openPlus(); },
    /* V5.5 (C-02) */
    /* V5.5 (R-02) */
    'compose-open': () => openCompose(),
    'compose-pick': el => { composeState()[el.dataset.k] = el.dataset.v; openCompose(); },
    'compose-log': () => { const lines = composeLines(); state.ui._plus = { slot: 'din', date: todayISO(), skipSlot: 'din' }; state.ui._cart = []; lines.forEach(x => addToCart(Object.assign({}, x, { conf: FOOD5.CONF.est, copySlot: 'din' }))); commitCart(true); },
    'compose-keep': () => { const lines = composeLines(); const S = composeState(); const H = state.mealFavs = state.mealFavs || []; const nm = 'Souper : ' + [S.P, S.V, S.C].map(id => (COMPOSE.P.concat(COMPOSE.V, COMPOSE.C).find(x => x[0] === id) || [0, id])[1]).join(' + ');
      H.push({ from: 'compose|' + Date.now(), name: nm, slot: 'din', kcal: Math.round(lines.reduce((a, x) => a + x.kcal, 0)), lines: lines.map(x => Object.assign({}, x, { conf: 'est' })) }); if (H.length > 12) H.shift(); save(); toast('Gardé dans tes repas habituels'); },
    'copy-back': el => { state.ui._copyBack = +el.dataset.v; openCopy5(); },
    'copy-now': el => copyNow(el.dataset.d, el.dataset.slot),
    'habit-save': el => {
      const d = el.dataset.d, sl = el.dataset.slot; const lines = copyLines(d, sl); if (!lines.length) return; const H = state.mealFavs = state.mealFavs || [];
      const k = H.findIndex(h => h.from === d + '|' + sl); if (k >= 0) { H.splice(k, 1); save(); openCopy5(); toast('Retiré de tes repas habituels'); return; }
      const name = (SLOT_NAMES[sl] || 'Hors repas') + ' : ' + lines.map(x => x.name).join(' + ').slice(0, 40);
      H.push({ from: d + '|' + sl, name, slot: sl, kcal: Math.round(lines.reduce((a, x) => a + (x.kcal || 0), 0)), lines }); if (H.length > 12) H.shift(); save(); openCopy5(); toast('Gardé dans tes repas habituels');
    },
    'habit-add': el => { const h = (state.mealFavs || [])[+el.dataset.i]; if (!h) return; const P = plusCtx(); state.ui._cart = []; h.lines.forEach(x => addToCart(Object.assign({}, x, { conf: FOOD5.CONF[x.conf] || FOOD5.CONF.est, copySlot: P.slot }))); commitCart(true); },
    'habit-manage': () => openSheet('<button class="icon-btn sheet-close" data-a="plus-back" aria-label="Retour">' + ic('chevL') + '</button><h2>Mes repas habituels</h2><div class="group">' + (state.mealFavs || []).map((h, i) => '<div class="cell"><div class="grow"><div class="t small">' + esc(h.name) + '</div><div class="s">' + fmtInt(h.kcal) + ' kcal · ' + h.lines.length + ' ligne' + (h.lines.length > 1 ? 's' : '') + '</div></div><button class="mini" data-a="habit-del" data-i="' + i + '" aria-label="Supprimer">' + ic('trash') + '</button></div>').join('') + '</div>', 'habits'),
    'habit-del': el => { (state.mealFavs || []).splice(+el.dataset.i, 1); save(); A['habit-manage'](); },
    'r5-add': el => { const r = (state.myRecipes || []).find(x => x.id === el.dataset.id); if (!r) return; const inp = $('#r5-g-' + r.id); const g = parseFloat(inp && inp.value) || r.portionG || Math.round(r.cookedG / (r.portions || 2)); const k = g / r.cookedG; addToCart({ name: r.name, g, kcal: Math.round(r.mac.kcal * k), p: Math.round(r.mac.p * k), c: Math.round(r.mac.c * k), f: Math.round(r.mac.f * k), conf: FOOD5.CONF.perso, key: 'rec:' + r.id }); openRecipe5(); },
    'copy-url': el => { const url = location.origin + location.pathname + el.dataset.v; try { navigator.clipboard.writeText(url).then(() => toast('Lien copié : colle-le dans un Raccourci iOS')); } catch (e) { toast(url); } },
    'eat-planned': el => quickEat(el.dataset.date, el.dataset.slot),
    'eat-other': el => {
      const date = el.dataset.date, slot = el.dataset.slot;
      if (slot === 'din') { const pd = planDayFor(date); const m = pd && pd.meals.find(x => x.slot === 'din'); if (m && wasteRisk(m.tpl.id, date).length) { A['meal-skip'](el); return; } }
      const r = dayRec(date); r.skip = r.skip || {}; r.skip[slot] = true; r.eaten[slot] = true; save(true); render();
      state.ui._plus = { slot, date }; openPlus(); toast('Repas du plan mis de côté · ajoute ce que tu as mangé');
    },
    'journal-open-d': el => { state.ui.tab = isV5() ? 'journal' : 'today'; state.ui.jDate = el.dataset.date; save(); render(); window.scrollTo(0, 0); },
    'journal-tab': () => { state.ui.tab = isV5() ? 'journal' : 'today'; state.ui.jDate = todayISO(); save(); render(); window.scrollTo(0, 0); },
    'remain-mode': el => { state.ui.remainMode = el.dataset.v; save(); render(); refreshNamedSheet(); },
    'wdg-edit': () => openWidgetEdit(),
    'wdg-tog': el => { const c = widgetCfg(); const k = el.dataset.w; if (c.hidden[k]) delete c.hidden[k]; else c.hidden[k] = true; save(); render(); },
    'wdg-move': el => { const c = widgetCfg(); const i = c.order.indexOf(el.dataset.w); const j = i + (+el.dataset.d); if (i < 0 || j < 0 || j >= c.order.length) return; [c.order[i], c.order[j]] = [c.order[j], c.order[i]]; save(); render(); if (!sheetOpen() || state.ui._sheet !== 'wdgedit') closeSheet(); },
    'wdg-pin': el => { const c = widgetCfg(); c.order = [el.dataset.w].concat(c.order.filter(k => k !== el.dataset.w)); save(); closeSheet(); render(); window.scrollTo(0, 0); },
    'wdg-hide': el => { widgetCfg().hidden[el.dataset.w] = true; save(); closeSheet(); render(); toast('Bloc masqué · Moi → Personnaliser pour le remettre'); },
    'wdg-reset': () => { state.ui.widgets = {}; save(); render(); refreshNamedSheet(); },
    'exp-why': () => openExpWhy(),
    qhelp: el => { const q = QHELP[el.dataset.k]; if (q) openSheet('<h2>' + esc(q[0]) + '</h2><div class="small">' + esc(q[1]) + '</div><button class="btn block mt2" data-a="close">Compris</button>'); },
    'go-courses': () => { if (isV5()) { state.ui.tab = 'plan'; state.ui.planView = 'courses'; } else state.ui.tab = 'courses'; state.ui.coursesView = 'liste'; save(); render(); window.scrollTo(0, 0); },
    'plan-view': el => { state.ui.planView = el.dataset.v; save(); render(); window.scrollTo(0, 0); },
    'prog-view': el => { state.ui.progView = el.dataset.v; save(); render(); },
    'prog-go': el => { state.ui.tab = isV5() ? 'progres' : 'sport'; if (!isV5()) state.ui.sportView = 'progress'; state.ui.progView = el.dataset.v; save(); render(); window.scrollTo(0, 0); },
    'p-per': el => { state.ui.pPer = el.dataset.v; save(); render(); },
    'p-ov': el => { state.ui.pOv = el.dataset.v; save(); render(); },
    'meas-open': () => openMeasure(),
    'meas-save': () => {
      const o = {}; MEAS.forEach(m => { const e = $('#ms-' + m[0]); const v = e ? parseFloat(String(e.value).replace(',', '.')) : NaN; if (v > 5 && v < 250) o[m[0]] = v; });
      if (!Object.keys(o).length) { toast('Aucune mesure saisie'); return; }
      const b = bodyState(); b.meas[todayISO()] = Object.assign(b.meas[todayISO()] || {}, o); save(true); closeSheet(); render(); toast('✓ Mensurations enregistrées');
    },
    'pcam-open': el => { KeepAwake.on(); openOverlay({ type: 'pcam', pose: el.dataset.v }); },
    'pcam-shot': () => {
      const v = $('#pcam-v'); if (!v || !v.videoWidth) { toast('Caméra pas prête : utilise « Choisir »'); return; }
      const cv = document.createElement('canvas'); cv.width = v.videoWidth; cv.height = v.videoHeight; const g = cv.getContext('2d'); g.translate(cv.width, 0); g.scale(-1, 1); g.drawImage(v, 0, 0);
      cv.toBlob(b => { if (b) savePhoto(b, state.ui._overlay.pose); }, 'image/jpeg', 0.88);
    },
    'cmp-pose': el => { state.ui._cmpPose = el.dataset.v; render(); },
    'lock-setup': () => lockSetup(), 'lock-open': () => lockOpen(),
    'lock-off': () => { state.lockProg = { on: false }; save(true); render(); toast('Verrou retiré'); },
    cflag: el => { const d = todayISO(); const f = state.coach.flags = state.coach.flags || {}; const l = f[d] = f[d] || []; const i = l.indexOf(el.dataset.v); if (i >= 0) l.splice(i, 1); else l.push(el.dataset.v); save(); render(); },
    'phase-img': () => exportPhaseImage(),
    'rv-accept': () => decideReview('accept'),
    'rv-refuse': () => decideReview('refuse'),
    'steps-goal-up': () => { const g = stepsState().goals; Object.keys(g).forEach(k => { if (typeof g[k] === 'number') g[k] = Math.round((g[k] + 2000) / 500) * 500; }); save(true); render(); toast('👟 Objectifs de pas relevés de 2 000'); },
    'rv-modify': () => { const p = state.coach.pending; if (!p) return; openSheet('<h2>Modifier la proposition</h2><div class="small muted">Proposé : ' + (p.delta > 0 ? '+' : '') + (p.delta || 0) + ' kcal/jour. Choisis ton ajustement (glucides uniquement, protéines inchangées) :</div><div class="chips mt">' + [-200, -150, -100, -75, -50, -25, 25, 50, 100, 150].map(d => '<button class="chip" data-a="rv-modval" data-v="' + d + '">' + (d > 0 ? '+' : '−') + Math.abs(d) + '</button>').join('') + '</div><button class="btn gray block mt" data-a="close">Annuler</button>'); },
    'rv-modval': el => decideReview('modify', +el.dataset.v),
    'rv-now': () => { const r = COACH.review(reviewInput()); state.coach.pending = Object.assign(r, { decided: false }); state.coach.lastReview = todayISO(); save(); render(); },
    'ob-open': el => { state.ui._ob = { i: 0, d: obDraft(), short: !!(el && el.dataset && el.dataset.short) }; openOnboarding(0); },
    'ob-close': () => { closeSheet(); if (state.flags.fresh) { delete state.flags.fresh; save(); render(); } },
    'ob-set': el => { obGrab(); const O = state.ui._ob; const v = el.dataset.v; O.d[el.dataset.k] = /^\d+(\.\d+)?$/.test(v) && el.dataset.k !== 'shopDay' ? +v : v; openOnboarding(); },
    'ob-excl': el => { obGrab(); const d = state.ui._ob.d; const i = d.exclusions.indexOf(el.dataset.v); if (i >= 0) d.exclusions.splice(i, 1); else d.exclusions.push(el.dataset.v); openOnboarding(); },
    'ob-nav': el => { obGrab(); const O = state.ui._ob; O.i = Math.max(0, Math.min(obSteps().length - 1, O.i + (+el.dataset.d))); openOnboarding(); },
    'ob-later': () => { state.flags.obLater = todayISO(); save(); render(); toast('D\'accord : Moi → Assistant de démarrage, quand tu veux'); },
    'ob-full': () => { obGrab(); state.ui._ob.short = false; state.ui._ob.i = 0; openOnboarding(); },
    'ob-finish': el => { obGrab(); finishOnboarding(el.dataset.v === 'apply'); },
    'j-day': el => { const d = addDays(state.ui.jDate || todayISO(), +el.dataset.d); state.ui.jDate = d > todayISO() ? todayISO() : d; save(); render(); },
    'j-copyday': () => { const d = state.ui.jDate || todayISO(); state.ui._plus = { slot: 'extra', date: d }; state.ui._cart = []; copyFromYesterday('*'); if (!cart().length) { toast('Rien d\'enregistré la veille'); return; } commitCart(); },
    'j-dupopen': el => openDupEntry(el.dataset.date, +el.dataset.i),
    'j-dup': el => { const x = dayRec(el.dataset.date).extras[+el.dataset.i]; if (!x) return; const r = dayRec(todayISO()); const n = Object.assign({}, x, { id: 'e' + Date.now().toString(36), slot: el.dataset.slot, ts: Date.now() }); delete n.imp; r.extras.push(n); save(true); closeSheet(); render(); undoToast('« ' + (x.name || 'Ligne') + ' » dupliqué aujourd\'hui', () => { const rr = dayRec(todayISO()); rr.extras = rr.extras.filter(z => z.id !== n.id); save(true); render(); }); },
    'j-move': el => { const date = el.dataset.date, i = el.dataset.i; openSheet('<h2>Déplacer vers…</h2><div class="lp-list">' + SLOTS5.map(s => '<button class="lp-it" data-a="j-moveto" data-date="' + date + '" data-i="' + i + '" data-slot="' + s[0] + '"><span class="grow"><b>' + s[1] + '</b></span><span class="chev">›</span></button>').join('') + '</div><button class="btn gray block mt" data-a="close">Annuler</button>'); },
    'j-moveto': el => { const x = dayRec(el.dataset.date).extras[+el.dataset.i]; if (x) x.slot = el.dataset.slot; save(true); closeSheet(); render(); },
    'j-del': el => { closeSheet(); deleteEntry(el.dataset.date, +el.dataset.i); },
    'qs-save': () => { const Q = state.ui._qs; if (!Q) return; const x = dayRec(Q.date).extras[Q.i]; if (!x) return; const f = Q.g / Q.g0; x.g = Q.g; ['kcal', 'p', 'c', 'f'].forEach(k => { x[k] = Math.round((Q.base[k] || 0) * f * 10) / 10; }); x.kcal = Math.round(x.kcal); state.ui._qs = null; save(true); closeSheet(); render(); },
    'trash-open': () => { const tr = (state.trash || []).filter(t => Date.now() - t.at < 30 * 864e5); openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>🗑 Corbeille</h2><div class="small muted">Gardée 30 jours.</div><div class="group mt">' + tr.map((t, i) => '<div class="cell"><div class="grow"><div class="t small">' + esc(t.entry.name || 'Ligne') + '</div><div class="s">' + esc(fmtDayDate(t.date)) + ' · ' + fmtInt(t.entry.kcal || 0) + ' kcal</div></div><button class="btn sm" data-a="trash-restore" data-i="' + i + '">Restaurer</button></div>').join('') + '</div>'); },
    'trash-restore': el => { const tr = (state.trash || []).filter(t => Date.now() - t.at < 30 * 864e5); const t = tr[+el.dataset.i]; if (!t) return; dayRec(t.date).extras.push(t.entry); state.trash = state.trash.filter(z => z !== t); save(true); closeSheet(); render(); toast('Restauré ✓'); },
    'pause-open': () => openPause(),
    'bk-snooze': () => { state.flags.bkSnooze = todayISO(); save(); render(); },
    'moi-page': el => { state.ui.moiPage = el.dataset.v || ''; save(); render(); window.scrollTo(0, 0); },
    'pause-set': el => { const v = +el.dataset.v; const t = todayISO(); pauses().push({ from: t, to: v > 0 ? addDays(t, v - 1) : null }); save(true); closeSheet(); render(); toast('⏸ Pause activée'); },
    'pause-end': () => { const p = currentPause(); if (p) { p.to = addDays(todayISO(), -1); if (p.to < p.from) state.pauses = pauses().filter(z => z !== p); } save(true); render(); toast('▶ C\'est reparti'); },
    'csv-export': () => exportCSV(),
    'csv-confirm': () => confirmCsv(),
    'privacy-open': () => openPrivacy(),
    layout: el => { state.ui.layout = el.dataset.v; normTab(); state.ui.tab = 'reglages'; save(); render(); toast(el.dataset.v === 'classic' ? 'Disposition classique (5 onglets d\'avant)' : 'Nouvelle disposition : Aujourd\'hui · Journal · ＋ · Plan · Progrès · Moi'); },
    'rc-filter': el => { const F = state.ui.rf = state.ui.rf || {}; const k = el.dataset.k, v = +el.dataset.v; if (F[k] === v) delete F[k]; else F[k] = v; save(); render(); },
    'rc-menu': el => openRecipeMenu(el.dataset.id),
    'rc-view': el => openRecipeView(el.dataset.id),
    'rc-fav': el => { const id = el.dataset.id; if (state.favs[id]) delete state.favs[id]; else state.favs[id] = true; save(); openRecipeMenu(id); toast(state.favs[id] ? '★ Privilégiée dans les prochains plannings' : 'Retirée des recettes privilégiées'); },
    'myrec-del': el => { const r = (state.myRecipes || []).find(x => x.id === el.dataset.id); if (!r) return; state.myRecipes = state.myRecipes.filter(x => x !== r); state.trashRec = (state.trashRec || []).concat([r]).slice(-20); state.foodsV = (state.foodsV || 0) + 1; save(true); render(); undoToast('Recette supprimée', () => { state.myRecipes.push(r); state.foodsV++; save(true); render(); }); },
    'rb-open': () => { openRecipeBuilder(); },
    'rb-del': el => { rbState().lines.splice(+el.dataset.i, 1); openRecipeBuilder(); },
    'rb-addf': el => { const e = foodIndex().find(x => x.key === el.dataset.k); if (!e) return; rbState().lines.push(rbLine(e, 100)); openRecipeBuilder(); toast('Ajouté : règle le poids (g)'); },
    'rb-parse': () => { const R = rbState(); R.text = ($('#rb-text') || {}).value || ''; const res = t5Parse(R.text); let n = 0; res.forEach(x => { if (x.e) { R.lines.push(rbLine(x.e, x.g)); n++; } }); R.text = ''; openRecipeBuilder(); toast(n + ' ingrédient' + (n > 1 ? 's' : '') + ' reconnu' + (n > 1 ? 's' : '') + (res.length > n ? ' · ' + (res.length - n) + ' à ajouter à la main' : '')); },
    'rb-save': () => {
      const R = rbState(); const ck = +R.cookedG; if (!R.lines.length || !(ck > 0)) return;
      const T = rbTotals(R); const pz = Math.max(1, +R.portions || 1);
      state.myRecipes = state.myRecipes || [];
      state.myRecipes.push({ id: 'r' + Date.now().toString(36), name: (R.name || '').trim() || 'Ma recette', items: R.lines.slice(), mac: { kcal: Math.round(T.kcal), p: Math.round(T.p * 10) / 10, c: Math.round(T.c * 10) / 10, f: Math.round(T.f * 10) / 10 }, cookedG: ck, portions: pz, portionG: Math.round(ck / pz), created: todayISO() });
      state.foodsV = (state.foodsV || 0) + 1; state.ui._rb = null; save(true); closeSheet(); render(); toast('✓ Recette enregistrée : disponible dans ＋ → Recette maison');
    },
    'regen-din': el => { const id = regenDinner(el.dataset.k); if (!id) { toast('Pas d\'autre souper compatible cette semaine'); return; } A['swap-tpl']({ dataset: { k: el.dataset.k, id } }); },
    'lock-din': el => { const L = state.week.locked = state.week.locked || {}; const k = el.dataset.k; if (L[k]) delete L[k]; else L[k] = true; save(); closeSheet(); render(); toast(L[k] ? '🔒 Souper verrouillé : « Autre combinaison » ne le changera pas' : '🔓 Souper déverrouillé'); },
    reroll: el => {
      const L = state.week.locked || {}; const keep = DAY_KEYS.slice(0, 5).map((k, i) => L[k] ? i : -1).filter(i => i >= 0);
      if (!keep.length) { A_REROLL(el); return; }
      const cur = state.week.dinners.slice(); const fixed = {}; keep.forEach(i => { fixed[i] = cur[i]; });
      state.week.seed = (state.week.seed + 7919) % 1e9;
      const seq = rotGen(state.week.seed, null, fixed); // V5.3 : la rotation se construit autour des soupers verrouillés
      if (!seq) { toast('Pas d\'autre combinaison compatible avec tes soupers verrouillés'); return; }
      state.week.dinners = seq; state.week.subs = {}; state.week.force = {}; save(); render(); toast('Nouvelle combinaison · ' + keep.length + ' souper' + (keep.length > 1 ? 's' : '') + ' verrouillé' + (keep.length > 1 ? 's' : '') + ' gardé' + (keep.length > 1 ? 's' : ''));
    },
    'cs-go': el => csGo(+el.dataset.d),
    'cs-fail': () => openFail(),
    'cs-voice': () => voiceToggle(),
    'cs-eaten': el => { voiceStop(); closeOverlay(); state.ui._log = null; openLog(el.dataset.date, el.dataset.slot); },
    'cook-dark': () => { state.ui.cookDark = !state.ui.cookDark; save(); renderOverlay(); },
    'cook-view': el => { const ov = state.ui._overlay; if (!ov) return; ov.view = el.dataset.v; ov.keepScroll = false; renderOverlay(); },
    'shop-share': async () => { const t = shopShareText(); try { if (navigator.share) { await navigator.share({ text: t, title: 'Liste de courses' }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(t); toast('Liste copiée'); } catch (e) { toast('Partage indisponible'); } },
    'prot-cmp': () => openProtCmp(),
    'man-add': () => { const i = $('#man-n'); const n = i && i.value.trim(); if (!n) return; (state.week.manual = state.week.manual || []).push({ n: n.slice(0, 60), done: false }); save(); render(); },
    'man-chk': (el, e) => { if (e && e.target.closest('[data-a="man-del"]')) return; const x = (state.week.manual || [])[+el.dataset.i]; if (x) { x.done = !x.done; Haptic.tap(); save(); render(); } },
    'man-del': el => { (state.week.manual || []).splice(+el.dataset.i, 1); save(); render(); }
  });
  /* ---------- Saisies (change) ---------- */
  document.addEventListener('change', async e => {
    const el = e.target; const c = el.dataset && el.dataset.c; if (!c) return;
    const num = () => parseFloat(String(el.value).replace(',', '.'));
    if (c === 'hide-weight') { state.ui.hideWeight = el.checked; save(); render(); }
    else if (c === 'j-incomplete') { const r = dayRec(state.ui.jDate || todayISO()); r.incomplete = el.checked; if (el.checked) r.complete = false; save(true); render(); }
    else if (c === 'j-complete') { const r = dayRec(state.ui.jDate || todayISO()); r.complete = el.checked; if (el.checked) r.incomplete = false; save(true); render(); }
    else if (c === 'f5-qty') { const F = state.ui._f5d; if (F && num() > 0) { F.qty = num(); openFood5(F.key); } }
    else if (c === 't5-text') { if (state.ui._t5) state.ui._t5.text = el.value; }
    else if (c === 'ob' || c === 'ob-kit') { obGrab(); }
    else if (c === 'ob-chk') { state.ui._ob.d[el.dataset.k] = el.checked; }
    else if (c === 'ob-kitchk') { state.ui._ob.d.kitchen[el.dataset.k] = el.checked; }
    else if (c === 'ob-rate') { obGrab(); state.ui._ob.d.ratePct = num(); openOnboarding(); }
    else if (c === 'pf-rate') { state.profile.ratePct = num(); save(true); render(); }
    else if (c === 'pf-floor') { const v = num(); if (v >= 1400 && v <= 3000) { state.profile.kcalFloor = Math.round(v / 50) * 50; save(true); render(); } else toast('Plancher entre 1 400 et 3 000 kcal'); }
    else if (c === 'pf-bilan') { state.profile.bilanDay = el.value; save(); render(); }
    else if (c === 'pf-weekend') { state.profile.weekendMode = el.value; save(); render(); }
    else if (c === 'water-auto') { state.profile.waterAuto = el.checked; save(); render(); }
    else if (c === 'evening-card') { const w = widgetCfg(); if (el.checked) delete w.hidden.soir; else w.hidden.soir = true; save(); render(); }
    else if (c === 'backup-noprog') { state.ui.backupNoProg = el.checked; save(); }
    else if (c === 'rem-max3') { remState().max3 = el.checked; save(); render(); }
    else if (c === 'rem-quiet') { const r = remState(); r.quiet = Object.assign({ from: '22:00', to: '07:00' }, r.quiet || {}, { on: el.checked }); save(); render(); }
    else if (c === 'rem-qfrom' || c === 'rem-qto') { const r = remState(); r.quiet = r.quiet || { on: true }; r.quiet[c === 'rem-qfrom' ? 'from' : 'to'] = el.value; save(); render(); }
    else if (c === 'cmp-a' || c === 'cmp-b') { state.ui[c === 'cmp-a' ? '_cmpA' : '_cmpB'] = el.value; render(); }
    else if (c === 'pcam-file') { const f = el.files && el.files[0]; el.value = ''; if (f) savePhoto(f, state.ui._overlay ? state.ui._overlay.pose : 'face'); }
    else if (c === 'lab5-photo') { const f = el.files && el.files[0]; el.value = ''; if (f) labelFromPhoto(f); }
    else if (c === 'prodlabel-photo') { const f = el.files && el.files[0]; el.value = ''; if (f) labelFromPhoto(f, o => { [o.k, o.p, o.c, o.f].forEach((v, i) => { const e = $('#m' + i); if (e && v != null) e.value = v; }); [o.s, o.sat, o.fib, o.salt].forEach((v, i) => { const e = $('#mx' + i); if (e && v != null) e.value = v; }); }); }
    else if (c === 'recphoto') {
      const f = el.files && el.files[0]; const id = el.dataset.id; el.value = ''; if (!f) return;
      try { const b = await compressImage(f, 1000); await PhotoDB.put('rec-' + id, b); if (PHOTO_URLS['rec-' + id]) URL.revokeObjectURL(PHOTO_URLS['rec-' + id]); PHOTO_URLS['rec-' + id] = URL.createObjectURL(b); render(); openRecipeView(id); toast('Photo enregistrée sur ton téléphone ✓'); } catch (err) { toast('Impossible d\'enregistrer la photo'); }
    }
    else if (c === 'inv-exp') { if (el.value) { Stock.ensure(state, todayISO()); state.stock.lots.filter(l => l.id === el.dataset.id).forEach(l => { l.end = el.value; l.kind = 'limite'; }); Stock.sync(state); save(); render(); } }
    else if (c === 'csv-import') {
      const f = el.files && el.files[0]; el.value = ''; if (!f) return;
      const rd = new FileReader(); rd.onload = () => { const a = analyseCSV(String(rd.result), f.name); if (!a) { toast('Fichier non reconnu : il faut au moins une colonne « date »'); return; } state.ui._csv = a; openCsvPreview(); }; rd.readAsText(f);
    }
    else if (c === 'rb-g') { const R = rbState(); const l = R.lines[+el.dataset.i]; if (l && num() >= 0) { l.g = num(); openRecipeBuilder(); } }
    else if (c === 'rb-name') { rbState().name = el.value; }
    else if (c === 'rb-cooked') { rbState().cookedG = num() > 0 ? num() : ''; openRecipeBuilder(); }
    else if (c === 'rb-portions') { rbState().portions = Math.max(1, Math.round(num()) || 1); openRecipeBuilder(); }
  });
  /* ---------- Saisies en direct (input) : recherche, curseur de quantité, comparaison photo ---------- */
  let _qsLast = null;
  document.addEventListener('input', e => {
    const el = e.target; const c = el.dataset && el.dataset.c; if (!c) return;
    if (c === 's5-q') { const S = state.ui._srch; S.q = el.value; const box = $('#s5-res'); if (box) box.innerHTML = searchRows(FOOD5.search(foodIndex(), S.q, S.f, 30, foodBoost())); }
    else if (c === 'rb-q') { const box = $('#rb-res'); if (box) { const res = el.value.trim().length > 1 ? FOOD5.search(foodIndex(), el.value, 'all', 8, foodBoost()) : []; box.innerHTML = res.map(x => '<button class="cell tap" data-a="rb-addf" data-k="' + esc(x.key) + '"><span class="grow small">' + esc(x.n) + '</span><span class="xs muted">' + fmtInt(x.m[0]) + ' kcal/100 g</span></button>').join(''); } }
    else if (c === 'qs-range') {
      const Q = state.ui._qs; if (!Q) return; const g = +el.value;
      if (g !== _qsLast) { _qsLast = g; Haptic.tap(); }
      Q.g = g; const v = $('#qs-v'); if (v) v.textContent = fmtN(g, 0) + ' g · ' + fmtInt((Q.base.kcal || 0) * g / Q.g0) + ' kcal';
    }
    else if (c === 'cmp-slide') { const t = $('#cmp-top'); if (t) t.style.clipPath = 'inset(0 ' + (100 - el.value) + '% 0 0)'; }
    else if (c === 'ob-rate') { const O = state.ui._ob; if (!O) return; const h = document.querySelector('#sheet-card .hero-k'); if (h) h.textContent = fmtN(+el.value, 2) + ' % / semaine'; }
    else if (c === 'pf-rate') { const card = el.closest('.card'); const b = card && card.querySelector('b.grow'); if (b) b.textContent = fmtN(+el.value, 2) + ' % du poids / semaine'; }
  });
  NAMED_SHEETS.label5 = openLabel5;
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
    } else if (c === 'rem-stock') { remState().stockEvening = el.checked; save(); render(); // V5.7 (ST-40)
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
  setInterval(tick, 250);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { mirrorSave(true); if (REC.on) { REC.hiddenAt = Date.now(); recPersist(true); } return; }
    if (REC.on && REC.hiddenAt && Date.now() - REC.hiddenAt > 60000) { REC.gaps++; toast('⚠️ Coupure de ' + Math.round((Date.now() - REC.hiddenAt) / 60000) + ' min : iOS a mis le GPS en pause (écran verrouillé).'); }
    REC.hiddenAt = 0;
    if (!state.ui._overlay) render();
    // V4.2 : plus de fenêtre surgissante pour les pas — synchro silencieuse
    relayPull(!!state.ui._awaitRelay); state.ui._awaitRelay = null;
    if (state.ui._awaitPaste && Date.now() - state.ui._awaitPaste < 180000) { state.ui._awaitPaste = null; toast('👟 Touche l\'indicateur de synchro pour coller tes pas'); }
    if (state.ui._awaitHist && Date.now() - state.ui._awaitHist < 180000) { state.ui._awaitHist = null; openSheet('<h2>📈 Importer l\'historique</h2><div class="small muted">Scriptable a copié ton historique de pas.</div><button class="btn orange block mt" data-a="steps-paste">' + ic('down') + ' Coller l\'historique</button><button class="btn gray block" data-a="close">Plus tard</button>'); }
    const E = state.ui._exp; if (E && E.waiting) { E.waiting = false; E.i++; if (sheetOpen() && state.ui._sheet === 'express') openExpress(); }
    if (state.ui._awaitAi && Date.now() - state.ui._awaitAi < 900000 && state.ui._sheet === 'photo') { state.ui._awaitAi = null; toast('Copie la réponse de l\'IA puis touche « Coller la réponse »'); }
  });
  NAMED_SHEETS.goutsheet = () => { if (state.ui._food) openGout(state.ui._food); };
  NAMED_SHEETS.semaine = openSemaine;
  NAMED_SHEETS.wkchange = openWkChange;
  Object.assign(A, {
    info: el => openSheet('<h2>' + esc(el.dataset.t) + '</h2><p class="small">' + esc(el.dataset.x) + '</p><button class="btn gray block mt" data-a="close">OK</button>'),
    'gestes-open': () => { state.ui._overlay = { type: 'gestes' }; renderOverlay(); }, // V5.5 (S-01)
    'gestes-copy': () => { const z = GZ || {}; const txt = 'Ma sèche ' + APP_LABEL + ' · ' + navigator.userAgent + '\nZone de test : ' + JSON.stringify(z) + '\n' + GESTLOG.map(o => o.at.toLocaleTimeString('fr-BE') + ' ' + o.page + ' ' + o.dx + ' px : ' + o.res).join('\n'); try { navigator.clipboard.writeText(txt).then(() => toast('Rapport copié : colle-le dans ton message')); } catch (e) { toast('Copie impossible : fais une capture d\'écran'); } },
    'gout-open': el => openGout(el.dataset.k),
    'food-set': el => foodSet(el.dataset.k, el.dataset.v, el.dataset.w),
    'food-ok': () => foodOk(),
    'unlock-ask': el => { const L = el.dataset.v; const u = prefsObj().unlock;
      if (u[L]) { delete u[L]; Object.keys(prefsObj().foods).forEach(k => { const e = foodEntry(k); if (e && e.lock === L) delete prefsObj().foods[k]; }); save(); applyPrefs(); render(); toast('🔒 Reverrouillé : ' + LOCK_TXT[L]); return; }
      openSheet('<h2>Déverrouiller : ' + esc(LOCK_TXT[L]) + ' ?</h2><div class="banner warn"><span>⚠️</span><div class="grow small">' + (L === 'allergie' ? '<b>Allergie aux amandes</b>Ne déverrouille que si un médecin t\'a confirmé que tu n\'es plus allergique.' : '<b>Lactose</b>Ta règle actuelle : sans lactose. Ne déverrouille que si tu digères le lactose sans souci.') + '</div></div><div class="small">Les aliments restent décochés : tu choisis ensuite lesquels cocher dans Mes goûts.</div><button class="btn red block mt" data-a="unlock-ok" data-v="' + L + '">Oui, déverrouiller</button><button class="btn gray block" data-a="close">Annuler</button>'); },
    'unlock-ok': el => { prefsObj().unlock[el.dataset.v] = true; save(); applyPrefs(); closeSheet(); render(); toast('Déverrouillé : à cocher dans Moi → Mes goûts'); },
    'trial-keep': el => { const k = el.dataset.k; const p = prefsObj(); p.foods[k] = el.dataset.v === '1' ? { st: 'on' } : { st: 'off' }; syncProfileExcl(); applyPrefs(); if (el.dataset.v !== '1') replaceMasked(); save(); render(); toast(el.dataset.v === '1' ? '✓ ' + foodName(k) + ' gardé' : '☐ ' + foodName(k) + ' : pas pour moi'); },
    'rc-mode': el => { state.ui.rcMode = el.dataset.v; save(); render(); },
    'plats-tab': el => { state.ui.platsTab = el.dataset.v; save(); render(); },
    'plat-view': el => { const t = dishById(el.dataset.id); if (!t) return; openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>' + esc(t.n) + '</h2>' + (dishReason(t) ? '<div class="small muted">' + esc(dishReason(t)) + '</div>' : '') + '<div class="sec-title">Ingrédients</div><div class="small">' + t.items.filter(i => CAT_INDEX[i.id]).map(i => esc(CAT_INDEX[i.id].s || CAT_INDEX[i.id].n)).join(' · ') + '</div>' + (t.tip ? '<div class="tip small mt">💡 ' + esc(t.tip) + '</div>' : '')); },
    'dish-set': el => dishSet(el.dataset.id, el.dataset.v, el.dataset.w),
    'dish-fav': el => { const id = el.dataset.id; if (state.favs[id]) delete state.favs[id]; else state.favs[id] = true; save(); applyPrefs(); render(); toast(state.favs[id] ? '★ Favori : revient plus souvent (au plus une fois toutes les 2 semaines)' : 'Retiré des favoris'); },
    'rate-din': el => rateDin(el.dataset.date, +el.dataset.v),
    'rate-skip': el => { state.ui.rateSkip = state.ui.rateSkip || {}; state.ui.rateSkip[el.dataset.date] = true; save(); render(); },
    'wk-open': () => { plan = buildWeek(state); openSemaine(); },
    'wk-back': () => { state.ui._wkc = null; openSemaine(); },
    'wk-change': el => { state.ui._wkc = { k: el.dataset.k, slot: el.dataset.slot || 'din', page: 0 }; openWkChange(); },
    'wk-more': () => { const C = state.ui._wkc; if (!C) return; C.page = ((C.page || 0) + 1) % (C.pages || 1); openWkChange(); },
    'wk-pick': el => wkPick(el.dataset.id),
    'wk-pick-ok': el => { const C = state.ui._wkc; if (!C) return; state.ui._wkc = null; state.ui._wkBack = true; A['swap-tpl']({ dataset: { k: C.k, id: el.dataset.id } }); },
    'wk-pin': el => { const L = state.week.locked = state.week.locked || {}; const k = el.dataset.k; if (L[k]) delete L[k]; else L[k] = true; save(); openSemaine(); toast(L[k] ? '📌 Épinglé : « Tout regénérer » le garde' : 'Désépinglé'); },
    'wk-xchg': el => openXchg(el.dataset.k),
    'wk-regen': () => { if (weekStatus() !== 'proposal') { toast('Semaine validée : plus de nouveau tirage, seulement des échanges'); return; } state.ui._wkBack = true; A.reroll({ dataset: {} }); },
    'wk-validate': () => { validateWeek(false); save(); render(); closeSheet(); toast('✓ Semaine validée : ta liste de lundi est prête'); }
  });
  /* Actions existantes enrichies (rien n'est retiré) */
  const A_NEWWEEK53 = A.newweek, A_REROLL54 = A.reroll, A_SWAPDO53 = A['swap-do'], A_SWAPTPL53 = A['swap-tpl'];
  A.newweek = () => { const next = prepareNextWeek(); save(); render(); toast('Semaine du ' + fmtDayDate(next) + ' prête : à valider avant lundi 8 h'); };
  A.reroll = el => {
    if (weekStatus() === 'validated') { toast('Semaine validée : plus de nouveau tirage, seulement des échanges avec ce que tu as'); return; }
    A_REROLL54(el); if (state.ui._wkBack) { state.ui._wkBack = null; openSemaine(); }
  };
  A['swap-do'] = el => {
    const i = DAY_KEYS.indexOf(el.dataset.k), j = +el.dataset.j; const why = swapEveningsIssue(state, i, j);
    if (why) { openSheet('<h2>Échange refusé</h2><div class="banner warn"><span>⛔</span><div class="grow small"><b>' + esc(DAY_NAMES[el.dataset.k]) + ' ⇄ ' + esc(DAY_NAMES[DAY_KEYS[j]]) + '</b>' + esc(why) + '.</div></div><button class="btn gray block mt" data-a="wk-open">' + ic('chevL') + ' Ma semaine</button>'); return; }
    const fromWk = state.ui._sheet === 'xchg'; A_SWAPDO53(el); if (fromWk && !sheetOpen()) openSemaine();
  };
  A['swap-tpl'] = el => {
    const i = DAY_KEYS.indexOf(el.dataset.k); const why = changeFeasibleIssue(i, el.dataset.id);
    if (why) { openSheet('<h2>Changement refusé</h2><div class="banner warn"><span>⛔</span><div class="grow small">' + esc(why) + '</div></div><button class="btn block mt" data-a="wk-change" data-k="' + el.dataset.k + '" data-slot="din">Voir les remplaçants faisables</button><button class="btn gray block" data-a="close">Fermer</button>'); return; }
    A_SWAPTPL53(el); if (state.ui._wkBack && !sheetOpen()) { state.ui._wkBack = null; openSemaine(); }
  };
  const A_REGEN53 = A['regen-din'];
  A['regen-din'] = el => { // semaine validée : « Proposer un autre souper » pioche parmi les remplaçants faisables
    if (weekStatus() !== 'validated') { A_REGEN53(el); return; }
    const i = DAY_KEYS.indexOf(el.dataset.k); const L = swapCandidates(state, i, swapOpts(i, 'din')).list;
    if (!L.length) { closeSheet(); toast('Semaine validée : aucun autre souper équivalent faisable avec ce que tu as. Échange plutôt avec un autre soir.'); return; }
    A['swap-tpl']({ dataset: { k: el.dataset.k, id: L[Math.floor(Math.random() * Math.min(3, L.length))].id } });
  };
  document.addEventListener('input', e => { if (e.target && e.target.id === 'food-q') filterFoodRows(e.target.value); });
  /* =====================================================================
   * DÉMARRAGE
   * ===================================================================== */
  window.addEventListener('pagehide', () => mirrorSave(true));
 window.addEventListener('scroll', onScrollTop, { passive: true });
 onScrollTop();
  const loadedAt = state.savedAt || 0, wasRescued = !!state.ui._rescued;
  document.addEventListener('click', e => { const a = e.target.closest('a[data-exp]'); if (!a) return; const E = state.ui._exp; const it = expressItems()[E ? E.i : 0]; if (it) { shopCfg().sent[it.r.l.id] = Date.now(); save(true); } if (E) E.waiting = true; }, true);
  if (state.ui._rescued) { state.ui._rescued = false; }
  else save();
  render();
  typoWatch(); // V5.6 (V55-01)
  reconcileStorage(loadedAt, wasRescued);
  try { oneTimeShift1130(); } catch (e) { console.warn('décalage unique', e); }
  try { handleQuickLink(); } catch (e) { console.warn('lien rapide', e); }
  // V5.1 : premier lancement → l'assistant s'ouvre tout seul (après la récupération éventuelle de la copie miroir)
  setTimeout(() => { if (state.flags.fresh && !state.flags.onboarded && !sheetOpen()) { state.ui._ob = { i: 0, d: obDraft(), short: true }; openOnboarding(0); } }, 1200);
  relayPull(true);
  if (window.caches) caches.keys().then(k => k.filter(n => n === 'ma-seche-tiles').forEach(n => caches.delete(n))).catch(() => {});
  setInterval(() => { if (document.visibilityState === 'visible') relayPull(false); }, 10 * 60000);
  loadPhotos().then(() => { if (Object.keys(PHOTO_URLS).length) render(); });
  setTimeout(() => { if (navigator.onLine !== false) ensureLeaflet(20000); }, 5000);
 // précharge la carte (mise en cache pour l'usage hors ligne)
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').then(reg => {
      reg.addEventListener('updatefound', () => { const nw = reg.installing; if (!nw) return; nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) toast('Nouvelle version téléchargée : ferme et rouvre l\'app pour l\'activer.'); }); });
    }).catch(() => {});
  }
  Object.assign(A, stockActions(), budgetActions()); stockListeners(); // V5.7 : le stock intelligent
  window.__app = { get state() { return state; }, render, Stock, sscanGot, stSetFetch, stockOnMeal, stockEveningNote, stockQueueResolve, expiringSoon, invExp, coachData, reviewInput, dayComplete, foodIndex, remNotifList, scriptableURL, icsText, widgetPayload, get plan() { return plan; }, shoppingList: () => shoppingList(state, plan), get REC() { return REC; }, recPos, recStart, recFinish, pocketOn, pocketOff, exportGPX, saveTrack, walkSet, fitNav, wasteRisk, shopPlan, OutParse,
    fitNav, v54: { prefsObj, foodSet, foodOk, dishSet, validateWeek, openSemaine, swapOpts, weekCmp, rateCard, applyPrefs, prepareNextWeek, weekStatus, replaceMasked, changeFeasibleIssue } };

