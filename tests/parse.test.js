/* Ma sèche — tests automatiques de la saisie en texte libre (à lancer avant chaque version) :
 *     node tests/parse.test.js
 * Rejoue les 17 phrases de l'annexe C du contre-audit, plus les cas limites des points N1-01, N1-02,
 * N2-11 et N2-12. Le test échoue au premier résultat hors limites (code de sortie 1). */
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { console, Math, Object, Array, String, Number, JSON, Set, RegExp, parseFloat, Date };
vm.createContext(ctx);
const dir = path.join(__dirname, '..', 'js');
for (const f of ['catalogue.js', 'catalogue-extra.js', 'foodsdb.js', 'foods5.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx);
vm.runInContext('this.F = FOOD5; this.IDX = FOOD5.buildIndex({ catalogue: CATALOGUE, outDb: OUT_DB, userFoods: {}, myRecipes: [] });', ctx);
const F = ctx.F, IDX = ctx.IDX;
let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { fails++; console.log('  ✗ ' + m); } };
const one = (txt, prefs) => F.parseText(IDX, txt, prefs || {})[0];
const choose = (line, st) => F.setState(IDX, line, st);
const show = l => l && l.e ? l.e.n + ' · ' + l.g + ' g · ' + Math.round(l.mac.kcal) + ' kcal' + (l.ask ? ' · demande cru/cuit' : '') + (l.big ? ' · à confirmer' : '') : 'rien trouvé';

/* [phrase, nom attendu (regex), grammes min–max, kcal min–max, options]
 * ask : la ligne doit demander cru/cuit ; then : le choix fait, avec ses kcal attendues ; big : confirmation exigée */
const CASES = [
  ['200 g de poulet', /poulet/i, [200, 200], null, { ask: true, then: { cru: [200, 240], cuit: [300, 340] } }],
  ['80 g de riz', /riz/i, [80, 80], null, { ask: true, then: { cru: [270, 300], cuit: [95, 115] } }],
  ["1 c. à soupe d'huile d'olive", /huile/i, [8, 15], [70, 135]],
  ["une cuillère à soupe de l'huile", /huile/i, [8, 15], [70, 135]],
  ['2 oeufs', /œuf|oeuf/i, [90, 130], [120, 190]],
  ['1/2 avocat', /avocat/i, [60, 90], [90, 150], { not: /maki/i }],
  ['un demi avocat', /avocat/i, [60, 90], [90, 150], { not: /maki/i }],
  ['2 bières', /bi[eè]re/i, [450, 700], [180, 320]],
  ['une pinte de jupiler', /bi[eè]re|jupiler|pils/i, [240, 520], [90, 230]],
  ['3 tranches de pain', /pain/i, [75, 105], [180, 290]],
  ['un kebab', /kebab|durum/i, [250, 500], [450, 1000]],
  ['1 pomme', /^pomme$|pomme(?! de terre)/i, [120, 200], [60, 110], { not: /terre/i }],
  ['250 ml de lait', /lait/i, [250, 250], [80, 170]],
  ['une boîte de thon', /thon/i, [100, 130], [110, 160]],
  ['1,5 kg de pommes de terre', /pommes? de terre/i, [1500, 1500], null, { ask: true, big: true }],
  ['100g skyr', /skyr/i, [100, 100], [50, 80]],
  ['un café au lait', /caf[eé]/i, [150, 300], [20, 120]]
];

console.log('Annexe C — les 17 phrases');
for (const [txt, rx, gR, kR, opt] of CASES) {
  const o = opt || {};
  const l = one(txt);
  const label = '« ' + txt + ' » → ' + show(l);
  ok(l && l.e, label + ' : rien reconnu');
  if (!l || !l.e) continue;
  ok(rx.test(l.e.n), label + ' : mauvais aliment');
  if (o.not) ok(!o.not.test(l.e.n), label + ' : confusion');
  ok(l.g >= gR[0] && l.g <= gR[1], label + ' : grammes hors [' + gR.join('–') + ']');
  if (kR) ok(l.mac.kcal >= kR[0] && l.mac.kcal <= kR[1], label + ' : kcal hors [' + kR.join('–') + ']');
  ok(!!l.ask === !!o.ask, label + (o.ask ? ' : devrait demander cru ou cuit' : ' : ne devrait pas demander cru/cuit'));
  ok(!!l.big === !!o.big, label + (o.big ? ' : devrait demander confirmation' : ' : confirmation inutile'));
  if (o.then) for (const st of Object.keys(o.then)) {
    const c = choose(l, st); const r = o.then[st];
    ok(c.e.state === st && !c.ask, label + ' : choix « ' + st + ' » non appliqué');
    ok(c.mac.kcal >= r[0] && c.mac.kcal <= r[1], label + ' : ' + st + ' = ' + Math.round(c.mac.kcal) + ' kcal hors [' + r.join('–') + ']');
  }
  console.log('  ' + (fails ? '' : '✓ ') + label);
}

console.log('Unités collées, litres et garde-fous (N1-01, N1-02)');
for (const [txt, g] of [['100g skyr', 100], ['1,5kg de pommes de terre crues', 1500], ['25cl de lait', 250], ['0,5 l de lait', 500], ['1 l de lait', 1000], ['150gr de skyr', 150]]) {
  const l = one(txt); ok(l && l.e && l.g === g, '« ' + txt + ' » → ' + show(l) + ' (attendu ' + g + ' g)');
}
for (const [txt, max] of [["de l'huile", 50], ["un peu de l'eau", 300], ["1 c. à café de l'huile", 50], ['une cuillère à café de miel', 50]]) {
  const l = one(txt); ok(l && l.e && l.g <= max && l.unit !== 'l', '« ' + txt + ' » ne doit jamais devenir un litre : ' + show(l));
}
{ const l = one('100 pots de skyr'); ok(l && l.big, '« 100 pots de skyr » (15 kg) doit demander confirmation : ' + show(l)); }
{ const l = one('1,2 kg de riz cru'); ok(l && l.big && !l.ask, '« 1,2 kg de riz cru » : confirmation, sans redemander cru/cuit : ' + show(l)); }

console.log('Fractions et « demi » (N2-11)');
for (const [txt, q] of [['1/2 banane', 0.5], ['½ banane', 0.5], ['3/4 banane', 0.75], ['une demi banane', 0.5], ['1 et demi banane', 1.5], ['deux et demi bananes', 2.5]]) {
  const l = one(txt); ok(l && l.e && Math.abs(l.qty - q) < 0.01 && /banane/i.test(l.e.n), '« ' + txt + ' » → qty ' + (l && l.qty) + ' (attendu ' + q + ') · ' + show(l));
}
{ const l = one('2 pommes'); ok(l && l.e && !/terre/i.test(l.e.n) && l.g >= 250 && l.g <= 350, '« 2 pommes » = le fruit : ' + show(l)); }
{ const l = one('3 pommes de terre'); ok(l && l.e && /terre/i.test(l.e.n), '« 3 pommes de terre » : ' + show(l)); }

console.log('Cru ou cuit (N2-12)');
{ const l = one('200 g de poulet cru'); ok(l && l.e.state === 'cru' && !l.ask, '« poulet cru » dit dans la phrase : ' + show(l)); }
{ const l = one('200 g de poulet cuit'); ok(l && l.e.state === 'cuit' && !l.ask, '« poulet cuit » dit dans la phrase : ' + show(l)); }
{ const first = one('80 g de riz'); const prefs = { [first.pairKey]: 'cru' }; const l = one('80 g de riz', prefs); ok(l && l.e.state === 'cru' && !l.ask, 'choix mémorisé « cru » réutilisé : ' + show(l)); }

console.log('\n' + (fails ? '✗ ' + fails + ' échec(s) sur ' + checks + ' vérifications' : '✓ ' + checks + ' vérifications réussies'));
process.exit(fails ? 1 : 0);
