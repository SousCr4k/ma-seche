/* Ma sèche — V5.7 (ST-03) : table de conservation, un seul fichier, facile à corriger.
 * Elle remplace SHELF_ID et SHELF_G d'engine.js.
 * Une ligne = une famille d'aliments : où on la range (place), combien de jours elle tient FERMÉE selon le lieu
 * (placard = ambiant, frigo, congel), une fois OUVERTE ou COUPÉE (open), une fois CUITE (cooked), quelle date est
 * imprimée d'habitude (limite = « à consommer jusqu'au », à respecter ; pref = « à consommer de préférence avant », indicative),
 * et sa source. Référence : USDA FoodKeeper ; les règles belges plus strictes l'emportent (restes 3 jours, boîte ouverte 2 jours).
 * ids : produits du catalogue ; g : groupes ; r : rayons ; cat : catégories des produits hors catalogue.
 * La première ligne qui correspond gagne (les ids d'abord, puis les groupes, puis les rayons). */
const SHELF_TABLE = [
  // --- 🔴 Vite ---
  { key: 'viande-crue', label: 'Viande ou poisson cru', g: ['volaille', 'boeuf', 'poisson-gras', 'poisson-blanc', 'crustace'], r: ['viande', 'poisson'], place: 'frigo',
    days: { frigo: 2, congel: 120 }, cooked: 3, printed: 'limite', freeze: 120, src: 'FoodKeeper : 1 à 2 jours au frigo, 3 à 6 mois au congélateur ; cuit : 3 jours' },
  { key: 'reste', label: 'Reste cuit maison', cat: ['reste'], place: 'frigo', days: { frigo: 3, congel: 60 }, printed: null, freeze: 60,
    src: 'AFSCA / brochures antigaspi : restes au frigo, bien refroidis, dans un récipient fermé, 2 à 3 jours' },
  { key: 'banane', label: 'Banane', ids: ['banane'], place: 'placard', days: { placard: 3, frigo: 4 }, open: 1, printed: null, freeze: 90,
    src: '2 à 3 jours une fois mûre (à température ambiante)' },
  { key: 'feuilles', label: 'Épinards, brocoli frais', ids: ['brocoli-f', 'epinards-f'], place: 'frigo', days: { frigo: 4 }, cooked: 3, printed: null, freeze: 240,
    src: 'FoodKeeper : 3 à 5 jours ; cuit : 3 jours' },
  // --- 🟠 Cette semaine ---
  { key: 'laitier', label: 'Skyr, fromage blanc, yaourt', g: ['laitier-sl', 'laitier-maigre', 'yaourt'], place: 'frigo', days: { frigo: 7 }, open: 3, printed: 'limite', freeze: null,
    src: 'Selon la date limite imprimée (estimation : une semaine) ; 2 à 3 jours après ouverture (Test-Achats)' },
  { key: 'tofu', label: 'Tofu, tempeh', g: ['tofu'], place: 'frigo', days: { frigo: 10 }, open: 3, printed: 'limite', freeze: 90,
    src: 'Selon la date imprimée ; ouvert : 3 jours (dans l\'eau, au frigo)' },
  { key: 'legume-frais', label: 'Courgette, poivron, concombre, tomates cerises, chicons…', g: ['legume-frais'], ids: ['champi'], place: 'frigo', days: { frigo: 6, placard: 3 }, open: 2, cooked: 3, printed: null, freeze: 240,
    perId: { chicons: 5, 'haricot-pr': 4, 'poireau-f': 7, poivron: 7 }, src: 'FoodKeeper : 4 à 7 jours au frigo ; coupé : 2 jours' },
  { key: 'pain', label: 'Pain', g: ['pain'], place: 'placard', days: { placard: 4, congel: 90 }, printed: 'pref', freeze: 90,
    src: '3 à 4 jours ; se congèle en tranches' },
  // --- 🟢 Tient ---
  { key: 'pomme', label: 'Pommes', ids: ['pomme', 'gala'], place: 'placard', days: { placard: 21, frigo: 35 }, open: 1, printed: null, freeze: null,
    tip: 'Au frigo, elles tiennent jusqu\'à 6 semaines.', src: '3 semaines au frais, 4 à 6 semaines au frigo ; coupée : 1 jour' },
  { key: 'agrumes', label: 'Oranges, citrons, mandarines', ids: ['orange', 'citron', 'mandarine'], place: 'placard', days: { placard: 14, frigo: 21 }, open: 3, printed: null, freeze: null,
    perId: { citron: 21, mandarine: 10 }, src: 'Environ 2 semaines à température ambiante' },
  { key: 'racines-frigo', label: 'Carottes, chou rouge', ids: ['carotte', 'chou-rouge'], place: 'frigo', days: { frigo: 28, placard: 14 }, open: 3, cooked: 3, printed: null, freeze: null, src: 'V5.8 : au frigo (bac à légumes), 3 à 4 semaines ; à température ambiante, 1 à 2 semaines' },
  { key: 'racines', label: 'Pommes de terre, oignons, ail', g: ['pdt'], ids: ['oignon', 'ail'], place: 'placard', days: { placard: 21, frigo: 28 }, open: 3, cooked: 3, printed: null, freeze: null,
    perId: { oignon: 30, ail: 45 }, src: '3 à 6 semaines au frais et au sec' },
  { key: 'oeufs', label: 'Œufs', g: ['oeufs'], place: 'frigo', days: { frigo: 21, placard: 21 }, cooked: 7, printed: 'pref', freeze: null,
    src: 'Environ 3 semaines (date de préférence) ; cuit dur : 1 semaine' },
  { key: 'lait', label: 'Lait UHT', g: ['lait'], place: 'placard', days: { placard: 90 }, open: 3, printed: 'pref', freeze: null,
    src: 'UHT fermé : plusieurs mois ; ouvert : 3 jours au frigo' },
  // --- ⚪ Stock ---
  { key: 'conserve', label: 'Conserve fermée (sardines, maquereau, haricots…)', g: ['poisson-gras-conserve', 'legum-conserve', 'thon', 'tomate'], r: ['conserves'], cat: ['conserve'], place: 'placard',
    days: { placard: 730 }, open: 2, printed: 'pref', freeze: null, perId: { 'haricots-rouges': 365 },
    src: 'Plusieurs années (date de préférence) ; ouverte : 2 jours au frigo, dans un autre récipient (Que Choisir)' },
  { key: 'sec', label: 'Riz, pâtes, couscous perlé, lentilles, flocons', r: ['feculents', 'petitdej'], place: 'placard', days: { placard: 540 }, open: 270, printed: 'pref', freeze: null,
    src: '1 à 2 ans fermé ; 6 à 12 mois ouvert, bien fermé' },
  { key: 'surgele', label: 'Surgelés', r: ['surgeles'], cat: ['surgele'], place: 'congel', days: { congel: 120 }, open: 0, printed: 'pref', freeze: 120,
    perId: { edamame: 180 }, src: '3 à 6 mois ; décongelé : à manger dans la journée (Too Good To Go)' },
  { key: 'noix', label: 'Noix, graines, beurre de cacahuète', r: ['noix'], g: ['olea'], place: 'placard', days: { placard: 180 }, open: 90, printed: 'pref', freeze: null, src: 'Environ 6 mois' },
  { key: 'base', label: 'Huile, épices, sel, condiments', r: ['epices'], g: ['huile', 'epice', 'condiment'], place: 'placard', days: { placard: 365 }, open: 180, printed: 'pref', freeze: null, base: true,
    src: 'Plusieurs mois : suivi sans date (stock de base)' },
  // --- défauts prudents (produit inconnu) ---
  { key: 'frais', label: 'Produit frais', cat: ['frais'], place: 'frigo', days: { frigo: 5 }, open: 2, cooked: 3, printed: 'limite', freeze: 90, src: 'Défaut prudent : 5 jours au frais' },
  { key: 'fruit', label: 'Fruit frais', g: ['fruit'], place: 'placard', days: { placard: 7, frigo: 10 }, open: 1, printed: null, freeze: 90, src: 'Environ une semaine' },
  { key: 'divers', label: 'Produit sec', cat: ['sec'], place: 'placard', days: { placard: 30 }, open: 14, printed: 'pref', freeze: null, src: 'Défaut prudent : 30 jours au sec' }
];
/* Le stock de base (ST-26) : pas de dates, juste « J'en ai » / « Presque fini » */
const SHELF_BASE_G = ['huile', 'epice', 'condiment', 'riz', 'pates', 'pates-completes', 'avoine'];
const SHELF_LONG_R = ['surgeles', 'conserves', 'feculents', 'petitdej', 'noix', 'epices'];
const SHELF_CATS = { frais: 'Frais', sec: 'Sec', surgele: 'Surgelé', conserve: 'Conserve', reste: 'Reste cuit' };
const SHELF_PLACES = { frigo: 'Frigo', placard: 'Placard', congel: 'Congélateur' };
/* La ligne de la table pour un produit du catalogue ({ id, g, r }) ou hors catalogue ({ cat }) */
function shelfRow(p) {
  if (!p) return SHELF_TABLE[SHELF_TABLE.length - 1];
  if (p.cat && !p.r) return SHELF_TABLE.find(x => x.cat && x.cat.indexOf(p.cat) >= 0) || SHELF_TABLE[SHELF_TABLE.length - 1];
  const byR = r => SHELF_TABLE.find(x => x.r && x.r.indexOf(r) >= 0);
  return SHELF_TABLE.find(x => x.ids && x.ids.indexOf(p.id) >= 0)
    || (SHELF_LONG_R.indexOf(p.r) >= 0 && byR(p.r)) // un surgelé ou une conserve d'abord par son rayon (cabillaud surgelé ≠ cabillaud frais)
    || SHELF_TABLE.find(x => x.g && x.g.indexOf(p.g) >= 0) || byR(p.r)
    || (p.stock ? SHELF_TABLE.find(x => x.key === 'divers') : SHELF_TABLE.find(x => x.key === 'frais'));
}
/* Jours de conservation : produit, lieu (placard / frigo / congel), état (fermé, ouvert, cuit) */
function shelfLife(p, place, stateKind) {
  const row = shelfRow(p); place = place || row.place;
  if (stateKind === 'cooked' && row.cooked != null) return row.cooked;
  if (stateKind === 'open' && row.open != null) return row.open;
  if (stateKind === 'thawed') return 0;
  if (place === row.place && row.perId && p && row.perId[p.id] != null) return row.perId[p.id];
  if (place === 'congel') return row.days.congel != null ? row.days.congel : (row.freeze || 90);
  const base = row.days[place] != null ? row.days[place] : row.days[row.place];
  return base != null ? base : 30;
}
function shelfIsBase(p) { return !!p && !p.cat && (SHELF_BASE_G.indexOf(p.g) >= 0 || p.g === 'epice'); }
if (typeof module !== 'undefined') module.exports = { SHELF_LONG_R, SHELF_TABLE, SHELF_BASE_G, SHELF_CATS, SHELF_PLACES, shelfRow, shelfLife, shelfIsBase };
