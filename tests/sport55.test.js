/* Ma sèche — V5.5 : sport au kot (sans poids) et à la maison (haltères 12 kg), SP-01 à SP-12 :
 *     node tests/sport55.test.js
 * 1. Les séances de semaine (kot) ne contiennent aucun exercice à haltères.
 * 2. 2 séries au-dessus du plafond → niveau suivant proposé (et 2 séries sous le bas → niveau d'avant).
 * 3. Semaine A + B + C : chaque grand muscle a 10 à 14 séries.
 * 4. Aucun relevé de jambes au sol ni hollow jambes tendues.
 * + lieu selon le jour, version courte, rattrapage (jamais deux séances le même jour), « ajoute une bouteille »,
 *   dernière fois / record, alternance, séries ajoutées là où un muscle manque, achat suggéré après 3 semaines de stagnation. */
const SP = require('../js/sport.js');
let fails = 0, checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { fails++; console.log('  ✗ ' + msg); } else console.log('  ✓ ' + msg); };

console.log('1. Kot : jamais d\'haltères');
['A', 'B'].forEach(k => {
  const S = SP.SP_SESSIONS[k];
  ok(S.place === 'kot', 'séance ' + k + ' : au kot');
  // tous les niveaux possibles de chaque exercice, pas seulement le niveau de départ
  const exs = SP.spFlat(S.lines).map(x => x.ex);
  const kg = exs.filter(e => SP.SP_LADDERS[e].kg || SP.SP_LADDERS[e].place === 'maison');
  ok(!kg.length, 'séance ' + k + ' : aucun exercice à haltères (' + (kg.join(', ') || 'aucun') + ')');
  const lv = exs.map(e => SP.SP_LADDERS[e].levels.map(l => l.n).join(' | ')).join(' | ');
  ok(!/haltère/i.test(lv), 'séance ' + k + ' : aucun niveau ne cite les haltères');
  for (let short = 0; short <= 1; short++) {
    const s = SP.spNewSession({ kind: k, short: !!short, levels: {}, date: '2026-12-07' });
    ok(s.items.every(it => !it.usesKg && it.kg == null), 'séance ' + k + (short ? ' courte' : '') + ' : aucune série en kg');
  }
});
ok(SP.SP_SESSIONS.C.place === 'maison' && SP.spFlat(SP.SP_SESSIONS.C.lines).some(x => SP.SP_LADDERS[x.ex].kg), 'séance C : à la maison, avec les haltères de 12 kg');
// lieu selon le jour : du dimanche soir au vendredi midi = kot
const at = (y, m, d, h) => new Date(y, m - 1, d, h);
ok(SP.placeFor(at(2026, 12, 7, 18)) === 'kot', 'lundi soir : kot');
ok(SP.placeFor(at(2026, 12, 10, 8)) === 'kot', 'jeudi matin : kot');
ok(SP.placeFor(at(2026, 12, 11, 11)) === 'kot', 'vendredi 11 h : kot');
ok(SP.placeFor(at(2026, 12, 11, 15)) === 'maison', 'vendredi 15 h : maison');
ok(SP.placeFor(at(2026, 12, 12, 10)) === 'maison', 'samedi : maison');
ok(SP.placeFor(at(2026, 12, 13, 11)) === 'maison', 'dimanche midi : maison');
ok(SP.placeFor(at(2026, 12, 13, 20)) === 'kot', 'dimanche soir : kot');
ok(SP.spPickForPlace('C', 'kot', []) === 'A' && SP.spPickForPlace('C', 'kot', ['A']) === 'B', 'séance C demandée au kot → A (ou B si A est déjà faite)');
ok(SP.spPickForPlace('C', 'maison', []) === 'C' && SP.spPickForPlace('A', 'maison', []) === 'A', 'à la maison : C reste C, A reste A');

console.log('2. Échelles : niveau suivant / niveau d\'avant');
function sess(kind, levels, f) { const s = SP.spNewSession({ kind, levels: levels || {}, date: '2026-12-07' }); s.items.forEach(it => f(it)); return s; }
let s = sess('A', {}, it => { it.sets.forEach(z => { z.done = true; z.reps = Math.min(it.min + 1, it.max); z.rir = 2; }); if (it.ladder === 'push') { it.sets[0].reps = 21; it.sets[1].reps = 22; } });
let ch = SP.spLevelChanges(s);
const up = ch.find(c => c.ex === 'push');
ok(up && up.dir === 'up' && up.to === SP.spLevel({}, 'push') + 1, 'pompes : 2 séries au-dessus de 20 → niveau suivant (' + (up ? SP.SP_LADDERS.push.levels[up.to].n : '-') + ')');
ok(ch.length === 1, 'les autres exercices (dans la fourchette) ne bougent pas (' + ch.length + ' changement)');
s = sess('A', {}, it => { it.sets.forEach(z => { z.done = true; z.reps = it.min + 1; }); if (it.ladder === 'push') { it.sets[0].reps = 21; } });
ok(!SP.spLevelChanges(s).some(c => c.ex === 'push'), 'une seule série au-dessus : pas encore de changement');
s = sess('A', {}, it => { it.sets.forEach(z => { z.done = true; z.reps = it.min + 1; }); if (it.ladder === 'push') { it.sets.forEach(z => { z.reps = 20; z.rir = 3; }); } });
ok(SP.spLevelChanges(s).some(c => c.ex === 'push' && c.dir === 'up'), 'au plafond (20) avec 3+ reps en réserve sur 2 séries → niveau suivant');
s = sess('A', {}, it => { it.sets.forEach(z => { z.done = true; z.reps = it.min + 1; }); if (it.ladder === 'row') { it.sets.forEach(z => { z.reps = 5; z.rir = 0; }); } });
ch = SP.spLevelChanges(s).find(c => c.ex === 'row');
ok(ch && ch.dir === 'down' && ch.to === SP.spLevel({}, 'row') - 1, 'rowing : 3 séries sous 8 sans réserve → niveau d\'avant');
// sac au dernier niveau → « ajoute une bouteille »
s = sess('B', {}, it => { it.sets.forEach(z => { z.done = true; z.reps = it.min + 1; }); if (it.ladder === 'squatsac') { it.sets.forEach(z => { z.reps = 22; }); } });
ok(SP.spLevelChanges(s).some(c => c.ex === 'squatsac' && c.dir === 'bottle'), 'squat avec sac au-dessus de 20 → « ajoute une bouteille »');
// dernière fois et record (au même niveau)
const hist = [{ date: '2026-11-30', v55: true, kind: 'A', items: [{ ladder: 'push', level: 1, sets: [{ done: true, reps: 14 }, { done: true, reps: 12 }, { done: true, reps: 11 }] }] },
  { date: '2026-12-03', v55: true, kind: 'B', items: [{ ladder: 'push', level: 1, sets: [{ done: true, reps: 15 }, { done: true, reps: 13 }, { done: false, reps: 9 }] }] }];
const lr = SP.spLastAndRecord(hist, 'push', 1);
ok(lr.last && lr.last.reps.join(',') === '15,13' && lr.rec === 15, 'dernière fois : 15, 13 · record 15 (' + (lr.last && lr.last.reps.join(',')) + ' · ' + lr.rec + ')');
ok(!SP.spLastAndRecord(hist, 'push', 2).last, 'nouveau niveau : pas encore de « dernière fois »');

console.log('3. Séries par muscle sur la semaine A + B + C');
const w = SP.spWeekPlanSets();
SP.SP_MAJOR.forEach(m => ok(w[m] >= 10 && w[m] <= 14, SP.SP_MUSCLES[m] + ' : ' + w[m] + ' séries (10 à 14)'));
// séries ajoutées là où un muscle manque
const sx = SP.spNewSession({ kind: 'A', levels: {}, date: '2026-12-07', extraSets: { pecs: 1 } });
const pushIt = sx.items.find(it => it.ladder === 'push');
ok(pushIt.sets.length === 4, 'pectoraux en retard → une série de plus aux pompes (' + pushIt.sets.length + ')');

console.log('4. Exercices interdits');
const names = [];
Object.keys(SP.SP_LADDERS).forEach(k => { const L = SP.SP_LADDERS[k]; names.push(L.n); L.levels.forEach(l => names.push(l.n)); });
SP.sportDefaults().forEach(e => { names.push(e.name); (e.variants || []).forEach(v => names.push(v)); (e.stations || []).forEach(st => { names.push(st.name); st.variants.forEach(v => names.push(v)); }); });
const banned = names.filter(n => SP.SP_BANNED.test(n) || /relev/i.test(n));
ok(!banned.length, 'aucun relevé de jambes ni hollow (' + (banned.join(', ') || 'aucun') + ', ' + names.length + ' noms vérifiés)');
const pushCue = SP.SP_CUES.push.join(' ') + SP.SP_CUES.planche.join(' ');
ok(/côtes rentrées, fesses serrées/i.test(pushCue), 'consigne « côtes rentrées, fesses serrées » dans les pompes et la planche');
ok(Object.keys(SP.SP_LADDERS).every(k => (SP.SP_CUES[k] || []).length === 3 && SP.SP_LADDERS[k].err), 'chaque exercice : 3 consignes + l\'erreur la plus fréquente');

console.log('5. Version courte, alternance, rattrapage');
const sh = SP.spNewSession({ kind: 'A', short: true, levels: {}, date: '2026-12-07' });
const fullA = SP.spNewSession({ kind: 'A', levels: {}, date: '2026-12-07' });
ok(sh.items.every(it => it.sets.length === 2), 'version courte : 2 séries partout');
ok(SP.spLines('A', true).length === 3 && sh.items.length === 4, 'version courte : les 3 premières lignes (4 exercices, pompes + rowing en alternance)');
ok(fullA.items.filter(it => it.sup).length === 4, 'séance A : 2 paires en alternance (« + »)');
const sch = { A: 'lun', B: 'jeu', C: 'sam' };
ok(SP.spDue([], '2026-12-07', sch).kind === 'A', 'lundi : séance A');
let d = SP.spDue([], '2026-12-08', sch);
ok(d.kind === 'A' && d.catchup, 'mardi, lundi raté : rattrapage de la séance A');
ok(SP.spDue([{ v55: true, kind: 'A', date: '2026-12-08' }], '2026-12-08', sch).kind === null, 'séance faite aujourd\'hui : pas de deuxième séance');
d = SP.spDue([], '2026-12-10', sch);
ok(d.kind === 'B' && !d.catchup, 'jeudi, A toujours pas faite : B seulement (jamais deux le même jour)');
ok(SP.spDue([{ v55: true, kind: 'A', date: '2026-12-08' }], '2026-12-09', sch).kind === null, 'mercredi, A rattrapée mardi : rien');
ok(SP.spDue([{ v55: true, kind: 'A', date: '2026-12-07' }], '2026-12-11', sch).kind === 'B' && SP.spDue([{ v55: true, kind: 'A', date: '2026-12-07' }], '2026-12-11', sch).short, 'vendredi, B ratée jeudi : rattrapage en version courte (départ à midi)');
ok(JSON.stringify(SP.spSchedule({ dim: 'marche', lun: 'muscu', mar: 'marche2', mer: 'marche2', jeu: 'muscu', ven: 'repos', sam: 'muscu' })) === JSON.stringify({ A: 'lun', B: 'jeu', C: 'sam' }), 'semaine type : A lundi, B jeudi, C samedi');

console.log('6. Achat suggéré seulement si tout stagne 3 semaines');
function hs(date, lvl, reps) { return { date, v55: true, kind: 'A', items: [{ ladder: 'push', level: lvl, sets: [{ done: true, reps }, { done: true, reps }] }, { ladder: 'row', level: 1, sets: [{ done: true, reps }] }] }; }
const days = ['2026-11-02', '2026-11-05', '2026-11-09', '2026-11-12', '2026-11-16', '2026-11-19', '2026-11-23', '2026-11-26', '2026-11-30', '2026-12-03'];
let H = days.map(x => hs(x, 1, 12));
ok(SP.spGearSuggestion(H, '2026-12-07') && /barre de traction/.test(SP.spGearSuggestion(H, '2026-12-07').text), 'tout stagne 3 semaines : barre de traction + élastiques proposés');
H = days.map((x, i) => hs(x, 1, 10 + i));
ok(!SP.spGearSuggestion(H, '2026-12-07'), 'ça progresse : aucune suggestion d\'achat');
ok(!SP.spGearSuggestion(days.slice(-4).map(x => hs(x, 1, 12)), '2026-12-07'), 'moins de 3 semaines d\'historique : rien');

// V5.6 (V55-09) : mollets 4 à 6 séries par semaine (2 en A sur une jambe, 2 en B)
const W56 = SP.spWeekPlanSets({});
ok(W56.mollets >= 4 && W56.mollets <= 6, 'mollets : ' + W56.mollets + ' séries par semaine (4 à 6 visées)');
ok(SP.SP_SESSIONS.A.lines.some(l => l.ex === 'mollets'), 'séance A : mollets sur une jambe');
ok(SP.SP_START.mollets >= 1, 'mollets : on démarre sur une jambe');

console.log('\n' + (checks - fails) + ' / ' + checks + ' vérifications OK');
process.exit(fails ? 1 : 0);
