/* Ma sèche — V5.7 : le stock intelligent (ST-03 à ST-41), partie sans écran (testée sous Node).
 * Le stock est une liste de LOTS : deux pots de skyr achetés à deux dates = deux lots, deux dates (ST-06).
 * state.stock = {
 *   v: 1,
 *   lots:  [{ k, id, g, buy, end, kind, place, opened, cooked, frozen, src }]
 *          kind : 'limite' (date imprimée « à consommer jusqu'au »), 'pref' (imprimée « de préférence avant »),
 *                 'est' (estimée par la table de conservation), 'def' (défaut prudent, produit inconnu)
 *          place : 'frigo' | 'placard' | 'congel' ; src : 'scan' | 'texte' | 'courses' | 'dimanche' | 'manuel' | 'reste' | 'migration'
 *   free:  { 'x:nom': { n, cat, packG, brand, code } }  produits hors catalogue (ST-05, ST-15)
 *   codes: { ean: id }                                    codes-barres appris (ST-16)
 *   queue: [{ code, at, n }]                              codes lus sans réseau, « À identifier »
 *   lost:  [{ id, g, at, eur }]                           compteur « Perdu » (ST-25)
 *   base:  { id: 'low' }                                  stock de base « Presque fini » (ST-26)
 * }
 * state.inventory (l'ancien stock, une quantité par produit) reste tenu à jour par Stock.sync() pour tout le code existant. */
const Stock = (() => {
  const DAY = 86400000;
  const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const parse = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + Math.round(n)); return iso(d); };
  const diff = (a, b) => Math.round((parse(b) - parse(a)) / DAY); // b − a en jours
  const cat = () => (typeof CAT_INDEX !== 'undefined' ? CAT_INDEX : {});
  const norm = s => String(s || '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ' ');
  const sing = w => (w.length > 3 && /[sx]$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w);
  let seq = 0;
  const key = () => 'L' + Date.now().toString(36) + (seq++).toString(36);

  function ensure(s, today) {
    if (s.stock && s.stock.v) { ['lots', 'queue', 'lost'].forEach(k => { if (!Array.isArray(s.stock[k])) s.stock[k] = []; }); ['free', 'codes', 'base'].forEach(k => { s.stock[k] = s.stock[k] || {}; }); return s.stock; }
    // ST-06 : migration de l'ancien stock (une quantité, une date) → un lot unique par produit ; rien ne se perd
    const st = { v: 1, lots: [], free: {}, codes: {}, queue: [], lost: [], base: {} };
    const inv = s.inventory || {};
    Object.keys(inv).forEach(id => {
      const x = inv[id] || {}; if (!(x.g > 0)) return;
      const p = prod(s, id) || { id };
      const buy = x.date || today; const place = shelfRow(p).place;
      const printed = x.exp || null;
      st.lots.push({ k: key(), id, g: x.g, buy, end: printed || addDays(buy, shelfLife(p, place)), kind: printed ? (shelfRow(p).printed || 'pref') : 'est', place, opened: null, cooked: false, frozen: null, src: 'migration' });
    });
    // les codes déjà associés à un produit du catalogue (fiches Open Food Facts) sont appris d'office
    Object.keys(s.off || {}).forEach(id => { const o = s.off[id]; if (o && o.code && cat()[id]) st.codes[String(o.code)] = id; });
    s.stock = st;
    sync(s);
    return st;
  }
  /* produit du catalogue ou hors catalogue, sous une forme commune */
  function prod(s, id) {
    const C = cat()[id]; if (C) return C;
    const f = s && s.stock && s.stock.free && s.stock.free[id];
    if (f) return { id, n: f.n, s: f.n, cat: f.cat, pk: f.packG || 0, free: true, brand: f.brand || '' };
    if (/^reste:/.test(id)) return { id, n: 'Reste', s: 'Reste', cat: 'reste', free: true };
    return null;
  }
  function name(s, id) { const p = prod(s, id); return p ? (p.s || p.n || id) : id; }
  /* l'ancien stock par produit, recalculé depuis les lots (pour le moteur, la liste de courses, Finir mes restes…) */
  function sync(s) {
    const inv = {};
    (s.stock ? s.stock.lots : []).forEach(l => {
      if (!(l.g > 0) || !cat()[l.id]) return;
      const x = inv[l.id] || (inv[l.id] = { g: 0, date: l.buy, exp: l.end });
      x.g += l.g; if (l.buy > x.date) x.date = l.buy; if (l.end < x.exp) x.exp = l.end;
    });
    Object.keys(inv).forEach(id => { inv[id].g = Math.round(inv[id].g); });
    s.inventory = inv;
    return inv;
  }
  /* ---------- dates (ST-04 : imprimée d'abord, sinon estimée, sinon défaut prudent) ---------- */
  function estimateEnd(p, place, buy, stateKind) { return addDays(buy, shelfLife(p, place, stateKind)); }
  function addLot(s, o, today) {
    ensure(s, today);
    const p = prod(s, o.id) || { id: o.id, cat: o.cat || 'frais' };
    const row = shelfRow(p);
    const place = o.place || row.place;
    const buy = o.buy || today;
    let end, kind;
    if (o.nodate) { end = addDays(buy, 730); kind = 'none'; } // V5.8 : « Sans date / longue conservation »
    else if (o.printed) { end = o.printed; kind = o.printedKind || row.printed || 'pref'; }
    else if (p.free && !p.cat) { end = addDays(buy, 5); kind = 'def'; }
    else { end = estimateEnd(p, place, buy, o.cooked ? 'cooked' : null); kind = (p.free && ['frais', 'sec'].indexOf(p.cat) >= 0) ? 'def' : 'est'; }
    if (shelfIsBase(p) && !o.printed) kind = 'base';
    const same = s.stock.lots.find(l => l.id === o.id && l.buy === buy && l.end === end && l.place === place && !l.opened && !!l.cooked === !!o.cooked && l.kind === kind);
    if (same && (same.ut || null) === (o.ut || null)) { same.g += o.g; same.g0 = (same.g0 || 0) + o.g; return same; }
    const lot = { k: key(), id: o.id, g: o.g, g0: o.g, buy, end, kind, place, opened: null, cooked: !!o.cooked, frozen: place === 'congel' ? buy : null, src: o.src || 'manuel' };
    if (o.ut) lot.ut = o.ut; // V5.8 (V57-07) : l'unité que tu as tapée (g, kg, l…) ou « portion » pour un produit à toi sans quantité
    s.stock.lots.push(lot);
    if (s.stock.base[o.id]) delete s.stock.base[o.id];
    return lot;
  }
  function lotByKey(s, k) { return s.stock.lots.find(l => l.k === k); }
  function clean(s) { s.stock.lots = s.stock.lots.filter(l => l.g > 0.5); }
  /* ST-23 : « Mangé » consomme d'abord le lot qui périme le plus tôt (premier arrivé, premier sorti). Renvoie ce qu'il faut pour annuler. */
  function consume(s, id, g, today) {
    ensure(s, today);
    const lots = s.stock.lots.filter(l => l.id === id && l.g > 0).sort((a, b) => (a.end < b.end ? -1 : a.end > b.end ? 1 : a.buy < b.buy ? -1 : 1));
    const taken = []; let left = g;
    for (const l of lots) { if (left <= 0) break; const t = Math.min(l.g, left); l.g -= t; left -= t; taken.push({ lot: Object.assign({}, l, { g: 0 }), g: t }); }
    clean(s); sync(s);
    return taken;
  }
  /* ST-33 : annuler un repas remet les quantités dans le bon lot */
  function restore(s, taken) {
    (taken || []).forEach(t => { const l = lotByKey(s, t.lot.k); if (l) l.g += t.g; else s.stock.lots.push(Object.assign({}, t.lot, { g: t.g })); });
    sync(s);
  }
  /* ST-24 : les quatre gestes d'une ligne */
  function eatLot(s, k, g) { const l = lotByKey(s, k); if (!l) return 0; const t = Math.min(l.g, g == null ? (l.ut === 'portion' ? PORTION : unitG(prod(s, l.id), l.g)) : g); l.g -= t; clean(s); sync(s); return t; }
  function openLot(s, k, today, cooked) {
    const l = lotByKey(s, k); if (!l) return null; const p = prod(s, l.id) || { id: l.id };
    l.opened = today; if (cooked) l.cooked = true;
    const e = addDays(today, shelfLife(p, l.place === 'congel' ? 'frigo' : l.place, cooked ? 'cooked' : 'open'));
    if (e < l.end) { l.end = e; l.kind = 'est'; }
    sync(s); return l;
  }
  function freezeLot(s, k, today) {
    const l = lotByKey(s, k); if (!l) return null; const p = prod(s, l.id) || { id: l.id };
    l.place = 'congel'; l.frozen = today; l.kind = 'est';
    l.end = addDays(today, p.g === 'poisson-blanc' ? 180 : p.g === 'poisson-gras' ? 90 : 90); // 3 mois, 6 pour le poisson maigre
    sync(s); return l;
  }
  function thawLot(s, k, today) { const l = lotByKey(s, k); if (!l) return null; l.place = 'frigo'; l.end = today; l.kind = 'est'; l.opened = today; sync(s); return l; }
  function loseLot(s, k, today, eur) {
    const l = lotByKey(s, k); if (!l) return null;
    s.stock.lost.push({ id: l.id, g: l.g, at: today, eur: Math.round((eur || 0) * 100) / 100 });
    l.g = 0; clean(s); sync(s); return l;
  }
  /* ---------- urgence (ST-20) : 4 couleurs, toujours avec un mot et un nombre ---------- */
  function daysLeft(l, today) { return diff(today, l.end); }
  function urgency(l, today) {
    if (l.kind === 'base') return { lvl: 'stock', word: 'Stock', days: null };
    const d = daysLeft(l, today);
    const lvl = d <= 3 ? 'vite' : d <= 7 ? 'semaine' : d <= 28 ? 'tient' : 'stock';
    return { lvl, word: { vite: 'Vite', semaine: 'Cette semaine', tient: 'Tient', stock: 'Stock' }[lvl], days: d };
  }
  function daysText(d) { return d == null ? '' : d < 0 ? 'date passée de ' + (-d) + ' j' : d === 0 ? 'aujourd\'hui' : d === 1 ? 'demain' : d > 365 ? 'plus d\'un an' : d + ' jours'; } // V5.8 (V57-05)
  /* ---------- ST-04 : la date imprimée, écrite à la belge ---------- */
  function parseDate(str, today) {
    let t = norm(str).replace(/\s+/g, ' ').trim(); if (!t) return null;
    const ty = +String(today).slice(0, 4);
    const fullYear = y => (y < 100 ? 2000 + y : y);
    const valid = (y, m, d) => { const x = new Date(y, m - 1, d); return x.getFullYear() === y && x.getMonth() === m - 1 && x.getDate() === d ? iso(x) : null; };
    const endOfMonth = (y, m) => iso(new Date(y, m, 0));
    let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t); if (m) return valid(+m[1], +m[2], +m[3]);
    t = t.replace(/^(a consommer (jusqu au|de preference avant( le| fin)?)|tht|dlc|dluo|ddm|exp|best before|ten minste houdbaar tot|te gebruiken tot)\s*:?\s*/, '');
    const fin = /^(fin|end|eind)\s+/.test(t); t = t.replace(/^(fin|end|eind)\s+/, '');
    m = /^(\d{1,2})[.\/\- ](\d{1,2})[.\/\- ](\d{2}|\d{4})$/.exec(t); if (m) return valid(fullYear(+m[3]), +m[2], +m[1]);
    m = /^(\d{1,2})[.\/\- ](\d{2}|\d{4})$/.exec(t); if (m && +m[1] >= 1 && +m[1] <= 12 && (m[2].length === 4 || fin)) return endOfMonth(fullYear(+m[2]), +m[1]);
    m = /^(\d{1,2})[.\/\- ](\d{1,2})$/.exec(t); if (m && !fin && +m[2] <= 12) { let d = valid(ty, +m[2], +m[1]); if (d && d < today) d = valid(ty + 1, +m[2], +m[1]); return d; }
    m = /^(\d{1,2})[.\/\- ](\d{2})$/.exec(t); if (m) return endOfMonth(2000 + +m[2], +m[1]);
    return null;
  }
  /* ---------- quantités en unités naturelles (ST-14) ---------- */
  const PACKW = p => !p ? 'paquet' : p.free ? 'paquet' : p.g === 'oeufs' ? 'boîte' : p.r === 'conserves' ? 'boîte' : (p.g === 'laitier-sl' || p.g === 'laitier-maigre' || p.g === 'yaourt') ? 'pot'
    : (p.r === 'viande' || p.r === 'poisson') ? 'barquette' : p.r === 'surgeles' ? 'sachet' : p.g === 'huile' ? 'bouteille' : p.g === 'lait' ? 'pack' : p.r === 'pain' ? 'pain'
    : (p.r === 'fl' && /pièce/.test(p.u || '')) ? 'pièce' : 'paquet';
  function unitG(p, g) { if (!p) return g; if (p.unit) return p.unit; if (p.pk) return Math.min(g, p.pk); return g; }
  function plural(w, n) { return n > 1.25 && !/[sx]$/.test(w) ? w.replace(/^(\S+)/, x => x + 's') : w; }
  function frac(n) { const r = Math.round(n * 2) / 2; return (r % 1 ? (r < 1 ? '½' : Math.floor(r) + ' ½') : String(r)); }
  const PORTION = 250; // V5.8 (V57-07) : « une sauce maison » = 1 portion, pas une quantité inventée
  const kgTxt = g => (g >= 1000 ? String(Math.round(g / 100) / 10).replace('.', ',') + ' kg' : g + ' g');
  const lTxt = g => (g >= 1000 ? String(Math.round(g / 100) / 10).replace('.', ',') + ' l' : g + ' ml');
  function qtyText(p, g, ut) {
    g = Math.round(g || 0);
    if (ut === 'portion') { const n = Math.max(1, Math.round(g / PORTION * 2) / 2); return frac(n) + ' portion' + (n >= 2 ? 's' : ''); }
    if (ut === 'g' || ut === 'kg') return kgTxt(g); // tu as dit des grammes : on répond en grammes
    if (ut === 'l' || ut === 'cl' || ut === 'ml') return lTxt(g);
    if (!p) return g + ' g';
    if (p.unit && p.unitLabel) { const n = g / p.unit; return frac(n) + ' ' + plural(p.unitLabel, n); }
    if (p.pk && !p.free) { const n = g / p.pk; if (Math.abs(n - Math.round(n * 2) / 2) < 0.08 && n >= 0.5) return frac(n) + ' ' + plural(PACKW(p), n); }
    if (p.g === 'lait' || p.g === 'huile') return (g >= 1000 ? String(Math.round(g / 100) / 10).replace('.', ',') + ' l' : g + ' ml');
    return g >= 1000 ? String(Math.round(g / 100) / 10).replace('.', ',') + ' kg' : g + ' g';
  }
  /* ---------- recherche tolérante (ST-14) : « pom » → pommes, fautes d'une lettre ---------- */
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 9;
    const d = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } }
    return d[b.length];
  }
  const STOP = /^(de|d|du|des|la|le|les|l|un|une|au|aux|en|et|a|avec|bio|delhaize|nature)$/;
  const words = t => norm(t).split(/[^a-z0-9]+/).filter(w => w && !STOP.test(w)).map(sing);
  const SYN = { oeuf: ['oeufs6'], poulet: ['poulet-filet'], blanc: ['poulet-filet'], skyr: ['skyr-sl'], 'fromage blanc': ['fb-sl'], yaourt: ['soja-yaourt'], riz: ['basmati'], pate: ['spaghetti'], spaghetti: ['spaghetti'], lentille: ['lent-corail'],
    flocon: ['avoine'], avoine: ['avoine'], sardine: ['sardines-dlz'], maquereau: ['maquereau-nat'], thon: ['thon-nat'], cabillaud: ['cabillaud-s'], saumon: ['saumon'], tomate: ['tomcerise'], 'pomme de terre': ['pdt'], patate: ['pdt'], epinard: ['epinard-s'], huile: ['huile-ev'], lait: ['lait-sl'], pain: ['pain-harrys'], banane: ['banane'], pomme: ['pomme'] };
  function search(s, q, max, strict) {
    const qw = words(q); if (!qw.length) return [];
    const qn = qw.join(' ');
    const C = cat(); const pool = Object.keys(C).map(id => C[id]).filter(p => !p.excl);
    Object.keys((s && s.stock && s.stock.free) || {}).forEach(id => pool.push(prod(s, id)));
    const scored = pool.map(p => {
      const nameW = words((p.s || '') + ' ' + (p.n || '') + ' ' + (p.unitLabel || '') + ' ' + (p.id || '').replace(/-/g, ' '));
      const shortW = words(p.s || p.n || '');
      let sc = 0, hit = 0;
      qw.forEach(w => {
        const s0 = sc;
        if (shortW.indexOf(w) >= 0) sc += 6; else if (nameW.indexOf(w) >= 0) sc += 4;
        else if (w.length >= 3 && nameW.some(x => x.indexOf(w) === 0)) sc += 3;
        else if (w.length >= 4 && nameW.some(x => lev(x, w) <= (w.length >= 7 ? 2 : 1))) sc += 2;
        if (sc > s0) hit++;
      });
      if (strict && hit < qw.length) sc = 0; // dans une phrase, tous les mots doivent correspondre (« sauce maison » n'est pas de la sauce soja)
      if (sc && SYN[qn] && SYN[qn].indexOf(p.id) >= 0) sc += 5;
      else if (sc && qw.some(w => SYN[w] && SYN[w].indexOf(p.id) >= 0)) sc += 3;
      if (sc && s && s.bought && s.bought[p.id]) sc += 1;
      if (sc && p.lac === 'riche') sc -= 2;
      if (sc && shortW.length === qw.length && sc >= 6 * qw.length) sc += 2;
      return { p, sc };
    }).filter(x => x.sc > 0).sort((a, b) => b.sc - a.sc || String(a.p.s).length - String(b.p.s).length);
    return scored.slice(0, max || 8).map(x => x.p);
  }
  /* ---------- ST-11 : une phrase de texte ou de voix → des lignes de stock ---------- */
  const NUM = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, quinze: 15, vingt: 20, demi: 0.5, demie: 0.5, douzaine: 12, quelques: 3, plusieurs: 3 };
  const UNITS = { boite: 'pack', barquette: 'pack', pot: 'pack', paquet: 'pack', sachet: 'pack', bouteille: 'pack', brique: 'pack', pack: 'pack', filet: 'pack', sac: 'pack', bocal: 'pack', conserve: 'pack',
    piece: 'piece', tranche: 'piece', kg: 'kg', kilo: 'kg', g: 'g', gr: 'g', gramme: 'g', l: 'l', litre: 'l', cl: 'cl', ml: 'ml' };
  function parsePhrase(s, text) {
    const parts = String(text || '').split(/\s*(?:,|;|\n|\+|\bet\b|\bpuis\b)\s*/i).map(x => x.trim()).filter(Boolean);
    return parts.map(raw => {
      let t = norm(raw).replace(/\s+/g, ' ').trim();
      let n = null, unit = null;
      let m = /^(\d+(?:[.,]\d+)?)\s*(kg|g|gr|l|cl|ml)?\b\s*/.exec(t);
      if (m) { n = parseFloat(m[1].replace(',', '.')); if (m[2]) unit = UNITS[m[2]]; t = t.slice(m[0].length); }
      else { m = /^(une? demie?|une? douzaine|[a-z]+)\s+/.exec(t); if (m && NUM[m[1].replace(/^une? /, '')] != null) { n = NUM[m[1].replace(/^une? /, '')]; if (/^une? demie?$/.test(m[1])) n = 0.5; if (/douzaine/.test(m[1])) n = 12; t = t.slice(m[0].length); } }
      t = t.replace(/^(de |d |des |du )/, '');
      m = /^([a-z]+)\s+(?:de |d |des |du )?/.exec(t);
      if (m && UNITS[sing(m[1])] && t.slice(m[0].length).trim()) { unit = unit || UNITS[sing(m[1])]; t = t.slice(m[0].length); }
      t = t.replace(/^(de |d |des |du )/, '').trim();
      const found = search(s, t, 3, true); const p = found[0] || null;
      let g = null; const given = n != null; if (n == null) n = 1;
      const ut = unit === 'kg' || unit === 'g' || unit === 'l' || unit === 'cl' || unit === 'ml' ? unit : (!p && unit !== 'pack' && unit !== 'piece' ? 'portion' : null);
      if (!p) { // V5.8 (V57-07) : produit à toi — des grammes si tu en as donné, sinon des portions (« une sauce maison » = 1 portion)
        if (unit === 'kg' || unit === 'l') g = n * 1000; else if (unit === 'g' || unit === 'ml') g = n; else if (unit === 'cl') g = n * 10; else g = n * PORTION;
      }
      if (p) {
        if (unit === 'kg') g = n * 1000; else if (unit === 'g') g = n; else if (unit === 'l') g = n * 1000; else if (unit === 'cl') g = n * 10; else if (unit === 'ml') g = n;
        else if (unit === 'pack') g = n * (p.pk || p.unit || 100);
        else if (unit === 'piece') g = n * (p.unit || (p.pk && p.pk < 500 ? p.pk : 100));
        else g = n * (p.unit || p.pk || 100); // « 4 pommes » : des pièces ; « 2 skyr » : des pots
      }
      return { raw, ut, given, id: p ? p.id : null, name: p ? (p.s || p.n) : raw.replace(/^\s*([\d.,]+\s*(kg|g|l|cl|ml)?|une?|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|quelques|plusieurs)\s+/i, '').trim(), n, unit, g: g != null ? Math.round(g) : null, alts: found.slice(1).map(x => x.id) };
    });
  }
  /* ---------- liens avec le plan ---------- */
  /* ST-31 : grammes disponibles le jour d'un repas : un lot périmé ce jour-là ne compte pas comme « déjà là » */
  function availOn(s, id, date) { return (s.stock ? s.stock.lots : []).filter(l => l.id === id && l.g > 0 && l.end >= date).reduce((a, l) => a + l.g, 0); }
  /* ST-30 : produits à finir (date ≤ horizon) → { id: dernier jour utile } */
  function urgentMap(s, today, horizon) {
    const out = {}; (s.stock ? s.stock.lots : []).forEach(l => { if (!(l.g > 0) || l.kind === 'base' || !cat()[l.id]) return; const d = diff(today, l.end); if (d >= 0 && d <= (horizon || 7)) { if (!out[l.id] || l.end < out[l.id]) out[l.id] = l.end; } });
    return out;
  }
  /* ST-32 : un souper fait en double laisse un reste cuit, valable 3 jours */
  function addLeftover(s, o, today) {
    ensure(s, today);
    const id = 'reste:' + (o.tpl || 'plat') + ':' + today;
    s.stock.free[id] = { n: 'Reste : ' + (o.name || 'plat'), cat: 'reste', tpl: o.tpl || null, kcal: o.kcal || null };
    return addLot(s, { id, g: o.g || 400, place: 'frigo', buy: today, cooked: true, src: 'reste' }, today);
  }
  function lostMonth(s, today) { const ym = String(today).slice(0, 7); const l = (s.stock ? s.stock.lost : []).filter(x => String(x.at).slice(0, 7) === ym); return { n: l.length, eur: Math.round(l.reduce((a, x) => a + (x.eur || 0), 0) * 100) / 100 }; }
  /* ---------- ST-16 : les codes-barres appris ---------- */
  // V5.8 : un code appris garde aussi le poids (ou volume) par unité : codes[code] = { id, u } (ou l'id seul, format V5.7)
  const codeEntry = (s, c) => { const st = s.stock || {}; const C = st.codes || {}; return C[c] || (c.length === 13 && c[0] === '0' ? C[c.slice(1)] : null) || null; };
  function knownCode(s, code) { const c = String(code || '').replace(/\D/g, ''); if (!c) return null; const e = codeEntry(s, c); const id = e && typeof e === 'object' ? e.id : e; return id && prod(s, id) ? id : null; }
  function codeUnit(s, code) { const c = String(code || '').replace(/\D/g, ''); const e = c ? codeEntry(s, c) : null; return e && typeof e === 'object' && e.u > 0 ? e.u : null; }
  function learnCode(s, code, id, u) {
    const c = String(code || '').replace(/\D/g, ''); if (!c || !id) return;
    const old = s.stock.codes[c]; const ou = old && typeof old === 'object' && old.id === id ? old.u : null;
    const uu = u > 0 ? Math.round(u) : ou; s.stock.codes[c] = uu ? { id, u: uu } : id;
  }
  function freeId(nameTxt) { return 'x:' + norm(nameTxt).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40); }
  function addFree(s, o) { const id = o.id || freeId(o.n); s.stock.free[id] = Object.assign(s.stock.free[id] || {}, { n: o.n, cat: o.cat || 'frais', packG: o.packG || 0, brand: o.brand || '', code: o.code || '' }); return id; }
  /* catégorie d'un produit Open Food Facts → frais / sec / surgelé / conserve (ST-15, cas 3) */
  function offCat(off) {
    const t = norm([(off.cats || []).join(' '), off.name, off.quantity].join(' '));
    if (/frozen|surgel|congel|diepvries/.test(t)) return 'surgele';
    if (/canned|conserve|en:canned|boite|blik/.test(t)) return 'conserve';
    if (/dairies|yogurt|yaourt|fromage|cheese|meat|viande|fish|poisson|fresh|frais|salad|egg|oeuf|dessert|cream/.test(t)) return 'frais';
    if (/pasta|rice|riz|cereal|biscuit|snack|sauce|condiment|spice|epice|oil|huile|chocolate|cereale|beverage|boisson|coffee|cafe|tea|the|flour|farine|sugar|sucre|nut|noix|chip/.test(t)) return 'sec';
    return 'frais';
  }
  function offPackG(off) { const m = /(\d+(?:[.,]\d+)?)\s*(kg|g|l|cl|ml)\b/i.exec(off.quantity || ''); if (!m) return off.prodQ || 0; const v = parseFloat(m[1].replace(',', '.')); return Math.round(v * ({ kg: 1000, g: 1, l: 1000, cl: 10, ml: 1 })[m[2].toLowerCase()]); }
  return { DAY, iso, addDays, diff, norm, ensure, prod, name, sync, estimateEnd, addLot, lotByKey, consume, restore, eatLot, openLot, freezeLot, thawLot, loseLot,
    daysLeft, urgency, daysText, parseDate, qtyText, unitG, packWord: PACKW, search, parsePhrase, availOn, urgentMap, addLeftover, lostMonth, knownCode, codeUnit, learnCode, freeId, addFree, offCat, offPackG };
})();
if (typeof module !== 'undefined') module.exports = { Stock };
