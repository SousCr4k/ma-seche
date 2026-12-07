/* Ma sèche — js/app/7-moi.js — Moi : progrès, rappels, données, démarrage
 * V5.5 (N3-17) : app.js découpé en scripts classiques chargés dans l'ordre (index.html) ; ils partagent la même portée globale.
 * Les fonctions sont déclarées dans les modules ; tout ce qui s'exécute au chargement est dans 8-main.js. */
'use strict';
  function backupBanner() {
    const rb = rescueBanner(); if (rb) return rb;
    if (daysSince(state.lastBackup) <= 7) return '';
    const when = state.lastBackup ? 'il y a ' + Math.floor(daysSince(state.lastBackup)) + ' jours' : 'jamais';
    return '<div class="banner warn"><span style="font-size:var(--t-20)">💾</span><div class="grow"><b>Sauvegarde conseillée</b><span class="small">Dernière : ' + when + '.</span></div><button class="btn sm" data-a="export">Exporter</button></div>';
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
      '<div class="xs muted mt">Rotation : chaque semaine 1 volaille, 1 volaille ou bœuf, 1 poisson blanc, 1 poisson gras ou crevettes et 1 végétarien ; riz 1 fois au plus, 2 express au moins, et pas deux fois le même plat en 4 semaines (42 soupers).</div></details></div>';
    const row = (i, isStock) => {
      const pr = i.pr; const on = !!chk[i.id];
      let sub;
      if (i.spice) sub = '1 ' + esc(pr.u) + ' suffit pour le mois (quelques pincées)';
      else if (isStock) sub = i.packs + ' × ' + esc(pr.u) + ' · besoin ' + amountTxt(pr, i.monthG, true);
      else sub = i.weekPacks.map((n, k) => 'S' + (k + 1) + ' : ' + (n ? '<b>' + n + '</b>' : '–')).join(' · ') + ' <span class="muted">(' + i.packs + ' × ' + esc(pr.u) + ' au total)</span>';
      return '<div class="item' + (on ? ' checked' : '') + '" data-a="mcheck" data-id="' + i.id + '"><span class="box"></span>' +
        '<button data-a="prod" data-id="' + i.id + '" aria-label="Fiche produit">' + thumb(i.id) + '</button>' +
        '<div class="main"><div class="name">' + (RECO[i.id] ? '<span class="star">★</span>' : '') + esc(pn(pr.n)) + '</div><div class="sub">' + sub + '</div>' + (i.rate ? '<div class="meta"><span class="sp">SuperPlus −10 %</span></div>' : '') + '</div>' +
        '<div class="side"><span class="price-btn" style="pointer-events:none">' + (pr.st === 'e' ? '≈ ' : '') + euro(i.cost) + '</span>' + extLink(i.id) + '</div></div>';
    };
    h += '<div class="sec-title"><span>🫙 Stock sec, conserves & surgelés · 1 fois pour le mois</span><span>' + euro(M.totals.stock) + '</span></div><div class="group">' + stock.map(i => row(i, true)).join('') + '</div>';
    h += '<div class="sec-foot">Quantité totale sur le mois. Surgelés : directement au congélateur en rentrant.</div>';
    h += '<div class="sec-title"><span>🥬 Frais · à racheter chaque semaine</span><span>' + euro(M.totals.frais) + '</span></div><div class="group">' + fresh.map(i => row(i, false)).join('') + '</div>';
    h += '<div class="sec-foot">Nombre de paquets par semaine (' + wk.join(', ') + '). Chaque semaine, l\'onglet « Semaine » te donne la liste exacte.</div>';
    const nChk = stock.filter(i => chk[i.id]).length;
    if (nChk) h += '<button class="btn block mt2" data-a="month-done">' + ic('check') + ' Stock du mois acheté : ranger ' + nChk + ' article' + (nChk > 1 ? 's' : '') + ' dans Mon stock</button>';
    h += '<button class="link-btn mt" data-a="month-uncheck">Tout décocher</button>';
    return h;
  }
  /* ---------- Progrès (V5) ---------- */
  function viewProgress() {
    const today = todayISO(); const pf = state.profile; const log = state.log;
    // V5.2 (N2-08) : un seul poids partout — le poids tendance du coach
    const C = coachData(); const a = C.now ? C.now.t : null, l1 = weeklyLoss(log, today);
    const target = (pf.ratePct || 0.6) / 100 * (a || pf.weightKg || 60);
    const st = rateStatus(l1, target); const wk = weekNumber(state);
    const nW = Object.keys(log).filter(d => log[d].w > 0).length;
    let h = '<div class="card"><div class="row"><div class="grow"><div class="kicker">Poids tendance</div><div class="hero-k">' + (a != null ? fmtN(a, 1) + ' kg' : '—') + '</div></div><div class="right"><div class="kicker">Rythme / semaine</div><div class="hero-k">' + (l1 != null ? (l1 >= 0 ? '−' : '+') + fmtN(Math.abs(l1), 2) : '—') + '</div></div></div>' +
      '<div class="row mt"><span class="b ' + (st.cls || '') + '">' + esc(st.txt) + '</span><span class="xs muted">rythme visé −' + fmtN(target, 2) + ' kg / semaine (' + fmtN(pf.ratePct || 0.6, 1) + ' %) · objectif ' + fmtN(pf.goalWeight || 55, 1) + ' kg · semaine ' + wk + ' · ' + esc(modeLabel()) + '</span></div>';
    if (nW < 3) h += '<div class="tip small">Pèse-toi chaque matin à jeun (onglet Aujourd\'hui) : la tendance démarre dès la première pesée, le rythme hebdomadaire après une semaine. Les décisions sur tes calories viennent du bilan hebdomadaire du coach.</div>';
    h += '</div>';
    h += recoCards(today);
    // Graphique
    h += '<div class="sec-title"><b>Poids</b><span>8 dernières semaines</span></div><div class="card" style="margin-top:0"><div class="legend"><span><i class="kline"></i>Poids tendance</span><span><i class="kdot"></i>Pesée du matin</span></div><div class="chart-wrap" id="chart">' + chartSVG() + '<div class="tooltip hidden" id="tip"></div></div></div>';
    // Journal (vue tableau)
    const ents = logEntries(log).reverse().slice(0, 60);
    const row = e => '<tr><td>' + esc(fmtDayDate(e.date)) + '</td><td>' + (e.w ? '<b>' + fmtN(e.w, 1) + ' kg</b>' : '—') + ' · ' + (e.energy || '–') + '/5 · ' + (e.sleepH ? fmtN(e.sleepH, 1) + ' h' : '–') + ' · ' + (e.digestion || '–') + '/5 <button class="link-btn" data-a="log-del" data-d="' + e.date + '">' + ic('x') + '</button></td></tr>';
    if (ents.length) h += '<details class="more mt2"><summary>Journal (' + ents.length + ' jours)</summary><div class="card" style="margin-top:4px"><table class="kv journal"><tr><td>Date</td><td>Poids · énergie · sommeil · digestion</td></tr>' + ents.map(row).join('') + '</table></div></details>';
    // Réglages du programme
    h += '<div class="sec-title"><b>Programme</b></div><div class="group">' +
      '<div class="cell"><span class="grow">Poids objectif</span><input type="number" inputmode="decimal" step="0.5" style="max-width:110px" value="' + (pf.goalWeight || 55) + '" data-c="pf" data-k="goalWeight"></div>' +
      '<div class="cell"><span class="grow">Maintien estimé (jour de repos)' + (pf.tdeeLive ? '<div class="xs muted">remplacé par ta dépense mesurée : ' + fmtInt(pf.tdeeLive) + ' kcal</div>' : '') + '</span><input type="number" inputmode="numeric" step="50" style="max-width:110px" value="' + (pf.maintenanceKcal || 2100) + '" data-c="pf" data-k="maintenanceKcal"></div>' +
      '<div class="cell"><div class="seg grow"><button class="' + (pf.mode === 'seche' ? 'on' : '') + '" data-a="mode" data-m="seche">Sèche</button><button class="' + (pf.mode === 'maintien' ? 'on' : '') + '" data-a="mode" data-m="maintien">Pause maintien</button><button class="' + (pf.mode === 'reverse' ? 'on' : '') + '" data-a="mode" data-m="reverse">Sortie</button></div></div></div>' +
      '<div class="sec-foot">Sortie de sèche : +100 kcal par semaine jusqu\'à ton maintien (' + fmtInt(maintienKcal(pf, 'repos', state.week.dayTypes)) + ' kcal les jours de repos).</div>';
    return h;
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
      else if (it.kind === 'water') { /* V5.8 (EA-05) : plus de série de 7 rappels d'eau ; un rappel par bouteille, calculé chaque jour (waterBottlePlan) */ }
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
    if (!r.water58) { // V5.8 (EA-05) : les 7 anciens rappels d'eau disparaissent ; ceux modifiés à la main sont gardés et signalés
      let gone = 0, kept = 0;
      REM_KEYS.forEach(k => { const P = r.presets[k]; P.items = P.items.filter(it => {
        if (!/^water\d/.test(it.id)) return true;
        const auto = it.mode !== 'abs' && /^💧 Eau : \d+ ml$/.test(it.title || '') && /en dehors des repas\.$/.test(it.body || '');
        if (auto || it.on === false) { gone++; return false; }
        it.kept58 = true; kept++; return true;
      }); });
      r.water58 = { gone, kept, at: todayISO() };
    }
    return r;
  }
  /* =====================================================================
   * V5.8 — L'EAU PAR BOUTEILLE (EA-01 à EA-06)
   * Tu bois dans une bouteille (1,5 L par défaut) : un seul rappel par bouteille, à l'heure où elle devrait être vide.
   * On boit entre réveil + 30 min et coucher − 1 h 30, 60 % du volume dans la première moitié de cette plage.
   * Pas de relance : une bouteille non marquée vidée ne déclenche pas de 2e rappel.
   * ===================================================================== */
  function waterCfg() {
    const w = state.water = state.water || {};
    if (!(w.bottle >= 500 && w.bottle <= 2000)) w.bottle = 1500;
    w.bottle = Math.round(w.bottle / 250) * 250;
    if (w.mode !== 'aucun') w.mode = 'bouteille';
    return w;
  }
  function litres(ml) { return String(Math.round(ml / 50) * 50 / 1000).replace('.', ',') + ' L'; }
  function fillWords(f) { return f >= 0.9 ? 'presque pleine' : f >= 0.7 ? 'aux trois quarts' : f >= 0.55 ? 'un peu plus de la moitié' : f >= 0.45 ? 'à moitié' : f >= 0.3 ? 'au tiers' : 'un fond'; }
  function waterBottlePlan(date, wake) {
    const W = waterCfg(); const B = W.bottle; const goal = waterGoalFor(date);
    const n = Math.max(1, Math.ceil((goal - 200) / B)); // un reste de moins de 200 ml ne fait pas une bouteille de plus
    const fills = []; for (let i = 0; i < n; i++) fills.push(i < n - 1 ? B : Math.min(B, Math.max(250, Math.round((goal - (n - 1) * B) / 50) * 50)));
    const tw = parseHM(state.sched.targetWake) || 450; wake = wake != null ? wake : tw;
    const bedStart = ((tw - Math.round((state.sched.sleepH || 8) * 60) - 30) % 1440 + 1440) % 1440;
    const start = wake + 30; let end = bedStart - 90; while (end <= start) end += 1440;
    const half = (end - start) / 2, total = fills.reduce((a, b) => a + b, 0);
    let cum = 0;
    const list = fills.map((ml, i) => {
      cum += ml; const V = cum;
      const t = V <= 0.6 * total ? start + V / (0.6 * total) * half : start + half + (V - 0.6 * total) / (0.4 * total) * half;
      return { i: i + 1, ml, t: (Math.round(t / 15) * 15) % 1440 };
    });
    // au plus 4 rappels par jour (petite bouteille) : alors un rappel toutes les 2 bouteilles
    const rem = list.length > 4 ? list.filter((x, k) => k % 2 === 1 || k === list.length - 1) : list;
    return { goal, bottle: B, n, fills, list, rem, total, type: dayTypeFor(date) };
  }
  function waterBottleReminders(date, wake, key) {
    if (waterCfg().mode === 'aucun') return [];
    const P = waterBottlePlan(date, wake); const sport = P.type === 'muscu' || P.type === 'marche' || P.type === 'marche2';
    return P.rem.map(x => {
      const next = P.list[x.i]; // bouteille suivante (index i = numéro + 1 − 1)
      let body;
      if (!next) body = 'C\'était la dernière de la journée (' + litres(P.total) + ' au total). Coche « Bouteille vidée ✓ » dans Aujourd\'hui.';
      else if (next.ml < P.bottle) body = 'Remplis la ' + next.i + 'e à ' + litres(next.ml) + ' (' + fillWords(next.ml / P.bottle) + ')' + (sport && next.i === P.n ? ', et emmène-la à la séance' : '') + '. Coche « Bouteille vidée ✓ » dans Aujourd\'hui.';
      else body = 'Remplis la ' + next.i + 'e' + (sport && next.i === P.n ? ' et emmène-la à la séance' : '') + '. Coche « Bouteille vidée ✓ » dans Aujourd\'hui.';
      return { id: 'bottle' + x.i, t: x.t, title: '💧 Bouteille ' + x.i + ' vidée ? (' + litres(P.bottle) + ')', body, preset: key, bottle: true };
    });
  }
  function nextDateForWd(wd) {
    const day = plan && plan.days.find(d => parseDate(d.date).getDay() === wd); if (day) return day.date;
    const t = todayISO(); const d0 = parseDate(t).getDay(); return addDays(t, (wd - d0 + 7) % 7);
  }
  function remTime(preset, it) {
    if (it.mode === 'abs') return parseHM(it.at) != null ? parseHM(it.at) : 0;
    return (((parseHM(preset.wake) || 450) + (+it.off || 0)) % 1440 + 1440) % 1440;
  }
  /* Rappels actifs d'un jour de la semaine (0 = dimanche) */
  function remindersFor(wd) {
    const r = remState(); const key = r.week[wd] || 'type'; const P = r.presets[key];
    const day = plan && plan.days.find(d => parseDate(d.date).getDay() === wd);
    return remSober(P.items.filter(it => it.on).map(it => {
      const o = { id: it.id, t: remTime(P, it), title: it.title, body: it.body, preset: key };
      if (r.prepAlerts !== false && (it.id === 'dej' || it.id === 'din') && day) {
        const meal = day.meals.find(m => m.slot === it.id);
        if (meal) {
          const pt = prepTimes(meal); const total = pt.prep + pt.cook + prepMargin(); const nm = SLOT_NAMES[it.id].toLowerCase();
          o.t = (o.t - total + 1440) % 1440; o.prep = true;
          o.title = '🍳 Commence ton ' + nm + ' maintenant (' + total + ' min avec marge)';
          o.body = 'pour être prêt à ' + hm(remTime(P, it)) + ' : ' + mealTitle(meal);
        }
      }
      return o;
    }).concat(waterBottleReminders(nextDateForWd(wd), parseHM(P.wake), key)).sort((a, b) => a.t - b.t)).concat(wd === 0 && r.weekReady !== false ? [{ id: 'semaine', t: 14 * 60, title: '🗓 Ta semaine est prête', body: 'Change un plat, échange deux soirs ou valide-la avant lundi 8 h (sinon validation automatique)', preset: key }] : []); // V5.4
  }
  /* V5.5 (UX-07) : la cloche ne compte que ce qui demande une action maintenant (rappel passé depuis moins de 2 h, pas encore fait) */
  function remAction(date, now) {
    const r = state.days[date] || {}; const eaten = r.eaten || {};
    return remindersToday(date).filter(o => o.t <= now && o.t >= now - 120 && !(/^(pdj|dej|col|din)$/.test(o.id) && eaten[o.id]) && !(o.id === 'pesee' && r.weight)).length;
  }
  function remindersToday(date) { const L = remindersFor(parseDate(date).getDay()); const st = remState().stockEvening !== false && stockEveningNote(date); return st ? L.concat([st]).sort((a, b) => a.t - b.t) : L; } // V5.7 (ST-40)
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
    // V5.7 (ST-40, ST-41) : le rappel du soir du stock, à part : une seule fois par jour, seulement s'il y a du 🔴, sur les 3 prochains soirs.
    // Il part dans « once » (et non dans la liste récurrente) : un ancien script Scriptable l'ignore au lieu d'en faire un rappel quotidien.
    const once = [];
    if (r.stockEvening !== false) for (let i = 0; i < 3; i++) { const d = addDays(todayISO(), i); const n = stockEveningNote(d); if (n && (i > 0 || nowMin() < 18 * 60)) once.push({ id: 'stock-' + d, at: d + 'T18:00:00', title: n.title, body: n.body }); }
    return { list: out, once, dropped, daily: out.filter(o => !o.wd).length };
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
    const nl = remNotifList(); if (withNotif) data.notif = nl.list;
    data.once = nl.once; // V5.7 : envoyé aussi avec « ↻ Widget », pour que le rappel du stock reste à jour
    return 'scriptable:///run/' + encodeURIComponent(SCRIPT_NAME) + '?' + (withNotif ? '' : 'notif=0&') + 'd=' + b64url(JSON.stringify(data));
  }
  /* Fichier .ics (calendrier) : alarmes récurrentes, en secours */
  function icsText() {
    const list = remNotifList().list; // le rappel du stock (une seule fois, « once ») ne va pas dans le calendrier récurrent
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
      '<div class="wg"><div class="row" style="gap:4px"><span class="k grow">Ma sèche</span><span>' + d.icon + '</span></div><div class="muted2" style="margin-top:4px">Prochain · ' + (nx ? hm(nx.t) : '—') + '</div><div class="nm">' + esc(nx ? nx.n : 'Repas cochés ✓') + '</div><div class="big" style="color:#ff7a2e;font-size:var(--t-17)">' + esc(cd) + '</div><div style="margin-top:auto"><b>' + p.snap.kcal + ' / ' + d.kcal + ' kcal</b><div class="bar" style="margin-top:4px"><i style="width:' + pct + '%"></i></div></div></div>' +
      '<div class="wg m"><div class="tk"><span style="font-size:var(--t-13);font-weight:var(--w-600)">PROCHAIN · ' + (nx ? hm(nx.t) : '—') + '</span><div class="nm">' + esc(nx ? nx.n : 'Repas cochés') + '</div><div class="big" style="margin-top:auto;font-size:var(--t-17)">' + esc(cd) + '</div><span style="font-size:var(--t-13)">' + esc(nx ? nx.l + (nx.k ? ' · ' + nx.k + ' kcal' : '') : '') + '</span></div>' +
      '<div class="col"><span class="k">' + d.icon + ' ' + esc(d.label) + '</span><b style="font-size:var(--t-15)">' + p.snap.kcal + ' / ' + d.kcal + ' kcal</b><div class="bar"><i style="width:' + pct + '%"></i></div><span class="muted2">P ' + p.snap.p + '/' + d.p + ' · G ' + d.c + ' · L ' + d.f + '</span><span>💧 ' + fmtN(p.snap.water / 1000, 1) + ' / ' + fmtN(d.water / 1000, 1) + ' L</span><div class="bar"><i style="width:' + Math.min(100, p.snap.water / d.water * 100) + '%;background:#3fa7d6"></i></div><b>' + (d.sport ? d.sport.icon + ' ' + d.sport.title + ' ' + hm(d.sport.t) : '😴 Pas de séance') + '</b></div></div>' +
      '<div class="wg lock"><b>🍽 ' + esc(nx ? nx.l + ' · ' + hm(nx.t) : 'Journée bouclée') + '</b><span>' + esc(cd) + '</span><span class="muted2 clamp2">' + esc(nx ? nx.n : '') + '</span></div></div>';
  }
  function openRem() {
    preloadScript();
    const r = remState(); const key = r.edit; const P = r.presets[key]; const today = parseDate(todayISO()).getDay();
    const nl = remNotifList();
    let h = '<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>🔔 Rappels & widgets</h2>' +
      '<div class="small muted">Préréglages en 1 toucher, tout est modifiable. Les rappels sonnent app fermée via Scriptable (ou ton calendrier).</div>' +
      '<button class="btn sm tint block mt" data-a="widget-sync">' + ic('refresh') + ' Mettre à jour le widget de l\'écran d\'accueil</button>';
    h += '<div class="sec-title"><b>Préréglages</b><span>1 toucher</span></div><div class="presets">' + REM_KEYS.map(k => { const p = REM_PRESETS[k]; const days = [0, 1, 2, 3, 4, 5, 6].filter(d => r.week[d] === k).map(d => WD_SHORT[d]).join(' '); return '<button class="preset ' + (key === k ? 'on' : '') + '" data-a="rem-preset" data-k="' + k + '"><span class="pi">' + p.icon + '</span><b>' + esc(remLabel(k)) + '</b><span>' + esc(p.desc) + '</span><span>' + (days ? '🗓 ' + days : 'non utilisé') + '</span></button>'; }).join('') + '</div>';
    h += '<div class="sec-title"><b>Ma semaine</b><button class="link-btn" data-a="rem-auto">Auto (planning sport)</button></div><div class="wd-pick">' + [1, 2, 3, 4, 5, 6, 0].map(d => '<button class="' + (r.week[d] === key ? 'on' : '') + '" data-a="rem-day" data-d="' + d + '" title="' + esc(REM_PRESETS[r.week[d]].label) + '">' + WD_SHORT[d] + '<br>' + REM_PRESETS[r.week[d]].icon + '</button>').join('') + '</div><div class="xs muted mt">Touche un jour pour lui appliquer « ' + esc(remLabel(key)) + ' ». Aujourd\'hui : ' + WD_SHORT[today] + '.</div>';
    h += '<div class="sec-title"><b>' + REM_PRESETS[key].icon + ' ' + esc(remLabel(key)) + '</b><button class="link-btn" data-a="rem-reset">Réinitialiser</button></div>' +
      '<div class="group"><div class="cell"><span class="grow">Réveil de ce préréglage</span><input type="time" style="max-width:120px" value="' + esc(P.wake) + '" data-c="rem-wake"></div><div class="cell"><span class="grow small muted">Les rappels « réveil + … » se décalent avec lui. Le stop caféine reste à 14h (heure fixe).</span></div></div>';
    h += '<div class="group mt">' + P.items.map((it, i) => (it.kept58 ? '<div class="xs muted">Ancien rappel d\'eau gardé : tu l\'avais modifié à la main (les autres sont remplacés par les bouteilles).</div>' : '') + '<div class="rem-row ' + (it.on ? '' : 'off') + '"><label class="toggle"><input type="checkbox" ' + (it.on ? 'checked' : '') + ' data-c="rem-on" data-i="' + i + '"><span></span></label><button class="rt" style="text-align:left" data-a="rem-edit" data-i="' + i + '"><b>' + esc(it.title) + '</b><span>' + (it.mode === 'abs' ? 'heure fixe' : 'réveil + ' + offTxt(it.off)) + ' · ' + esc(it.body).slice(0, 60) + '</span></button><span class="tm">' + hm(remTime(P, it)) + '</span></div>').join('') + '</div>' +
      '<label class="row mt small"><span class="toggle"><input type="checkbox" data-c="rem-prep" ' + (r.prepAlerts !== false ? 'checked' : '') + '><span></span></span><span class="grow">Dîner et souper : sonner au <b>début de la préparation</b> (avec le nom du plat de la semaine et ta marge de ' + prepMargin() + ' min). Renvoie vers l\'iPhone chaque dimanche.</span></label>' +
      waterRemHTML() +
      '<label class="row mt small"><span class="toggle"><input type="checkbox" data-c="rem-stock" ' + (r.stockEvening !== false ? 'checked' : '') + '><span></span></span><span class="grow">🧺 <b>Stock, vers 18 h</b> : « Demain à utiliser : … », une seule fois par soir et <b>seulement s\'il y a quelque chose en 🔴</b>. Jamais une notification par produit. Se met à jour à chaque « Envoyer vers l\'iPhone » ou « ↻ Widget ».</span></label>' +
      '<div class="xs muted mt">Activer / couper un rappel s\'applique à tous les préréglages qui l\'ont.</div><button class="btn gray block" data-a="rem-add">' + ic('plus') + ' Ajouter un rappel</button>';
    h += '<div class="sec-title"><b>📲 Sur l\'iPhone</b><span>' + nl.list.length + ' rappels · ' + nl.daily + ' quotidiens</span></div>' +
      (nl.dropped ? '<div class="alert-or"><span>⚠️</span><div><b>Limite iOS : 64 rappels programmés</b>' + nl.dropped + ' rappels retirés (d\'abord ceux d\'eau, sur les jours au préréglage le plus rare). Coupe quelques rappels, ou passe les rappels d\'eau sur « Aucun ».</div></div>' : '') +
      '<button class="btn orange block" data-a="rem-send">Envoyer vers l\'iPhone (Scriptable) ↗</button>' +
      '<div class="xs muted mt">' + (r.lastSync ? 'Dernier envoi : ' + esc(new Date(r.lastSync).toLocaleString('fr-BE', { dateStyle: 'short', timeStyle: 'short' })) + '. ' : '') + 'À refaire après chaque changement de rappels ou nouvelle semaine.</div>' +
      '<button class="btn gray block" data-a="ics">' + ic('calendar') + ' Exporter en calendrier (.ics) — secours</button>';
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
  function waterRemHTML() { // V5.8 (EA-01, EA-05) : réglage « Rappels d'eau » et aperçu du jour
    const W = waterCfg(); const t = todayISO(); const P = waterBottlePlan(t); const r = remState();
    return '<div class="sec-title"><b>💧 Rappels d\'eau</b><span>' + (W.mode === 'aucun' ? 'coupés' : P.rem.length + ' aujourd\'hui') + '</span></div>' +
      '<div class="group"><div class="cell"><span class="grow">Rappels d\'eau</span><div class="seg sm" role="tablist">' + [['bouteille', 'Par bouteille'], ['aucun', 'Aucun']].map(x => '<button class="' + (W.mode === x[0] ? 'on' : '') + '" data-a="water-mode" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div></div>' +
      '<div class="cell"><span class="grow">Ma bouteille<div class="xs muted">de 0,5 à 2 L</div></span><button class="btn sm gray" data-a="water-bottle" data-d="-250" aria-label="Bouteille plus petite">' + ic('minus') + '</button><b class="tab" style="min-width:56px;text-align:center">' + litres(W.bottle) + '</b><button class="btn sm gray" data-a="water-bottle" data-d="250" aria-label="Bouteille plus grande">' + ic('plus') + '</button></div>' +
      (W.mode === 'aucun' ? '' : '<div class="cell"><span class="grow small">Aujourd\'hui : ' + fmtInt(P.goal) + ' ml = ' + (P.n === 1 ? '1 bouteille' : (P.n - 1) + ' bouteille' + (P.n > 2 ? 's' : '') + ' + ' + litres(P.fills[P.n - 1])) + '. ' +
        P.list.map(x => 'Bouteille ' + x.i + ' vide vers ' + hm(x.t)).join(', ') + '.<div class="xs muted">Un seul rappel par bouteille, pas de relance. Tu doses comme tu veux entre deux.</div></span></div>') + '</div>' +
      (r.water58 && r.water58.gone ? '<div class="xs muted mt">Les ' + r.water58.gone + ' anciens rappels d\'eau (250 à 500 ml) ont été remplacés' + (r.water58.kept ? ' ; ' + r.water58.kept + ' modifié' + (r.water58.kept > 1 ? 's' : '') + ' à la main, gardé' + (r.water58.kept > 1 ? 's' : '') + ' (signalé' + (r.water58.kept > 1 ? 's' : '') + ' plus bas)' : '') + '.</div>' : '');
  }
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
   * V5.0 — ONGLET PROGRÈS : poids, corps, force, ressenti, bilans
   * ===================================================================== */
  function viewProgres() {
    if (state.lockProg && state.lockProg.on && !state.ui._unlocked) {
      return header('Progrès', 'Verrouillé') + '<main><div class="card center"><div style="font-size:var(--t-34)">🔒</div><b>Onglet Progrès verrouillé</b><div class="small muted">Tes photos et mesures restent privées.</div><button class="btn orange block mt" data-a="lock-open">Déverrouiller (Face ID)</button></div></main>';
    }
    const v = state.ui.progView || 'poids';
    let h = header('Progrès', 'Est-ce que je perds du gras sans perdre de muscle ?');
    h += '<main><div class="seg plan-seg">' + [['poids', 'Poids'], ['corps', 'Corps'], ['force', 'Force'], ['ressenti', 'Ressenti'], ['bilans', 'Bilans']].map(x => '<button class="' + (v === x[0] ? 'on' : '') + '" data-a="prog-view" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
    h += v === 'corps' ? progCorps() : v === 'force' ? progForce() : v === 'ressenti' ? progRessenti() : v === 'bilans' ? budProgHTML() + progBilans() : progPoids(); // V5.8 (BU-08)
    return h + '</main>';
  }
  /* ---------- Poids ---------- */
  const PERIODS = [['7', '7 j'], ['30', '30 j'], ['90', '3 mois'], ['all', 'Depuis le début']];
  function progPoids() {
    const C = coachData(); const pf = state.profile; const per = state.ui.pPer || '30'; const ov = state.ui.pOv || 'kcal';
    const hide = state.ui.hideWeight; let h = '';
    if (!C.now) return '<div class="card"><b>Aucune pesée pour l\'instant</b><div class="small muted">Pèse-toi le matin, après les toilettes, avant de manger. La tendance démarre dès la première pesée.</div><button class="btn mt" data-a="checkin-open">' + ic('plus') + ' Première pesée</button></div>' + exampleChart() + legacyProgress();
    const w7 = COACH.trendAt(C.series, addDays(todayISO(), -7)), w30 = COACH.trendAt(C.series, addDays(todayISO(), -30));
    const d7 = w7 ? C.now.t - w7.t : null, d30 = w30 ? C.now.t - w30.t : null;
    h += '<div class="card"><div class="row"><div class="grow"><div class="kicker">Poids tendance ' + qmark('tendance') + '</div><div class="hero-k">' + (hide ? (d7 != null && d7 <= 0 ? '↘︎ en baisse' : '↗︎') : fmtN(C.now.t, 1) + ' kg') + '</div></div>' +
      '<div class="right small">' + (d7 != null ? '7 j : <b>' + sgn(d7, hide, C.now.t) + '</b><br>' : '') + (d30 != null ? '30 j : <b>' + sgn(d30, hide, C.now.t) + '</b>' : '') + '</div></div>' +
      (C.proj && !C.proj.reached && pf.goalWeight ? '<div class="small mt">🎯 Arrivée estimée : <b>' + esc(fmtDayDate(addDays(todayISO(), C.proj.days))) + '</b> <span class="muted">(fourchette ' + esc(fmtDayDate(addDays(todayISO(), C.proj.early))) + ' – ' + esc(fmtDayDate(addDays(todayISO(), C.proj.late))) + ', recalculée chaque semaine)</span></div>' : '') +
      '<div class="row mt"><button class="btn sm" data-a="checkin-open">' + ic('plus') + ' Pesée du jour</button>' + (state.flags.weighTip ? '' : '<span class="xs muted grow">Conseil : le matin, après les toilettes, avant de manger.</span>') + '</div></div>';
    h += '<div class="chips">' + PERIODS.map(p => '<button class="chip ' + (per === p[0] ? 'on' : '') + '" data-a="p-per" data-v="' + p[0] + '">' + p[1] + '</button>').join('') + '</div>';
    h += '<div class="card chart-card">' + weightChart(C, per) + '</div>';
    h += '<div class="sec-title"><b>À comparer avec</b></div><div class="chips">' + [['kcal', 'Calories'], ['sommeil', 'Sommeil & faim'], ['pas', 'Pas & dépense']].map(p => '<button class="chip ' + (ov === p[0] ? 'on' : '') + '" data-a="p-ov" data-v="' + p[0] + '">' + p[1] + '</button>').join('') + '</div>';
    h += '<div class="card chart-card">' + overlayChart(C, per, ov) + '</div>';
    h += '<div class="xs muted">Deux graphiques alignés sur les mêmes dates plutôt qu\'un double axe : chaque chiffre garde sa propre échelle.</div>';
    h += legacyProgress();
    return h;
  }
  /* écran vide utile : à quoi ressemblera ton graphique (exemple grisé) */
  function exampleChart() {
    const W = 340, H = 150; let pts = '', dots = ''; let v = 0, seed = 3;
    for (let i = 0; i < 30; i++) { seed = (seed * 9301 + 49297) % 233280; const n = (seed / 233280 - 0.5) * 1.1; const t = 60 - i * 0.045; const y = 20 + (60.2 - t) * 70; v = y; pts += (14 + i * 10.8).toFixed(1) + ',' + y.toFixed(1) + ' '; dots += '<circle cx="' + (14 + i * 10.8).toFixed(1) + '" cy="' + (y + n * 22).toFixed(1) + '" r="2.4" class="raw"/>'; }
    return '<div class="card chart-card example"><div class="legend"><span><b>Exemple</b> : 30 jours de sèche</span><span><i class="kline"></i>Tendance</span><span><i class="kdot"></i>Pesée brute</span></div><svg class="wchart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Exemple de graphique : les pesées brutes bougent, la tendance descend régulièrement">' + dots + '<polyline points="' + pts.trim() + '" class="trend"/></svg><div class="xs muted">Les points gris bougent de ±1 kg (eau, sel, digestion) : seule la ligne compte.</div></div>';
  }
  function sgn(d, hide, t) { return hide ? (d <= 0 ? '−' : '+') + fmtN(Math.abs(d / t * 100), 1) + ' %' : (d <= 0 ? '−' : '+') + fmtN(Math.abs(d), 2) + ' kg'; }
  function legacyProgress() {
    return '<details class="more card mt2"><summary>Programme, conseils et journal des pesées</summary>' + viewProgress() + '</details>';
  }
  function periodDays(per, C) { return per === 'all' ? Math.max(7, C.series.length) : +per; }
  /* Graphique poids : points bruts gris + tendance en ligne pleine + objectif + projection */
  function weightChart(C, per) {
    const n = periodDays(per, C); const today = todayISO();
    const pts = []; for (let i = n - 1; i >= 0; i--) { const d = addDays(today, -i); const p = COACH.trendAt(C.series, d); pts.push({ d, w: state.log[d] && state.log[d].w > 0 ? state.log[d].w : null, t: p && p.date <= d ? p.t : null }); }
    const vals = pts.flatMap(p => [p.w, p.t]).filter(v => v != null); if (!vals.length) return '<div class="small muted">Pas de pesée sur cette période.</div>';
    const goal = state.profile.goalWeight;
    let mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
    if (goal && goal > mn - 2) mn = Math.min(mn, goal);
    mn = Math.floor((mn - 0.3) * 2) / 2; mx = Math.ceil((mx + 0.3) * 2) / 2;
    const W = 340, H = 190, L = 34, R = 8, T = 10, B = 22;
    const x = i => L + i / Math.max(1, n - 1) * (W - L - R), y = v => T + (mx - v) / (mx - mn) * (H - T - B);
    let svg = '<svg class="wchart" viewBox="0 0 ' + W + ' ' + H + '" role="img" data-chart="w" aria-label="' + esc(chartLabel(C, n)) + '">';
    for (let k = 0; k <= 4; k++) { const v = mn + (mx - mn) * k / 4; svg += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="grid"/>' + (state.ui.hideWeight ? '' : '<text x="' + (L - 4) + '" y="' + (y(v) + 3) + '" class="ax" text-anchor="end">' + fmtN(v, 1) + '</text>'); }
    if (goal && goal >= mn && goal <= mx) svg += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(goal) + '" y2="' + y(goal) + '" class="goal"/><text x="' + (W - R) + '" y="' + (y(goal) - 3) + '" class="ax" text-anchor="end">objectif</text>';
    pts.forEach((p, i) => { if (p.w != null) svg += '<circle cx="' + x(i) + '" cy="' + y(p.w) + '" r="2.6" class="raw"/>'; });
    const line = pts.map((p, i) => p.t != null ? x(i).toFixed(1) + ',' + y(p.t).toFixed(1) : null).filter(Boolean).join(' ');
    svg += '<polyline points="' + line + '" class="trend"/>';
    [0, Math.floor((n - 1) / 2), n - 1].forEach(i => { svg += '<text x="' + x(i) + '" y="' + (H - 6) + '" class="ax" text-anchor="' + (i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle') + '">' + esc(fmtDayDate(pts[i].d)) + '</text>'; });
    svg += '<line class="xhair" x1="0" x2="0" y1="' + T + '" y2="' + (H - B) + '" style="display:none"/></svg>';
    const data = pts.map(p => [p.d, p.w, p.t]);
    return '<div class="legend"><span><i class="kline"></i>Tendance</span><span><i class="kdot"></i>Pesée brute</span>' + (goal ? '<span><i class="kgoal"></i>Objectif</span>' : '') + '</div>' + svg +
      '<div class="chart-read" data-for="w" data-pts="' + esc(JSON.stringify(data)) + '" data-x0="' + L + '" data-x1="' + (W - R) + '">Touche le graphique pour lire une date.</div>';
  }
  function chartLabel(C, n) { const a = C.series[Math.max(0, C.series.length - n)], b = C.now; if (!a || !b) return 'Graphique du poids'; return 'Poids tendance ' + (state.ui.hideWeight ? '' : fmtN(b.t, 1) + ' kg, ') + (b.t <= a.t ? 'en baisse de ' : 'en hausse de ') + fmtN(Math.abs(b.t - a.t), 1) + ' kg sur ' + n + ' jours'; }
  /* Deuxième panneau aligné : calories / sommeil & faim / pas */
  function overlayChart(C, per, ov) {
    const n = periodDays(per, C); const today = todayISO();
    const W = 340, H = 120, L = 34, R = 8, T = 8, B = 18;
    const x = i => L + i / Math.max(1, n - 1) * (W - L - R);
    const days = []; for (let i = n - 1; i >= 0; i--) days.push(addDays(today, -i));
    let vals, mx, label, unit, line = null;
    if (ov === 'kcal') { vals = days.map(d => { const k = eatenMacros(d).kcal; return k > 0 ? k : null; }); label = 'Calories mangées (barres pleines : journées complètes)'; unit = 'kcal'; line = C.exp.tdee; }
    else if (ov === 'sommeil') { vals = days.map(d => state.log[d] && state.log[d].sleepH || null); label = 'Sommeil (h) · faim en points (1–5)'; unit = 'h'; }
    else { const st = stepsState().log || {}; vals = days.map(d => st[d] && st[d].n || null); label = 'Pas par jour'; unit = 'pas'; }
    mx = Math.max.apply(null, vals.filter(v => v != null).concat(line ? [line] : []).concat([1]));
    const y = v => T + (1 - v / mx) * (H - T - B);
    const bw = Math.max(2, (W - L - R) / n - 2);
    let svg = '<svg class="wchart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(label) + '">';
    svg += '<text x="' + (L - 4) + '" y="' + (T + 8) + '" class="ax" text-anchor="end">' + fmtInt(mx) + '</text><line x1="' + L + '" x2="' + (W - R) + '" y1="' + (H - B) + '" y2="' + (H - B) + '" class="grid"/>';
    vals.forEach((v, i) => { if (v == null) return; const full = ov !== 'kcal' || dayComplete(days[i]); svg += '<rect x="' + (x(i) - bw / 2) + '" y="' + y(v) + '" width="' + bw + '" height="' + (H - B - y(v)) + '" rx="2" class="' + (full ? 'bar' : 'bar hollow') + '"/>'; });
    if (line) svg += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(line) + '" y2="' + y(line) + '" class="goal"/><text x="' + (W - R) + '" y="' + (y(line) - 3) + '" class="ax" text-anchor="end">dépense ' + fmtInt(line) + '</text>';
    if (ov === 'sommeil') days.forEach((d, i) => { const hu = state.log[d] && state.log[d].hunger; if (hu) svg += '<circle cx="' + x(i) + '" cy="' + (T + (1 - hu / 5) * (H - T - B)) + '" r="3" class="dot2"/>'; });
    svg += '</svg>';
    return '<div class="legend"><span>' + esc(label) + '</span></div>' + svg;
  }
  function chartRead(e) {
    const svg = e.target.closest && e.target.closest('svg[data-chart]'); if (!svg) return;
    const rd = svg.parentNode.querySelector('.chart-read[data-for="' + svg.dataset.chart + '"]'); if (!rd) return;
    const pts = JSON.parse(rd.dataset.pts); const r = svg.getBoundingClientRect(); const vb = svg.viewBox.baseVal;
    const xv = (e.clientX - r.left) / r.width * vb.width; const x0 = +rd.dataset.x0, x1 = +rd.dataset.x1;
    const i = Math.max(0, Math.min(pts.length - 1, Math.round((xv - x0) / (x1 - x0) * (pts.length - 1))));
    const p = pts[i]; const xh = svg.querySelector('.xhair'); if (xh) { const xx = x0 + i / Math.max(1, pts.length - 1) * (x1 - x0); xh.setAttribute('x1', xx); xh.setAttribute('x2', xx); xh.style.display = ''; }
    rd.textContent = fmtDayDate(p[0]) + ' · ' + (state.ui.hideWeight ? (p[2] != null ? 'tendance' : '') : (p[1] != null ? 'pesée ' + fmtN(p[1], 1) + ' kg · ' : 'pas de pesée · ') + (p[2] != null ? 'tendance ' + fmtN(p[2], 2) + ' kg' : ''));
  }
  /* ---------- Corps : mensurations, % de masse grasse (Navy), photos ---------- */
  const MEAS = [['waist', 'Tour de taille', 'au niveau du nombril, ventre détendu, après avoir expiré'], ['hips', 'Hanches', 'à l\'endroit le plus large des fesses, pieds joints'], ['chest', 'Poitrine', 'sous les aisselles, à hauteur des tétons, bras le long du corps'], ['arm', 'Bras', 'au milieu entre épaule et coude, bras détendu'], ['thigh', 'Cuisse', 'à mi-hauteur entre l\'aine et le genou, debout'], ['neck', 'Cou', 'juste sous la pomme d\'Adam (sert au calcul Navy)']];
  function bodyState() { const b = state.body = state.body || {}; b.meas = b.meas || {}; b.photos = b.photos || []; return b; }
  function progCorps() {
    const b = bodyState(); const dates = Object.keys(b.meas).sort(); const last = dates.length ? b.meas[dates[dates.length - 1]] : null; const first = dates.length ? b.meas[dates[0]] : null;
    const pf = state.profile; let h = '';
    const next = dates.length ? addDays(dates[dates.length - 1], 14) : todayISO();
    h += '<div class="card"><div class="row"><div class="grow"><div class="kicker">Mensurations (cm)</div><b>' + (last ? 'Dernière : ' + esc(fmtDayDate(dates[dates.length - 1])) : 'Aucune mesure') + '</b><div class="xs muted">Toutes les 2 semaines, même heure, au même endroit. Prochaine conseillée : ' + esc(fmtDayDate(next)) + '</div></div><button class="btn sm" data-a="meas-open">' + ic('plus') + ' Mesurer</button></div>' +
      (last ? '<table class="kv mt">' + MEAS.map(m => last[m[0]] ? '<tr><td>' + m[1] + '</td><td><b>' + fmtN(last[m[0]], 1) + '</b>' + (first && first !== last && first[m[0]] ? ' <span class="xs muted">(' + (last[m[0]] - first[m[0]] <= 0 ? '−' : '+') + fmtN(Math.abs(last[m[0]] - first[m[0]]), 1) + ' depuis le début)</span>' : '') + '</td></tr>' : '').join('') + '</table>' : '') + '</div>';
    const bf = last ? COACH.navyBF(pf.sex || 'h', pf.heightCm, last.neck, last.waist, last.hips) : null;
    h += '<div class="card"><div class="kicker">% de masse grasse <span class="cb est">estimation</span></div>' + (bf != null ? '<div class="hero-k">' + fmtN(bf, 1) + ' %</div><div class="xs muted">Méthode Navy (mètre ruban : taille ' + fmtN(last.waist, 1) + ' cm, cou ' + fmtN(last.neck, 1) + ' cm, taille ' + (pf.heightCm || '?') + ' cm). Marge habituelle ± 3 points : suis plutôt son évolution.</div>' : '<div class="small muted">Renseigne ton tour de taille, ton cou (et tes hanches si tu es une femme) et ta taille dans Moi pour une estimation Navy.</div>') + (pf.bodyFatPct ? '<div class="xs muted mt">Déclaré à l\'inscription : ' + fmtN(pf.bodyFatPct, 1) + ' % (' + esc(pf.bfMethod || 'estimation') + ')</div>' : '') + '</div>';
    // Photos
    const ph = b.photos.slice().sort((a, c) => a.date < c.date ? -1 : 1); const pdates = [...new Set(ph.map(p => p.date))];
    h += '<div class="card"><div class="row"><div class="grow"><div class="kicker">Photos</div><b>' + (pdates.length ? pdates.length + ' séance' + (pdates.length > 1 ? 's' : '') + ' photo' : 'Aucune photo') + '</b><div class="xs muted">Face, profil, dos · même heure, même lumière. Les photos ne quittent jamais ton téléphone.</div></div></div>' +
      '<div class="row mt">' + [['face', 'Face'], ['profil', 'Profil'], ['dos', 'Dos']].map(p => '<button class="btn sm tint grow" data-a="pcam-open" data-v="' + p[0] + '">' + ic('cam') + ' ' + p[1] + '</button>').join('') + '</div>';
    if (pdates.length >= 2) {
      const A = state.ui._cmpA || pdates[0], B = state.ui._cmpB || pdates[pdates.length - 1], pose = state.ui._cmpPose || 'face';
      const ka = 'prog-' + A + '-' + pose, kb = 'prog-' + B + '-' + pose;
      h += '<div class="sec-title"><b>Comparer</b></div><div class="seg">' + ['face', 'profil', 'dos'].map(p => '<button class="' + (pose === p ? 'on' : '') + '" data-a="cmp-pose" data-v="' + p + '">' + p + '</button>').join('') + '</div>' +
        '<div class="row mt small"><select data-c="cmp-a">' + pdates.map(d => '<option ' + (d === A ? 'selected' : '') + '>' + d + '</option>').join('') + '</select><span>↔︎</span><select data-c="cmp-b">' + pdates.map(d => '<option ' + (d === B ? 'selected' : '') + '>' + d + '</option>').join('') + '</select></div>' +
        (PHOTO_URLS[ka] && PHOTO_URLS[kb] ? '<div class="cmp"><img src="' + PHOTO_URLS[kb] + '" alt="Après"><div class="cmp-top" id="cmp-top"><img src="' + PHOTO_URLS[ka] + '" alt="Avant"></div><input type="range" min="0" max="100" value="50" data-c="cmp-slide" aria-label="Glisser pour comparer"></div><div class="row xs muted"><span class="grow">◀ ' + esc(fmtDayDate(A)) + '</span><span>' + esc(fmtDayDate(B)) + ' ▶</span></div>' : '<div class="xs muted mt">Pas de photo « ' + pose + ' » pour ces deux dates.</div>');
    } else if (ph.length) h += '<div class="thumbs mt">' + ph.slice(-3).map(p => PHOTO_URLS[p.key] ? '<img src="' + PHOTO_URLS[p.key] + '" alt="' + esc(p.pose) + '">' : '').join('') + '</div>';
    h += '</div>';
    h += '<div class="card small"><b>🔒 Confidentialité</b><br>' + (state.lockProg && state.lockProg.on ? 'Onglet verrouillé par Face ID. <button class="link-btn" data-a="lock-off">Retirer le verrou</button>' : 'Tu peux verrouiller cet onglet par Face ID. <button class="link-btn" data-a="lock-setup">Activer le verrou</button>') + '<div class="xs muted">Sauvegarde 💾 : tes photos de progrès y sont incluses ; tu peux les exclure dans Moi → Données.</div></div>';
    return h;
  }
  function openMeasure() {
    const b = bodyState(); const dates = Object.keys(b.meas).sort(); const last = dates.length ? b.meas[dates[dates.length - 1]] : {};
    openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>📏 Mensurations</h2>' + measGuideSVG() +
      '<div class="group mt">' + MEAS.map(m => '<div class="cell"><div class="grow"><div class="t small">' + m[1] + '</div><div class="s">' + m[2] + '</div></div><input type="number" inputmode="decimal" step="0.1" style="max-width:90px" id="ms-' + m[0] + '" placeholder="' + (last[m[0]] ? fmtN(last[m[0]], 1) : 'cm') + '"></div>').join('') + '</div>' +
      '<div class="xs muted mt">Mètre ruban à plat, contre la peau sans serrer. Mesure 2 fois et garde la moyenne.</div><button class="btn orange block mt" data-a="meas-save">Enregistrer</button>');
  }
  function measGuideSVG() {
    return '<svg class="mguide" viewBox="0 0 220 230" role="img" aria-label="Où mesurer"><g fill="#262422"><circle cx="110" cy="28" r="18"/><rect x="100" y="44" width="20" height="12" rx="4"/><path d="M72 58h76c8 0 12 6 12 14l-4 66c-1 10-6 14-14 14h-64c-8 0-13-4-14-14l-4-66c0-8 4-14 12-14z"/><rect x="48" y="62" width="18" height="78" rx="9"/><rect x="154" y="62" width="18" height="78" rx="9"/><rect x="80" y="150" width="26" height="74" rx="11"/><rect x="114" y="150" width="26" height="74" rx="11"/></g>' +
      '<g stroke="#f26419" stroke-width="3" fill="none" stroke-linecap="round"><path d="M96 50h28"/><path d="M68 78h84"/><path d="M70 118h80"/><path d="M68 142h84"/><path d="M46 92h22"/><path d="M80 178h26"/></g>' +
      '<g font-size="10" fill="#3d3a36" font-family="-apple-system,sans-serif"><text x="128" y="46">cou</text><text x="156" y="76">poitrine</text><text x="154" y="116">taille</text><text x="156" y="146">hanches</text><text x="4" y="96">bras</text><text x="34" y="182">cuisse</text></g></svg>';
  }
  /* Prise de photo avec silhouette fantôme de la dernière photo de la même pose */
  function pcamHTML() {
    const ov = state.ui._overlay; const pose = ov.pose;
    const prev = bodyState().photos.filter(p => p.pose === pose).sort((a, b) => a.date < b.date ? -1 : 1).pop();
    const ghost = prev && PHOTO_URLS[prev.key];
    return '<div class="full" style="background:#000"><div class="full-top" style="background:rgba(0,0,0,.6);border:0;color:#fff"><button class="icon-btn" style="background:rgba(255,255,255,.2);color:#fff" data-a="ov-close">' + ic('x') + '</button><div class="ttl"><b>Photo ' + esc(pose) + '</b><span class="xs" style="color:#ccc">' + (ghost ? 'aligne-toi sur la silhouette de la dernière photo' : 'même heure, même lumière, même distance') + '</span></div></div>' +
      '<div class="pcam"><video id="pcam-v" playsinline muted autoplay></video>' + (ghost ? '<img class="ghost" src="' + ghost + '" alt="">' : '<div class="ghost-sil"></div>') + '</div>' +
      '<div style="padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:#111;display:flex;gap:8px"><label class="btn gray grow" style="position:relative;color:#fff;background:#333">🖼 Choisir<input type="file" accept="image/*" data-c="pcam-file" style="position:absolute;inset:0;opacity:0"></label><button class="btn orange grow" data-a="pcam-shot">' + ic('rec') + ' Prendre</button></div></div>';
  }
  async function pcamStart() {
    try {
      PCAM = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1080 }, height: { ideal: 1440 } }, audio: false });
      const v = $('#pcam-v'); if (v) { v.srcObject = PCAM; await v.play().catch(() => {}); }
    } catch (e) { toast('Caméra indisponible : choisis une photo (bouton 🖼).'); }
  }
  function pcamStop() { if (PCAM) { PCAM.getTracks().forEach(t => t.stop()); PCAM = null; } }
  async function savePhoto(blob, pose) {
    const date = todayISO(); const key = 'prog-' + date + '-' + pose;
    const small = await compressImage(blob, 1100).catch(() => blob);
    await PhotoDB.put(key, small); if (PHOTO_URLS[key]) URL.revokeObjectURL(PHOTO_URLS[key]); PHOTO_URLS[key] = URL.createObjectURL(small);
    const b = bodyState(); b.photos = b.photos.filter(p => p.key !== key); b.photos.push({ date, pose, key });
    save(true); pcamStop(); closeOverlay(); state.ui.tab = 'progres'; state.ui.progView = 'corps'; render(); toast('Photo « ' + pose + ' » enregistrée sur ton téléphone ✓');
  }
  /* Verrou Face ID (WebAuthn, local au téléphone) */
  const b64 = buf => btoa(String.fromCharCode.apply(null, new Uint8Array(buf)));
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function lockSetup() {
    try {
      if (!window.PublicKeyCredential) throw new Error('non pris en charge');
      const ch = crypto.getRandomValues(new Uint8Array(32)); const uid = crypto.getRandomValues(new Uint8Array(16));
      const cred = await navigator.credentials.create({ publicKey: { challenge: ch, rp: { name: 'Ma sèche' }, user: { id: uid, name: 'moi', displayName: 'Ma sèche' }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' }, timeout: 60000 } });
      state.lockProg = { on: true, id: b64(cred.rawId) }; state.ui._unlocked = true; save(true); render(); toast('🔒 Verrou Face ID activé');
    } catch (e) { toast('Face ID indisponible ici (' + (e.message || e) + ')'); }
  }
  async function lockOpen() {
    try {
      await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: 'public-key', id: unb64(state.lockProg.id) }], userVerification: 'required', timeout: 60000 } });
      state.ui._unlocked = true; render();
    } catch (e) { toast('Déverrouillage annulé'); }
  }
  /* ---------- Force ---------- */
  function strengthSeries() {
    const hist = (state.sport && state.sport.history) || []; const ex = {};
    hist.forEach(s => (s.items || []).forEach(it => {
      if (it.kind === 'circuit' || !it.sets) return;
      const best = it.sets.filter(x => x.done && x.reps > 0).reduce((m, x) => Math.max(m, x.kg > 0 ? COACH.e1rm(x.kg, x.reps) : x.reps), 0);
      if (!best) return; const k = it.exId || it.name; (ex[k] = ex[k] || { name: it.name || k, kg: it.sets.some(x => x.kg > 0), pts: [] }).pts.push({ date: s.date, v: best });
    }));
    return Object.values(ex).filter(e => e.pts.length);
  }
  function progForce() {
    const S = strengthSeries();
    if (!S.length) return '<div class="card"><b>Pas encore de séance enregistrée</b><div class="small muted">Termine une séance (Plan → Sport) : charges et répétitions de chaque série apparaissent ici. Force stable ou en hausse pendant la sèche = muscle préservé.</div></div>';
    let up = 0, down = 0;
    const rows = S.map(e => {
      const a = e.pts[0].v, b = e.pts[e.pts.length - 1].v; const d = (b - a) / a;
      if (e.pts.length >= 2) { if (d > 0.02) up++; else if (d < -0.05) down++; }
      return '<div class="cell"><div class="grow"><div class="t small">' + esc(e.name) + '</div><div class="s">' + (e.kg ? '1RM estimé ' + fmtN(b, 1) + ' kg' : b + ' reps max') + ' · ' + e.pts.length + ' séance' + (e.pts.length > 1 ? 's' : '') + (e.pts.length >= 2 ? ' · ' + (d >= -0.02 ? (d > 0.02 ? '↗︎ +' : '→ ') : '↘︎ ') + Math.round(d * 100) + ' %' : '') + '</div></div>' + spark(e.pts.map(p => p.v), 90, 32) + '</div>';
    }).join('');
    const drop = perfDrop(state.sport.history);
    const msg = down > up ? 'Ta force baisse sur plusieurs exercices : le coach en tient compte (énergie, pause diète).' : 'Force stable ou en hausse : tu gardes ton muscle pendant la sèche.';
    return '<div class="card"><div class="kicker">Bilan force</div><b>' + esc(msg) + '</b>' + (drop != null && drop >= 0.15 ? '<div class="small mt">Baisse de ' + Math.round(drop * 100) + ' % des répétitions sur les 2 dernières séances : signalée au coach.</div>' : '') + '</div><div class="group">' + rows + '</div><div class="xs muted mt">1RM estimé avec la formule d\'Epley (charge × (1 + reps/30)) : une estimation pour suivre la tendance.</div>';
  }
  /* ---------- Ressenti (5 secondes) + observations ---------- */
  const FEEL = [['energy', 'Énergie', 'vidé', 'en forme'], ['hunger', 'Faim', 'aucune', 'très forte'], ['sleepQ', 'Sommeil', 'mauvais', 'excellent'], ['digestion', 'Digestion', 'lourde', 'parfaite'], ['mood', 'Humeur', 'basse', 'top']];
  const FLAGS = ['début de créatine', 'nouveau sport', 'repas très salé', 'malade', 'grosse fatigue / examens'];
  function feelHTML(date) {
    const L = state.log[date] || {};
    return FEEL.map(f => '<div class="feel"><span>' + f[1] + '</span><div class="rate">' + [1, 2, 3, 4, 5].map(n => '<button class="' + (L[f[0]] === n ? 'on' : '') + '" data-a="log" data-k="' + f[0] + '" data-v="' + n + '" aria-label="' + f[1] + ' ' + n + ' sur 5">' + n + '</button>').join('') + '</div></div>').join('');
  }
  function progRessenti() {
    const date = todayISO(); const fl = (state.coach.flags || {})[date] || [];
    let h = '<div class="card"><div class="kicker">Aujourd\'hui · 5 secondes</div>' + feelHTML(date) + '</div>';
    h += '<div class="card"><div class="kicker">Cette semaine, il s\'est passé…</div><div class="chips">' + FLAGS.map(f => '<button class="chip ' + (fl.indexOf(f) >= 0 ? 'on' : '') + '" data-a="cflag" data-v="' + esc(f) + '">' + esc(f) + '</button>').join('') + '</div><div class="xs muted">Ces événements font bouger l\'eau : le coach attend une semaine avant d\'ajuster (faux plateau).</div></div>';
    const obs = COACH.observations(state.log, stepsState().log);
    const nDays = Object.keys(state.log).filter(d => state.log[d].energy || state.log[d].hunger).length;
    h += '<div class="sec-title"><b>Observations personnelles</b></div>' + (obs.length ? obs.map(o => '<div class="card small">🔎 ' + esc(o.text) + '<div class="xs muted">D\'après ' + o.weeks + ' semaines de tes données.</div></div>').join('') : '<div class="card small muted">Aucune conclusion pour l\'instant : il faut au moins 4 semaines de ressenti noté (' + nDays + ' jour' + (nDays > 1 ? 's' : '') + ' aujourd\'hui).</div>');
    return h;
  }
  /* ---------- Bilans & coach ---------- */
  function reviewInput() {
    const C = coachData(); const today = todayISO(); const pf = state.profile;
    const types = {}; plan.days.forEach(d => { types[d.type] = (types[d.type] || 0) + 1; });
    ['sam'].forEach(k => { const t = state.week.dayTypes[k] || 'repos'; types[t] = (types[t] || 0) + 1; });
    const typeKcal = {}; ['repos', 'muscu', 'marche'].forEach(t => { typeKcal[t] = dayTargets(state, t).kcal; });
    let tot = 0, n = 0; Object.keys(types).forEach(t => { tot += dayTargets(state, t).kcal * types[t]; n += types[t]; });
    const feelDays = []; for (let i = 0; i < 7; i++) { const L = state.log[addDays(today, -i)]; if (L && (L.energy || L.hunger)) feelDays.push(L); }
    const feel = { n: feelDays.length, energy: avgOf(feelDays.map(x => x.energy)), hunger: avgOf(feelDays.map(x => x.hunger)), sleepQ: avgOf(feelDays.map(x => x.sleepQ)) };
    const flags = []; for (let i = 0; i < 7; i++) ((state.coach.flags || {})[addDays(today, -i)] || []).forEach(f => { if (flags.indexOf(f) < 0) flags.push(f); });
    const drop = perfDrop(state.sport.history); if (drop != null && drop >= 0.15 && flags.indexOf('nouveau sport') < 0) { /* signalé au coach : influence la pause diète */ feel.energy = Math.min(feel.energy || 3, 2.2); }
    return { series: C.series, exp: C.exp, currentAvg: n ? tot / n : typeKcal.repos, typeKcal, pf, today, prevReviews: state.coach.history || [], feel, flags, weeksInCut: weekNumber(state), lastBreak: pf.lastBreakWeek || 0, floor: Math.max(KCAL_FLOOR, pf.kcalFloor || KCAL_FLOOR), protG: pf.protG };
  }
  function floorLevers() {
    return '<div class="row wrap mt"><button class="btn sm tint" data-a="steps-goal-up">+2 000 pas / jour</button><button class="btn sm tint" data-a="prog-go" data-v="bilans">Rythme plus lent</button><button class="btn sm tint" data-a="mode" data-m="maintien">' + ic('pause') + ' Pause maintien</button></div>';
  }
  function avgOf(a) { const v = a.filter(x => x > 0); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; }
  const DOW = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
  function reviewPending() {
    const co = state.coach; const today = todayISO();
    if (co.pending && !co.pending.decided) return co.pending;
    if (isPaused(today)) return null;
    const day = state.profile.bilanDay || 'dim';
    const last = co.lastReview;
    const due = DOW[parseDate(today).getDay()] === day ? last !== today : (last ? daysBetween(last, today) >= 8 : false);
    if (!due) return null;
    const r = COACH.review(reviewInput()); co.pending = Object.assign(r, { decided: false }); co.lastReview = today;
    save(); return co.pending;
  }
  function decideReview(decision, delta) {
    const co = state.coach; const r = co.pending; if (!r) return;
    const pf = state.profile; let applied = null;
    if (decision === 'refuse' && !r.delta && ['calib', 'info', 'keep', 'wait', 'floor'].indexOf(r.status) >= 0) decision = 'info'; // simple information lue
    if (decision === 'accept' || decision === 'modify') {
      if (r.status === 'goal') { pf.mode = 'reverse'; pf.reverseStart = state.week.start; applied = 'sortie de sèche'; }
      else { const d = decision === 'modify' ? delta : r.delta; if (d) { const got = applyAdjust(d, { silent: true }); applied = got ? (got > 0 ? '+' : '−') + Math.abs(got) + ' kcal/jour' + (got !== d ? ' (limité par ton plancher)' : '') : null; } }
    }
    co.history = (co.history || []).concat([Object.assign({}, r, { decision, applied, decidedAt: todayISO(), delta: decision === 'modify' ? delta : r.delta })]).slice(-60);
    co.pending = null; save(true); closeSheet(); render();
    toast(applied ? '✓ ' + applied + ' · plan, portions et liste de courses recalculés' : decision === 'refuse' ? 'Bilan refusé : tes cibles ne bougent pas' : 'Noté');
  }
  function progBilans() {
    const C = coachData(); const pf = state.profile; const e = C.exp; const co = state.coach; let h = '';
    const pend = reviewPending();
    h += '<div class="card coach"><div class="kicker">Ton coach</div><div class="row"><div class="grow"><b>Dépense ' + fmtInt(e.tdee) + ' ± ' + e.margin + ' kcal</b> ' + qmark('depense') + '<div class="xs muted">' + (e.calib < 1 ? 'Calibrage ' + Math.round(e.calib * 100) + ' % ' + qmark('calib') : 'Mesurée') + ' · ' + e.nDays + ' journées complètes sur 28</div></div></div>' +
      (pend ? '<div class="small mt">' + esc(pend.text) + '</div><div class="row mt wrap">' + (pend.delta || pend.status === 'goal' || pend.status === 'fast' ? '<button class="btn sm" data-a="rv-accept">Accepter</button><button class="btn sm tint" data-a="rv-modify">Modifier</button><button class="btn sm gray" data-a="rv-refuse">Refuser</button>' : '<button class="btn sm gray" data-a="rv-refuse">OK</button>') + '</div>' + (pend.status === 'floor' ? floorLevers() : '') : '<button class="btn sm mt" data-a="rv-now">Faire le bilan maintenant</button>') +
      (pend && pend.breakSuggested ? '<button class="btn sm tint mt" data-a="mode" data-m="maintien">Pause diète 5 jours au maintien</button>' : '') + '</div>';
    // Rythme visé
    const rp = pf.ratePct || 0.6; const w = (C.now && C.now.t) || pf.weightKg || 60;
    h += '<div class="card"><div class="kicker">Rythme visé</div><div class="row"><b class="grow">' + fmtN(rp, 2) + ' % du poids / semaine</b><span class="small">≈ ' + fmtN(rp / 100 * w, 2) + ' kg</span></div><input type="range" min="0.25" max="0.8" step="0.05" value="' + rp + '" data-c="pf-rate" class="qs-range" aria-label="Rythme de perte">' +
      (rp >= 0.8 ? '<div class="xs mt">0,8 % par semaine, c\'est le maximum : au-delà, le risque de perdre du muscle augmente.</div>' : '') + '</div>';
    // Garde-fous
    h += '<div class="sec-title"><b>Garde-fous</b></div><div class="group">' +
      '<div class="cell"><span class="grow small">Plancher de calories (jamais en dessous)</span><input type="number" inputmode="numeric" step="50" min="1400" style="max-width:100px" value="' + (pf.kcalFloor || KCAL_FLOOR) + '" data-c="pf-floor"></div>' +
      '<div class="cell"><span class="grow small">Protéines fixes, jamais réduites en sèche</span><b class="small">' + pf.protG + ' g (' + fmtN(pf.protG / w, 1) + ' g/kg)</b></div>' +
      '<div class="cell"><span class="grow small">Vitesse max : au-delà de 0,8 %/sem. 2 semaines de suite → +100 kcal proposés</span><span class="okc">✓</span></div>' +
      '<div class="cell"><span class="grow small">Pause diète proposée après 8 à 12 semaines ou si énergie et faim se dégradent</span><span class="okc">✓</span></div>' +
      '<div class="cell"><span class="grow small">Jour du bilan</span><select data-c="pf-bilan">' + DOW.map(d => '<option value="' + d + '" ' + ((pf.bilanDay || 'dim') === d ? 'selected' : '') + '>' + WD_NAMES[d] + '</option>').join('') + '</select></div></div>';
    // Historique
    const hist = (co.history || []).slice().reverse();
    h += '<div class="sec-title"><b>Historique des bilans</b></div>' + (hist.length ? '<div class="group">' + hist.slice(0, 20).map(x => '<div class="cell"><div class="grow"><div class="t small">' + esc(fmtDayDate(x.date)) + ' · ' + ({ accept: '✓ accepté', modify: '✎ modifié', refuse: '✕ refusé', info: 'info' }[x.decision] || '') + (x.applied ? ' (' + esc(x.applied) + ')' : '') + '</div><div class="s">' + esc(x.text || '') + '</div></div></div>').join('') + '</div>' : '<div class="card small muted">Aucun bilan pour l\'instant.</div>');
    // Fin de phase
    h += '<div class="sec-title"><b>Résumé de phase</b></div>' + phaseSummaryHTML() + '<button class="btn gray block" data-a="phase-img">' + ic('image') + ' Exporter en image (sans données sensibles)</button>';
    return h;
  }
  function phaseSummary() {
    const C = coachData(); const pf = state.profile; const b = bodyState();
    const md = Object.keys(b.meas).sort();
    const S = strengthSeries(); const kept = S.filter(e => e.pts.length >= 2).every(e => e.pts[e.pts.length - 1].v >= e.pts[0].v * 0.95);
    const weeks = Math.max(1, Math.round((C.series.length || 7) / 7));
    let cons = 0, nd = 0; for (let i = 0; i < Math.min(84, C.series.length || 28); i++) { nd++; const r = state.days[addDays(todayISO(), -i)]; if (r && ((r.log && Object.keys(r.log).length) || (r.extras && r.extras.length))) cons++; }
    return { lost: C.series.length ? C.series[0].t - C.now.t : null, waist: md.length >= 2 && b.meas[md[0]].waist && b.meas[md[md.length - 1]].waist ? b.meas[md[0]].waist - b.meas[md[md.length - 1]].waist : null, kept: S.length ? kept : null, weeks, cons: nd ? Math.round(cons / nd * 7 * 10) / 10 : 0 };
  }
  function phaseSummaryHTML() {
    const s = phaseSummary();
    return '<div class="card"><div class="stat4"><div><b>' + (s.lost != null ? fmtN(s.lost, 1) : '—') + '</b><span>kg perdus</span></div><div><b>' + (s.waist != null ? fmtN(s.waist, 1) : '—') + '</b><span>cm de taille</span></div><div><b>' + (s.kept == null ? '—' : s.kept ? '✓' : '↘︎') + '</b><span>force</span></div><div><b>' + s.weeks + '</b><span>semaines</span></div></div><div class="xs muted mt">Constance moyenne : ' + fmtN(s.cons, 1) + ' jours enregistrés sur 7.</div></div>';
  }
  async function exportPhaseImage() {
    const s = phaseSummary(); const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1080; const g = cv.getContext('2d');
    g.fillStyle = '#FAF7F2'; g.fillRect(0, 0, 1080, 1080); g.fillStyle = '#f26419'; g.fillRect(0, 0, 1080, 14);
    g.fillStyle = '#141414'; g.font = '800 64px -apple-system, Helvetica, sans-serif'; g.fillText('Ma sèche · résumé', 80, 170);
    g.font = '400 34px -apple-system, Helvetica, sans-serif'; g.fillStyle = '#5c574f'; g.fillText(s.weeks + ' semaines · constance ' + fmtN(s.cons, 1) + '/7', 80, 230);
    const rows = [['Poids perdu', s.lost != null ? fmtN(s.lost, 1) + ' kg' : '—'], ['Tour de taille', s.waist != null ? '−' + fmtN(s.waist, 1) + ' cm' : '—'], ['Force', s.kept == null ? '—' : s.kept ? 'conservée ✓' : 'en baisse']];
    rows.forEach((r, i) => { const y = 360 + i * 190; g.fillStyle = '#ffffff'; roundRect(g, 80, y, 920, 150, 36); g.fill(); g.fillStyle = '#5c574f'; g.font = '500 34px -apple-system, Helvetica, sans-serif'; g.fillText(r[0], 130, y + 62); g.fillStyle = '#141414'; g.font = '800 58px -apple-system, Helvetica, sans-serif'; g.fillText(r[1], 130, y + 122); });
    g.fillStyle = '#8a8378'; g.font = '400 26px -apple-system, Helvetica, sans-serif'; g.fillText('Sans poids absolu ni photo : rien de sensible.', 80, 1010);
    cv.toBlob(async blob => {
      const file = new File([blob], 'ma-seche-resume.png', { type: 'image/png' });
      try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Résumé de sèche' }); return; } } catch (e) { }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'ma-seche-resume.png'; a.click();
    }, 'image/png');
  }
  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  /* =====================================================================
   * V5.0 — ASSISTANT DE DÉMARRAGE (10 écrans, chacun peut être passé)
   * ===================================================================== */
  const OB_STEPS = ['objectif', 'profil', 'activite', 'rythme', 'jours', 'regles', 'cuisine', 'budget', 'horaires', 'calibrage', 'resume'];
  const OB_SHORT = ['objectif', 'profil', 'rythme', 'regles', 'resume'];
 // V5.1 : l'essentiel au 1er lancement, le reste attend
  const obSteps = () => (state.ui._ob && state.ui._ob.short ? OB_SHORT : OB_STEPS);
  function onboardCard() {
    if (state.flags.onboarded || state.flags.obLater) return '';
    const pf = state.profile;
    return '<div class="banner info ob-card"><span style="font-size:var(--t-20)">👋</span><div class="grow small"><b>Vérifie ton profil (2 min)</b>Sans ça, l\'app suit des valeurs par défaut : ' + fmtN(pf.weightKg || 60, 1) + ' kg, ' + (pf.heightCm || 160) + ' cm' + (pf.age ? ', ' + pf.age + ' ans' : ', âge inconnu') + ', ' + (pf.protG || 128) + ' g de protéines.<div class="row mt"><button class="btn sm" data-a="ob-open" data-short="1">C\'est parti</button><button class="btn sm gray" data-a="ob-later">Plus tard</button></div></div></div>';
  }
  function obDraft() {
    const pf = state.profile; const st = stepsState(); const vals = Object.keys(st.log || {}).sort().slice(-14).map(d => st.log[d].n).filter(n => n > 0);
    return {
      goalKind: pf.goalKind || 'seche', sex: pf.sex || 'h', age: pf.age || '', heightCm: pf.heightCm || '', weightKg: (coachData().now && Math.round(coachData().now.t * 10) / 10) || pf.weightKg || '', bodyFatPct: pf.bodyFatPct || '', bfMethod: pf.bfMethod || 'estimation visuelle',
      stepsAvg: pf.stepsAvg || (vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length / 100) * 100 : 8000), job: pf.job || 'assis', sessionsWk: pf.sessionsWk || 3,
      ratePct: pf.ratePct || 0.6, goalWeight: pf.goalWeight || '',
      exclusions: (pf.exclusions || []).slice(), rizMax: pf.rizMax || 0, noPowder: pf.noPowder !== false, allergies: pf.allergies || 'amande (stricte), champignons, lactose modéré',
      kitchen: Object.assign({ taques: 2, taqueType: 'électriques', casseroles: 2, poele: 1, couvercle: false, bouilloire: true, microondes: false, four: false }, pf.kitchen || {}), level: pf.level || 'grand débutant', maxMin: pf.maxMin || 15,
      shop: pf.shop || 'Delhaize', budgetWeek: pf.budgetWeek || '', shopDay: pf.shopDay || 'lun',
      wake: state.sched.targetWake || '07:30', sleepH: state.sched.sleepH || 8
    };
  }
  function openOnboarding(step) {
    const O = state.ui._ob = state.ui._ob || { i: 0, d: obDraft() };
    if (step != null) O.i = step;
    const STEPS = obSteps(); O.i = Math.min(O.i, STEPS.length - 1);
    const d = O.d; const k = STEPS[O.i];
    const f = (label, inner, sub) => '<label class="f"><span>' + label + '</span>' + inner + (sub ? '<small class="xs muted">' + sub + '</small>' : '') + '</label>';
    const inp = (key, type, extra) => '<input type="' + (type || 'number') + '" inputmode="decimal" data-c="ob" data-k="' + key + '" value="' + esc(d[key] == null ? '' : d[key]) + '" ' + (extra || '') + '>';
    const seg = (key, opts) => '<div class="seg">' + opts.map(o => '<button class="' + (String(d[key]) === String(o[0]) ? 'on' : '') + '" data-a="ob-set" data-k="' + key + '" data-v="' + esc(o[0]) + '">' + o[1] + '</button>').join('') + '</div>';
    const ex = coachData().exp; const formula = COACH.formulaTDEE(Object.assign({}, state.profile, d)) || ((state.profile.maintenanceKcal || 2100) + 100);
    const measured = ex.calib >= 0.5; const prior = measured ? ex.tdee : formula; // dépense déjà mesurée → elle prime sur la formule
    const w = +d.weightKg || 60; const deficit = d.ratePct / 100 * w * 7700 / 7; const avgK = Math.max(state.profile.kcalFloor || KCAL_FLOOR, Math.round((prior - deficit) / 25) * 25);
    const weeks = d.goalWeight && w > d.goalWeight ? (w - d.goalWeight) / (d.ratePct / 100 * w) : null;
    let body = '';
    if (k === 'objectif') body = '<h2>Ton objectif</h2>' + [['seche', 'Sèche', 'Perdre du gras en gardant le muscle : déficit modéré, protéines hautes.'], ['maintien', 'Maintien', 'Garder ton poids : calories = dépense.'], ['prise', 'Prise de muscle', 'Léger surplus (+200 à +300 kcal), progression en salle.'], ['recompo', 'Recomposition', 'Calories proches du maintien, protéines hautes : lent mais sans faim.']].map(o => '<button class="lp-it ' + (d.goalKind === o[0] ? 'sel' : '') + '" data-a="ob-set" data-k="goalKind" data-v="' + o[0] + '"><span class="grow"><b>' + o[1] + '</b><small>' + o[2] + '</small></span></button>').join('');
    else if (k === 'profil') body = '<h2>Ton profil</h2>' + seg('sex', [['h', 'Homme'], ['f', 'Femme']]) + '<div class="grid2 mt">' + f('Âge', inp('age')) + f('Taille (cm)', inp('heightCm')) + f('Poids du jour (kg)', inp('weightKg')) + f('% de masse grasse (facultatif)', inp('bodyFatPct'), 'badge « estimé »') + '</div>' + f('Méthode', '<select data-c="ob" data-k="bfMethod">' + ['estimation visuelle', 'balance', 'mètre ruban (Navy)'].map(m => '<option ' + (d.bfMethod === m ? 'selected' : '') + '>' + m + '</option>').join('') + '</select>');
    else if (k === 'activite') body = '<h2>Ton activité</h2>' + f('Pas moyens par jour', inp('stepsAvg'), 'repris de tes pas synchronisés quand ils existent') + '<div class="small">Ta journée type</div>' + seg('job', [['assis', 'Assis'], ['debout', 'Debout'], ['physique', 'Physique']]) + f('Séances par semaine', inp('sessionsWk'));
    else if (k === 'rythme') body = '<h2>Ton rythme de perte</h2><div class="hero-k center">' + fmtN(d.ratePct, 2) + ' % / semaine</div><div class="center small">≈ ' + fmtN(d.ratePct / 100 * w, 2) + ' kg par semaine</div><input type="range" min="0.25" max="0.8" step="0.05" value="' + d.ratePct + '" data-c="ob-rate" class="qs-range">' + f('Poids objectif (kg)', inp('goalWeight')) +
      '<div class="card"><table class="kv"><tr><td>' + (measured ? 'Ta dépense mesurée' : 'Dépense estimée (formule)') + '</td><td>' + fmtInt(prior) + (measured ? ' ± ' + ex.margin : '') + ' kcal</td></tr><tr><td>Calories moyennes par jour</td><td><b>' + fmtInt(avgK) + ' kcal</b></td></tr><tr><td>Date d\'arrivée estimée</td><td><b>' + (weeks ? esc(fmtDayDate(addDays(todayISO(), Math.round(weeks * 7)))) + '</b> (' + Math.round(weeks) + ' sem.)' : '—') + '</td></tr></table></div>' + (d.ratePct > 0.95 ? '<div class="small">Au-delà de 1 % par semaine, le risque de perdre du muscle augmente : un rythme plus doux garde mieux ta force.</div>' : '');
    else if (k === 'jours') body = '<h2>Types de journées</h2><div class="small muted">Chaque type a sa cible ; c\'est la moyenne de la semaine qui compte.</div><table class="kv mt"><tr><td>😴 Repos</td><td><b>' + fmtInt(avgK - 100) + ' kcal</b></td></tr><tr><td>🏋️ Muscu</td><td><b>' + fmtInt(avgK) + ' kcal</b></td></tr><tr><td>🚶 Grosse marche</td><td><b>' + fmtInt(avgK + 250) + ' kcal</b></td></tr></table><div class="xs muted mt">Protéines fixes : ' + state.profile.protG + ' g par jour, quel que soit le type.</div>';
    else if (k === 'regles') body = '<h2>Tes règles alimentaires</h2><div class="small">Je n\'en veux jamais :</div><div class="chips">' + ['thon', 'charcuterie industrielle', 'porc', 'saumon', 'crevettes', 'œufs', 'tofu'].map(x => '<button class="chip ' + (d.exclusions.indexOf(x) >= 0 ? 'on' : '') + '" data-a="ob-excl" data-v="' + esc(x) + '">' + esc(x) + '</button>').join('') + '</div>' + f('Riz : maximum par semaine (0 = pas de limite)', inp('rizMax')) + '<label class="row small"><span class="toggle"><input type="checkbox" data-c="ob-chk" data-k="noPowder" ' + (d.noPowder ? 'checked' : '') + '><span></span></span><span class="grow">Pas de poudre protéinée</span></label>' + f('Allergies et intolérances', inp('allergies', 'text'), 'déjà appliquées : amande (stricte), champignons exclus, lactose modéré');
    else if (k === 'cuisine') body = '<h2>Ta cuisine</h2><div class="grid2">' + ['taques', 'casseroles', 'poele'].map(x => f({ taques: 'Taques', casseroles: 'Casseroles', poele: 'Poêle / poêlon' }[x], '<input type="number" inputmode="numeric" data-c="ob-kit" data-k="' + x + '" value="' + d.kitchen[x] + '">')).join('') + f('Type de taques', '<select data-c="ob-kit" data-k="taqueType">' + ['électriques', 'vitrocéramique', 'induction', 'gaz'].map(m => '<option ' + (d.kitchen.taqueType === m ? 'selected' : '') + '>' + m + '</option>').join('') + '</select>') + '</div>' +
      ['couvercle', 'bouilloire', 'microondes', 'four'].map(x => '<label class="row small"><span class="toggle"><input type="checkbox" data-c="ob-kitchk" data-k="' + x + '" ' + (d.kitchen[x] ? 'checked' : '') + '><span></span></span><span class="grow">' + { couvercle: 'Couvercles de casserole', bouilloire: 'Bouilloire électrique', microondes: 'Micro-ondes', four: 'Four' }[x] + '</span></label>').join('') +
      f('Niveau', '<select data-c="ob" data-k="level">' + ['grand débutant', 'débutant', 'intermédiaire', 'confirmé'].map(m => '<option ' + (d.level === m ? 'selected' : '') + '>' + m + '</option>').join('') + '</select>') + f('Temps max par repas (min)', inp('maxMin'));
    else if (k === 'budget') body = '<h2>Budget et magasin</h2>' + f('Enseigne habituelle', '<select data-c="ob" data-k="shop">' + ['Delhaize', 'Colruyt', 'Carrefour', 'Aldi', 'Lidl', 'Albert Heijn'].map(m => '<option ' + (d.shop === m ? 'selected' : '') + '>' + m + '</option>').join('') + '</select>', d.shop !== 'Delhaize' ? 'Prix et liens : seul Delhaize est dans le catalogue pour l\'instant' : '') + f('Budget par semaine (€)', inp('budgetWeek')) + '<div class="small">Jour des courses</div>' + seg('shopDay', [['lun', 'Lun'], ['mar', 'Mar'], ['mer', 'Mer'], ['jeu', 'Jeu'], ['sam', 'Sam']]) + '<div class="xs muted mt">Carte SuperPlus : réglée dans Moi.</div>';
    else if (k === 'horaires') body = '<h2>Tes horaires</h2><div class="grid2">' + f('Réveil', '<input type="time" data-c="ob" data-k="wake" value="' + esc(d.wake) + '">') + f('Heures de sommeil', inp('sleepH')) + '</div><div class="small">Noms des repas : déjeuner (matin), dîner (midi), collation, souper (soir).</div>';
    else if (k === 'calibrage') body = measured ? '<h2>Calibrage déjà fait</h2><div class="small">Grâce à tes ' + ex.nDays + ' journées complètes et à tes pesées, ta dépense est mesurée : <b>' + fmtInt(ex.tdee) + ' ± ' + ex.margin + ' kcal</b> (la formule disait ' + fmtInt(formula) + '). Je continue de l\'affiner chaque semaine.</div>' : '<h2>2 à 3 semaines de calibrage</h2><div class="small">Je pars d\'une estimation par formule (' + fmtInt(prior) + ' kcal). Pendant 2 à 3 semaines, j\'apprends ta vraie dépense à partir de ce que tu enregistres et de ton poids tendance. Ensuite, chaque semaine, je te propose (et tu décides) d\'ajuster.</div><div class="tip small">Pour un calibrage rapide : pèse-toi le matin et note tes repas au moins 6 jours sur 7.</div>';
    else body = '<h2>Résumé</h2><div class="card"><table class="kv"><tr><td>Cible du jour (moyenne)</td><td><b>' + fmtInt(avgK) + ' kcal</b></td></tr><tr><td>Protéines</td><td><b>' + state.profile.protG + ' g</b></td></tr><tr><td>Arrivée estimée</td><td><b>' + (weeks ? esc(fmtDayDate(addDays(todayISO(), Math.round(weeks * 7)))) : '—') + '</b></td></tr></table></div>' +
      '<div class="small">Tes cibles actuelles : repos ' + dayTargets(state, 'repos').kcal + ' · muscu ' + dayTargets(state, 'muscu').kcal + ' · marche ' + dayTargets(state, 'marche').kcal + ' kcal.</div>' +
      (O.short ? '<button class="link-btn mt" data-a="ob-full">' + ic('plus') + ' Régler aussi ma cuisine, mon budget et mes horaires</button>' : '') +
      '<button class="btn orange block mt" data-a="ob-finish" data-v="apply">Appliquer ces cibles et planifier ma semaine</button><button class="btn gray block" data-a="ob-finish" data-v="keep">Garder mes cibles actuelles</button>';
    openSheet('<button class="icon-btn sheet-close" data-a="ob-close">' + ic('x') + '</button><div class="ob-prog"><i style="width:' + Math.round(O.i / (STEPS.length - 1) * 100) + '%"></i></div><div class="kicker">' + (O.i + 1) + ' / ' + STEPS.length + (O.short ? ' · l\'essentiel' : '') + '</div>' + body +
      (k !== 'resume' ? '<div class="row mt2"><button class="btn gray" data-a="ob-nav" data-d="-1" ' + (O.i ? '' : 'disabled') + '>' + ic('chevL') + '</button><button class="btn gray grow" data-a="ob-nav" data-d="1">Passer</button><button class="btn orange grow" data-a="ob-nav" data-d="1">Suivant ›</button></div>' : ''), 'ob');
  }
  function finishOnboarding(apply) {
    const O = state.ui._ob; if (!O) return; const d = O.d; const pf = state.profile;
    ['goalKind', 'sex', 'bfMethod', 'job', 'level', 'shop', 'shopDay', 'allergies'].forEach(k => { if (d[k] !== '' && d[k] != null) pf[k] = d[k]; });
    ['age', 'heightCm', 'weightKg', 'bodyFatPct', 'stepsAvg', 'sessionsWk', 'ratePct', 'goalWeight', 'rizMax', 'maxMin', 'budgetWeek'].forEach(k => { const v = parseFloat(String(d[k]).replace(',', '.')); if (v > 0 || (k === 'rizMax' && v === 0)) pf[k] = v; });
    pf.exclusions = d.exclusions.slice(); exclToPrefs(pf.exclusions); pf.noPowder = !!d.noPowder; pf.kitchen = Object.assign({}, d.kitchen);
    if (d.wake) state.sched.targetWake = d.wake; if (+d.sleepH > 0) state.sched.sleepH = +d.sleepH;
    if (!pf.startWeight && +d.weightKg > 0) pf.startWeight = +d.weightKg;
    if (d.goalKind === 'maintien') pf.mode = 'maintien'; else if (pf.mode === 'maintien' && d.goalKind === 'seche') pf.mode = 'seche';
    if (apply) {
      const formula = COACH.formulaTDEE(pf) || ((pf.maintenanceKcal || 2100) + 100); const ex = coachData().exp; const prior = ex.calib >= 0.5 ? ex.tdee : formula; const w = pf.weightKg || 60;
      const shift = d.goalKind === 'prise' ? 250 : d.goalKind === 'recompo' ? -150 : d.goalKind === 'maintien' ? 0 : -(pf.ratePct || 0.6) / 100 * w * 7700 / 7;
      const avgK = Math.max(pf.kcalFloor || KCAL_FLOOR, Math.round((prior + shift) / 25) * 25);
      const fl = Math.max(KCAL_FLOOR, pf.kcalFloor || 0);
      const comp = pf.phase === 2 ? -PHASE2_DELTA : 0; // V5.2 : la Phase 2 s'applique par-dessus, on vise juste
      pf.customKcal = { repos: Math.max(fl, avgK - 100) + comp, muscu: Math.max(fl, avgK) + comp, marche: Math.max(fl, avgK + 250) + comp }; pf.kcalAdjust = 0; pf.tdeePrior = formula;
    }
    applyUserExclusions(); state.flags.onboarded = todayISO(); delete state.flags.fresh; state.ui._ob = null;
    save(true); closeSheet(); state.ui.tab = isV5() ? 'plan' : 'repas'; state.ui.planView = 'repas'; render();
    toast(apply ? '✓ Cibles appliquées : plan, portions et courses recalculés' : '✓ Profil enregistré, cibles inchangées');
  }
  /* Exclusions personnelles → appliquées partout (plan, alternatives, recherche du plan) */
  const EXCL_RX = { thon: /\bthon\b/i, 'charcuterie industrielle': /jambon|salami|saucisson|lardons|chorizo|bacon|pâté/i, porc: /\bporc\b|lardons|bacon/i, saumon: /saumon/i, crevettes: /crevette/i, 'œufs': /\bœufs?\b|\boeufs?\b/i, tofu: /\btofu\b/i };
  function applyUserExclusions() {
    // V5.4 : les exclusions (thon, porc, saumon…) passent par « Mes aliments » (engine.js : setFoodPrefs) ; reste la poudre
    const pf = state.profile; const rx = [];
    if (pf.noPowder !== false) rx.push(/whey|prot[ée]ine en poudre/i);
    USER_EXCL.length = 0; rx.forEach(r => USER_EXCL.push(r));
    applyPrefs();
  }
  function backupWeekBanner() {
    if (daysSince(state.lastBackup) <= 7 || (state.flags.bkSnooze && daysBetween(state.flags.bkSnooze, todayISO()) < 2)) return '';
    return '<div class="banner warn"><span style="font-size:var(--t-20)">💾</span><div class="grow small"><b>Sauvegarde de la semaine</b>1 toucher : enregistre-la dans Fichiers ou iCloud Drive. Si tu perds ton iPhone, tout est récupérable.<div class="row mt"><button class="btn sm" data-a="export">Sauvegarder</button><button class="btn sm gray" data-a="bk-snooze">Plus tard</button></div></div></div>';
  }
  /* =====================================================================
   * V5.0 — DONNÉES : CSV, imports d'autres apps, confidentialité
   * ===================================================================== */
  const csvCell = v => { const s = String(v == null ? '' : v); return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const csvNum = v => v == null || v === '' ? '' : String(Math.round(v * 10) / 10).replace('.', ',');
  function exportCSV() {
    const rows = [['date', 'repas', 'aliment', 'grammes', 'kcal', 'proteines_g', 'glucides_g', 'lipides_g', 'source', 'journee_complete']];
    Object.keys(state.days).sort().forEach(d => {
      const r = state.days[d]; const pd = planDayFor(d); const comp = dayComplete(d) ? 'oui' : 'non';
      const done = {};
      Object.keys(r.log || {}).forEach(sl => { const lg = r.log[sl]; if (r.eaten && r.eaten[sl] && !(r.skip && r.skip[sl]) && lg.kcal != null) { done[sl] = 1; rows.push([d, SLOT_NAMES[sl] || sl, lg.name, '', csvNum(lg.kcal), csvNum(lg.p), csvNum(lg.c), csvNum(lg.f), 'plan', comp]); } });
      if (pd) pd.meals.forEach(m => { if (r.eaten && r.eaten[m.slot] && !done[m.slot] && !(r.skip && r.skip[m.slot])) rows.push([d, SLOT_NAMES[m.slot], mealTitle(m), '', csvNum(m.mac.kcal), csvNum(m.mac.p), csvNum(m.mac.c), csvNum(m.mac.f), 'plan', comp]); });
      (r.extras || []).forEach(x => rows.push([d, x.slot && SLOT_NAMES[x.slot] ? SLOT_NAMES[x.slot] : 'Hors repas', x.name || 'Extra', x.g || '', csvNum(x.kcal || 0), csvNum(x.p || 0), csvNum(x.c || 0), csvNum(x.f || 0), x.conf || (x.out ? 'est' : 'perso'), comp]));
    });
    const series = COACH.trend(state.log, todayISO()); const tmap = {}; series.forEach(s => { tmap[s.date] = s.t; });
    const w = [['date', 'poids_kg', 'tendance_kg', 'energie', 'faim', 'sommeil_h', 'qualite_sommeil', 'digestion', 'humeur', 'pas']];
    const st = stepsState().log || {};
    Array.from(new Set(Object.keys(state.log).concat(Object.keys(st)))).sort().forEach(d => { const L = state.log[d] || {}; w.push([d, csvNum(L.w > 0 ? L.w : ''), csvNum(tmap[d]), L.energy || '', L.hunger || '', csvNum(L.sleepH), L.sleepQ || '', L.digestion || '', L.mood || '', st[d] && st[d].n || '']); });
    const b = bodyState(); const ms = [['date'].concat(MEAS.map(m => m[0] + '_cm'))]; Object.keys(b.meas).sort().forEach(d => ms.push([d].concat(MEAS.map(m => csvNum(b.meas[d][m[0]])))));
    const toCsv = a => '﻿' + a.map(r => r.map(csvCell).join(';')).join('\r\n');
    const files = [new File([toCsv(rows)], 'ma-seche-journal-' + todayISO() + '.csv', { type: 'text/csv' }), new File([toCsv(w)], 'ma-seche-pesees-' + todayISO() + '.csv', { type: 'text/csv' })];
    if (ms.length > 1) files.push(new File([toCsv(ms)], 'ma-seche-mensurations-' + todayISO() + '.csv', { type: 'text/csv' }));
    shareFiles(files, 'Export Ma sèche (CSV)');
  }
  async function shareFiles(files, title) {
    try { if (navigator.canShare && navigator.canShare({ files })) { await navigator.share({ files, title }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    files.forEach((f, i) => setTimeout(() => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 1500); }, i * 400));
  }
  function parseCSV(text) {
    text = text.replace(/^﻿/, ''); const first = text.split(/\r?\n/)[0] || '';
    const dl = [';', ',', '\t'].map(d => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; continue; }
      if (ch === '"') q = true; else if (ch === dl) { row.push(cur); cur = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; } else cur += ch;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(r => r.some(c => c.trim() !== ''));
  }
  function csvDate(s) {
    s = String(s || '').trim(); let m;
    if ((m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s))) return m[1] + '-' + m[2] + '-' + m[3];
    if ((m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/.exec(s))) { let a = +m[1], b = +m[2], y = +m[3]; if (y < 100) y += 2000; let d = a, mo = b; if (b > 12 && a <= 12) { d = b; mo = a; } return y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0'); }
    const t = Date.parse(s); return isNaN(t) ? null : fmtISO(new Date(t));
  }
  const csvNumIn = s => { const v = parseFloat(String(s == null ? '' : s).replace(/\s/g, '').replace(',', '.')); return isNaN(v) ? null : v; };
  function analyseCSV(text, fname) {
    const rows = parseCSV(text); if (rows.length < 2) return null;
    const H = rows[0].map(h => FOOD5.norm(h));
    const col = (rx, not) => H.findIndex(h => rx.test(h) && !(not && not.test(h)));
    const c = {
      date: col(/^(date|day|jour|datum)/), name: col(/(food name|aliment|^food$|^name$|^nom|description|^item|produit)/), meal: col(/(^meal|repas|^group|groupe|maaltijd|categorie)/),
      kcal: col(/(calories|energy|energie|kcal)/, /(burn|goal|objectif|kj)/), p: col(/(protein|proteine|^prot)/), c: col(/(carb|glucid|koolhydr)/, /(net|fibre|fiber)/), f: col(/(^fat|fat \(|lipid|^vet|graisse|matieres grasses)/, /(sat|trans|mono|poly)/),
      w: col(/(^weight|^poids|gewicht|scale weight|body weight)/), g: col(/(amount|quantite|grams|^serving|portion)/)
    };
    if (c.date < 0) return null;
    const src = /cronometer/i.test(fname) ? 'Cronometer' : /macrofactor/i.test(fname) ? 'MacroFactor' : /yazio/i.test(fname) ? 'Yazio' : /myfitnesspal|mfp|nutrition/i.test(fname) ? 'MyFitnessPal' : 'CSV';
    const food = [], weights = [];
    rows.slice(1).forEach(r => {
      const d = csvDate(r[c.date]); if (!d) return;
      if (c.kcal >= 0 && csvNumIn(r[c.kcal]) != null) food.push({ d, name: c.name >= 0 ? r[c.name] : (c.meal >= 0 ? r[c.meal] : 'Import'), meal: c.meal >= 0 ? r[c.meal] : '', kcal: csvNumIn(r[c.kcal]), p: c.p >= 0 ? csvNumIn(r[c.p]) || 0 : 0, c: c.c >= 0 ? csvNumIn(r[c.c]) || 0 : 0, f: c.f >= 0 ? csvNumIn(r[c.f]) || 0 : 0, g: c.g >= 0 ? csvNumIn(r[c.g]) : null });
      if (c.w >= 0 && csvNumIn(r[c.w]) > 25) { let wv = csvNumIn(r[c.w]); if (wv > 150) wv = wv * 0.4536; weights.push({ d, w: Math.round(wv * 10) / 10 }); }
    });
    return { src, food, weights, cols: Object.keys(c).filter(k => c[k] >= 0).map(k => rows[0][c[k]]) };
  }
  function mealSlotFrom(s) { s = FOOD5.norm(s || ''); return /petit|breakfast|ontbijt|matin/.test(s) ? 'pdj' : /dejeuner|lunch|midi|middag/.test(s) ? 'dej' : /diner|dinner|souper|supper|soir|avond/.test(s) ? 'din' : /snack|collation|gouter|tussendoor/.test(s) ? 'col' : 'extra'; }
  function openCsvPreview() {
    const A5 = state.ui._csv; if (!A5) return;
    const days = Array.from(new Set(A5.food.map(x => x.d))).sort(); const wd = A5.weights.length;
    openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>Importer depuis ' + esc(A5.src) + '</h2>' +
      '<div class="card small"><b>' + A5.food.length + '</b> ligne' + (A5.food.length > 1 ? 's' : '') + ' d\'aliments sur <b>' + days.length + '</b> jour' + (days.length > 1 ? 's' : '') + (days.length ? ' (du ' + esc(fmtDayDate(days[0])) + ' au ' + esc(fmtDayDate(days[days.length - 1])) + ')' : '') + '<br><b>' + wd + '</b> pesée' + (wd > 1 ? 's' : '') + '<div class="xs muted mt">Colonnes reconnues : ' + esc(A5.cols.join(', ')) + '</div></div>' +
      '<div class="small">Les aliments arrivent dans ton journal avec le badge « Perso ». Les jours importés comptent comme journées complètes pour le calcul de ta dépense. Un nouvel import remplace l\'ancien import des mêmes jours ; tes propres saisies ne sont jamais touchées.</div>' +
      '<button class="btn orange block mt" data-a="csv-confirm" ' + (A5.food.length || wd ? '' : 'disabled') + '>Importer</button><button class="btn gray block" data-a="close">Annuler</button>');
  }
  function confirmCsv() {
    const A5 = state.ui._csv; if (!A5) return;
    const days = Array.from(new Set(A5.food.map(x => x.d)));
    days.forEach(d => { const r = dayRec(d); r.extras = r.extras.filter(x => !x.imp); r.complete = true; r.imp = A5.src; });
    A5.food.forEach((x, i) => { const r = dayRec(x.d); r.extras.push({ id: 'i' + Date.now().toString(36) + i, slot: mealSlotFrom(x.meal), name: x.name || 'Import', g: x.g, kcal: Math.round(x.kcal), p: Math.round(x.p * 10) / 10, c: Math.round(x.c * 10) / 10, f: Math.round(x.f * 10) / 10, conf: 'perso', imp: A5.src, ts: Date.now() }); });
    let nw = 0; A5.weights.forEach(x => { const L = state.log[x.d] = state.log[x.d] || {}; if (!(L.w > 0)) { L.w = x.w; nw++; } });
    state.ui._csv = null; save(true); closeSheet(); render();
    toast('✓ Import ' + A5.src + ' : ' + A5.food.length + ' aliments, ' + nw + ' pesées');
  }
  function openPrivacy() {
    openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>🔐 Tes données</h2>' +
      '<div class="card small"><b>Tout reste sur ton iPhone.</b> Pas de compte, pas de serveur, pas de pub, aucun traceur. Les données vivent dans le stockage de Safari (avec une copie miroir de sécurité) et tes photos dans une base locale.</div>' +
      '<div class="sec-title"><b>Ce qui sort, et seulement si tu l\'utilises</b></div><div class="group">' +
      ['💾 Tes sauvegardes et exports CSV, quand tu les partages toi-même.', '🏷 Open Food Facts : le code-barres que tu scannes (pour lire la fiche produit).', '📸 Analyse IA (si tu as mis une clé) : la photo du repas envoyée à Gemini ou Claude. La clé ne quitte jamais l\'iPhone et n\'est jamais exportée.', '👟 Synchro des pas (si activée) : date, heure, pas et km via un canal ntfy.sh au nom aléatoire, effacé après 12 h.', '🗺 Carte : les tuiles OpenStreetMap de la zone affichée.'].map(t => '<div class="cell small">' + esc(t) + '</div>').join('') + '</div>' +
      '<div class="card small mt">Les photos de progrès ne quittent jamais le téléphone, sauf dans une sauvegarde que tu exportes (option pour les exclure dans Moi). Verrou Face ID possible sur l\'onglet Progrès.</div>' +
      '<div class="small">Tout supprimer : Moi → À propos → « Tout réinitialiser » (exporte d\'abord une sauvegarde).</div>');
  }
  /* =====================================================================
   * V5.0 — MOI : profil, disposition, pause, week-end, données, rappels sobres
   * ===================================================================== */
  function v5Settings(part) {
    const pf = state.profile; const r = state.rem || {}; const q = r.quiet || {}; const cp = currentPause();
    const tog = (c, on, label, sub) => '<label class="cell"><span class="grow">' + label + (sub ? '<div class="xs muted">' + sub + '</div>' : '') + '</span><span class="toggle"><input type="checkbox" data-c="' + c + '" ' + (on ? 'checked' : '') + '><span></span></span></label>';
    let h = '<div class="sec-title"><b>👤 Mon profil & mes objectifs</b></div><div class="group">' +
      '<button class="cell tap" data-a="ob-open"><span>🧭</span><div class="grow"><div class="t">Assistant de démarrage</div><div class="s">' + (state.flags.onboarded ? 'Fait le ' + esc(fmtDayDate(state.flags.onboarded)) + ' · le refaire' : '10 écrans, moins de 3 minutes, chacun peut être passé') + '</div></div><span class="chev">›</span></button>' +
      '<button class="cell tap" data-a="prog-go" data-v="bilans"><span>🧠</span><div class="grow"><div class="t">Coach & garde-fous</div><div class="s">Rythme visé ' + fmtN(pf.ratePct || 0.6, 2) + ' %/sem. · bilan le ' + esc((WD_NAMES[pf.bilanDay || 'dim'] || '').toLowerCase()) + '</div></div><span class="chev">›</span></button>' +
      '<div class="cell"><span class="grow">Disposition</span><div class="seg" style="max-width:230px">' + [['v5', '5 onglets'], ['classic', 'Classique']].map(x => '<button class="' + ((state.ui.layout || 'v5') === x[0] ? 'on' : '') + '" data-a="layout" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div></div>' +
      '<button class="cell tap" data-a="wdg-edit"><span>🧩</span><div class="grow"><div class="t">Personnaliser « Aujourd\'hui »</div><div class="s">ordre, blocs masqués, restant / consommé</div></div><span class="chev">›</span></button>' +
      tog('hide-weight', state.ui.hideWeight, 'Masquer les chiffres de poids', 'tendance en %, mensurations et photos seulement') +
      '<div class="cell"><span class="grow">⏸ Mode pause<div class="xs muted">' + (cp ? 'en pause depuis le ' + esc(fmtDayDate(cp.from)) : 'vacances, maladie, examens : rien ne compte') + '</div></span>' + (cp ? '<button class="btn sm" data-a="pause-end">Reprendre</button>' : '<button class="btn sm tint" data-a="pause-open">Mettre en pause</button>') + '</div>' +
      '<div class="cell"><span class="grow">Week-end</span><select data-c="pf-weekend" style="max-width:190px">' + [['souple', 'Souple (repères)'], ['leger', 'Léger (protéines)'], ['off', 'Sans suivi']].map(x => '<option value="' + x[0] + '" ' + ((pf.weekendMode || 'souple') === x[0] ? 'selected' : '') + '>' + x[1] + '</option>').join('') + '</select></div>' +
      tog('water-auto', pf.waterAuto !== false, 'Hydratation selon mon poids', '33 ml/kg, plus les jours de séance et de marche') +
      tog('evening-card', !widgetCfg().hidden.soir, 'Bilan du soir', 'après 19 h 30 sur « Aujourd\'hui » : calories, protéines, pas, eau et déficit du jour') + '</div>' + lockCells();
    const P1 = h; h = '';
    h += '<div class="sec-title"><b>🔐 Données & vie privée</b></div><div class="group">' +
      '<button class="cell tap" data-a="csv-export"><span>📊</span><div class="grow"><div class="t">Exporter en CSV</div><div class="s">journal, pesées, mensurations (Excel, Numbers)</div></div><span class="chev">›</span></button>' +
      '<label class="cell tap" style="position:relative"><span>📥</span><div class="grow"><div class="t">Importer un historique</div><div class="s">MyFitnessPal, Cronometer, MacroFactor, Yazio ou tout CSV</div></div><span class="chev">›</span><input type="file" accept=".csv,text/csv,text/plain" data-c="csv-import" style="position:absolute;inset:0;opacity:0"></label>' +
      tog('backup-noprog', !!state.ui.backupNoProg, 'Exclure les photos de progrès des sauvegardes', 'elles restent alors uniquement sur ce téléphone') +
      (state.lockProg && state.lockProg.on ? '<div class="cell"><span class="grow">🔒 Verrou Face ID sur Progrès</span><button class="btn sm gray" data-a="lock-off">Retirer</button></div>' : '<div class="cell"><span class="grow">🔒 Verrou Face ID sur Progrès</span><button class="btn sm tint" data-a="lock-setup">Activer</button></div>') +
      '<button class="cell tap" data-a="privacy-open"><span>🛡</span><div class="grow"><div class="t">Ce qui reste sur ton iPhone</div><div class="s">et ce qui en sort, seulement si tu l\'utilises</div></div><span class="chev">›</span></button></div>';
    const P2 = h; h = '';
    h += '<div class="sec-title"><b>🔕 Rappels sobres</b></div><div class="group">' + tog('rem-max3', !!r.max3, 'Maximum 3 rappels par jour', 'garde les plus utiles : préparation des repas, puis pesée') +
      '<label class="cell"><span class="grow">Fenêtre de silence</span><span class="toggle"><input type="checkbox" data-c="rem-quiet" ' + (q.on ? 'checked' : '') + '><span></span></span></label>' +
      (q.on ? '<div class="cell"><span class="grow small">de</span><input type="time" style="max-width:110px" value="' + esc(q.from || '22:00') + '" data-c="rem-qfrom"><span class="small">à</span><input type="time" style="max-width:110px" value="' + esc(q.to || '07:00') + '" data-c="rem-qto"></div>' : '') +
      '<div class="cell xs muted">Rappels d\'eau : un par bouteille, le dernier 1 h 30 avant ton coucher (🔔 → Rappels d\'eau). Réimporte tes rappels (🔔) après un changement.</div></div>';
    const P3 = h;
    return part === 'profil' ? P1 : part === 'donnees' ? P2 : part === 'rappels' ? P3 : P1 + P2 + P3;
  }
  const MOI_PAGES = [['profil', '👤', 'Mon profil et mes objectifs', 'assistant, cibles, mode, rythme, pause, hydratation, apparence'], ['cuisine', '🍳', 'Ma cuisine et mes courses', 'budget des courses, taques, temps de préparation, SuperPlus, semaine de repas, rayons'], ['rappels', '🔔', 'Rappels et widgets', 'rappels sobres, widget Scriptable, synchro des pas'], ['aliments', '🥕', 'Mes goûts', 'ce que tu aimes, en pause, pas pour toi (nom simple, produit exact dans la liste)'], ['donnees', '💾', 'Données et sauvegarde', 'sauvegarde, CSV, import, vie privée, clé IA'], ['apropos', 'ℹ️', 'À propos', 'version, plein écran, catalogue, tout réinitialiser']];
  function moiPages(h, M) {
    const segs = {}; let top = h.slice(0, M[0][1]);
    for (let i = 0; i < M.length - 1; i++) { const p = M[i][0]; (segs[p] = segs[p] || []).push(h.slice(M[i][1], M[i + 1][1])); }
    if (segs.top) top += segs.top.join('');
    const pg = state.ui.moiPage; const P = MOI_PAGES.find(x => x[0] === pg);
    if (P && segs[pg]) return top + '<button class="btn sm gray mt" data-a="moi-page" data-v="">' + ic('chevL') + ' Moi</button><h2 class="moi-h">' + P[1] + ' ' + P[2] + '</h2>' + segs[pg].join('');
    return top + '<div class="group mt2">' + MOI_PAGES.map(x => '<button class="cell tap" data-a="moi-page" data-v="' + x[0] + '"><span style="font-size:var(--t-20)">' + x[1] + '</span><div class="grow"><div class="t">' + x[2] + '</div><div class="s">' + x[3] + '</div></div><span class="chev">›</span></button>').join('') + '</div>';
  }
  function openPause() {
    openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>⏸ Mode pause</h2><div class="small">Vacances, maladie, examens : les jours en pause ne comptent ni dans ta constance ni dans le calcul de ta dépense, et aucun bilan n\'est proposé. Ton plan reste disponible.</div>' +
      '<div class="lp-list mt">' + [[3, '3 jours'], [7, '1 semaine'], [14, '2 semaines'], [0, 'Jusqu\'à ce que je reprenne']].map(x => '<button class="lp-it" data-a="pause-set" data-v="' + x[0] + '"><span class="grow"><b>' + x[1] + '</b></span><span class="chev">›</span></button>').join('') + '</div><button class="btn gray block mt" data-a="close">Annuler</button>');
  }
  function remSober(list) {
    const r = state.rem || {}; const bed = ((parseHM(state.sched.targetWake) || 450) - Math.round((state.sched.sleepH || 8) * 60) + 1440) % 1440;
    const q = r.quiet; const qa = q && q.on ? parseHM(q.from || '22:00') : null, qb = q && q.on ? parseHM(q.to || '07:00') : null;
    const quiet = t => qa == null || qb == null ? false : qa <= qb ? (t >= qa && t < qb) : (t >= qa || t < qb);
    let out = list.filter(o => !(!o.bottle && /^💧/.test(o.title || '') && (bed - o.t + 1440) % 1440 < 120) && !quiet(o.t)); // V5.8 : les rappels de bouteille sont déjà placés avant coucher − 1 h 30
    if (r.max3) { const pri = o => o.prep ? 0 : /^(pdj|dej|col|din)$/.test(o.id) ? 1 : /pes|poids|⚖/i.test(o.title || '') ? 2 : 3; out = out.slice().sort((a, b) => pri(a) - pri(b) || a.t - b.t).slice(0, 3).sort((a, b) => a.t - b.t); }
    return out;
  }
  const A11Y = { export: 'Sauvegarder', 'rem-open': 'Rappels et widgets', 'scan-open': 'Scanner un code-barres', close: 'Fermer', 'ov-close': 'Fermer', 'plus-back': 'Retour', 'ob-close': 'Fermer l\'assistant', 'day-open': 'Réglages du jour',
    'cart-del': 'Retirer du panier', 'man-del': 'Supprimer l\'article', 'myrec-del': 'Supprimer la recette', 'rb-del': 'Retirer l\'ingrédient', 'wdg-move': 'Déplacer le bloc', 'cook-dark': 'Contraste élevé', 'cook-view': 'Changer d\'affichage des étapes',
    'cs-voice': 'Commande vocale', 'cs-go': 'Étape suivante ou précédente', water: 'Eau', 'j-day': 'Changer de jour', qhelp: 'Explication', 'plus-open': 'Ajouter', 'f5-step': 'Changer la quantité', wstep: 'Changer le poids', check: 'Cocher', shopchk: 'Cocher l\'article',
    'inv-step': 'Changer la quantité en stock', 'inv-edit': 'Modifier la quantité en stock', prod: 'Fiche produit', editprice: 'Corriger le prix', tdismiss: 'Arrêter le minuteur', ctimer: 'Lancer le minuteur', cstep: 'Étape faite', 'scan-torch': 'Lampe', 'scan-zoom': 'Zoom' };
  /* — déplacé ici depuis les autres modules (N3-17) — */
  function chartSVG() {
    const today = todayISO(); const series = avgSeries(state.log, 56, today);
    const pts = series.filter(s => s.w != null || s.avg != null);
    if (pts.length < 1) return '<div class="small muted" style="padding:16px 0;text-align:center">La courbe apparaîtra après tes premières pesées.</div>';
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
  /* ---------------------------------------------------------------------
   * ONGLET RÉGLAGES
   * --------------------------------------------------------------------- */
  function viewReglages() {
    const pf = state.profile;
    const standalone = window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
    let h = header(isV5() ? 'Moi' : 'Réglages', 'Version ' + APP_LABEL + ' (' + APP_VERSION + ')');
    const M = []; const mark = p => M.push([p, h.length]);
    h += '<main><div class="card"><div class="row"><div class="grow"><div class="kicker">Version installée</div><div class="hero-k">' + APP_LABEL + '</div></div><span class="pill">✓ à jour</span></div></div>' + backupBanner();
    mark('profil'); h += v5Settings('profil'); mark('aliments'); h += viewMesAliments(); mark('donnees'); h += v5Settings('donnees'); mark('rappels'); h += v5Settings('rappels');
    mark('top');
    if (!standalone) h += '<div class="banner info"><span style="font-size:var(--t-20)">📲</span><div class="grow small"><b>Installe l\'app</b>Dans Safari : Partager → « Sur l\'écran d\'accueil ».</div></div>';
    mark('apropos');
    h += '<div class="card small"><b>📱 Plein écran sous la Dynamic Island</b><div class="muted">iOS mémorise le style de la barre du haut au moment où l\'icône est ajoutée. Si une bande ou une délimitation reste en haut : fais d\'abord une sauvegarde 💾, ouvre l\'adresse de l\'app dans <b>Safari</b> (pas Chrome) et recharge-la une fois (Réglages doit afficher \'' + APP_LABEL + '\'), supprime l\'icône « Ma sèche » de l\'écran d\'accueil, puis ré-ajoute-la depuis Safari (Partager → « Sur l\'écran d\'accueil »). À faire une seule fois ; tes données restent dans l\'iPhone tant que tu ne vides pas Safari, et ta sauvegarde est là au cas où.</div></div>';
    mark('donnees');
    const when = state.lastBackup ? new Date(state.lastBackup).toLocaleString('fr-BE', { dateStyle: 'medium', timeStyle: 'short' }) : 'jamais';
    h += '<div class="sec-title"><b>💾 Sauvegarde</b></div><div class="card" style="margin-top:0"><div class="small">Dernière sauvegarde : <b>' + esc(when) + '</b></div><div class="xs muted">Données et photos restent sur ton iPhone. Exporte chaque semaine : 1 clic, puis « Enregistrer dans Fichiers ».</div>' +
      '<button class="btn block" data-a="export">Exporter une sauvegarde</button><button class="btn gray block" data-a="import">Importer une sauvegarde</button></div>';
    mark('profil');
    h += '<div class="sec-title"><b>Apparence</b></div><div class="group"><div class="cell"><div class="seg grow">' + [['auto', 'Auto'], ['light', 'Clair'], ['dark', 'Sombre']].map(t => '<button class="' + (state.ui.theme === t[0] ? 'on' : '') + '" data-a="theme" data-t="' + t[0] + '">' + t[1] + '</button>').join('') + '</div></div></div>';
    mark('profil');
    const T = { repos: dayTargets(state, 'repos'), muscu: dayTargets(state, 'muscu'), marche: dayTargets(state, 'marche') };
    const locked = pf.mode !== 'seche';
    h += '<div class="sec-title"><b>🎯 Objectifs</b><span>' + esc(modeLabel()) + '</span></div><div class="card" style="margin-top:0">' +
      '<div class="seg"><button class="' + (pf.phase !== 2 ? 'on' : '') + '" data-a="phase" data-p="1">Phase 1 · sem. 1–4</button><button class="' + (pf.phase === 2 ? 'on' : '') + '" data-a="phase" data-p="2">Phase 2 · mois 2–3</button></div>' +
      '<div class="xs muted mt">Phase 2 = −100 kcal sur toutes tes cibles, par-dessus le reste : changer de phase ne remet jamais à 0 l\'ajustement du coach et n\'efface pas tes cibles personnalisées. Le bilan hebdomadaire du coach décide du reste.</div>' +
      '<div class="row mt"><button class="btn gray" data-a="adj" data-d="-50" ' + (locked ? 'disabled' : '') + '>' + ic('minus') + '50</button><div class="grow center"><div style="font-size:var(--t-20);font-weight:var(--w-600)">' + (pf.kcalAdjust > 0 ? '+' : '') + pf.kcalAdjust + ' kcal</div><div class="xs muted">réglage manuel, glucides uniquement</div></div><button class="btn gray" data-a="adj" data-d="50" ' + (locked ? 'disabled' : '') + '>+50</button></div>' +
      (pf.kcalAdjust ? '<div class="center"><button class="link-btn" data-a="adj" data-d="0">Remettre à 0</button></div>' : '') +
      '<table class="kv mt"><tr><td>Jour</td><td><b>kcal</b> · P · L · G</td></tr>' + ['repos', 'muscu', 'marche'].map(k => '<tr><td>' + TYPE_ICON[k] + ' ' + TYPE_NAME[k] + '</td><td><b>' + T[k].kcal + '</b> · ' + T[k].p + ' · ' + T[k].f + ' · ' + T[k].c + ' g' + (T[k].floored ? ' <span class="b est">plancher</span>' : '') + '</td></tr>').join('') + '</table>' +
      '<div class="grid2"><label class="f"><span>Protéines / jour</span><select data-c="pf" data-k="protG">' + [125, 126, 127, 128, 129, 130].map(v => '<option value="' + v + '" ' + (pf.protG == v ? 'selected' : '') + '>' + v + ' g</option>').join('') + '</select></label>' +
      '<label class="f"><span>Lipides / jour</span><select data-c="pf" data-k="fatG">' + [45, 46, 47, 48, 49, 50].map(v => '<option value="' + v + '" ' + (pf.fatG == v ? 'selected' : '') + '>' + v + ' g</option>').join('') + '</select></label></div>' +
      '<div class="xs muted">Jamais sous 1 500 kcal. Protéines fixes tous les jours. Ajustement : ±' + ADJ_LIMIT + ' kcal au plus, mêmes limites pour toi et pour le coach.</div>' +
      tgRecalcHTML() +
      '<h3>Mode</h3><div class="seg"><button class="' + (pf.mode === 'seche' ? 'on' : '') + '" data-a="mode" data-m="seche">Sèche</button><button class="' + (pf.mode === 'maintien' ? 'on' : '') + '" data-a="mode" data-m="maintien">Pause maintien</button><button class="' + (pf.mode === 'reverse' ? 'on' : '') + '" data-a="mode" data-m="reverse">Sortie de sèche</button></div>' +
      '<div class="xs muted mt">Pause maintien : 4 à 5 jours à ton maintien (' + fmtInt(maintienKcal(pf, 'repos', state.week.dayTypes)) + ' kcal les jours de repos, ' + (pf.tdeeLive ? 'ta dépense mesurée' : 'ta maintenance estimée, remplacée par ta dépense mesurée dès que le coach est calibré') + '). Sortie de sèche : +100 kcal par semaine jusqu\'à ce même maintien.</div>' +
      '<div class="grid2 mt">' + (pf.weightFromTrend ? '<div class="f"><span>Poids actuel</span><div class="b600" style="padding:8px 0">' + fmtN(pf.weightKg, 1) + ' kg</div><div class="xs muted">suit ton poids tendance</div></div>' : numField('Poids de référence (kg)', 'weightKg', pf.weightKg, 0.1, 40, 120)) + numField('Poids objectif (kg)', 'goalWeight', pf.goalWeight || 55, 0.5, 40, 120) + '</div>' +
      '<div class="grid2">' + numField('Âge (ans)', 'age', pf.age || '', 1, 14, 99) + '<div class="xs muted" style="align-self:center">' + (pf.age ? 'Sert à la dépense de départ du coach.' : '⚠️ Âge manquant : la dépense de départ est moins précise.') + '</div></div></div>';
    mark('cuisine'); h += budSelHTML('moi'); // V5.8 (BU-01) : le budget, aussi dans Moi → Ma cuisine et mes courses
    h += verifyCardHTML();
    const sc = state.sched;
    const dial = +pf.dial || 6;
    h += '<div class="sec-title"><b>⏱️ Préparation des repas</b></div><div class="group"><div class="cell"><span class="grow">Marge de sécurité<div class="xs muted">ajoutée au temps de la recette pour manger pile à l\'heure</div></span><select style="max-width:110px" data-c="pf" data-k="prepMargin">' + Array.from({ length: 16 }, (_, i) => '<option value="' + i + '" ' + (prepMargin() === i ? 'selected' : '') + '>+' + i + ' min</option>').join('') + '</select></div></div>';
    h += '<div class="sec-title"><b>🍳 Mes taques électriques</b></div><div class="card" style="margin-top:0"><div class="small">Le bouton de mes taques va de 1 à :</div><div class="seg mt">' + [6, 9, 12].map(v => '<button class="' + (dial === v ? 'on' : '') + '" data-a="dial" data-v="' + v + '">' + v + '</button>').join('') + '</div>' +
      '<div class="xs muted mt">Les recettes affichent alors le bon chiffre : ' + ['doux', 'moyen', 'vif'].map(l => esc(heatText(l, state))).join(' · ') + '.</div></div>';
    mark('rappels');
    h += '<div class="sec-title"><b>🔔 Rappels & widgets iPhone</b></div><div class="group"><div class="cell"><span class="grow">Ton prénom (accueil)</span><input type="text" style="max-width:150px" value="' + esc(pf.name || '') + '" placeholder="facultatif" data-c="pname"></div>' +
      '<button class="cell tap" data-a="rem-open"><span>🔔</span><div class="grow"><div class="t">Rappels natifs, préréglages, widgets</div><div class="s">Scriptable (gratuit, sans Mac) ou calendrier .ics</div></div><span class="chev">›</span></button></div>';
    mark('profil');
    h += '<div class="sec-title"><b>⏰ Rythme & hydratation</b></div><div class="group">' +
      '<div class="cell"><span class="grow">Réveil cible</span><input type="time" style="max-width:120px" value="' + esc(sc.targetWake) + '" data-c="targetwake"></div>' +
      '<div class="cell"><span class="grow">Sommeil visé</span><select style="max-width:120px" data-c="sleeph">' + [7, 7.5, 8, 8.5, 9].map(v => '<option value="' + v + '" ' + (sc.sleepH == v ? 'selected' : '') + '>' + fmtN(v, 1) + ' h</option>').join('') + '</select></div>' +
      '<div class="cell"><span class="grow">Objectif d\'eau' + (isV5() && state.profile.waterAuto !== false ? '<div class="xs muted">utilisé seulement si « Hydratation selon mon poids » est coupée (Moi)</div>' : '') + '</span><select style="max-width:120px" data-c="watergoal">' + [2200, 2300, 2400, 2500].map(v => '<option value="' + v + '" ' + (sc.waterGoal == v ? 'selected' : '') + '>' + fmtN(v / 1000, 1) + ' L</option>').join('') + '</select></div>' +
      '<div class="cell"><span class="grow">Stomach vacuum le matin</span><label class="toggle"><input type="checkbox" data-c="vacuum" ' + (sc.vacuum ? 'checked' : '') + '><span></span></label></div></div>';
    mark('rappels');
    const S = stepsState(); const ai = aiCfg();
    h += '<div class="sec-title"><b>👟 Synchro automatique des pas</b></div><div class="card" style="margin-top:0">' +
      (S.relay ? '<div class="row"><span class="grow small"><b class="okc">● Activée</b> · ' + (S.relayOk ? 'dernier contact ' + new Date(S.relayOk).toLocaleTimeString('fr-BE', { hour: '2-digit', minute: '2-digit' }) : 'en attente du 1er envoi') + (S.relayErr ? ' · <span class="warnc">' + esc(S.relayErr) + '</span>' : '') + '</span></div>' +
        '<div class="row mt"><a class="btn sm grow" href="' + esc(scriptableURL(false)) + '">Renvoyer vers Scriptable ↗</a><button class="btn sm gray" data-a="relay-test">Tester</button><button class="btn sm gray" data-a="relay-off">Couper</button></div>'
        : '<div class="small">Tes pas arrivent tout seuls dans l\'app, sans coller ni fenêtre : le script Scriptable les dépose sur un canal secret (ntfy.sh, gratuit, sans compte) et l\'app les relit à l\'ouverture.</div><button class="btn orange block mt" data-a="relay-on">Activer la synchro automatique</button>') +
      '<div class="xs muted mt">Seules tes lignes de pas (date, heure, pas, km) transitent, sur un canal au nom aléatoire, effacé après 12 h. Sans cette option : bouton de synchro → Coller.</div></div>';
    mark('donnees');
    h += '<div class="sec-title"><b>📸 Analyse photo des repas (IA)</b></div><div class="card" style="margin-top:0">' +
      '<div class="small muted">Facultatif. Sans clé : l\'app copie une demande prête à coller dans ton assistant IA. Avec une clé : analyse directe dans l\'app.</div>' +
      '<div class="grid2 mt"><label class="f"><span>Service</span><select id="ai-prov"><option value="gemini" ' + (ai.provider !== 'claude' ? 'selected' : '') + '>Google Gemini (offre gratuite)</option><option value="claude" ' + (ai.provider === 'claude' ? 'selected' : '') + '>Claude (API payante)</option></select></label>' +
      '<label class="f"><span>Modèle (facultatif)</span><input type="text" id="ai-model" value="' + esc(ai.model || '') + '" placeholder="auto"></label></div>' + '<div class="xs muted">Vide = ' + (ai.provider === 'claude' ? 'claude-haiku-5-5' : 'gemini-flash-latest') + '</div>' + // V5.6 (V55-06) : placeholder court, le modèle par défaut écrit en dessous
      '<label class="f"><span>Clé API</span><input type="password" id="ai-key" autocomplete="off" value="' + esc(ai.key || '') + '" placeholder="colle ta clé ici"></label>' +
      '<div class="row"><button class="btn sm grow" data-a="ai-save">Enregistrer</button>' + (ai.key ? '<button class="btn sm gray" data-a="ai-clear">Effacer la clé</button>' : '') + '</div>' +
      '<div class="xs muted mt">La clé reste uniquement sur cet iPhone et n\'est jamais incluse dans tes sauvegardes exportées. Clé Gemini : aistudio.google.com → Get API key.</div></div>';
    mark('cuisine');
    h += '<div class="sec-title"><b>🦁 Carte SuperPlus</b></div><div class="card" style="margin-top:0"><select data-c="pf" data-k="superplus">' + [['gratuite', 'Gratuite (avec personnalisation)'], ['familles', 'Familles (payante)'], ['aucune', 'Pas de carte']].map(o => '<option value="' + o[0] + '" ' + (pf.superplus === o[0] ? 'selected' : '') + '>' + o[1] + '</option>').join('') + '</select>' +
      '<div class="xs muted mt">Gratuite : −10 % sur fruits et légumes Nutri-Score A/B et gamme végétale Delhaize. Familles : −10 % sur tout A/B.</div></div>';
    h += '<div class="sec-title"><b>🗓 Semaine de repas</b></div><div class="card" style="margin-top:0"><div class="small muted">Soupers : ' + plan.dinners.map(id => esc(DINNERS.find(d => d.id === id).n.split(',')[0])).join(' → ') + '</div>' +
      '<button class="btn gray block" data-a="reroll">' + ic('swap') + ' Autre combinaison de soupers</button><button class="btn gray block" data-a="newweek">' + ic('skip') + ' Passer à la semaine suivante</button>' +
      '<label class="row mt small"><span class="toggle"><input type="checkbox" data-c="autocheap" ' + (pf.autoCheapest !== false ? 'checked' : '') + '><span></span></span><span class="grow">Choisir automatiquement le meilleur format (prix, composition, SuperPlus)</span></label></div>';
    h += '<details class="more mt2"><summary>🧭 Ordre des rayons en magasin</summary><div class="group">' + state.aisleOrder.map((rid, i) => '<div class="cell"><span class="grow">' + (RAYON_EMOJI[rid] || '') + ' ' + esc(RAYONS.find(r => r.id === rid).n) + '</span><button class="icon-btn" data-a="aisle" data-i="' + i + '" data-d="-1" ' + (i === 0 ? 'disabled' : '') + '>' + ic('up') + '</button><button class="icon-btn" data-a="aisle" data-i="' + i + '" data-d="1" ' + (i === state.aisleOrder.length - 1 ? 'disabled' : '') + '>' + ic('down') + '</button></div>').join('') + '</div></details>';
    mark('apropos');
    h += '<div class="sec-title"><b>ℹ️ À propos</b></div><div class="card" style="margin-top:0"><div class="xs muted">Prix relevés sur delhaize.be le ' + esc(dateEnd(CATALOGUE_DATE)) + ' Macros moyennes tant que le produit n\'est pas scanné. Photos et infos détaillées : Open Food Facts ou tes photos. Tout fonctionne hors connexion, sauf Open Food Facts et les vidéos.</div>' +
      '<button class="btn tint block" data-a="gestes-open">' + ic('gesture') + ' Tester les gestes</button><button class="btn tint block" data-a="goto-cat">Ouvrir le catalogue</button><button class="btn red block" data-a="reset">Tout réinitialiser</button></div>';
    mark('end');
    if (isV5()) return moiPages(h, M) + '</main>'; // V5.1 : Moi découpé en 5 pages
    return h + '</main>';
  }
  /* V5.2 (N3-13) : proposer de recalculer les cibles depuis la dépense mesurée */
  function tgRecalcHTML() {
    const pf = state.profile; let C; try { C = coachData(); } catch (e) { return ''; }
    if (!(C.exp && C.exp.calib >= 0.5)) return '<div class="xs muted mt">Tes cibles de départ seront recalculables depuis ta dépense mesurée après environ 2 semaines de journées complètes (calibrage ' + Math.round(((C.exp && C.exp.calib) || 0) * 100) + ' %).</div>';
    return '<div class="tip small mt"><b>Ta dépense mesurée : ' + fmtInt(C.exp.tdee) + ' ± ' + C.exp.margin + ' kcal.</b> ' + (pf.customFrom ? 'Cibles calculées le ' + esc(fmtDayDate(pf.customFrom.date)) + ' sur ' + fmtInt(pf.customFrom.tdee) + ' kcal. ' : pf.customKcal ? 'Tes cibles viennent de l\'assistant de démarrage. ' : 'Tes cibles sont encore les valeurs de départ. ') + '<button class="link-btn" data-a="tg-recalc">Recalculer depuis ma dépense mesurée</button></div>';
  }
  function numField(label, k, v, step, min, max) { return '<label class="f"><span>' + label + '</span><input type="number" inputmode="decimal" step="' + step + '" min="' + min + '" max="' + max + '" value="' + v + '" data-c="pf" data-k="' + k + '"></label>'; }
  function openExpWhy() {
    const C = coachData(); const e = C.exp;
    const avgIn = C.days.filter(d => d.complete).slice(-28);
    const mean = avgIn.length ? avgIn.reduce((s, d) => s + d.kcal, 0) / avgIn.length : null;
    openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>Pourquoi ' + fmtInt(e.tdee) + ' kcal ?</h2>' +
      '<div class="card"><table class="kv"><tr><td>Estimation par formule</td><td>' + fmtInt(e.prior) + ' kcal</td></tr>' +
      '<tr><td>Mesure (apports − variation du poids tendance)</td><td>' + (e.measured != null ? fmtInt(e.measured) + ' kcal' : 'pas encore assez de données') + '</td></tr>' +
      '<tr><td>Part mesurée</td><td>' + Math.round(e.calib * 100) + ' %</td></tr>' +
      '<tr><td>Journées complètes utilisées</td><td>' + e.nDays + ' (sur 28 jours)</td></tr>' +
      (mean ? '<tr><td>Apport moyen ces jours-là</td><td>' + fmtInt(mean) + ' kcal</td></tr>' : '') +
      '<tr><td>Marge</td><td>± ' + e.margin + ' kcal</td></tr></table></div>' +
      '<div class="small">Dépense ≈ apport moyen − (Δ poids tendance × 7 700) ÷ nombre de jours. Les journées marquées « je n\'ai pas tout noté », les jours de pause et les jours trop peu remplis sont exclus pour ne pas fausser le calcul.</div>' +
      '<div class="xs muted mt">Le 7 700 kcal/kg est une approximation : en début de sèche, une partie de la perte est de l\'eau, d\'où la marge plus large au début.</div>');
  }
  /* =====================================================================
   * SAUVEGARDE (avec photos)
   * ===================================================================== */
  async function doExport() {
    const photos = {};
    try { for (const k of await PhotoDB.keys()) { if (state.ui.backupNoProg && /^prog-/.test(k)) continue; const b = await PhotoDB.get(k); if (b) photos[k] = await blobToDataURL(b); } } catch (e) { /* pas de photos */ }
    const trk = {};
    try { for (const t of (state.tracks || [])) { const pts = await TrackDB.get(t.id); if (pts) trk[t.id] = pts; } } catch (e) { /* pas de traces */ }
    const data = JSON.stringify({ app: 'ma-seche', version: APP_VERSION, exportedAt: new Date().toISOString(), state, photos, tracks: trk }, noTemp);
    const name = 'ma-seche-sauvegarde-' + todayISO() + '.json';
    const file = new File([data], name, { type: 'application/json' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Sauvegarde Ma sèche' }); markBackup(); return true; } }
    catch (e) { if (e && e.name === 'AbortError') { toast('Sauvegarde annulée.'); return false; } }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
    markBackup(); return true;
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
