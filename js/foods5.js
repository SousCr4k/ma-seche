/* =====================================================================
 * Ma sèche V5.0 — BASE D'ALIMENTS UNIFIÉE
 * Chaque aliment affiche d'où viennent ses chiffres (badge de fiabilité) :
 *   Labo        → tables officielles (NUBEL, CIQUAL…) : réservé, licence à vérifier, pas encore importé
 *   Étiquette   → valeurs recopiées de l'emballage (produits Delhaize du catalogue)
 *   Communauté  → Open Food Facts (avec score de complétude)
 *   Perso       → aliments et recettes créés par toi
 *   Estimé      → valeurs moyennes génériques, plats hors-plan, IA, resto
 * Contrôle automatique : kcal ≈ 4 P + 4 G + 9 L (écart > 10 % signalé).
 * ===================================================================== */
/* Génériques (pour 100 g) : [id, nom, alias, catégorie, kcal, P, G, L, unités {u: g}, état, id jumeau cru/cuit] */
const GEN_RAW = [
  // Volailles, viandes
  ['g-poulet-cru', 'Blanc de poulet cru', 'blanc de poulet|filet de poulet|poulet|escalope de poulet', 'viande', 110, 23, 0, 1.5, { 'pièce': 140 }, 'cru', 'g-poulet-cuit'],
  ['g-poulet-cuit', 'Blanc de poulet cuit', 'blanc de poulet cuit|poulet cuit|poulet grille', 'viande', 160, 31, 0, 3.5, { 'pièce': 110 }, 'cuit', 'g-poulet-cru'],
  ['g-dinde-cru', 'Escalope de dinde crue', 'dinde|escalope de dinde', 'viande', 105, 23.5, 0, 1.2, { 'pièce': 120 }, 'cru', 'g-dinde-cuit'],
  ['g-dinde-cuit', 'Escalope de dinde cuite', 'dinde cuite', 'viande', 150, 32, 0, 2.2, { 'pièce': 95 }, 'cuit', 'g-dinde-cru'],
  ['g-boeuf5-cru', 'Haché de bœuf 5 % MG cru', 'hache|steak hache|boeuf hache|viande hachee', 'viande', 125, 21, 0, 4.5, { 'pièce': 125 }, 'cru', 'g-boeuf5-cuit'],
  ['g-boeuf5-cuit', 'Haché de bœuf 5 % MG cuit', 'steak hache cuit', 'viande', 170, 27, 0, 7, { 'pièce': 95 }, 'cuit', 'g-boeuf5-cru'],
  ['g-steak-cru', 'Steak de bœuf (rumsteck) cru', 'steak|rumsteck|boeuf', 'viande', 125, 22, 0, 4, { 'pièce': 180 }, 'cru', 'g-steak-cuit'],
  ['g-steak-cuit', 'Steak de bœuf cuit', 'steak cuit', 'viande', 175, 30, 0, 6, { 'pièce': 140 }, 'cuit', 'g-steak-cru'],
  ['g-porc-filet', 'Filet de porc cru', 'filet de porc|porc', 'viande', 120, 22, 0, 3.5, {}, 'cru', null],
  ['g-jambon', 'Jambon cuit (dégraissé)', 'jambon|jambon blanc', 'viande', 110, 20, 1, 3, { 'tranche': 30 }, null, null],
  ['g-boulettes', 'Boulettes sauce tomate (maison)', 'boulettes sauce tomate|boulettes|balletjes', 'plat', 165, 10, 7, 11, { 'pièce': 60 }, null, null],
  // Poissons
  ['g-cabillaud-cru', 'Cabillaud cru', 'cabillaud|colin|merlu|poisson blanc|lieu', 'poisson', 80, 18, 0, 0.7, { 'pièce': 130 }, 'cru', 'g-cabillaud-cuit'],
  ['g-cabillaud-cuit', 'Cabillaud cuit', 'cabillaud cuit|poisson blanc cuit', 'poisson', 105, 23, 0, 0.9, { 'pièce': 100 }, 'cuit', 'g-cabillaud-cru'],
  ['g-saumon-cru', 'Saumon cru', 'saumon|pave de saumon', 'poisson', 205, 20, 0, 13.5, { 'pièce': 125 }, 'cru', 'g-saumon-cuit'],
  ['g-saumon-cuit', 'Saumon cuit', 'saumon cuit', 'poisson', 230, 25, 0, 14, { 'pièce': 105 }, 'cuit', 'g-saumon-cru'],
  ['g-crevettes', 'Crevettes décortiquées cuites', 'crevettes|crevettes grises|gambas', 'poisson', 95, 21, 0.5, 1, {}, null, null],
  ['g-sardines', 'Sardines à l\'huile égouttées', 'sardines', 'poisson', 210, 24, 0, 12.5, { 'boîte': 90 }, null, null],
  ['g-maquereau', 'Maquereau en conserve', 'maquereau', 'poisson', 200, 19, 1, 13.5, { 'boîte': 120 }, null, null],
  ['g-thon', 'Thon au naturel égoutté', 'thon|thon au naturel', 'poisson', 115, 26, 0, 1, { 'boîte': 52 }, null, null],
  // Œufs, laitiers
  ['g-oeuf', 'Œuf entier', 'oeuf|oeufs|œuf|œufs|oeuf dur|oeuf au plat', 'oeuf', 143, 12.6, 0.7, 9.9, { 'pièce': 50 }, null, null],
  ['g-blanc-oeuf', 'Blanc d\'œuf', 'blanc d oeuf|blancs d oeufs', 'oeuf', 50, 11, 0.7, 0.2, { 'pièce': 33 }, null, null],
  ['g-skyr', 'Skyr nature', 'skyr', 'laitier', 63, 11, 4, 0.2, { 'pot': 150 }, null, null],
  ['g-fromage-blanc0', 'Fromage blanc 0 %', 'fromage blanc|plattekaas|fromage blanc 0', 'laitier', 50, 8, 4, 0.1, { 'c. à soupe': 30 }, null, null],
  ['g-yaourt-nature', 'Yaourt nature', 'yaourt|yogourt', 'laitier', 60, 4, 5.5, 2.5, { 'pot': 125 }, null, null],
  ['g-lait-demi', 'Lait demi-écrémé', 'lait|lait demi ecreme', 'laitier', 46, 3.3, 4.8, 1.5, { 'verre': 200, 'tasse': 250 }, null, null],
  ['g-gouda', 'Gouda / fromage jeune', 'gouda|fromage|emmental|gruyere', 'laitier', 360, 25, 0, 28, { 'tranche': 20 }, null, null],
  ['g-mozza-light', 'Mozzarella light', 'mozzarella', 'laitier', 165, 19, 1, 9, { 'boule': 125 }, null, null],
  // Féculents (cru / cuit)
  ['g-riz-cru', 'Riz blanc cru', 'riz cru|riz basmati cru|riz', 'feculent', 352, 7.5, 78, 0.6, {}, 'cru', 'g-riz-cuit'],
  ['g-riz-cuit', 'Riz blanc cuit', 'riz cuit|riz basmati cuit|riz blanc', 'feculent', 130, 2.7, 28.5, 0.3, { 'portion': 180 }, 'cuit', 'g-riz-cru'],
  ['g-pates-cru', 'Pâtes crues', 'pates crues|spaghetti crus|penne crues|pates', 'feculent', 358, 12.5, 72, 1.5, {}, 'cru', 'g-pates-cuit'],
  ['g-pates-cuit', 'Pâtes cuites', 'pates cuites|spaghetti cuits|penne cuites', 'feculent', 155, 5.5, 31, 0.9, { 'portion': 200 }, 'cuit', 'g-pates-cru'],
  ['g-pdt-cru', 'Pommes de terre crues', 'pommes de terre crues|patates crues|pomme de terre', 'feculent', 77, 2, 17, 0.1, { 'pièce': 150 }, 'cru', 'g-pdt-cuit'],
  ['g-pdt-cuit', 'Pommes de terre cuites à l\'eau', 'pommes de terre cuites|pommes de terre|patates|pommes vapeur', 'feculent', 80, 2, 17.5, 0.1, { 'pièce': 140 }, 'cuit', 'g-pdt-cru'],
  ['g-couscous-perle-cru', 'Couscous perlé cru', 'couscous perle cru|ptitim|couscous perle', 'feculent', 355, 12, 73, 1.5, {}, 'cru', 'g-couscous-perle-cuit'],
  ['g-couscous-perle-cuit', 'Couscous perlé cuit', 'couscous perle cuit', 'feculent', 150, 5, 31, 0.6, {}, 'cuit', 'g-couscous-perle-cru'],
  ['g-flocons-avoine', 'Flocons d\'avoine', 'flocons d avoine|avoine|porridge', 'feculent', 375, 13, 60, 7, { 'c. à soupe': 10 }, null, null],
  ['g-pain', 'Pain gris / complet', 'pain|pain gris|pain complet|tartine', 'feculent', 245, 9, 43, 2.5, { 'tranche': 30 }, null, null],
  ['g-pain-blanc', 'Pain blanc', 'pain blanc|baguette', 'feculent', 265, 8.5, 51, 2.5, { 'tranche': 30 }, null, null],
  ['g-cramique', 'Cramique', 'cramique|craquelin', 'feculent', 300, 8, 50, 8, { 'tranche': 40 }, null, null],
  ['g-lentilles-cru', 'Lentilles crues', 'lentilles crues|lentilles corail|lentilles', 'feculent', 340, 24, 50, 1.5, {}, 'cru', 'g-lentilles-cuit'],
  ['g-lentilles-cuit', 'Lentilles cuites', 'lentilles cuites', 'feculent', 115, 9, 17, 0.4, {}, 'cuit', 'g-lentilles-cru'],
  ['g-polenta-cru', 'Polenta sèche', 'polenta', 'feculent', 360, 8, 77, 1.2, {}, 'cru', null],
  ['g-frites', 'Frites de friterie', 'frites de friterie|frites|cornet de frites', 'feculent', 290, 3.5, 34, 15, { 'cornet': 180 }, null, null],
  ['g-stoemp', 'Stoemp', 'stoemp', 'plat', 120, 2.5, 14, 6, { 'portion': 250 }, null, null],
  ['g-chicons-gratin', 'Chicons au gratin', 'chicons au gratin|chicon au gratin', 'plat', 120, 7, 5, 8, { 'pièce': 250 }, null, null],
  ['g-gaufre-liege', 'Gaufre de Liège', 'gaufre de liege|gaufre', 'dessert', 430, 6, 52, 22, { 'pièce': 90 }, null, null],
  // Légumes, fruits
  ['g-brocoli', 'Brocoli', 'brocoli', 'legume', 34, 2.8, 4, 0.4, {}, null, null],
  ['g-haricots-verts', 'Haricots verts', 'haricots verts|haricots', 'legume', 30, 1.8, 4.5, 0.2, {}, null, null],
  ['g-courgette', 'Courgette', 'courgette', 'legume', 17, 1.2, 2.5, 0.3, { 'pièce': 250 }, null, null],
  ['g-carotte', 'Carotte', 'carotte|carottes', 'legume', 36, 0.8, 7, 0.3, { 'pièce': 90 }, null, null],
  ['g-tomate', 'Tomate', 'tomate|tomates|tomates cerises', 'legume', 18, 0.9, 3, 0.2, { 'pièce': 100 }, null, null],
  ['g-epinards', 'Épinards', 'epinards', 'legume', 25, 2.9, 1.5, 0.4, {}, null, null],
  ['g-salade', 'Salade verte', 'salade|laitue', 'legume', 14, 1.3, 1.5, 0.2, { 'portion': 60 }, null, null],
  ['g-chicon', 'Chicon cru', 'chicon|chicons|endive', 'legume', 17, 1, 2.5, 0.1, { 'pièce': 120 }, null, null],
  ['g-poivron', 'Poivron', 'poivron', 'legume', 27, 1, 5, 0.3, { 'pièce': 160 }, null, null],
  ['g-banane', 'Banane', 'banane', 'fruit', 90, 1.1, 20, 0.3, { 'pièce': 120 }, null, null],
  ['g-pomme', 'Pomme', 'pomme', 'fruit', 53, 0.3, 12, 0.2, { 'pièce': 150 }, null, null],
  ['g-framboises', 'Framboises', 'framboises|fruits rouges', 'fruit', 45, 1.2, 6, 0.5, { 'poignée': 60 }, null, null],
  ['g-orange', 'Orange', 'orange|mandarine', 'fruit', 47, 0.9, 10, 0.2, { 'pièce': 150 }, null, null],
  // Matières grasses, sauces, divers
  ['g-huile-olive', 'Huile d\'olive', 'huile d olive|huile|huile de cuisson', 'gras', 900, 0, 0, 100, { 'c. à soupe': 10, 'c. à café': 4 }, null, null],
  ['g-beurre', 'Beurre', 'beurre', 'gras', 745, 0.7, 0.6, 82, { 'noisette': 10, 'c. à café': 5 }, null, null],
  ['g-beurre-cacahuete', 'Beurre de cacahuète', 'beurre de cacahuete|beurre de cacahuètes|peanut butter', 'gras', 620, 25, 14, 50, { 'c. à soupe': 15, 'c. à café': 6 }, null, null],
  ['g-mayo', 'Mayonnaise', 'mayonnaise|mayo', 'sauce', 690, 1.5, 2, 75, { 'c. à soupe': 15 }, null, null],
  ['g-ketchup', 'Ketchup', 'ketchup', 'sauce', 110, 1.5, 25, 0.2, { 'c. à soupe': 15 }, null, null],
  ['g-moutarde', 'Moutarde', 'moutarde', 'sauce', 150, 7, 5, 11, { 'c. à café': 5 }, null, null],
  ['g-sucre', 'Sucre', 'sucre', 'divers', 400, 0, 100, 0, { 'c. à café': 5, 'morceau': 5 }, null, null],
  ['g-miel', 'Miel', 'miel', 'divers', 320, 0.4, 80, 0, { 'c. à café': 7 }, null, null],
  ['g-choco-noir', 'Chocolat noir 70 %', 'chocolat noir|chocolat', 'snack', 580, 8, 33, 43, { 'carré': 10 }, null, null],
  ['g-whey', 'Protéine en poudre (whey)', 'whey|proteine en poudre|shaker', 'divers', 380, 78, 8, 5, { 'dose': 30 }, null, null]
];
const GEN = GEN_RAW.map(r => ({ id: r[0], n: r[1], al: r[2].split('|'), cat: r[3], m: [r[4], r[5], r[6], r[7]], units: r[8], state: r[9], twin: r[10] }));

const FOOD5 = (() => {
  const UNIT_G = { 'g': 1, 'ml': 1, 'c. à soupe': 15, 'c. à café': 5 };
  const CONF = {
    labo: { k: 'labo', t: 'Labo', lvl: 1 }, label: { k: 'label', t: 'Étiquette', lvl: 2 },
    comm: { k: 'comm', t: 'Communauté', lvl: 3 }, perso: { k: 'perso', t: 'Perso', lvl: 4 }, est: { k: 'est', t: 'Estimé', lvl: 5 }
  };
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/['’`-]/g, ' ').replace(/[^a-z0-9%.,\s]/g, ' ').replace(/\s+/g, ' ').trim();

  /* Contrôle de cohérence : kcal annoncées vs 4P + 4G + 9L */
  function coherence(m) {
    const [k, p, c, f] = m; if (!(k > 20)) return { ok: true };
    // les fibres (≈ 2 kcal/g) ne sont pas toujours connues : on tolère des kcal un peu au-dessus du calcul
    const calc = 4 * p + 4 * c + 9 * f; const d = k - calc; const dev = Math.abs(d) / k;
    return { ok: d >= -(0.10 * k + 3) && d <= Math.max(0.20 * k, 15), dev: Math.round(dev * 100), calc: Math.round(calc) };
  }
  /* index unifié. ctx = { catalogue, outDb, userFoods, myRecipes, priceOf(id) } */
  function buildIndex(ctx) {
    const idx = [];
    GEN.forEach(g => idx.push({ key: 'gen:' + g.id, src: 'gen', id: g.id, n: g.n, al: g.al, per: 100, m: g.m, units: Object.assign({ g: 1 }, g.units), conf: CONF.est, srcTxt: 'Valeurs moyennes génériques (tables nutritionnelles, arrondies)', state: g.state, twin: g.twin ? 'gen:' + g.twin : null, cat: g.cat }));
    (ctx.catalogue || []).forEach(p => {
      if (!p.m || p.hidden) return;
      const conf = p.ms === 'label' ? CONF.label : p.ms === 'off' ? CONF.comm : CONF.est;
      const units = { g: 1 }; if (p.unit) units['pièce'] = p.unit; if (p.pk && p.pk < 400) units['paquet'] = p.pk;
      idx.push({ cat: p.g, x: ctx.microOf ? ctx.microOf(p) : null, key: 'cat:' + p.id, src: 'cat', id: p.id, n: p.n.replace(/^Delhaize\s+/i, ''), al: [p.n, 'delhaize'], per: 100, m: p.m, units, conf, srcTxt: conf === CONF.label ? 'Étiquette du produit' : conf === CONF.comm ? 'Open Food Facts' : 'Valeurs estimées pour ce type de produit', delhaize: /delhaize/i.test(p.n) || true, price: p.pr, pk: p.pk, cat: p.g });
    });
    (ctx.outDb || []).forEach(e => {
      const per = e.g || 100; const k = 100 / per;
      idx.push({ key: 'out:' + e.id, src: 'out', id: e.id, n: e.n, al: e.al, per: 100, m: [e.kcal * k, e.p * k, e.c * k, e.f * k], units: Object.assign({ g: 1 }, { [e.u]: per }), conf: CONF.est, srcTxt: 'Plat ou portion type, estimation moyenne (±15 %)', fl: e.fl, cat: e.cat });
    });
    Object.keys(ctx.userFoods || {}).forEach(code => {
      const f = ctx.userFoods[code]; if (!f || !(f.kcal >= 0)) return;
      const per = f.per || 100; const k = 100 / per;
      const conf = f.src === 'label' ? CONF.label : f.src === 'off' || f.src === 'openfoodfacts' ? CONF.comm : CONF.perso;
      idx.push({ key: 'usr:' + code, src: 'usr', id: code, n: f.name || 'Aliment', al: [f.name || '', f.brand || ''], per: 100, m: [f.kcal * k, (f.p || 0) * k, (f.c || 0) * k, (f.f || 0) * k], units: Object.assign({ g: 1 }, f.unitG ? { 'pièce': f.unitG } : {}), conf, srcTxt: conf === CONF.comm ? 'Open Food Facts' + (f.completeness ? ' · complétude ' + Math.round(f.completeness * 100) + ' %' : '') : 'Créé par toi', cat: 'perso' });
    });
    (ctx.myRecipes || []).forEach(r => {
      if (!(r.cookedG > 0)) return; const k = 100 / r.cookedG;
      idx.push({ key: 'rec:' + r.id, src: 'rec', id: r.id, n: r.name, al: [r.name], per: 100, m: [r.mac.kcal * k, r.mac.p * k, r.mac.c * k, r.mac.f * k], units: { g: 1, portion: r.portionG || Math.round(r.cookedG / (r.portions || 2)) }, conf: CONF.perso, srcTxt: 'Ta recette (' + r.items.length + ' ingrédients, ' + r.cookedG + ' g cuits)', cat: 'recette' });
    });
    // V5.1 : épices, vinaigres et condiments ont des calories hors protéines/glucides/lipides (acides, fibres) : pas d'alerte
    const LOWMAC = /vinaigre|balsam|[ée]pice|cumin|curry|paprika|herbes|poivre|cannelle|laurier|bouillon|moutarde|soja light|\bail\b/i;
    idx.forEach(e => { e.coh = e.cat === 'boisson' ? { ok: true } : (e.cat === 'epice' || e.cat === 'condiment' || LOWMAC.test(e.n)) ? { ok: true, lowmac: true } : coherence(e.m); e.normAll = norm(e.n + ' ' + (e.al || []).join(' ')); });
    return idx;
  }
  function lev1(a, b) {
    if (a.length === b.length) { const dd = []; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) dd.push(i); if (dd.length === 2 && dd[1] === dd[0] + 1 && a[dd[0]] === b[dd[1]] && a[dd[1]] === b[dd[0]]) return true; } // lettres inversées
    if (Math.abs(a.length - b.length) > 1) return false; let d = 0, i = 0, j = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++d > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } return d + (a.length - i) + (b.length - j) <= 1; }
  /* recherche tolérante aux fautes. filter : 'all' | 'label' | 'delhaize' | 'mine' */
  function search(index, q, filter, limit) {
    const tq = norm(q).split(' ').filter(t => t.length > 1 && !/^(de|du|des|la|le|les|au|aux|et)$/.test(t));
    let list = index;
    if (filter === 'label') list = list.filter(e => e.conf.lvl <= 2);
    else if (filter === 'delhaize') list = list.filter(e => e.src === 'cat');
    else if (filter === 'mine') list = list.filter(e => e.src === 'usr' || e.src === 'rec');
    if (!tq.length) return list.slice(0, limit || 30);
    const scored = [];
    list.forEach(e => {
      const words = e.normAll.split(' ');
      let s = 0;
      for (const t of tq) {
        if (words.some(w => w === t)) s += 3;
        else if (words.some(w => w.startsWith(t))) s += 2;
        else if (t.length >= 4 && words.some(w => w.length >= 4 && lev1(w, t))) s += 1.2;
        else { s = -1; break; }
      }
      if (s > 0) { s += (6 - e.conf.lvl) * 0.15 + (norm(e.n).startsWith(tq[0]) ? 1 : 0) - e.n.length / 400; scored.push({ e, s }); }
    });
    return scored.sort((a, b) => b.s - a.s).slice(0, limit || 30).map(x => x.e);
  }
  /* quantité dans une unité → grammes */
  function toGrams(e, qty, unit) { const u = (e.units && e.units[unit]) || UNIT_G[unit] || 1; return Math.round(qty * u * 10) / 10; }
  function macrosFor(e, g) { const k = g / (e.per || 100); return { kcal: e.m[0] * k, p: e.m[1] * k, c: e.m[2] * k, f: e.m[3] * k }; }
  function protDensity(e) { return e.m[0] ? Math.round(e.m[1] / e.m[0] * 1000) / 10 : 0; } // g de protéines / 100 kcal
  function costPer100P(e) { return e.price && e.pk && e.m[1] ? Math.round(e.price / (e.pk * e.m[1] / 100) * 100 * 100) / 100 : null; }

  /* Texte libre avec grammes et unités : « 200 g de poulet, 80 g de riz cru, une cuillère à soupe d'huile » */
  const NUM = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, demi: 0.5, demie: 0.5 };
  const UNIT_RX = [
    [/\b(kg|kilos?)\b/, 'kg'], [/\b(g|gr|grammes?)\b/, 'g'], [/\b(cl)\b/, 'cl'], [/\b(ml)\b/, 'ml'], [/\b(l|litres?)\b/, 'l'],
    [/\b(c\.? ?a soupe|cuilleres? a soupe|cas|cs)\b/, 'c. à soupe'], [/\b(c\.? ?a cafe|cuilleres? a cafe|cac|cc)\b/, 'c. à café'],
    [/\b(tranches?)\b/, 'tranche'], [/\b(pieces?)\b/, 'pièce'], [/\b(pots?)\b/, 'pot'], [/\b(boites?)\b/, 'boîte'], [/\b(portions?)\b/, 'portion'], [/\b(poignees?)\b/, 'poignée'], [/\b(carres?)\b/, 'carré'], [/\b(doses?)\b/, 'dose']
  ];
  function parseLine(index, seg) {
    const n = norm(seg);
    let qty = null; const mq = /(\d+(?:[.,]\d+)?)/.exec(n); if (mq) qty = parseFloat(mq[1].replace(',', '.'));
    if (qty == null) { const w = n.split(' ').find(t => NUM[t] != null); if (w) qty = NUM[w]; }
    let unit = null; for (const [rx, u] of UNIT_RX) if (rx.test(n)) { unit = u; break; }
    const words = n.replace(/(\d+(?:[.,]\d+)?)/g, ' ').replace(/\b(kg|kilos?|g|gr|grammes?|cl|ml|l|litres?|cuilleres?|a|soupe|cafe|cas|cs|cac|cc|tranches?|pieces?|pots?|boites?|portions?|poignees?|carres?|doses?|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|demi|demie|de|du|des|d|la|le|les|l|au|aux)\b/g, ' ').trim();
    const raw = /\bcrue?s?\b/.test(n), cooked = /\bcuite?s?\b/.test(n);
    let hits = search(index.filter(e => e.src === 'gen' || e.src === 'out' || e.src === 'usr' || e.src === 'rec'), words, 'all', 6);
    if (raw) hits = hits.sort((a, b) => (b.state === 'cru') - (a.state === 'cru'));
    else if (cooked) hits = hits.sort((a, b) => (b.state === 'cuit') - (a.state === 'cuit'));
    else hits = hits.sort((a, b) => ((b.state === 'cuit') - (a.state === 'cuit')) * 0.5); // féculents : cuit par défaut
    const e = hits[0]; if (!e) return { text: seg, e: null };
    let g;
    if (unit === 'kg') g = (qty || 1) * 1000; else if (unit === 'cl') g = (qty || 1) * 10; else if (unit === 'l') g = (qty || 1) * 1000;
    else if (unit === 'g' || unit === 'ml') g = qty || 100;
    else if (unit) g = toGrams(e, qty || 1, unit);
    else if (qty != null) { const u = Object.keys(e.units).find(k => k !== 'g'); g = u ? toGrams(e, qty, u) : qty; unit = u || 'g'; }
    else { const u = Object.keys(e.units).find(k => k !== 'g'); g = u ? e.units[u] : 100; unit = u || 'g'; qty = 1; }
    return { text: seg, e, g: Math.round(g), unit: unit || 'g', qty: qty || 1, mac: macrosFor(e, g), alt: hits.slice(1, 4) };
  }
  function parseText(index, text) {
    return String(text || '').split(/\n|;|,(?!\d)|\+|\s+(?:et|avec|plus)\s+/i).map(s => s.trim()).filter(Boolean).map(s => parseLine(index, s));
  }
  return { GEN, CONF, coherence, buildIndex, search, toGrams, macrosFor, protDensity, costPer100P, parseText, norm, UNIT_G };
})();
if (typeof module !== 'undefined') module.exports = FOOD5;
