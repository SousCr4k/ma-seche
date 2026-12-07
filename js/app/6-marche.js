/* Ma sèche — js/app/6-marche.js — Marche : pas, GPS, boucles, records, mode poche
 * V5.5 (N3-17) : app.js découpé en scripts classiques chargés dans l'ordre (index.html) ; ils partagent la même portée globale.
 * Les fonctions sont déclarées dans les modules ; tout ce qui s'exécute au chargement est dans 8-main.js. */
'use strict';
  /* =====================================================================
   * V4.2 — PAS 100 % AUTOMATIQUES : relais ntfy.sh (facultatif, sans compte)
   * Scriptable (lancé par le raccourci, même iPhone verrouillé) publie la ligne MS-PAS
   * sur un canal secret ; l'app la relit en silence à l'ouverture.
   * ===================================================================== */
  const RELAY_HOST = 'https://ntfy.sh/';
  function relayTopic() { return (state.steps && state.steps.relay) || null; }
  function newRelayTopic() { const a = new Uint8Array(12); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => { a[i] = Math.random() * 256; }); return 'ms-' + Array.from(a).map(b => b.toString(16).padStart(2, '0')).join(''); }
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
    openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>👟 Synchroniser mes pas</h2>' +
      (t ? '<div class="small muted">Synchro automatique active : l\'app relit tes pas à chaque ouverture.</div><button class="btn orange block mt" data-a="steps-relay-pull">' + ic('refresh') + ' Relire maintenant</button>' :
        '<div class="alert-or"><span>💡</span><div><b>Active la synchro automatique</b>Plus besoin de coller : tes pas arrivent seuls (⚙︎ → Synchro automatique).</div></div>') +
      '<div class="row mt"><button class="btn gray grow" data-a="steps-sync">Lancer le raccourci</button><button class="btn gray grow" data-a="steps-paste">' + ic('down') + ' Coller</button><button class="btn gray grow" data-a="steps-manual">' + ic('edit') + ' Saisir</button></div>' +
      '<button class="link-btn mt" data-a="steps-guide">' + ic('gear') + '︎ Réglages et guide du raccourci</button>');
  }
  function stepsHTML(steps) {
    let n = 0;
    return '<div class="steps2">' + steps.map(s => s.indexOf('## ') === 0 ? '<div class="st-h">' + esc(s.slice(3)) + '</div>' :
      (s.indexOf('🔄 ') === 0 ? '<div class="st adapted"><b>' + (++n) + '</b><span>' + esc(s.slice(3)) + ' <i class="adapt-tag">adapté au remplaçant</i></span></div>' : '<div class="st"><b>' + (++n) + '</b><span>' + esc(s) + '</span></div>')).join('') + '</div>';
  }
  /* =====================================================================
   * V4.0 — PAS (pont Raccourcis ↔ Apple Santé), objectif dynamique, rythme idéal
   * ===================================================================== */
  const STEP_GOALS_DEF = { repos: 10000, muscu: 11000, marche: 22000, marche2: 15000 };
  const SHORTCUT_NAME = 'Ma sèche – Pas';
  function stepsState() { const s = state.steps = state.steps || {}; s.goals = Object.assign({}, STEP_GOALS_DEF, s.goals || {}); s.log = s.log || {}; return s; }
  function stepGoal(date) { const s = stepsState(); return s.fixed ? (s.fixedGoal || 10000) : (s.goals[dayTypeFor(date)] || 10000); }
  /* Pas « idéaux » à la minute t : linéaire entre réveil et coucher ; les jours de marche, une grosse part pendant le créneau de marche */
  function walkShare(type) { return type === 'marche' ? 0.6 : type === 'marche2' ? 0.4 : 0; }
  function idealSteps(goal, t, sch, type) {
    const W = sch.times.wake, B = sch.times.bed; if (t <= W) return 0; if (t >= B) return goal;
    const walk = sch.items.find(i => i.kind === 'walk'); const share = walk ? walkShare(type) : 0;
    let v = (1 - share) * goal * (t - W) / (B - W);
    if (share) v += share * goal * Math.min(1, Math.max(0, (t - walk.t) / ((walk.end || walk.t + 180) - walk.t)));
    return Math.round(v);
  }
  function kcalPerStep() { const kg = state.profile.weightKg || 60; const stepsKm = 1000 / (0.415 * (state.profile.heightCm || 160) / 100); return 0.5 * kg / stepsKm; }
 // net, ≈ 0,02 kcal/pas
  function stepsInfo(date) {
    const L = stepsState().log[date]; const goal = stepGoal(date);
    if (!L) return { goal, n: null };
    const { type, sch } = daySchedule(date);
    const at = L.at != null ? L.at : (date === todayISO() ? nowMin() : 24 * 60);
    const ideal = idealSteps(goal, at, sch, type);
    return { goal, n: L.n, km: L.km, at, src: L.src, ideal, diff: L.n - ideal, type };
  }
 // V5.5 (règle 9) : espace fine insécable dans les milliers
  function stepsCard(date) {
    const si = stepsInfo(date); const rec = dayRec(date);
    let h = '<div class="card stepcard"><div class="row"><div class="grow"><div class="st-title">Pas</div><div class="st-goal">objectif ' + fmtInt(si.goal) + '</div>';
    if (si.n == null) {
      h += '<div class="hero-k">0 <span class="muted" style="font-size:var(--t-17);font-weight:var(--w-600)">/ ' + fmtInt(si.goal) + '</span></div></div>' + syncChip(date) + '</div>' +
        '<div class="stbar"><i style="width:0%"></i></div><div class="small muted mt">Nouveau jour : compteur à 0. ' + (relayTopic() ? 'Tes pas arrivent tout seuls dès que ton automatisation tourne.' : 'Pas encore synchronisés aujourd\'hui.') + '</div>';
    } else {
      const pct = Math.min(100, si.n / si.goal * 100), ip = Math.min(100, si.ideal / si.goal * 100);
      const ahead = si.diff >= 0;
      h += '<div class="hero-k">' + fmtInt(si.n) + ' <span class="muted" style="font-size:var(--t-17);font-weight:var(--w-600)">/ ' + fmtInt(si.goal) + '</span></div></div>' + syncChip(date) + '</div>' +
        '<div class="stbar"><i style="width:' + pct + '%"></i><b style="left:' + ip + '%" title="rythme idéal"></b></div>' +
        '<div class="small mt"><b class="' + (ahead ? 'okc' : 'warnc') + '">' + (ahead ? '+' : '−') + fmtInt(Math.abs(si.diff)) + ' pas ' + (ahead ? 'd\'avance' : 'de retard') + '</b> sur ton rythme idéal (' + fmtInt(si.ideal) + ' à ' + hm(si.at) + ')' + (si.km ? ' · ' + fmtN(si.km, 1) + ' km' : '') + '</div>' +
        '<div class="small"><b>≈ ' + fmtInt(stepsKcal(si.n)) + ' kcal brûlées</b> <span class="muted">(nettes, en plus du repos)</span></div>' +
        '<div class="xs muted">' + (si.src === 'manuel' ? 'Saisie manuelle' : 'Apple Santé via Raccourcis') + ' · mis à jour à ' + hm(si.at) + '</div>';
      if (si.type === 'repos' && si.n > 16000 && !rec.stepsNoMarche) h += '<div class="alert-or mt"><span>🚶</span><div><b>Plus de 16 000 pas un jour de repos</b>Passer la journée en « Grosse marche » ? Tu gagnes les glucides d\'un jour de marche (' + dayTargets(state, 'marche').kcal + ' kcal).<div class="row mt"><button class="btn sm" data-a="dtype-date" data-date="' + date + '" data-t="marche">Passer en Grosse marche</button><button class="btn sm gray" data-a="steps-nomarche">Non merci</button></div></div></div>';
    }
    h += '<div class="row mt step-tools"><button class="link-btn" data-a="steps-hist">Historique</button><span class="grow"></span><button class="link-btn" data-a="steps-manual">' + ic('edit') + ' Saisir</button><button class="link-btn" data-a="steps-guide" aria-label="Réglages des pas">' + ic('gear') + '︎</button></div></div>';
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
    openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>👟 Mes pas du jour</h2>' + (msg ? '<div class="small muted">' + esc(msg) + '</div>' : '') +
      '<div class="grid2 mt"><label class="f"><span>Pas</span><input type="number" inputmode="numeric" id="st-n" value="' + (L.n || '') + '"></label><label class="f"><span>Distance (km)</span><input type="number" inputmode="decimal" step="0.1" id="st-km" value="' + (L.km || '') + '"></label></div>' +
      '<label class="f"><span>…ou colle la ligne du raccourci</span><input type="text" id="st-line" placeholder="MS-PAS;2026-11-30;15:42;6420;4,8"></label>' +
      '<button class="btn block" data-a="steps-save">Enregistrer</button><button class="btn gray block" data-a="close">Annuler</button>');
  }
  function openStepsGuide() {
    const g = stepsState().goals;
    openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>👟 Pas depuis Apple Santé</h2>' +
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
      '<div class="sec-title"><b>Objectifs de pas</b></div><div class="cell"><div class="grow"><div class="t">Le même objectif chaque jour</div><div class="s">pendant toute la sèche (conseillé)</div></div><button class="toggle ' + (stepsState().fixed ? 'on' : '') + '" data-a="steps-fixed" aria-label="Objectif fixe"></button></div>' +
      '<label class="f mt"><span>Objectif fixe (pas par jour)</span><input type="number" inputmode="numeric" id="sg-fixed" value="' + (stepsState().fixedGoal || 10000) + '"></label><div class="xs muted">Si tu coupes l\'objectif fixe, ces objectifs par type de jour reprennent :</div><div class="grid2">' + [['repos', 'Repos'], ['muscu', 'Muscu'], ['marche', 'Grosse marche'], ['marche2', 'Marche modérée']].map(t => '<label class="f"><span>' + TYPE_ICON[t[0]] + ' ' + t[1] + '</span><input type="number" inputmode="numeric" step="500" id="sg-' + t[0] + '" value="' + g[t[0]] + '"></label>').join('') + '</div>' +
      '<button class="btn block" data-a="steps-goals">Enregistrer</button>', 'stepsguide');
  }
  const REC = { watch: null, on: false, paused: false, pts: [], start: 0, pausedMs: 0, pauseAt: 0, me: null, acc: null, gaps: 0, hiddenAt: 0, lastSave: 0, sum: null, sumAt: 0, err: null };
  const REC_KEY = 'seche.rec';
  function tracks() { return state.tracks = state.tracks || []; }
  function fmtDur(sec) { if (sec == null) return '—'; sec = Math.round(sec); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return h ? h + ' h ' + String(m).padStart(2, '0') : m + ':' + String(s).padStart(2, '0'); }
  function fmtPace(spk) { if (!spk || !isFinite(spk)) return '—'; const m = Math.floor(spk / 60), s = Math.round(spk % 60); return (s === 60 ? (m + 1) + ':00' : m + ':' + String(s).padStart(2, '0')) + ' /km'; }
  function fmtKm(m) { return fmtN((m || 0) / 1000, (m || 0) < 10000 ? 2 : 1) + ' km'; }
  function recElapsed() { if (!REC.start) return 0; const now = Date.now(); return Math.max(0, (now - REC.start - REC.pausedMs - (REC.paused ? now - REC.pauseAt : 0) - (REC.autoMs || 0) - (REC.ap && REC.ap.paused && REC.autoAt ? now - REC.autoAt : 0)) / 1000); }
 // V5.5 (M-03) : sans les pauses auto
  function recPersist(force) {
    const now = Date.now(); if (!force && now - REC.lastSave < 15000) return; REC.lastSave = now;
    try { localStorage.setItem(REC_KEY, JSON.stringify({ start: REC.start, pausedMs: REC.pausedMs, gaps: REC.gaps, pts: REC.pts })); } catch (e) { /* plein */ }
  }
  function recStart() {
    if (!navigator.geolocation) { toast('GPS indisponible sur cet appareil.'); return; }
    if (REC.on) { openOverlay({ type: 'map', mode: 'rec' }); return; }
    const guide = REC.guide; Object.assign(REC, { on: true, paused: false, pts: [], start: Date.now(), pausedMs: 0, gaps: 0, err: null, me: null, sum: null, hiddenAt: 0, guide: guide || null,
      ap: null, autoMs: 0, autoAt: 0, fix: [], gapsList: [], nextAnn: walkSet().voiceEvery || 0, lastAnnT: 0, gIdx: 0, g: null, offRoute: false }); // V5.5 (M-02 à M-05, M-13)
    Speak.unlock();
    REC.watch = navigator.geolocation.watchPosition(recPos, recErr, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
    KeepAwake.on().then(() => mapPanel());
    recPersist(true);
    openOverlay({ type: 'map', mode: 'rec' });
  }
  function recPos(p) {
    const c = p.coords; REC.me = { lat: c.latitude, lon: c.longitude, acc: c.accuracy }; REC.acc = c.accuracy; REC.err = null;
    if (REC.on && !REC.paused) {
      const pt = [c.latitude, c.longitude, c.altitude != null ? c.altitude : null, p.timestamp || Date.now(), c.accuracy != null ? Math.round(c.accuracy) : null];
      // V5.5 (M-03) : pause auto — vitesse du GPS, sinon déplacement sur au moins 10 s
      REC.fix = (REC.fix || []).filter(f => pt[3] - f[3] < 20000); REC.fix.push(pt);
      const v = c.speed != null && c.speed >= 0 ? c.speed : (REC.fix.length > 1 ? Walk.speedAt(Walk.smooth(REC.fix), REC.fix.length - 1) : 1);
      const was = !!(REC.ap && REC.ap.paused); REC.ap = Walk.pauseStep(REC.ap, v, pt[3]);
      if (!was && REC.ap.paused) { REC.autoAt = REC.ap.pausedAt; Beep.play(1); }
      if (was && !REC.ap.paused) { REC.autoMs = (REC.autoMs || 0) + Math.max(0, pt[3] - REC.autoAt); REC.autoAt = 0; }
      const last = REC.pts[REC.pts.length - 1];
      // V5.5 (M-02) : précision > 25 m ou vitesse > 3 m/s → point écarté
      if (!REC.ap.paused && Walk.accept(last, pt)) {
        if (last && (pt[3] - last[3]) / 1000 > Walk.GAP_S && Track.dist(last, pt) > Walk.GAP_M) REC.gapsList.push({ i: REC.pts.length, dist: Track.dist(last, pt) }); // M-05
        REC.pts.push(pt); recPersist();
        if (!REC.sum || pt[3] - REC.sumAt > 4000) { REC.sum = REC.pts.length > 1 ? Walk.summary(REC.pts, state.profile.weightKg || 60).s : null; REC.sumAt = pt[3]; recAnnounce(); }
      }
    }
    if (REC.on && REC.guide && REC.me) recGuide();
    mapLive(); pocketUpdate();
  }
  /* V5.5 (M-04) : annonce vocale tous les 500 m ou tous les km */
  function recAnnounce() {
    const every = walkSet().voiceEvery || 0; if (!every || !REC.sum) return;
    if (REC.sum.dist >= REC.nextAnn) { const el = recElapsed(); const split = el - (REC.lastAnnT || 0); Speak.say(Walk.announce(REC.nextAnn, el, split, every)); REC.lastAnnT = el; while (REC.nextAnn <= REC.sum.dist) REC.nextAnn += every; }
  }
  /* V5.5 (M-13) : suivre une boucle — flèche, distance restante, alerte vocale à plus de 40 m du tracé */
  function recGuide() {
    const g = Walk.guide(REC.guide, [REC.me.lat, REC.me.lon], REC.gIdx); if (!g) return; REC.g = g; REC.gIdx = g.idx;
    if (g.off > 40 && !REC.offRoute) { REC.offRoute = true; Beep.play(2); Speak.say('Attention, tu t\'écartes du parcours.'); }
    else if (REC.offRoute && g.off < 25) { REC.offRoute = false; Speak.say('De retour sur le parcours.'); }
  }
  function recErr(e) { REC.err = e && e.code === 1 ? 'Accès à la position refusé : Réglages iPhone → Confidentialité → Service de localisation → Safari / Sites web → « Lorsque l\'app est active ».' : 'Signal GPS faible : reste à découvert quelques secondes.'; mapPanel(); }
  function recStopWatch() { if (REC.watch != null && navigator.geolocation) navigator.geolocation.clearWatch(REC.watch); REC.watch = null; }
  async function recFinish() {
    const pts = REC.pts.slice(); recStopWatch(); REC.on = false; KeepAwake.off(); pocketOff();
    try { localStorage.removeItem(REC_KEY); } catch (e) { }
    if (pts.length < 2) { REC.pts = []; closeOverlay(); toast('Trace trop courte : rien n\'a été enregistré.'); return; }
    const meta = await saveTrack(pts, null, 'gps', { gaps: REC.gaps });
    REC.pts = []; REC.guide = null; openOverlay({ type: 'map', mode: 'track', id: meta.id });
    toast('Trajet enregistré ✓ ' + fmtKm(meta.dist));
  }
  function recCancel() { recStopWatch(); pocketOff(); REC.on = false; REC.pts = []; REC.guide = null; KeepAwake.off(); try { localStorage.removeItem(REC_KEY); } catch (e) { } closeOverlay(); toast('Enregistrement supprimé'); }
  function recPending() { try { const r = JSON.parse(localStorage.getItem(REC_KEY) || 'null'); return r && Array.isArray(r.pts) && !REC.on ? r : null; } catch (e) { return null; } }
  function recBanner() {
    if (REC.on) return '<div class="banner info"><span style="font-size:var(--t-20)">🔴</span><div class="grow"><b>Enregistrement GPS en cours</b><span class="small">' + fmtKm(REC.sum ? REC.sum.dist : 0) + ' · garde l\'écran allumé</span></div><button class="btn sm" data-a="rec-open">Voir</button></div>';
    const p = recPending(); if (!p) return '';
    return '<div class="banner warn"><span style="font-size:var(--t-20)">⚠️</span><div class="grow"><b>Enregistrement interrompu</b><span class="small">' + p.pts.length + ' points (app fermée ou rechargée)</span></div><button class="btn sm" data-a="rec-recover">Garder</button><button class="btn sm gray" data-a="rec-drop">Suppr.</button></div>';
  }
  function trackName(start, dist) {
    const d = new Date(start || Date.now()); const hr = d.getHours();
    const moment = hr < 11 ? 'du matin' : hr < 14 ? 'du midi' : hr < 18 ? 'de l\'après-midi' : 'du soir';
    return (dist >= 12000 ? 'Grosse marche ' : 'Marche ') + moment;
  }
  async function saveTrack(rawPts, name, src, extra) {
    const kg = state.profile.weightKg || 60;
    const base = src === 'gps' ? Walk.summary(rawPts, kg).pts : rawPts; // V5.5 (M-02) : points aberrants retirés + moyenne glissante sur 5 points
    const pts = Track.round(Track.simplify(base, src === 'gps' ? 2 : 1.5));
    const s = Track.summary(pts, kg);
    if (pts.length > 1 && pts[0][3]) { const mv = Walk.moving(pts); if (src === 'gps') { s.moving = Math.round(mv.moving); s.autoPause = Math.round(mv.paused); if (s.moving && s.dist > 50) s.pace = s.moving / (s.dist / 1000); } }
    const gl = Walk.gaps(pts); s.gapList = gl.map(g => ({ i: g.i, dist: Math.round(g.dist) })); s.gapDist = Math.round(gl.reduce((a, g) => a + g.dist, 0));
    s.best1k = Walk.bestOver(pts, 1000); s.best5k = s.dist >= 5000 ? Walk.bestOver(pts, 5000) : null;
    const start = s.start || Date.now();
    const step = Math.max(1, Math.ceil(pts.length / 80)); const th = [];
    for (let i = 0; i < pts.length; i += step) th.push([Math.round(pts[i][0] * 1e5) / 1e5, Math.round(pts[i][1] * 1e5) / 1e5]);
    th.push([Math.round(pts[pts.length - 1][0] * 1e5) / 1e5, Math.round(pts[pts.length - 1][1] * 1e5) / 1e5]);
    const meta = Object.assign({ id: 't' + Date.now().toString(36), name: name || trackName(start, s.dist), date: fmtISO(new Date(start)), src, created: new Date().toISOString(), th, timed: !!s.start }, s, extra || {});
    meta.newRec = Walk.newRecords(meta, tracks().filter(t => t.timed)); meta.recSeen = !meta.newRec.length; // M-06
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
    const file = new File([Track.toGPX(m.name, Walk.stripZone(pts, walkSet().zone))], name, { type: 'application/gpx+xml' }); // V5.5 (M-12) : zone privée retirée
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
  function thumbOf(t) { return t.th && t.th.length > 1 ? Track.thumbSVG(t.th.map(p => [p[0], p[1], null, null]), 64, 52) : '<span style="font-size:var(--t-20)">🚶</span>'; }
  function viewActivity() {
    const S = actStats(); const T = tracks();
    let h = recBanner();
    h += '<div class="statsb"><div class="kicker" style="color:var(--lime)">7 derniers jours</div><div class="row" style="align-items:flex-end"><div class="grow"><div class="hero-k" style="color:#fff">' + fmtKm(S.week) + '</div><div class="small" style="color:rgba(255,255,255,.65)">' + S.weekN + ' trajet' + (S.weekN > 1 ? 's' : '') + ' · ≈ ' + fmtInt(S.kcalWeek) + ' kcal nettes</div></div></div>' +
      '<div class="act3"><div><b>' + fmtKm(S.month) + '</b><span>ce mois (' + S.monthN + ')</span></div><div><b>' + fmtKm(S.total) + '</b><span>au total (' + S.n + ')</span></div><div><b>' + (S.best ? fmtPace(S.best.pace).replace(' /km', '') : '—') + '</b><span>meilleure allure</span></div></div></div>';
    h += '<div class="row"><button class="btn orange grow" data-a="rec-start">' + ic('rec') + ' Enregistrer</button><label class="btn gray grow" style="position:relative">⇪ Importer .gpx<input type="file" data-c="gpx" style="position:absolute;inset:0;opacity:0"></label></div>';
    h += '<button class="btn block" data-a="loop-open">' + ic('refresh') + ' Générer une boucle de marche</button>';
    h += walkGoalsCard(); // V5.5 (M-09)
    h += '<div class="group">' +
      '<button class="cell tap" data-a="walk-records">' + ic('medal') + '<div class="grow"><div class="t">Mes records</div><div class="s">1 km, 5 km, plus longue, dénivelé, pas, série</div></div>' + ic('chevR') + '</button>' +
      '<button class="cell tap" data-a="walk-segments">' + ic('route') + '<div class="grow"><div class="t">Mes tronçons</div><div class="s">les trajets refaits, tes temps comparés</div></div>' + ic('chevR') + '</button>' +
      (T.length ? '<button class="cell tap" data-a="map-all">' + ic('map') + '<div class="grow"><div class="t">Carte de chaleur</div><div class="s">tous tes trajets, les rues souvent faites ressortent</div></div>' + ic('chevR') + '</button>' : '') +
      '<button class="cell tap" data-a="zone-open">' + ic('lock') + '<div class="grow"><div class="t">Zone privée autour du kot</div><div class="s">' + (walkSet().zone.on ? walkSet().zone.r + ' m · retirée des .gpx et des images' : 'désactivée') + '</div></div>' + ic('chevR') + '</button></div>';
    h += '<button class="card slim-row" style="width:100%;text-align:left;font:inherit;color:inherit" data-a="steps-hist"><span style="font-size:var(--t-20)">👟</span><div class="grow"><div class="t">Historique des pas</div><div class="s">7 et 30 jours, moyenne, km, kcal, objectifs atteints</div></div><span class="arrow-btn">↗</span></button>';
    h += '<details class="more card"><summary>GPS écran verrouillé : comment avoir tes vraies grosses marches</summary><div class="small" style="line-height:1.5">iOS met l\'app en pause dès que l\'écran se verrouille : l\'enregistrement direct ici marche <b>écran allumé</b> (l\'app le garde allumé). Pour 15–20 km poche, enregistre avec <b>Forme</b> (Apple Watch), <b>Strava</b>, <b>Komoot</b> ou <b>WorkOutDoors</b>, puis exporte le <b>.gpx</b> (Strava : ⋯ → Exporter GPX ; Komoot : ⋯ → Télécharger GPX ; Forme : via une app comme « HealthFit » ou « RunGap ») → « Enregistrer dans Fichiers » → ici <b>Importer .gpx</b>.</div></details>';
    if (!T.length) return h + '<div class="card center"><div style="font-size:var(--t-34)">🗺️</div><b>Aucun trajet pour l\'instant</b><div class="small muted">Enregistre une marche ou importe un fichier .gpx.</div></div>';
    let cur = '';
    T.forEach(t => {
      const mo = t.date.slice(0, 7);
      if (mo !== cur) { cur = mo; const md = parseDate(t.date + ''); h += '<div class="sec-title"><b>' + md.toLocaleDateString('fr-BE', { month: 'long', year: 'numeric' }) + '</b><span>' + fmtKm(T.filter(x => x.date.slice(0, 7) === mo).reduce((s, x) => s + x.dist, 0)) + '</span></div>'; }
      h += '<button class="card trk" data-a="trk-open" data-id="' + t.id + '"><span class="tth">' + thumbOf(t) + '</span><div class="grow" style="text-align:left"><div class="t">' + esc(t.name) + (t.newRec && t.newRec.length ? ' ' + ic('medal') : '') + '</div><div class="s">' + esc(fmtDayDate(t.date)) + (t.start ? ' · ' + new Date(t.start).toLocaleTimeString('fr-BE', { hour: '2-digit', minute: '2-digit' }) : '') + ' · ' + (t.src === 'gpx' ? 'GPX' : 'GPS') + ' · déjà pris en compte par le coach</div>' +
        '<div class="trk-k"><b>' + fmtKm(t.dist) + '</b><span>' + fmtDur(t.moving || t.total) + '</span><span>' + fmtPace(t.pace) + '</span>' + (t.gain != null ? '<span>↗ ' + t.gain + ' m</span>' : '') + '</div></div><span class="arrow-btn">↗</span></button>';
    });
    return h;
  }
  /* V4.2 : fenêtre de navigation en 3 zones qui ne se chevauchent jamais :
   * barre du haut (gros bouton Quitter / Terminer) · carte · panneau d'infos en bas */
  function mapOverlayHTML(ov) {
    const rec = ov && ov.mode === 'rec';
    return '<div class="full mapfull nav42">' +
      '<div class="nav-bar">' + (rec ? '<button class="nav-quit stop" data-a="rec-finish">' + ic('stop') + ' Terminer</button><button class="nav-min" data-a="ov-close" aria-label="Réduire (l\'enregistrement continue)">' + ic('chevD') + '</button>'
        : '<button class="nav-quit" data-a="ov-close">' + ic('x') + ' Quitter</button>') +
      '<div class="map-ttl" id="map-ttl"></div></div>' +
      '<div class="nav-map"><div class="map-wrap" id="map-wrap"></div>' +
      '<div class="map-zoom"><button data-a="map-center" aria-label="Recentrer">' + ic('target') + '</button><button data-a="map-zoom" data-d="1" aria-label="Zoomer">' + ic('plus') + '</button><button data-a="map-zoom" data-d="-1" aria-label="Dézoomer">' + ic('minus') + '</button></div></div>' +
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
    if (ov.mode === 'loop') { MAP.onClick = (lat, lon) => { const L = loopState(); const had = L.res.length > 0; if (L.pick === 'via') { L.via = [lat, lon]; L.pick = 'start'; } else L.start = [lat, lon]; L.res = []; L.msg = ''; loopDraw(false); mapPanel(); if (had) runLoops(); /* M-11 : mise à jour en direct quand tu déplaces un point */ }; loopDraw(true); }
    if (ov.mode === 'rec') { MAP.follow = true; mapLive(); }
    else if (ov.mode === 'track') {
      const m = tracks().find(t => t.id === ov.id); const pts = await TrackDB.get(ov.id);
      if (!MAP || !m) return;
      ov._pts = pts || [];
      MAP.lines = gapLines(ov._pts, m.gapList || Walk.gaps(ov._pts), '#f26419', 5, 1); // V5.5 (M-05)
      if (m.newRec && m.newRec.length && !m.recSeen) setTimeout(() => { m.recSeen = true; save(); }, 50); // M-06 : la médaille ne s'affiche qu'une fois
      if (ov._pts.length) MAP.markers = [{ lat: ov._pts[0][0], lon: ov._pts[0][1], color: '#2f8a3a', r: 8 }, { lat: ov._pts[ov._pts.length - 1][0], lon: ov._pts[ov._pts.length - 1][1], color: '#141414', r: 8 }];
      setTimeout(() => { if (MAP) MAP.fit(m.bbox, 40); }, 30);
    } else if (ov.mode === 'all') {
      const lines = []; let bb = null;
      for (const t of tracks()) { const pts = await TrackDB.get(t.id); if (!pts) continue; lines.push({ pts, color: '#f26419', width: 6, alpha: 0.28, halo: 'rgba(0,0,0,0)' }); /* V5.5 (M-08) : carte de chaleur, les rues souvent faites ressortent */ if (t.bbox) bb = bb ? [Math.min(bb[0], t.bbox[0]), Math.min(bb[1], t.bbox[1]), Math.max(bb[2], t.bbox[2]), Math.max(bb[3], t.bbox[3])] : t.bbox.slice(); }
      if (!MAP) return; MAP.lines = lines; setTimeout(() => { if (MAP) MAP.fit(bb, 40); }, 30);
    }
    mapPanel(); MAP.draw();
  }
  /* =====================================================================
   * V5.5 — MARCHE (M-01 à M-17) : réglages, mode poche, records, tronçons, zone privée, image, prévenir, hors ligne
   * ===================================================================== */
  function walkSet() { const w = state.walk = state.walk || {}; w.zone = Object.assign({ on: false, lat: null, lon: null, r: 300 }, w.zone || {}); w.goals = Object.assign({ weekKm: 20, monthKm: 80 }, w.goals || {}); if (w.voiceEvery == null) w.voiceEvery = 1000; return w; }
  function fmtSec(sec) { if (sec == null) return '—'; sec = Math.round(sec); const m = Math.floor(sec / 60), r = sec % 60; return m + ':' + String(r).padStart(2, '0'); }
  /* M-01 : mode poche — écran noir, 3 grands chiffres gris, touches bloquées, appui long de 2 s pour sortir */
  function pocketOn() {
    if (!REC.on) return; if (document.getElementById('pocket')) return;
    const d = document.createElement('div'); d.id = 'pocket'; d.className = 'pocket'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Mode poche : appui long de 2 secondes pour sortir');
    d.innerHTML = '<div class="pk-box"><b id="pk-t">0:00</b><span>temps</span><b id="pk-d">0,00</b><span>km</span><b id="pk-p">—</b><span>min/km</span></div><div class="pk-ring"><i id="pk-ring"></i></div><div class="pk-hint">Appui long 2 s pour sortir</div>';
    let timer = null, t0 = 0, raf = null;
    const stop = e => { if (e) { e.preventDefault(); e.stopPropagation(); } clearTimeout(timer); timer = null; cancelAnimationFrame(raf); const r = document.getElementById('pk-ring'); if (r) r.style.width = '0%'; };
    const start = e => { e.preventDefault(); e.stopPropagation(); if (timer) return; t0 = Date.now(); timer = setTimeout(pocketOff, 2000);
      const step = () => { const r = document.getElementById('pk-ring'); if (r) r.style.width = Math.min(100, (Date.now() - t0) / 20) + '%'; if (timer) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); };
    d.addEventListener('touchstart', start, { passive: false }); d.addEventListener('touchend', stop, { passive: false }); d.addEventListener('touchcancel', stop, { passive: false });
    d.addEventListener('touchmove', e => { e.preventDefault(); e.stopPropagation(); }, { passive: false });
    d.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') start(e); }); d.addEventListener('pointerup', e => { if (e.pointerType !== 'touch') stop(e); });
    d.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); }, true);
    document.body.appendChild(d); REC.pocket = true; KeepAwake.on(); pocketUpdate();
  }
  function pocketOff() { const d = document.getElementById('pocket'); if (d) d.remove(); REC.pocket = false; }
  function pocketUpdate() {
    if (!REC.pocket) return; const el = recElapsed(); const dist = REC.sum ? REC.sum.dist : 0;
    const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
    set('pk-t', fmtDur(el)); set('pk-d', fmtN(dist / 1000, 2)); set('pk-p', dist > 50 ? fmtPace(el / (dist / 1000)).replace(' /km', '') : '—');
    const b = document.querySelector('#pocket .pk-box'); if (b) b.classList.toggle('paused', !!(REC.paused || (REC.ap && REC.ap.paused)));
  }
  /* M-05 : tracé coupé aux trous GPS (pointillés gris entre les morceaux) */
  function gapLines(pts, gaps, color, width, alpha) {
    const idx = (gaps || []).map(g => g.i).filter(i => i > 0 && i < pts.length).sort((a, b) => a - b); const out = []; let a = 0;
    idx.forEach(i => { out.push({ pts: pts.slice(a, i), color, width, alpha }); out.push({ pts: [pts[i - 1], pts[i]], color: '#8e8e93', width: Math.max(3, width - 2), dash: '6 8', halo: 'rgba(255,255,255,.6)' }); a = i; });
    out.push({ pts: pts.slice(a), color, width, alpha }); return out.filter(l => l.pts.length > 1);
  }
  /* M-09 : objectifs de la semaine et du mois, série de semaines (jamais de rouge) */
  function walkKmByWeek() { const by = {}; tracks().forEach(t => { const w = weekMonday(t.date); by[w] = (by[w] || 0) + (t.dist || 0) / 1000; }); return by; }
  function walkGoalsCard() {
    const W = walkSet(); const by = walkKmByWeek(); const wk = weekMonday(todayISO()); const kmW = by[wk] || 0;
    const mo = todayISO().slice(0, 7); const kmM = tracks().filter(t => t.date.slice(0, 7) === mo).reduce((a, t) => a + (t.dist || 0) / 1000, 0);
    const streak = Walk.streakWeeks(by, W.goals.weekKm, wk);
    const days = []; for (let i = 0; i < 7; i++) { const d = addDays(wk, i); if (d > todayISO()) break; const L = stepsState().log[d]; if (L) days.push(L.n); }
    const avg = days.length ? Math.round(days.reduce((a, b) => a + b, 0) / days.length) : null;
    const bar = (v, g) => '<div class="track wk-track"><i style="width:' + Math.min(100, v / g * 100) + '%"></i></div>';
    return '<div class="card walk-goals"><div class="row"><span class="grow t">Cette semaine</span><span class="num">' + fmtN(kmW, 1) + ' / ' + W.goals.weekKm + ' km</span></div>' + bar(kmW, W.goals.weekKm) +
      '<div class="row mt"><span class="grow t">Défi du mois</span><span class="num">' + fmtN(kmM, 1) + ' / ' + W.goals.monthKm + ' km</span></div>' + bar(kmM, W.goals.monthKm) +
      '<div class="row mt"><span class="grow t">Pas cette semaine</span><span class="num">' + (avg != null ? fmtInt(avg) + ' / jour' : '—') + '</span></div>' +
      '<div class="small mt">' + (streak ? ic('medal') + ' ' + streak + ' semaine' + (streak > 1 ? 's' : '') + ' de suite à l\'objectif' : 'Chaque semaine à ' + W.goals.weekKm + ' km allonge ta série.') + ' <button class="link-btn" data-a="walk-goals">Objectifs</button></div></div>';
  }
  /* M-06 : records */
  function walkRecords() {
    const by = walkKmByWeek(); const steps = {}; Object.keys(stepsState().log).forEach(d => { steps[d] = stepsState().log[d].n; });
    let best = 0, cur = 0; Object.keys(by).sort().forEach((w, i, arr) => { if (by[w] >= walkSet().goals.weekKm && (!i || addDays(arr[i - 1], 7) === w || cur === 0)) { cur = (i && addDays(arr[i - 1], 7) === w) ? cur + 1 : 1; } else cur = by[w] >= walkSet().goals.weekKm ? 1 : 0; best = Math.max(best, cur); });
    return Walk.records(tracks().filter(t => t.src === 'gps' || t.timed), steps, best);
  }
  function openWalkRecords() {
    const R = walkRecords(); const row = (n, v, sub) => '<div class="cell"><div class="grow"><div class="t">' + n + '</div>' + (sub ? '<div class="s">' + esc(sub) + '</div>' : '') + '</div><b class="num">' + v + '</b></div>';
    openSheet('<button class="icon-btn sheet-close" data-a="close" aria-label="Fermer">' + ic('x') + '</button><h2>' + ic('medal') + ' Mes records</h2><div class="small muted">Contre toi-même seulement. Les morceaux sans GPS ne comptent pas.</div><div class="group mt">' +
      row('Meilleur kilomètre', R.best1k ? fmtSec(R.best1k.v) : '—', R.best1k && R.best1k.date ? fmtDayDate(R.best1k.date) : '') +
      row('Meilleurs 5 km', R.best5k ? fmtDur(R.best5k.v) : '—', R.best5k && R.best5k.date ? fmtDayDate(R.best5k.date) : '') +
      row('Plus longue marche', R.longest ? fmtKm(R.longest.v) : '—', R.longest && R.longest.date ? fmtDayDate(R.longest.date) : '') +
      row('Plus de dénivelé', R.gain ? '↗ ' + R.gain.v + ' m' : '—', R.gain && R.gain.date ? fmtDayDate(R.gain.date) : '') +
      row('Plus de pas en un jour', R.steps ? fmtInt(R.steps.v) : '—', R.steps ? fmtDayDate(R.steps.date) : '') +
      row('Plus longue série', R.streak ? R.streak.v + ' sem.' : '—', 'semaines de suite à ' + walkSet().goals.weekKm + ' km') + '</div>');
  }
  /* M-07 : mes tronçons (parcours répétés) */
  async function openSegments() {
    openSheet('<h2>Mes tronçons</h2><div class="small muted">Je cherche les morceaux de 1 km que tu as faits plusieurs fois…</div>', 'segments');
    const list = []; for (const t of tracks().slice(0, 60)) { if (!t.timed) continue; const pts = await TrackDB.get(t.id); if (pts && pts.length > 1) list.push({ id: t.id, date: t.date, pts }); }
    const segs = Walk.segments(list).slice(0, 12);
    let h = '<button class="icon-btn sheet-close" data-a="close" aria-label="Fermer">' + ic('x') + '</button><h2>Mes tronçons</h2><div class="small muted">Les mêmes morceaux d\'1 km, refaits plusieurs fois. Comparé à toi seulement.</div>';
    if (!segs.length) h += '<div class="card center mt"><b>Pas encore de tronçon répété</b><div class="small">Refais un même trajet : il apparaîtra ici avec tes temps.</div></div>';
    else h += '<div class="group mt">' + segs.map((g, i) => { const d = g.last - g.best; return '<div class="cell"><div class="grow"><div class="t">Tronçon ' + (i + 1) + ' · ' + fmtKm(g.dist) + '</div><div class="s">' + g.runs.length + ' passages · dernier ' + fmtSec(g.last) + (d > 0.5 ? ' (+' + fmtSec(d) + ')' : ' · ton meilleur') + '</div></div><b class="num">' + fmtSec(g.best) + '</b></div>'; }).join('') + '</div>';
    if (state.ui._sheet === 'segments') openSheet(h, 'segments');
  }
  /* M-12 : zone privée autour du kot */
  function openZone() {
    const z = walkSet().zone;
    openSheet('<button class="icon-btn sheet-close" data-a="close" aria-label="Fermer">' + ic('x') + '</button><h2>' + ic('lock') + ' Zone privée</h2><div class="small muted">Un cercle autour de ton kot : ces points sont retirés des .gpx exportés et des images partagées. Ils restent dans l\'app.</div>' +
      '<div class="cell mt"><div class="grow"><div class="t">Activer la zone privée</div><div class="s">' + (z.lat != null ? 'centre réglé' : 'centre pas encore réglé') + '</div></div><button class="toggle ' + (z.on ? 'on' : '') + '" data-a="zone-toggle" aria-label="Activer la zone privée"></button></div>' +
      '<div class="sec-title"><b>Rayon</b></div><div class="seg">' + [200, 300, 500, 800].map(r => '<button class="' + (z.r === r ? 'on' : '') + '" data-a="zone-r" data-v="' + r + '">' + r + ' m</button>').join('') + '</div>' +
      '<button class="btn block mt" data-a="zone-here">' + ic('pin') + ' Je suis au kot : utiliser ma position</button>' +
      '<div class="xs muted mt">La position du centre reste sur ton iPhone. Rien n\'est envoyé.</div>', 'zone');
  }
  /* M-10 : image à partager (carte + distance + temps + dénivelé), zone privée retirée */
  async function trackImage(id) {
    const m = tracks().find(t => t.id === id); const raw = await TrackDB.get(id); if (!m || !raw) return;
    const pts = Walk.stripZone(raw, walkSet().zone); const W = 1080, H = 1350; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#101213'; x.fillRect(0, 0, W, H);
    if (pts.length > 1) {
      const la = pts.map(p => p[0]), lo = pts.map(p => p[1]); const k = Math.cos((Math.min(...la) + Math.max(...la)) / 2 * Math.PI / 180);
      const w = (Math.max(...lo) - Math.min(...lo)) * k || 1e-6, h = Math.max(...la) - Math.min(...la) || 1e-6; const sc = Math.min(880 / w, 820 / h);
      const ox = (W - w * sc) / 2, oy = 120 + (820 - h * sc) / 2; const P = p => [ox + (p[1] - Math.min(...lo)) * k * sc, oy + (Math.max(...la) - p[0]) * sc];
      x.lineJoin = x.lineCap = 'round'; x.strokeStyle = '#f26419'; x.lineWidth = 12; x.beginPath(); pts.forEach((p, i) => { const q = P(p); if (i && Track.dist(pts[i - 1], p) < 200) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.stroke();
    }
    x.fillStyle = '#ffffff'; x.font = '600 44px -apple-system, system-ui, sans-serif'; x.fillText(m.name, 90, 90);
    x.fillStyle = 'rgba(255,255,255,.6)'; x.font = '400 32px -apple-system, system-ui, sans-serif'; x.fillText(fmtDayDate(m.date), 90, 1300);
    [[fmtKm(m.dist), 'distance'], [fmtDur(m.moving || m.total), 'temps'], [m.gain != null ? m.gain + ' m' : '—', 'dénivelé +']].forEach((v, i) => {
      const cx = 90 + i * 320; x.fillStyle = '#ffffff'; x.font = '600 64px -apple-system, system-ui, sans-serif'; x.fillText(v[0], cx, 1090); x.fillStyle = 'rgba(255,255,255,.6)'; x.font = '400 30px -apple-system, system-ui, sans-serif'; x.fillText(v[1], cx, 1140);
    });
    const blob = await new Promise(r => c.toBlob(r, 'image/png')); const name = 'marche-' + m.date + '.png'; const file = new File([blob], name, { type: 'image/png' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: m.name }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }
  /* M-15 : prévenir quelqu'un (position, boucle, heure de retour) — c'est toi qui choisis à qui l'envoyer */
  async function walkWarn(distM, sec, pos) {
    const ret = new Date(Date.now() + (sec || 0) * 1000).toLocaleTimeString('fr-BE', { hour: '2-digit', minute: '2-digit' });
    const txt = 'Je pars marcher' + (distM ? ' : une boucle de ' + fmtN(distM / 1000, 1) + ' km' : '') + (sec ? ', retour prévu vers ' + ret : '') + '.' + (pos ? ' Je pars d\'ici : https://maps.apple.com/?ll=' + pos[0].toFixed(5) + ',' + pos[1].toFixed(5) : '') + ' Si tu veux me suivre en direct, je partage ma position dans Localiser.';
    try { if (navigator.share) { await navigator.share({ text: txt }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(txt); toast('Message copié : colle-le dans Messages'); } catch (e) { openSheet('<h2>Message à envoyer</h2><div class="small">' + esc(txt) + '</div>'); }
  }
  /* M-14 : tuiles de carte le long de la boucle seulement (zooms 15 et 16), mises en cache par le service worker */
  async function loopOffline() {
    const L = loopState(); const o = L.res[L.sel]; if (!o) return; if (!navigator.onLine) { toast('Pas de connexion : impossible de télécharger la carte'); return; }
    const list = Walk.tilesAlong(o.pts, [15, 16], 300); let n = 0; L.msg = 'Carte hors ligne : 0 / ' + list.length; mapPanel();
    for (let i = 0; i < list.length; i += 4) {
      await Promise.all(list.slice(i, i + 4).map(t => fetch('https://tile.openstreetmap.org/' + t + '.png', { mode: 'cors', credentials: 'omit' }).then(() => { n++; }).catch(() => {})));
      L.msg = 'Carte hors ligne : ' + n + ' / ' + list.length; mapPanel();
    }
    o.offline = true; L.msg = 'Carte de la boucle disponible hors ligne (' + n + ' tuiles, le long du tracé seulement).'; mapPanel();
  }
  function mapLive() {
    const ov = state.ui._overlay; if (!MAP || !ov || ov.type !== 'map' || ov.mode !== 'rec') return;
    MAP.lines = (REC.guide && REC.guide.length > 1 ? [{ pts: REC.guide, color: '#0a84ff', width: 6, alpha: 0.75 }] : []).concat(gapLines(REC.pts, REC.gapsList, '#f26419', 6, 1)); // V5.5 (M-05) : trous GPS en pointillés
    MAP.markers = REC.pts.length ? [{ lat: REC.pts[0][0], lon: REC.pts[0][1], color: '#2f8a3a', r: 7 }] : [];
    MAP.me = REC.me;
    if (MAP.follow && REC.me) MAP.setView(REC.me.lat, REC.me.lon, Math.max(MAP.zoom, 15)); else MAP.draw();
    const now = Date.now(); if (!REC.sum || now - REC.sumAt > 4000) { REC.sum = REC.pts.length > 1 ? Walk.summary(REC.pts, state.profile.weightKg || 60).s : null; REC.sumAt = now; }
    mapPanel();
  }
  function mapPanel() {
    const ov = state.ui._overlay; const P = $('#map-panel'), T = $('#map-ttl'); if (!P || !ov || ov.type !== 'map') return;
    if (ov.mode === 'rec') {
      const s = REC.sum; const el = recElapsed(); const dist = s ? s.dist : 0;
      const pace = dist > 50 ? el / (dist / 1000) : null;
      const auto = REC.ap && REC.ap.paused; const g = REC.guide ? REC.g : null; const W = walkSet();
      T.innerHTML = '<b>' + (REC.paused ? '⏸ En pause' : auto ? '⏸ en pause' : '🔴 Enregistrement') + '</b><span>' + (KeepAwake.mode ? '● écran maintenu allumé' : 'ne verrouille pas l\'écran') + (REC.acc ? ' · GPS ±' + Math.round(REC.acc) + ' m' : '') + '</span>';
      P.innerHTML = (REC.err ? '<div class="alert-or"><span>📡</span><div>' + esc(REC.err) + '</div></div>' : '') +
        (auto && !REC.paused ? '<div class="autopause">' + ic('pause') + ' <b>⏸ en pause</b> · tu es arrêté, le temps ne compte plus. Ça repart dès que tu marches.</div>' : '') +
        (g ? '<div class="guide-row' + (REC.offRoute ? ' off' : '') + '"><span class="guide-arrow" style="transform:rotate(' + Math.round(g.bearing) + 'deg)">' + ic('up') + '</span><div class="grow"><b>' + fmtKm(g.remaining) + ' restants</b><div class="small">' + (REC.offRoute ? 'Tu es à ' + Math.round(g.off) + ' m du parcours : rejoins la ligne bleue.' : 'Sur le parcours · la flèche pointe vers le nord en haut de la carte.') + '</div></div></div>' : '') +
        (!REC.me && !REC.err ? '<div class="small muted center">Recherche du signal GPS…</div>' : '') +
        '<div class="live4"><div><b id="rec-time">' + fmtDur(el) + '</b><span>durée</span></div><div><b>' + fmtKm(dist) + '</b><span>distance</span></div><div><b>' + fmtPace(pace).replace(' /km', '') + '</b><span>min/km</span></div><div><b>' + (pace ? fmtN(3600 / pace, 1) : '—') + '</b><span>km/h</span></div></div>' +
        '<div class="live4 sm"><div><b>' + (s && s.gain != null ? '↗ ' + s.gain + ' m' : '—') + '</b><span>dénivelé +</span></div><div><b>' + (s && s.kcal.net ? '≈ ' + s.kcal.net : '—') + '</b><span>kcal nettes</span></div><div><b>' + REC.pts.length + '</b><span>points</span></div><div><b>' + (REC.gaps || 0) + '</b><span>coupures</span></div></div>' +
        '<div class="row mt"><button class="btn gray grow" data-a="rec-pause">' + (REC.paused ? '▶ Reprendre' : '⏸ Pause') + '</button><button class="btn orange grow" data-a="rec-finish">' + ic('stop') + ' Terminer</button></div>' +
        '<div class="row mt"><button class="btn tint grow" data-a="pocket-on">' + ic('moon') + ' Mode poche</button><button class="btn gray grow" data-a="walk-warn">' + ic('send') + ' Prévenir</button></div>' +
        '<div class="row mt voice-row"><span class="small grow">' + ic(W.voiceEvery ? 'volume' : 'mute') + ' Annonce vocale</span><div class="seg sm">' + [[500, '500 m'], [1000, '1 km'], [0, 'jamais']].map(v => '<button class="' + (W.voiceEvery === v[0] ? 'on' : '') + '" data-a="walk-voice" data-v="' + v[0] + '">' + v[1] + '</button>').join('') + '</div></div>' +
        '<button class="link-btn mt" data-a="rec-cancel">Supprimer cet enregistrement</button><div class="xs muted mt">⌄ en haut : réduire la carte, l\'enregistrement continue.</div>';
    } else if (ov.mode === 'track') {
      const m = tracks().find(t => t.id === ov.id); if (!m) return;
      const pts = ov._pts || [];
      T.innerHTML = '<b>' + esc(m.name) + '</b><span>' + esc(fmtDayDate(m.date)) + (m.start ? ' · ' + new Date(m.start).toLocaleTimeString('fr-BE', { hour: '2-digit', minute: '2-digit' }) : '') + ' · ' + (m.src === 'gpx' ? 'import GPX' : 'GPS') + '</span>';
      const sp = pts.length && m.timed ? Track.splits(pts, Track.cumul(pts)) : [];
      const L = state.log[m.date] || {}; const st = stepsState().log[m.date]; const dt = dayTypeFor(m.date);
      P.innerHTML = '<div class="live4"><div><b>' + fmtKm(m.dist) + '</b><span>distance</span></div><div><b>' + fmtDur(m.moving || m.total) + '</b><span>' + (m.moving && m.total && m.total - m.moving > 120 ? 'en mouvement' : 'durée') + '</span></div><div><b>' + fmtPace(m.pace).replace(' /km', '') + '</b><span>min/km</span></div><div><b>' + (m.pace ? fmtN(3600 / m.pace, 1) : '—') + '</b><span>km/h</span></div></div>' +
        '<div class="live4 sm"><div><b>' + (m.gain != null ? '↗ ' + m.gain + ' m' : '—') + '</b><span>D+</span></div><div><b>' + (m.loss != null ? '↘ ' + m.loss + ' m' : '—') + '</b><span>D−</span></div><div><b>' + (m.kcal && m.kcal.net ? '≈ ' + m.kcal.net : '—') + '</b><span>kcal nettes</span></div><div><b>' + (m.kcal && m.kcal.gross ? m.kcal.gross : '—') + '</b><span>kcal brutes</span></div></div>' +
        (m.newRec && m.newRec.length && !m.recSeen ? '<div class="medal-card">' + ic('medal') + '<div><b>Nouveau record</b><div class="small">' + m.newRec.map(r => esc(r.n) + ' : ' + (r.k === 'longest' ? fmtKm(r.v) : r.k === 'gain' ? r.v + ' m' : r.k === 'best1k' ? fmtSec(r.v) : fmtDur(r.v))).join(' · ') + '</div></div></div>' : '') +
        (m.total && m.moving && m.total - m.moving > 120 ? '<div class="xs muted">Durée totale ' + fmtDur(m.total) + ' (pauses comprises' + (m.autoPause ? ', dont ' + fmtDur(m.autoPause) + ' de pause auto' : '') + ')' + (m.gaps ? ' · ' + m.gaps + ' coupure(s) écran verrouillé' : '') + '</div>' : '') +
        (m.gapDist > 0 ? '<div class="small mt">' + ic('warn') + ' ' + fmtN(m.gapDist / 1000, 1) + ' km sans GPS (en pointillés, hors records)</div>' : '') +
        '<div class="small mt">' + ic('check') + ' Déjà pris en compte par le coach : tes pas et ta dépense arrivent par Apple Santé, cette marche n\'est pas comptée deux fois.</div>' +
        '<div class="row mt"><button class="btn sm grow" data-a="trk-img" data-id="' + m.id + '">' + ic('image') + ' Image</button><button class="btn sm grow" data-a="trk-gpx" data-id="' + m.id + '">Exporter .gpx</button><button class="btn sm gray" data-a="trk-rename" data-id="' + m.id + '">' + ic('edit') + '</button><button class="btn sm gray" data-a="trk-del" data-id="' + m.id + '">' + ic('trash') + '</button></div>' +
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
    let h = '<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>👟 Historique des pas</h2><div class="small muted">' + all + ' jour' + (all > 1 ? 's' : '') + ' enregistré' + (all > 1 ? 's' : '') + '. Chaque jour repart de 0 à minuit ; la veille est archivée.</div>' +
      '<div class="seg mt"><button class="' + (days === 7 ? 'on' : '') + '" data-a="sthist-days" data-v="7">7 jours</button><button class="' + (days === 30 ? 'on' : '') + '" data-a="sthist-days" data-v="30">30 jours</button></div>' +
      '<div class="card" style="margin-top:8px">' + stepsChartSVG(rows) + '<div class="mkey"><span><i style="background:var(--c)"></i>pas du jour</span><span><i style="background:var(--ok)"></i>objectif atteint</span><span><i style="background:var(--ink);height:3px;vertical-align:3px"></i>objectif</span></div></div>' +
      '<div class="bal-g"><div class="bal-t"><span>Moyenne / jour</span><b>' + fmtInt(avg) + '</b></div><div class="bal-t"><span>Objectif atteint</span><b>' + ok + '<small> / ' + withData.length + ' jours</small></b></div><div class="bal-t"><span>Total km</span><b>' + fmtN(km, 1) + '<small> km</small></b></div><div class="bal-t"><span>Kcal brûlées (nettes)</span><b>≈ ' + fmtInt(stepsKcal(tot)) + '</b></div></div>' +
      '<div class="row mt"><button class="btn orange grow" data-a="sthist-import">' + ic('down') + ' Importer l\'historique (Scriptable)</button><button class="btn gray" data-a="steps-paste">' + ic('down') + ' Coller</button></div>' +
      '<div class="xs muted mt">« Importer » ouvre Scriptable, qui copie tout l\'historique enregistré par ton raccourci ; reviens ici et touche « Coller ».</div>' +
      '<div class="sec-title"><b>Jour par jour</b></div><div class="group">' + rows.slice().reverse().map(r => '<div class="cell"><div class="grow"><div class="t small">' + esc(WD_NAMES[WEEKDAY_KEYS[parseDate(r.d).getDay()]]) + ' ' + esc(fmtDayDate(r.d)) + '</div><div class="s">' + (r.n == null ? 'pas de données' : (r.km ? fmtN(r.km, 1) + ' km · ' : '') + '≈ ' + fmtInt(stepsKcal(r.n)) + ' kcal · objectif ' + fmtInt(r.g)) + '</div></div><b class="' + (r.n != null && r.n >= r.g ? 'okc' : '') + '">' + (r.n == null ? '—' : fmtInt(r.n) + (r.n >= r.g ? ' ✓' : '')) + '</b></div>').join('') + '</div>';
    openSheet(h, 'stepshist');
  }
  /* =====================================================================
   * V4.1 — GÉNÉRATEUR DE BOUCLES DE MARCHE
   * ===================================================================== */
  const LOOP_COLORS = ['#0a84ff', '#8e5cf7', '#14a3a3'];
  function loopState() {
    const L = state.ui._loop = state.ui._loop || { dist: 12, dir: null, start: null, busy: false, res: [], sel: 0, msg: '' };
    if (L.mode == null) Object.assign(L, { mode: 'dist', min: 45, via: null, pick: 'start', explore: false }); // V5.5 (M-08, M-11)
    return L;
  }
  function walkPace() { return Walk.avgPace(tracks()) || 600; }
 // s/km : ta vraie allure moyenne (10 dernières marches de 1,5 km ou plus)
  function loopTargetM() { const L = loopState(); return L.mode === 'time' ? Walk.distForMinutes(L.min, walkPace()) : L.dist * 1000; }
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
    MAP.markers = (L.start ? [{ lat: L.start[0], lon: L.start[1], color: '#2f8a3a', r: 9 }] : []).concat(L.via ? [{ lat: L.via[0], lon: L.via[1], color: '#0a84ff', r: 8, label: 'P' }] : []);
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
      let explore = null;
      if (L.explore) { const all = []; for (const t of tracks().slice(0, 80)) { const p = await TrackDB.get(t.id); if (p) all.push(p); } explore = Walk.visited(all); }
      const res = await Loops.generate(L.start, loopTargetM(), L.dir, state.profile.weightKg || 60, (u, o) => fetch(u, o), n => { L.msg = 'Calcul des itinéraires… (' + n + ')'; mapPanel(); }, null, { via: L.via, explore, kmh: 3600 / walkPace() });
      L.res = res; L.sel = 0; L.msg = res.length ? '' : 'Aucune boucle trouvée ici : essaie une autre direction ou distance.';
    } catch (e) { L.msg = 'Service d\'itinéraires indisponible (' + (e && e.message ? e.message : 'erreur') + '). Réessaie dans un instant.'; }
    L.busy = false; loopDraw(true); mapPanel();
  }
  function loopPanelHTML() {
    const L = loopState();
    let h = '<div class="seg">' + [['dist', 'Distance'], ['time', 'Durée']].map(m => '<button class="' + (L.mode === m[0] ? 'on' : '') + '" data-a="loop-mode" data-v="' + m[0] + '">' + m[1] + '</button>').join('') + '</div>';
    if (L.mode === 'time') h += '<div class="row wrap mt" style="gap:4px">' + [30, 45, 60, 90, 120].map(m => '<button class="chip ' + (L.min === m ? 'on' : '') + '" data-a="loop-min" data-v="' + m + '">' + (m < 60 ? m + ' min' : m === 60 ? '1 h' : m === 90 ? '1 h 30' : '2 h') + '</button>').join('') + '</div><div class="xs muted">≈ ' + fmtKm(loopTargetM()) + ' à ton allure moyenne (' + fmtPace(walkPace()) + ')</div>';
    else h += '<div class="row wrap mt" style="gap:4px">' + [5, 8, 12, 15, 20].map(d => '<button class="chip ' + (L.dist === d ? 'on' : '') + '" data-a="loop-dist" data-v="' + d + '">' + d + ' km</button>').join('') +
      '<input type="number" inputmode="decimal" min="2" max="40" step="0.5" value="' + L.dist + '" data-c="loop-km" style="max-width:84px;min-height:44px" aria-label="Distance libre (km)"></div>';
    if (!L.via) h += '<div class="seg mt">' + [[null, 'Aléatoire'], [0, 'Nord'], [90, 'Est'], [180, 'Sud'], [270, 'Ouest']].map(d => '<button class="' + (L.dir === d[0] ? 'on' : '') + '" data-a="loop-dir" data-v="' + (d[0] == null ? '' : d[0]) + '">' + d[1] + '</button>').join('') + '</div>';
    h += '<div class="row wrap mt" style="gap:8px"><button class="chip ' + (L.pick === 'via' ? 'on' : '') + '" data-a="loop-via">' + ic('pin') + (L.via ? ' Point de passage placé' : L.pick === 'via' ? ' Touche la carte' : ' Point de passage') + '</button>' + (L.via ? '<button class="chip" data-a="loop-via-clear" aria-label="Retirer le point de passage">' + ic('x') + '</button>' : '') +
      '<button class="chip ' + (L.explore ? 'on' : '') + '" data-a="loop-explore">' + ic('route') + ' Explorer</button></div>' +
      '<div class="row mt"><button class="btn gray" data-a="loop-gps">' + ic('pin') + ' Ma position</button><button class="btn orange grow" data-a="loop-go" ' + (L.busy ? 'disabled' : '') + '>' + (L.busy ? 'Calcul…' : '🔁 Proposer 3 boucles') + '</button></div>' +
      '<div class="xs muted mt">' + (L.start ? 'Départ placé · touche la carte pour le déplacer' + (L.res.length ? ' (les boucles se recalculent).' : '.') : 'Touche la carte pour choisir un départ.') + (L.explore ? ' Explorer : les rues que tu n\'as jamais faites d\'abord.' : '') + '</div>' +
      (L.msg ? '<div class="small mt">' + esc(L.msg) + '</div>' : '');
    L.res.forEach((o, i) => {
      const s = o.st; const sel = i === L.sel;
      h += '<button class="card loopc ' + (sel ? 'sel' : '') + '" data-a="loop-sel" data-i="' + i + '" style="--lc:' + LOOP_COLORS[i % 3] + '"><div class="row"><b class="grow">Boucle ' + 'ABC'[i] + ' · ' + fmtKm(o.dist) + '</b><span class="small muted">' + (L.mode === 'time' ? '≈ ' + fmtDur(s.sec) : fmtDur(s.sec65) + '–' + fmtDur(s.sec60)) + '</span></div>' +
        '<div class="trk-k"><span>↗ ' + (s.gain != null ? s.gain + ' m' : '—') + '</span><span>↘ ' + (s.loss != null ? s.loss + ' m' : '—') + '</span><span>≈ ' + s.kcal.net + ' kcal nettes</span>' + (o.small != null ? '<span>' + Math.round(o.small * 100) + ' % petites rues, chemins, parcs</span>' : '') + (o.fresh != null ? '<span>' + Math.round(o.fresh * 100) + ' % jamais faits</span>' : '') + '</div>' +
        (o.pts3 && !o.eleErr ? '<div class="loop-prof">' + Track.profileSVG(o.pts3, 340, 46) + '</div>' : '') +
        (o.router !== 'piéton' ? '<div class="xs" style="color:var(--warn)">Serveur piéton indisponible : itinéraire calculé sur le réseau routier, vérifie les trottoirs.</div>' : '') +
        (o.eleErr ? '<div class="xs muted">Altitudes indisponibles pour cette boucle.</div>' : '') + '</button>';
    });
    const o = L.res[L.sel];
    if (o) {
      h += (o.pts3 && !o.eleErr ? '<div class="sec-title"><b>Profil de la boucle ' + 'ABC'[L.sel] + '</b><span>' + Math.round(o.st.min) + '–' + Math.round(o.st.max) + ' m</span></div>' + Track.profileSVG(o.pts3, 340, 110) : '') +
        '<div class="row mt"><button class="btn grow" data-a="loop-follow">' + ic('play') + ' Suivre en direct</button><button class="btn gray grow" data-a="loop-gpx">' + ic('down') + ' .gpx</button></div>' +
        '<div class="row mt"><button class="btn tint grow" data-a="loop-offline">' + ic('down') + (o.offline ? ' Carte enregistrée' : ' Carte hors ligne') + '</button><button class="btn gray grow" data-a="loop-warn">' + ic('send') + ' Prévenir</button></div>' +
        '<div class="xs muted mt">' + (L.mode === 'time' ? 'Durée à ton allure moyenne (' + fmtPace(walkPace()) + ').' : 'Durée à 6–6,5 km/h.') + ' Retour garanti au départ. Hors ligne : seulement les tuiles le long du tracé. Calories : équation de marche ACSM avec le coût de la montée (D+), pour ' + fmtN(state.profile.weightKg || 60, 1) + ' kg. Itinéraires © OpenStreetMap (FOSSGIS OSRM), altitudes Open-Meteo.</div>';
    }
    return h;
  }
  async function loopGPX() {
    const L = loopState(); const o = L.res[L.sel]; if (!o) return;
    const name = 'Boucle ' + fmtN(o.dist / 1000, 1) + ' km'; const fname = 'boucle-' + Math.round(o.dist / 100) / 10 + 'km.gpx';
    const file = new File([Track.toGPX(name, Walk.stripZone(o.pts3 || o.pts.map(p => [p[0], p[1], null, null]), walkSet().zone))], fname, { type: 'application/gpx+xml' }); // V5.5 (M-12)
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = fname; document.body.appendChild(a); a.click(); a.remove();
  }
