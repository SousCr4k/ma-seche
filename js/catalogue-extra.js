/* Compléments de fiche produit (V2).
 * x : [sucres, acides gras saturés, fibres, sel] pour 100 g — VALEURS MOYENNES ESTIMÉES
 * nova : degré de transformation estimé (1 brut → 4 ultra-transformé)
 * al : allergènes probables (estimés d'après le type de produit)
 * Les vraies valeurs, ingrédients, origine et photo arrivent avec un scan Open Food Facts.
 */
const EXTRA = {
  /* V5.5 (R-01) */ 'haricots-rouges': { x: [0.5, 0.1, 6, 0.3], nova: 3 }, chicons: { x: [1, 0, 1.2, 0], nova: 1, origin: 'Belgique' }, 'patate-douce': { x: [4.2, 0, 3, 0.1], nova: 1 }, edamame: { x: [2, 0.6, 5, 0], nova: 1, al: ['soja'] }, 'chou-rouge': { x: [3.8, 0, 2.5, 0], nova: 1 },
  banane: { x: [17, 0.1, 2, 0], nova: 1 }, pomme: { x: [10, 0, 2.4, 0], nova: 1 }, gala: { x: [10, 0, 2.4, 0], nova: 1 },
  mandarine: { x: [9, 0, 1.8, 0], nova: 1 }, orange: { x: [8.5, 0, 2, 0], nova: 1 }, citron: { x: [2.5, 0, 0.3, 0], nova: 1 },
  courgette: { x: [1.7, 0.1, 1.1, 0], nova: 1 }, poivron: { x: [4.5, 0, 1.8, 0], nova: 1 }, tomcerise: { x: [2.8, 0, 1.3, 0], nova: 1 },
  concombre: { x: [1.5, 0, 0.6, 0], nova: 1 }, carotte: { x: [5, 0, 2.7, 0.1], nova: 1 }, champi: { x: [0.4, 0, 1.2, 0], nova: 1, origin: 'Belgique (indiqué dans le nom)' },
  'brocoli-f': { x: [1.5, 0.1, 2.6, 0], nova: 1 }, 'poireau-f': { x: [3, 0, 2.2, 0], nova: 1 }, pdt: { x: [0.8, 0, 1.5, 0], nova: 1 }, 'pdt-nicola': { x: [0.8, 0, 1.5, 0], nova: 1 },
  'haricot-pr': { x: [2, 0, 3, 0], nova: 1 }, aubergine: { x: [3, 0, 3, 0], nova: 1 }, oignon: { x: [5, 0, 1.7, 0], nova: 1 }, ail: { x: [1, 0.1, 2, 0], nova: 1 },
  'pain-harrys': { x: [4, 0.6, 6.5, 1.0], nova: 4, al: ['gluten'] }, 'toast-complet': { x: [3.5, 0.5, 6.5, 1.1], nova: 4, al: ['gluten'] },
  'baguette-grise': { x: [2, 0.4, 5, 1.2], nova: 3, al: ['gluten'] }, 'pain-boerkens': { x: [2.5, 0.5, 7, 1.0], nova: 3, al: ['gluten'] },
  'poulet-filet': { x: [0, 0.5, 0, 0.2], nova: 1 }, 'poulet-aig': { x: [0, 0.5, 0, 0.2], nova: 1 }, 'poulet-cubes': { x: [0, 0.5, 0, 0.2], nova: 1 },
  'poulet-cuisse': { x: [0, 1.5, 0, 0.2], nova: 1 }, dinde: { x: [0, 0.4, 0, 0.15], nova: 1 }, boeuf5: { x: [0, 2.2, 0, 0.15], nova: 1 },
  saumon: { x: [0, 2.5, 0, 0.15], nova: 1, al: ['poisson'] }, sebaste: { x: [0, 0.4, 0, 0.2], nova: 1, al: ['poisson'] }, 'cabillaud-f': { x: [0, 0.1, 0, 0.2], nova: 1, al: ['poisson'] },
  oeufs6: { x: [0.4, 2.8, 0, 0.35], nova: 1, al: ['œufs'] }, oeufs10: { x: [0.4, 2.8, 0, 0.35], nova: 1, al: ['œufs'] }, oeufs12: { x: [0.4, 2.8, 0, 0.35], nova: 1, al: ['œufs'] },
  'ff-maigre': { x: [4, 0.1, 0, 0.1], nova: 1, al: ['lait'] }, 'ff-bio': { x: [4, 0.1, 0, 0.1], nova: 1, al: ['lait'] },
  skyr: { x: [4, 0.1, 0, 0.1], nova: 1, al: ['lait'] }, 'skyr-arla': { x: [4, 0.1, 0, 0.1], nova: 1, al: ['lait'] },
  yaourt: { x: [5.5, 0.1, 0, 0.15], nova: 1, al: ['lait'] }, grec: { x: [4, 1.3, 0, 0.1], nova: 1, al: ['lait'] },
  lait: { x: [4.8, 1, 0, 0.1], nova: 1, al: ['lait'], origin: 'Belgique (indiqué dans le nom)' }, 'lait-sl': { x: [4.8, 1, 0, 0.1], nova: 1, al: ['lait'] },
  tofu: { x: [0.5, 1.1, 0.5, 0.02], nova: 3, al: ['soja'] }, 'tofu-lam': { x: [1, 1.2, 1, 0.8], nova: 3, al: ['soja'] }, tempeh: { x: [1, 2.2, 6, 0.02], nova: 3, al: ['soja'] },
  spaghetti: { x: [3.5, 0.3, 3, 0], nova: 1, al: ['gluten'] }, pipe: { x: [3.5, 0.3, 3, 0], nova: 1, al: ['gluten'] }, 'penne-compl': { x: [3, 0.5, 8, 0], nova: 1, al: ['gluten'] },
  basmati: { x: [0.3, 0.2, 1, 0], nova: 1 }, jasmin: { x: [0.3, 0.2, 1, 0], nova: 1 },
  'couscous-compl': { x: [2, 0.4, 8, 0], nova: 1, al: ['gluten'] }, couscous: { x: [2, 0.3, 3, 0], nova: 1, al: ['gluten'] },
  boulgour: { x: [0.5, 0.2, 8, 0], nova: 1, al: ['gluten'] }, polenta: { x: [0.5, 0.2, 2, 0], nova: 1 }, quinoa: { x: [2, 0.7, 7, 0], nova: 1 },
  'lent-corail': { x: [2, 0.2, 11, 0.05], nova: 1 }, 'lent-vertes': { x: [2, 0.2, 11, 0.05], nova: 1 }, 'lent-rouges-bio': { x: [2, 0.2, 11, 0.05], nova: 1 },
  avoine: { x: [1, 1.3, 10, 0], nova: 1, al: ['gluten (avoine)'] }, 'avoine-bio': { x: [1, 1.3, 10, 0], nova: 1, al: ['gluten (avoine)'] }, 'avoine-quaker': { x: [1, 1.3, 10, 0], nova: 1, al: ['gluten (avoine)'] },
  pb: { x: [5, 9, 8, 0.02], nova: 1, al: ['arachides'] },
  pchiche: { x: [0.5, 0.3, 6, 0.5], nova: 3 }, 'pchiche-bio': { x: [0.5, 0.3, 6, 0.5], nova: 3 }, hblancs: { x: [5, 0.1, 4, 0.6], nova: 4 },
  maquereau: { x: [2.5, 3, 0, 0.9], nova: 3, al: ['poisson'] }, sardines: { x: [0, 3, 0, 0.7], nova: 3, al: ['poisson'] }, 'sardines-dlz': { x: [0, 2.5, 0, 0.8], nova: 3, al: ['poisson'] },
  'tomates-cubes': { x: [3, 0, 1, 0.1], nova: 3 }, pulpe: { x: [3.5, 0, 1.2, 0.1], nova: 3 }, passata: { x: [4, 0, 1.2, 0.05], nova: 3 }, mais: { x: [5, 0.2, 3, 0.6], nova: 3 },
  'huile-ev': { x: [0, 15, 0, 0], nova: 2 }, 'huile-cul': { x: [0, 15, 0, 0], nova: 2 }, 'huile-tourn': { x: [0, 11, 0, 0], nova: 2 },
  balsamique: { x: [17, 0, 0, 0], nova: 2, al: ['sulfites'] }, sel: { x: [0, 0, 0, 99], nova: 2 }, poivre: { x: [0.6, 1.4, 25, 0.05], nova: 1 },
  'ail-gran': { x: [2, 0.3, 9, 0.1], nova: 1 }, curry: { x: [3, 2, 33, 0.1], nova: 1, al: ['moutarde (traces possibles)'] }, cumin: { x: [2, 1.5, 10, 0.4], nova: 1 },
  paprika: { x: [10, 2, 35, 0.1], nova: 1 }, herbes: { x: [5, 2, 40, 0.1], nova: 1 }, cannelle: { x: [2, 0.3, 53, 0], nova: 1 },
  moutarde: { x: [3, 0.6, 4, 5.5], nova: 3, al: ['moutarde'] }, soja: { x: [3, 0, 0.8, 15], nova: 3, al: ['soja', 'gluten (blé)'] }, laurier: { x: [0, 0, 0, 0], nova: 1 },
  cacahuete: { x: [4, 7, 8, 0], nova: 1, al: ['arachides'] }, amandes: { x: [4, 4, 12, 0], nova: 1, al: ['fruits à coque'] },
  noix: { x: [2.6, 6, 6.7, 0], nova: 1, al: ['fruits à coque'] }, tournesol: { x: [2.6, 4.5, 8.6, 0], nova: 1 },
  'colin-s': { x: [0, 0.2, 0, 0.25], nova: 1, al: ['poisson'] }, 'pangasius-s': { x: [0, 0.3, 0, 0.2], nova: 1, al: ['poisson'] }, 'crevettes-s': { x: [0, 0.2, 0, 0.6], nova: 1, al: ['crustacés'] }, 'thon-nat': { x: [0, 0.3, 0, 0.8], nova: 1, al: ['poisson'] }, 'maquereau-nat': { x: [0, 3, 0, 0.9], nova: 1, al: ['poisson'] }, 'cabillaud-s': { x: [0, 0.1, 0, 0.2], nova: 1, al: ['poisson'] }, 'cabillaud-s675': { x: [0, 0.1, 0, 0.2], nova: 1, al: ['poisson'] },
  'hv-s': { x: [2, 0, 3, 0], nova: 1 }, 'brocoli-s': { x: [1.5, 0.1, 2.6, 0], nova: 1 }, 'choufleur-s': { x: [2, 0, 2, 0], nova: 1 }, 'choux-bxl-s': { x: [3.8, 0.1, 2.2, 0], nova: 1 }, 'carotte-s': { x: [5, 0, 2.7, 0.1], nova: 1 },
  'pois-s': { x: [4.5, 0.1, 5, 0], nova: 1 }, 'epinard-s': { x: [0.4, 0.1, 2.2, 0.1], nova: 1 }, 'poireau-s': { x: [3, 0, 2.2, 0], nova: 1 }, 'oignon-s': { x: [5, 0, 1.7, 0], nova: 1 },
  'champi-s': { x: [0.4, 0, 1.2, 0], nova: 1 }, 'butternut-s': { x: [2.5, 0, 2, 0], nova: 1 }, 'framboise-s': { x: [4.5, 0, 6, 0], nova: 1 }, 'fruitsrouges-s': { x: [6, 0, 4, 0], nova: 1 }
};

const KNOWN_BRANDS = ['Harrys', 'Boerkens', 'Arla', 'Cocagne', 'Heinz', 'Bonduelle', 'Santa Maria', 'Quaker', 'Delhaize'];
function brandOf(pr) {
  const n = pr.n || '';
  for (const b of KNOWN_BRANDS) if (n.indexOf(b) === 0) return b;
  return 'Delhaize';
}
const NOVA_TXT = {
  1: 'Brut ou peu transformé',
  2: 'Ingrédient culinaire (huile, sel…)',
  3: 'Transformé (conserve, pain, fromage…)',
  4: 'Ultra-transformé'
};
const RAYON_EMOJI = { fl: '🥦', pain: '🍞', viande: '🍗', poisson: '🐟', cremerie: '🥛', vege: '🌱', feculents: '🍝', conserves: '🥫', epices: '🧂', petitdej: '🥣', noix: '🥜', surgeles: '❄️', mesaliments: '⭐' };
