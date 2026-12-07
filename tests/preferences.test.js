/* Ma sèche — V5.4 : « Mes aliments » (Fonction 1) et « Mes plats » (Fonction 2) :
 *     node tests/preferences.test.js
 * Vérifie :
 *  - la banque d'aliments : un nom simple par aliment, produits regroupés, aliments exclus présents mais décochés,
 *    amandes et lactose verrouillés 🔒 ;
 *  - les équivalents automatiques (cabillaud → colin), les plats masqués, les épices simplement retirées ;
 *  - les garde-fous (20 soupers, 6 déjeuners, 5 collations, 2 poissons par semaine) ;
 *  - NOUVEAU TEST DE L'AUDIT : un décochage accepté par les garde-fous ne fait JAMAIS passer une journée sous 125 g de
 *    protéines (chaque aliment seul, puis 40 combinaisons de 2 ou 3 aliments, sur 8 semaines qui ne sont pas celles
 *    simulées par le garde-fou) ;
 *  - les pauses (le plat ou l'aliment revient tout seul), les favoris (au plus une fois toutes les 2 semaines dans la rotation). */
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { console, Math, Date, Object, Array, Set, Map, JSON, String, Number, parseFloat, parseInt, isNaN, RegExp, Infinity };
vm.createContext(ctx);
for (const f of ['catalogue.js', 'catalogue-extra.js', 'recipes.js', 'shelf.js', 'engine.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx);
const R = c => vm.runInContext(c, ctx);
let fails = 0, checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { fails++; console.log('  ✗ ' + msg); } };
const TODAY = '2026-12-05';
R(`var st = { profile: { weightKg: 60, heightCm: 160, phase: 1, mode: 'seche', kcalAdjust: 0, protG: 128, fatG: 48, superplus: 'gratuite', programStart: '2026-11-29', autoCheapest: true, dial: 6 },
  week: { start: '2026-12-06', seed: 4242, dayTypes: { dim: 'repos', lun: 'muscu', mar: 'repos', mer: 'muscu', jeu: 'repos', ven: 'muscu', sam: 'marche' }, dinners: [], subs: {}, checked: {}, force: {} },
  priceOverrides: {}, macroOverrides: {}, inventory: {}, days: {}, stockHave: {}, weekHist: [] };
  st.week.dinners = generateDinners(4242, { hist: [], thuFresh: true });`);
const setFoods = (o, unlock) => R('setFoodPrefs')(o || {}, unlock || {}, TODAY);
const setDishes = (o, fav) => R('setDishPrefs')(o || {}, fav || {}, TODAY);

console.log('1. Banque « Mes aliments »');
const bank = R('foodBank()');
ok(bank.length >= 70 && bank.length <= 100, bank.length + ' aliments (70 à 100 attendus)');
ok(R('CATALOGUE.filter(p => !p.user && !p.s).length') === 0, 'chaque produit du catalogue a un nom simple');
const byName = {}; bank.forEach(e => { byName[e.k] = e; });
ok(byName['pomme-de-terre'] && byName['pomme-de-terre'].ids.length === 2, 'un nom simple regroupe plusieurs produits Delhaize (pommes de terre : ' + (byName['pomme-de-terre'] || { ids: [] }).ids.join(', ') + ')');
['thon', 'jambon', 'lardons', 'bacon', 'saucisse', 'salami', 'chorizo', 'champignons', 'couscous-classique', 'quinoa', 'boulgour', 'ebly', 'poudre-de-proteines', 'sodas', 'sirops'].forEach(k => {
  ok(!!byName[k], k + ' présent dans la banque'); ok(R('foodState')(k) === 'off', k + ' décoché au départ (' + R('foodState')(k) + ')');
});
ok(R('foodState')('amandes') === 'lock', 'amandes verrouillées 🔒');
bank.filter(e => e.ids.some(id => R('CAT_INDEX')[id].lac === 'riche')).forEach(e => ok(R('foodState')(e.k) === 'lock', e.n + ' (lactose) verrouillé 🔒'));
ok(R('foodState')('skyr-sans-lactose') === 'on', 'skyr sans lactose coché');
ok(R('Object.keys(PREF_SUBS).length') === 0, 'au départ, aucune recette n\'a besoin d\'équivalent (' + R('JSON.stringify(PREF_SUBS)') + ')');
ok(R('[].concat(DINNERS, BREAKFASTS, SNACKS).every(t => dishActive(t))'), 'au départ, tous les plats sont actifs');
// un verrou ne s'ouvre que par Réglages (unlock) — et l'aliment reste décoché jusqu'à ce qu'on le coche
setFoods({ amandes: { st: 'on' } }); ok(R('foodState')('amandes') === 'lock' && !R('isAllowedId')('amandes'), 'cocher les amandes sans déverrouiller : toujours verrouillé');
setFoods({}, { allergie: true }); ok(R('foodState')('amandes') === 'off', 'déverrouillé : décoché tant qu\'on ne le coche pas');
setFoods({ amandes: { st: 'on' } }, { allergie: true }); ok(R('isAllowedId')('amandes'), 'déverrouillé puis coché : autorisé');
setFoods({ champignons: { st: 'on' } }); ok(R('isAllowedId')('champi') && R('isAllowedId')('champi-s'), 'champignons recochés : les 2 produits redeviennent possibles');
setFoods({});

console.log('2. Décocher : équivalent automatique, sinon plat masqué');
const status = id => R('dishFoodStatus')(R('DINNERS').find(d => d.id === id));
setFoods({ cabillaud: { st: 'off' } });
['stoemp-poireaux-cabillaud', 'cabillaud-moutarde-choufleur'].forEach(id => { const s = status(id); ok(s.ok && s.adapted.some(a => a.from === 'Cabillaud' && a.to === 'Colin'), id + ' adapté : cabillaud → colin (' + JSON.stringify(s) + ')'); });
R(`var P = buildWeek(Object.assign({}, st, { week: Object.assign({}, st.week, { dinners: ['stoemp-poireaux-cabillaud', 'dahl', 'waterzooi', 'penne-crevettes', 'riz-saute-express'] }) }))`);
ok(R(`P.days[0].meals[0].items.some(i => i.id === 'colin-s' && i.replaced === 'cabillaud-s')`), 'dans le plan, le colin remplace le cabillaud (la liste de courses garde le produit exact)');
ok(!R(`shoppingList(st, P).lines.some(l => l.id === 'cabillaud-s')`), 'plus de cabillaud dans la liste de courses');
setFoods({ saumon: { st: 'off' } });
ok(!status('saumon-puree-brocoli').ok, 'saumon décoché : le seul souper au saumon est masqué (pas d\'équivalent frais à cuire)');
ok(R('activeCounts().din') === R('DINNERS.length') - 1, R('DINNERS.length') - 1 + ' soupers actifs (V5.5 : 5 soupers d\'hiver en plus)');
setFoods({ curry: { st: 'off' } });
ok(R(`DINNERS.filter(t => recipeFoods(t).indexOf('curry') >= 0).every(t => dishFoodStatus(t).ok)`), 'curry décoché : les plats restent (l\'épice est simplement retirée)');
ok(R(`(function(){ const t = DINNERS.find(d => d.id === 'dahl'); return !solveMeal(t, { p: 40, c: 60, fatScale: 1 }, st).items.some(i => i.id === 'curry'); })()`), 'curry retiré du dahl');
setFoods({ 'poulet-filet': { st: 'off' } });
ok(R(`DINNERS.filter(t => recipeFoods(t).indexOf('poulet-filet') >= 0).every(t => dishFoodStatus(t).ok && dishFoodStatus(t).adapted.length)`), 'poulet (filet) décoché : tous les plats adaptés (dinde)');
ok(R(`Object.keys(PREF_SUBS).every(id => { const s = PREF_SUBS[id]; if (!s.id) return true; const a = CAT_INDEX[s.id], o = CAT_INDEX[id]; return !(shelfDays(o) >= 14 && a.cold); })`), 'un produit de garde n\'est jamais remplacé par du frais (dimanche, jours sans course)');
setFoods({});

console.log('3. Garde-fous');
setFoods({ oeufs: { st: 'off' } }); let H = R('prefsHealth(st)');
ok(H.issues.some(x => x.code === 'pdj'), 'œufs décochés : il resterait ' + H.counts.pdj + ' déjeuners → garde-fou (proposer une pause)');
setFoods({});
// V5.5 : le nombre de soupers change (47) — on cherche combien en décocher pour n'en garder que 19
let kOff = 0; for (let k = 0; k <= R('DINNERS.length'); k++) { setDishes(Object.fromEntries(R('DINNERS').slice(0, k).map(d => [d.id, { st: 'off' }]))); if (R('prefsHealth(st)').counts.din === 19) { kOff = k; break; } }
setDishes(Object.fromEntries(R('DINNERS').slice(0, kOff).map(d => [d.id, { st: 'off' }])));
H = R('prefsHealth(st)'); ok(kOff > 0 && H.issues.some(x => x.code === 'din'), kOff + ' soupers décochés : il en resterait 19 → refusé (' + H.counts.din + ')');
setDishes(Object.fromEntries(R('DINNERS').slice(0, kOff - 1).map(d => [d.id, { st: 'off' }])));
H = R('prefsHealth(st)'); ok(!H.issues.some(x => x.code === 'din') && H.counts.din === 20, (kOff - 1) + ' soupers décochés : 20 actifs → accepté');
setDishes(Object.fromEntries(R('SNACKS').slice(0, 4).map(d => [d.id, { st: 'pause', until: '2026-12-19' }])));
H = R('prefsHealth(st)'); ok(H.issues.some(x => x.code === 'col'), '4 collations en pause : il en resterait 4 → refusé');
setDishes({});
// poissons : tous les poissons blancs décochés → plus 2 poissons par semaine
setFoods({ colin: { st: 'off' }, cabillaud: { st: 'off' }, sebaste: { st: 'off' }, pangasius: { st: 'off' } });
H = R('prefsHealth(st)'); ok(!H.fishOk && H.issues.some(x => x.code === 'poisson'), 'colin, cabillaud, sébaste et pangasius décochés : garde-fou poisson (' + JSON.stringify(H.counts) + ')');
setFoods({});

console.log('4. Nouveau test : un décochage ne fait jamais passer une journée sous 125 g de protéines');
function check125(foods, label) {
  setFoods(foods); const h = R('prefsHealth(st)');
  if (h.issues.length) { setFoods({}); return 'refusé'; } // le garde-fou refuse (ou propose une pause) : rien n'est appliqué
  let worst = 999;
  R('var hh = (st.weekHist || []).slice()');
  for (let w = 0; w < 8; w++) {
    const seed = 777000 + w * 3911 + label.length * 17;
    R(`var sq = generateDinners(${seed}, { hist: hh.slice(-8), thuFresh: ${w % 2 === 0} }); hh.push(sq);
       var st2 = Object.assign({}, st, { days: {}, week: Object.assign({}, st.week, { start: addDays('2027-01-03', ${7 * w}), dinners: sq, subs: {}, force: {} }) });
       var pl = buildWeek(st2);`);
    const days = R(`pl.days.filter(d => d.idx >= 1 && d.idx <= 4).map(d => ({ p: d.mac.p, t: d.targets.p }))`);
    days.forEach(d => { const fl = Math.min(125, d.t - 3); worst = Math.min(worst, d.p - fl); ok(d.p >= fl - 0.05, label + ' : journée à ' + d.p.toFixed(1) + ' g (minimum ' + fl + ' g)'); });
  }
  setFoods({}); return worst;
}
const free = bank.filter(e => R('foodState')(e.k) === 'on').map(e => e.k);
let accepted = 0, refused = 0, worstAll = 999;
free.forEach(k => { const r = check125({ [k]: { st: 'off' } }, k); if (r === 'refusé') refused++; else { accepted++; worstAll = Math.min(worstAll, r); } });
// combinaisons de 2 ou 3 aliments (tirage déterministe)
let s = 12345; const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
for (let i = 0; i < 40; i++) {
  const n = 2 + (i % 2); const pick = {}; while (Object.keys(pick).length < n) pick[free[Math.floor(rnd() * free.length)]] = { st: 'off' };
  const r = check125(pick, Object.keys(pick).join('+')); if (r === 'refusé') refused++; else { accepted++; worstAll = Math.min(worstAll, r); }
}
console.log('   ' + accepted + ' décochages acceptés (' + free.length + ' aliments seuls + 40 combinaisons), ' + refused + ' refusés par le garde-fou · marge minimale au-dessus du plancher : ' + worstAll.toFixed(1) + ' g');

console.log('5. Pauses, favoris, rotation');
setDishes({ 'curry-poulet': { st: 'pause', until: '2026-12-19' }, dahl: { st: 'off' } });
{ const hist = []; let seed = 99; let seen = new Set();
  for (let w = 0; w < 30; w++) { seed = (seed + 104729) % 1e9; const q = R('generateDinners')(seed, { hist: hist.slice(-8), thuFresh: true }); hist.push(q); q.forEach(id => seen.add(id)); }
  ok(!seen.has('curry-poulet') && !seen.has('dahl'), 'plats en pause ou décochés : jamais tirés sur 30 semaines'); }
R(`FOOD_TODAY = '2026-12-19'`); setDishes({ 'curry-poulet': { st: 'pause', until: '2026-12-19' } }); R(`FOOD_TODAY = '2026-12-19'`);
ok(R(`dishState('curry-poulet')`) === 'on', 'fin de pause : le plat se recoche tout seul');
R(`setFoodPrefs({ saumon: { st: 'pause', until: '2026-12-19' } }, {}, '2026-12-19')`); ok(R(`foodState('saumon')`) === 'on', 'fin de pause : l\'aliment se recoche tout seul');
R(`setFoodPrefs({ saumon: { st: 'pause', until: '2026-12-19' } }, {}, '2026-12-18')`); ok(R(`foodState('saumon')`) === 'pause', 'la veille de la fin : encore en pause');
setFoods({}); setDishes({});
// plat d'essai pour un aliment recoché : un souper où il est en petite quantité
setFoods({ 'pommes-de-terre': { st: 'on' } });
const tr = R(`trialDish('poivron')`); ok(!!tr && R(`DINNERS.find(d => d.id === '${tr}').items.some(i => i.id === 'poivron' && i.role !== 'P')`), 'aliment recoché (poivron) : plat d\'essai où il est en petite quantité → ' + tr);
{ const q = R('generateDinners')(5, { hist: [], thuFresh: true, prio: [tr] }); ok(q.indexOf(tr) >= 0, 'le plat d\'essai est proposé dans la semaine suivante (' + q.join(', ') + ')'); }
ok(R(`DINNERS.some(d => d.id === 'tofu-couscous') && !DINNERS.some(d => d.id === 'tofu-boulgour')`), 'V53-05 : tofu-boulgour s\'appelle tofu-couscous');

console.log('\n' + (fails ? '✗ ' + fails + ' échec(s) sur ' + checks + ' vérifications' : '✓ ' + checks + ' vérifications réussies'));
process.exit(fails ? 1 : 0);
