/* Ma sèche — V5.7 : tests du stock intelligent (onglet « Stock intelligent (spec) »).
 *     node tests/stock57.test.js
 * Tests 1 à 8, 10 et 11 de la spec, plus les règles de la table de conservation.
 * (Les tests 9 et 12, et les 6 tests du scan, tournent dans le navigateur.) */
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { console, Math, Object, Array, String, Number, JSON, Set, Map, RegExp, parseFloat, Date };
vm.createContext(ctx);
for (const f of ['catalogue.js', 'catalogue-extra.js', 'recipes.js', 'shelf.js', 'engine.js', 'stock.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx);
const R = s => vm.runInContext(s, ctx);
const S = R('Stock');
let checks = 0, fails = 0;
const ok = (c, m) => { checks++; if (!c) { fails++; console.log('  ✗ ' + m); } else console.log('  ✓ ' + m); };
const T = '2026-12-07'; // un lundi
const fresh = () => ({ inventory: {}, off: {}, bought: {} });

console.log('1. Sardines : fermée ⚪, ouverte 🔴 à 2 jours');
{ const st = fresh(); S.ensure(st, T);
  const l = S.addLot(st, { id: 'sardines-dlz', g: 95 }, T);
  ok(S.urgency(l, T).lvl === 'stock', 'boîte fermée : ⚪ Stock (' + S.urgency(l, T).days + ' jours)');
  S.openLot(st, l.k, T);
  ok(S.urgency(l, T).lvl === 'vite' && S.daysLeft(l, T) === 2, 'boîte ouverte : 🔴 Vite, 2 jours (' + l.end + ')'); }

console.log('2. Pommes 🟢, bananes 🔴');
{ const st = fresh(); S.ensure(st, T);
  const p = S.addLot(st, { id: 'pomme', g: 560 }, T), b = S.addLot(st, { id: 'banane', g: 600 }, T);
  ok(S.urgency(p, T).lvl === 'tient', 'pommes : 🟢 Tient (' + S.daysLeft(p, T) + ' jours)');
  ok(S.urgency(b, T).lvl === 'vite', 'bananes : 🔴 Vite (' + S.daysLeft(b, T) + ' jours)');
  ok(/6 semaines/.test(R('shelfRow')(R('CAT_INDEX').pomme).tip || ''), 'pommes : le conseil « au frigo, jusqu\'à 6 semaines »'); }

console.log('3. La date imprimée l\'emporte sur l\'estimation, dans les deux sens');
{ const st = fresh(); S.ensure(st, T);
  const est = S.addLot(st, { id: 'poulet-filet', g: 600 }, T);
  const later = S.addLot(st, { id: 'poulet-filet', g: 600, printed: '2026-12-12' }, T);
  const sooner = S.addLot(st, { id: 'skyr-sl', g: 500, printed: '2026-12-08' }, T);
  ok(est.end === '2026-12-09' && est.kind === 'est', 'poulet sans date : estimé à 2 jours (' + est.end + ')');
  ok(later.end === '2026-12-12' && later.kind === 'limite', 'poulet avec date imprimée plus lointaine : 12 déc., « limite » (' + later.kind + ')');
  ok(sooner.end === '2026-12-08' && S.urgency(sooner, T).lvl === 'vite', 'skyr avec date imprimée plus proche que l\'estimation : 8 déc., 🔴'); }

console.log('4. « 6 œufs, 4 pommes, 2 skyr » donne 3 lignes justes');
{ const st = fresh(); S.ensure(st, T);
  const L = S.parsePhrase(st, '6 œufs, 4 pommes, 2 skyr');
  ok(L.length === 3, '3 lignes (' + L.length + ')');
  ok(/^oeufs/.test(L[0].id) && L[0].n === 6 && L[0].g === 6 * R('CAT_INDEX')[L[0].id].unit, 'œufs : 6 pièces (' + L[0].g + ' g)');
  ok(L[1].id === 'pomme' && L[1].n === 4 && L[1].g === 560, 'pommes : 4 pièces (' + L[1].g + ' g)');
  ok(/skyr/.test(L[2].id) && L[2].g === 2 * R('CAT_INDEX')[L[2].id].pk && R('CAT_INDEX')[L[2].id].lac !== 'riche', 'skyr : 2 pots, sans lactose (' + L[2].id + ', ' + L[2].g + ' g)');
  const L2 = S.parsePhrase(st, 'une barquette de poulet, 3 boîtes de sardines, 450 g de carottes, une sauce maison');
  ok(L2[0].id === 'poulet-filet' && L2[0].g === 600, 'une barquette de poulet = 1 barquette (600 g)');
  ok(/sardines/.test(L2[1].id) && L2[1].n === 3 && L2[1].unit === 'pack', '3 boîtes de sardines');
  ok(L2[2].id === 'carotte' && L2[2].g === 450, '450 g de carottes');
  ok(L2[3].id === null && /sauce maison/.test(L2[3].name), 'une sauce maison : hors catalogue (« ' + L2[3].name + ' »)');
  ok(S.parsePhrase(st, 'pome')[0].id === 'pomme', 'une faute (« pome ») → pommes'); }

console.log('5. Deux lots de skyr : « Mangé » consomme le plus ancien');
{ const st = fresh(); S.ensure(st, T);
  const a = S.addLot(st, { id: 'skyr-sl', g: 500, buy: '2026-12-03' }, T), b = S.addLot(st, { id: 'skyr-sl', g: 500, buy: '2026-12-07' }, T);
  ok(st.stock.lots.filter(l => l.id === 'skyr-sl').length === 2, 'deux lignes, deux dates (' + a.end + ', ' + b.end + ')');
  const taken = S.consume(st, 'skyr-sl', 150, T);
  ok(a.g === 350 && b.g === 500, 'les 150 g viennent du pot le plus ancien (reste ' + a.g + ' / ' + b.g + ')');
  S.restore(st, taken);
  ok(a.g === 500 && b.g === 500, 'annuler le repas remet les 150 g dans le bon lot');
  ok(st.inventory['skyr-sl'].g === 1000, 'l\'ancien stock par produit suit (1 000 g)'); }

console.log('6. Un souper fait en double crée un reste valable 3 jours');
{ const st = fresh(); S.ensure(st, T);
  const l = S.addLeftover(st, { tpl: 'curry-poulet', name: 'Curry de poulet', g: 420 }, T);
  ok(l.end === '2026-12-10' && l.cooked && l.place === 'frigo', 'reste cuit au frigo jusqu\'au 10 déc. (' + l.end + ')');
  ok(S.urgency(l, T).lvl === 'vite' && /Reste : Curry de poulet/.test(S.name(st, l.id)), '🔴 Vite, « ' + S.name(st, l.id) + ' »'); }

console.log('7. La migration d\'un stock V5.6 ne perd aucun produit');
{ const st = { inventory: { 'skyr-sl': { g: 500, date: '2026-12-01' }, banane: { g: 600, date: '2026-12-05' }, basmati: { g: 830, date: '2026-11-20' }, 'poulet-filet': { g: 300, date: '2026-12-06', exp: '2026-12-09' }, vide: { g: 0 } }, off: { 'skyr-sl': { code: '5400111222333' } } };
  const before = Object.keys(st.inventory).filter(id => st.inventory[id].g > 0).reduce((a, id) => a + st.inventory[id].g, 0);
  S.ensure(st, T);
  const after = st.stock.lots.reduce((a, l) => a + l.g, 0);
  ok(st.stock.lots.length === 4 && after === before, '4 produits, 4 lots, ' + after + ' g sur ' + before + ' g');
  ok(st.stock.lots.find(l => l.id === 'poulet-filet').end === '2026-12-09', 'la date saisie en V5.6 est gardée');
  ok(st.stock.lots.find(l => l.id === 'banane').buy === '2026-12-05', 'la date d\'achat est gardée');
  ok(st.stock.codes['5400111222333'] === 'skyr-sl', 'le code-barres déjà associé (Open Food Facts) est appris');
  ok(Object.keys(st.inventory).length === 4 && st.inventory.basmati.g === 830, 'l\'ancien stock reste lisible par le reste de l\'app');
  const again = JSON.stringify(st.stock.lots); S.ensure(st, T); ok(JSON.stringify(st.stock.lots) === again, 'relancer la migration ne change rien'); }

console.log('8. La liste de courses ne soustrait pas un lot périmé');
{ const st = fresh(); S.ensure(st, T);
  S.addLot(st, { id: 'poulet-filet', g: 600, buy: '2026-12-01', printed: '2026-12-05' }, T); // périmé
  S.addLot(st, { id: 'poulet-filet', g: 300, buy: '2026-12-07' }, T);                       // bon jusqu'au 9
  ok(S.availOn(st, 'poulet-filet', '2026-12-08') === 300, 'mardi : 300 g comptés (le lot périmé ne compte pas)');
  ok(S.availOn(st, 'poulet-filet', '2026-12-10') === 0, 'jeudi : 0 g (le lot du lundi sera périmé le jour du repas)');
  // dans la vraie liste de courses de la semaine
  const W = R(`(() => { const s = { profile: { superplus: 'gratuite', programStart: '2026-12-06' }, week: { start: '2026-12-06', seed: 99, dinners: generateDinners(99, { hist: [], thuFresh: true }), dayTypes: { dim: 'repos', lun: 'repos', mar: 'repos', mer: 'repos', jeu: 'repos', ven: 'repos' }, walkKm: {}, subs: {}, checked: {}, force: {}, mealOv: {} }, days: {}, weekHist: [], inventory: {}, _today: '2026-12-06' }; Stock.ensure(s, '2026-12-06'); return s; })()`);
  ctx.W8 = W;
  const line0 = R(`shoppingList(W8, buildWeek(W8)).lines.find(l => l.needAll >= 100 && !l.stock && l.pr.cold)`);
  ok(!!line0, 'un produit frais de la semaine : ' + (line0 && line0.id) + ' (' + (line0 && line0.needAll) + ' g)');
  R(`Stock.addLot(W8, { id: '${line0.id}', g: ${line0.needAll}, buy: '2026-11-28', printed: '2026-12-01' }, '2026-12-06'); Stock.sync(W8)`);
  const l1 = R(`shoppingList(W8, buildWeek(W8)).lines.find(l => l.id === '${line0.id}')`);
  ok(l1.invG === 0 && l1.needG === line0.needAll, 'avec un lot périmé de ' + line0.needAll + ' g : rien n\'est déduit, la liste demande toujours ' + l1.needG + ' g');
  R(`Stock.addLot(W8, { id: '${line0.id}', g: ${line0.needAll}, buy: '2026-12-06', printed: '2027-01-30' }, '2026-12-06'); Stock.sync(W8)`);
  const l2 = R(`shoppingList(W8, buildWeek(W8)).lines.find(l => l.id === '${line0.id}')`);
  ok(l2.covered && l2.packs === 0, 'avec un lot encore bon : la ligne est couverte, rien à acheter'); }

console.log('10. Des bananes à finir : un repas à banane avant la date, à règles égales');
{ const state = R(`(() => { const s = { profile: { superplus: 'gratuite', programStart: '2026-12-06' }, week: { start: '2026-12-06', seed: 4242, dinners: generateDinners(4242, { hist: [], thuFresh: true }), dayTypes: { dim: 'repos', lun: 'repos', mar: 'repos', mer: 'repos', jeu: 'repos', ven: 'repos' }, walkKm: {}, subs: {}, checked: {}, force: {}, mealOv: {} }, days: {}, weekHist: [] }; return s; })()`);
  ctx.st10 = state;
  const banDays = R(`buildWeek(st10).days.filter(d => d.meals.some(m => m.slot !== 'din' && m.items.some(it => it.id === 'banane'))).map(d => d.key)`);
  const firstBan = ['lun', 'mar', 'mer', 'jeu', 'ven'].find(k => banDays.indexOf(k) >= 0);
  const target = ['lun', 'mar', 'mer', 'jeu', 'ven'].indexOf(firstBan) <= 1 ? null : 'mar';
  ok(!banDays.some(k => k === 'lun' || k === 'mar'), 'sans stock : pas de repas à banane lundi ni mardi (' + (banDays.join(', ') || 'aucun') + ')');
  R(`st10.stockUrgent = { banane: '2026-12-08' }`); // à finir mardi
  const withUrg = R(`buildWeek(st10).days.filter(d => d.meals.some(m => m.slot !== 'din' && m.items.some(it => it.id === 'banane'))).map(d => d.key)`);
  ok(withUrg.some(k => k === 'lun' || k === 'mar'), 'avec des bananes à finir mardi : un repas à banane lundi ou mardi (' + withUrg.join(', ') + ')');
  const dinnersSame = R(`JSON.stringify(buildWeek(st10).dinners) === JSON.stringify(st10.week.dinners)`);
  ok(dinnersSame, 'les soupers et les règles de la semaine ne changent pas');
  R(`st10.stockUrgent = {}; buildWeek(st10)`);
  // les soupers : un produit à finir (poivron) est placé avant sa date, et la semaine reste valide
  const seq0 = R(`generateDinners(777, { hist: [], thuFresh: true })`);
  const seqU = R(`generateDinners(777, { hist: [], thuFresh: true, urgent: { poivron: 2 } })`);
  ok(R(`dinnersValid(${JSON.stringify(seqU)}, { thuFresh: true })`), 'soupers avec un poivron à finir : toutes les règles tiennent');
  ok(seqU.slice(0, 3).some(id => R(`DINNERS.find(d => d.id === '${id}')`).items.some(i => i.id === 'poivron')), 'un souper au poivron avant mardi soir (' + seqU.slice(0, 3).join(', ') + ')');
  ok(JSON.stringify(R(`generateDinners(777, { hist: [], thuFresh: true })`)) === JSON.stringify(seq0), 'sans stock, la même graine donne la même semaine qu\'avant'); }

console.log('11. Les dates imprimées, écrites à la belge');
{ const P = d => S.parseDate(d, T);
  ok(P('15.12.2026') === '2026-12-15', '15.12.2026');
  ok(P('15/12/26') === '2026-12-15', '15/12/26');
  ok(P('12.2026') === '2026-12-31', '12.2026 → fin décembre');
  ok(P('fin 12.2026') === '2026-12-31', 'fin 12.2026 → 31 décembre');
  ok(P('À consommer jusqu\'au 20.12.2026') === '2026-12-20', 'avec la mention imprimée devant');
  ok(P('15.12') === '2026-12-15' && P('03.01') === '2027-01-03', 'sans année : la prochaine fois que la date arrive');
  ok(P('31.02.2027') === null && P('abc') === null, 'une date impossible n\'est pas acceptée'); }

console.log('Table de conservation et gestes');
{ const st = fresh(); S.ensure(st, T);
  const f = S.addLot(st, { id: 'poulet-filet', g: 600 }, T); S.freezeLot(st, f.k, T);
  ok(f.place === 'congel' && S.urgency(f, T).lvl === 'stock', 'poulet congelé : ⚪ Stock, 3 mois (' + f.end + ')');
  const c = S.addLot(st, { id: 'cabillaud-f', g: 330 }, T); S.freezeLot(st, c.k, T);
  ok(S.daysLeft(c, T) >= 175, 'poisson maigre congelé : 6 mois');
  S.thawLot(st, f.k, T); ok(f.end === T, 'décongelé : à manger aujourd\'hui');
  const x = S.addLot(st, { id: 'tomcerise', g: 250 }, T); S.loseLot(st, x.k, T, 1.7);
  ok(S.lostMonth(st, T).n === 1 && S.lostMonth(st, T).eur === 1.7, 'compteur « Perdu » : 1 produit, 1,70 €');
  const fr = S.addFree(st, { n: 'Pesto maison', cat: 'reste' }); const lf = S.addLot(st, { id: fr, g: 200 }, T);
  ok(S.daysLeft(lf, T) === 3, 'produit hors catalogue « reste cuit » : 3 jours');
  const fs2 = S.addFree(st, { n: 'Sauce piquante', cat: 'sec' }); const ls = S.addLot(st, { id: fs2, g: 200 }, T);
  ok(S.daysLeft(ls, T) === 30 && ls.kind === 'def', 'produit inconnu « sec » : défaut prudent de 30 jours');
  ok(R(`shelfDays(CAT_INDEX['cabillaud-s'])`) >= 90 && R(`shelfDays(CAT_INDEX['cabillaud-f'])`) === 2, 'cabillaud surgelé ≠ cabillaud frais');
  ok(S.qtyText(R('CAT_INDEX').oeufs6, 300) === '6 œufs' && S.qtyText(R('CAT_INDEX')['sardines-dlz'], 190) === '2 boîtes', 'quantités en unités naturelles (6 œufs, 2 boîtes)');
  ok(S.search(st, 'pom').map(p => p.id).indexOf('pomme') === 0, 'recherche tolérante : « pom » → pommes en premier'); }

console.log('Scan : le produit de l\'app le plus proche (cas 2 et 3)');
{ const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'app', '9-stock.js'), 'utf8');
  vm.runInContext(src.slice(src.indexOf('  function stBestMatch'), src.indexOf('  function stAlts(')), ctx);
  const M = n => R('stBestMatch(' + JSON.stringify({ name: n }) + ')');
  [['Skyr sans lactose', 'skyr-sl'], ['Filets de poulet', 'poulet-filet'], ['Blanc de poulet', 'poulet-filet'], ['Pommes Jonagold', 'pomme'], ['Bananes', 'banane'],
   ['Amandes grillées salées', 'amandes'], ['Haricots blancs sauce tomate', 'hblancs'], ['Cacahuètes grillées', 'cacahuete'], ['Sardines à l\'huile d\'olive', 'sardines']]
    .forEach(([n, id]) => ok(M(n) === id, '« ' + n + ' » → ' + id + (M(n) === id ? '' : ' (trouvé : ' + M(n) + ')')));
  ok(M('Sauce tomate basilic') === null, '« Sauce tomate basilic » → pas de rapprochement : produit à toi (cas 3)');
  ok(M('Pesto alla genovese') === null, '« Pesto alla genovese » → produit à toi (cas 3)'); }

console.log('\n' + (checks - fails) + ' / ' + checks + ' vérifications OK');
process.exit(fails ? 1 : 0);
