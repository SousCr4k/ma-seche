/* Ma sèche — js/app/5-sport.js — Sport : séances A · B · C, échelles, écrans de séance
 * V5.5 (N3-17) : app.js découpé en scripts classiques chargés dans l'ordre (index.html) ; ils partagent la même portée globale.
 * Les fonctions sont déclarées dans les modules ; tout ce qui s'exécute au chargement est dans 8-main.js. */
'use strict';
  /* =====================================================================
   * ONGLET SPORT (entraînement · progrès)
   * ===================================================================== */
  function viewSport() {
    const v = state.ui.sportView || 'train';
    let h = header('Sport', v === 'progress' ? 'Poids, rythme et ajustements' : SP_PLACES[curPlace()].label); // V5.5 (UX-11) : l'en-tête suit le lieu
    h += '<main>' + activeSessionBanner() + '<div class="seg" style="margin:4px 0 4px"><button class="' + (v !== 'progress' && v !== 'activite' ? 'on' : '') + '" data-a="sview" data-v="train">Séance</button><button class="' + (v === 'progress' ? 'on' : '') + '" data-a="sview" data-v="progress">Progrès</button><button class="' + (v === 'activite' ? 'on' : '') + '" data-a="sview" data-v="activite">Activité</button></div>';
    h += v === 'progress' ? viewProgress() : v === 'activite' ? viewActivity() : viewTrain();
    return h + '</main>';
  }
  function viewTrain() {
    const sp = state.sport; const est = estimatedMinutes(sp.plan), sets = effectiveSets(sp.plan);
    const order = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
    const sch = spSched(); const letter = {}; Object.keys(sch).forEach(k => { letter[sch[k]] = k; });
    let h = '';
    if (state.flags.week55next && state.flags.week55ask !== 'later') h += '<div class="banner info"><div class="grow small"><b>Nouveau calendrier : A lundi, B jeudi, C samedi</b>Ta semaine en cours ne change pas : il s\'appliquera à partir de la semaine prochaine.</div></div><div class="row mt" style="gap:8px;flex-wrap:wrap"><button class="btn sm" data-a="week55-now">Appliquer dès maintenant</button><button class="btn sm gray" data-a="week55-later">La semaine prochaine</button></div>'; // V5.6 (V55-02)
    h += '<div class="sec-title"><b>Ma semaine</b><button class="link-btn" data-a="week-optimal">Optimale</button></div><div class="week-strip">' + order.map(k => {
      const t = state.week.dayTypes[k] || 'repos';
      return '<button class="' + t + '" data-a="wd-cycle" data-k="' + k + '" aria-label="' + WD_NAMES[k] + ' : ' + TYPE_NAME[t] + (letter[k] ? ', séance ' + letter[k] : '') + '"><b>' + WD_NAMES[k].slice(0, 3) + '</b><span>' + (letter[k] ? '<i class="sp-letter">' + letter[k] + '</i>' : TYPE_ICON[t]) + '</span></button>';
    }).join('') + '</div>';
    const warns = planWarnings(state.week.dayTypes);
    h += warns.length ? warns.map(w => '<div class="banner warn"><span>⚠️</span><div class="grow small">' + esc(w) + '</div></div>').join('') : '<div class="sec-foot">Touche un jour pour changer : 😴 repos → 🏋️ muscu → 🚶 grosse marche → 🥾 marche modérée.</div>';
    // V5.5 (SP-01 à SP-12) : séances A · B · C, au kot sans poids et à la maison avec les haltères de 12 kg
    const gear = spGearSuggestion(sp.history, todayISO());
    if (gear && !state.flags.gear55) h += '<div class="reco info"><b>' + ic('info') + ' Un achat utile</b><div class="small">' + esc(gear.text) + '</div><button class="btn sm gray" data-a="gear55-ok">OK, noté</button></div>';
    h += spTodayCard() + spMuscleCard() + spSessionsCard() + spBagCard() + spSafetyCard();
    h += '<div class="group mt2"><div class="cell"><button class="grow slim-row" style="text-align:left" data-a="vacsheet"><div class="grow"><div class="t">🫁 Stomach vacuum le matin</div><div class="s">4 à 5 × 15–20 s · voir la fiche ›</div></div></button><label class="toggle"><input type="checkbox" data-c="vacuum" ' + (state.sched.vacuum ? 'checked' : '') + '><span></span></label></div></div>';
    h += '<div class="sec-title"><b>Historique</b><span>' + sp.history.length + ' séance' + (sp.history.length > 1 ? 's' : '') + '</span></div>';
    if (!sp.history.length) h += '<div class="card small muted">Aucune séance enregistrée pour l\'instant.</div>';
    else {
      const list = sp.history.slice().reverse(); const shown = state.ui._histAll ? list.slice(0, 60) : list.slice(0, 3);
      h += '<div class="group">' + shown.map(s => { const n = s.items.reduce((a, it) => a + it.sets.filter(x => x.done).length, 0); return '<button class="cell tap" data-a="histo" data-id="' + s.id + '"><div class="grow"><div class="t">' + WD_NAMES[weekdayKey(s.date)] + ' ' + esc(fmtDayDate(s.date)) + (s.v55 ? ' · ' + esc(SP_SESSIONS[s.kind].n) + (s.short ? ' courte' : '') : '') + '</div><div class="s">' + (s.durationMin || '?') + ' min · ' + n + ' séries' + (s.place ? ' · ' + SP_PLACES[s.place].n.toLowerCase() : '') + '</div></div>' + ic('chevR') + '</button>'; }).join('') + '</div>';
      if (list.length > 3) h += '<div class="center"><button class="link-btn" data-a="histall">' + (state.ui._histAll ? 'Réduire' : 'Tout voir (' + list.length + ')') + '</button></div>';
    }
    // Ancien programme personnalisable (V4 → V5.4), gardé tel quel
    h += '<details class="more mt2"' + (state.ui._oldProg ? ' open' : '') + '><summary>Mon ancien programme (personnalisable)</summary>';
    if (sp.suggestions.length) {
      h += '<div class="sec-title"><b>Progression proposée</b></div>';
      sp.suggestions.forEach((s, i) => {
        h += '<div class="reco good"><div class="small">📈 ' + esc(s.text) + '</div><div class="row wrap">' +
          (s.kind === 'stag' ? s.opts.map((o, j) => '<button class="btn sm' + (j ? ' tint' : '') + '" data-a="sug" data-i="' + i + '" data-c="' + o.c + '">' + esc(o.label) + '</button>').join('') : s.kind === 'gear' ? '' :
            s.kind === 'choice' ? '<button class="btn sm" data-a="sug" data-i="' + i + '" data-c="tempo">Tempo lent (3 s)</button>' + (s.next ? '<button class="btn sm tint" data-a="sug" data-i="' + i + '" data-c="variant">Variante supérieure</button>' : '') : '<button class="btn sm" data-a="sug" data-i="' + i + '" data-c="variant">Appliquer</button>') +
          '<button class="btn sm gray" data-a="sug" data-i="' + i + '" data-c="later">' + (s.kind === 'gear' ? 'OK, noté' : 'Plus tard') + '</button></div></div>';
      });
    }
    h += progressCard(sp); // V5.4 : suivi de progression
    const legsOff = sp.plan.filter(e => e.legs && e.enabled === false);
    if (legsOff.length && !state.flags.legsLater) h += '<div class="reco info"><b>🦵 Jambes : 2 exercices proposés</b><div class="small">Fentes bulgares et soulevé de terre jambes tendues, avec tes haltères de 12 kg (2 séries chacun). Les jambes sont tes plus gros muscles : les entraîner aide à garder du muscle pendant la sèche. Ta séance passerait à ≈ ' + estimatedMinutes(sp.plan.map(e => e.legs ? Object.assign({}, e, { enabled: true }) : e)) + ' min et ' + fmtN(effectiveSets(sp.plan.map(e => e.legs ? Object.assign({}, e, { enabled: true }) : e))) + ' séries (ta règle : 16 à 20).</div><div class="row wrap"><button class="btn sm" data-a="legs-on">Activer les 2</button><button class="btn sm gray" data-a="legs-later">Plus tard</button></div></div>';
    h += '<div class="sec-title"><b>Ma séance</b><span>≈ ' + est + ' min · ' + fmtN(sets) + ' séries</span></div><div class="group">';
    sp.plan.forEach((ex, i) => {
      const prev = previousPerf(sp.history, ex.id);
      h += '<button class="cell tap" data-a="exsheet" data-lp="ex" data-i="' + i + '" style="' + (ex.enabled === false ? 'opacity:.45' : '') + '"><span class="thumb">' + (ex.kind === 'circuit' ? '🧘' : ex.legs ? '🦵' : ex.kind === 'kg' ? '💪' : i === 1 ? '🚣' : '🤸') + '</span><div class="grow"><div class="t">' + esc(exerciseLabel(ex)) + (ex.tempo ? ' · tempo 3 s' : '') + '</div><div class="s">' + esc(targetText(ex)) + ' · repos ' + restText(ex.rest) + '</div>' + (prev ? '<div class="xs muted">Dernière fois : ' + esc(perfText(prev.item)) + '</div>' : '') + '</div><span class="chev">›</span></button>';
    });
    h += '</div>' +
      '<button class="btn block mt" data-a="' + (sp.active ? 'session-open' : 'session-start') + '">' + ic('play') + '︎ ' + (sp.active ? 'Reprendre la séance' : 'Commencer (avec échauffement)') + '</button><button class="btn gray block" data-a="exadd">+ Ajouter un exercice</button>';
    h += '</details>';
    h += '<details class="more mt2"><summary>Règles de sécurité</summary><div class="card" style="margin-top:4px">' + SPORT_RULES.map(r => '<div class="small" style="margin:4px 0">⛔️ ' + esc(r) + '</div>').join('') + '</div><button class="btn gray block" data-a="sportreset">Réinitialiser le programme par défaut</button></details>';
    return h;
  }
  /* ---------- Fiche exercice ---------- */
  function exerciseSheetHTML(ex, stationIdx) {
    const sheets = exerciseSheetData(ex);
    const si = Math.min(stationIdx || 0, sheets.length - 1);
    const s = sheets[si];
    let h = '<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><div class="kicker">' + esc(ex.name) + '</div><h2>' + esc(s.title) + '</h2>';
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
    openSheet(exerciseSheetHTML(ex, st) + (state.ui._overlay ? '' : '<button class="btn gray block" data-a="exedit" data-i="' + i + '">' + ic('gear') + '︎ Modifier (variante, séries, repos)</button>'));
  }
  function openVacuumSheet() {
    const s = buildSheet('vacuum', 0, 'Stomach vacuum', '4 à 5 × 15–20 s');
    openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><div class="kicker">Routine matinale</div><h2>Stomach vacuum</h2><div class="small muted">' + s.target + ' · à jeun</div>' +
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
      h += '<div class="grid2"><label class="f"><span>Tours</span><input type="number" inputmode="numeric" id="ex-sets" min="1" max="6" value="' + ex.sets + '"></label><label class="f"><span>Repos entre tours (s)</span><input type="number" inputmode="numeric" id="ex-rest" min="15" max="180" step="5" value="' + ex.rest + '"></label></div>';
    } else {
      if (!ex.custom && ex.variants && ex.variants.length > 1) h += '<label class="f"><span>Variante</span><select id="ex-variant">' + ex.variants.map((v, j) => '<option value="' + j + '" ' + (j === ex.variant ? 'selected' : '') + '>' + esc(v) + '</option>').join('') + '</select></label>';
      h += '<div class="grid2"><label class="f"><span>Séries</span><input type="number" inputmode="numeric" id="ex-sets" min="1" max="6" value="' + ex.sets + '"></label><label class="f"><span>Repos (s)</span><input type="number" inputmode="numeric" id="ex-rest" min="15" max="240" step="5" value="' + ex.rest + '"></label>' +
        '<label class="f"><span>Reps min</span><input type="number" inputmode="numeric" id="ex-min" min="1" max="50" value="' + ex.min + '"></label><label class="f"><span>Reps max</span><input type="number" inputmode="numeric" id="ex-max" min="1" max="50" value="' + ex.max + '"></label>' +
        '<label class="f"><span>Charge (kg) si haltères</span><input type="number" inputmode="decimal" id="ex-kg" min="0" max="100" step="0.5" value="' + (ex.kg || 12) + '"></label>' +
        '<label class="f row" style="margin-top:24px"><span class="toggle"><input type="checkbox" id="ex-tempo" ' + (ex.tempo ? 'checked' : '') + '><span></span></span>Tempo lent</label></div>';
    }
    if (!isNew) h += '<label class="row mt"><span class="toggle"><input type="checkbox" id="ex-on" ' + (ex.enabled !== false ? 'checked' : '') + '><span></span></span>Exercice actif dans la séance</label>';
    h += '<button class="btn block mt" data-a="exsave">Enregistrer</button>' + (!isNew && i > 0 ? '<button class="btn gray block" data-a="exmove" data-d="-1">' + ic('up') + ' Monter dans la séance</button>' : '') +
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
    const w = s.warmup; const WU = s.v55 ? SP_WARMUP : WARMUP; const tot = WU.reduce((a, x) => a + x.d, 0);
    let h = '<div class="full"><div class="full-top"><button class="icon-btn" data-a="ov-close" aria-label="Réduire">' + ic('chevD') + '</button><div class="ttl"><b>Échauffement express</b><span>≈ ' + fmtN(Math.round(tot / 60 * 10) / 10, 1) + ' min · ' + awakeLabel() + '</span></div><button class="btn sm gray" data-a="wu-skip">Passer</button></div>';
    h += '<div class="timers" id="timers">' + timersHTML() + '</div><div class="full-body"><div class="card"><div class="small muted">' + (s.v55 ? '5 minutes : respiration, dos, squats et pompes faciles.' : 'Ouverture thoracique (pectus), épaules, poignets et activation du transverse.') + ' Touche ⏱ pour lancer le temps, ✓ quand c\'est fait.</div>';
    WU.forEach((x, i) => {
      const done = !!w.done[i];
      h += '<div class="wu"><button class="check ' + (done ? 'on' : '') + '" data-a="wu-done" data-i="' + i + '"></button><div class="grow"><div class="t">' + esc(x.n) + ' <span class="pill">' + esc(x.txt) + '</span></div><div class="s">' + esc(x.cue) + '</div></div><button class="timer-chip" data-a="ctimer" data-sec="' + x.d + '" data-label="' + esc(x.n) + '">' + ic('timer') + ' ' + x.d + ' s</button></div>';
    });
    h += '</div></div><div class="full-bottom"><button class="btn block" data-a="wu-finish">C\'est parti : 1er exercice →</button></div></div>';
    return h;
  }
  function sessionHTML() {
    const s = state.sport.active; if (!s) return '';
    if (s.warmup && !s.warmup.finished) return warmupHTML(s);
    if (s.v55) return spSessHTML(s); // V5.5
    const it = s.items[s.idx];
    const prev = previousPerf(state.sport.history, it.exId);
    const exIdx = state.sport.plan.findIndex(e => e.id === it.exId);
    const ex = state.sport.plan[exIdx] || {};
    let h = '<div class="full"><div class="full-top"><button class="icon-btn" data-a="ov-close" aria-label="Réduire">' + ic('chevD') + '</button><div class="ttl"><b>Séance</b><span data-since="' + s.start + '"></span> · ' + awakeLabel() + '</div><button class="btn sm" data-a="session-finish">Terminer</button></div>';
    h += '<div class="chips" style="padding:8px 16px 2px">' + s.items.map((x, i) => { const done = x.sets.every(z => z.done); return '<button class="ex-chip ' + (i === s.idx ? 'on' : done ? 'done' : '') + '" data-a="sess-go" data-i="' + i + '">' + (done ? '✓ ' : '') + esc(x.name.split(' ')[0]) + '</button>'; }).join('') + '</div>';
    h += '<div class="full-body"><div class="card"><div class="small muted">' + (s.idx + 1) + ' / ' + s.items.length + ' · ' + esc(it.name) + '</div><h2>' + esc(it.label) + (it.tempo ? ' · tempo 3 s' : '') + '</h2>' +
      '<div class="small">' + (it.kind === 'circuit' ? it.sets.length + ' tours · repos ' + restText(it.rest) + ' entre les tours' : it.sets.length + ' × ' + it.min + '–' + it.max + ' reps' + (it.perSide ? (/fente|bulgar|jambe/i.test(it.label || it.name || '') ? ' / jambe' : ' / bras') : '') + ' · repos ' + restText(it.rest)) + '</div>' +
      (ex.cue ? '<div class="tip small">💡 ' + esc(ex.cue) + '</div>' : '') +
      (exIdx >= 0 ? '<button class="btn tint sm mt" data-a="exsheet" data-i="' + exIdx + '">' + ic('book') + ' Fiche : muscles, mouvement, posture</button>' : '') +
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
            '<div class="stepper"><button data-a="hv" data-s="' + si + '" data-k="' + st.key + '" data-d="-5">' + ic('minus') + '</button><span class="v">' + v + '</span><button data-a="hv" data-s="' + si + '" data-k="' + st.key + '" data-d="5">+</button></div>' +
            '<button class="ok-btn" data-a="hold-start" data-s="' + si + '" data-k="' + st.key + '" aria-label="Chrono">' + ic('timer') + '</button></div>';
        });
        h += '<button class="btn ' + (set.done ? 'gray' : '') + ' block" data-a="setdone" data-s="' + si + '">' + (set.done ? 'Tour validé ✓ (annuler)' : 'Valider le tour ' + (si + 1)) + '</button>';
      });
    } else {
      it.sets.forEach((set, si) => {
        const reps = set.reps != null ? set.reps : sessDefault(it, si, 'reps');
        const pv = prev && prev.item.sets[si] ? prev.item.sets[si] : null;
        h += '<div class="set ' + (set.done ? 'done' : '') + '"><div class="n"><b>Série ' + (si + 1) + '</b>' + (pv ? 'préc. ' + pv.reps + (it.usesKg && pv.kg ? '×' + pv.kg : '') : '') + '</div>' +
          '<div class="stepper"><button data-a="sv" data-s="' + si + '" data-f="reps" data-d="-1">' + ic('minus') + '</button><span class="v">' + reps + '</span><button data-a="sv" data-s="' + si + '" data-f="reps" data-d="1">+</button></div>' +
          (it.usesKg ? '<div class="stepper kg"><button data-a="sv" data-s="' + si + '" data-f="kg" data-d="-1">' + ic('minus') + '</button><span class="v">' + fmtN(set.kg != null ? set.kg : sessDefault(it, si, 'kg'), 1) + ' kg</span><button data-a="sv" data-s="' + si + '" data-f="kg" data-d="1">+</button></div>' : '') +
          '<button class="ok-btn" data-a="setdone" data-s="' + si + '" aria-label="Valider">' + ic('check') + '</button></div>';
      });
      const th = progressionThreshold(Object.assign({}, ex, { variant: it.variant }));
      if (th && it.sets.every(z => z.done) && it.sets.every(z => (z.reps || 0) >= th)) h += '<div class="tip small">📈 ' + th + ' reps propres sur toutes tes séries : une progression te sera proposée à la fin de la séance.</div>';
    }
    h += '</div></div>';
    const rest = s.rest && s.rest.end > Date.now() ? s.rest : null;
    h += '<div class="full-bottom">';
    if (rest) h += '<div class="rest"><div><div class="xs muted">Repos</div><div class="big" data-end="' + rest.end + '" data-kind="rest"></div></div><div class="track"><i data-progress-end="' + rest.end + '" data-total="' + rest.total + '"></i></div><button class="btn sm gray" data-a="rest-add">+15 s</button><button class="btn sm" data-a="rest-skip">Passer</button></div>';
    else { const last = s.idx === s.items.length - 1; h += '<div class="row"><button class="btn gray" data-a="sess-go" data-i="' + Math.max(0, s.idx - 1) + '" ' + (s.idx === 0 ? 'disabled' : '') + '>' + ic('chevL') + '</button>' + (last ? '<button class="btn grow" data-a="session-finish">Terminer la séance</button>' : '<button class="btn grow" data-a="sess-go" data-i="' + (s.idx + 1) + '">Exercice suivant →</button>') + '</div>'; }
    return h + '</div></div>';
  }
  /* V5.4 — suivi de progression : reps des dernières séances par exercice */
  function progressCard(sp) {
    const rows = sp.plan.filter(e => e.enabled !== false).map(ex => {
      const ser = exerciseSeries(sp.history, ex.id); if (!ser.length) return '';
      const ps = progressStatus(ser); const last = ser.slice(-4);
      const badge = ps.st === 'up' ? '<span class="b ok">↗ progresse</span>' : ps.st === 'stag' ? '<span class="b">→ stagne</span>' : ps.st === 'flat' ? '<span class="b">≈ stable</span>' : '<span class="b">nouveau</span>';
      return '<div class="cell"><div class="grow"><div class="t small">' + esc(ex.kind === 'circuit' ? ex.name : exerciseLabel(ex)) + '</div><div class="s">' + last.map(x => Math.round(x.vol)).join(' → ') + (ex.kind === 'circuit' ? ' s' : ' reps') + ' · ' + ser.length + ' séance' + (ser.length > 1 ? 's' : '') + '</div></div>' + badge + '</div>';
    }).filter(Boolean);
    if (!rows.length) return '';
    return '<div class="sec-title"><b>📈 Suivi de progression</b><span>4 dernières séances</span></div><div class="group">' + rows.join('') + '</div><div class="xs muted">Total de reps propres par séance (même variante). 2 séances de suite sans faire mieux → je te propose la progression suivante.</div>';
  }
  function finishSession() {
    const s = state.sport.active; if (!s) return;
    if (s.v55) return spFinish(s); // V5.5
    const doneSets = s.items.reduce((a, it) => a + it.sets.filter(x => x.done).length, 0);
    if (!doneSets) { state.sport.active = null; save(); state.ui._overlay = null; KeepAwake.off(); render(); toast('Séance annulée (aucune série validée)'); return; }
    const sugg = progressionSuggestions(s, state.sport.plan);
    const durationMin = Math.max(1, Math.round((Date.now() - s.start) / 60000));
    state.sport.history.push({ id: s.id, date: s.date, start: s.start, durationMin, items: s.items.map(it => Object.assign({}, it)) });
    sugg.forEach(n => { state.sport.suggestions = state.sport.suggestions.filter(o => !(o.exId === n.exId && o.station === n.station)); state.sport.suggestions.push(n); });
    // V5.4 : stagnation 2 séances de suite → progression suivante ; tout stagne → haltères réglables
    const stg = stagnationSuggestions(state.sport.history, state.sport.plan).filter(n => !sugg.some(o => o.exId === n.exId));
    stg.forEach(n => { state.sport.suggestions = state.sport.suggestions.filter(o => !(o.exId === n.exId && (o.kind === 'stag' || o.kind === 'gear'))); state.sport.suggestions.push(n); });
    sugg.push.apply(sugg, stg);
    state.sport.active = null; state.ui._hold = null; state.ui._overlay = null;
    KeepAwake.off(); save(); render();
    openSheet('<h2>Séance terminée 💪</h2><div class="small muted">' + durationMin + ' min · ' + doneSets + ' séries validées</div>' +
      (sugg.length ? '<div class="sec-title">Progression</div>' + sugg.map(x => '<div class="tip small">📈 ' + esc(x.text) + '</div>').join('') + '<div class="xs muted mt">Applique-les depuis l\'onglet Sport.</div>' : '<div class="tip small">Dès que tu atteins le seuil de reps sur toutes tes séries, l\'app te proposera de progresser.</div>') +
      '<button class="btn block mt" data-a="close">OK</button>');
  }
  /* =====================================================================
   * V5.5 — SPORT : deux lieux (kot sans poids / maison 12 kg), échelles, séances A · B · C   (SP-01 à SP-12)
   * ===================================================================== */
  function sp5() { return state.sport.v55; }
  function weekMonday(iso) { return addDays(iso, -((parseDate(iso).getDay() + 6) % 7)); }
  function curPlace() { const v = sp5(); if (v.place && v.place.date === todayISO()) return v.place.p; return placeFor(new Date()); }
  function spSched() { return spSchedule(state.week.dayTypes); }
  function spWeekHist() { const m = weekMonday(todayISO()); return state.sport.history.filter(h => h.v55 && h.date >= m && h.date <= addDays(m, 6)); }
  function spDoneKinds() { return spWeekHist().map(h => h.kind); }
  function spBagKg() { const b = sp5().bag; return Math.round((b.base + b.bottles * 1.5) * 10) / 10; }
  function spWeekSets() { const m = weekMonday(todayISO()); return spDoneSets(state.sport.history, m, addDays(m, 6)); }
  /* SP-05 : un muscle qui n'atteindra pas 10 séries cette semaine (séances restantes comprises) reçoit 1 série de plus */
  function spExtraSets(kind) {
    const done = spWeekSets(), sch = spSched(), doneK = spDoneKinds(); const tIdx = (parseDate(todayISO()).getDay() + 6) % 7;
    const remaining = ['A', 'B', 'C'].filter(k => k !== kind && doneK.indexOf(k) < 0 && sch[k] && ((SP_DAYIDX[sch[k]] + 6) % 7) > tIdx);
    const plan = spMuscleSets([].concat.apply([], [kind].concat(remaining).map(k => spFlat(SP_SESSIONS[k].lines))));
    const extra = {}; SP_MAJOR.forEach(m => { if (done[m] + plan[m] < 10) extra[m] = 1; }); return extra;
  }
  function spNextSession() {
    const sch = spSched(), doneK = spDoneKinds(); const t = todayISO();
    for (let i = 1; i <= 7; i++) { const d = addDays(t, i), k = weekdayKey(d); const kind = Object.keys(sch).find(x => sch[x] === k); if (kind && (weekMonday(d) !== weekMonday(t) || doneK.indexOf(kind) < 0)) return { day: k, kind }; }
    return null;
  }
  function spPendingText(c) { const L = SP_LADDERS[c.ex]; if (c.dir === 'bottle') return L.n + ' : ajoute une bouteille dans le sac'; return (c.dir === 'up' ? 'niveau suivant, ' : 'niveau d\'avant, ') + L.levels[c.to].n.toLowerCase(); }
  function spLinesHTML(kind, short) {
    const v = sp5(); let h = '<div class="group sp-lines">';
    spLines(kind, short).forEach(line => {
      spLineText(line, v.levels).forEach((x, j, arr) => {
        const ex = (line.sup || [line])[j].ex;
        h += '<button class="cell tap" data-a="sp-demo" data-ex="' + ex + '"><div class="grow"><div class="t">' + (j ? '<span class="sp-plus">+</span> ' : '') + esc(x.name) + '</div><div class="s">' + esc(x.target) + (arr.length > 1 ? ' · en alternance' : '') + '</div></div>' + ic('chevR') + '</button>';
      });
    });
    return h + '</div>';
  }
  function spTodayCard() {
    const sp = state.sport, v = sp5(), place = curPlace();
    const seg = '<div class="seg sm sp-place" role="group" aria-label="Où es-tu ?">' + ['kot', 'maison'].map(p => '<button class="' + (p === place ? 'on' : '') + '" data-a="sp-place-set" data-p="' + p + '">' + ic(SP_PLACES[p].icon) + ' ' + SP_PLACES[p].n + '</button>').join('') + '</div>';
    if (sp.active && sp.active.v55) return '<div class="card sp-today"><div class="kicker">Séance en cours</div><h2>' + esc(SP_SESSIONS[sp.active.kind].n) + (sp.active.short ? ' · version courte' : '') + '</h2><button class="btn block mt" data-a="session-open">' + ic('play') + ' Reprendre la séance</button></div>';
    const due = spDue(sp.history, todayISO(), spSched());
    let h = '<div class="card sp-today">' + seg;
    if (due.kind) {
      const kind = spPickForPlace(due.kind, place, spDoneKinds()), S = SP_SESSIONS[kind];
      h += '<div class="kicker">Aujourd\'hui' + (due.catchup ? ' · rattrapage de ' + WD_NAMES[due.from].toLowerCase() : '') + '</div><h2>' + esc(S.n) + ' · ' + S.min + ' min</h2>';
      if (kind !== due.kind) h += '<div class="tip small">' + ic('info') + ' Pas d\'haltères au kot : séance ' + kind + ' à la place de la séance ' + due.kind + '.</div>';
      if (v.pending.length) h += '<div class="tip small">' + ic('up') + ' Annoncé pour cette séance : ' + v.pending.map(p => esc(spPendingText(p))).join(' · ') + '</div>';
      h += spLinesHTML(kind, false);
      h += '<button class="btn block mt" data-a="sp-start" data-k="' + kind + '">' + ic('play') + ' Commencer (échauffement 5 min)</button><button class="btn gray block" data-a="sp-start" data-k="' + kind + '" data-short="1">' + ic('timer') + ' Je n\'ai que 20 minutes</button>';
    } else {
      const next = spNextSession();
      h += '<div class="kicker">Aujourd\'hui</div><h2>' + (due.why === 'today' ? 'Séance faite aujourd\'hui' : 'Pas de séance prévue') + '</h2>' +
        (next ? '<div class="s">Prochaine : ' + esc(WD_NAMES[next.day].toLowerCase()) + ', séance ' + next.kind + '</div>' : '') +
        (due.why === 'today' ? '<div class="tip small">Jamais deux séances le même jour : tes muscles progressent pendant le repos.</div>' : '<button class="btn gray block mt" data-a="sp-choose">Faire une séance quand même</button>');
    }
    return h + '</div>';
  }
  function spMuscleCard() {
    const done = spWeekSets();
    const reached = SP_MAJOR.filter(m => done[m] >= 10), started = SP_MAJOR.filter(m => done[m] > 0 && done[m] < 10);
    const P = [].concat.apply([], reached.map(m => SP_ANAT[m])), S = [].concat.apply([], started.map(m => SP_ANAT[m]));
    let h = '<div class="sec-title"><b>Séries par muscle</b><span>cette semaine</span></div><div class="card sp-muscles"><div class="sp-sil">' + anatomySVG(P, S) + '</div>';
    SP_MAJOR.forEach(m => {
      const d = Math.round(done[m] * 2) / 2, pct = Math.min(100, d / 14 * 100);
      h += '<div class="sp-bar"><div class="row"><span class="grow">' + esc(SP_MUSCLES[m]) + '</span><span class="num">' + fmtN(d, 1) + ' / 10–14</span></div><div class="track"><i style="width:' + pct + '%"></i><b></b></div></div>';
    });
    return h + '<div class="xs muted mt">Objectif en sèche : 10 à 14 séries par muscle et par semaine. S\'il en manque, j\'ajoute une série à ta prochaine séance.</div></div>';
  }
  function spSessionsCard() {
    const v = sp5(), sch = spSched(); const tab = state.ui.spTab || 'A'; const S = SP_SESSIONS[tab];
    let h = '<div class="sec-title"><b>Mes séances</b><span>A · B · C</span></div><div class="seg">' + ['A', 'B', 'C'].map(k => '<button class="' + (k === tab ? 'on' : '') + '" data-a="sp-tab" data-k="' + k + '">Séance ' + k + '</button>').join('') + '</div>';
    h += '<div class="card"><div class="t">' + esc(SP_PLACES[S.place].label) + ' · ' + S.min + ' min' + (sch[tab] ? ' · le ' + esc(WD_NAMES[sch[tab]].toLowerCase()) : '') + '</div>' + spLinesHTML(tab, false) +
      '<div class="xs muted mt">Repos 60 à 90 s. « + » : séries en alternance. Chaque série s\'arrête avec 1 ou 2 reps en réserve. Version courte : les 3 premières lignes, 2 séries.</div></div>';
    return h;
  }
  function spBagCard() {
    const v = sp5(), b = v.bag; const loads = (v.loads || []).slice(-3);
    return '<div class="sec-title"><b>Charge du sac à dos</b><span>kot</span></div><div class="card"><div class="row"><div class="grow"><div class="t">' + b.bottles + ' bouteille' + (b.bottles > 1 ? 's' : '') + ' de 1,5 L</div><div class="s">≈ ' + fmtN(spBagKg(), 1) + ' kg avec le sac' + (loads.length ? ' · dernières : ' + loads.map(x => fmtN(x.kg, 1)).join(' → ') + ' kg' : '') + '</div></div>' +
      '<div class="stepper"><button data-a="sp-bag" data-d="-1" aria-label="Une bouteille de moins">' + ic('minus') + '</button><span class="v">' + b.bottles + '</span><button data-a="sp-bag" data-d="1" aria-label="Une bouteille de plus">' + ic('plus') + '</button></div></div>' +
      (v.bottleHint ? '<div class="tip small">' + ic('up') + ' C\'était trop facile avec le sac : ajoute une bouteille.</div>' : '') + '</div>';
  }
  function spSafetyCard() {
    const v = sp5();
    return '<div class="sec-title"><b>Sécurité des meubles</b></div><div class="group">' + Object.keys(SP_SAFETY).map(k => '<button class="cell tap" data-a="sp-safety" data-m="' + k + '"><div class="grow"><div class="t">' + esc(SP_SAFETY[k].n) + '</div><div class="s">' + (v.safety[k] ? 'vérifiée le ' + esc(fmtDayDate(v.safety[k])) : 'à vérifier avant la 1re fois') + '</div></div>' + ic(v.safety[k] ? 'check' : 'warn') + '</button>').join('') + '</div>';
  }
  function spPlaceSheet(kind, short) {
    const auto = placeFor(new Date());
    return '<h2>Où es-tu ?</h2><div class="small muted">D\'après le jour : ' + esc(SP_PLACES[auto].n.toLowerCase()) + '.</div>' +
      ['kot', 'maison'].map(p => '<button class="btn block mt ' + (p === auto ? '' : 'gray') + '" data-a="sp-place" data-p="' + p + '" data-k="' + kind + '"' + (short ? ' data-short="1"' : '') + '>' + ic(SP_PLACES[p].icon) + ' ' + esc(SP_PLACES[p].label) + '</button>').join('') +
      '<div class="xs muted mt">Au kot : jamais d\'haltères (tapis, lit, table lourde, chaise, sac à dos).</div>';
  }
  function spSafetySheet(list, next) {
    const v = sp5(); state.ui._spNext = next || null;
    let h = '<h2>' + ic('warn') + ' Avant d\'utiliser les meubles</h2><div class="small muted">À vérifier une fois. Je te le rappelle d\'un ⚠ à chaque séance.</div>';
    list.forEach(m => { const S = SP_SAFETY[m]; h += '<div class="sec-title">' + esc(S.n) + '</div><div class="group">' + S.checks.map((c, i) => '<button class="cell tap" data-a="sp-safe-chk" data-m="' + m + '" data-i="' + i + '"><span class="check ' + ((state.ui._spChk || {})[m + i] ? 'on' : '') + '"></span><div class="grow small">' + esc(c) + '</div></button>').join('') + '</div>'; });
    return h + '<button class="btn block mt" data-a="sp-safe-ok" data-m="' + list.join(',') + '">C\'est vérifié' + (next ? ', on y va' : '') + '</button><button class="btn gray block" data-a="close">Plus tard</button>';
  }
  function spDemoSheet(exKey) {
    const v = sp5(), L = SP_LADDERS[exKey]; const lv = spLevelInfo(v.levels, exKey); const lr = spLastAndRecord(state.sport.history, exKey, lv.idx);
    const meuble = lv.meuble || L.meuble; const cues = SP_CUES[exKey] || [];
    let h = '<button class="icon-btn sheet-close" data-a="close" aria-label="Fermer">' + ic('x') + '</button><div class="kicker">' + esc(L.n) + ' · niveau ' + (lv.idx + 1) + ' / ' + lv.total + '</div><h2>' + esc(lv.n) + '</h2>';
    h += ladderDemoSVG(lv.pose, L.m.p, !!L.kg);
    if (meuble) h += '<div class="tip small">' + ic('warn') + ' ' + esc(SP_SAFETY[meuble].checks[0]) + '</div>';
    h += '<div class="card"><div class="t">3 consignes</div><ol class="sp-cues">' + cues.map(c => '<li>' + esc(c) + '</li>').join('') + '</ol><div class="t mt">L\'erreur la plus fréquente</div><div class="small">' + esc(L.err) + '</div></div>';
    h += '<div class="card">' + anatomySVG([].concat.apply([], L.m.p.map(m => SP_ANAT[m])), [].concat.apply([], L.m.s.map(m => SP_ANAT[m]))) + '<div class="small">' + esc(L.m.p.map(m => SP_MUSCLES[m]).join(', ')) + (L.m.s.length ? ' · aussi : ' + esc(L.m.s.map(m => SP_MUSCLES[m].toLowerCase()).join(', ')) : '') + '</div></div>';
    h += '<div class="card"><div class="t">Dernière fois</div><div class="small">' + (lr.last ? esc(lr.last.reps.join(', ')) + (L.unit === 's' ? ' s' : '') + ' (' + esc(fmtDayDate(lr.last.date)) + ') · record ' + lr.rec : 'Pas encore fait à ce niveau.') + '</div></div>';
    h += '<div class="sec-title"><b>L\'échelle</b><span>du plus facile au plus dur</span></div><div class="group">' + L.levels.map((x, i) => '<button class="cell tap" data-a="sp-level" data-ex="' + exKey + '" data-i="' + i + '"><span class="pill">' + (i + 1) + '</span><div class="grow small">' + esc(x.n) + '</div>' + (i === lv.idx ? ic('check') : '') + '</button>').join('') + '</div>';
    return h + '<div class="xs muted mt">Niveau suivant quand tu dépasses le haut de la fourchette sur 2 séries ; niveau d\'avant si 2 séries restent sous le bas. Annoncé à la séance suivante.</div>';
  }
  function spChooseSheet() {
    const place = curPlace(); const doneToday = state.sport.history.some(h => h.v55 && h.date === todayISO());
    if (doneToday) return '<h2>Déjà une séance aujourd\'hui</h2><div class="small muted">Jamais deux le même jour : la suivante, demain au plus tôt.</div><button class="btn block mt" data-a="close">OK</button>';
    return '<h2>Quelle séance ?</h2><div class="small muted">' + esc(SP_PLACES[place].label) + '</div>' + ['A', 'B', 'C'].map(k => { const S = SP_SESSIONS[k]; const ok = !(place === 'kot' && S.place === 'maison');
      return '<button class="btn block mt ' + (ok ? '' : 'gray') + '" data-a="sp-start" data-k="' + k + '"' + (ok ? '' : ' disabled') + '>' + esc(S.n) + ' · ' + S.min + ' min' + (ok ? '' : ' (haltères : maison)') + '</button>'; }).join('') + '<button class="btn gray block" data-a="close">Annuler</button>';
  }
  /* Démarrage : Où es-tu ? → sécurité des meubles (1re fois) → échauffement */
  function spMeubles(kind, short) { const v = sp5(); const s = spNewSession({ kind, short, levels: v.levels, date: todayISO() }); const need = {}; s.items.forEach(it => { if (it.meuble) need[it.meuble] = true; }); return Object.keys(need).filter(m => !v.safety[m]); }
  function spBegin(kind, short, place) {
    const v = sp5(); kind = spPickForPlace(kind, place, spDoneKinds());
    const ann = v.pending.filter(p => p.dir === 'up' || p.dir === 'down'); ann.forEach(p => { v.levels[p.ex] = p.to; }); v.pending = [];
    const s = spNewSession({ kind, short, levels: v.levels, bagKg: spBagKg(), extraSets: short ? {} : spExtraSets(kind), date: todayISO() });
    s.place = place; s.announce = ann; s.warmup = { done: {}, finished: false }; s.medals = {};
    state.sport.active = s; save(); Beep.unlock(); Speak.unlock(); closeSheet();
    KeepAwake.on().then(() => renderOverlay()); openOverlay({ type: 'session' });
  }
  function spDefaultReps(it, si) { const lr = spLastAndRecord(state.sport.history, it.ladder, it.level); if (lr.last && lr.last.reps[si] != null) return lr.last.reps[si]; return it.min; }
  function spNextIdx(s) {
    const it = s.items[s.idx]; const doneN = x => x.sets.filter(z => z.done).length, left = x => doneN(x) < x.sets.length;
    if (it.sup) {
      const pi = s.items.findIndex((x, i) => i !== s.idx && x.sup === it.sup);
      if (pi >= 0 && left(s.items[pi]) && doneN(s.items[pi]) <= doneN(it)) return pi;
    }
    if (left(it)) return s.idx;
    for (let k = 1; k <= s.items.length; k++) { const j = (s.idx + k) % s.items.length; if (left(s.items[j])) return j; }
    return null;
  }
  function spSetDone(s, it, si) {
    const set = it.sets[si];
    if (set.done) { set.done = false; set.rir = null; set.medal = false; save(); renderOverlay(); return; }
    if (set.reps == null) set.reps = spDefaultReps(it, si);
    if (it.bag) set.bagKg = spBagKg();
    set.done = true;
    const lr = spLastAndRecord(state.sport.history, it.ladder, it.level);
    if (lr.rec > 0 && set.reps > lr.rec && !s.medals[it.exId]) { s.medals[it.exId] = true; set.medal = true; Beep.play(1); toast('Nouveau record : ' + set.reps + (it.unit === 's' ? ' s' : ' reps') + ' (avant : ' + lr.rec + ')'); }
    const next = spNextIdx(s);
    s.rest = next == null ? null : { end: Date.now() + it.rest * 1000, total: it.rest, fired: false, next };
    if (next == null) toast('Dernière série validée : tu peux terminer la séance.');
    save(); renderOverlay();
  }
  function spRestEnd(s) {
    const n = s.rest && s.rest.next; s.rest = null; if (n != null) s.idx = n;
    const it = s.items[s.idx]; const k = it.sets.filter(z => z.done).length + 1;
    if (sp5().voice) Speak.say('Repos terminé. ' + it.label + ', série ' + k + '.');
  }
  function spSessHTML(s) {
    const it = s.items[s.idx]; const L = SP_LADDERS[it.ladder]; const v = sp5();
    const lr = spLastAndRecord(state.sport.history, it.ladder, it.level);
    const partner = it.sup ? s.items.find((x, i) => x.sup === it.sup && i !== s.idx) : null;
    const u = it.unit === 's' ? ' s' : it.unit === 'resp' ? ' resp.' : '';
    let h = '<div class="full"><div class="full-top"><button class="icon-btn" data-a="ov-close" aria-label="Réduire">' + ic('chevD') + '</button><div class="ttl"><b>' + esc(SP_SESSIONS[s.kind].n) + (s.short ? ' · courte' : '') + '</b><span data-since="' + s.start + '"></span> · ' + awakeLabel() + '</div>' +
      '<button class="icon-btn" data-a="sp-voice" aria-label="' + (v.voice ? 'Couper la voix' : 'Activer la voix') + '">' + ic(v.voice ? 'volume' : 'mute') + '</button><button class="btn sm" data-a="session-finish">Terminer</button></div>';
    h += '<div class="chips" style="padding:8px 16px 2px">' + s.items.map((x, i) => { const done = x.sets.every(z => z.done); return '<button class="ex-chip ' + (i === s.idx ? 'on' : done ? 'done' : '') + '" data-a="sess-go" data-i="' + i + '">' + (done ? '✓ ' : '') + esc(x.name) + '</button>'; }).join('') + '</div>';
    h += '<div class="full-body">';
    if (s.announce && s.announce.length && !s.annSeen) h += '<div class="card"><div class="t">' + ic('up') + ' Nouveau niveau</div>' + s.announce.map(c => '<div class="row"><div class="grow small">' + esc(SP_LADDERS[c.ex].n) + ' : ' + esc(SP_LADDERS[c.ex].levels[c.to].n) + '</div><button class="btn sm gray" data-a="sp-ann-undo" data-ex="' + c.ex + '">Garder l\'ancien</button></div>').join('') + '<button class="btn sm block mt" data-a="sp-ann-ok">OK</button></div>';
    h += '<div class="card"><div class="kicker">Exercice ' + (s.idx + 1) + ' / ' + s.items.length + ' · niveau ' + (it.level + 1) + ' / ' + it.levels + '</div><h2>' + esc(it.label) + '</h2>' +
      '<div class="small">' + it.sets.length + ' × ' + (it.min === it.max ? it.min : it.min + '–' + it.max) + u + (it.per ? ' / ' + it.per : '') + (it.tempo ? ' · lent (3 s)' : '') + (partner ? ' · en alternance avec ' + esc(partner.label.toLowerCase()) : '') + '</div>' +
      (it.meuble ? '<div class="tip small">' + ic('warn') + ' ' + esc(SP_SAFETY[it.meuble].checks[0]) + '</div>' : '') +
      (it.bag ? '<div class="row mt"><div class="grow small">Sac à dos : ' + sp5().bag.bottles + ' bouteille' + (sp5().bag.bottles > 1 ? 's' : '') + ' · ≈ ' + fmtN(spBagKg(), 1) + ' kg</div><div class="stepper"><button data-a="sp-bag" data-d="-1" aria-label="Une bouteille de moins">' + ic('minus') + '</button><span class="v">' + sp5().bag.bottles + '</span><button data-a="sp-bag" data-d="1" aria-label="Une bouteille de plus">' + ic('plus') + '</button></div></div>' + (v.bottleHint ? '<div class="tip small">' + ic('up') + ' Trop facile la dernière fois : ajoute une bouteille.</div>' : '') : '') +
      '<div class="prev mt">' + (lr.last ? 'Dernière fois : <b>' + esc(lr.last.reps.join(', ')) + '</b>' + u + ' · record ' + lr.rec + u : 'Première fois à ce niveau : prends tes marques.') + '</div>' +
      '<button class="btn tint sm mt" data-a="sp-demo" data-ex="' + it.ladder + '">' + ic('book') + ' Démo : dessins, consignes, erreur à éviter</button></div>';
    h += '<div class="card">';
    const step = it.unit === 's' ? 5 : 1;
    it.sets.forEach((set, si) => {
      const val = set.reps != null ? set.reps : spDefaultReps(it, si);
      h += '<div class="set ' + (set.done ? 'done' : '') + '"><div class="n"><b>Série ' + (si + 1) + (set.medal ? ' ' + ic('medal') : '') + '</b>' + (set.done && set.rir != null ? 'reste ' + (set.rir >= 3 ? '3+' : set.rir) : lr.last && lr.last.reps[si] != null ? 'préc. ' + lr.last.reps[si] : '') + '</div>' +
        '<div class="stepper"><button data-a="sv" data-s="' + si + '" data-f="reps" data-d="-' + step + '" aria-label="Moins">' + ic('minus') + '</button><span class="v">' + val + u + '</span><button data-a="sv" data-s="' + si + '" data-f="reps" data-d="' + step + '" aria-label="Plus">' + ic('plus') + '</button></div>' +
        '<button class="ok-btn" data-a="setdone" data-s="' + si + '" aria-label="Valider la série ' + (si + 1) + '">' + ic('check') + '</button></div>';
      if (set.done && set.rir == null) h += '<div class="sp-rir"><span class="small">Il t\'en restait combien ?</span><div class="seg sm">' + [0, 1, 2, 3].map(r => '<button data-a="sp-rir" data-s="' + si + '" data-v="' + r + '">' + (r === 3 ? '3+' : r) + '</button>').join('') + '</div></div>';
    });
    const above = it.sets.filter(z => z.done && ((z.reps || 0) > it.max || ((z.reps || 0) >= it.max && (z.rir || 0) >= 3))).length;
    if (above >= 2 && it.unit !== 'resp') h += '<div class="tip small">' + ic('up') + ' Au-dessus de ' + it.max + u + ' sur 2 séries : ' + (it.level < it.levels - 1 ? 'niveau suivant à ta prochaine séance.' : it.bag ? 'une bouteille de plus la prochaine fois.' : 'tu es au dernier niveau, bravo.') + '</div>';
    h += '</div></div>';
    const rest = s.rest && s.rest.end > Date.now() ? s.rest : null;
    h += '<div class="full-bottom">';
    if (rest) { const nx = s.items[rest.next]; h += '<div class="rest sp-rest"><div class="sp-rest-l"><div class="xs muted">Repos</div><div class="big" data-end="' + rest.end + '" data-kind="rest"></div></div><div class="sp-rest-r"><div class="xs">Ensuite : <b>' + esc(nx ? nx.label : '') + '</b></div><div class="track"><i data-progress-end="' + rest.end + '" data-total="' + rest.total + '"></i></div></div><div class="sp-rest-b"><button class="btn sm gray" data-a="rest-add">+15 s</button><button class="btn sm" data-a="rest-skip">Passer</button></div></div>'; }
    else { const allDone = s.items.every(x => x.sets.every(z => z.done)); const last = s.idx === s.items.length - 1; h += '<div class="row"><button class="btn gray" data-a="sess-go" data-i="' + Math.max(0, s.idx - 1) + '" ' + (s.idx === 0 ? 'disabled' : '') + ' aria-label="Exercice précédent">' + ic('chevL') + '</button>' + (last || allDone ? '<button class="btn grow" data-a="session-finish">Terminer la séance</button>' : '<button class="btn grow" data-a="sess-go" data-i="' + (s.idx + 1) + '">Exercice suivant ' + ic('chevR') + '</button>') + '</div>'; }
    return h + '</div></div>';
  }
  function spFinish(s) {
    const doneSets = s.items.reduce((a, it) => a + it.sets.filter(x => x.done).length, 0);
    if (!doneSets) { state.sport.active = null; save(); state.ui._overlay = null; KeepAwake.off(); render(); toast('Séance annulée (aucune série validée)'); return; }
    const v = sp5(); const ch = spLevelChanges(s);
    ch.forEach(c => { if (c.dir === 'bottle') v.bottleHint = true; else { v.pending = v.pending.filter(p => p.ex !== c.ex); v.pending.push(c); } });
    if (s.items.some(it => it.bag && it.sets.some(z => z.done))) v.loads = (v.loads || []).concat([{ date: s.date, kg: spBagKg() }]).slice(-20);
    const durationMin = Math.max(1, Math.round((Date.now() - s.start) / 60000));
    state.sport.history.push({ id: s.id, date: s.date, start: s.start, durationMin, v55: true, kind: s.kind, short: s.short, place: s.place, items: s.items.map(it => Object.assign({}, it)) });
    const medals = Object.keys(s.medals || {}).length;
    state.sport.active = null; state.ui._hold = null; state.ui._overlay = null;
    KeepAwake.off(); save(); render();
    openSheet('<h2>Séance terminée</h2><div class="small muted">' + durationMin + ' min · ' + doneSets + ' séries' + (medals ? ' · ' + medals + ' record' + (medals > 1 ? 's' : '') : '') + '</div>' +
      (ch.length ? '<div class="sec-title">À ta prochaine séance</div>' + ch.map(c => '<div class="tip small">' + ic(c.dir === 'down' ? 'down' : 'up') + ' ' + esc(SP_LADDERS[c.ex].n) + ' : ' + esc(spPendingText(c)) + '</div>').join('') : '<div class="tip small">Dès que tu dépasses le haut de la fourchette sur 2 séries, je te propose le niveau suivant.</div>') +
      '<button class="btn block mt" data-a="close">OK</button>');
  }
  /* =====================================================================
   * V4.0 — BILAN DE FIN DE JOURNÉE
   * ===================================================================== */
  /* V5.2 (N5-09) : séance de muscu estimée selon sa durée (≈ 3,5 kcal par kg et par heure au-dessus du repos),
   * 45 min si la durée manque. Avec le coach calibré, sa dépense mesurée contient déjà ta moyenne de séances :
   * on n'ajoute que l'écart d'un jour de séance par rapport à cette moyenne. */
  function sessionKcal(date, useCoach) {
    const H = state.sport.history || []; const ss = H.filter(s => s.date === date); if (!ss.length) return 0;
    const kg = state.profile.weightKg || 60;
    const k = ss.reduce((t, s) => t + 3.5 * kg * Math.max(10, Math.min(150, s.durationMin || 45)) / 60, 0);
    if (!useCoach) return Math.round(k / 10) * 10;
    const from = addDays(date, -28); const share = Math.min(1, new Set(H.filter(s => s.date >= from && s.date < date).map(s => s.date)).size / 28);
    return Math.round(k * (1 - share) / 10) * 10;
  }
  /* — déplacé ici depuis les autres modules (N3-17) — */
  function exIllustration(s) {
    EXILL[s.key] = s;
    const key = 'ex-' + s.key; const own = PHOTO_URLS[key];
    return '<div class="card exill" style="margin-top:12px">' + (own ? '<img class="ex-own" src="' + own + '" alt="Ma démonstration">' : movementSVG(s.move, s.muscles)) +
      '<div class="row mt" style="justify-content:space-between"><label class="link-btn" style="position:relative">📷 ' + (own ? 'Changer mon image / GIF' : 'Mettre ma propre image / GIF') + '<input type="file" accept="image/*" data-c="eximg" data-k="' + esc(s.key) + '" style="position:absolute;inset:0;opacity:0"></label>' +
      (own ? '<button class="link-btn" data-a="eximg-del" data-k="' + esc(s.key) + '">Revenir au dessin</button>' : '<span class="xs muted">orange = muscles qui travaillent</span>') + '</div></div>';
  }
