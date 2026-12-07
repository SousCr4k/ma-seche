// Ma sèche — widget iPhone + rappels natifs (Scriptable, gratuit)
// V4.2 · À coller dans Scriptable et à nommer exactement : Ma seche
// Appelé par le raccourci « Ma sèche – Pas » (action Exécuter le script, paramètre = texte MS-PAS) : enregistre les pas
// du jour + l'historique (iCloud Drive › Scriptable › ma-seche-pas-historique.json). URL ?export=pas : copie l'historique pour l'app.
// Pas : lit aussi iCloud Drive › Scriptable › ma-seche-pas.txt (écrit par le raccourci « Ma sèche – Pas »).
// Option écran verrouillé : paramètre du widget = pas  → affiche tes pas au lieu du prochain repas.
// 1) Depuis l'app « Ma sèche » : Rappels → « Envoyer vers l'iPhone » ouvre ce script avec tes données.
//    Le script les enregistre dans iCloud Drive (dossier Scriptable) et programme les notifications.
// 2) Ajoute un widget Scriptable (petit, moyen ou écran verrouillé) et choisis le script « Ma seche ».
// Aucune donnée ne quitte ton iPhone / ton iCloud, sauf si tu actives « Synchro automatique des pas » dans l'app :
// seules les lignes de pas (date;heure;pas;km) passent alors par ntfy.sh, sur un canal secret aléatoire.

const FILE = 'ma-seche.json';
const PREFIX = 'ms-';
const C = { bg: new Color('#141414'), orange: new Color('#f26419'), ink: new Color('#1a0a00'), lime: new Color('#d4f36a'), white: Color.white(), dim: new Color('#ffffff', 0.6), track: new Color('#ffffff', 0.15) };

function fm() {
  try { const f = FileManager.iCloud(); f.documentsDirectory(); return f; } catch (e) { return FileManager.local(); }
}
function pathOf(f) { return f.joinPath(f.documentsDirectory(), FILE); }
async function readData() {
  const f = fm(); const p = pathOf(f);
  if (!f.fileExists(p)) return null;
  try { if (f.isFileStoredIniCloud && f.isFileStoredIniCloud(p)) await f.downloadFileFromiCloud(p); } catch (e) { }
  try { return JSON.parse(f.readString(p)); } catch (e) { return null; }
}
/* Lignes « MS-PAS;AAAA-MM-JJ;HH:MM;pas;km » (une ou plusieurs) */
function parseStepLines(txt) {
  const out = []; const re = /MS-PAS\s*;\s*(\d{4}-\d{2}-\d{2})\s*;\s*(\d{1,2})[:h.](\d{2})\s*;\s*([\d\s.,\u202f\u00a0]+?)\s*;\s*([\d.,\u202f\u00a0]*)/g; let m;
  while ((m = re.exec(String(txt || '')))) {
    const km = parseFloat(m[5].replace(/[\s\u202f\u00a0]/g, '').replace(',', '.')); const n = parseInt(m[4].replace(/[^\d]/g, ''), 10);
    if (n >= 0) out.push({ d: m[1], at: (+m[2]) * 60 + (+m[3]), n, km: isNaN(km) ? null : km });
  }
  return out;
}
async function readText(name) {
  const f = fm(); const p = f.joinPath(f.documentsDirectory(), name);
  if (!f.fileExists(p)) return null;
  try { if (f.isFileStoredIniCloud && f.isFileStoredIniCloud(p)) await f.downloadFileFromiCloud(p); } catch (e) { }
  try { return f.readString(p); } catch (e) { return null; }
}
function writeText(name, txt) { const f = fm(); f.writeString(f.joinPath(f.documentsDirectory(), name), txt); }
const HIST = 'ma-seche-pas-historique.json';
async function readHist() { try { return JSON.parse((await readText(HIST)) || '{}') || {}; } catch (e) { return {}; } }
/* Historique : 1 entrée par jour, on garde la mesure la plus récente (la plus tardive) */
async function mergeHist(list) {
  if (!list.length) return null;
  const h = await readHist(); let changed = false;
  list.forEach(e => { const c = h[e.d]; if (!c || e.at >= (c.at || 0) || e.n > c.n) { h[e.d] = { n: e.n, km: e.km, at: Math.max(e.at, c ? c.at || 0 : 0) }; changed = true; } });
  const keys = Object.keys(h).sort(); while (keys.length > 400) delete h[keys.shift()];
  if (changed) writeText(HIST, JSON.stringify(h));
  return h;
}
async function readStepsFile() {
  const list = parseStepLines(await readText('ma-seche-pas.txt'));
  if (!list.length) return null;
  try { await mergeHist(list); } catch (e) { }
  list.sort((a, b) => (a.d + a.at) < (b.d + b.at) ? 1 : -1);
  return list[0];
}
/* Pas idéaux à la minute t (même calcul que l'app) */
function idealSteps(day, t) {
  if (!day || !day.sg || day.w == null) return null;
  const W = day.w, B = day.b; if (t <= W) return 0; if (t >= B) return day.sg;
  const share = day.wk ? (day.ws || 0) : 0;
  let v = (1 - share) * day.sg * (t - W) / (B - W);
  if (share) v += share * day.sg * Math.min(1, Math.max(0, (t - day.wk[0]) / (day.wk[1] - day.wk[0])));
  return Math.round(v);
}
const fmtInt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
function stepsNow(data, day, today, fileSteps) {
  let s = data.steps && data.steps.d === today ? data.steps : null;
  if (fileSteps && fileSteps.d === today && (!s || fileSteps.at >= s.at)) s = fileSteps;
  if (!day) return null;
  if (!s) return { n: 0, km: 0, at: null, goal: day.sg, ideal: null, diff: null, kcal: 0, empty: true }; // nouveau jour : compteur à 0
  const ideal = idealSteps(day, s.at);
  return { n: s.n, km: s.km, at: s.at, goal: day.sg, ideal, diff: ideal == null ? null : s.n - ideal, kcal: Math.round(s.n * (data.kpp || 0.02)) };
}
function writeData(d) { const f = fm(); f.writeString(pathOf(f), JSON.stringify(d)); }
function b64decode(s) {
  s = String(s).replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return Data.fromBase64String(s).toRawString();
}
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const hm = m => pad(Math.floor(m / 60) % 24) + 'h' + pad(m % 60);
const at = (dateIso, min) => { const [y, mo, d] = dateIso.split('-').map(Number); return new Date(y, mo - 1, d, Math.floor(min / 60), min % 60, 0); };

/* ---------- V5.7 (ST-40) : rappel du soir du stock, une seule fois par soir (« Demain à utiliser : … ») ---------- */
async function scheduleOnce(once) {
  const pending = await Notification.allPending();
  const old = pending.map(n => n.identifier).filter(id => id && id.indexOf(PREFIX + 'stock-') === 0);
  if (old.length) await Notification.removePending(old);
  let n = 0;
  for (const r of (once || []).slice(0, 3)) {
    const when = new Date(r.at); if (!(when > new Date())) continue;
    const x = new Notification();
    x.identifier = PREFIX + r.id; x.threadIdentifier = 'ma-seche';
    x.title = r.title; x.body = r.body || ''; x.sound = 'default';
    x.setTriggerDate(when); await x.schedule(); n++;
  }
  return n;
}

/* ---------- Programmation des notifications ---------- */
async function scheduleAll(list) {
  const pending = await Notification.allPending();
  const old = pending.map(n => n.identifier).filter(id => id && id.indexOf(PREFIX) === 0);
  if (old.length) await Notification.removePending(old);
  let n = 0;
  for (const r of list.slice(0, 60)) {
    const x = new Notification();
    x.identifier = PREFIX + r.id;
    x.threadIdentifier = 'ma-seche';
    x.title = r.title;
    x.body = r.body || '';
    x.sound = 'default';
    if (r.wd) x.setWeeklyTrigger(r.wd, r.h, r.m, true); // 1 = dimanche … 7 = samedi
    else x.setDailyTrigger(r.h, r.m, true);
    await x.schedule();
    n++;
  }
  return n;
}

/* ---------- Données du jour ---------- */
function today(data, now) {
  const d = iso(now);
  const day = (data.days || []).find(x => x.d === d) || null;
  const snap = data.snap && data.snap.d === d ? data.snap : null;
  let next = null;
  const all = [];
  (data.days || []).forEach(x => (x.meals || []).forEach(m => all.push({ day: x, m, when: at(x.d, m.t) })));
  all.sort((a, b) => a.when - b.when);
  next = all.find(e => e.when > now && !(snap && e.day.d === d && (snap.eaten || []).indexOf(e.m.s) >= 0)) || null;
  return { day, snap, next };
}
function bar(pct, w, h, color) {
  const dc = new DrawContext(); dc.size = new Size(w, h); dc.opaque = false; dc.respectScreenScale = true;
  const r = h / 2;
  const bg = new Path(); bg.addRoundedRect(new Rect(0, 0, w, h), r, r); dc.addPath(bg); dc.setFillColor(C.track); dc.fillPath();
  const fw = Math.max(h, Math.min(1, pct) * w);
  if (pct > 0) { const fg = new Path(); fg.addRoundedRect(new Rect(0, 0, fw, h), r, r); dc.addPath(fg); dc.setFillColor(color); dc.fillPath(); }
  return dc.getImage();
}
function txt(stack, s, size, color, bold) {
  const t = stack.addText(String(s)); t.font = bold ? Font.boldRoundedSystemFont(size) : Font.mediumRoundedSystemFont(size);
  t.textColor = color || C.white; return t;
}

/* ---------- Widgets ---------- */
function emptyWidget(fam) {
  const w = new ListWidget(); w.backgroundColor = C.bg;
  if (fam && fam.indexOf('accessory') === 0) { w.addText('Ma sèche : ouvre l\'app → Rappels'); return w; }
  txt(w, 'MA SÈCHE', 11, C.orange, true); w.addSpacer(6);
  txt(w, 'Pas encore de données', 15, C.white, true); w.addSpacer(4);
  txt(w, 'Dans l\'app : Rappels → « Envoyer vers l\'iPhone »', 12, C.dim);
  return w;
}
function build(data, fam, fileSteps, param) {
  const now = new Date();
  const { day, snap, next } = today(data, now);
  const st = stepsNow(data, day, iso(now), fileSteps);
  const stTxt = st ? '👟 ' + fmtInt(st.n) + ' / ' + fmtInt(st.goal) : '👟 pas non synchronisés';
  const diffTxt = st && st.diff != null ? (st.diff >= 0 ? '+' : '−') + fmtInt(Math.abs(st.diff)) + (st.diff >= 0 ? ' d\'avance' : ' de retard') : '';
  const kcalTxt = st && st.n ? '~' + fmtInt(st.kcal) + ' kcal' : '';
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const prepTxt = next && next.m.ps != null && next.day.d === iso(now) ? (nowMin >= next.m.ps ? '🍳 Commence maintenant !' : '🍳 Commence à ' + hm(next.m.ps)) : '';
  const w = new ListWidget();
  w.refreshAfterDate = new Date(now.getTime() + 30 * 60000);
  const wantSteps = String(param || '').toLowerCase().indexOf('pas') >= 0;
  if (wantSteps && fam && fam.indexOf('accessory') === 0) {
    if (fam === 'accessoryInline') { w.addText(st ? '👟 ' + fmtInt(st.n) + (kcalTxt ? ' • ' + kcalTxt : '') : '👟 —'); return w; }
    w.addAccessoryWidgetBackground = true;
    if (fam === 'accessoryCircular') {
      const s = w.addStack(); s.layoutVertically(); s.centerAlignContent();
      const a = s.addText('👟'); a.font = Font.systemFont(11); a.centerAlignText();
      const b = s.addText(st ? Math.round(st.n / st.goal * 100) + '%' : '—'); b.font = Font.boldRoundedSystemFont(14); b.centerAlignText(); b.minimumScaleFactor = 0.6;
      return w;
    }
    const t1 = w.addText(stTxt); t1.font = Font.boldRoundedSystemFont(13); t1.lineLimit = 1; t1.minimumScaleFactor = 0.7;
    const t2 = w.addText(st && st.empty ? 'Nouveau jour : 0 pas' : (kcalTxt ? kcalTxt + (diffTxt ? ' · ' + diffTxt : '') : (diffTxt || 'Lance le raccourci Ma sèche – Pas'))); t2.font = Font.mediumRoundedSystemFont(12); t2.lineLimit = 1; t2.minimumScaleFactor = 0.7;
    const t3 = w.addText(st ? 'à ' + hm(st.at) + (st.km ? ' · ' + String(st.km.toFixed(1)).replace('.', ',') + ' km' : '') : ''); t3.font = Font.systemFont(11);
    return w;
  }
  if (next) w.refreshAfterDate = new Date(Math.min(next.when.getTime() + 60000, now.getTime() + 30 * 60000));

  if (fam === 'accessoryInline') {
    w.addText(next ? '🍽 ' + next.m.l + ' ' + hm(next.m.t) : '🌙 Repas cochés');
    return w;
  }
  if (fam === 'accessoryCircular') {
    w.addAccessoryWidgetBackground = true;
    const s = w.addStack(); s.layoutVertically(); s.centerAlignContent();
    const a = s.addText('🍽'); a.font = Font.systemFont(12); a.centerAlignText();
    const b = s.addText(next ? hm(next.m.t) : '—'); b.font = Font.boldRoundedSystemFont(13); b.centerAlignText(); b.minimumScaleFactor = 0.6;
    return w;
  }
  if (fam === 'accessoryRectangular') {
    w.addAccessoryWidgetBackground = true;
    const t1 = w.addText(next ? '🍽 ' + next.m.l + ' · ' + hm(next.m.t) : '🌙 Journée bouclée'); t1.font = Font.boldRoundedSystemFont(13); t1.lineLimit = 1;
    if (next) { const d = w.addDate(next.when); d.applyRelativeStyle(); d.font = Font.mediumRoundedSystemFont(13); }
    const t3 = w.addText(prepTxt || (next ? next.m.n : '')); t3.font = Font.systemFont(11); t3.lineLimit = 1;
    return w;
  }

  w.backgroundColor = C.bg;
  w.setPadding(12, 12, 12, 12);
  const kcalT = day ? day.kcal : 0;
  const eatK = snap ? snap.kcal : 0;
  if (fam === 'medium' || fam === 'large') {
    const row = w.addStack(); row.layoutHorizontally(); row.spacing = 10;
    const tk = row.addStack(); tk.layoutVertically(); tk.backgroundColor = C.orange; tk.cornerRadius = 18; tk.setPadding(10, 10, 10, 10); tk.size = new Size(150, 0);
    txt(tk, next ? 'PROCHAIN · ' + hm(next.m.t) : 'CE SOIR', 10, C.ink, true); tk.addSpacer(3);
    const nm = txt(tk, next ? next.m.n : 'Tous les repas cochés', 13, C.ink, true); nm.lineLimit = 3; nm.minimumScaleFactor = 0.75;
    tk.addSpacer();
    if (next) { const d = tk.addDate(next.when); d.applyRelativeStyle(); d.font = Font.heavyRoundedSystemFont(17); d.textColor = C.ink; d.minimumScaleFactor = 0.6; d.lineLimit = 1; }
    txt(tk, prepTxt || (next ? next.m.l + (next.m.k ? ' · ' + next.m.k + ' kcal' : '') : ''), 10, C.ink, !!prepTxt);
    const col = row.addStack(); col.layoutVertically(); col.spacing = 5;
    txt(col, (day ? day.icon + ' ' + day.label : 'Ma sèche').toUpperCase(), 10, C.orange, true);
    txt(col, (snap ? Math.round(eatK) + ' / ' : '') + kcalT + ' kcal', 15, C.white, true);
    col.addImage(bar(kcalT ? eatK / kcalT : 0, 150, 6, C.lime));
    const pl = txt(col, 'P ' + (snap ? Math.round(snap.p) + '/' : '') + (day ? day.p : '') + ' g · 💧 ' + (snap ? (snap.water / 1000).toFixed(1).replace('.', ',') + '/' : '') + (day ? (day.water / 1000).toFixed(1).replace('.', ',') : '') + ' L', 11, C.dim); pl.lineLimit = 1; pl.minimumScaleFactor = 0.7;
    const sl = txt(col, stTxt + (kcalTxt ? ' • ' + kcalTxt : ''), 12, C.white, true); sl.lineLimit = 1; sl.minimumScaleFactor = 0.6;
    col.addImage(bar(st ? st.n / st.goal : 0, 150, 6, new Color('#3fa7d6')));
    const sp = (diffTxt ? diffTxt : '') + (day && day.sport ? (diffTxt ? ' · ' : '') + day.sport.icon + ' ' + hm(day.sport.t) : (diffTxt ? '' : '😴 Pas de séance'));
    const spT = txt(col, sp, 11, st && st.diff != null && st.diff < 0 ? new Color('#ffb27a') : C.lime, true); spT.lineLimit = 1; spT.minimumScaleFactor = 0.7;
    w.addSpacer();
    const f = txt(w, 'Synchro ' + (data.gen || '').slice(11, 16).replace(':', 'h') + (snap ? '' : ' · compteurs à 0 (↻ Widget dans l\'app)'), 8, C.dim); f.lineLimit = 1;
    return w;
  }
  // petit
  const top = w.addStack(); top.layoutHorizontally();
  txt(top, 'MA SÈCHE', 10, C.orange, true); top.addSpacer(); txt(top, day ? day.icon : '', 12);
  w.addSpacer(4);
  txt(w, next ? 'Prochain · ' + hm(next.m.t) : 'Ce soir', 11, C.dim, true);
  const n = txt(w, next ? next.m.n : 'Repas cochés ✓', 14, C.white, true); n.lineLimit = st ? 1 : 2; n.minimumScaleFactor = 0.7;
  if (next) { const d = w.addDate(next.when); d.applyRelativeStyle(); d.font = Font.heavyRoundedSystemFont(16); d.textColor = C.orange; d.lineLimit = 1; d.minimumScaleFactor = 0.6; }
  w.addSpacer();
  txt(w, (snap ? Math.round(eatK) + ' / ' : '') + kcalT + ' kcal', 12, C.white, true);
  w.addImage(bar(kcalT ? eatK / kcalT : 0, 130, 5, C.lime));
  if (st) { w.addSpacer(3); const s2 = txt(w, '👟 ' + fmtInt(st.n) + (kcalTxt ? ' • ' + kcalTxt : (st.diff != null ? '  ' + (st.diff >= 0 ? '+' : '−') + fmtInt(Math.abs(st.diff)) : '')), 11, st.diff != null && st.diff < 0 ? new Color('#ffb27a') : C.lime, true); s2.lineLimit = 1; s2.minimumScaleFactor = 0.7; }
  return w;
}

/* ---------- Point d'entrée ---------- */
async function main() {
  const q = (args && args.queryParameters) || {};
  // 1) Appelé par le raccourci (Raccourcis iOS) : enregistre les pas, en arrière-plan, sans rien afficher
  const sp = args && (args.shortcutParameter || (args.plainTexts && args.plainTexts[0]));
  if (sp && /MS-PAS/.test(String(sp))) {
    const list = parseStepLines(sp);
    if (list.length) {
      const today = list.slice().sort((a, b) => (a.d + a.at) < (b.d + b.at) ? 1 : -1)[0];
      writeText('ma-seche-pas.txt', 'MS-PAS;' + today.d + ';' + hm(today.at).replace('h', ':') + ';' + today.n + ';' + (today.km != null ? today.km : ''));
      await mergeHist(list);
      // V4.2 : relais facultatif vers l'app (canal ntfy secret choisi dans l'app) → pas visibles sans rien coller
      let relayed = '';
      try {
        const data = await readData();
        if (data && data.relay && /^ms-[0-9a-f]{16,}$/.test(data.relay)) {
          const r = new Request('https://ntfy.sh/' + data.relay);
          r.method = 'POST'; r.timeoutInterval = 15;
          r.headers = { 'Title': 'Ma seche - pas', 'Tags': 'footprints', 'Priority': '1', 'Cache': 'yes' };
          r.body = list.map(e => 'MS-PAS;' + e.d + ';' + hm(e.at).replace('h', ':') + ';' + e.n + ';' + (e.km != null ? e.km : '')).join('\n');
          await r.loadString(); relayed = ' · envoyé à l\'app';
        }
      } catch (e) { relayed = ' · relais indisponible'; }
      Script.setShortcutOutput('OK ' + list.map(e => e.d + ' ' + e.n).join(', ') + relayed);
      return;
    }
    Script.setShortcutOutput(list.length ? 'OK ' + list.map(e => e.d + ' ' + e.n).join(', ') : 'Aucune ligne MS-PAS');
    return;
  }
  // 2) Depuis l'app : copier tout l'historique des pas pour l'importer
  if (q.export === 'pas') {
    try { await readStepsFile(); } catch (e) { }
    const h = await readHist(); const keys = Object.keys(h).sort();
    const line = 'MS-HIST;' + keys.map(k => k + ',' + h[k].n + ',' + (h[k].km != null ? h[k].km : '') + ',' + hm(h[k].at || 1439).replace('h', ':')).join(';');
    Pasteboard.copy(line);
    const a = new Alert(); a.title = '👟 Historique copié'; a.message = keys.length + ' jour(s) copiés. Reviens dans Ma sèche et touche « Coller ».'; a.addAction('OK'); await a.presentAlert();
    return;
  }
  if (q.d) {
    let data;
    try { data = JSON.parse(b64decode(q.d)); } catch (e) { const a = new Alert(); a.title = 'Données illisibles'; a.message = 'Renvoie depuis l\'app (lien coupé ?). ' + e; a.addAction('OK'); await a.presentAlert(); return; }
    writeData(data);
    let n = 0, err = '';
    if (q.notif !== '0') { try { n = await scheduleAll(data.notif || []); } catch (e) { err = String(e); } }
    if (Array.isArray(data.once)) { try { n += await scheduleOnce(data.once); } catch (e) { err = err || String(e); } } // V5.7 : rappel du stock
    const a = new Alert();
    a.title = '✓ Ma sèche synchronisée';
    a.message = (q.notif !== '0' ? n + ' rappels programmés (ils sonnent même app fermée).\n' : 'Widget mis à jour.\n') + (err ? 'Erreur notifications : ' + err + '\n' : '') + 'Tu peux revenir dans Ma sèche.';
    a.addAction('OK'); await a.presentAlert();
    return;
  }
  const data = await readData();
  const fam = config.widgetFamily || 'medium';
  const fileSteps = await readStepsFile();
  const w = data ? build(data, fam, fileSteps, args && args.widgetParameter) : emptyWidget(fam);
  if (config.runsInWidget) { Script.setWidget(w); }
  else if (q.list) {
    const p = await Notification.allPending();
    const a = new Alert(); a.title = 'Rappels programmés'; a.message = p.filter(x => (x.identifier || '').indexOf(PREFIX) === 0).length + ' rappels Ma sèche en attente.'; a.addAction('OK'); await a.presentAlert();
  } else { await w.presentMedium(); }
}
await main();
Script.complete();
