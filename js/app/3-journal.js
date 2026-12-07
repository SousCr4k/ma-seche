/* Ma sèche — js/app/3-journal.js — Journal : bouton +, panier, scanner, hors-plan
 * V5.5 (N3-17) : app.js découpé en scripts classiques chargés dans l'ordre (index.html) ; ils partagent la même portée globale.
 * Les fonctions sont déclarées dans les modules ; tout ce qui s'exécute au chargement est dans 8-main.js. */
'use strict';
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
      '<div class="stepper"><button data-a="out-step" data-i="' + i + '" data-d="-1">' + ic('minus') + '</button><button data-a="out-step" data-i="' + i + '" data-d="1">+</button></div><b class="out-k">' + fmtInt(it.kcal) + '</b></div>'
      : '<div class="cell"><div class="grow"><div class="t small">❔ « ' + esc(it.text) + ' »</div><div class="s">non reconnu : reformule (ex. « 2 parts de pizza ») ou saisis les kcal plus bas</div></div></div>').join('') + '</div>' +
      '<div class="out-tot"><b>' + fmtInt(T.kcal) + ' kcal</b> · P ' + fmtN(T.p, 0) + ' g · G ' + fmtN(T.c, 0) + ' g · L ' + fmtN(T.f, 0) + ' g</div>';
  }
  function openOutside(text) {
    const O = state.ui._out || (state.ui._out = { text: '', items: [] });
    if (text != null) { O.text = text; O.items = OutParse.parse(text); }
    const L = dayLeft(todayISO()); const T = OutParse.total(O.items);
    const red = O.items.filter(i => i.e && (i.flags.indexOf('alm') >= 0 || i.flags.indexOf('mush') >= 0));
    openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>🍣 Hors-plan : décris ce que tu as mangé</h2><div class="small muted">En langage normal. Ex. « 8 California thon avocat et 8 California poulet concombre », « 1 assiette de pâtes bolognaise avec un peu de gruyère », « 2 boulets, frites, mayo, 2 Jupiler ».</div>' +
      '<textarea id="out-text" rows="3" class="mt" placeholder="Qu\'as-tu mangé ?">' + esc(O.text) + '</textarea><button class="btn block" data-a="out-parse">Calculer</button>' +
      outItemsHTML(O.items) +
      (red.length ? '<div class="alert-red"><span>⛔</span><div><b>Attention : ' + esc(red.map(i => i.name).join(', ')) + '</b>Contient ' + (red.some(i => i.flags.indexOf('alm') >= 0) ? 'des amandes (allergie stricte)' : 'des champignons') + '. Si c\'est bien ça, vérifie / évite.</div></div>' : '') +
      (O.items.some(i => i.e) ? '<div class="impact"><b>Impact : ' + (L.kcal - T.kcal >= 0 ? 'il te restera ' + fmtInt(L.kcal - T.kcal) + ' kcal aujourd\'hui' : fmtInt(T.kcal - L.kcal) + ' kcal au-dessus de ta cible') /* V5.5 (C-05) : ton neutre */ + '</b><div class="small">avec tes repas encore prévus · ≈ ' + fmtInt(Math.max(0, T.kcal) / kcalPerStep()) + ' pas pour compenser entièrement</div></div>' +
        '<label class="f mt"><span>Ça remplace un repas du plan ?</span><select id="out-slot"><option value="">Non, c\'est en plus</option>' + ['pdj', 'dej', 'col', 'din'].map(s => '<option value="' + s + '">Oui : ' + SLOT_NAMES[s].toLowerCase() + '</option>').join('') + '</select></label>' +
        '<button class="btn orange block" data-a="out-add">Ajouter à ma journée</button>' : '') +
      '<div class="row mt"><button class="btn tint grow" data-a="table-open">' + ic('plate') + ' Que choisir à table ?</button><button class="btn tint grow" data-a="photo-open">' + ic('cam') + ' Photo du plat</button></div>' +
      '<div class="xs muted mt">' + OUT_DB.length + ' aliments courants (sushis, plats belges, snacks, boissons). Valeurs estimées à ±15 %.</div>', 'outside');
  }
  function openTable() {
    const S = state.ui._tbl || (state.ui._tbl = { sel: {}, slot: nowMin() < 15 * 60 ? 'dej' : 'din' });
    const L = dayLeft(todayISO(), S.slot);
    const budget = { kcal: Math.max(350, Math.min(1100, L.kcal)), p: Math.max(25, Math.min(60, L.p)) };
    const ids = Object.keys(S.sel).filter(k => S.sel[k]);
    let h = '<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>🍽 Que choisir à table ?</h2><div class="small muted">Coche ce qu\'il y a sur la table : je te dis quoi privilégier, quoi limiter et en quelles quantités.</div>' +
      '<div class="seg mt">' + [['dej', 'Dîner (midi)'], ['din', 'Souper']].map(x => '<button class="' + (S.slot === x[0] ? 'on' : '') + '" data-a="tbl-slot" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
      '<div class="impact"><b>Ton budget pour ce repas : ≈ ' + fmtInt(budget.kcal) + ' kcal · ' + budget.p + ' g de protéines</b><div class="small">calculé avec ce qu\'il te reste aujourd\'hui</div></div>';
    Object.keys(TABLE_CHOICES).forEach(cat => {
      h += '<div class="sec-title"><b>' + esc(cat) + '</b></div><div class="chips">' + TABLE_CHOICES[cat].map(id => { const e = OutAdvisor.byId(id); return e ? '<button class="chip ' + (S.sel[id] ? 'on' : '') + '" data-a="tbl-tog" data-id="' + id + '">' + esc(e.n.replace(/ \(.+\)$/, '')) + '</button>' : ''; }).join('') + '</div>';
    });
    h += '<div class="row mt"><input type="text" id="tbl-other" class="grow" placeholder="Autre chose ? (ex. lasagne, couscous)"><button class="btn sm" data-a="tbl-add">' + ic('plus') + '</button></div>';
    if (ids.length) {
      const A = OutAdvisor.advise(ids, budget); state.ui._tblRes = A;
      h += '<div class="sec-title"><b>Ton assiette idéale</b><span>≈ ' + fmtInt(A.kcal) + ' kcal · P ' + fmtInt(A.p) + ' g</span></div><div class="card plate">' + A.plate.map(x => '<div class="row"><span class="grow"><b>' + esc(pn(x.e.n)) + '</b><br><span class="xs muted">' + esc(x.why) + '</span></span><span class="small">' + fmtN(x.units, x.units % 1 ? 2 : 0) + ' × ' + esc(x.e.u) + '<br><b>' + fmtInt(x.kcal) + ' kcal</b></span></div>').join('') +
        '<div class="xs muted mt">Assiette : ½ légumes · ¼ protéines · ¼ féculent. Mange lentement, pose la fourchette entre les bouchées.</div></div>';
      if (A.dessertTxt) h += '<div class="tip small">' + esc(A.dessertTxt) + '</div>';
      h += '<div class="tbl-cols"><div><b class="okc">✅ À privilégier</b>' + A.yes.map(e => '<div class="small">' + esc(pn(e.n)) + '</div>').join('') + '</div><div><b style="color:var(--warn)">⚖️ À limiter</b>' + A.limit.map(e => '<div class="small">' + esc(pn(e.n)) + '</div>').join('') + '</div></div>';
      if (A.no.length) h += '<div class="alert-red"><span>⛔</span><div><b>À éviter : ' + esc(A.no.map(e => e.n).join(', ')) + '</b>Amande ou champignons.</div></div>';
      if (A.lac.length) h += '<div class="alert-or"><span>🥛</span><div>Riche en lactose : ' + esc(A.lac.map(e => e.n).join(', ')) + ' → petite quantité.</div></div>';
      h += '<div class="small mt">🥤 Boisson : ' + (A.drink ? esc(A.drink.n) : 'eau ou soda zéro') + '. Alcool : 1 verre max, compté.</div>' +
        '<button class="btn orange block mt" data-a="tbl-eat">J\'ai mangé cette assiette → ajouter</button>';
    }
    openSheet(h, 'table');
  }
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
    let h = '<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>📸 Analyse photo du plat</h2>';
    if (c.key) h += '<div class="small muted">Analyse directe avec ' + (c.provider === 'claude' ? 'Claude' : 'Gemini') + ' (ta clé, Réglages → Analyse photo).</div><label class="btn orange block mt" style="position:relative">📷 Prendre / choisir une photo<input type="file" accept="image/*" capture="environment" data-c="ai-photo" style="position:absolute;inset:0;opacity:0"></label>';
    else h += '<div class="small muted">Mode gratuit sans clé : je copie une demande précise (avec tes macros restantes), tu la colles dans ton assistant IA avec la photo, puis tu colles sa réponse ici.</div>' +
      '<ol class="guide-steps"><li>Touche <b>Copier la demande</b> (ton assistant s\'ouvre).</li><li>Colle la demande, ajoute la photo de ton assiette, envoie.</li><li>Copie toute la réponse, reviens ici → <b>Coller la réponse</b>.</li></ol>' +
      '<div class="row"><button class="btn orange grow" data-a="ai-copy" data-v="claude">Copier → Claude</button><button class="btn gray grow" data-a="ai-copy" data-v="gemini">' + ic('chevR') + ' Gemini</button><button class="btn gray grow" data-a="ai-copy" data-v="chatgpt">' + ic('chevR') + ' ChatGPT</button></div>' +
      '<button class="btn tint block mt" data-a="ai-paste">' + ic('down') + ' Coller la réponse</button>';
    if (P.busy) h += '<div class="card center mt"><div class="spin"></div><div class="small">Analyse en cours…</div></div>';
    if (P.err) h += '<div class="alert-or mt"><span>⚠️</span><div><b>Analyse impossible</b>' + esc(P.err) + '</div></div>';
    if (P.res) {
      const r = P.res; const t = r.total || {}; const L = dayLeft(todayISO());
      h += '<div class="sec-title"><b>' + esc(r.plat || 'Ton repas') + '</b>' + (r.confiance ? '<span>confiance ' + esc(r.confiance) + '</span>' : '') + '</div>' +
        ((r.items || []).length ? '<div class="group">' + r.items.map(i => '<div class="cell"><div class="grow"><div class="t small">' + esc(i.nom || '') + '</div><div class="s">' + (i.grammes ? Math.round(i.grammes) + ' g · ' : '') + 'P ' + fmtN(+i.p || 0, 0) + ' · G ' + fmtN(+i.g || 0, 0) + ' · L ' + fmtN(+i.l || 0, 0) + '</div></div><b>' + fmtInt(+i.kcal || 0) + '</b></div>').join('') + '</div>' : '') +
        '<div class="grid2 mt"><label class="f"><span>kcal</span><input type="number" inputmode="numeric" id="ai-k" value="' + Math.round(+t.kcal || 0) + '"></label><label class="f"><span>Protéines</span><input type="number" inputmode="numeric" id="ai-p" value="' + Math.round(+t.p || 0) + '"></label><label class="f"><span>Glucides</span><input type="number" inputmode="numeric" id="ai-g" value="' + Math.round(+t.g || 0) + '"></label><label class="f"><span>Lipides</span><input type="number" inputmode="numeric" id="ai-l" value="' + Math.round(+t.l || 0) + '"></label></div>' +
        ((r.alertes || []).filter(Boolean).length ? '<div class="alert-red"><span>⚠️</span><div><b>À vérifier : ' + esc(r.alertes.join(', ')) + '</b></div></div>' : '') +
        (r.conseil ? '<div class="tip small">' + esc(r.conseil) + '</div>' : '') +
        '<div class="impact"><b>Il te restera ≈ ' + fmtInt(L.kcal - (+t.kcal || 0)) + ' kcal aujourd\'hui</b></div>' +
        '<button class="btn orange block" data-a="ai-add">Ajouter à ma journée</button>';
    }
    openSheet(h, 'photo');
  }
  /* =====================================================================
   * V4.4 — « + Logger » façon Letterboxd : mode de préparation, quantité, heure, note, ❤️, mémo, photo
   * ===================================================================== */
  function logBtn(date, slot, small) {
    const r = state.days[date]; const lg = r && r.log && r.log[slot];
    if (r && r.postponed && r.postponed[slot]) return '<span class="log-chip post">⏭ demain</span>';
    if (r && r.skip && r.skip[slot]) return '<button class="log-chip done" data-a="eat" data-date="' + date + '" data-slot="' + slot + '">' + ic('plate') + ' hors-plan</button>';
    if (lg) return '<button class="log-chip done" data-a="log-open" data-date="' + date + '" data-slot="' + slot + '">' + ic('check') + ' ' + (lg.stars ? '★'.repeat(lg.stars) : 'Noté') + (lg.fav ? ' ❤️' : '') + (lg.pct && lg.pct !== 100 ? ' · ' + lg.pct + ' %' : '') + '</button>';
    if (r && r.eaten && r.eaten[slot]) return '<button class="log-chip done" data-a="log-open" data-date="' + date + '" data-slot="' + slot + '">' + ic('check') + ' Mangé</button>';
    if (isV5()) return '<button class="log-btn' + (small ? ' sm' : '') + '" data-a="eat-planned" data-date="' + date + '" data-slot="' + slot + '">Mangé ✓</button>'; // V5.1 : un seul nom, 1 tap
    return '<button class="log-btn' + (small ? ' sm' : '') + '" data-a="log-open" data-date="' + date + '" data-slot="' + slot + '">+ Noter</button>';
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
    let h = '<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><div class="kicker">' + esc(SLOT_NAMES[slot]) + ' · ' + esc(fmtDayDate(date)) + '</div><h2>' + esc(mealTitle(meal)) + '</h2>' +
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
      '<button class="btn orange block mt" data-a="log-save">' + (prev ? 'Mettre à jour' : '✓ Valider : mangé') + '</button>' +
      (prev || r.eaten[slot] ? '<button class="btn gray block" data-a="meal-unlog" data-date="' + date + '" data-slot="' + slot + '">Annuler : pas encore mangé</button>' : '');
    openSheet(h, 'log');
  }
  function unlog(date, slot) {
    const r = dayRec(date); const lg = r.log && r.log[slot];
    if (lg) {
      if (lg.mode === 'reheat') { const lo = (state.fridge || []).find(f => f.id === lg.lo); if (lo) lo.used = false; applyInventory(date, slot, -1, 'reheat'); } // V5.8 (V57-01) : le reste revient dans le stock
      else {
        applyInventory(date, slot, -1);
        // reste pas encore mangé → il disparaît (le souper annulé retire aussi son lot « Reste ») ; déjà mangé → on le garde (le dîner reste loggé)
        if (lg.mode === 'batch' && lg.lo) { const lo = state.fridge.find(f => f.id === lg.lo); if (lo && !lo.used) { markConsumedFor(lo.for.date, lo.for.slot, -1); state.fridge = state.fridge.filter(f => f !== lo); } }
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
    if (L.mode === 'reheat') { const lo = leftoverFor(date, slot); if (lo) { lo.used = true; entry.lo = lo.id; } applyInventory(date, slot, 1, 'reheat'); } // V5.8 (V57-01) : le réchauffé mange le lot « Reste »
    else {
      const bt = L.mode === 'batch' && batchTarget(meal, date);
      applyInventory(date, slot, 1, bt ? 'batch' : 'fresh');
      if (bt) {
        const lo = { id: 'lo-' + Date.now(), tpl: meal.tpl.id, name: mealTitle(meal), from: { date, slot }, for: bt, at: Date.now(), used: false };
        // V5.8 (V57-01) : on ne « mange » plus le dîner de demain maintenant (ça consommait le reste à peine créé) :
        // ses ingrédients sont déjà comptés dans le souper ×2, et le lot « Reste » part quand le dîner de demain est coché.
        state.fridge.push(lo); entry.lo = lo.id; markConsumedFor(bt.date, bt.slot, 1);
      }
    }
    if (L.photoTmp) { try { await PhotoDB.put('log-' + date + '-' + slot, L.photoTmp); if (PHOTO_URLS['log-' + date + '-' + slot]) URL.revokeObjectURL(PHOTO_URLS['log-' + date + '-' + slot]); PHOTO_URLS['log-' + date + '-' + slot] = URL.createObjectURL(L.photoTmp); entry.photo = true; } catch (e) { } }
    else if (L.photo) entry.photo = true;
    r.log[slot] = entry; r.eaten[slot] = true;
    if (r.skip) delete r.skip[slot]; if (r.postponed) delete r.postponed[slot]; if (r.missed) delete r.missed[slot];
    if (L.fav) state.favs[meal.tpl.id] = true; else delete state.favs[meal.tpl.id];
    state.fridge = (state.fridge || []).filter(x => !x.used || daysBetween(x.for.date, todayISO()) < 14);
    state.ui._log = null; save(true); closeSheet(); render(); Haptic.tap();
    toast('✓ ' + SLOT_NAMES[slot] + ' noté' + (entry.lo && L.mode === 'batch' ? ' · reste prêt au frigo pour demain' : '') + (entry.pct !== 100 ? ' (' + entry.pct + ' %)' : ''));
  }
  /* ---------- Journal des repas ---------- */
  function openJournal() {
    const days = Object.keys(state.days).filter(d => state.days[d].log && Object.keys(state.days[d].log).length).sort().reverse();
    const favs = Object.keys(state.favs).filter(k => state.favs[k]).map(k => DINNERS.find(d => d.id === k) || BREAKFASTS.find(d => d.id === k) || SNACKS.find(d => d.id === k)).filter(Boolean);
    let h = '<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>📖 Journal des repas</h2>';
    if (favs.length) h += '<div class="sec-title"><b>❤️ Mes favoris</b><span>privilégiés dans les prochains plannings</span></div><div class="chips">' + favs.map(t => '<span class="chip on">' + esc(t.n.split(',')[0]) + '</span>').join('') + '</div>';
    if (!days.length) h += '<div class="card small muted">Aucun repas noté pour l\'instant. Touche « + Noter » sur un repas.</div>';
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
  /* ---------- Scanner ---------- */
  function scanHTML() {
    return '<div class="full" style="background:#000"><div class="full-top" style="background:rgba(0,0,0,.6);border:0;color:#fff"><button class="icon-btn" style="background:rgba(255,255,255,.2);color:#fff" data-a="ov-close">' + ic('x') + '</button><div class="ttl"><b>Scanner un code-barres</b><span style="color:#ccc">EAN-13 ou EAN-8</span></div></div>' +
      '<div class="scan-wrap"><video id="scan-video" playsinline muted autoplay></video><div class="scan-frame" id="scan-frame"></div><div class="scan-msg" id="scan-msg">Place le code-barres dans le cadre, à 10–15 cm.</div><div class="scan-tools" id="scan-tools"></div></div>' +
      '<div style="padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:#111;display:flex;gap:8px"><label class="btn gray grow" style="position:relative;color:#fff;background:#333">📷 Photo du code<input type="file" accept="image/*" capture="environment" data-c="scanphoto" style="position:absolute;inset:0;opacity:0"></label><button class="btn gray grow" style="color:#fff;background:#333" data-a="scan-manual">︎ Saisir</button></div></div>';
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
    if (purpose === 'verify') { // V5.1 : on rattache le code scanné à un produit du catalogue
      if (catId) { openProduct(catId); return; }
      if (!off) { toast('Produit absent d\'Open Food Facts : ouvre-le dans la liste et recopie l\'étiquette.'); openVerify(); return; }
      state.ui._off = Object.assign({ target: null }, off); showOffResult(); return;
    }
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
    let h = '<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button>';
    h += '<div class="ph" style="aspect-ratio:auto;height:190px">' + (im ? '<img src="' + esc(im) + '" alt="" onerror="this.remove()">' : '<span style="font-size:var(--t-34)">' + FT[t].icon + '</span>') + '</div>';
    h += '<div class="row mt"><span class="chip on">' + FT[t].icon + ' ' + FT[t].label + '</span>' + (f.ns ? nsBadge(String(f.ns).toUpperCase()) : '') + (f.nova ? '<span class="pill">NOVA ' + f.nova + '</span>' : '') + '</div>';
    h += '<h2 class="mt">' + esc(f.name || 'Produit ' + code) + '</h2><div class="muted small">' + esc(f.brand || '') + (f.quantity ? ' · ' + esc(f.quantity) : '') + ' · ' + esc(code) + '</div>';
    h += offDietAlert(f);
    h += '<div class="row mt"><button class="btn orange grow" data-a="food-eat" data-code="' + code + '">' + (drink ? '🥤 Je le bois' : '🍽 Je le mange') + ' maintenant</button></div>' +
      '<div class="row mt"><button class="btn gray grow" data-a="food-integrate" data-code="' + code + '">' + ic('pot') + ' Intégrer à mes repas</button><button class="btn gray" data-a="food-edit" data-code="' + code + '">' + ic('edit') + '</button></div>';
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
    h += '<div class="row mt"><button class="btn gray grow" data-a="food-assoc" data-code="' + code + '">Associer à un produit du catalogue</button><button class="btn red" data-a="food-del" data-code="' + code + '">' + ic('trash') + '</button></div>';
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
      '<div class="small mt">' + (im.left >= 0 ? 'Avec tes repas encore prévus, il te restera <b>' + fmtInt(im.left) + ' kcal</b> aujourd\'hui.' : 'Avec tes repas prévus : <b>' + fmtInt(-im.left) + ' kcal</b> au-dessus de ta cible. Je peux alléger tes féculents restants.') +
      (im.kcal > 30 ? ' Pour compenser : ≈ <b>' + fmtInt(im.steps) + ' pas</b> en plus.' : '') + '</div></div>';
  }
  function openPortion(code, g) {
    const f = foodsState()[code]; if (!f) return; const drink = isDrinkFood(f); const u = drink ? 'ml' : 'g';
    const P = portionsFor(f); g = g || (P[0] ? P[0][1] : 100); state.ui._portion = { code, g };
    const n = f.nutri || {}; const hyd = drink && (n.sugars == null || n.sugars <= 2.5) && !/en:alcoholic/.test((f.cats || []).join(' ')) && foodType(f) !== 'laitier';
    openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>' + FT[foodType(f)].icon + ' ' + esc(f.name || 'Produit') + '</h2><div class="small muted">' + esc(f.brand || '') + ' · ' + (n.kcal != null ? fmtN(n.kcal, 0) + ' kcal / 100 ' + u : 'valeurs inconnues') + '</div>' + offDietAlert(f) +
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
    if (pr.excl) { openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>Intégration bloquée</h2>' + offDietAlert(f) + '<div class="small">Ce produit déclenche une alerte rouge : il n\'est jamais proposé dans tes repas.</div>'); return; }
    const role = t === 'proteine' || t === 'laitier' ? 'P' : t === 'feculent' ? 'C' : t === 'legume' ? 'V' : t === 'gras' ? 'F' : null;
    const ids = {}; const DAIRY = ['laitier-sl', 'laitier-maigre', 'yaourt', 'lait'];
    const fits = it => { if (!role || it.role !== role || it.id === id || (CAT_INDEX[it.id] && CAT_INDEX[it.id].user)) return false; const g = it.pr && it.pr.g; if (t === 'laitier') return DAIRY.indexOf(g) >= 0; if (t === 'proteine') return DAIRY.indexOf(g) < 0; return true; };
    // la clé de remplacement est l'ingrédient d'origine de la recette (avant un éventuel « meilleur choix » automatique)
    plan.days.forEach(d => d.meals.forEach(m => m.items.forEach(it => { if (fits(it)) { const k = it.replaced || it.id; (ids[k] = ids[k] || { cur: it.id, uses: new Set() }).uses.add(m.tpl.n); } })));
    const subsTo = Object.keys(userSubs(state)).filter(k => { const s = userSubs(state)[k]; return s && s.id === id; });
    let h = '<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>🍳 Intégrer « ' + esc(f.name || code) + ' »</h2><div class="small muted">' + FT[t].icon + ' ' + FT[t].label + ' · ' + fmtN((f.nutri || {}).kcal || 0, 0) + ' kcal · P ' + fmtN((f.nutri || {}).p || 0, 1) + ' g / 100 ' + (isDrinkFood(f) ? 'ml' : 'g') + '</div>';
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
    h += '<div class="sec-title"><b>Liste de courses</b></div>' + (inList ? '<div class="alert-ok"><span>🛒</span><div>Dans ta liste de la semaine (' + inList + ' ' + unit + '). <button class="link-btn" data-a="food-shop" data-code="' + code + '" data-g="0">retirer</button></div></div>' : '<button class="btn gray block" data-a="food-shop" data-code="' + code + '" data-g="' + (f.packG || f.prodQ || 100) + '">' + ic('cart') + ' Ajouter 1 paquet à ma liste</button>');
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
    openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>⭐ Mes aliments</h2><div class="small muted">Tout ce que tu as scanné ou saisi. Sauvegardé dans l\'export 💾.</div>' +
      '<div class="row mt"><button class="btn orange grow" data-a="scan-open" data-for="food">' + ic('scan') + ' Scanner un article</button><button class="btn gray" data-a="food-new">' + ic('edit') + ' Saisir</button></div>' +
      '<div class="row mt"><input id="food-ean" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="…ou tape le code-barres" class="grow"><button class="btn sm" data-a="food-lookup">Chercher</button></div>' + foodsListHTML() +
      (codes.length ? '<div class="group mt">' + codes.map(c => { const f = F[c]; const t = foodType(f); return '<button class="cell tap" data-a="food-open" data-lp="food" data-code="' + c + '"><span class="thumb">' + (f.imgSmall ? '<img src="' + esc(f.imgSmall) + '" alt="" onerror="this.parentNode.textContent=\'' + FT[t].icon + '\'">' : FT[t].icon) + '</span><div class="grow"><div class="t small">' + esc(f.name || c) + (f.alertRed ? ' <span class="b red">⛔</span>' : '') + '</div><div class="s">' + FT[t].label + ' · ' + fmtN((f.nutri || {}).kcal || 0, 0) + ' kcal/100</div></div><span class="chev">›</span></button>'; }).join('') + '</div>' : '<div class="card center mt"><div style="font-size:var(--t-34)">▦</div><div class="small muted">Scanne n\'importe quel aliment ou boisson : il est analysé et rangé ici.</div></div>'), 'foods');
  }
  /* =====================================================================
   * V5.0 — BOUTON « + » : toutes les façons d'enregistrer, la plus rapide en haut, avec un panier
   * ===================================================================== */
  function slotByTime() { const m = nowMin(); return m < 10.5 * 60 ? 'pdj' : m < 14.5 * 60 ? 'dej' : m < 17.5 * 60 ? 'col' : 'din'; }
  const SLOTS5 = [['pdj', 'Déjeuner'], ['dej', 'Dîner'], ['col', 'Collation'], ['din', 'Souper'], ['extra', 'Hors repas']];
  function foodIndex() {
    const key = Object.keys(foodsState()).length + '|' + (state.myRecipes || []).length + '|' + (state.foodsV || 0) + '|' + JSON.stringify(state.macroOverrides || {}).length;
    if (!_f5 || _f5key !== key) { _f5 = FOOD5.buildIndex({ catalogue: CATALOGUE.map(p => getProduct(p.id, state) || p), microOf: p => { const r = fullNutrition(p).rows; return [r.sugars, r.sat, r.fiber, r.salt]; }, outDb: OUT_DB, userFoods: foodsState(), myRecipes: state.myRecipes || [] }); _f5key = key; }
    return _f5;
  }
  /* V5.1 — sucres, saturés, fibres, sel : affichés quand la source les donne, jamais un faux 0 */
  const MX_LAB = ['sucres', 'saturés', 'fibres', 'sel'];
  /* V5.1 — vérifier mes produits Delhaize : scanner ou recopier l'étiquette → badge Étiquette */
  function verifyStats() {
    const list = CATALOGUE.filter(p => !p.hidden && !p.user && isAllowed(p));
    const st = id => { const pr = getProduct(id, state); return pr.ms === 'label' ? 'label' : pr.ms === 'off' ? 'comm' : 'est'; };
    return { list, st, done: list.filter(p => st(p.id) === 'label').length };
  }
  function verifyCardHTML() {
    const V = verifyStats();
    return '<div class="sec-title"><b>🏷 Précision de tes produits</b></div><button class="card wcard tapcard" data-a="verify-open"><div class="row"><div class="grow"><b class="tab">' + V.done + ' / ' + V.list.length + ' produits vérifiés sur l\'étiquette</b><div class="xs muted">Scanne le code-barres ou recopie l\'étiquette de ce que tu achètes : tes calories deviennent exactes (badge Étiquette).</div></div><span class="chev">›</span></div><div class="pbar5"><i style="width:' + Math.round(V.done / Math.max(1, V.list.length) * 100) + '%"></i></div></button>';
  }
  function openVerify() {
    const V = verifyStats(); const used = new Set();
    (plan ? plan.days : []).forEach(d => d.meals.forEach(m => m.items.forEach(it => { if (it.role !== 'S') used.add(it.id); })));
    const order = { est: 0, comm: 1, label: 2 };
    const rows = V.list.slice().sort((a, b) => (used.has(b.id) - used.has(a.id)) || (order[V.st(a.id)] - order[V.st(b.id)]) || a.n.localeCompare(b.n));
    const B = { label: '<span class="cb label">Étiquette ✓</span>', comm: '<span class="cb comm">Communauté</span>', est: '<span class="cb est">Estimé</span>' };
    openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>🏷 Vérifier mes produits</h2><div class="small"><b class="tab">' + V.done + ' / ' + V.list.length + '</b> vérifiés. Pendant tes 2 ou 3 prochaines courses, scanne chaque produit (▦) ou recopie son tableau « pour 100 g ». Les produits de cette semaine sont en haut.</div>' +
      '<button class="btn block mt" data-a="scan-open" data-for="verify">' + ic('scan') + ' Scanner un produit</button>' +
      '<div class="group mt">' + rows.map(p => '<button class="cell tap" data-a="prod" data-id="' + p.id + '"><div class="grow"><div class="t small">' + esc(pn(p.n)) + '</div><div class="s">' + (used.has(p.id) ? 'dans ton plan cette semaine' : esc(p.u || '')) + '</div></div>' + B[V.st(p.id)] + '</button>').join('') + '</div>', 'verify');
  }
  function cart() { return state.ui._cart = state.ui._cart || []; }
  function plusCtx() { return state.ui._plus = state.ui._plus || { slot: slotByTime(), date: todayISO(), mode: null }; }
  function confBadge(c) { return '<span class="cb ' + c.k + '">' + c.t + '</span>'; }
  function openPlus(opts) {
    const P = plusCtx(); if (opts) Object.assign(P, opts);
    const date = P.date; const pd = planDayFor(date); const rec = dayRec(date);
    const todo = pd ? pd.meals.filter(m => !rec.eaten[m.slot] && !(rec.postponed && rec.postponed[m.slot])) : [];
    let h = '<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>Ajouter</h2>' +
      '<div class="slot-grid">' + SLOTS5.map(s => '<button class="' + (P.slot === s[0] ? 'on' : '') + (s[0] === 'extra' ? ' wide' : '') + '" data-a="plus-slot" data-v="' + s[0] + '">' + s[1] + '</button>').join('') + '</div>';
    if (todo.length) h += '<div class="sec-title"><b>Repas prévu</b><span>1 tap</span></div><div class="group">' + todo.map(m => '<div class="cell"><div class="grow"><div class="t small">' + esc(SLOT_NAMES[m.slot]) + ' · ' + esc(mealTitle(m)) + '</div><div class="s">' + r0(m.mac.kcal) + ' kcal · P ' + r0(m.mac.p) + ' g</div></div><button class="btn sm nowrap" data-a="eat-planned" data-date="' + date + '" data-slot="' + m.slot + '">Mangé ✓</button></div>').join('') + '</div>';
    h += habitsHTML(); // V5.5 (C-02)
    const recents = recentFoods(P.slot);
    if (recents.length) h += '<div class="sec-title"><b>Récents & favoris</b><span>' + esc(SLOT_NAMES[P.slot] || 'hors repas') + '</span></div><div class="chips">' + recents.map((x, i) => '<button class="chip" data-a="plus-recent" data-i="' + i + '">' + (x.fav ? '❤️ ' : '') + esc(x.name.slice(0, 32)) + ' · ' + fmtInt(x.kcal) + '</button>').join('') + '</div>';
    h += '<div class="sec-title"><b>Autres façons</b></div><div class="modes">' + [
      ['search', '🔍', 'Recherche', 'tolère les fautes'], ['scan', '▦', 'Code-barres', 'produit emballé'], ['text', '🎙', 'Voix / texte', '« 200 g de poulet… »'], ['photo', '📸', 'Photo du plat', 'IA, confiance affichée'],
      ['label', '🏷', 'Étiquette', 'tableau nutritionnel'], ['recipe', '🍲', 'Recette maison', 'au poids cuit'], ['quick', '⚡', 'Ajout rapide', 'kcal, macros, fourchette'], ['copy', '📋', 'Copier', 'un repas d\'un autre jour'],
      ['table', '🍽', 'À table / resto', 'quoi choisir'], ['out', '🍣', 'Hors-plan', 'sushis, plats belges'], ['water', '💧', 'Eau', '+1 verre'], ['more', '⌚', 'Balance, Siri…', 'limites iPhone']
    ].map(m => '<button class="mode" data-a="plus-mode" data-v="' + m[0] + '"><span class="mi">' + m[1] + '</span><b>' + m[2] + '</b><small>' + m[3] + '</small></button>').join('') + '</div>';
    h += cartHTML();
    openSheet(h, 'plus');
  }
  function cartHTML() {
    const c = cart(); if (!c.length) return '';
    const T = c.reduce((t, x) => ({ kcal: t.kcal + x.kcal, p: t.p + x.p, c: t.c + x.c, f: t.f + x.f }), { kcal: 0, p: 0, c: 0, f: 0 });
    const P = plusCtx();
    const needOil = c.some(x => x.oilHint) && !c.some(x => /huile/i.test(x.name));
    return '<div class="cart"><div class="row"><b class="grow">🧺 Panier · ' + c.length + ' ligne' + (c.length > 1 ? 's' : '') + '</b><span class="small">' + fmtInt(T.kcal) + ' kcal · P ' + r0(T.p) + ' g</span></div>' +
      c.map((x, i) => '<div class="cart-l"><span class="grow small">' + esc(x.name) + (x.g ? ' · ' + fmtN(x.g, 0) + ' g' : '') + (x.range ? ' <span class="cb est">' + fmtInt(x.range[0]) + '–' + fmtInt(x.range[1]) + '</span>' : '') + ' ' + confBadge(x.conf || FOOD5.CONF.est) + '</span><b class="small">' + fmtInt(x.kcal) + '</b><button class="mini" data-a="cart-del" data-i="' + i + '" aria-label="Retirer">' + ic('x') + '</button></div>').join('') +
      (needOil ? '<button class="chip mt" data-a="cart-oil">Huile de cuisson ? +1 c. à café (4 g · 36 kcal)</button>' : '') +
      (c.some(cartBig) ? '<div class="t5-big mt" role="alert"><span class="small">⚠️ ' + c.filter(cartBig).map(x => '<b>' + esc(x.name) + '</b> : ' + (x.g ? fmtN(x.g, 0) + ' g · ' : '') + fmtInt(x.kcal) + ' kcal').join(' ; ') + '. C\'est beaucoup pour une seule ligne : vérifie, ou supprime-la avec ✕.</span>' + (state.ui._cartBigAsk ? '<button class="btn sm mt" data-a="cart-commit-force">Oui, c\'est juste : valider quand même</button>' : '') + '</div>' : '') +
      '<button class="btn orange block mt" data-a="cart-commit">Valider dans « ' + esc((SLOTS5.find(s => s[0] === P.slot) || [0, 'Hors repas'])[1]) + ' »</button></div>';
  }
  function addToCart(item) { cart().push(item); Haptic.tap(); }
  function entryFromFood(e, g, unit, qty) {
    const mac = FOOD5.macrosFor(e, g);
    return { name: e.n, g, unit: unit || 'g', qty: qty || g, kcal: mac.kcal, p: mac.p, c: mac.c, f: mac.f, conf: e.conf, key: e.key, x: e.x ? e.x.map(v => v == null ? null : Math.round(v * g) / 100) : null, oilHint: (e.cat === 'viande' || e.cat === 'poisson') && e.state === 'cuit' };
  }
  function cartBig(x) { return !x.okBig && ((x.kcal || 0) > FOOD5.BIG_KCAL || ((x.g || 0) > FOOD5.BIG_G && (x.kcal || 0) > 150)); }
  function commitCart(force) {
    const P = plusCtx(); const r = dayRec(P.date); const c = cart(); if (!c.length) return;
    // V5.2 (N1-01, N1-02) : une ligne au-delà de 2 000 kcal ou 1 kg demande une confirmation avant d'entrer dans le journal
    if (!force && c.some(cartBig)) { state.ui._cartBigAsk = true; refreshNamedSheet(); toast('Vérifie la ligne signalée ⚠️ avant de valider.'); return; }
    state.ui._cartBigAsk = false;
    const ids = [];
    c.forEach(x => { const id = 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); ids.push(id); r.extras.push({ id, slot: x.copySlot || P.slot, x: x.x || null, name: x.name, g: x.g || null, unit: x.unit || null, kcal: x.kcal, p: x.p, c: x.c, f: x.f, conf: (x.conf || FOOD5.CONF.est).k, key: x.key || null, range: x.range || null, ts: Date.now() }); });
    if (P.skipSlot) { r.skip = r.skip || {}; r.skip[P.skipSlot] = true; r.eaten[P.skipSlot] = true; P.skipSlot = null; }
    const n = c.length; const T = c.reduce((s, x) => s + x.kcal, 0);
    state.ui._cart = []; save(true); closeSheet(); render();
    undoToast('✓ ' + n + ' ligne' + (n > 1 ? 's' : '') + ' · ' + fmtInt(T) + ' kcal ajoutée' + (n > 1 ? 's' : ''), () => { const rr = dayRec(P.date); rr.extras = rr.extras.filter(x => ids.indexOf(x.id) < 0); save(true); render(); });
  }
  /* Annuler pendant 5 secondes */
  function undoToast(msg, undo) {
    const t = $('#toast'); t.innerHTML = esc(msg) + ' <button class="undo-btn" data-a="undo">Annuler</button>'; t.classList.remove('hidden');
    state.ui._undo = undo; clearTimeout(toast._t); toast._t = setTimeout(() => { t.classList.add('hidden'); state.ui._undo = null; }, 5000);
  }
  /* Récents / fréquents / favoris, triés selon le moment de la journée */
  function recentFoods(slot) {
    const map = {}; const today = todayISO();
    for (let i = 0; i < 30; i++) {
      const d = addDays(today, -i); const r = state.days[d]; if (!r || !r.extras) continue;
      r.extras.forEach(x => { if (!x.name || x.kcal == null) return; const k = (x.key || x.name).toLowerCase(); const m = map[k] = map[k] || { name: x.name, kcal: x.kcal, p: x.p || 0, c: x.c || 0, f: x.f || 0, g: x.g, unit: x.unit, key: x.key, conf: x.conf, n: 0, slotN: 0, last: d }; m.n++; if (x.slot === slot) m.slotN++; });
    }
    const favs = state.favFoods || {};
    return Object.values(map).map(m => Object.assign(m, { fav: !!favs[(m.key || m.name).toLowerCase()] })).sort((a, b) => (b.fav - a.fav) || (b.slotN - a.slotN) || (b.n - a.n)).slice(0, 10);
  }
  function foodBoost() {
    const key = todayISO() + '|' + (state.savedAt || 0);
    if (_boost && _boostKey === key) return _boost;
    const plan_ = new Set(), recent = {}, favs = state.favFoods || {};
    try { plan.days.forEach(d => d.meals.forEach(m => m.items.forEach(it => plan_.add(it.id)))); } catch (e) { }
    Object.keys((state.week && state.week.shopExtra) || {}).forEach(id => plan_.add(id));
    Object.keys(state.inventory || {}).forEach(id => { if ((state.inventory[id] || {}).g > 0) plan_.add(id); });
    for (let i = 0; i < 30; i++) { const r = state.days[addDays(todayISO(), -i)]; if (r && r.extras) r.extras.forEach(x => { const k = (x.key || x.name || '').toLowerCase(); recent[k] = (recent[k] || 0) + 1; }); }
    _boostKey = key;
    return (_boost = e => { const k = e.key.toLowerCase(); return (favs[k] || favs[(e.n || '').toLowerCase()] ? 3 : 0) + (e.src === 'cat' && plan_.has(e.id) ? 6 : 0) /* V5.3 (N3-08) : 2,5 → 6, tes produits du plan passent devant « Poulet rôti » ou « Riz cuit » */ + Math.min(2, (recent[k] || 0) * 0.5); });
  }
  /* --- Recherche --- */
  function openSearch(q) {
    const S = state.ui._srch = state.ui._srch || { q: '', f: 'all' };
    if (q != null) S.q = q;
    const res = FOOD5.search(foodIndex(), S.q, S.f, 30, foodBoost());
    let h = '<button class="icon-btn sheet-close" data-a="plus-back" aria-label="Retour">' + ic('chevL') + '</button><h2>Recherche</h2><input type="search" id="s5-q" class="grow" value="' + esc(S.q) + '" placeholder="Poulet, skyr, cramique…" data-c="s5-q" autocomplete="off">' +
      '<div class="chips mt">' + [['all', 'Tout'], ['label', 'Étiquette / vérifié'], ['delhaize', 'Delhaize'], ['mine', 'Mes aliments']].map(x => '<button class="chip ' + (S.f === x[0] ? 'on' : '') + '" data-a="s5-f" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
      '<div class="group mt" id="s5-res">' + searchRows(res) + '</div><div class="xs muted mt">Recherche sans accents, tolère les fautes de frappe. Tes produits (plan, favoris, derniers ajouts) passent en premier.</div>' + cartHTML();
    openSheet(h, 'search');
  }
  function searchRows(res) {
    if (!res.length) return '<div class="cell small muted">Rien trouvé. Essaie un autre mot, scanne le code-barres ou fais un ajout rapide.</div>';
    return res.map(e => '<button class="cell tap" data-a="food5" data-k="' + esc(e.key) + '"><div class="grow"><div class="t small">' + esc(pn(e.n)) + '</div><div class="s">' + fmtInt(e.m[0]) + ' kcal · P ' + fmtN(e.m[1], 1) + ' · G ' + fmtN(e.m[2], 1) + ' · L ' + fmtN(e.m[3], 1) + ' /100 g' + (e.coh.ok ? '' : ' · <span class="warnc">⚠ valeurs incohérentes</span>') + '</div></div>' + confBadge(e.conf) + '</button>').join('');
  }
  /* --- Fiche aliment + quantité --- */
  function openFood5(key) {
    const e = foodIndex().find(x => x.key === key); if (!e) return;
    const F = state.ui._f5d && state.ui._f5d.key === key ? state.ui._f5d : (state.ui._f5d = { key, unit: Object.keys(e.units).find(u => u !== 'g') || 'g', qty: 1 });
    if (F.unit === 'g' && F.qty === 1) F.qty = 100;
    const g = FOOD5.toGrams(e, F.qty, F.unit); const mac = FOOD5.macrosFor(e, g);
    const twin = e.twin && foodIndex().find(x => x.key === e.twin);
    const cp = FOOD5.costPer100P(e);
    let h = '<button class="icon-btn sheet-close" data-a="plus-back">' + ic('chevL') + '</button><div class="row"><h2 class="grow">' + esc(pn(e.n)) + '</h2>' + confBadge(e.conf) + '</div>' +
      '<div class="xs muted">Source : ' + esc(e.srcTxt) + (e.coh.ok ? ' · ✓ kcal cohérentes avec les macros' : ' · ⚠ kcal annoncées ' + fmtInt(e.m[0]) + ' ≠ ' + e.coh.calc + ' calculées : vérifie l\'étiquette') + '</div>' +
      (twin ? '<div class="seg mt">' + ['cru', 'cuit'].map(s => '<button class="' + (e.state === s ? 'on' : '') + '" data-a="food5" data-k="' + esc(e.state === s ? e.key : twin.key) + '">' + (s === 'cru' ? 'Cru (pesé avant cuisson)' : 'Cuit (pesé dans l\'assiette)') + '</button>').join('') + '</div>' : '') +
      '<div class="row mt"><div class="big-stepper grow"><button data-a="f5-step" data-d="-1">' + ic('minus') + '</button><input type="number" inputmode="decimal" step="any" id="f5-qty" value="' + F.qty + '" data-c="f5-qty"><button data-a="f5-step" data-d="1">+</button></div></div>' +
      '<div class="chips">' + Object.keys(e.units).concat(['c. à soupe', 'c. à café'].filter(u => !e.units[u] && /sauce|gras|divers/.test(e.cat || ''))).map(u => '<button class="chip ' + (F.unit === u ? 'on' : '') + '" data-a="f5-unit" data-v="' + esc(u) + '">' + esc(u) + '</button>').join('') + '</div>' +
      (F.unit !== 'g' ? '<div class="xs muted">' + fmtN(F.qty, 1) + ' ' + esc(F.unit) + ' = ' + fmtN(g, 0) + ' g</div>' : '') +
      '<div class="stat4 mt"><div><b>' + fmtInt(mac.kcal) + '</b><span>kcal</span></div><div><b>' + fmtN(mac.p, 1) + '</b><span>prot.</span></div><div><b>' + fmtN(mac.c, 1) + '</b><span>gluc.</span></div><div><b>' + fmtN(mac.f, 1) + '</b><span>lip.</span></div></div>' +
      '<div class="xs muted mt">Densité : ' + FOOD5.protDensity(e) + ' g de protéines / 100 kcal' + (cp ? ' · ' + euro(cp) + ' pour 100 g de protéines' : '') + ' · micronutriments : non mesurés dans cette source</div>' + microLine(e, g) +
      (e.fl && e.fl.length ? '<div class="alert-or mt"><span>⚠️</span><div>' + (e.fl.indexOf('alm') >= 0 ? 'Contient des amandes. ' : '') + (e.fl.indexOf('lac') >= 0 ? 'Riche en lactose. ' : '') + (e.fl.indexOf('mush') >= 0 ? 'Contient des champignons.' : '') + '</div></div>' : '') +
      '<button class="btn orange block mt" data-a="f5-add">' + ic('plus') + ' Ajouter au panier</button><button class="link-btn mt" data-a="f5-fav">' + ((state.favFoods || {})[e.key.toLowerCase()] ? '❤️ Retirer des favoris' : '🤍 Mettre en favori') + '</button>' + cartHTML();
    openSheet(h, 'food5');
  }
  /* --- Texte libre / voix --- */
  function openText5() {
    const T = state.ui._t5 = state.ui._t5 || { text: '', res: [] };
    let h = '<button class="icon-btn sheet-close" data-a="plus-back" aria-label="Retour">' + ic('chevL') + '</button><h2>🎙 Voix ou texte</h2><div class="small muted">Dicte avec le micro du clavier ou écris : « 200 g de poulet cru, 80 g de riz cru, une cuillère à soupe d\'huile, 1/2 avocat ».</div>' +
      '<textarea id="t5-text" rows="3" class="mt" data-c="t5-text">' + esc(T.text) + '</textarea><div class="row"><button class="btn grow" data-a="t5-parse">Analyser</button>' + (window.webkitSpeechRecognition || window.SpeechRecognition ? '<button class="btn tint" data-a="t5-voice">' + ic('mic') + ' Parler</button>' : '') + '</div>';
    if (T.res.length) {
      const pending = T.res.filter(x => x.e && (x.ask || x.unk || (x.big && !x.okBig))).length;
      h += '<div class="group mt">' + T.res.map((x, i) => {
        if (!x.e) return '<div class="cell small">❔ « ' + esc(x.text) + ' » non reconnu · <a data-a="t5-search" data-i="' + i + '">chercher</a></div>';
        const alt = x.alt && x.alt.length ? ' · autre : ' + x.alt.map((a, j) => '<a data-a="t5-alt" data-i="' + i + '" data-j="' + j + '">' + esc(pn(a.n)) + '</a>').join(', ') : '';
        // V5.2 (N2-12) : cru ou cuit, demandé avec 2 boutons quand la phrase ne le dit pas
        const ask = x.ask ? '<div class="t5-ask"><span class="small"><b>Pesé cru ou cuit ?</b> (' + fmtN(x.g, 0) + ' g)</span><div class="row"><button class="btn sm" data-a="t5-st" data-i="' + i + '" data-v="cru">Cru</button><button class="btn sm" data-a="t5-st" data-i="' + i + '" data-v="cuit">Cuit</button></div></div>' : '';
        // V5.2 (N1-01, N1-02) : au-delà de 2 000 kcal ou 1 kg sur une ligne, confirmation obligatoire
        const big = x.big && !x.okBig ? '<div class="t5-big" role="alert"><span class="small">⚠️ <b>' + fmtN(x.g, 0) + ' g · ' + fmtInt(x.mac.kcal) + ' kcal</b> sur une seule ligne : c\'est bien ça ?</span><div class="row"><button class="btn sm" data-a="t5-okbig" data-i="' + i + '">Oui, c\'est juste</button><button class="btn sm tint" data-a="t5-edit" data-i="' + i + '">Corriger le poids</button></div></div>' : '';
        // V5.3 (V52-02, V52-06) : unité inconnue pour cet aliment (« une boîte », « une assiette ») ou cuillère sans précision : on demande
        const UNK_Q = { 'cuillère': 'Quelle cuillère ?', 'boîte': 'Combien pèse la boîte (égouttée) ?', 'assiette': 'Combien pèse l\'assiette ?', 'portion': 'Combien pèse la portion ?' };
        const unk = x.unk ? '<div class="t5-ask"><span class="small"><b>' + esc(UNK_Q[x.unk.unit] || ('Combien pèse « ' + x.unk.unit + ' » ?')) + '</b></span><div class="row">' + x.unk.opts.map((o, j) => '<button class="btn sm" data-a="t5-unk" data-i="' + i + '" data-j="' + j + '">' + esc(o.lab) + (o.unit !== 'g' ? ' · ' + fmtN(o.g, 0) + ' g' : '') + '</button>').join('') + '<button class="btn sm tint" data-a="t5-edit" data-i="' + i + '">Autre poids</button></div></div>' : '';
        const st = x.e.state && !x.ask ? ' <a class="xs" data-a="t5-st" data-i="' + i + '" data-v="' + (x.e.state === 'cru' ? 'cuit' : 'cru') + '">(' + x.e.state + ' · changer)</a>' : '';
        const nm = x.ask ? x.e.n.replace(/\s+(crue?s?|cuite?s?)(?=\s|$)/i, '').trim() : x.e.n; // tant que tu n'as pas répondu, ni « cru » ni « cuit » dans le nom
        return '<div class="cell t5-line"><div class="grow"><div class="t small">' + esc(pn(nm)) + st + ' · <b>' + fmtN(x.g, 0) + ' g</b> <a class="xs" data-a="t5-edit" data-i="' + i + '" aria-label="Modifier le poids">✎</a></div><div class="s">« ' + esc(x.text) + ' » · ' + (x.ask ? 'kcal selon ta réponse' : x.unk ? 'poids à confirmer' : fmtInt(x.mac.kcal) + ' kcal · P ' + fmtN(x.mac.p, 0)) + alt + '</div>' + ask + unk + big + '</div>' + confBadge(x.e.conf) + '</div>';
      }).join('') + '</div>' +
        (pending ? '<div class="xs muted mt">Réponds d\'abord ' + (pending > 1 ? 'aux ' + pending + ' questions' : 'à la question') + ' ci-dessus.</div><button class="btn block mt" disabled>' + ic('plus') + ' Tout ajouter au panier</button>' : '<button class="btn orange block mt" data-a="t5-add">' + ic('plus') + ' Tout ajouter au panier</button>');
    }
    openSheet(h + cartHTML(), 'text5');
  }
  function t5Parse(text) { return FOOD5.parseText(foodIndex(), text, state.rawCooked || {}); }
  /* --- Ajout rapide (kcal, macros, fourchette resto) --- */
  function openQuick5() {
    openSheet('<button class="icon-btn sheet-close" data-a="plus-back">' + ic('chevL') + '</button><h2>⚡ Ajout rapide</h2>' +
      '<label class="f"><span>Nom (facultatif)</span><input type="text" id="q5-n" placeholder="ex. resto italien"></label>' +
      '<div class="seg">' + [['exact', 'Je connais les chiffres'], ['range', 'Fourchette (resto)']].map(x => '<button class="' + ((state.ui._q5m || 'exact') === x[0] ? 'on' : '') + '" data-a="q5-mode" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
      ((state.ui._q5m || 'exact') === 'range'
        ? '<div class="grid2 mt"><label class="f"><span>kcal min</span><input type="number" inputmode="numeric" id="q5-min" placeholder="650"></label><label class="f"><span>kcal max</span><input type="number" inputmode="numeric" id="q5-max" placeholder="850"></label></div><label class="f"><span>Protéines estimées (g)</span><input type="number" inputmode="decimal" id="q5-p"></label><div class="xs muted">Le moteur garde la valeur du milieu et note l\'incertitude (badge « estimé »).</div>'
        : '<div class="grid2 mt"><label class="f"><span>kcal</span><input type="number" inputmode="numeric" id="q5-k"></label><label class="f"><span>Protéines (g)</span><input type="number" inputmode="decimal" id="q5-p"></label><label class="f"><span>Glucides (g)</span><input type="number" inputmode="decimal" id="q5-c"></label><label class="f"><span>Lipides (g)</span><input type="number" inputmode="decimal" id="q5-f"></label></div>') +
      '<button class="btn orange block" data-a="q5-add">' + ic('plus') + ' Ajouter au panier</button>' + cartHTML(), 'quick5');
  }
  /* --- Étiquette nutritionnelle --- */
  function openLabel5() {
    const ai = aiCfg();
    openSheet('<button class="icon-btn sheet-close" data-a="plus-back">' + ic('chevL') + '</button><h2>🏷 Étiquette</h2><div class="small muted">Produit inconnu de la base : recopie le tableau « pour 100 g » de l\'emballage (FR, NL, DE ou EN). Il devient un aliment « Perso » réutilisable.</div>' +
      (ai.key ? '<label class="btn tint block mt" style="position:relative">📷 Lire l\'étiquette avec l\'IA<input type="file" accept="image/*" capture="environment" data-c="lab5-photo" style="position:absolute;inset:0;opacity:0"></label>' : '<div class="xs muted mt">Lecture automatique de la photo : possible avec une clé IA (Moi → Analyse photo).</div>') +
      '<label class="f mt"><span>Nom du produit</span><input type="text" id="l5-n" value="' + esc((state.ui._l5 || {}).n || '') + '"></label>' +
      '<div class="grid2"><label class="f"><span>kcal /100 g</span><input type="number" inputmode="decimal" id="l5-k" value="' + ((state.ui._l5 || {}).k || '') + '"></label><label class="f"><span>Protéines</span><input type="number" inputmode="decimal" id="l5-p" value="' + ((state.ui._l5 || {}).p || '') + '"></label><label class="f"><span>Glucides</span><input type="number" inputmode="decimal" id="l5-c" value="' + ((state.ui._l5 || {}).c || '') + '"></label><label class="f"><span>Lipides</span><input type="number" inputmode="decimal" id="l5-f" value="' + ((state.ui._l5 || {}).f || '') + '"></label></div>' +
      '<div class="grid2"><label class="f"><span>Portion mangée (g)</span><input type="number" inputmode="decimal" id="l5-g" value="100"></label><label class="f"><span>Poids d\'une pièce (g, facultatif)</span><input type="number" inputmode="decimal" id="l5-u"></label></div>' +
      '<button class="btn orange block" data-a="l5-add">Enregistrer et ajouter au panier</button>', 'label5');
  }
  function copyFromYesterday(slot) {
    const P = plusCtx(); const y = addDays(P.date, -1); const ry = state.days[y]; if (!ry) return;
    const slots = slot === '*' ? ['pdj', 'dej', 'col', 'din', 'extra'] : [slot];
    slots.forEach(sl => copyLines(y, sl).forEach(x => addToCart(Object.assign({}, x, { conf: FOOD5.CONF[x.conf] || FOOD5.CONF.est, copySlot: sl }))));
  }
  function openMore5() {
    openSheet('<button class="icon-btn sheet-close" data-a="plus-back">' + ic('chevL') + '</button><h2>⌚ Balance, Siri, montre…</h2>' +
      '<div class="card small"><b>⚖️ Balance de cuisine Bluetooth</b><br>Impossible dans une web app : Safari sur iPhone ne donne pas accès au Bluetooth. Pèse et tape le poids (ça prend 2 s avec le pavé).</div>' +
      '<div class="card small"><b>🗣 Siri, écran verrouillé, Apple Watch</b><br>Réservés aux apps natives. Ce qui marche ici : ton widget Scriptable (reste du jour, prochain repas) et les liens rapides ci-dessous, à mettre dans un Raccourci iOS (action « Ouvrir l\'URL »).</div>' +
      '<div class="group">' + [['?q=eau250', '+1 verre d\'eau'], ['?q=prevu', 'Mangé comme prévu (prochain repas)'], ['?q=plus', 'Ouvrir « Ajouter »']].map(x => '<div class="cell"><span class="grow small">' + esc(x[1]) + '</span><button class="mini" data-a="copy-url" data-v="' + esc(x[0]) + '">Copier le lien</button></div>').join('') + '</div>');
  }
  /* =====================================================================
   * V5.0 — ONGLET JOURNAL (glisser = supprimer / dupliquer, appui long = quantité au curseur)
   * ===================================================================== */
  function viewJournal() {
    const date = state.ui.jDate || todayISO(); const rec = dayRec(date); const pd = planDayFor(date);
    const type = dayTypeFor(date); const tg = dayTargets(state, type); const eaten = eatenMacros(date);
    let h = header('Journal', esc(fmtDayDate(date)) + (date === todayISO() ? ' · aujourd\'hui' : ''));
    h += '<main><div class="row jnav"><button class="btn sm gray" data-a="j-day" data-d="-1" aria-label="Jour précédent">' + ic('chevL') + '</button><b class="grow center">' + esc(WD_NAMES[weekdayKey(date)] + ' ' + fmtDayDate(date)) + '</b><button class="btn sm gray" data-a="j-day" data-d="1" ' + (date >= todayISO() ? 'disabled' : '') + ' aria-label="Jour suivant">›</button></div>';
    if (isPaused(date)) h += '<div class="banner info"><span style="font-size:var(--t-20)">⏸</span><div class="grow small"><b>Mode pause</b>Ce jour n\'entre pas dans les calculs du coach.</div></div>';
    const over = eaten.kcal > tg.kcal;
    h += '<div class="card"><div class="row"><div class="grow"><div class="kicker">' + (over ? 'Au-dessus de la cible' : 'Consommé') + '</div><div class="hero-k">' + fmtInt(eaten.kcal) + ' <small>/ ' + fmtInt(tg.kcal) + ' kcal</small></div></div></div><div class="small tab"><span class="nw">Protéines <b>' + r0(eaten.p) + '</b> / ' + tg.p + ' g</span> · <span class="nw">Glucides <b>' + r0(eaten.c) + '</b> g</span> · <span class="nw">Lipides <b>' + r0(eaten.f) + '</b> g</span></div>' + (() => { const md = microDay(date); return md ? '<div class="xs muted tab mt">' + ['Sucres', 'Saturés', 'Fibres', 'Sel'].map((l, i) => md.known[i] ? l + ' ≈ ' + fmtN(md.t[i], i === 3 ? 1 : 0) + ' g' : '').filter(Boolean).join(' · ') + (md.missing ? ' (certains aliments non mesurés)' : '') + '</div>' : ''; })() +
      (over ? '<div class="xs muted mt">Journée au-dessus de la cible, la semaine reste dans le rythme. Rien à rattraper demain.</div>' : '') +
      '<label class="row small mt"><span class="toggle"><input type="checkbox" data-c="j-incomplete" ' + (rec.incomplete ? 'checked' : '') + ' aria-label="Je n\'ai pas tout noté ce jour-là"><span></span></span><span class="grow">Je n\'ai pas tout noté ce jour-là</span>' + infoBtn('Journée incomplète', 'Une journée où tu n\'as pas tout noté est exclue du calcul de ta dépense : le coach ne se base que sur les journées complètes.') + '</label>' +
      ((!plannedSlots(date) || partialDay(date)) && !rec.incomplete ? '<label class="row small"><span class="toggle"><input type="checkbox" data-c="j-complete" ' + (rec.complete ? 'checked' : '') + ' aria-label="J\'ai tout noté ce jour-là"><span></span></span><span class="grow">J\'ai tout noté ce jour-là</span>' + infoBtn('Journée complète', 'Une journée complète compte pour ta dépense mesurée : le coach s\'en sert pour ajuster ta cible chaque semaine.') + '</label>' : '') +
      '<div class="xs mt ' + (dayComplete(date) ? 'ok-t' : 'muted') + '">' + (isPaused(date) ? 'Jour en pause : hors calcul.' : dayComplete(date) ? '✓ Journée complète : elle compte pour ta dépense mesurée.' : rec.incomplete ? 'Mise de côté : elle ne compte pas dans le calcul.' : unsettledOn(date).length ? 'À régler : ' + unsettledOn(date).map(s => SLOT_NAMES[s].toLowerCase()).join(', ') + ' (appui long sur le repas).' : 'Pas encore comptée : réponds « J\'ai tout noté » quand ta journée est saisie.') + '</div></div>';
    const slots = SLOTS5.filter(s => s[0] === 'extra' || (pd && pd.meals.some(m => m.slot === s[0])) || (rec.extras || []).some(x => x.slot === s[0]) || !pd);
    slots.forEach(([sl, nm]) => {
      const meal = pd && pd.meals.find(m => m.slot === sl);
      const lines = (rec.extras || []).map((x, i) => ({ x, i })).filter(o => (o.x.slot || 'extra') === sl);
      const lg = rec.log && rec.log[sl];
      let tot = lines.reduce((s, o) => s + (o.x.kcal || 0), 0);
      if (meal && rec.eaten[sl] && !(rec.skip && rec.skip[sl])) tot += lg && lg.kcal != null ? lg.kcal : meal.mac.kcal;
      h += '<div class="jslot"><div class="sec-title"><b>' + nm + '</b><span>' + fmtInt(tot) + ' kcal</span></div><div class="group">';
      if (meal) {
        const st = rec.postponed && rec.postponed[sl] ? '⏭ reporté à demain' : rec.skip && rec.skip[sl] ? 'remplacé par du hors-plan' : rec.eaten[sl] ? (lg ? '✓ ' + (lg.pct !== 100 ? lg.pct + ' % · ' : '') + (lg.stars ? '★'.repeat(lg.stars) : 'noté') : '✓ mangé') : rec.missed && rec.missed[sl] ? '🚫 pas mangé · 0 kcal' : 'prévu · pas encore réglé';
        h += '<div class="cell jplan' + (rec.eaten[sl] && !(rec.skip && rec.skip[sl]) ? ' on' : '') + '" data-lp="meal" data-date="' + date + '" data-slot="' + sl + '"><div class="grow"><div class="t small">' + esc(mealTitle(meal)) + '</div><div class="s">' + esc(st) + ' · ' + fmtInt(lg && lg.kcal != null ? lg.kcal : meal.mac.kcal) + ' kcal</div></div>' + logBtn(date, sl, true) + '</div>';
      }
      lines.forEach(o => {
        const x = o.x; const c = FOOD5.CONF[x.conf] || (x.out ? FOOD5.CONF.est : FOOD5.CONF.perso);
        h += '<div class="cell jline" data-lp="jline" data-date="' + date + '" data-i="' + o.i + '"><div class="grow"><div class="t small">' + esc(x.name || 'Extra') + '</div><div class="s">' + (x.g ? fmtN(x.g, 0) + ' g · ' : '') + 'P ' + r0(x.p || 0) + ' · G ' + r0(x.c || 0) + ' · L ' + r0(x.f || 0) + (x.range ? ' · fourchette ' + fmtInt(x.range[0]) + '–' + fmtInt(x.range[1]) : '') + '</div></div>' + confBadge(c) + '<b class="small jk">' + fmtInt(x.kcal || 0) + '</b></div>';
      });
      h += '<button class="cell tap jadd" data-a="plus-open" data-slot="' + sl + '" data-date="' + date + '"><span class="grow small">＋ Ajouter</span></button></div></div>';
    });
    h += '<div class="row mt wrap"><button class="btn sm gray grow" data-a="j-copyday">' + ic('copy') + ' Copier la journée d\'hier ici</button><button class="btn sm gray grow" data-a="journal-open">' + ic('book') + ' Journal façon Letterboxd</button></div>';
    const tr = (state.trash || []).filter(t => Date.now() - t.at < 30 * 864e5);
    if (tr.length) h += '<button class="link-btn mt" data-a="trash-open">' + ic('trash') + ' Corbeille (' + tr.length + ') · gardée 30 jours</button>';
    h += '<div class="xs muted mt">Glisse une ligne vers la gauche pour la supprimer, vers la droite pour la dupliquer. Appui long : modifier la quantité au curseur.</div>';
    return h + '</main>';
  }
  /* V5.5 (S-01) : glisser d'un menu à l'autre, la page suit le doigt (code de l'onglet « Glissement iPhone »).
   * Événements tactiles et non pointer events : sur Safari iOS, un geste horizontal dans « touch-action: pan-y »
   * est annulé (pointercancel) dès que le doigt dévie. Remplace swipeNav (V5.3), qui ne changeait que le jour ou la barre.
   * Le jour de Plan → Repas ne change plus par glissement : bande des jours ou flèches ‹ › autour de la date. */
  const SWIPE = { EDGE: 20, LOCK: 8, COMMIT: 0.28, FLICK: 0.45,
    BLOCK: '.jline, .moves, .chips, .timers, .wprev, .days, .chart-wrap, .wchart, .map-canvas, .map-panel, .carousel, input, textarea, select, [data-noswipe]' };
  /* V5.5 (S-01) : Moi → À propos → « Tester les gestes ». Montre en direct ce que l'app reçoit de Safari. */
  const GESTLOG = [];
  function deleteEntry(date, i) {
    const r = dayRec(date); const x = r.extras[i]; if (!x) return;
    r.extras.splice(i, 1); state.trash = (state.trash || []).filter(t => Date.now() - t.at < 30 * 864e5); state.trash.push({ entry: x, date, at: Date.now() });
    save(true); render(); Haptic.tap();
    undoToast('« ' + (x.name || 'Ligne') + ' » supprimé', () => { const rr = dayRec(date); rr.extras.splice(Math.min(i, rr.extras.length), 0, x); state.trash = state.trash.filter(t => t.entry !== x); save(true); render(); });
  }
  function openDupEntry(date, i) {
    const x = dayRec(date).extras[i]; if (!x) return;
    openSheet('<h2>Dupliquer « ' + esc(x.name || '') + ' »</h2><div class="small muted">Vers quel repas d\'aujourd\'hui ?</div><div class="lp-list mt">' + SLOTS5.map(s => '<button class="lp-it" data-a="j-dup" data-date="' + date + '" data-i="' + i + '" data-slot="' + s[0] + '"><span class="grow"><b>' + s[1] + '</b></span><span class="chev">›</span></button>').join('') + '</div><button class="btn gray block mt" data-a="close">Annuler</button>');
  }
  function openQtySlider(date, i) {
    const x = dayRec(date).extras[i]; if (!x) return;
    const g = x.g || 100; state.ui._qs = { date, i, base: Object.assign({}, x), g0: g, g };
    openSheet('<h2>' + esc(x.name || 'Quantité') + '</h2><div class="hero-k center" id="qs-v">' + fmtN(g, 0) + ' g · ' + fmtInt(x.kcal) + ' kcal</div>' +
      '<input type="range" min="5" max="' + Math.max(400, Math.round(g * 3 / 5) * 5) + '" step="5" value="' + Math.round(g / 5) * 5 + '" data-c="qs-range" class="qs-range" aria-label="Quantité en grammes">' +
      '<div class="xs muted center">Une petite vibration à chaque palier de 5 g.</div>' +
      '<div class="lp-list mt"><button class="lp-it" data-a="qs-save"><span class="lp-ic">✓</span><span class="grow"><b>Enregistrer la quantité</b></span></button>' +
      '<button class="lp-it" data-a="j-move" data-date="' + date + '" data-i="' + i + '"><span class="lp-ic">↔︎</span><span class="grow"><b>Déplacer vers un autre repas</b></span></button>' +
      '<button class="lp-it" data-a="j-dupopen" data-date="' + date + '" data-i="' + i + '"><span class="lp-ic">⧉</span><span class="grow"><b>Dupliquer</b></span></button>' +
      '<button class="lp-it" data-a="j-del" data-date="' + date + '" data-i="' + i + '"><span class="lp-ic">🗑</span><span class="grow"><b>Supprimer</b><small>annulable 5 s, puis 30 jours dans la corbeille</small></span></button></div>', 'qs');
  }
  /* — déplacé ici depuis les autres modules (N3-17) — */
  function handleQuickLink() {
    const q = new URLSearchParams(location.search).get('q'); if (!q) return;
    try { history.replaceState(null, '', location.pathname); } catch (e) { }
    if (q === 'eau250') { const r = dayRec(todayISO()); r.water = (r.water || 0) + 250; save(); render(); toast('💧 +250 ml'); }
    else if (q === 'prevu') { const pd = planDayFor(todayISO()); const s = unloggedToday()[0]; if (pd && s) quickEat(todayISO(), s); else toast('Aucun repas prévu à enregistrer'); }
    else if (q === 'plus') { state.ui._plus = null; openPlus(); }
  }
  function quickEat(date, slot) {
    state.ui._log = null; openLog(date, slot); const L = state.ui._log; if (!L) return;
    saveLog();
    const pd = planDayFor(date); const meal = pd && pd.meals.find(m => m.slot === slot);
    undoToast('✓ ' + SLOT_NAMES[slot] + ' : mangé comme prévu' + (meal ? ' · ' + fmtInt(meal.mac.kcal) + ' kcal' : ''), () => { unlog(date, slot); const r = dayRec(date); r.eaten[slot] = false; save(true); render(); });
  }
  function openExpress() {
    const E = state.ui._exp || (state.ui._exp = { i: 0 }); const items = expressItems(); const cfg = shopCfg();
    if (E.i >= items.length) {
      openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>📲 Liste envoyée ✓</h2><div class="small">Les ' + items.length + ' articles sont passés. Ouvre ta liste dans l\'app Delhaize pour vérifier, puis bonne course !</div><button class="btn block mt" data-a="express-restart">Recommencer</button><button class="btn gray block" data-a="close">Fermer</button>', 'express');
      return;
    }
    const it = items[E.i]; const pr = it.r.pr; const link = productLink(pr.id); const im = imgFor(pr.id);
    const sent = items.filter(x => cfg.sent[x.r.l.id]).length;
    openSheet('<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><div class="kicker">Article ' + (E.i + 1) + ' / ' + items.length + (cfg.split ? ' · course ' + it.k : '') + '</div>' +
      '<div class="exp-bar"><i style="width:' + (E.i / items.length * 100) + '%"></i></div>' +
      '<div class="exp-card">' + (im ? '<img src="' + esc(im.url) + '" alt="" onerror="this.remove()">' : '<span style="font-size:var(--t-34)">' + (RAYON_EMOJI[pr.r] || '🛒') + '</span>') + '<h2>' + esc(pn(pr.n)) + '</h2><div class="hero-k" style="font-size:var(--t-20)">' + qtyTxt(pr, it.q) + '</div>' +
      '<div class="small muted">' + (link.kind === 'direct' ? '✓ Lien direct vérifié' : '🔎 Recherche Delhaize') + '</div></div>' +
      '<a class="btn orange block" data-exp="1" href="' + esc(link.url) + '" target="_blank" rel="noopener">Ouvrir dans Delhaize ↗</a>' +
      '<div class="xs muted center mt">Ajoute-le à ta liste dans l\'app Delhaize, puis reviens ici : l\'article suivant s\'affiche tout seul.</div>' +
      '<div class="row mt"><button class="btn gray grow" data-a="express-prev" ' + (E.i ? '' : 'disabled') + '>' + ic('chevL') + ' Précédent</button><button class="btn gray grow" data-a="express-next">Passer ›</button></div>' +
      '<div class="xs muted center mt">' + sent + ' déjà envoyé' + (sent > 1 ? 's' : '') + '</div>', 'express');
  }
  /* ---------- Extras hors plan ---------- */
  function openExtra(prefill) {
    const date = todayISO(); const rec = dayRec(date);
    const p = prefill || {};
    let h = '<button class="icon-btn sheet-close" data-a="close">' + ic('x') + '</button><h2>Extra / hors plan</h2><div class="small muted">Ce que tu as mangé en plus du plan. Tes barres du jour se mettent à jour.</div>' +
      '<div class="grid2 mt"><label class="f"><span>Quoi ?</span><input type="text" id="x-name" value="' + esc(p.name || '') + '" placeholder="ex. barre, pizza…"></label><label class="f"><span>Calories</span><input type="number" inputmode="numeric" id="x-kcal" value="' + (p.kcal || '') + '"></label>' +
      '<label class="f"><span>Protéines (g)</span><input type="number" inputmode="decimal" id="x-p" value="' + (p.p || '') + '"></label><label class="f"><span>Glucides (g)</span><input type="number" inputmode="decimal" id="x-c" value="' + (p.c || '') + '"></label>' +
      '<label class="f"><span>Lipides (g)</span><input type="number" inputmode="decimal" id="x-f" value="' + (p.f || '') + '" placeholder="calculés si vide"></label></div>' +
      '<div class="xs muted">Lipides vides : je les déduis des calories, (kcal − 4 × protéines − 4 × glucides) ÷ 9.</div>' +
      '<button class="btn block" data-a="extra-add">Ajouter</button>' +
      '<div class="row mt"><button class="btn orange grow" data-a="outside-open">Décrire en texte libre</button><button class="btn tint" data-a="table-open">' + ic('plate') + ' À table</button><button class="btn tint" data-a="photo-open">' + ic('cam') + '</button></div>' +
      foodsListHTML() + '<div class="row mt"><button class="btn tint grow" data-a="foods-open">' + ic('star') + ' Mes aliments</button></div>' + '<div class="row mt"><button class="btn tint grow" data-a="scan-open" data-for="extra">' + ic('scan') + ' Scanner</button><button class="btn tint grow" data-a="extra-cat">' + ic('tag') + ' Depuis le catalogue</button></div>';
    if (rec.extras.length) {
      const tot = rec.extras.reduce((s, x) => s + (x.kcal || 0), 0);
      h += '<div class="sec-title">Aujourd\'hui · ' + r0(tot) + ' kcal</div><div class="group">' + rec.extras.map((x, i) => '<div class="cell" data-lp="extra" data-i="' + i + '"><div class="grow"><div class="t">' + esc(x.name || 'Extra') + '</div><div class="s">' + r0(x.kcal) + ' kcal · P ' + r0(x.p || 0) + ' g</div></div><button class="icon-btn" data-a="extra-del" data-i="' + i + '">' + ic('trash') + '</button></div>').join('') + '</div>';
      h += extraAdvice(date, tot);
    }
    openSheet(h);
  }
  function spName() { return { aucune: 'pas de carte', gratuite: 'formule gratuite', familles: 'Familles' }[state.profile.superplus] || ''; }
  function openExtraPortion() {
    const o = state.ui._xoff; const n = o.nutri;
    openSheet('<h2>' + esc(o.name || 'Produit scanné') + '</h2><div class="small muted">' + esc(o.brand) + ' · ' + (n.kcal != null ? n.kcal + ' kcal / 100 g' : 'valeurs inconnues') + '</div>' + offDietAlert(o) +
      '<label class="f mt"><span>Quantité mangée (g)</span><input id="xg" type="number" inputmode="numeric" value="100"></label><button class="btn block" data-a="extra-off-add">Ajouter à ma journée</button><button class="btn gray block" data-a="close">Annuler</button>');
  }
  function startScan() {
    const v = $('#scan-video'), msg = $('#scan-msg'), frame = $('#scan-frame');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { msg.textContent = 'Caméra indisponible ici : utilise « Photo du code » ou « Saisir ».'; return; }
    Scanner.continuous = false;
    Scanner.start(v, frame, code => onScanned(code), err => { msg.textContent = 'Caméra refusée ou indisponible (' + (err && err.name || 'erreur') + '). Utilise « Photo du code » ou « Saisir ».'; },
      caps => { const t = $('#scan-tools'); if (!t) return; t.innerHTML = (caps.torch ? '<button data-a="scan-torch" aria-label="Lampe"></button>' : '') + (caps.zoom ? '<button data-a="scan-zoom" aria-label="Zoom">2×</button>' : ''); });
  }
  function onScanned(code) {
    const frame = $('#scan-frame'), msg = $('#scan-msg');
    if (frame) frame.classList.add('ok');
    if (msg) msg.textContent = '✓ ' + code;
    Beep.play(1); if (navigator.vibrate) navigator.vibrate(60);
    const ov = state.ui._overlay || {}; const target = ov.target; const purpose = ov.purpose;
    setTimeout(() => { state.ui._overlay = null; Scanner.stop(); render(); offLookup(target, code, purpose); }, 350);
  }
  function doOutAdd(items, label, slot) {
    const T = OutParse.total(items); const r = dayRec(todayISO());
    r.extras.push({ name: label, kcal: T.kcal, p: T.p, c: T.c, f: T.f, out: true });
    if (slot) { r.skip = r.skip || {}; r.skip[slot] = true; r.eaten[slot] = true; }
    state.ui._out = null; save(true); closeSheet(); render(); toast('✓ ' + fmtInt(T.kcal) + ' kcal ajoutées à ta journée');
  }
  /* champs de l'assistant lus avant chaque navigation (iOS ne déclenche pas toujours « change » avant le toucher) */
  function obGrab() {
    const O = state.ui._ob; if (!O) return;
    document.querySelectorAll('#sheet-card [data-c="ob"]').forEach(el => { O.d[el.dataset.k] = el.type === 'number' ? (el.value === '' ? '' : parseFloat(String(el.value).replace(',', '.'))) : el.value; });
    document.querySelectorAll('#sheet-card [data-c="ob-kit"]').forEach(el => { O.d.kitchen[el.dataset.k] = el.type === 'number' ? +el.value : el.value; });
  }
  /* Étiquette lue par l'IA (si clé) → pré-remplit le formulaire */
  async function labelFromPhoto(file, apply) {
    const ai = aiCfg(); if (!ai.key) { toast('Ajoute une clé IA dans Moi pour lire les étiquettes'); return; }
    toast('Lecture de l\'étiquette…');
    try {
      const blob = await compressImage(file, 1200); const data = (await blobToDataURL(blob)).split(',')[1];
      const prompt = 'Lis le tableau nutritionnel de cette étiquette (valeurs pour 100 g ; l\'étiquette peut être en français, néerlandais, allemand ou anglais). Réponds uniquement en JSON : {"n":"nom du produit","k":kcal,"p":protéines,"c":glucides,"f":lipides,"s":sucres,"sat":acides gras saturés,"fib":fibres,"salt":sel} (null si absent)';
      let txt = '';
      if (ai.provider === 'claude') {
        const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': ai.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify({ model: ai.model || 'claude-haiku-5-5', max_tokens: 300, messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } }, { type: 'text', text: prompt }] }] }) });
        const j = await r.json(); txt = (j.content || []).map(x => x.text || '').join('');
      } else {
        const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + (ai.model || 'gemini-flash-latest') + ':generateContent?key=' + encodeURIComponent(ai.key), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ inline_data: { mime_type: 'image/jpeg', data } }, { text: prompt }] }] }) });
        const j = await r.json(); txt = ((((j.candidates || [])[0] || {}).content || {}).parts || []).map(x => x.text || '').join('');
      }
      const m = /\{[\s\S]*\}/.exec(txt); if (!m) throw new Error('réponse illisible');
      const o = JSON.parse(m[0]);
      if (apply) { apply(o); toast('Vérifie les valeurs avant d\'enregistrer'); return; }
      state.ui._l5 = { n: o.n || '', k: o.k, p: o.p, c: o.c, f: o.f }; openLabel5(); toast('Vérifie les valeurs avant d\'enregistrer');
    } catch (err) { toast('Lecture impossible (' + (err.message || err) + ') : recopie les valeurs'); }
  }
