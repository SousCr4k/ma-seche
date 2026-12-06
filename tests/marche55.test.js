/* Ma sèche — V5.5 : marche (M-01 à M-17), calculs :
 *     node tests/marche55.test.js
 * 1. 3 points aberrants retirés, distance à 2 % près (M-02).
 * 2. Un arrêt de 30 s déclenche la pause auto et sort du temps en mouvement (M-03).
 * 3. Une médaille de record ne s'affiche qu'une fois (M-06) — ici : le record n'est « nouveau » qu'une fois.
 * 4. Le .gpx exporté n'a aucun point dans la zone privée (M-12).
 * 5. Boucle de 45 min = ton allure × 45 min, à 10 % près (M-11), avec un faux serveur d'itinéraires.
 * + trous GPS (M-05), tronçons (M-07), carte de chaleur / Explorer (M-08), série de semaines (M-09), suivi de boucle (M-13),
 *   tuiles le long du tracé (M-14), annonce vocale (M-04). */
const { Track, Loops, Walk } = require('../js/activity.js');
let fails = 0, checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { fails++; console.log('  ✗ ' + msg); } else console.log('  ✓ ' + msg); };
const T0 = Date.UTC(2026, 11, 7, 17, 0, 0);
const DEG = 1 / 111320; // ≈ 1 m de latitude
/* marche en ligne droite vers le nord à v m/s, un point toutes les 5 s, bruit GPS ± 3 m */
function walk(sec, v, opts) {
  opts = opts || {}; const pts = []; let lat = 50.85, lon = 4.35, t = T0; let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
  for (let s = 0; s <= sec; s += 5) {
    const stop = opts.stopAt != null && s >= opts.stopAt && s < opts.stopAt + opts.stopFor;
    if (s) lat += stop ? 0 : v * 5 * DEG;
    pts.push([lat + rnd() * 6 * DEG, lon + rnd() * 6 * DEG / Math.cos(lat * Math.PI / 180), 50, t + s * 1000, 8]);
  }
  return pts;
}
console.log('1. Lissage GPS (M-02)');
const clean = walk(600, 1.4);
const trueD = 1.4 * 600;
const bad = clean.map(p => p.slice());
bad.splice(30, 0, [bad[29][0] + 400 * DEG, bad[29][1], 50, bad[29][3] + 2000, 8]);      // saut de 400 m en 2 s
bad.splice(60, 0, [bad[59][0], bad[59][1] + 0.002, 50, bad[59][3] + 2500, 60]);         // précision 60 m
bad.splice(90, 0, [bad[89][0] - 250 * DEG, bad[89][1], 50, bad[89][3] + 3000, 12]);     // retour en arrière de 250 m en 3 s
const f = Walk.filter(bad);
ok(f.length === clean.length, '3 points aberrants retirés (' + (bad.length - f.length) + ')');
const dRaw = Track.cumul(bad).pop(), dW = Walk.summary(bad, 60).s.dist;
ok(Math.abs(dW - trueD) / trueD <= 0.02, 'distance lissée ' + Math.round(dW) + ' m pour ' + trueD + ' m (à 2 % près ; brute : ' + Math.round(dRaw) + ' m)');

console.log('2. Pause automatique (M-03)');
const st = walk(600, 1.4, { stopAt: 300, stopFor: 30 });
const mv = Walk.moving(st);
ok(mv.paused >= 25 && mv.paused <= 35, 'arrêt de 30 s : ' + Math.round(mv.paused) + ' s en pause auto');
ok(Math.abs(mv.moving - 570) <= 6, 'temps en mouvement ' + Math.round(mv.moving) + ' s (600 − 30)');
let ps = null; ps = Walk.pauseStep(ps, 0.2, 0); ps = Walk.pauseStep(ps, 0.2, 9000); ok(!ps.paused, '9 s lent : pas encore en pause');
ps = Walk.pauseStep(ps, 0.2, 10000); ok(ps.paused, '10 s sous 0,5 m/s : « ⏸ en pause »');
ps = Walk.pauseStep(ps, 0.7, 11000); ok(ps.paused, '0,7 m/s : toujours en pause');
ps = Walk.pauseStep(ps, 0.9, 12000); ok(!ps.paused, '0,8 m/s ou plus : la marche reprend');
ok(Walk.moving(walk(600, 1.4)).paused === 0, 'marche continue : aucune pause');

console.log('3. Trous GPS (M-05) et records (M-06)');
const g = walk(900, 1.4).filter((p, i) => i < 60 || i > 100); // 200 s sans point ≈ 280 m
const gl = Walk.gaps(g);
ok(gl.length === 1 && gl[0].dist > 250 && gl[0].dist < 310, 'trou GPS repéré : ' + Math.round(gl[0] && gl[0].dist) + ' m sans GPS');
const b1 = Walk.bestOver(Walk.smooth(walk(900, 1.4)), 1000);
ok(b1 && Math.abs(b1 - 1000 / 1.4) < 25, 'meilleur km : ' + Math.round(b1) + ' s (attendu ≈ ' + Math.round(1000 / 1.4) + ' s)');
const bg = Walk.bestOver(Walk.smooth(g), 1000);
ok(bg == null || bg > 1000 / 1.4 - 25, 'un km qui contient un trou GPS ne compte pas pour les records');
const tA = { id: 'a', date: '2026-12-01', dist: 6000, gain: 40, best1k: 700, best5k: 3600 };
const tB = { id: 'b', date: '2026-12-03', dist: 8000, gain: 30, best1k: 690, best5k: 3650 };
let nr = Walk.newRecords(tB, [tA]);
ok(nr.some(r => r.k === 'best1k') && nr.some(r => r.k === 'longest') && !nr.some(r => r.k === 'best5k'), 'nouveaux records : meilleur km + plus longue marche (' + nr.map(r => r.n).join(', ') + ')');
nr = Walk.newRecords(tB, [tA, tB]);
ok(!nr.length, 'la même marche comparée une 2e fois : plus de médaille (affichée une seule fois)');
ok(!Walk.newRecords(tA, []).length, 'toute première marche : pas de « record »');
const R = Walk.records([tA, tB], { '2026-12-01': 14000, '2026-12-02': 18500 }, 3);
ok(R.best1k.v === 690 && R.longest.v === 8000 && R.steps.v === 18500 && R.streak.v === 3, 'tableau des records (1 km, plus longue, pas, série)');

console.log('4. Zone privée (M-12)');
const kot = { on: true, lat: 50.85, lon: 4.35, r: 300 };
const trk = walk(900, 1.4);
const gpx = Track.toGPX('test', Walk.stripZone(trk, kot));
const back = Track.parseGPX(gpx).pts;
ok(back.length > 10 && back.every(p => Track.dist(p, [kot.lat, kot.lon]) > 300), 'GPX : aucun point à moins de 300 m du kot (' + back.length + ' points gardés sur ' + trk.length + ')');
ok(Walk.stripZone(trk, { on: false, lat: 50.85, lon: 4.35, r: 300 }).length === trk.length, 'zone privée désactivée : trace complète');

console.log('5. Boucle par durée (M-11)');
const pace = Walk.avgPace([{ pace: 600, dist: 5000 }, { pace: 660, dist: 10000 }, { pace: 540, dist: 1000 }]);
ok(Math.abs(pace - 640) < 1, 'allure moyenne réelle pondérée par la distance (sorties ≥ 1,5 km) : ' + Math.round(pace) + ' s/km');
const d45 = Walk.distForMinutes(45, pace);
ok(Math.abs(d45 - 45 * 60 / pace * 1000) < 2, '45 min à ' + Math.round(pace) + ' s/km → ' + d45 + ' m');
// faux serveur d'itinéraires : la boucle suit les points de passage en ligne droite
const fakeFetch = async url => {
  if (url.indexOf('elevation') >= 0) { const n = url.split('latitude=')[1].split('&')[0].split(',').length; return { ok: true, json: async () => ({ elevation: Array.from({ length: n }, (x, i) => 30 + 10 * Math.sin(i / 8)) }) }; }
  const c = url.split('/foot/')[1].split('?')[0].split(';').map(x => x.split(',').map(Number)); // lon,lat
  const pts = []; for (let i = 1; i < c.length; i++) for (let k = 0; k < 20; k++) { const f = k / 20; pts.push([c[i - 1][1] + f * (c[i][1] - c[i - 1][1]), c[i - 1][0] + f * (c[i][0] - c[i - 1][0])]); }
  pts.push([c[c.length - 1][1], c[c.length - 1][0]]);
  const d = Track.cumul(pts.map(p => [p[0], p[1]])).pop();
  return { ok: true, json: async () => ({ routes: [{ distance: d, geometry: { coordinates: pts.map(p => [p[1], p[0]]) }, legs: [{ steps: [{ distance: d * 0.4, name: '' }, { distance: d * 0.6, name: 'Rue de la Loi' }] }] }] }) };
};
(async () => {
  const out = await Loops.generate([50.85, 4.35], d45, null, 60, fakeFetch, null, () => Promise.resolve(), { kmh: 3600 / pace });
  ok(out.length >= 1, out.length + ' boucle(s) proposée(s)');
  out.forEach((o, i) => {
    const min = o.st.sec / 60;
    ok(Math.abs(min - 45) / 45 <= 0.10, 'boucle ' + 'ABC'[i] + ' : ' + Math.round(o.dist) + ' m → ' + Math.round(min) + ' min à ton allure (45 ± 10 %)');
  });
  ok(out[0] && Math.abs(out[0].small - 0.4) < 0.01, 'part de petites rues / chemins calculée (' + Math.round((out[0].small || 0) * 100) + ' %)');
  ok(out.every(o => Track.dist(o.pts[0], o.pts[o.pts.length - 1]) < 5), 'retour garanti au départ');
  const via = Loops.dest(50.85, 4.35, 90, 1500);
  const ov = await Loops.generate([50.85, 4.35], 8000, null, 60, fakeFetch, null, () => Promise.resolve(), { via });
  ok(ov.length && ov.every(o => o.pts.some(p => Track.dist(p, via) < 30)), 'point de passage imposé : chaque boucle y passe');
  // Explorer : les boucles qui passent par des rues jamais parcourues d'abord
  const visited = Walk.visited([out[0].pts]);
  const ex = await Loops.generate([50.85, 4.35], d45, null, 60, fakeFetch, null, () => Promise.resolve(), { explore: visited });
  ok(ex.length && ex.every((o, i) => i === 0 || o.fresh <= ex[i - 1].fresh), 'Explorer : classées de la plus nouvelle à la plus connue (' + ex.map(o => Math.round(o.fresh * 100) + ' %').join(', ') + ')');

  console.log('6. Suivi, tronçons, tuiles, voix, série');
  const route = out[0].pts;
  const on = Walk.guide(route, route[10]); ok(on.off < 1 && on.remaining > 0, 'sur le parcours : écart ' + Math.round(on.off) + ' m, reste ' + Math.round(on.remaining) + ' m');
  const offP = Loops.dest(route[10][0], route[10][1], Walk.bearing(route[10], route[11]) + 90, 60); const off = Walk.guide(route, offP);
  ok(off.off > 40, 'à 60 m du tracé : alerte (> 40 m)');
  const trA = walk(900, 1.4), trB = walk(900, 1.3).map(p => [p[0], p[1], p[2], p[3] + 864e5, p[4]]);
  const segs = Walk.segments([{ id: 'a', date: '2026-12-01', pts: trA }, { id: 'b', date: '2026-12-02', pts: trB }]);
  ok(segs.length >= 1 && segs[0].runs.length === 2 && segs[0].best <= segs[0].last, 'tronçon parcouru 2 fois repéré, temps comparés (' + segs.length + ')');
  const tiles = Walk.tilesAlong(route, [15, 16]);
  ok(tiles.length > 9 && tiles.length <= 400 && tiles.every(t => /^1[56]\/\d+\/\d+$/.test(t)), 'tuiles hors ligne le long du tracé seulement : ' + tiles.length);
  const say = Walk.announce(2000, 1260, 610, 1000);
  ok(/2 kilomètres/.test(say) && /Allure moyenne : 10 minutes 30/.test(say) && /Dernier kilomètre : 10 minutes 10/.test(say), 'annonce vocale : « ' + say + ' »');
  ok(Walk.streakWeeks({ '2026-11-16': 26, '2026-11-23': 30, '2026-11-30': 25, '2026-12-07': 4 }, 25, '2026-12-07') === 3, 'série : 3 semaines de suite à l\'objectif (la semaine en cours ne casse pas la série)');
  ok(Walk.accept(null, [50, 4, null, 1, 30]) === false && Walk.accept(null, [50, 4, null, 1, 10]) === true, 'précision : > 25 m refusé');

  console.log('\n' + (checks - fails) + ' / ' + checks + ' vérifications OK');
  process.exit(fails ? 1 : 0);
})();
