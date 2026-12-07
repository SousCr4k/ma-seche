/* Moteur V1 : besoins, portions, semaine, liste de courses, ruptures.
 * Aucune dépendance. Fonctionne dans le navigateur et dans Node (tests).
 */

const DAY_KEYS = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven'];
const DAY_NAMES = { dim: 'Dimanche', lun: 'Lundi', mar: 'Mardi', mer: 'Mercredi', jeu: 'Jeudi', ven: 'Vendredi' };
const DAY_SHORT = { dim: 'Dim', lun: 'Lun', mar: 'Mar', mer: 'Mer', jeu: 'Jeu', ven: 'Ven' };
const SLOT_NAMES = { pdj: 'Déjeuner', dej: 'Dîner', col: 'Collation', din: 'Souper' };

/* Répartition de la journée par type de jour */
const SPLITS = {
  repos: { pdj: 0.25, dej: 0.32, col: 0.13, din: 0.30 },
  muscu: { pdj: 0.25, dej: 0.32, col: 0.13, din: 0.30 },
  marche: { pdj: 0.25, dej: 0.32, col: 0.13, din: 0.30 }
};

const SPOON = { 'huile-ev': 4.5, 'huile-cul': 4.5, 'huile-tourn': 4.5, pb: 5 };

/* ---------- Dates (chaînes AAAA-MM-JJ, heure locale) ---------- */
function parseDate(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); }
function fmtISO(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function addDays(s, n) { const d = parseDate(s); d.setDate(d.getDate() + n); return fmtISO(d); }
function daysBetween(a, b) { return Math.round((parseDate(b) - parseDate(a)) / 86400000); }
function upcomingSunday(today) {
  const d = parseDate(today); const dow = d.getDay(); // 0 = dimanche
  if (dow === 0) return today;
  // du lundi au vendredi midi : semaine en cours (dimanche précédent) ; samedi : dimanche qui vient
  if (dow === 6) return addDays(today, 1);
  return addDays(today, -dow);
}
function fmtDayDate(s) {
  const d = parseDate(s);
  return d.getDate() + ' ' + ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'][d.getMonth()];
}

/* ---------- Aléatoire déterministe ---------- */
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- Produits (avec corrections de l'utilisateur) ---------- */
const CAT_INDEX = {};
CATALOGUE.forEach(pr => { CAT_INDEX[pr.id] = pr; });
/* V4.0 — « Mes aliments » : produits ajoutés par l'utilisateur (scanner) */
function registerProduct(pr) {
  const i = CATALOGUE.findIndex(c => c.id === pr.id);
  if (i >= 0) CATALOGUE[i] = pr; else CATALOGUE.push(pr);
  CAT_INDEX[pr.id] = pr;
}
function unregisterProduct(id) { const i = CATALOGUE.findIndex(c => c.id === id); if (i >= 0) CATALOGUE.splice(i, 1); delete CAT_INDEX[id]; }
function userSubs(state) { return Object.assign({}, state.permSubs || {}, (state.week && state.week.subs) || {}); }
/* Ajouts fixes à un repas (ex. un aliment scanné ajouté à la collation) */
function withAddons(tpl, slot, key, state) {
  const add = (state.addons || []).filter(a => a.slot === slot && CAT_INDEX[a.id] && (!a.days || !a.days.length || a.days.indexOf(key) >= 0));
  if (!tpl || !add.length) return tpl;
  return Object.assign({}, tpl, { items: tpl.items.concat(add.map(a => ({ id: a.id, role: 'X', g: a.g, label: 'ajouté par toi', addon: true }))) });
}

/* V3.3 — contraintes alimentaires : produits exclus (allergie amande, champignons, couscous classique,
 * quinoa, boulgour, Ebly) et produits riches en lactose : jamais proposés automatiquement. */
const USER_EXCL = []; // V5.0 : exclusions personnelles (regex sur le nom), remplies par l'app
/* V5.4 : pour les produits de la banque « Mes aliments » (champ s), c'est l'état de l'aliment qui décide
 * (✓ / ⏸ / ☐ / 🔒). Les produits scannés par toi gardent les règles d'origine (excl, lactose). */
function isAllowed(pr) {
  if (!pr) return false;
  if (FOOD_OFF.has(pr.id)) return false;
  if ((!pr.s || pr.user) && (pr.excl || pr.lac === 'riche')) return false;
  return !(USER_EXCL.length && USER_EXCL.some(r => r.test(pr.n || '')));
}
function isAllowedId(id) { return isAllowed(CAT_INDEX[id]); }

/* =====================================================================
 * V5.4 — FONCTION 1 « MES ALIMENTS » : un nom simple par aliment (la liste de courses garde le produit exact)
 * États : 'on' ✓ J'aime · 'pause' ⏸ (2 ou 4 semaines, se recoche tout seul) · 'off' ☐ Pas pour moi · 'lock' 🔒
 * (amandes = allergie, produits avec lactose : on ne les déverrouille que dans Réglages, avec confirmation).
 * ===================================================================== */
const FOOD_EXTRAS = [ // aliments sans produit au catalogue, ajoutés à la banque (décochés au départ)
  { n: 'Jambon', r: 'viande' }, { n: 'Lardons', r: 'viande' }, { n: 'Bacon', r: 'viande' }, { n: 'Saucisse', r: 'viande' },
  { n: 'Salami', r: 'viande' }, { n: 'Chorizo', r: 'viande' }, { n: 'Ebly', r: 'feculents' },
  { n: 'Poudre de protéines', r: 'petitdej' }, { n: 'Sodas', r: 'boissons' }, { n: 'Sirops', r: 'boissons' }
];
const FOOD_DEFAULT_OFF = ['thon', 'jambon', 'lardons', 'bacon', 'saucisse', 'salami', 'chorizo', 'champignons', 'couscous-classique', 'quinoa', 'boulgour', 'ebly', 'poudre-de-proteines', 'sodas', 'sirops'];
function foodSlug(n) { return String(n || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
function foodKeyOf(pr) { return pr && pr.s && !pr.user ? foodSlug(pr.s) : null; }
let FOOD_BANK = null, FOOD_INDEX = {};
function foodBank() {
  if (FOOD_BANK) return FOOD_BANK;
  const map = {};
  CATALOGUE.forEach(p => {
    const k = foodKeyOf(p); if (!k) return;
    const e = map[k] = map[k] || { k, n: p.s, r: p.r, ids: [] };
    e.ids.push(p.id);
    if (p.lac === 'riche') e.lock = 'lactose';
    if (p.excl && /allerg/i.test(p.excl)) e.lock = 'allergie';
  });
  FOOD_EXTRAS.forEach(x => { const k = foodSlug(x.n); if (!map[k]) map[k] = { k, n: x.n, r: x.r, ids: [], extra: true }; });
  const order = (typeof RAYONS !== 'undefined' ? RAYONS.map(r => r.id) : []);
  FOOD_BANK = Object.keys(map).map(k => map[k]).sort((a, b) => ((order.indexOf(a.r) + 1) || 99) - ((order.indexOf(b.r) + 1) || 99) || a.n.localeCompare(b.n, 'fr'));
  FOOD_INDEX = {}; FOOD_BANK.forEach(e => { FOOD_INDEX[e.k] = e; });
  return FOOD_BANK;
}
let FOOD_PREFS = {}, FOOD_UNLOCK = {}, FOOD_TODAY = null;
const FOOD_OFF = new Set();
let PREF_SUBS = {}; // équivalents automatiques : { produit décoché : { id: équivalent, pref: true } }
/* État effectif d'un aliment de la banque */
function foodState(k) {
  foodBank(); const e = FOOD_INDEX[k]; if (!e) return 'on';
  if (e.lock && !FOOD_UNLOCK[e.lock]) return 'lock';
  const u = FOOD_PREFS[k];
  if (u && u.st === 'pause') return u.until && FOOD_TODAY && u.until <= FOOD_TODAY ? 'on' : 'pause';
  if (u && (u.st === 'on' || u.st === 'off')) return u.st;
  if (e.lock) return 'off'; // déverrouillé mais jamais coché
  return FOOD_DEFAULT_OFF.indexOf(k) >= 0 ? 'off' : 'on';
}
/* Classe de conservation : un produit de garde n'est jamais remplacé par du frais (dimanche, jours sans course) */
function prodForm(p) { return p.cold ? 'frais' : p.r === 'conserves' ? 'conserve' : p.r === 'surgeles' ? 'surgele' : 'sec'; }
/* Équivalent automatique d'un produit décoché : même groupe d'abord (cabillaud → colin), puis les groupes
 * voisins de GROUP_ALTS pour les légumes, féculents et fruits (jamais pour la protéine : un poisson reste un poisson). */
const PREF_DROP_GROUPS = ['epice', 'condiment']; // épice ou condiment décoché : simplement retiré du plat (pas d'équivalent)
function prefAlt(id) {
  const o = CAT_INDEX[id]; if (!o || PREF_DROP_GROUPS.indexOf(o.g) >= 0) return null;
  const okForm = c => prodForm(c) === prodForm(o) || (prodForm(o) === 'frais' && prodForm(c) === 'surgele') || (prodForm(o) === 'surgele' && prodForm(c) === 'frais' && o.key !== 'p' && shelfDays(c) >= 7);
  const kc = p => p.m[0] || 1;
  const pick = groups => {
    const c = CATALOGUE.filter(x => x.id !== id && !x.user && groups.indexOf(x.g) >= 0 && isAllowed(x) && foodKeyOf(x) !== foodKeyOf(o) && okForm(x) && x.m && x.m[0] > 0);
    if (o.key === 'p') { const dens = p => (p.m[1] || 0) / kc(p); const d0 = dens(o); return c.filter(x => dens(x) >= d0 * 0.7); }
    return c.filter(x => Math.abs(kc(x) - kc(o)) <= Math.max(40, kc(o) * 0.45));
  };
  let c = pick([o.g]);
  if (!c.length && o.key !== 'p') c = pick((GROUP_ALTS[o.g] || []).filter(g => g !== o.g && g !== 'riz' && g !== 'couscous-perle'));
  if (!c.length) return null;
  c.sort((a, b) => (a.g === o.g ? 0 : 1) - (b.g === o.g ? 0 : 1) || Math.abs(kc(a) - kc(o)) - Math.abs(kc(b) - kc(o)) || (a.pr / a.pk) - (b.pr / b.pk));
  return c[0].id;
}
function recipeProducts() {
  const ids = {};
  [].concat(DINNERS, BREAKFASTS, SNACKS).forEach(r => r.items.forEach(i => { if (CAT_INDEX[i.id]) ids[i.id] = true; }));
  return Object.keys(ids);
}
/* L'app appelle setFoodPrefs à chaque rendu (prefs = state.prefs.foods, unlock = state.prefs.unlock, today = date ISO) */
function setFoodPrefs(prefs, unlock, today) {
  FOOD_PREFS = prefs || {}; FOOD_UNLOCK = unlock || {}; FOOD_TODAY = today || null;
  EFF_SUBS = null; // recalculé par le prochain buildWeek (équivalents + meilleurs formats)
  FOOD_OFF.clear();
  foodBank().forEach(e => { if (foodState(e.k) !== 'on') e.ids.forEach(id => FOOD_OFF.add(id)); });
  PREF_SUBS = {};
  recipeProducts().forEach(id => {
    if (isAllowed(CAT_INDEX[id])) return;
    const alt = prefAlt(id);
    PREF_SUBS[id] = alt ? { id: alt, pref: true } : { id: null, pref: true };
  });
}
/* Un ingrédient de recette est-il servi tel quel, adapté (équivalent) ou bloquant ? */
function itemPrefStatus(it) {
  const p = CAT_INDEX[it.id]; if (!p || isAllowed(p)) return 'ok';
  const s = PREF_SUBS[it.id];
  if (s && s.id) return 'adapte';
  return it.role === 'S' || (PREF_DROP_GROUPS.indexOf(p.g) >= 0 && it.role !== 'P' && it.role !== 'C') ? 'retire' : 'bloque';
}
/* Aliments (banque) d'une recette */
function recipeFoods(t) { const out = {}; (t.items || []).forEach(i => { const k = foodKeyOf(CAT_INDEX[i.id]); if (k) out[k] = true; }); return Object.keys(out); }
/* Statut d'un plat selon tes aliments : { ok, adapted: [{from, to}], blocked: [noms d'aliments] } */
function dishFoodStatus(t) {
  const res = { ok: true, adapted: [], blocked: [] };
  if (!t) return { ok: false, adapted: [], blocked: [] };
  t.items.forEach(i => {
    const st = itemPrefStatus(i); if (st === 'ok' || st === 'retire') return;
    const p = CAT_INDEX[i.id];
    if (st === 'adapte') { const a = CAT_INDEX[PREF_SUBS[i.id].id]; res.adapted.push({ from: p.s || p.n, to: (a && (a.s || a.n)) || '' }); }
    else { res.ok = false; if (res.blocked.indexOf(p.s || p.n) < 0) res.blocked.push(p.s || p.n); }
  });
  return res;
}
FOOD_BANK = null; // construit à la demande (après le chargement de recipes.js)

/* =====================================================================
 * V5.4 — FONCTION 2 « MES PLATS » : ✓ / ⏸ / ☐ + ★ favori, notes après le souper
 * ===================================================================== */
const DISH_OFF = new Set(); const DISH_FAV = new Set();
let DISH_PREFS = {};
function dishState(id) {
  const u = DISH_PREFS[id];
  if (u && u.st === 'pause') return u.until && FOOD_TODAY && u.until <= FOOD_TODAY ? 'on' : 'pause';
  return (u && u.st) || 'on';
}
function setDishPrefs(prefs, favs, today) {
  DISH_PREFS = prefs || {}; if (today) FOOD_TODAY = today;
  DISH_OFF.clear(); DISH_FAV.clear();
  Object.keys(DISH_PREFS).forEach(id => { if (dishState(id) !== 'on') DISH_OFF.add(id); });
  Object.keys(favs || {}).forEach(id => { if (favs[id]) DISH_FAV.add(id); });
}
/* Plat actif = pas en pause/décoché ET faisable avec tes aliments (tels quels ou adaptés) */
function dishActive(t) { return !!t && !DISH_OFF.has(t.id) && dishFoodStatus(t).ok; }
function activeCounts() {
  return { din: DINNERS.filter(dishActive).length, pdj: BREAKFASTS.filter(b => !b.stockOnly && dishActive(b)).length, col: SNACKS.filter(dishActive).length };
}
const MIN_ACTIVE = { din: 20, pdj: 6, col: 5 };

/* V5.2 (N3-12) : une promo relevée le jour du catalogue n'est affichée que 7 jours (ou jusqu'à sa date de fin promoEnd).
 * Après, elle disparaît partout (courses, catalogue, fiches) au lieu de s'afficher pendant des mois. */
const PROMO_DAYS = 7;
function promoEndOf(p) { return p.promoEnd || addDays(CATALOGUE_DATE, PROMO_DAYS); }
function expirePromos(today) {
  CATALOGUE.forEach(p => {
    if (p.promo && today > promoEndOf(p)) { p.promoOld = p.promo; delete p.promo; }
    else if (!p.promo && p.promoOld && today <= promoEndOf(p)) { p.promo = p.promoOld; delete p.promoOld; } // horloge remise en arrière
  });
}

function getProduct(id, state) {
  const base = CAT_INDEX[id];
  if (!base) return null;
  const out = Object.assign({}, base);
  const po = state && state.priceOverrides && state.priceOverrides[id];
  if (po) { out.pr = po.price; out.st = 'u'; out.stDate = po.date; }
  else { out.stDate = base.seen || CATALOGUE_DATE; } // V5.2 : date propre au produit quand son prix a été revu à part
  const mo = state && state.macroOverrides && state.macroOverrides[id];
  if (mo) { out.m = mo.m.slice(); out.ms = mo.src; out.msDate = mo.date; out.msCode = mo.code; }
  else { out.ms = 'e'; }
  return out;
}

function priceStatusLabel(pr) {
  if (pr.st === 'v') return { cls: 'ok', txt: 'Prix vu sur delhaize.be le ' + fmtDayDate(pr.stDate) };
  if (pr.st === 'u') return { cls: 'user', txt: 'Prix corrigé par toi le ' + fmtDayDate(pr.stDate) };
  return { cls: 'est', txt: 'Prix estimé' + (pr.sn ? ' — ' + pr.sn : '') };
}
function macroStatusLabel(pr) {
  if (pr.ms === 'off') return { cls: 'ok', txt: 'Macros Open Food Facts (code ' + pr.msCode + ')' };
  if (pr.ms === 'label') return { cls: 'user', txt: 'Macros recopiées de l\'emballage' };
  return { cls: 'est', txt: 'Macros estimées (valeurs moyennes pour ce type d\'aliment)' };
}

/* ---------- Besoins (programme de sèche de l'utilisateur) ---------- */
/* Cibles de départ quand tu n'as encore rien calculé (ni assistant de démarrage, ni dépense mesurée).
 * V5.2 (N3-13) : ce ne sont plus que des valeurs de départ. Dès que le coach a mesuré ta dépense, Moi → Objectifs
 * propose « Recalculer depuis ma dépense mesurée » (dépense − déficit visé), enregistré dans profile.customKcal.
 * V5.2 (N2-02) : la Phase 2 est un décalage de −100 kcal appliqué PAR-DESSUS tes cibles (personnalisées ou non) :
 * changer de phase n'efface plus jamais tes cibles personnalisées ni l'ajustement du coach. */
const PHASE_KCAL = {
  1: { repos: 1650, muscu: 1750, marche: 1950 },   // valeurs de départ
  2: { repos: 1550, muscu: 1650, marche: 1850 }    // = Phase 1 − 100 (gardé pour compatibilité)
};
const PHASE2_DELTA = -100;
const MAINTIEN_KCAL = 2050;  // ancienne pause maintien fixe — V5.2 (N2-09) : remplacée par maintienKcal() ci-dessous
const KCAL_FLOOR = 1500;     // plancher absolu (métabolisme de base)
const MAINT_DELTA = { repos: 0, muscu: 100, marche: 300 }; // maintien estimé selon le type de jour

function weekNumber(state) {
  const start = state.profile.programStart || state.week.start;
  return Math.max(1, Math.floor(daysBetween(start, state.week.start) / 7) + 1);
}

/* V5.2 (N2-09) : ton maintien = la dépense mesurée par le coach (profile.tdeeLive, recopiée par l'app dès que le
 * calibrage atteint 50 %), sinon ta maintenance du profil ; plus l'écart du type de journée. Arrondi à 50 kcal. */
function maintienRef(pf) { return pf.tdeeLive > 0 ? pf.tdeeLive : (pf.maintenanceKcal || 2100); }
/* V5.3 (V52-07) : la dépense MESURÉE inclut déjà ta semaine type (séances, marches). On garde l'écart entre les jours
 * (plus de glucides les jours actifs) mais centré sur ta semaine : la moyenne de la semaine = ta dépense mesurée.
 * Avant, on ajoutait +100 (muscu) / +300 (marche) par-dessus : ≈ +86 kcal par jour de trop avec 3 séances et 1 marche. */
function maintMeanDelta(weekTypes) {
  const ts = weekTypes && Object.keys(weekTypes).length ? Object.keys(weekTypes).map(k => weekTypes[k]) : ['repos', 'muscu', 'repos', 'muscu', 'repos', 'muscu', 'marche'];
  return ts.reduce((s, t) => s + (MAINT_DELTA[t === 'marche2' ? 'marche' : t] || 0), 0) / ts.length;
}
function maintienKcal(pf, type, weekTypes) {
  const centre = pf.tdeeLive > 0 ? maintMeanDelta(weekTypes) : 0;
  return Math.round((maintienRef(pf) + (MAINT_DELTA[type === 'marche2' ? 'marche' : type] || 0) - centre) / 50) * 50;
}
/* V5.2 (N3-13) : cibles calculées à partir d'une dépense (kcal/jour) et du rythme visé (% du poids par semaine).
 * Renvoie les cibles de BASE à enregistrer dans profile.customKcal (avant le décalage de phase). */
function targetsFromTdee(pf, tdee, weightKg) {
  const w = weightKg || pf.weightKg || 60;
  const deficit = (pf.ratePct || 0.6) / 100 * w * 7700 / 7;
  const fl = Math.max(KCAL_FLOOR, pf.kcalFloor || 0);
  const avgK = Math.round((tdee - deficit) / 25) * 25;
  const comp = pf.phase === 2 ? -PHASE2_DELTA : 0; // la Phase 2 retire 100 kcal par-dessus : on la compense pour viser juste
  return { repos: Math.max(fl, avgK - 100) + comp, muscu: Math.max(fl, avgK) + comp, marche: Math.max(fl, avgK + 250) + comp, deficit: Math.round(deficit), from: Math.round(tdee) };
}

function dayTargets(state, dayType) {
  const pf = state.profile;
  const phase = pf.phase === 2 ? 2 : 1;
  const type = PHASE_KCAL[1][dayType] ? dayType : 'repos';
  const maintien = pf.mode === 'maintien';
  const reverse = pf.mode === 'reverse';
  const custom = pf.customKcal && pf.customKcal[type] > 0 ? pf.customKcal[type] : null; // assistant de démarrage ou recalcul depuis la dépense
  const phaseDelta = phase === 2 ? PHASE2_DELTA : 0;
  const wt = state.week && state.week.dayTypes;
  let base = maintien ? maintienKcal(pf, type, wt) : (custom || PHASE_KCAL[1][type]) + phaseDelta;
  let adj = maintien ? 0 : (pf.kcalAdjust || 0);
  let revWeek = 0, revDone = false;
  if (reverse) {
    // Sortie de sèche : +100 kcal par semaine (glucides) jusqu'au maintien
    const start = pf.reverseStart || state.week.start;
    revWeek = Math.max(1, Math.floor(daysBetween(start, state.week.start) / 7) + 1);
    const maint = maintienKcal(pf, type, wt); // V5.2 (N2-09) : jusqu'à la dépense mesurée, pas la maintenance du profil
    const from = base + adj;
    base = Math.min(maint, from + 100 * revWeek); adj = 0;
    revDone = base >= maint;
  }
  const floor = Math.max(KCAL_FLOOR, pf.kcalFloor || 0); // V5.0 : plancher réglable (jamais sous 1 500)
  const kcal = Math.max(floor, base + adj);
  const p = Math.round(pf.protG || 128);
  const f = Math.round(pf.fatG || 48);
  const c = Math.max(60, Math.round((kcal - 4 * p - 9 * f) / 4)); // ajustements = glucides uniquement
  return { kcal, p, c, f, phase, maintien, reverse, revWeek, revDone, base, adj, floored: base + adj < floor, week: weekNumber(state), custom: !!custom, phaseDelta: maintien ? 0 : phaseDelta };
}

/* ---------- Résolution des portions ---------- */
function macrosOf(pr, g) {
  const k = g / 100;
  return { kcal: pr.m[0] * k, p: pr.m[1] * k, c: pr.m[2] * k, f: pr.m[3] * k };
}
function addM(a, b) { return { kcal: a.kcal + b.kcal, p: a.p + b.p, c: a.c + b.c, f: a.f + b.f }; }
const ZERO = { kcal: 0, p: 0, c: 0, f: 0 };

function substitutionFactor(orig, alt) {
  const idx = orig.key === 'p' ? 1 : orig.key === 'c' ? 2 : -1;
  if (idx < 0) return 1;
  if (!alt.m[idx]) return 1;
  return orig.m[idx] / alt.m[idx];
}

/* Applique les remplacements (ruptures) de la semaine à une liste d'ingrédients */
let EFF_SUBS = null; // remplacements effectifs (auto + utilisateur), calculés par buildWeek
function effSubs(state) { return EFF_SUBS || Object.assign({}, PREF_SUBS, (state.week && state.week.subs) || {}); } // V5.4 : + équivalents de « Mes aliments »

let SKIP_LOCK = false; // V4.3 : calcul « avant remplacement » pour les remplacements ciblés
function applySubs(items, state) {
  const subs = effSubs(state);
  const out = [];
  items.forEach(it => {
    const s = subs[it.id];
    if (!s || (SKIP_LOCK && s.lock)) { out.push(Object.assign({}, it)); return; }
    if (s.id === null) {
      if (it.role === 'P' || it.role === 'C') out.push(Object.assign({}, it));
      return; // ingrédient retiré
    }
    const orig = getProduct(it.id, state); const alt = getProduct(s.id, state);
    if (!alt) { out.push(Object.assign({}, it)); return; }
    const f = substitutionFactor(orig, alt);
    const n = Object.assign({}, it, { id: s.id, replaced: it.id });
    if (n.g != null) n.g = it.g * f;
    if (n.min != null) n.min = it.min * f;
    if (n.max != null) n.max = it.max * f;
    out.push(n);
  });
  return out;
}

function roundStep(pr, g, role) {
  if (pr.unit && (role === 'P' || role === 'C')) {
    const step = pr.g === 'fruit' ? pr.unit / 2 : pr.unit; // fruits : par demi-fruit
    return Math.max(1, Math.round(g / step)) * step;
  }
  if (g < 20) return Math.max(0, Math.round(g));
  return Math.round(g / 5) * 5;
}

function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

/* V4.3 : remplacement ciblé (rupture en magasin) — seul l'aliment remplacé change :
 * les autres ingrédients gardent exactement leur grammage, le remplaçant garde les mêmes protéines
 * (ou glucides pour un féculent, calories sinon). */
function lockFactor(orig, alt, role) {
  const idx = role === 'P' || orig.key === 'p' ? 1 : role === 'C' || orig.key === 'c' ? 2 : 0;
  if (!alt.m[idx] || !orig.m[idx]) return (orig.m[0] || 1) / (alt.m[0] || 1);
  return orig.m[idx] / alt.m[idx];
}
function solveMeal(tpl, target, state, forced) {
  const subsNow = effSubs(state);
  if (!SKIP_LOCK && tpl.items.some(i => subsNow[i.id] && subsNow[i.id].lock && subsNow[i.id].id)) {
    SKIP_LOCK = true; let base;
    try { base = solveMeal(tpl, target, state, forced); } finally { SKIP_LOCK = false; }
    let tot = ZERO;
    const items = base.items.map(it => {
      const sb = !it.replaced && subsNow[it.id];
      if (it.role === 'S' || !sb || !sb.lock || !sb.id || it.forced) { if (it.mac) tot = addM(tot, it.mac); return it; }
      const alt = getProduct(sb.id, state); if (!alt) { if (it.mac) tot = addM(tot, it.mac); return it; }
      const g = roundStep(alt, it.g * lockFactor(it.pr, alt, it.role), it.role === 'P' || it.role === 'C' ? it.role : 'X');
      const n = Object.assign({}, it, { id: sb.id, pr: alt, replaced: it.id, lockSub: true, g, origG: it.g });
      n.mac = macrosOf(alt, g); tot = addM(tot, n.mac); return n;
    });
    return { tpl, items, mac: tot, planMac: base.mac, estimated: base.estimated || items.some(i => i.lockSub && i.pr.ms === 'e') };
  }
  let items = applySubs(tpl.items, state).map(it => Object.assign(it, { pr: getProduct(it.id, state) }));
  // V5.4 : viande rouge ≤ 300 g par semaine → au plus 150 g par portion (souper + dîner du lendemain = 1 plat de bœuf)
  items.forEach(it => { if (it.role === 'P' && it.pr && it.pr.g === 'boeuf' && it.max > 150) { it.max = 150; if (it.g > 150) it.g = 150; if (it.min > 150) it.min = 150; } });
  // « Finir mes restes » : un reste du même groupe remplace l'ingrédient prévu, à la quantité imposée
  if (forced) {
    Object.keys(forced).forEach(fid => {
      const fp = getProduct(fid, state); if (!fp) return;
      let it = items.find(i => i.id === fid && i.role !== 'S');
      if (!it) it = items.find(i => i.role !== 'S' && i.pr.g === fp.g);
      if (!it) return;
      if (it.id !== fid) { it.replaced = it.replaced || it.id; it.id = fid; it.pr = fp; }
      it.g = forced[fid]; it.forced = true;
    });
  }
  const fs = target.fatScale || 1; // ajustement des matières grasses (huile, beurre de cacahuète…) pour viser les lipides du jour
  items.forEach(it => { if (it.role === 'F') it.g = it.g * fs; });
  const P = items.find(i => i.role === 'P');
  const C = items.find(i => i.role === 'C');
  let fixed = ZERO;
  items.forEach(it => { if (it.role !== 'P' && it.role !== 'C' && it.role !== 'S') { fixed = addM(fixed, macrosOf(it.pr, it.g)); } });
  const Pt = target.p - fixed.p;
  const Ct = target.c - fixed.c;
  let pg = P ? P.g : 0, cg = C ? C.g : 0;
  if (P && P.forced && C && !C.forced) {
    cg = C.pr.m[2] > 0 ? roundStep(C.pr, clamp((Ct - P.pr.m[2] / 100 * pg) / (C.pr.m[2] / 100), C.min || 0, C.max || 1e9), 'C') : C.g;
  } else if (C && C.forced && P && !P.forced) {
    pg = roundStep(P.pr, clamp((Pt - C.pr.m[1] / 100 * cg) / (P.pr.m[1] / 100), P.min || 0, P.max || 1e9), 'P');
  } else if ((P && P.forced) || (C && C.forced)) {
    /* tout est imposé */
  } else if (P && C) {
    const pp = P.pr.m[1] / 100, pc = P.pr.m[2] / 100, cp = C.pr.m[1] / 100, cc = C.pr.m[2] / 100;
    const det = pp * cc - cp * pc;
    if (Math.abs(det) > 1e-6) { pg = (Pt * cc - cp * Ct) / det; }
    else { pg = Pt / pp; }
    pg = roundStep(P.pr, clamp(pg, P.min, P.max), 'P');
    cg = cc > 0 ? (Ct - pc * pg) / cc : C.g;
    cg = roundStep(C.pr, clamp(cg, C.min, C.max), 'C');
    if (C.min === 0 && cg < 15) cg = 0; // féculent facultatif : on ne garde pas 5 g
  } else if (P) {
    pg = roundStep(P.pr, clamp(Pt / (P.pr.m[1] / 100), P.min, P.max), 'P');
  } else if (C) {
    cg = roundStep(C.pr, clamp(Ct / (C.pr.m[2] / 100), C.min, C.max), 'C');
  }
  if (P) P.g = pg;
  if (C) C.g = cg;
  let tot = ZERO;
  items.forEach(it => {
    if (it.role === 'S') return;
    it.g = it.role === 'P' || it.role === 'C' || it.forced ? it.g : roundFixed(it.pr, it.g);
    it.mac = macrosOf(it.pr, it.g);
    tot = addM(tot, it.mac);
  });
  // V5.5 (V54-01) : 20 g de lipides au plus par repas ; la protéine perdue est rendue en protéine maigre
  const cap = target.fatCap != null ? target.fatCap : MEAL_FAT_MAX;
  if (tot.f > cap + 0.001) { const r = capMealFat(items, cap, tpl, state); items = r.items; tot = r.tot; }
  const kept = items.filter(it => it.role === 'S' || it.g > 0); // ex. couscous facultatif à 0 g
  const estimated = kept.some(it => it.role !== 'S' && it.pr.ms === 'e');
  return { tpl, items: kept, mac: tot, estimated };
}
/* =====================================================================
 * V5.5 (V54-01) — LIPIDES : 20 g au plus par repas, 51 g au plus par jour (cible 48 g + 3 g de tolérance)
 * Ordre : 1) moins de matière grasse ajoutée (huile, beurre de cacahuète) ; 2) moins de la protéine grasse
 * (maquereau, sardines, cuisse de poulet…) ; 3) moins d'œufs. La protéine perdue est complétée par une protéine
 * maigre : skyr ou fromage blanc sans lactose (en dessert / à côté), sinon blanc de poulet — jamais par un poisson gras.
 * ===================================================================== */
const MEAL_FAT_MAX = 20, DAY_FAT_TOL = 3;
const LEAN_IDS = { pdj: ['fb-sl', 'skyr-sl', 'poulet-filet'], other: ['skyr-sl', 'fb-sl', 'poulet-filet'] };
function capMealFat(items, cap, tpl, state) {
  const sum = () => items.reduce((t, it) => it.role === 'S' || !it.mac ? t : addM(t, it.mac), ZERO);
  const set = (it, g) => { it.g = Math.max(0, g); it.mac = macrosOf(it.pr, it.g); it.fatCut = true; };
  const dens = it => it.pr && it.pr.m ? it.pr.m[3] / 100 : 0;
  let tot = sum(); const p0 = tot.p;
  let lim = cap; const excess = () => tot.f - lim;
  // 1) matières grasses ajoutées
  items.filter(it => it.role === 'F' && !it.forced && it.g > 0 && dens(it) > 0).sort((a, b) => b.mac.f - a.mac.f).forEach(it => {
    if (excess() <= 0.001) return;
    const keep = /^huile|^beurre/.test(it.id) ? Math.min(it.g, 1) : 0; // 1 g pour graisser le poêlon
    const g = Math.max(keep, Math.floor((it.mac.f - excess()) / dens(it)));
    set(it, g); tot = sum();
  });
  // 2) protéine grasse, puis 3) œufs et autres extras gras
  const steps = [items.filter(it => it.role === 'P' && !it.forced && dens(it) > 0.02),
    items.filter(it => (it.role === 'X' || it.role === 'C') && !it.forced && dens(it) > 0.05).sort((a, b) => b.mac.f - a.mac.f)];
  lim = cap - 0.6; // marge pour le complément maigre (skyr : 0,2 g de lipides / 100 g)
  steps.forEach(list => list.forEach(it => {
    if (tot.f - cap <= 0.001) return;
    const unit = it.pr.g === 'oeufs' ? (it.pr.unit || 50) : 5;
    let g = Math.floor((it.mac.f - excess()) / dens(it) / unit) * unit;
    if (it.role === 'P') g = Math.max(g, 30);
    set(it, g); tot = sum();
  }));
  // protéine perdue → protéine maigre
  const lost = p0 - tot.p;
  if (lost > 1.5) {
    const ids = (tpl && tpl.kind === 'pdj' ? LEAN_IDS.pdj : LEAN_IDS.other).filter(id => CAT_INDEX[id] && isAllowedId(id));
    const id = ids[0];
    if (id) {
      const pr = getProduct(id, state); const pd = (pr.m[1] || 1) / 100;
      const g = Math.min(250, Math.max(50, Math.ceil(lost / pd / 10) * 10));
      const ex = items.find(it => it.id === id && it.role !== 'S');
      if (ex) set(ex, ex.g + g);
      else items.push({ id, role: 'X', g, pr, mac: macrosOf(pr, g), lean: true, label: pr.g === 'volaille' ? 'en plus, pour les protéines' : 'en dessert, pour les protéines' });
      tot = sum();
    }
  }
  return { items, tot };
}
function roundFixed(pr, g) { return g < 20 ? Math.round(g) : Math.round(g / 5) * 5; }

/* ---------- Choix des soupers de la semaine ---------- */
/* V5.7 (ST-03) : la durée de conservation vient de la table de conservation (js/shelf.js), qui remplace SHELF_ID et SHELF_G :
   produit fermé, à son lieu habituel (placard, frigo, congélateur). */
function shelfDays(pr) { return pr ? shelfLife(pr) : 365; }
/* Repas faisable sans courses (souper du dimanche soir) : uniquement des aliments qui se gardent ≥ 2 semaines */
function stockDinner(tpl) { return !!tpl && tpl.items.every(i => !CAT_INDEX[i.id] || shelfDays(CAT_INDEX[i.id]) >= 14); }
function freshProtein(tpl) {
  const P = tpl.items.find(i => i.role === 'P');
  const X = tpl.items.filter(i => i.role === 'X');
  const ids = [P && P.id].concat(X.map(x => x.id)).filter(Boolean);
  return ids.some(id => CAT_INDEX[id] && CAT_INDEX[id].cold);
}

/* =====================================================================
 * V5.3 (R-01) — ROTATION DES SOUPERS (remplace le cycle fixe MONTH_CYCLE)
 * Chaque semaine (dimanche soir → jeudi soir), 5 soupers :
 *   1 volaille · 1 volaille OU bœuf 5 % · 1 poisson blanc · 1 poisson gras OU crevettes · 1 végétarien
 *   (légumineuses, tofu, tempeh ou œufs) ; au plus 1 plat avec du riz ; au moins 2 plats express (⚡) ;
 *   pas deux fois le même plat en moins de 4 semaines.
 * Et toujours les règles pratiques : dimanche 100 % placard/congélateur (retour au kot), viande ou poisson
 * frais seulement les jours qui suivent une course (lundi, mardi, + jeudi si la 2e course du jeudi est active),
 * jamais le même type de protéine ni le même féculent deux soirs de suite.
 * ===================================================================== */
const ROT_SLOTS = { V: 'volaille', VB: 'volaille ou bœuf', PB: 'poisson blanc', PG: 'poisson gras ou crevettes', VG: 'végétarien' };
const ROT_REPEAT_WEEKS = 4;
function rotCat(t) {
  if (t.prot === 'volaille') return 'V';
  if (t.prot === 'boeuf') return 'B';
  if (t.prot === 'poisson-blanc') return 'PB';
  if (t.prot === 'poisson-gras' || t.prot === 'crustace') return 'PG';
  return 'VG'; // legumineuse, tofu, tempeh, oeufs
}
function dinnerAllowed(t) { return dishActive(t); } // V5.4 : tes aliments (avec équivalents) et tes plats (pause, décoché)
function dinnerTpls(seq) { return (seq || []).map(id => DINNERS.find(d => d.id === id)); }
/* Règles pratiques (courses, frigo, digestion, riz) — opts.thuFresh : viande/poisson frais permis le jeudi (2e course) */
function dinnersPractical(seq, opts) {
  opts = opts || {};
  const tpls = dinnerTpls(seq);
  if (tpls.length !== 5 || tpls.some(t => !t)) return false;
  if (tpls.some(t => !dishFoodStatus(t).ok)) return false; // V5.0 → V5.4 : un plat bloqué par un aliment décoché n'est jamais proposé
  if (tpls.filter(t => t.rice).length > 1) return false;                 // riz ≤ 2 repas / semaine (souper + reste)
  if (tpls.filter(t => t.carb === 'couscous-perle').length > 1) return false; // V5.4 (V53-01) : couscous perlé 1 souper + son reste, comme le riz
  for (let i = 1; i < tpls.length; i++) {
    if (tpls[i].prot === tpls[i - 1].prot && !opts.sameProtOk) return false;
    if (tpls[i].carb === tpls[i - 1].carb) return false;
  }
  // V4.2 — retour au kot le dimanche soir, courses le lundi : souper du dimanche 100 % placard / congélateur
  if (!stockDinner(tpls[0])) return false;
  // viande / poisson frais : lundi, mardi (course du lundi) et jeudi seulement si la 2e course du jeudi est active
  if (freshProtein(tpls[0]) || freshProtein(tpls[3])) return false;
  if (opts.thuFresh === false && freshProtein(tpls[4])) return false;
  return true;
}
/* Composition de la semaine (règle de rotation de l'audit) */
function dinnersComposition(seq) {
  const tpls = dinnerTpls(seq); if (tpls.some(t => !t)) return false;
  const cats = tpls.map(rotCat); const n = c => cats.filter(x => x === c).length;
  if (n('V') < 1 || n('V') + n('B') !== 2 || n('B') > 1) return false;
  if (n('PB') !== 1 || n('PG') !== 1 || n('VG') !== 1) return false;   // poisson gras au plus 1 fois (R-06)
  if (tpls.filter(t => t.express).length < 2) return false;             // au moins 2 express
  if (tpls.filter(t => t.carb === 'pdt').length > 2) return false;
  if (tpls.filter(t => t.carb === 'pates').length > 2) return false;
  if (new Set(seq).size !== 5) return false;
  return true;
}
function dinnersValid(seq, opts) { return dinnersPractical(seq, opts) && dinnersComposition(seq); }

const ROT_HIST_WEEKS = 8; // semaines gardées en mémoire (variété) ; seules les 3 dernières sont interdites
/* Recherche déterministe (même graine → même semaine). hist = soupers des semaines précédentes (la plus récente en dernier),
 * fixed = { position: id } (soupers verrouillés). Niveaux, du plus strict au plus souple :
 *  0 = toutes les règles, pas de répétition sur 4 semaines ; 1 = répétition interdite seulement avec la semaine d'avant ;
 *  2 = idem + deux volailles d'affilée permises (cas sans 2e course) ; 3 = règles pratiques seules (ancien tirage). */
function rotationSearch(seed, opts, level) {
  const r = rng(seed + level * 7717);
  const hist = (opts.hist || []).filter(Array.isArray);
  const ban = new Set([].concat.apply([], level === 0 ? hist.slice(-(ROT_REPEAT_WEEKS - 1)) : hist.slice(-1)));
  const fixed = opts.fixed || {};
  const comp = level < 3, prac = { thuFresh: opts.thuFresh, sameProtOk: level >= 2 };
  const pool = DINNERS.filter(d => dinnerAllowed(d) && !ban.has(d.id));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  // les plats jamais servis (ou servis il y a le plus longtemps) sont essayés en premier : plus de variété sur 2 mois
  const lastUse = {}; hist.forEach((w, k) => w.forEach(id => { lastUse[id] = k + 1; }));
  const prio = opts.prio || []; // V5.4 : plat d'essai d'un aliment recoché (petite quantité), proposé en premier
  pool.sort((a, b) => (prio.indexOf(a.id) < 0 ? 1 : 0) - (prio.indexOf(b.id) < 0 ? 1 : 0) || (lastUse[a.id] || 0) - (lastUse[b.id] || 0));
  // V5.7 (ST-30) : le stock départage. opts.urgent = { produit: dernier soir utile (0 = dimanche … 4 = jeudi) } :
  // à chaque soir, les soupers qui utilisent un produit à finir avant sa date sont essayés en premier. Les règles passent toujours avant.
  const urg = opts.urgent && Object.keys(opts.urgent).length ? opts.urgent : null;
  const dl = t => { let d = 99; if (urg) t.items.forEach(it => { if (urg[it.id] != null && urg[it.id] < d) d = urg[it.id]; }); return d; };
  const poolAt = urg ? [0, 1, 2, 3, 4].map(i => pool.filter(t => dl(t) >= i && dl(t) < 99).sort((a, b) => dl(a) - dl(b)).concat(pool.filter(t => !(dl(t) >= i && dl(t) < 99)))) : null;
  const CAP = { V: 2, B: 1, PB: 1, PG: 1, VG: 1 };
  const seq = [], cnt = { V: 0, B: 0, PB: 0, PG: 0, VG: 0 }; let nodes = 0;
  const ok = (t, i) => {
    if (seq.indexOf(t.id) >= 0) return false;
    if (i === 0 && !stockDinner(t)) return false;
    if ((i === 0 || i === 3 || (i === 4 && opts.thuFresh === false)) && freshProtein(t)) return false;
    if (i > 0) { const p = DINNERS.find(d => d.id === seq[i - 1]); if (p.carb === t.carb) return false; if (p.prot === t.prot && !prac.sameProtOk) return false; }
    const ts = dinnerTpls(seq).concat([t]);
    if (ts.filter(x => x.rice).length > 1 || ts.filter(x => x.carb === 'couscous-perle').length > 1) return false; // V5.4 (V53-01)
    if (comp) {
      const c = rotCat(t); if (cnt[c] + 1 > CAP[c]) return false;
      if (c === 'B' && cnt.V >= 2) return false; if (c === 'V' && cnt.B >= 1 && cnt.V >= 1) return false;
      if (ts.filter(x => x.carb === 'pdt').length > 2 || ts.filter(x => x.carb === 'pates').length > 2) return false;
      if (ts.filter(x => x.express).length + (4 - i) < 2) return false;
    }
    return true;
  };
  const dfs = i => {
    if (++nodes > 40000) return false;
    if (i === 5) return comp ? dinnersValid(seq, prac) : dinnersPractical(seq, prac);
    const cands = fixed[i] ? [DINNERS.find(d => d.id === fixed[i])].filter(Boolean) : (poolAt ? poolAt[i] : pool);
    for (const t of cands) {
      if (!fixed[i] && Object.keys(fixed).some(k => fixed[k] === t.id)) continue;
      if (!fixed[i] && !ok(t, i)) continue;
      if (fixed[i] && seq.indexOf(t.id) >= 0) continue;
      seq.push(t.id); const c = rotCat(t); cnt[c]++;
      if (dfs(i + 1)) return true;
      seq.pop(); cnt[c]--;
    }
    return false;
  };
  return dfs(0) ? seq.slice() : null;
}
function generateDinners(seed, opts) {
  opts = opts || {};
  // V5.4 : plat d'essai (aliment recoché) placé d'office dans la semaine, au premier soir où toutes les règles tiennent
  const prio = (opts.prio || []).filter(id => dishActive(DINNERS.find(d => d.id === id)));
  if (prio.length && !(opts.fixed && Object.keys(opts.fixed).length)) {
    for (let level = 0; level <= 2; level++) for (const id of prio) for (let i = 0; i < 5; i++) {
      const seq = rotationSearch(seed || 1, Object.assign({}, opts, { fixed: { [i]: id } }), level);
      if (seq) return seq;
    }
  }
  for (let level = 0; level <= 3; level++) {
    const seq = rotationSearch(seed || 1, opts, level);
    if (seq) return seq;
  }
  if (opts.fixed && Object.keys(opts.fixed).length) return null; // soupers verrouillés incompatibles
  return ['sardines-pdt', 'curry-poulet', 'pates-poulet', 'dahl', 'colin-tomate'];
}

/* ---------- Construction de la semaine ---------- */
function dayConfig(state, key) {
  const t = (state.week.dayTypes && state.week.dayTypes[key]) || 'repos';
  const km = (state.week.walkKm && state.week.walkKm[key]) || 17;
  return { type: t, km };
}

function slotsFor(key) {
  if (key === 'dim') return ['din'];
  if (key === 'ven') return ['pdj', 'dej'];
  return ['pdj', 'dej', 'col', 'din'];
}

/* V5.4 : rotation des déjeuners et collations limitée à tes plats actifs (★ favoris 2 fois dans le tour) */
function slotRotation(list) {
  const act = list.filter(dishActive); const base = act.length ? act : list;
  const out = []; base.forEach(b => { out.push(b); }); base.forEach(b => { if (DISH_FAV.has(b.id)) out.push(b); });
  return out;
}
function templateFor(state, key, slot, dinners, wk) {
  const idx = DAY_KEYS.indexOf(key);
  const ov = state.week && state.week.mealOv && state.week.mealOv[key + '-' + slot]; // V5.4 : plat choisi dans « Ma semaine »
  if (ov && (slot === 'pdj' || slot === 'col')) { const t = (slot === 'pdj' ? BREAKFASTS : SNACKS).find(b => b.id === ov); if (t) return t; }
  const up = URG_PICK[key + '-' + slot]; // V5.7 (ST-30) : produit à finir
  if (up && (slot === 'pdj' || slot === 'col')) { const t = (slot === 'pdj' ? BREAKFASTS : SNACKS).find(b => b.id === up); if (t) return t; }
  const bp = state.week && state.week.budPick && state.week.budPick[key + '-' + slot]; // V5.8 (BU-05) : déjeuner / collation moins chers pour tenir le budget
  if (bp && (slot === 'pdj' || slot === 'col')) { const t = (slot === 'pdj' ? BREAKFASTS : SNACKS).find(b => b.id === bp); if (t && dishActive(t)) return t; }
  if (slot === 'din') return DINNERS.find(d => d.id === dinners[idx]);
  if (slot === 'dej') return DINNERS.find(d => d.id === dinners[idx - 1]);
  if (slot === 'pdj') {
    // V4.5 : déjeuner reporté → le jour suivant reprend le déjeuner du jour d'avant
    const src = (state.week && state.week.pdjFrom && state.week.pdjFrom[key]) || key; // clé d'origine (non décalée)
    if (src === 'lun') { const pl = BREAKFASTS.find(b => b.id === 'pdj-placard'); if (dishActive(pl)) return pl; const alt = BREAKFASTS.filter(b => b.stockOnly && dishActive(b))[0]; return alt || pl; } // pas encore fait les courses
    const rot = slotRotation(BREAKFASTS.filter(b => !b.stockOnly)); return rot[(DAY_KEYS.indexOf(src) - 1 + wk) % rot.length];
  }
  if (slot === 'col') {
    const cfg = dayConfig(state, key);
    const ban = SNACKS.find(s => s.id === 'ff-banane');
    if (cfg.type !== 'repos' && dishActive(ban)) return ban; // avant la séance : banane, vite digérée
    const rest = slotRotation(SNACKS.filter(s => s.for === 'repos')); // V5.1 : rotation des collations des jours de repos
    return rest[(DAY_KEYS.indexOf(key) + wk) % rest.length];
  }
  return null;
}

function scaleForce(f, k) { const o = {}; Object.keys(f).forEach(id => { o[id] = Math.round(f[id] * k / 5) * 5; }); return o; }

function buildDay(state, key, dinners) {
  const idx = DAY_KEYS.indexOf(key);
  const date = addDays(state.week.start, idx);
  const cfg = dayConfig(state, key);
  const tg = dayTargets(state, cfg.type);
  const split = SPLITS[cfg.type] || SPLITS.repos;
  const wk = tg.week;
  const slots = slotsFor(key);
  const shareSum = slots.reduce((s, sl) => s + split[sl], 0);
  const kcalGoal0 = tg.kcal * shareSum;
  let cTarget = tg.c;
  let fatScale = 1;
  // Restes à finir (souper du jour + dîner du lendemain) et extras hors plan (on retire des glucides aux repas pas encore mangés)
  const force = (state.week && state.week.force) || {};
  const prevKey = DAY_KEYS[idx - 1];
  const forcedFor = slot => {
    if (slot === 'din' && force[key]) return scaleForce(force[key], 0.48);
    if (slot === 'dej' && prevKey && force[prevKey]) return scaleForce(force[prevKey], 0.52);
    return null;
  };
  const rec = (state.days && state.days[date]) || {};
  const eaten = rec.eaten || {};
  const trim = Math.max(0, rec.trim || 0);
  const cTrim = {};
  if (trim) {
    const open = slots.filter(sl => !eaten[sl]);
    const w = open.reduce((s, sl) => s + split[sl], 0) || 1;
    open.forEach(sl => { cTrim[sl] = -(trim / 4) * split[sl] / w; });
  }
  const kcalGoal = kcalGoal0 - trim;
  const fatGoal = tg.f * shareSum;
  const pTarget = {}; slots.forEach(sl => { pTarget[sl] = tg.p * split[sl]; });
  const pGoal = tg.p * shareSum;
  let meals = [];
  const fatCapOf = {}; // V5.5 (V54-01) : plafond de lipides par repas, abaissé si la journée dépasse 48 + 3 g
  // Protéines visées repas par repas ; si un repas plafonne (ex. œufs limités pour la digestion),
  // le manque est reporté sur les autres repas. Les glucides sont recalés sur les calories RÉELLES
  // (les kcal des étiquettes ne suivent pas exactement 4/4/9 à cause des fibres).
  for (let pass = 0; pass < 10; pass++) { // V5.4 : 10 passes (au lieu de 7) pour boucler protéines + calories
    meals = slots.map(slot => {
      const tpl = withAddons(templateFor(state, key, slot, dinners, wk), slot, key, state);
      const share = split[slot];
      const res = solveMeal(tpl, { p: pTarget[slot], c: cTarget * share + (cTrim[slot] || 0), fatScale, fatCap: fatCapOf[slot] }, state, forcedFor(slot));
      return Object.assign(res, { slot, share });
    });
    const pNow = meals.reduce((s, m) => s + (m.planMac || m.mac).p, 0); // V4.3 : un remplacement ciblé ne déplace pas les autres repas
    const pGap = pGoal - pNow;
    if (pGap > 1.5 || pGap < -3) { // V5.4 : on vise au plus 1,5 g SOUS la cible (jamais une journée à 124 g pour 128 g visés)
      const open = meals.filter(m => { const P = m.items.find(i => i.role === 'P'); return P && (pGap > 0 ? P.g < P.max - 1 : P.g > P.min + 1); });
      const w = open.reduce((s, m) => s + m.share, 0);
      open.forEach(m => { pTarget[m.slot] += pGap * m.share / w; });
    }
    const fatNow = meals.reduce((s, m) => s + (m.planMac || m.mac).f, 0);
    const fFat = meals.reduce((s, m) => s + m.items.filter(i => i.role === 'F').reduce((a, i) => a + i.mac.f, 0), 0);
    let fatOk = true;
    if ((fatNow < fatGoal - 3 || fatNow > fatGoal + DAY_FAT_TOL) && fFat > 0) { // V5.5 : +3 g au plus (51 g pour 48 g)
      const wanted = Math.max(0, fFat + (fatGoal - fatNow));
      const ns = Math.min(2.5, Math.max(0.5, fatScale * wanted / fFat));
      if (Math.abs(ns - fatScale) > 0.03) { fatScale = ns; fatOk = false; }
    }
    if (fatOk && fatNow > fatGoal + DAY_FAT_TOL) { // V5.5 : plus d'huile à enlever → le repas le plus gras descend sous 20 g
      const open = meals.filter(m => !eaten[m.slot] && !forcedFor(m.slot) && m.mac.f > 8).sort((a, b) => b.mac.f - a.mac.f);
      if (open.length) { const m = open[0]; fatCapOf[m.slot] = Math.max(8, Math.min(fatCapOf[m.slot] || MEAL_FAT_MAX, m.mac.f - (fatNow - fatGoal - DAY_FAT_TOL) - 0.3)); fatOk = false; }
    }
    const kcalNow = meals.reduce((s, m) => s + (m.planMac || m.mac).kcal, 0);
    const gap = kcalGoal - kcalNow;
    if (Math.abs(gap) < 25 && pGap <= 1.5 && pGap >= -3 && fatOk) break;
    cTarget = Math.max(60, cTarget + gap / (4 * shareSum));
  }
  // V5.4 : plancher de protéines. Si la journée reste à plus de 1,5 g sous la cible (œufs ou lentilles déjà au maximum,
  // par exemple), on monte la protéine du repas qui a encore de la marge : une journée ne passe plus sous 125 g pour 128 g visés.
  for (let k = 0; k < 4; k++) {
    const pNow = meals.reduce((s, m) => s + (m.planMac || m.mac).p, 0); const gapP = pGoal - pNow;
    if (gapP <= 1.5) break;
    const room = m => { const P = m.items.find(i => i.role === 'P'); return P && !forcedFor(m.slot) && !eaten[m.slot] ? (P.max - P.g) * (P.pr.m[1] || 0) / 100 : 0; };
    const cand = meals.filter(m => room(m) > 1).sort((a, b) => room(b) - room(a));
    if (!cand.length) break;
    const m = cand[0]; const i = meals.indexOf(m);
    pTarget[m.slot] += Math.min(gapP + 1, room(m));
    const tpl = withAddons(templateFor(state, key, m.slot, dinners, wk), m.slot, key, state);
    meals[i] = Object.assign(solveMeal(tpl, { p: pTarget[m.slot], c: cTarget * m.share + (cTrim[m.slot] || 0), fatScale, fatCap: fatCapOf[m.slot] }, state, forcedFor(m.slot)), { slot: m.slot, share: m.share });
  }
  // V5.4 : dernier recours, si toutes les protéines sont déjà au maximum de leur recette (ex. pois chiches décochés) :
  // jusqu'à +15 % au-dessus de ce maximum sur le repas le plus riche en protéines. Une journée ne passe jamais sous 125 g.
  const stretched = {};
  const stretchTpl = t => Object.assign({}, t, { items: t.items.map(it => it.role === 'P' && it.max ? Object.assign({}, it, { max: Math.round(it.max * 1.15) }) : it) });
  for (let k = 0; k < 3; k++) {
    const pNow = meals.reduce((s, m) => s + (m.planMac || m.mac).p, 0); const gapP = pGoal - pNow;
    if (gapP <= 1.5) break;
    const room = m => { const P = m.items.find(i => i.role === 'P'); if (!P || forcedFor(m.slot) || eaten[m.slot]) return 0; const mx = stretched[m.slot] ? P.max : P.max * 1.15; return (mx - P.g) * (P.pr.m[1] || 0) / 100; };
    const cand = meals.filter(m => room(m) > 0.5).sort((a, b) => room(b) - room(a));
    if (!cand.length) break;
    const m = cand[0]; const i = meals.indexOf(m);
    pTarget[m.slot] += Math.min(gapP + 1, room(m)); stretched[m.slot] = true;
    const tpl = stretchTpl(withAddons(templateFor(state, key, m.slot, dinners, wk), m.slot, key, state));
    meals[i] = Object.assign(solveMeal(tpl, { p: pTarget[m.slot], c: cTarget * m.share + (cTrim[m.slot] || 0), fatScale, fatCap: fatCapOf[m.slot] }, state, forcedFor(m.slot)), { slot: m.slot, share: m.share, stretched: true });
  }
  let tot = ZERO; meals.forEach(m => { tot = addM(tot, m.mac); });
  const scaled = { kcal: tg.kcal * shareSum, p: tg.p * shareSum, c: tg.c * shareSum, f: tg.f * shareSum };
  return { key, idx, date, type: cfg.type, km: cfg.km, targets: tg, slotTargets: scaled, partial: shareSum < 0.99, meals, mac: tot };
}

/* Choix automatique du format / de la marque la moins chère à valeurs nutritionnelles équivalentes */
function sameNutrition(a, b) {
  // même produit de base (autre format ou autre marque) ET valeurs nutritionnelles quasi identiques
  return !!a.b && a.b === b.b && Math.abs(a.m[0] - b.m[0]) <= 15 && Math.abs(a.m[1] - b.m[1]) <= 1 && Math.abs(a.m[2] - b.m[2]) <= 3 && Math.abs(a.m[3] - b.m[3]) <= 1.5;
}
function aggregateNeeds(days) {
  const need = {};
  days.forEach(d => d.meals.forEach(m => m.items.forEach(it => {
    if (it.role === 'S') return;
    need[it.id] = (need[it.id] || 0) + (it.g || 0) / (it.pr.ed || 1);
  })));
  return need;
}
function computeAutoSubs(need, state) {
  const user = userSubs(state);
  const auto = {};
  if (state.profile.autoCheapest === false) return auto;
  const userTargets = new Set(Object.values(user).map(s => s && s.id).filter(Boolean));
  Object.keys(need).forEach(id => {
    if (userTargets.has(id)) return; // déjà choisi par l'utilisateur
    const base = getProduct(id, state);
    const g = need[id]; if (g <= 0) return;
    const costOf = pr => Math.max(1, Math.ceil(g / pr.pk - 0.03)) * pr.pr * (1 - superPlusRate(pr, state)) * qualityPenalty(pr);
    let best = null; let bestCost = costOf(base) * 0.97;
    CATALOGUE.forEach(c => {
      if (c.id === id) return;
      if (!isAllowed(c) || c.user) return;
      const alt = getProduct(c.id, state);
      if (alt.st === 'e' || !sameNutrition(base, alt)) return;
      const cost = costOf(alt);
      if (cost < bestCost) { best = c.id; bestCost = cost; }
    });
    if (best) auto[id] = { id: best, auto: true };
  });
  return auto;
}

/* V5.7 (ST-30) : produits à finir (state.stockUrgent = { produit: date limite }) → un déjeuner ou une collation de la rotation
   qui les utilise, au premier jour où les règles le permettent, avant la date. Rien ne change s'il n'y a rien à finir. */
let URG_PICK = {};
function urgentPicks(state) {
  const out = {}; const U = state.stockUrgent || {}; const ids = Object.keys(U).sort((a, b) => (U[a] < U[b] ? -1 : 1));
  if (!ids.length || !state.week || !state.week.start) return out;
  URG_PICK = {};
  ids.forEach(id => {
    for (let idx = 1; idx < DAY_KEYS.length; idx++) {
      const key = DAY_KEYS[idx], date = addDays(state.week.start, idx);
      if (date > U[id]) break;
      if (state.today && date < state.today) continue;
      let done = false;
      for (const slot of ['pdj', 'col']) {
        if (slotsFor(key).indexOf(slot) < 0 || out[key + '-' + slot] || (state.week.mealOv && state.week.mealOv[key + '-' + slot])) continue;
        if (slot === 'pdj' && key === 'lun') continue; // lundi matin : pas encore fait les courses
        const t0 = templateFor(state, key, slot, state.week.dinners || [], weekNumber(state));
        if (t0 && t0.items.some(it => it.id === id)) { done = true; break; }
        const cfg = dayConfig(state, key);
        const pool = slot === 'pdj' ? slotRotation(BREAKFASTS.filter(b => !b.stockOnly)) : (cfg.type !== 'repos' ? [] : slotRotation(SNACKS.filter(x => x.for === 'repos')));
        const c = pool.find(t => dishActive(t) && t.items.some(it => it.id === id));
        if (c) { out[key + '-' + slot] = c.id; done = true; break; }
      }
      if (done) break;
    }
  });
  return out;
}
function buildWeek(state) {
  const dinners = state.week.dinners;
  URG_PICK = {}; URG_PICK = urgentPicks(state);
  EFF_SUBS = Object.assign({}, PREF_SUBS, userSubs(state)); // V5.4 : équivalents automatiques des aliments décochés
  let days = DAY_KEYS.map(k => buildDay(state, k, dinners));
  const auto = computeAutoSubs(aggregateNeeds(days), state);
  if (Object.keys(auto).length) {
    EFF_SUBS = Object.assign({}, PREF_SUBS, auto, userSubs(state));
    days = DAY_KEYS.map(k => buildDay(state, k, dinners));
  }
  // quantités à cuisiner le soir = portion du soir + portion du lendemain midi
  days.forEach((d, i) => {
    const din = d.meals.find(m => m.slot === 'din');
    if (!din) return;
    const next = days[i + 1] && days[i + 1].meals.find(m => m.slot === 'dej');
    din.cookTotals = {};
    din.items.forEach(it => { din.cookTotals[it.id] = it.g || 0; });
    if (next) next.items.forEach(it => { din.cookTotals[it.id] = (din.cookTotals[it.id] || 0) + (it.g || 0); });
    din.nextLunch = next ? { day: days[i + 1].key, items: next.items } : null;
  });
  return { days, dinners, week: weekNumber(state), autoSubs: auto };
}

/* ---------- SuperPlus ---------- */
function superPlusRate(pr, state) {
  const f = state.profile.superplus;
  const ab = pr.ns === 'A' || pr.ns === 'B';
  if (f === 'gratuite') return ((pr.sp === 'fl' && ab) || pr.sp === 'pb') ? 0.10 : 0;
  if (f === 'familles') return (ab || pr.sp === 'pb') ? 0.10 : 0;
  return 0;
}

/* ---------- Liste de courses ---------- */
function shoppingList(state, plan) {
  plan = plan || buildWeek(state);
  const need = {}; const usedIn = {}; const firstDay = {};
  plan.days.forEach(d => d.meals.forEach(m => m.items.forEach(it => {
    if (it.role === 'S' && it.opt) return;
    const dr = state.days && state.days[d.date];
    if (dr && ((dr.eaten && dr.eaten[m.slot]) || (dr.postponed && dr.postponed[m.slot]) || (dr.missed && dr.missed[m.slot]))) return; // mangé (déjà déduit), reporté à demain, ou « pas mangé » (V5.2)
    const pr = it.pr;
    if (!need[it.id]) { need[it.id] = 0; usedIn[it.id] = new Set(); firstDay[it.id] = d.idx; }
    if (it.role !== 'S') need[it.id] += (it.g || 0) / (pr.ed || 1);
    usedIn[it.id].add(m.tpl.n);
    // jour de cuisson réel : un dîner = reste du souper de la veille
    const cookIdx = m.slot === 'dej' ? d.idx - 1 : d.idx;
    if (cookIdx > (firstDay[it.id + '_last'] || -1)) firstDay[it.id + '_last'] = cookIdx;
  })));
  // V4.0 : articles ajoutés à la main à la liste (ex. depuis le scanner)
  const extra = (state.week && state.week.shopExtra) || {};
  Object.keys(extra).forEach(id => {
    if (!CAT_INDEX[id]) return;
    if (!need[id]) { need[id] = 0; usedIn[id] = new Set(); firstDay[id] = 0; }
    need[id] += +extra[id] || 0; usedIn[id].add('Ajouté à la liste');
  });
  const inv = state.inventory || {};
  // V5.7 (ST-31) : avec le stock en lots, on ne déduit que ce qui sera encore bon le jour où le produit sert (un lot périmé ne compte pas)
  const lotsOn = typeof Stock !== 'undefined' && state.stock && state.week && state.week.start;
  const invOf = id => {
    if (!lotsOn) return inv[id] ? Math.max(0, inv[id].g) : 0;
    let d = addDays(state.week.start, firstDay[id] || 0); if (state._today && d < state._today) d = state._today;
    return Stock.availOn(state, id, d);
  };
  const lines = Object.keys(need).map(id => {
    const pr = getProduct(id, state);
    const gAll = need[id];
    const invG = invOf(id);
    const g = Math.max(0, gAll - invG);   // ce qui manque vraiment
    const covered = gAll > 0 && g <= pr.pk * 0.03;
    const packs = covered ? 0 : (g <= 0 ? 1 : Math.max(1, Math.ceil(g / pr.pk - 0.03)));
    const cost = packs * pr.pr;
    const rate = superPlusRate(pr, state);
    const lastCook = firstDay[id + '_last'];
    return {
      id, pr, needG: Math.round(g), needAll: Math.round(gAll), invG: Math.round(invG), covered, packs, cost, rate, discount: cost * rate,
      leftG: g > 0 ? Math.round(packs * pr.pk - g) : null,
      auto: plan.autoSubs && Object.keys(plan.autoSubs).find(k => plan.autoSubs[k].id === id) || null,
      consumed: gAll > 0 ? (gAll / pr.pk) * pr.pr * (1 - rate) : 0,
      stock: !!pr.stock, rayon: pr.r, uses: Array.from(usedIn[id]),
      freezeTip: pr.cold && lastCook >= 2,
      lastCookDay: DAY_KEYS[lastCook]
    };
  });
  const st = state.stockHave || state.week.stockHave || {};
  const checked = state.week.checked || {};
  const wh = (state.week && state.week.have) || {}; // V4.3 : « déjà au kot » pour cette semaine (frais compris)
  lines.forEach(l => { l.have = (l.stock && !!st[l.id]) || l.covered || !!wh[l.id]; l.checked = !!checked[l.id]; });
  const buy = lines.filter(l => !l.have);
  const sum = arr => arr.reduce((s, l) => s + l.cost - l.discount, 0);
  const totals = {
    gross: buy.reduce((s, l) => s + l.cost, 0),
    discount: buy.reduce((s, l) => s + l.discount, 0),
    net: sum(buy),
    remaining: sum(buy.filter(l => !l.checked)),
    fresh: sum(buy.filter(l => !l.stock)),
    stock: sum(buy.filter(l => l.stock)),
    consumed: lines.reduce((s, l) => s + l.consumed, 0),
    estimatedCount: buy.filter(l => l.pr.st === 'e').length,
    items: buy.length, checkedItems: buy.filter(l => l.checked).length,
    cart: buy.filter(l => l.checked).reduce((s, l) => s + l.cost - l.discount, 0)
  };
  return { lines, totals };
}

/* ---------- Mois complet ---------- */
/* V5.3 (R-01) : l'ancien cycle fixe de 4 semaines est GARDÉ ICI EN HÉRITAGE mais n'est plus utilisé :
 * il remettait 3 fois par mois les sardines, le maquereau, le colin-purée et le dahl, et oubliait 3 soupers.
 * Les semaines suivent maintenant la rotation (generateDinners) : voir plus haut. */
const MONTH_CYCLE = [
  ['sardines-pdt', 'dinde-polenta', 'colin-tomate', 'tortilla', 'tofu-couscous'],
  ['colin-puree', 'spaghetti-poulet-express', 'sardines-pdt', 'dahl', 'maquereau-pates'],
  ['sardines-pdt', 'dahl', 'curry-poulet', 'colin-puree', 'maquereau-pates'],
  ['colin-puree', 'tofu-couscous', 'riz-saute-express', 'maquereau-pates', 'dahl']
];
/* Rangement : ce qui s'achète une fois pour le mois (sec, conserves, surgelés, condiments) vs le frais de la semaine */
function monthKind(pr) {
  if (pr.uht) return 'stock';
  if (pr.r === 'surgeles' || pr.r === 'conserves' || pr.r === 'epices' || pr.r === 'feculents' || pr.r === 'noix' || pr.r === 'petitdej') return 'stock';
  if (pr.stock && !pr.cold && pr.r !== 'cremerie' && pr.r !== 'fl' && pr.r !== 'vege') return 'stock';
  return 'frais';
}
/* Le mois = 4 semaines consécutives. weeksSpec = [{ start, dinners, subs }] (4 éléments).
 * V5.3 : semaine en cours telle quelle, puis les semaines suivantes tirées par la rotation avec les mêmes graines
 * que « Nouvelle semaine » (graine + 104729) et le même historique : l'aperçu du mois = ce qui viendra. */
function rotOpts(state) { return { thuFresh: !(state && state.shop && state.shop.split === false) }; }
function monthWeeks(state, today) {
  today = today || fmtISO(new Date());
  const cur = state.week || {};
  const ended = !cur.start || (today && daysBetween(cur.start, today) >= 6);
  const hist = (state.weekHist || []).filter(Array.isArray).slice(-ROT_HIST_WEEKS);
  const out = [];
  let seed = cur.seed || 1, start = cur.start || addDays(upcomingSunday(today), -7);
  if (!ended) out.push({ start: cur.start, dinners: cur.dinners.slice(), subs: cur.subs || {} });
  if (cur.dinners) hist.push(cur.dinners.slice());
  while (out.length < 4) {
    seed = (seed + 104729) % 1e9; start = addDays(start, 7);
    const d = generateDinners(seed, Object.assign(rotOpts(state), { hist: hist.slice(-ROT_HIST_WEEKS) }));
    out.push({ start, dinners: d, subs: {} }); hist.push(d);
  }
  return out;
}
function monthPlan(state, weeksSpec) {
  weeksSpec = weeksSpec || monthWeeks(state);
  const weeks = [], agg = {};
  for (let k = 0; k < 4; k++) {
    const w = weeksSpec[k];
    const st = Object.assign({}, state, {
      week: Object.assign({}, state.week, { start: w.start, dinners: w.dinners, subs: w.subs || {}, checked: {}, force: {}, cycle: null }),
      days: {}, inventory: {}, stockHave: {}
    });
    const p = buildWeek(st); const sl = shoppingList(st, p);
    weeks.push({ start: w.start, dinners: w.dinners.slice() });
    sl.lines.forEach(l => {
      const a = agg[l.id] || (agg[l.id] = { id: l.id, pr: l.pr, weekG: [0, 0, 0, 0], uses: new Set(), spice: true });
      a.weekG[k] = l.needAll; if (l.needAll > 0) a.spice = false;
      l.uses.forEach(u => a.uses.add(u));
    });
  }
  const items = Object.keys(agg).map(id => {
    const a = agg[id]; const pr = getProduct(id, state); const kind = monthKind(pr);
    const monthG = a.weekG.reduce((x, y) => x + y, 0);
    let weekPacks = [0, 0, 0, 0], packs;
    if (kind === 'stock') packs = monthG > 0 ? Math.max(1, Math.ceil(monthG / pr.pk - 0.03)) : 1;
    else { weekPacks = a.weekG.map(g => g > 0 ? Math.max(1, Math.ceil(g / pr.pk - 0.03)) : 0); packs = weekPacks.reduce((x, y) => x + y, 0); }
    const rate = superPlusRate(pr, state);
    return { id, pr, kind, weekG: a.weekG, monthG, weekPacks, packs, cost: packs * pr.pr * (1 - rate), rate, spice: a.spice, uses: Array.from(a.uses) };
  });
  const sum = f => items.filter(f).reduce((x, i) => x + i.cost, 0);
  const weekCost = [0, 1, 2, 3].map(k => items.filter(i => i.kind === 'frais').reduce((x, i) => x + i.weekPacks[k] * i.pr.pr * (1 - i.rate), 0));
  return { weeks, items, totals: { stock: sum(i => i.kind === 'stock'), frais: sum(i => i.kind === 'frais'), all: sum(() => true), weekCost } };
}

/* ---------- Rupture : alternatives ---------- */
function alternativesFor(id, needG, state) {
  const orig = getProduct(id, state);
  const groups = GROUP_ALTS[orig.g] || [orig.g];
  const used = new Set(Object.keys((state.week && state.week.subs) || {}));
  const cands = CATALOGUE.filter(c => c.id !== id && isAllowed(c) && (groups.indexOf(c.g) >= 0 || (c.user && orig.key !== 'w' && c.key === orig.key)) && !used.has(c.id)).map(c => {
    const alt = getProduct(c.id, state);
    const f = substitutionFactor(orig, alt);
    const g = needG * f * (orig.ed || 1) / (alt.ed || 1);
    const packs = Math.max(1, Math.ceil(g / alt.pk - 0.03));
    const rate = superPlusRate(alt, state);
    const cost = packs * alt.pr * (1 - rate);
    return { id: c.id, pr: alt, g: Math.round(g), packs, cost, sameGroup: alt.g === orig.g, factor: f };
  });
  cands.sort((a, b) => (b.sameGroup - a.sameGroup) || (a.cost - b.cost));
  return cands.slice(0, 5);
}

/* =====================================================================
 * V4.3 — REMPLAÇANTS PRÊTS (rupture en magasin) + adaptation ciblée des étapes
 * ===================================================================== */
const PREP_SUBS = {
  'colin-s': ['cabillaud-s', 'pangasius-s', 'crevettes-s'], 'cabillaud-s': ['colin-s', 'pangasius-s', 'crevettes-s'], 'cabillaud-s675': ['colin-s', 'cabillaud-s', 'pangasius-s'],
  'cabillaud-f': ['sebaste', 'cabillaud-s', 'colin-s'], sebaste: ['cabillaud-f', 'colin-s', 'pangasius-s'], 'pangasius-s': ['colin-s', 'cabillaud-s', 'crevettes-s'], 'crevettes-s': ['colin-s', 'cabillaud-s', 'poulet-cubes'],
  saumon: ['maquereau', 'sardines-dlz', 'cabillaud-s'],
  sardines: ['maquereau', 'maquereau-nat', 'thon-nat'], 'sardines-dlz': ['sardines', 'maquereau', 'thon-nat'], maquereau: ['maquereau-nat', 'sardines-dlz', 'thon-nat'], 'maquereau-nat': ['maquereau', 'sardines', 'thon-nat'], 'thon-nat': ['maquereau-nat', 'sardines-dlz', 'colin-s'],
  'poulet-filet': ['poulet-aig', 'dinde', 'poulet-cubes'], 'poulet-aig': ['poulet-filet', 'dinde', 'poulet-cubes'], 'poulet-cubes': ['poulet-filet', 'poulet-aig', 'dinde'],
  'poulet-cuisse': ['poulet-filet', 'dinde', 'poulet-aig'], dinde: ['poulet-filet', 'poulet-aig', 'poulet-cubes'],
  tofu: ['tofu-lam', 'tempeh', 'oeufs6'], 'tofu-lam': ['tofu', 'tempeh'], tempeh: ['tofu', 'tofu-lam'],
  oeufs6: ['oeufs10', 'oeufs12'], oeufs10: ['oeufs6', 'oeufs12'], oeufs12: ['oeufs10', 'oeufs6'],
  'fb-sl': ['skyr-sl', 'soja-yaourt'], 'skyr-sl': ['fb-sl', 'soja-yaourt'], 'soja-yaourt': ['fb-sl', 'skyr-sl'],
  'couscous-perle': ['basmati', 'pipe', 'spaghetti'], basmati: ['jasmin', 'couscous-perle', 'pipe'], jasmin: ['basmati', 'couscous-perle'], pdt: ['pdt-nicola', 'basmati'], 'pdt-nicola': ['pdt', 'basmati'],
  spaghetti: ['pipe', 'penne-compl'], pipe: ['spaghetti', 'penne-compl'], 'penne-compl': ['pipe', 'spaghetti'], polenta: ['couscous-perle', 'basmati'],
  'lent-corail': ['lent-rouges-bio', 'lent-vertes', 'pchiche'], 'lent-rouges-bio': ['lent-corail', 'lent-vertes'], 'lent-vertes': ['lent-corail', 'pchiche'],
  'brocoli-f': ['brocoli-s', 'hv-s', 'courgette'], 'brocoli-s': ['brocoli-f', 'hv-s', 'choufleur-s'], 'hv-s': ['haricot-pr', 'brocoli-s', 'pois-s'], 'haricot-pr': ['hv-s', 'brocoli-s'],
  courgette: ['aubergine', 'poivron', 'brocoli-s'], poivron: ['courgette', 'tomcerise', 'carotte'], 'epinard-s': ['brocoli-s', 'hv-s', 'poireau-s'], 'poireau-f': ['poireau-s', 'oignon'],
  avoine: ['avoine-bio', 'avoine-quaker'], 'avoine-bio': ['avoine', 'avoine-quaker'], 'lait-sl': ['soja-yaourt'], 'framboise-s': ['fruitsrouges-s', 'banane'], banane: ['pomme', 'gala', 'mandarine'], pomme: ['gala', 'banane', 'mandarine']
};
/* 2 à 3 remplaçants prêts pour n'importe quel produit, avec grammage recalculé (mêmes protéines / glucides / kcal) */
function preparedSubs(id, needG, state, role) {
  const orig = getProduct(id, state); if (!orig) return [];
  const used = new Set();
  let ids = (PREP_SUBS[id] || []).filter(x => CAT_INDEX[x] && isAllowedId(x));
  ids.forEach(x => used.add(x));
  if (ids.length < 3) alternativesFor(id, needG, state).forEach(a => { if (ids.length < 3 && !used.has(a.id) && a.id !== id) { ids.push(a.id); used.add(a.id); } });
  return ids.slice(0, 3).map(aid => {
    const alt = getProduct(aid, state); const f = lockFactor(orig, alt, role);
    const g = Math.round(needG * f * (orig.ed || 1) / (alt.ed || 1));
    const packs = Math.max(1, Math.ceil(g / alt.pk - 0.03)); const rate = superPlusRate(alt, state);
    const kOrig = orig.m[0] * needG / 100, kAlt = alt.m[0] * g / 100;
    return { id: aid, pr: alt, g, packs, cost: packs * alt.pr * (1 - rate), factor: f, dk: Math.round(kAlt - kOrig), p: Math.round(alt.m[1] * g / 100), pOrig: Math.round(orig.m[1] * needG / 100), cook: COOK_PROFILES[aid] ? COOK_PROFILES[aid].note : null };
  });
}
/* Profils de cuisson : utilisés pour réécrire UNIQUEMENT les étapes qui concernent l'aliment remplacé */
const DONE_FISH = 'Plante la fourchette au centre du plus gros filet : la chair s\'effeuille et est blanche partout = cuit. Sinon, 3 min de plus.';
const DONE_POULTRY = 'Coupe le plus gros morceau en deux : plus aucune trace rose au centre et jus clair = cuit. Sinon, 2 min de plus.';
const COOK_PROFILES = {
  'colin-s': { w: 'colin', art: 'le', t: 12, fam: 'fish', prep: 'il cuit surgelé. Passe-le 5 s sous l\'eau froide pour enlever le givre.', done: DONE_FISH, note: 'cuit surgelé, ≈ 12 min à couvert' },
  'cabillaud-s': { w: 'cabillaud', art: 'le', t: 14, fam: 'fish', prep: 'il cuit surgelé. Passe-le 5 s sous l\'eau froide pour enlever le givre.', done: DONE_FISH, note: 'cuit surgelé, ≈ 14 min (filets plus épais)' },
  'cabillaud-s675': { w: 'cabillaud', art: 'le', t: 14, fam: 'fish', prep: 'il cuit surgelé. Passe-le 5 s sous l\'eau froide pour enlever le givre.', done: DONE_FISH, note: 'cuit surgelé, ≈ 14 min' },
  'pangasius-s': { w: 'pangasius', art: 'le', t: 10, fam: 'fish', prep: 'il cuit surgelé. Passe-le 5 s sous l\'eau froide pour enlever le givre.', done: DONE_FISH, note: 'cuit surgelé, ≈ 10 min (filets fins)' },
  'cabillaud-f': { w: 'cabillaud', art: 'le', t: 8, fam: 'fish', prep: 'sèche-le avec du papier essuie-tout.', done: DONE_FISH, note: 'frais, ≈ 8 min' },
  sebaste: { w: 'sébaste', art: 'le', t: 7, fam: 'fish', prep: 'sèche-le avec du papier essuie-tout.', done: DONE_FISH, note: 'frais, ≈ 7 min' },
  'crevettes-s': { w: 'crevettes', art: 'les', t: 4, fam: 'shrimp', prep: 'décongèle-les 3 min dans la passoire sous l\'eau froide, puis sèche-les avec du papier.', done: 'Les crevettes sont roses et opaques partout = cuites. Ne prolonge pas : elles deviennent caoutchouteuses.', note: 'décongeler 3 min sous l\'eau froide, 3–4 min de cuisson seulement' },
  'poulet-filet': { w: 'poulet', art: 'le', t: 10, fam: 'poultry', prep: 'coupe-le en morceaux de 2 cm sur la planche.', done: DONE_POULTRY, note: 'morceaux de 2 cm, ≈ 10 min' },
  'poulet-aig': { w: 'poulet', art: 'le', t: 7, fam: 'poultry', prep: 'les aiguillettes sont déjà fines : garde-les entières.', done: DONE_POULTRY, note: 'aiguillettes fines, ≈ 7 min' },
  'poulet-cubes': { w: 'poulet', art: 'le', t: 8, fam: 'poultry', prep: 'déjà en cubes : rien à couper.', done: DONE_POULTRY, note: 'déjà en cubes, ≈ 8 min' },
  'poulet-cuisse': { w: 'poulet', art: 'le', t: 14, fam: 'poultry', prep: 'coupe-le en morceaux de 3 cm sur la planche.', done: DONE_POULTRY, note: 'cuisse : ≈ 14 min, reste moelleuse' },
  dinde: { w: 'dinde', art: 'la', t: 8, fam: 'poultry', prep: 'coupe-la en lanières de 1 cm sur la planche.', done: DONE_POULTRY, note: 'escalopes fines, ≈ 8 min' },
  sardines: { w: 'sardines', art: 'les', t: 0, fam: 'can', prep: 'égoutte-les dans la passoire.', done: null, note: 'déjà cuites : juste réchauffer' },
  'sardines-dlz': { w: 'sardines', art: 'les', t: 0, fam: 'can', prep: 'égoutte-les dans la passoire.', done: null, note: 'déjà cuites : juste réchauffer' },
  maquereau: { w: 'maquereau', art: 'le', t: 0, fam: 'can', prep: 'garde la sauce tomate de la boîte.', done: null, note: 'déjà cuit, avec sa sauce tomate' },
  'maquereau-nat': { w: 'maquereau', art: 'le', t: 0, fam: 'can', prep: 'égoutte-le dans la passoire.', done: null, note: 'déjà cuit : juste réchauffer' },
  'thon-nat': { w: 'thon', art: 'le', t: 0, fam: 'can', prep: 'égoutte-le dans la passoire et émiette-le à la fourchette.', done: null, note: 'déjà cuit : à ajouter à la fin' },
  tofu: { w: 'tofu', art: 'le', t: 8, fam: 'veg', prep: 'égoutte-le, presse-le 1 min entre 2 feuilles de papier, coupe-le en cubes de 2 cm.', done: 'Le tofu est doré sur 2 faces = prêt.', note: 'cubes dorés, ≈ 8 min' },
  'tofu-lam': { w: 'tofu', art: 'le', t: 5, fam: 'veg', prep: 'il est déjà assaisonné : coupe-le en cubes de 2 cm.', done: 'Le tofu est doré sur 2 faces = prêt.', note: 'déjà mariné, ≈ 5 min' },
  tempeh: { w: 'tempeh', art: 'le', t: 8, fam: 'veg', prep: 'coupe-le en tranches de 1 cm.', done: 'Le tempeh est doré sur 2 faces = prêt.', note: 'tranches dorées, ≈ 8 min' }
};
const FAM_WORDS = { fish: ['poisson', 'filets', 'filet'], shrimp: ['crevettes'], poultry: ['viande', 'morceaux'], can: ['poisson'], veg: [] };
function capFirst(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
function artWord(p) { return p.art === 'les' ? 'les ' + p.w : (p.art === 'la' ? 'la ' + p.w : (/^[aeiouyéè]/i.test(p.w) ? 'l\'' + p.w : 'le ' + p.w)); }
/* pairs : [{ from, to }] — réécrit seulement les étapes qui parlent de l'aliment d'origine */
function adaptSteps(steps, pairs) {
  if (!pairs || !pairs.length) return steps;
  return steps.map(st => {
    if (st.indexOf('## ') === 0) return st;
    let out = st, touched = false;
    pairs.forEach(({ from, to }) => {
      const A = COOK_PROFILES[from], B = COOK_PROFILES[to];
      const nameFrom = A ? A.w : null; const nameTo = B ? B.w : (CAT_INDEX[to] ? CAT_INDEX[to].n.replace(/^Delhaize\s+/i, '').toLowerCase() : null);
      if (!nameFrom || !nameTo) return;
      const reName = new RegExp('\\b(' + ['le ', 'la ', 'les ', 'l\''].join('|') + ')?' + nameFrom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'gi');
      const words = [nameFrom].concat(A ? FAM_WORDS[A.fam] || [] : []);
      const about = words.some(w => new RegExp('\\b' + w + '\\b', 'i').test(out));
      if (!about) return;
      const before = out;
      // 1) étape « contrôle de cuisson » → remplacée entièrement
      const serveCan = B && B.fam === 'can' ? 'Sers ' + artWord(B) + ' à température ambiante, à côté dans l\'assiette, sans le mélanger aux légumes chauds : un filet de jus de citron (si tu en as) et 1 pincée de poivre.' : null;
      if (A && A.done && out.indexOf(A.done.slice(0, 40)) >= 0) out = B && B.done ? B.done : (serveCan || out);
      // 2) préparation propre à l'aliment
      if (A && A.prep && out.indexOf(A.prep) >= 0) out = out.replace(A.prep, B && B.prep ? B.prep : 'prépare-le comme indiqué sur l\'emballage.');
      // 3) nom de l'aliment (avec l'article)
      if (B) out = out.replace(reName, (m, art) => art ? (/^[A-Z]/.test(m) ? capFirst(artWord(B)) : artWord(B)) : (/^[A-Z]/.test(m) ? capFirst(B.w) : B.w));
      else out = out.replace(reName, (m, art) => (art || '') + nameTo);
      // 4) temps de cuisson de cet aliment (proportionnel)
      if (A && B && A.t && /Compte \d+ min|au bout de \d+ min|\d+ min de plus/.test(out)) {
        if (B.t === 0) out = out.replace(/Compte (\d+) min/, 'Compte 2 min (juste pour le réchauffer, il est déjà cuit)').replace(/au bout de \d+ min/, 'au bout de 1 min');
        else out = out.replace(/(Compte |au bout de )(\d+)( min)/g, (m, a, n, b) => a + Math.max(1, Math.round(+n * B.t / A.t)) + b);
      }
      if (B && A && A.fam === 'fish' && B.fam !== 'fish') out = out.replace(/les filets surgelés|les filets/gi, artWord(B)).replace(/du poisson/g, B.art === 'les' ? 'des ' + B.w : (B.art === 'la' ? 'de la ' + B.w : 'du ' + B.w));
      // V4.4 : poisson en boîte → jamais cuit dans la sauce ni mélangé chaud : servi froid à côté
      if (B && B.fam === 'can' && A && A.fam !== 'can' && out !== serveCan && /\b(Pose|Ajoute|arrose|Compte)\b/.test(out) && new RegExp('\\b' + B.w + '\\b', 'i').test(out)) out = 'Ne cuis pas ' + artWord(B) + ' : il est déjà cuit. Garde-le à température ambiante, il se sert à côté à la fin.';
      if (out !== before) touched = true;
    });
    return touched ? '🔄 ' + out : out;
  }).filter((x, i, a) => i === 0 || x !== a[i - 1] || x.indexOf('🔄 ') !== 0); // pas deux fois la même consigne adaptée
}

/* ---------- Mise en forme des quantités ---------- */
function frac(n) {
  const r = Math.round(n * 2) / 2;
  const i = Math.floor(r); const h = r - i > 0;
  if (i === 0 && h) return '½';
  return (i ? String(i) : '') + (h ? '½' : '');
}
function stateLabel(pr) {
  if (['volaille', 'boeuf', 'poisson-blanc', 'poisson-gras', 'crustace'].indexOf(pr.g) >= 0) return 'cru'; // V5.3 : + bœuf, crevettes
  if (pr.g === 'pdt') return 'cru, épluché';
  if (pr.cf && pr.key !== 'p') return 'sec';
  if (pr.g === 'lentilles') return 'sec';
  if (pr.r === 'surgeles' && pr.key === 'w') return 'surgelé';
  return '';
}
function fmtQty(pr, g, opts) {
  opts = opts || {};
  g = Math.round(g);
  if (pr.g === 'oeufs') { const n = Math.max(1, Math.round(g / pr.unit)); return n + ' œuf' + (n > 1 ? 's' : ''); }
  if (pr.g === 'lait') return g + ' ml';
  if (pr.id === 'soja') return opts.inline ? '≈ ' + frac(g / 5) + ' c. à café' : g + ' ml (≈ ' + frac(g / 5) + ' c. à café)';
  if (SPOON[pr.id]) return opts.inline ? '≈ ' + frac(g / SPOON[pr.id]) + ' c. à café, ' + g + ' g' : g + ' g (≈ ' + frac(g / SPOON[pr.id]) + ' c. à café)';
  if (pr.unit && pr.unitLabel) {
    const n = g / pr.unit; const lab = pr.unitLabel;
    const word = frac(n) + ' ' + lab + (n > 1.25 ? 's' : '');
    const peel = pr.ed && pr.ed < 0.95 ? ' sans peau' : '';
    return opts.inline ? word + ', ' + g + ' g' + peel : word + ' (' + g + ' g' + peel + ')';
  }
  let s = g + ' g';
  const lab = opts.noState ? '' : stateLabel(pr);
  if (lab) s += ' ' + lab;
  if (pr.cf && !opts.noCooked) s += ' → ≈ ' + Math.round(g * pr.cf / 5) * 5 + ' g cuit';
  return s;
}
/* Niveaux de feu → repère chiffré selon les taques (réglage profile.dial : 6, 9 ou 12 crans) */
const HEAT = { 'doux': [2, 3], 'moyen-doux': [3, 4], 'moyen': [4, 6], 'moyen-vif': [5, 7], 'vif': [6, 9] };
function heatText(lvl, state) {
  const dial = (state && state.profile && +state.profile.dial) || 6;
  const h = HEAT[lvl]; if (!h) return 'feu ' + lvl;
  const n = dial === 9 ? h[1] : dial === 12 ? Math.round(h[1] * 12 / 9) : h[0];
  return 'feu ' + lvl + ' (' + n + ' sur ' + dial + ')';
}
function fillSteps(steps, totals, portion, state, vars) {
  vars = vars || {};
  return steps.map(st => st
    .replace(/\{feu:([a-z-]+)\}/g, (m, lvl) => heatText(lvl, state))
    .replace(/\{part\}/g, () => vars.part || 'deux parts égales')
    .replace(/\{([a-z0-9-]+)(\.p|\*[0-9.]+)?\}/g, (m, id, mod) => {
      const sb = effSubs(state)[id];
      const resolved = (sb && sb.id) || id;
      const pr = getProduct(resolved, state);
      if (!pr) return m;
      if (mod && mod[0] === '*') {
        const ml = Math.round(((totals[resolved] || 0) * parseFloat(mod.slice(1))) / 10) * 10;
        return ml >= 1000 ? (ml / 1000).toFixed(1).replace('.', ',') + ' L' : ml + ' ml';
      }
      const g = mod === '.p' ? (portion[resolved] || 0) : (totals[resolved] || 0);
      return fmtQty(pr, g, { noCooked: true, inline: true });
    }));
}
function euro(v) { return v.toFixed(2).replace('.', ',') + ' €'; }


/* ---------- Produits recommandés (prix utile + qualité + SuperPlus) ---------- */
function qualityPenalty(pr) {
  const ex = (typeof EXTRA !== 'undefined' && EXTRA[pr.id]) || {};
  let k = 1;
  if (ex.nova === 4) k *= 1.35; else if (ex.nova === 3) k *= 1.08;
  if (pr.ns === 'D' || pr.ns === 'E') k *= 1.2;
  if (pr.st === 'e') k *= 1.04;
  return k;
}
function usefulCost(pr, state) {
  const eff = pr.pr * (1 - superPlusRate(pr, state));
  if (pr.key === 'p' && pr.m[1] > 0) return { v: eff / (pr.pk / 100 * pr.m[1]) * 10, unit: '€ / 10 g de protéines', kind: 'p' };
  if (pr.key === 'c' && pr.m[2] > 0) return { v: eff / (pr.pk / 100 * pr.m[2]) * 10, unit: '€ / 10 g de glucides', kind: 'c' };
  return { v: eff / pr.pk * 1000, unit: '€ / kg', kind: 'w' };
}
const RECO_SKIP = { epice: 1, condiment: 1 };
function recommendations(state) {
  const groups = {};
  CATALOGUE.forEach(c => { if (!RECO_SKIP[c.g] && isAllowed(c)) (groups[c.g] = groups[c.g] || []).push(c.id); });
  const out = {};
  Object.keys(groups).forEach(g => {
    const scored = groups[g].map(id => { const pr = getProduct(id, state); const u = usefulCost(pr, state); return { id, pr, u, score: u.v * qualityPenalty(pr) }; });
    scored.sort((a, b) => a.score - b.score);
    const best = scored[0]; if (!best) return;
    const cheapest = scored.slice().sort((a, b) => a.u.v - b.u.v)[0];
    const ex = (typeof EXTRA !== 'undefined' && EXTRA[best.id]) || {};
    const why = [];
    if (cheapest.id === best.id) why.push(best.u.kind === 'p' ? 'Meilleur prix / protéines' : best.u.kind === 'c' ? 'Meilleur prix / glucides' : 'Meilleur prix au kilo');
    else why.push('Meilleur rapport qualité / prix');
    if (ex.nova === 1) why.push('Brut, sans additifs');
    if (superPlusRate(best.pr, state)) why.push('−10 % SuperPlus');
    if (best.pr.ns === 'A') why.push('Nutri-Score A');
    out[best.id] = { group: g, why: why.slice(0, 2).join(' · '), cost: best.u };
  });
  return out;
}

/* =====================================================================
 * V5.4 — FONCTION 3 « MA SEMAINE » : remplaçants équivalents, échange de deux soirs,
 * bandeau « La sèche ne change pas », semaine validée.
 * Règles d'un échange équivalent : kcal à ± 40, protéines jamais plus de 3 g en dessous, lipides jamais plus de
 * 4 g au-dessus (souper ET dîner du lendemain, qui est son reste) ; règles de la semaine gardées (riz, couscous perlé,
 * 2 poissons, viande rouge ≤ 300 g, budget) ; pas plus de casseroles, pas plus long un soir de semaine.
 * ===================================================================== */
const SWAP_TOL = { kcal: 40, protDown: 3, fatUp: 4 };
const RED_MEAT_MAX = 300;
function tplMin(t) { const n = String((t && t.time) || '').match(/\d+/g); return n ? Math.max.apply(null, n.map(Number)) : 0; }
function tplPots(t) { const T = ((t && t.tools) || []).join(' | ').toLowerCase(); return (T.match(/casserole/g) || []).length; } // casseroles (le poêlon est compté à part)
const DIN_DAY_NAMES = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi'];
/* Problèmes de règles d'une suite de 5 soupers : [{ code, text }] (vide = tout est respecté) */
function weekRuleIssues(seq, opts) {
  opts = opts || {};
  const tpls = dinnerTpls(seq); const out = []; const add = (code, text) => { if (!out.some(x => x.code === code)) out.push({ code, text }); };
  if (tpls.length !== 5 || tpls.some(t => !t)) { add('inconnu', 'Plat inconnu'); return out; }
  tpls.forEach(t => { if (!dishActive(t)) add('inactif:' + t.id, '« ' + t.n + ' » est en pause ou contient un aliment décoché'); });
  if (!stockDinner(tpls[0])) add('dimanche', 'Dimanche soir : seulement du placard ou du congélateur (retour au kot, courses lundi)');
  if (freshProtein(tpls[3])) add('mercredi', 'Mercredi : pas de viande ni de poisson frais (pas de course la veille)');
  if (opts.thuFresh === false && freshProtein(tpls[4])) add('jeudi', 'Jeudi : pas de viande ni de poisson frais sans la 2e course du jeudi');
  if (tpls.filter(t => rotCat(t) === 'PB' || rotCat(t) === 'PG').length < 2) add('poisson', 'Il faut 2 soupers de poisson dans la semaine');
  if (tpls.filter(t => t.rice).length > 1) add('riz', 'Riz : au plus 1 souper par semaine (+ son reste)');
  if (tpls.filter(t => t.carb === 'couscous-perle').length > 1) add('couscous', 'Couscous perlé : au plus 1 souper par semaine (+ son reste)');
  for (let i = 1; i < 5; i++) {
    if (tpls[i].carb === tpls[i - 1].carb) add('feculent:' + i, 'Même féculent deux soirs de suite (' + DIN_DAY_NAMES[i - 1] + ' et ' + DIN_DAY_NAMES[i] + ')');
    if (tpls[i].prot === tpls[i - 1].prot && !opts.sameProtOk) add('proteine:' + i, 'Même protéine deux soirs de suite (' + DIN_DAY_NAMES[i - 1] + ' et ' + DIN_DAY_NAMES[i] + ')');
  }
  if (new Set(seq).size !== 5) add('doublon', 'Le même plat deux fois dans la semaine');
  return out;
}
/* V5.5 (V54-02) : règles de variété du moteur — un avertissement quand c'est toi qui changes, jamais un blocage */
function softRule(code) { return /^feculent:|^proteine:/.test(code); }
/* Nouveaux problèmes de seqNew par rapport à seqOld (une règle déjà enfreinte avant ne bloque pas un échange) */
function newIssues(seqOld, seqNew, opts) {
  const before = new Set(weekRuleIssues(seqOld, opts).map(x => x.code));
  return weekRuleIssues(seqNew, opts).filter(x => !before.has(x.code));
}
function mealOf(day, slot) { return day && day.meals.find(m => m.slot === slot) || null; }
function macOf(m) { return m ? (m.mac || ZERO) : ZERO; }
function itemsCost(m) { return m ? m.items.reduce((s, it) => it.role === 'S' || !it.pr || !(it.pr.pk > 0) ? s : s + (it.g || 0) / (it.pr.ed || 1) / it.pr.pk * (it.pr.pr || 0), 0) : 0; }
function redMeatG(m) { return m ? m.items.reduce((s, it) => s + (it.pr && it.pr.g === 'boeuf' ? (it.g || 0) : 0), 0) : 0; }
function withinTol(o, n) { return Math.abs(n.kcal - o.kcal) <= SWAP_TOL.kcal && n.p >= o.p - SWAP_TOL.protDown && n.f <= o.f + SWAP_TOL.fatUp; }
function itemsNeed(m) { const o = {}; if (m) m.items.forEach(it => { if (it.role === 'S' || !it.pr) return; o[it.id] = (o[it.id] || 0) + (it.g || 0) / (it.pr.ed || 1); }); return o; }
/* Disponibilité après validation : avail = { id: grammes achetés ou en stock } (Infinity = placard) ; need = besoin du reste
 * de la semaine. Un changement est faisable si chaque produit du nouveau plat est couvert. */
function feasibleWith(avail, need, oldMeals, newMeals, buyThu) {
  if (!avail) return { ok: true };
  const n = Object.assign({}, need || {});
  oldMeals.forEach(m => { const x = itemsNeed(m); Object.keys(x).forEach(id => { n[id] = (n[id] || 0) - x[id]; }); });
  const ids = {}; newMeals.forEach(m => { const x = itemsNeed(m); Object.keys(x).forEach(id => { n[id] = (n[id] || 0) + x[id]; ids[id] = true; }); });
  const miss = Object.keys(ids).filter(id => { const a = avail[id] == null ? 0 : avail[id]; const pk = (CAT_INDEX[id] && CAT_INDEX[id].pk) || 0; return n[id] > a + Math.max(5, pk * 0.03); });
  if (!miss.length) return { ok: true };
  if (buyThu) return { ok: true, thu: miss };
  return { ok: false, miss };
}
/* Remplaçants d'un souper (idx 0 = dimanche … 4 = jeudi), classés : ingrédients déjà prévus, puis moins cher, puis plus rapide.
 * opts : { avail, need, buyThu, budget, listTotal } ; renvoie { list, refused: { raison: n } } */
function swapCandidates(state, idx, opts) {
  opts = opts || {};
  const cur = state.week.dinners.slice(); const curT = DINNERS.find(d => d.id === cur[idx]);
  const key = DAY_KEYS[idx], nextKey = DAY_KEYS[idx + 1];
  const ro = rotOpts(state); // une règle déjà enfreinte par la semaine actuelle ne bloque pas l'échange (newIssues)
  const o1 = buildDay(state, key, cur), o2 = nextKey ? buildDay(state, nextKey, cur) : null;
  const oDin = mealOf(o1, 'din'), oDej = mealOf(o2, 'dej');
  const weekIds = {}; (opts.weekIds || []).forEach(id => { weekIds[id] = true; });
  const beefOther = (opts.redMeatWeek || 0) - redMeatG(oDin) - redMeatG(oDej);
  const refused = {}; const ref = r => { refused[r] = (refused[r] || 0) + 1; };
  const list = [];
  DINNERS.forEach(t => {
    if (cur.indexOf(t.id) >= 0) return;
    if (!dishActive(t)) { ref('tes aliments ou tes plats'); return; }
    const seq = cur.slice(); seq[idx] = t.id;
    // V5.5 (V54-02) : quand c'est TOI qui changes, seules les vraies règles bloquent (riz, couscous perlé, 2 poissons,
    // viande rouge, aliments décochés, placard le dimanche, frais après la course) ; la variété devient un avertissement orange
    const iss = newIssues(cur, seq, ro); const hard = iss.filter(x => !softRule(x.code)); if (hard.length) { ref('règles de la semaine'); return; }
    const warns = iss.filter(x => softRule(x.code)).map(x => x.text);
    if (curT && tplPots(t) > tplPots(curT)) warns.push('Une casserole de plus que « ' + curT.n + ' »');
    if (curT && idx >= 1 && idx <= 4 && tplMin(t) > tplMin(curT)) warns.push(tplMin(t) + ' min au lieu de ' + tplMin(curT) + ' un soir de semaine');
    const n1 = buildDay(state, key, seq), n2 = nextKey ? buildDay(state, nextKey, seq) : null;
    const nDin = mealOf(n1, 'din'), nDej = mealOf(n2, 'dej');
    if (!withinTol(macOf(oDin), macOf(nDin)) || (oDej && nDej && !withinTol(macOf(oDej), macOf(nDej)))) { ref('calories, protéines ou lipides'); return; }
    if (beefOther + redMeatG(nDin) + redMeatG(nDej) > RED_MEAT_MAX && redMeatG(nDin) + redMeatG(nDej) > redMeatG(oDin) + redMeatG(oDej)) { ref('viande rouge > 300 g'); return; }
    const dCost = itemsCost(nDin) + itemsCost(nDej) - itemsCost(oDin) - itemsCost(oDej);
    if (opts.budget > 0 && dCost > 0.01 && (opts.listTotal || 0) + dCost > opts.budget) { ref('budget'); return; }
    const fe = feasibleWith(opts.avail, opts.need, [oDin, oDej], [nDin, nDej], opts.buyThu);
    if (!fe.ok) { ref('pas ce que tu as acheté'); return; }
    const ids = Object.keys(itemsNeed(nDin)); const overlap = ids.filter(id => weekIds[id]).length;
    list.push({ id: t.id, t, din: macOf(nDin), dej: macOf(nDej), oDin: macOf(oDin), oDej: macOf(oDej), dCost, min: tplMin(t), pots: tplPots(t), overlap, thu: fe.thu || null, nextKey: oDej ? nextKey : null, warns });
  });
  list.sort((a, b) => (a.warns.length ? 1 : 0) - (b.warns.length ? 1 : 0) || b.overlap - a.overlap || a.dCost - b.dCost || a.min - b.min || a.id.localeCompare(b.id));
  return { list, refused, cur: { din: macOf(oDin), dej: macOf(oDej) } };
}
/* Remplaçants d'un déjeuner ou d'une collation (mêmes tolérances, sur le repas changé) */
function slotCandidates(state, key, slot, opts) { // déjeuners et collations : pas de règle de variété
  opts = opts || {};
  const base = buildDay(state, key, state.week.dinners); const om = mealOf(base, slot); if (!om) return { list: [], refused: {} };
  const pool = slot === 'pdj' ? BREAKFASTS.filter(b => !b.stockOnly || key === 'lun') : SNACKS;
  const refused = {}; const ref = r => { refused[r] = (refused[r] || 0) + 1; };
  const weekIds = {}; (opts.weekIds || []).forEach(id => { weekIds[id] = true; });
  const list = [];
  pool.forEach(t => {
    if (t.id === om.tpl.id) return;
    if (!dishActive(t)) { ref('tes aliments ou tes plats'); return; }
    if (key === 'lun' && slot === 'pdj' && !t.stockOnly && !opts.avail) { ref('lundi matin : pas encore fait les courses'); return; }
    const st2 = Object.assign({}, state, { week: Object.assign({}, state.week, { mealOv: Object.assign({}, state.week.mealOv || {}, { [key + '-' + slot]: t.id }) }) });
    const nm = mealOf(buildDay(st2, key, state.week.dinners), slot);
    if (!withinTol(macOf(om), macOf(nm))) { ref('calories, protéines ou lipides'); return; }
    const dCost = itemsCost(nm) - itemsCost(om);
    if (opts.budget > 0 && dCost > 0.01 && (opts.listTotal || 0) + dCost > opts.budget) { ref('budget'); return; }
    const fe = feasibleWith(opts.avail, opts.need, [om], [nm], opts.buyThu);
    if (!fe.ok) { ref('pas ce que tu as acheté'); return; }
    const overlap = Object.keys(itemsNeed(nm)).filter(id => weekIds[id]).length;
    list.push({ id: t.id, t, mac: macOf(nm), o: macOf(om), dCost, min: tplMin(t), overlap });
  });
  list.sort((a, b) => b.overlap - a.overlap || a.dCost - b.dCost || a.min - b.min || a.id.localeCompare(b.id));
  return { list, refused, cur: macOf(om) };
}
/* Échange de deux soirs : null si permis, sinon la raison */
function swapEveningsIssue(state, i, j) {
  const cur = state.week.dinners.slice(); const seq = cur.slice(); [seq[i], seq[j]] = [seq[j], seq[i]];
  const ro = rotOpts(state); const iss = newIssues(cur, seq, ro).filter(x => !softRule(x.code)); // V5.5 : la variété n'empêche plus un échange
  if (iss.length) return iss[0].text;
  const ti = DINNERS.find(d => d.id === cur[i]), tj = DINNERS.find(d => d.id === cur[j]);
  if (j >= 1 && j <= 4 && tplMin(ti) > tplMin(tj) + 10) return '« ' + ti.n + ' » prend ' + tplMin(ti) + ' min : trop long pour un ' + DIN_DAY_NAMES[j] + ' soir à la place d\'un plat de ' + tplMin(tj) + ' min';
  if (i >= 1 && i <= 4 && tplMin(tj) > tplMin(ti) + 10) return '« ' + tj.n + ' » prend ' + tplMin(tj) + ' min : trop long pour un ' + DIN_DAY_NAMES[i] + ' soir à la place d\'un plat de ' + tplMin(ti) + ' min';
  return null;
}
/* V5.5 (V54-02) : avertissements orange d'un échange de deux soirs (variété, durée) */
function swapEveningsWarns(state, i, j) {
  const cur = state.week.dinners.slice(); const seq = cur.slice(); [seq[i], seq[j]] = [seq[j], seq[i]];
  return newIssues(cur, seq, rotOpts(state)).filter(x => softRule(x.code)).map(x => x.text);
}
/* =====================================================================
 * V5.8 — LE BUDGET PILOTE LA SEMAINE (BU-02 à BU-05)
 * Le budget compte ce que tu paies à la caisse pour la semaine (course du lundi + course du jeudi), stock de base compris,
 * en paquets entiers, moins ton stock encore bon. Le moteur tire de nombreuses semaines qui respectent TOUTES les règles
 * (rotation, riz, couscous perlé, 2 poissons, aliments décochés…) et garde, parmi celles dont le ticket tient dans le budget,
 * d'abord ta semaine proposée si elle tient, sinon la plus variée (favoris d'abord). Les quantités (protéines 125 à 130 g,
 * énergie de la phase, lipides ≤ 20 g par repas et ≤ 51 g par jour) sont calculées après coup par le moteur, comme toujours :
 * le prix ne les assouplit jamais. Leviers, dans l'ordre : 1) les soupers (crevettes, cabillaud → moins chers),
 * 2) déjeuners et collations les moins chers de tes plats actifs (2 qui alternent : les paquets se partagent).
 * ===================================================================== */
const BUDGET_MIN = 30, BUDGET_MAX = 120, BUDGET_STEP = 5;
function tplServeCost(t) { return (t && t.items || []).reduce((a, i) => { const p = CAT_INDEX[i.id]; return a + (p && p.pr && p.pk && i.g ? p.pr / p.pk * i.g : 0); }, 0); }
function budgetPickSets(state) { // paires de déjeuners et de collations parmi les moins chers de tes plats actifs
  const pdj = BREAKFASTS.filter(x => !x.stockOnly && dishActive(x)).sort((a, b) => tplServeCost(a) - tplServeCost(b)).slice(0, 4);
  const col = SNACKS.filter(x => x.for === 'repos' && dishActive(x)).sort((a, b) => tplServeCost(a) - tplServeCost(b)).slice(0, 3);
  const pairs = L => { const out = []; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) out.push([L[i], L[j]]); return out.length ? out : [L]; };
  const out = []; pairs(pdj).forEach(P => pairs(col).forEach(C => out.push(budgetCheapPicks(state, P, C)))); return out;
}
function budgetCheapPicks(state, pdjL, colL) {
  const pdj = pdjL || BREAKFASTS.filter(b => !b.stockOnly && dishActive(b)).sort((a, b) => tplServeCost(a) - tplServeCost(b)).slice(0, 2);
  const col = colL || SNACKS.filter(x => x.for === 'repos' && dishActive(x)).sort((a, b) => tplServeCost(a) - tplServeCost(b)).slice(0, 2);
  const picks = {}; let k1 = 0, k2 = 0;
  DAY_KEYS.forEach(key => {
    const sl = slotsFor(key);
    if (sl.indexOf('pdj') >= 0 && key !== 'lun' && pdj.length) picks[key + '-pdj'] = pdj[k1++ % pdj.length].id; // lundi : déjeuner du placard (pas encore fait les courses)
    if (sl.indexOf('col') >= 0 && dayConfig(state, key).type === 'repos' && col.length) picks[key + '-col'] = col[k2++ % col.length].id; // jour de séance : la banane d'avant séance reste
  });
  return picks;
}
/* Ticket de la semaine : ce qui reste à acheter, en paquets entiers, remises SuperPlus déduites */
function weekTicket(state, plan) {
  const sl = shoppingList(state, plan || buildWeek(state));
  const buy = sl.lines.filter(l => !l.have && l.packs > 0);
  const sum = L => L.reduce((s, l) => s + l.cost - l.discount, 0);
  return { net: sum(buy), est: sum(buy.filter(l => l.pr.st === 'e' || (l.pr.chk && l.pr.st !== 'u'))), pantry: sum(buy.filter(l => l.stock)), lines: buy };
}
/* BU-08 : l'écart moyen entre l'estimation et tes vrais tickets (les 6 derniers), borné entre −15 % et +25 % */
function ticketFactor(state) {
  const T = ((state && state.tickets) || []).filter(t => t.real > 0 && t.est > 0).slice(-6);
  if (!T.length) return 1;
  const f = T.reduce((a, t) => a + t.real / t.est, 0) / T.length;
  return Math.max(0.85, Math.min(1.25, f));
}
function budgetVariety(seq, favs, hist) {
  const T = seq.map(id => DINNERS.find(d => d.id === id)).filter(Boolean);
  const last = {}; (hist || []).forEach((w, k) => (w || []).forEach(id => { last[id] = k + 1; }));
  return new Set(T.map(t => t.prot)).size * 2 + new Set(T.map(t => t.carb)).size + (favs || []).filter(f => seq.indexOf(f) >= 0).length * 3 - T.reduce((a, t) => a + (last[t.id] || 0), 0) * 0.1;
}
/* o : { gen (options de generateDinners), draws, first (semaine proposée), favs, lastRestock } */
function budgetSearch(state, budget, o) {
  o = o || {}; const draws = o.draws || 120; const gen = o.gen || {}; const seed0 = (state.week && state.week.seed) || 1;
  const F = ticketFactor(state); const favs = o.favs || [];
  const tick = (dinners, picks) => {
    const st = Object.assign({}, state, { week: Object.assign({}, state.week, { dinners, budPick: picks }) });
    const T = weekTicket(st, buildWeek(st)); return { total: T.net * F, net: T.net, est: T.est * F, pantry: T.pantry * F };
  };
  const seqs = []; if (o.first && o.first.length === 5) seqs.push(o.first.slice());
  for (let k = 0; k < draws; k++) { const sq = generateDinners(seed0 + 1 + k * 7919, gen); if (sq) seqs.push(sq); }
  const seen = new Set(); const cands = []; let okN = 0;
  for (const seq of seqs) {
    const key = seq.join(','); if (seen.has(key)) continue; seen.add(key);
    const v = budgetVariety(seq, favs, gen.hist);
    const T = tick(seq, {});
    cands.push(Object.assign({ dinners: seq, picks: {}, lv: 0, variety: v, first: !!(o.first && key === o.first.join(',')) }, T));
    if (T.total <= budget + 0.005) okN++;
    if (okN >= 12) break;
  }
  // 1er levier (suite) : si ça ne suffit pas, les plats peuvent revenir plus tôt (seule la semaine d'avant reste interdite) :
  // « moins de variété, les mêmes plats reviennent », c'est le prix d'un petit budget (les règles de la sèche ne bougent pas)
  if (okN < 3 && gen.hist && gen.hist.length > 1) {
    const g2 = Object.assign({}, gen, { hist: gen.hist.slice(-1) });
    for (let k = 0; k < Math.ceil(draws / 2); k++) {
      const sq = generateDinners(seed0 + 3 + k * 7919, g2); if (!sq) continue; const key = sq.join(','); if (seen.has(key)) continue; seen.add(key);
      const T = tick(sq, {}); cands.push(Object.assign({ dinners: sq, picks: {}, lv: 1, relax: true, variety: budgetVariety(sq, favs, gen.hist), first: false }, T));
      if (T.total <= budget + 0.005) okN++;
      if (okN >= 6) break;
    }
  }
  // 2e levier : si les soupers seuls ne suffisent pas, les 6 semaines les moins chères essaient des paires de déjeuners / collations économiques
  if (okN < 3) {
    const sets = budgetPickSets(state); const best = cands.filter(c => !Object.keys(c.picks).length).sort((a, b) => a.total - b.total).slice(0, 6);
    best.forEach(c0 => sets.forEach(picks => { const T = tick(c0.dinners, picks); cands.push(Object.assign({ dinners: c0.dinners, picks, lv: c0.relax ? 3 : 2, relax: c0.relax, variety: c0.variety, first: c0.first }, T)); }));
  }
  const minC = cands.slice().sort((a, b) => a.total - b.total)[0] || null;
  const ok = cands.filter(c => c.total <= budget + 0.005);
  const big = (o.lastRestock || 0) > 6; // BU-02 : pas deux gros réassorts de suite
  ok.sort((a, b) => (b.first && b.lv === 0 ? 1 : 0) - (a.first && a.lv === 0 ? 1 : 0) || a.lv - b.lv || (big ? (a.pantry > 6) - (b.pantry > 6) : 0) || b.variety - a.variety || a.total - b.total);
  const min = minC ? minC.total : null;
  return { ok: ok.length > 0, budget, pick: ok[0] || minC, min, minTranche: min != null ? Math.max(BUDGET_MIN, Math.ceil((min - 0.005) / BUDGET_STEP) * BUDGET_STEP) : null, factor: F, tried: seen.size };
}
/* BU-05 : ce qui a changé pour tenir le budget (« crevettes surgelées → pangasius (−4,60 €) ») */
function budgetChanges(state, fromW, toW) {
  const cost = W => { const st = Object.assign({}, state, { week: Object.assign({}, state.week, { dinners: W.dinners, budPick: W.picks || {} }) }); const m = {}; weekTicket(st, buildWeek(st)).lines.forEach(l => { m[l.id] = (m[l.id] || 0) + l.cost - l.discount; }); return m; };
  const A = cost(fromW), B = cost(toW);
  const gone = Object.keys(A).filter(id => !B[id] && A[id] > 0.5).sort((x, y) => A[y] - A[x]);
  const added = Object.keys(B).filter(id => !A[id]).sort((x, y) => B[y] - B[x]);
  const nm = id => { const p = CAT_INDEX[id]; return p ? (p.s || p.n) : id; };
  const used = new Set(); const out = [];
  gone.forEach(id => { // remplacé par un produit de la même famille (poisson blanc → poisson blanc…), sinon « en moins »
    const g = (CAT_INDEX[id] || {}).g; const same = added.find(x => !used.has(x) && nm(x) === nm(id));
    const to = same || (g ? added.find(x => !used.has(x) && (CAT_INDEX[x] || {}).g === g) : null) || null; if (to) used.add(to);
    out.push({ from: nm(id), to: to ? nm(to) : null, fmt: !!same, d: A[id] - (to ? B[to] : 0) });
  });
  return out.filter(x => x.d > 0.3).sort((a, b) => b.d - a.d).slice(0, 5);
}
/* BU-04 : budget trop bas → on le dit, avec le minimum et la tranche la plus proche qui marche */
function budgetMsg(r) {
  if (!r || r.ok || r.min == null) return '';
  return 'À ' + r.budget + ' €, je ne peux pas tenir tes protéines. Minimum : ' + Math.ceil(r.min - 0.005) + ' €. Je te propose ' + r.minTranche + ' €.';
}
/* BU-01, BU-06 : changer le budget ne touche jamais la semaine en cours (même règle que V55-02) ; il sert à la prochaine semaine générée */
function budgetSet(state, b) {
  b = Math.round((+b || 0) / BUDGET_STEP) * BUDGET_STEP;
  if (b) b = Math.max(BUDGET_MIN, Math.min(BUDGET_MAX, b));
  state.profile.budgetWeek = b || '';
  return b;
}
/* BU-05 : liste de courses de « Courses terminées » : exactement les paquets du ticket */
function ticketPacks(state, plan) { return weekTicket(state, plan).lines.map(l => ({ id: l.id, g: l.packs * l.pr.pk, packs: l.packs })); }

/* Mesures de la semaine pour le bandeau (jours complets lundi → jeudi) */
function weekMetrics(state, plan) {
  plan = plan || buildWeek(state);
  const full = plan.days.filter(d => d.idx >= 1 && d.idx <= 4);
  const avg = k => full.length ? full.reduce((s, d) => s + d.mac[k], 0) / full.length : 0;
  const tpls = dinnerTpls(plan.dinners || state.week.dinners).filter(Boolean);
  let beef = 0; plan.days.forEach(d => d.meals.forEach(m => { beef += redMeatG(m); }));
  const minP = full.length ? Math.min.apply(null, full.map(d => d.mac.p)) : 0;
  return {
    kcal: avg('kcal'), p: avg('p'), f: avg('f'), minP,
    cost: shoppingList(state, plan).totals.net,
    fish: tpls.filter(t => rotCat(t) === 'PB' || rotCat(t) === 'PG').length,
    rice: tpls.filter(t => t.rice).length, couscous: tpls.filter(t => t.carb === 'couscous-perle').length, beef
  };
}
/* Bandeau « La sèche ne change pas » : proposition vs ta version */
function weekCompare(a, b, budget) {
  const rows = [
    { k: 'kcal', label: 'Calories / jour', a: a.kcal, b: b.kcal, ok: Math.abs(b.kcal - a.kcal) <= SWAP_TOL.kcal, why: 'plus de ' + SWAP_TOL.kcal + ' kcal d\'écart par jour' },
    { k: 'p', label: 'Protéines / jour', a: a.p, b: b.p, ok: b.p >= a.p - SWAP_TOL.protDown, why: 'plus de ' + SWAP_TOL.protDown + ' g de protéines en moins' },
    { k: 'f', label: 'Lipides / jour', a: a.f, b: b.f, ok: b.f <= a.f + SWAP_TOL.fatUp, why: 'plus de ' + SWAP_TOL.fatUp + ' g de lipides en plus' },
    { k: 'cost', label: 'Courses', a: a.cost, b: b.cost, ok: budget > 0 ? b.cost <= budget + 0.005 || b.cost <= a.cost + 0.005 : b.cost <= a.cost * 1.1 + 1, why: budget > 0 ? 'au-dessus de ton budget' : 'plus de 10 % plus cher' },
    { k: 'fish', label: 'Soupers de poisson', a: a.fish, b: b.fish, ok: b.fish >= 2 || b.fish >= a.fish, why: 'moins de 2 poissons' },
    { k: 'rice', label: 'Soupers avec riz', a: a.rice, b: b.rice, ok: b.rice <= 1 || b.rice <= a.rice, why: 'riz plus d\'1 fois' },
    { k: 'couscous', label: 'Soupers couscous perlé', a: a.couscous, b: b.couscous, ok: b.couscous <= 1 || b.couscous <= a.couscous, why: 'couscous perlé plus d\'1 fois' }
  ];
  return { ok: rows.every(r => r.ok), rows };
}
/* Garde-fous « Mes aliments » / « Mes plats » avec les préférences ACTUELLEMENT appliquées (setFoodPrefs / setDishPrefs) :
 * nombre de plats actifs, 2 poissons par semaine sur 4 semaines simulées, aucune journée sous 125 g de protéines. */
function prefsHealth(state, weeks) {
  weeks = weeks || 4;
  const counts = activeCounts(); const issues = [];
  if (counts.din < MIN_ACTIVE.din) issues.push({ code: 'din', text: 'Il ne resterait que ' + counts.din + ' soupers actifs (minimum ' + MIN_ACTIVE.din + ')' });
  if (counts.pdj < MIN_ACTIVE.pdj) issues.push({ code: 'pdj', text: 'Il ne resterait que ' + counts.pdj + ' déjeuners actifs (minimum ' + MIN_ACTIVE.pdj + ')' });
  if (counts.col < MIN_ACTIVE.col) issues.push({ code: 'col', text: 'Il ne resterait que ' + counts.col + ' collations actives (minimum ' + MIN_ACTIVE.col + ')' });
  const ro = rotOpts(state); let hist = (state.weekHist || []).filter(Array.isArray).slice(-8).concat([state.week.dinners.slice()]);
  let fishOk = true, minP = Infinity, minDay = null;
  const seqs = [];
  for (let w = 0; w < weeks; w++) {
    const seed = ((state.week.seed || 1) + (w + 1) * 104729) % 1e9;
    const seq = generateDinners(seed, Object.assign({}, ro, { hist }));
    seqs.push(seq);
    const tp = dinnerTpls(seq);
    if (tp.some(t => !t || !dishActive(t)) || tp.filter(t => rotCat(t) === 'PB' || rotCat(t) === 'PG').length < 2) fishOk = false;
    const st2 = Object.assign({}, state, { days: {}, week: Object.assign({}, state.week, { start: addDays(state.week.start, 7 * (w + 1)), dinners: seq, subs: {}, force: {}, mealOv: {}, pdjFrom: {} }) });
    const pl = buildWeek(st2);
    pl.days.forEach(d => { if (d.idx < 1 || d.idx > 4) return; const fl = Math.min(125, d.targets.p - 3); if (d.mac.p - fl < minP) { minP = d.mac.p - fl; minDay = { p: d.mac.p, floor: fl }; } });
    hist = hist.concat([seq]).slice(-8);
  }
  if (!fishOk) issues.push({ code: 'poisson', text: 'Pas assez de poissons pour en garder 2 par semaine' });
  const pOk = minP >= -0.05;
  if (!pOk) issues.push({ code: 'prot', text: 'Une journée passerait à ' + Math.round(minDay.p) + ' g de protéines (minimum ' + Math.round(minDay.floor) + ' g)' });
  return { counts, fishOk, pOk, minP: minDay ? minDay.p : null, issues, seqs };
}
/* Plat d'essai pour un aliment recoché : un souper actif où il est en petite quantité */
function trialDish(k) {
  const e = (foodBank(), FOOD_INDEX[k]); if (!e) return null;
  const c = DINNERS.filter(dishActive).map(t => { const it = t.items.find(i => e.ids.indexOf(i.id) >= 0 || (PREF_SUBS[i.id] && e.ids.indexOf(PREF_SUBS[i.id].id) >= 0)); return it ? { t, g: (it.role === 'P' ? 1000 : 0) + (it.g || 0) } : null; }).filter(Boolean);
  c.sort((a, b) => a.g - b.g); return c.length ? c[0].t.id : null;
}
setFoodPrefs({}, {}, null); // V5.4 : état de départ (thon, charcuterie, champignons… décochés ; amandes et lactose verrouillés)

if (typeof module !== 'undefined') {
  module.exports = { BUDGET_MIN, BUDGET_MAX, BUDGET_STEP, tplServeCost, budgetCheapPicks, budgetPickSets, weekTicket, ticketFactor, budgetVariety, budgetSearch, budgetChanges, ticketPacks, budgetMsg, budgetSet, USER_EXCL, FOOD_OFF, DISH_OFF, DISH_FAV, foodBank, foodState, foodSlug, foodKeyOf, setFoodPrefs, setDishPrefs, dishActive, dishFoodStatus, itemPrefStatus, activeCounts, MIN_ACTIVE, recipeFoods, prefAlt, prefsHealth, trialDish, swapCandidates, slotCandidates, swapEveningsIssue, swapEveningsWarns, softRule, MEAL_FAT_MAX, DAY_FAT_TOL, capMealFat, weekRuleIssues, weekMetrics, weekCompare, withinTol, SWAP_TOL, RED_MEAT_MAX, tplMin, tplPots, shelfDays, stockDinner, registerProduct, unregisterProduct, withAddons, isAllowed, isAllowedId, MONTH_CYCLE, monthPlan, monthWeeks, monthKind, heatText, recommendations, usefulCost, PHASE_KCAL, DAY_KEYS, buildWeek, shoppingList, alternativesFor, dayTargets, generateDinners, dinnersValid, dinnersPractical, dinnersComposition, rotCat, rotOpts, ROT_SLOTS, solveMeal, getProduct, fmtQty, fillSteps, upcomingSunday, addDays, superPlusRate };
}
if (typeof module !== 'undefined') module.exports.__v43 = { preparedSubs, adaptSteps, COOK_PROFILES, PREP_SUBS, lockFactor };
