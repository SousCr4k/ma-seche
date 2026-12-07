/* Ma sèche — test de la rotation des soupers (V5.3, R-01) :
 *     node tests/rotation.test.js
 * Rejoue 52 semaines comme le fait « Nouvelle semaine » (graine + 104729, historique des 3 semaines d'avant),
 * avec et sans la 2e course du jeudi, et vérifie chaque semaine :
 *  - composition : 1 volaille, 1 volaille ou bœuf, 1 poisson blanc, 1 poisson gras ou crevettes, 1 végétarien ;
 *  - au plus 1 plat avec du riz, au moins 2 express, couscous perlé ≤ 1 (V5.4, V53-01 : 1 souper + son reste, comme le riz),
 *    pas 2 fois le même plat en 4 semaines ;
 *  - dimanche 100 % placard/congélateur, viande ou poisson frais seulement lundi, mardi (et jeudi si 2e course) ;
 *  - jamais le même type de protéine ni le même féculent deux soirs de suite ;
 *  - aucune recette avec un produit exclu (thon, charcuterie, whey, lactose, amande, champignon, couscous/boulgour/quinoa).
 * Vérifie aussi les soupers verrouillés et la variété sur l'année. */
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { console, Math, Date, Object, Array, Set, JSON, String, Number, parseFloat, parseInt, isNaN, RegExp };
vm.createContext(ctx);
for (const f of ['catalogue.js', 'catalogue-extra.js', 'recipes.js', 'shelf.js', 'engine.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx);
const R = c => vm.runInContext(c, ctx);
let fails = 0, checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { fails++; console.log('  ✗ ' + msg); } };
const T = id => R('DINNERS').find(d => d.id === id);
const cat = t => R('rotCat')(t);

// 0. Les recettes respectent les règles alimentaires
const all = R('[].concat(DINNERS, BREAKFASTS, SNACKS)');
const BAD = /thon|jambon|lardon|bacon|saucisse|salami|chorizo|whey|prot[ée]ine en poudre|amande|champignon|quinoa|boulgour|couscous complet|couscous cuisson/i;
all.forEach(r => r.items.forEach(i => {
  const p = R('CAT_INDEX')[i.id];
  ok(!!p, r.id + ' : produit inconnu ' + i.id);
  if (!p) return;
  ok(!p.excl, r.id + ' : produit exclu ' + p.n);
  ok(p.lac !== 'riche', r.id + ' : produit avec lactose ' + p.n);
  ok(!BAD.test(p.n), r.id + ' : produit interdit ' + p.n);
}));
ok(R('DINNERS.length') === 47, '47 soupers : 42 + 5 soupers d\'hiver V5.5 (' + R('DINNERS.length') + ')');
ok(R('BREAKFASTS.length') === 12, '12 déjeuners (' + R('BREAKFASTS.length') + ')');
ok(R('SNACKS.length') === 8, '8 collations (' + R('SNACKS.length') + ')');
const cats = {}; R('DINNERS').forEach(d => { const c = d.prot === 'boeuf' ? 'B' : cat(d); cats[c] = (cats[c] || 0) + 1; });
ok(cats.V === 19 && cats.B === 4 && cats.PB === 7 && cats.PG === 7 && cats.VG === 10, 'répartition 19 volaille / 4 bœuf / 7 poisson blanc / 7 poisson gras + crevettes / 10 végétarien (V5.5 : +3 volaille, +1 bœuf, +1 végétarien) : ' + JSON.stringify(cats));
ok(R('DINNERS.filter(d => d.express).length') === 17, '17 soupers express (V5.5 : chili de dinde, tofu-edamame)');
ok(R('DINNERS.filter(d => d.express).every(d => d.time === "15 à 20 min")'), 'express affichés « 15 à 20 min » (R-03)');
ok(R('DINNERS.filter(d => d.rice).length') === 5, '5 soupers avec du riz');
ok(R('DINNERS.filter(d => d.rice).every(d => d.carb === "riz")'), 'riz : drapeau rice cohérent');
ok(R('DINNERS.filter(d => d.carb !== "riz").every(d => !d.items.some(i => i.id === "basmati" || i.id === "jasmin"))'), 'aucun riz caché dans un souper non marqué riz');

function season(thuFresh, weeks, seed0) {
  const hist = []; let seed = seed0; const levels = [];
  for (let w = 0; w < weeks; w++) {
    seed = (seed + 104729) % 1e9;
    const opts = { thuFresh, hist: hist.slice(-8) };
    const seq = R('generateDinners')(seed, opts);
    const tpls = seq.map(T);
    const tag = (thuFresh ? 'avec' : 'sans') + ' 2e course, semaine ' + (w + 1) + ' ' + seq.join(',');
    ok(R('dinnersPractical')(seq, { thuFresh }), 'règles pratiques : ' + tag);
    const comp = R('dinnersComposition')(seq);
    if (thuFresh) ok(comp, 'composition : ' + tag);
    levels.push(comp ? 'ok' : 'souple');
    ok(new Set(seq).size === 5, '5 plats différents : ' + tag);
    ok(tpls.filter(t => t.rice).length <= 1, 'riz ≤ 1 : ' + tag);
    ok(tpls.filter(t => t.carb === 'couscous-perle').length <= 1, 'couscous perlé ≤ 1 souper (+ son reste) : ' + tag); // V5.4 (V53-01)
    ok(R('stockDinner')(tpls[0]), 'dimanche placard : ' + tag);
    ok(!R('freshProtein')(tpls[3]), 'mercredi sans frais : ' + tag);
    if (!thuFresh) ok(!R('freshProtein')(tpls[4]), 'jeudi sans frais (pas de 2e course) : ' + tag);
    for (let i = 1; i < 5; i++) ok(tpls[i].carb !== tpls[i - 1].carb, 'féculent différent du soir d\'avant : ' + tag);
    if (comp) for (let i = 1; i < 5; i++) ok(tpls[i].prot !== tpls[i - 1].prot, 'protéine différente du soir d\'avant : ' + tag);
    if (thuFresh) { const prev = [].concat(...hist.slice(-3)); ok(seq.every(id => prev.indexOf(id) < 0), 'pas de répétition sur 4 semaines : ' + tag); }
    if (thuFresh) ok(tpls.filter(t => t.express).length >= 2, '≥ 2 express : ' + tag);
    hist.push(seq);
  }
  return { hist, levels };
}
const A = season(true, 52, 4242);
const used = new Set([].concat(...A.hist));
ok(used.size >= 38, 'variété sur l\'année avec la 2e course : ' + used.size + ' soupers différents (≥ 38)');
{ const first8 = new Set([].concat(...A.hist.slice(0, 8))); ok(first8.size >= 32, 'variété sur 8 semaines : ' + first8.size + ' soupers différents (≥ 32 ; l\'exemple de l\'audit en a 35)'); }
const freq = {}; [].concat(...A.hist).forEach(id => { freq[id] = (freq[id] || 0) + 1; });
const maxF = Math.max(...Object.values(freq));
ok(maxF <= 13, 'aucun souper plus d\'1 semaine sur 4 en moyenne (max ' + maxF + ' / 52)');
const B = season(false, 52, 777);
const usedB = new Set([].concat(...B.hist));
ok(usedB.size >= 25, 'variété sans 2e course : ' + usedB.size + ' soupers différents');
const comps = B.levels.filter(x => x === 'ok').length;
console.log('  · sans 2e course : composition complète ' + comps + ' semaines / 52. La viande fraîche ne tenant pas jusqu\'au jeudi, la case « volaille ou bœuf » prend le bœuf plus souvent et la règle des 4 semaines passe à 1 semaine quand il n\'y a pas d\'autre choix.');

// Déterminisme : même graine + même historique → même semaine
ok(JSON.stringify(R('generateDinners')(123, { hist: [], thuFresh: true })) === JSON.stringify(R('generateDinners')(123, { hist: [], thuFresh: true })), 'tirage déterministe');

// Soupers verrouillés : gardés à leur place
const g = R('generateDinners')(999, { hist: [], thuFresh: true });
const fixed = { 1: g[1], 4: g[4] };
for (let s = 1; s < 30; s++) {
  const h = R('generateDinners')(999 + s * 7919, { hist: [], thuFresh: true, fixed });
  ok(h && h[1] === g[1] && h[4] === g[4] && R('dinnersValid')(h, { thuFresh: true }), 'verrous gardés (essai ' + s + ')');
}

console.log((fails ? '✗ ' : '✓ ') + (checks - fails) + ' / ' + checks + ' vérifications réussies' + (fails ? ' — ' + fails + ' échec(s)' : ''));
console.log('  exemple (semaines 1 à 8, avec 2e course) :');
A.hist.slice(0, 8).forEach((w, k) => console.log('   S' + (k + 1) + ' ' + w.map(id => (T(id).express ? '⚡' : '') + id).join(' → ')));
process.exit(fails ? 1 : 0);
