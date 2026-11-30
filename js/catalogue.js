/* Catalogue Delhaize — relevé le 28/11/2026, liens directs et corrections vérifiés le 30/11/2026
 * url : lien direct vers la page produit delhaize.be (vérifié)
 * Champs :
 *  id, n (nom), r (rayon), u (format affiché), pk (grammes utilisables par paquet),
 *  pr (prix €), st ('v' = prix vu sur delhaize.be, 'e' = estimé), sn (note sur le prix),
 *  ns (Nutri-Score affiché ou null), g (groupe d'équivalence), key ('p' protéines, 'c' glucides, 'w' poids),
 *  m [kcal, prot, gluc, lip] pour 100 g (cru / sec / égoutté selon le cas) — VALEURS MOYENNES ESTIMÉES,
 *  cf (facteur cru→cuit), ed (part comestible), unit (g comestibles par pièce) + unitLabel,
 *  stock (produit de garde), sp ('fl' fruits & légumes frais, 'pb' gamme végétale Delhaize),
 *  promo (promo vue le 28/11), src (clé de la page source), cold (périssable frais).
 */
const CATALOGUE_DATE = '2026-11-28';

const SOURCES = {
  legumes: 'https://www.delhaize.be/nl/shop/Verse-groenten-en-fruit/Verse-groenten/c/v2FRUVEG',
  fruits: 'https://www.delhaize.be/nl/shop/Verse-groenten-en-fruit/Vers-fruit/c/v2FRUFRU',
  pain: 'https://www.delhaize.be/fr/c/v2BAK',
  volaille: 'https://www.delhaize.be/fr/shop/Viandes-poissons-et-produits-vegetariens/Volaille/c/v2MEAPOU',
  poisson: 'https://www.delhaize.be/fr/shop/Viandes-poissons-et-produits-vegetariens/Poissonnerie/c/v2MEAFIS',
  oeufs: 'https://www.delhaize.be/fr/shop/Cremerie-fromage-et-alternatives-vegetales/Oeufs/c/v2DAIEGG',
  yaourts: 'https://www.delhaize.be/fr/shop/Cremerie-fromage-et-alternatives-vegetales/Yaourts-et-alternatives-vegetales/Nature/c/v2DAIYOGPLA',
  yaourts2: 'https://www.delhaize.be/fr/shop/Cremerie-fromage-et-alternatives-vegetales/Yaourts-et-alternatives-vegetales/c/v2DAIYOG',
  lait: 'https://www.delhaize.be/fr/shop/Cremerie-fromage-et-alternatives-vegetales/Lait/c/v2DAIMIL',
  tofu: 'https://www.delhaize.be/fr/shop/Viandes-poissons-et-produits-vegetariens/Vegetarien/Tofu-tempeh-et-seitan/c/v2MEAVEGTOF',
  feculents: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Pates-riz-et-autres-feculents/c/v2SALPAS',
  grains: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Pates-riz-et-autres-feculents/Grains/c/v2SALPASGRA',
  lentilles: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Pates-riz-et-autres-feculents/Lentilles-pois-et-haricots/c/v2SALPASLEN',
  petitdej: 'https://www.delhaize.be/fr/shop/Epicerie-sucree/Petit-dejeuner/c/v2SWEBRE',
  tartinables: 'https://www.delhaize.be/fr/shop/Epicerie-sucree/Petit-dejeuner/Tartinables/c/v2SWEBRESPR',
  conserves: 'https://www.delhaize.be/fr/shop/Conserves/Legumes-en-conserve/c/v2CANVEG',
  poissonsConserve: 'https://www.delhaize.be/fr/shop/Conserves/Poissons-en-conserve/c/v2CANFIS',
  huiles: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Huiles-et-vinaigres/c/v2SALOIL',
  epices: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Epices/c/v2SALSPI',
  noix: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Noix-et-fruits-secs/c/v2SALDRY',
  surgLeg: 'https://www.delhaize.be/fr/shop/Surgeles/Legumes-soupes-et-epices-surgeles/c/v2FROVEG',
  surgPoisson: 'https://www.delhaize.be/fr/shop/Surgeles/Viandes-et-poissons/c/v2FROMEA',
  surgeles: 'https://www.delhaize.be/fr/c/v2FRO'
};

const RAYONS = [
  { id: 'fl', n: 'Fruits & légumes' },
  { id: 'pain', n: 'Boulangerie' },
  { id: 'viande', n: 'Volaille' },
  { id: 'poisson', n: 'Poissonnerie' },
  { id: 'cremerie', n: 'Crèmerie & œufs' },
  { id: 'vege', n: 'Végétarien (tofu)' },
  { id: 'feculents', n: 'Pâtes, riz, céréales, légumineuses' },
  { id: 'conserves', n: 'Conserves' },
  { id: 'epices', n: 'Huiles, épices, condiments' },
  { id: 'petitdej', n: 'Petit-déjeuner & tartinables' },
  { id: 'noix', n: 'Noix & graines' },
  { id: 'surgeles', n: 'Surgelés' }
];

/* Groupes d'équivalence pour le bouton « Produit en rupture » */
const GROUP_ALTS = {
  'volaille': ['volaille', 'poisson-blanc'],
  'poisson-blanc': ['poisson-blanc', 'volaille'],
  'poisson-gras': ['poisson-gras', 'poisson-gras-conserve'],
  'poisson-gras-conserve': ['poisson-gras-conserve', 'poisson-gras'],
  'oeufs': ['oeufs'],
  'laitier-maigre': ['laitier-maigre', 'yaourt'],
  'yaourt': ['yaourt', 'laitier-maigre'],
  'lait': ['lait'],
  'tofu': ['tofu', 'lentilles', 'legum-conserve'],
  'lentilles': ['lentilles', 'legum-conserve'],
  'legum-conserve': ['legum-conserve', 'lentilles'],
  'pates': ['pates', 'pates-completes', 'couscous', 'boulgour'],
  'pates-completes': ['pates-completes', 'pates', 'boulgour', 'couscous'],
  'riz': ['riz', 'boulgour', 'couscous', 'quinoa'],
  'couscous': ['couscous', 'boulgour', 'polenta'],
  'boulgour': ['boulgour', 'couscous', 'quinoa'],
  'polenta': ['polenta', 'couscous', 'pdt'],
  'quinoa': ['quinoa', 'boulgour', 'couscous'],
  'pdt': ['pdt', 'polenta', 'couscous'],
  'pain': ['pain'],
  'avoine': ['avoine'],
  'legume': ['legume', 'legume-frais'],
  'legume-frais': ['legume-frais', 'legume'],
  'fruit': ['fruit'],
  'fruit-surgele': ['fruit-surgele', 'fruit'],
  'tomate': ['tomate'],
  'huile': ['huile'],
  'noix': ['noix', 'olea'],
  'olea': ['olea', 'noix'],
  'epice': ['epice'],
  'condiment': ['condiment']
};

function p(o) { return o; }

const CATALOGUE = [
  /* ---------- FRUITS & LÉGUMES FRAIS ---------- */
  p({ id: 'banane', url: 'https://www.delhaize.be/fr/shop/Fruits-et-legumes-frais/Fruits-frais/Bananes/Bananes/p/F2021012500075590000', n: 'Delhaize Bananes', r: 'fl', u: '1 kg', pk: 1000, pr: 1.29, st: 'v', ns: 'A', g: 'fruit', key: 'w', m: [90, 1.1, 20, 0.3], ed: 0.65, unit: 120, unitLabel: 'banane', sp: 'fl', src: 'fruits' }),
  p({ id: 'pomme', url: 'https://www.delhaize.be/fr/shop/Fruits-et-legumes-frais/Fruits-frais/Pommes-et-poires/Pommes/Pommes-droles-Emballe/p/F2017071900003540000', b: 'pomme', n: 'Delhaize Pommes drôles (sachet)', r: 'fl', u: '1,5 kg', pk: 1500, pr: 2.09, st: 'v', ns: 'A', g: 'fruit', key: 'w', m: [52, 0.3, 12, 0.2], ed: 0.9, unit: 140, unitLabel: 'pomme', sp: 'fl', src: 'fruits' }),
  p({ id: 'gala', b: 'pomme', n: 'Pommes Royal Gala ×6', r: 'fl', u: '850 g', pk: 850, pr: 2.49, st: 'v', ns: 'A', g: 'fruit', key: 'w', m: [52, 0.3, 12, 0.2], ed: 0.9, unit: 130, unitLabel: 'pomme', sp: 'fl', src: 'fruits' }),
  p({ id: 'mandarine', n: 'Mandarines (vrac)', r: 'fl', u: '100 g (vrac)', pk: 100, pr: 0.49, st: 'v', ns: 'A', g: 'fruit', key: 'w', m: [47, 0.8, 10, 0.3], ed: 0.75, unit: 60, unitLabel: 'mandarine', sp: 'fl', src: 'fruits' }),
  p({ id: 'orange', n: 'Oranges à couteau ×4', r: 'fl', u: '1 kg', pk: 1000, pr: 3.29, st: 'v', ns: 'A', g: 'fruit', key: 'w', m: [47, 0.9, 9, 0.2], ed: 0.7, unit: 175, unitLabel: 'orange', sp: 'fl', src: 'fruits' }),
  p({ id: 'citron', url: 'https://www.delhaize.be/fr/shop/Fruits-et-legumes-frais/Fruits-frais/Agrumes/Citrons/Citron/p/F2020032400055500000', n: 'Delhaize Citron', r: 'fl', u: '1 pièce', pk: 40, pr: 0.69, st: 'v', ns: 'A', g: 'condiment', key: 'w', m: [29, 0.4, 7, 0.2], sp: 'fl', src: 'fruits', note: 'Poids de jus estimé (~40 g/citron).' }),
  p({ id: 'courgette', url: 'https://www.delhaize.be/fr/shop/Fruits-et-legumes-frais/Legumes-frais/Aubergines-courgettes-concombres-et-poivrons/Courgettes/Courgette/p/F2020032400055530000', n: 'Delhaize Courgette', r: 'fl', u: '1 pièce (~300 g)', pk: 300, pr: 0.85, st: 'v', ns: 'A', g: 'legume-frais', key: 'w', m: [17, 1.2, 2.1, 0.3], sp: 'fl', src: 'legumes', note: 'Prix vu ; poids par pièce estimé.' }),
  p({ id: 'poivron', url: 'https://www.delhaize.be/fr/shop/Fruits-et-legumes-frais/Legumes-frais/Aubergines-courgettes-concombres-et-poivrons/Poivrons/Poivron-Rouge/p/F2020032400055550000', n: 'Delhaize Poivron rouge', r: 'fl', u: '1 pièce (~170 g)', pk: 150, pr: 0.99, st: 'v', ns: 'A', g: 'legume-frais', key: 'w', m: [31, 1, 6, 0.3], sp: 'fl', src: 'legumes', note: 'Prix vu ; poids par pièce estimé.' }),
  p({ id: 'tomcerise', n: 'Tomates cerises', r: 'fl', u: '250 g', pk: 250, pr: 0.99, st: 'v', ns: 'A', g: 'legume-frais', key: 'w', m: [20, 0.9, 3, 0.2], sp: 'fl', src: 'legumes' }),
  p({ id: 'concombre', n: 'Concombre', r: 'fl', u: '1 pièce (~350 g)', pk: 350, pr: 0.99, st: 'v', ns: 'A', g: 'legume-frais', key: 'w', m: [12, 0.6, 2, 0.1], sp: 'fl', src: 'legumes', note: 'Prix vu ; poids par pièce estimé.' }),
  p({ id: 'carotte', n: 'Carottes', r: 'fl', u: '1 kg', pk: 900, pr: 1.49, st: 'v', ns: 'A', g: 'legume-frais', key: 'w', m: [36, 0.8, 7.5, 0.2], sp: 'fl', src: 'legumes' }),
  p({ id: 'champi', n: 'Champignons blancs belges', r: 'fl', u: '500 g', pk: 500, pr: 1.89, st: 'v', ns: 'A', g: 'legume-frais', key: 'w', m: [22, 3, 0.5, 0.3], sp: 'fl', promo: '2e à −50 %', src: 'legumes' }),
  p({ id: 'brocoli-f', b: 'brocoli', n: 'Brocoli', r: 'fl', u: '1 pièce (~400 g)', pk: 320, pr: 1.35, st: 'v', ns: 'A', g: 'legume-frais', key: 'w', m: [34, 2.8, 4, 0.4], sp: 'fl', src: 'legumes', note: 'Prix vu ; poids par pièce estimé.' }),
  p({ id: 'poireau-f', n: 'Botte de poireaux', r: 'fl', u: '1 botte (~600 g)', pk: 420, pr: 2.29, st: 'v', ns: 'A', g: 'legume-frais', key: 'w', m: [31, 1.5, 5, 0.3], sp: 'fl', src: 'legumes', note: 'Prix vu ; poids estimé.' }),
  p({ id: 'pdt', url: 'https://www.delhaize.be/fr/shop/Fruits-et-legumes-frais/Legumes-frais/Pommes-de-terre/Pommes-de-terre-a-chair-ferme/Pommes-de-terre-Chair-ferme-Emballees/p/F2009111600377730000', b: 'pdt', n: 'Delhaize Pommes de terre chair ferme', r: 'fl', u: '2 kg', pk: 1700, pr: 3.99, st: 'v', ns: 'A', g: 'pdt', key: 'c', m: [80, 2, 17, 0.1], sp: 'fl', src: 'legumes', note: '2 kg achetés ≈ 1,7 kg épluchés.' }),
  p({ id: 'pdt-nicola', b: 'pdt', n: 'Pommes de terre Nicola', r: 'fl', u: '2 kg', pk: 1700, pr: 3.99, st: 'v', ns: 'A', g: 'pdt', key: 'c', m: [80, 2, 17, 0.1], sp: 'fl', src: 'legumes' }),
  p({ id: 'haricot-pr', n: 'Haricots princesse', r: 'fl', u: '500 g', pk: 480, pr: 2.39, st: 'v', ns: 'A', g: 'legume-frais', key: 'w', m: [31, 1.8, 4.5, 0.2], sp: 'fl', src: 'legumes' }),
  p({ id: 'aubergine', n: 'Aubergine', r: 'fl', u: '1 pièce (~300 g)', pk: 280, pr: 0.99, st: 'v', ns: 'A', g: 'legume-frais', key: 'w', m: [24, 1, 3.5, 0.2], sp: 'fl', src: 'legumes', note: 'Prix vu ; poids estimé.' }),
  p({ id: 'oignon', n: 'Oignons jaunes', r: 'fl', u: '1 kg', pk: 900, pr: 1.49, st: 'e', sn: 'Prix non relevé en ligne (estimé).', ns: 'A', g: 'legume-frais', key: 'w', m: [40, 1.2, 8, 0.2], sp: 'fl', src: 'legumes' }),
  p({ id: 'ail', n: 'Ail (filet de 3 têtes)', r: 'fl', u: '~150 g', pk: 130, pr: 1.19, st: 'e', sn: 'Prix non relevé en ligne (estimé).', ns: 'A', g: 'condiment', key: 'w', m: [130, 6, 26, 0.5], stock: true, sp: 'fl', src: 'legumes' }),

  /* ---------- BOULANGERIE ---------- */
  p({ id: 'pain-harrys', b: 'pain-tranche', n: 'Harrys Pain extra moelleux complet', r: 'pain', u: '500 g', pk: 500, pr: 2.39, st: 'v', ns: 'A', g: 'pain', key: 'c', m: [245, 9, 43, 3.5], unit: 28, unitLabel: 'tranche', src: 'pain' }),
  p({ id: 'toast-complet', b: 'pain-tranche', n: 'Delhaize Pain toast complet', r: 'pain', u: '250 g', pk: 250, pr: 1.19, st: 'v', ns: 'B', g: 'pain', key: 'c', m: [250, 9.5, 44, 3.5], unit: 25, unitLabel: 'tranche', src: 'pain' }),
  p({ id: 'baguette-grise', n: 'Delhaize Baguette grise', r: 'pain', u: '300 g', pk: 300, pr: 1.79, st: 'v', ns: 'A', g: 'pain', key: 'c', m: [245, 9, 45, 2], src: 'pain' }),
  p({ id: 'pain-boerkens', n: 'Boerkens Pain intégral', r: 'pain', u: '600 g', pk: 600, pr: 3.15, st: 'v', ns: 'A', g: 'pain', key: 'c', m: [240, 9.5, 41, 3], unit: 30, unitLabel: 'tranche', src: 'pain' }),

  /* ---------- VOLAILLE ---------- */
  p({ id: 'poulet-filet', url: 'https://www.delhaize.be/fr/shop/Viandes-poissons-et-produits-vegetariens/Volaille/Poulet/Decoupe-de-poulet/Filet-de-poitrine-Poulet/p/F2012073100286900000', b: 'poulet-blanc', n: 'Delhaize Filet de poitrine de poulet', r: 'viande', u: '600 g', pk: 600, pr: 7.80, st: 'v', ns: 'A', g: 'volaille', key: 'p', m: [112, 23.5, 0, 1.8], cf: 0.75, cold: true, src: 'volaille' }),
  p({ id: 'poulet-aig', url: 'https://www.delhaize.be/fr/shop/Viandes-poissons-et-produits-vegetariens/Volaille/Poulet/Decoupe-de-poulet/Aiguillettes-Poulet/p/F2019081300042310000', b: 'poulet-blanc', n: 'Delhaize Aiguillettes de poulet', r: 'viande', u: '± 500 g', pk: 500, pr: 6.15, st: 'v', ns: 'A', g: 'volaille', key: 'p', m: [112, 23.5, 0, 1.8], cf: 0.75, cold: true, src: 'volaille', note: 'Poids variable (12,29 €/kg).' }),
  p({ id: 'poulet-cubes', url: 'https://www.delhaize.be/fr/shop/Viandes-poissons-et-produits-vegetariens/Volaille/Poulet/Decoupe-de-poulet/Cubes-de-filet-Poulet/p/F2019081300042380000', b: 'poulet-blanc', n: 'Delhaize Cubes de filet de poulet', r: 'viande', u: '± 400 g', pk: 400, pr: 5.60, st: 'v', ns: 'A', g: 'volaille', key: 'p', m: [112, 23.5, 0, 1.8], cf: 0.75, cold: true, src: 'volaille', note: 'Poids variable (13,99 €/kg).' }),
  p({ id: 'poulet-cuisse', url: 'https://www.delhaize.be/fr/shop/Viandes-poissons-et-produits-vegetariens/Volaille/Poulet/Decoupe-de-poulet/Poulet-Filet-de-cuisse/p/F2019081300042320000', n: 'Delhaize Filet de cuisse de poulet', r: 'viande', u: '± 400 g', pk: 400, pr: 5.20, st: 'v', ns: 'A', g: 'volaille', key: 'p', m: [125, 19.5, 0, 5.2], cf: 0.75, cold: true, src: 'volaille', note: 'Poids variable (12,99 €/kg).' }),
  p({ id: 'dinde', url: 'https://www.delhaize.be/fr/shop/Viandes-poissons-et-produits-vegetariens/Volaille/Dinde/Decoupe-de-dinde/Escalopes-Dinde/p/F1993022600239300000', n: 'Delhaize Escalopes de dinde', r: 'viande', u: '± 385 g', pk: 385, pr: 4.81, st: 'v', ns: 'A', g: 'volaille', key: 'p', m: [107, 23.5, 0, 1.3], cf: 0.75, cold: true, src: 'volaille', note: 'Poids variable (12,49 €/kg).' }),

  /* ---------- POISSONNERIE (frais) ---------- */
  p({ id: 'saumon', n: 'Filet de saumon avec peau', r: 'poisson', u: '± 260 g', pk: 260, pr: 5.51, st: 'v', ns: 'A', g: 'poisson-gras', key: 'p', m: [200, 20, 0, 13], cf: 0.8, cold: true, src: 'poisson', note: 'Poids variable (21,19 €/kg).' }),
  p({ id: 'sebaste', n: 'Filet de sébaste', r: 'poisson', u: '± 220 g', pk: 220, pr: 5.72, st: 'v', ns: 'A', g: 'poisson-blanc', key: 'p', m: [90, 18.5, 0, 1.8], cf: 0.8, cold: true, promo: '−20 %', src: 'poisson', note: 'Poids variable (25,99 €/kg).' }),
  p({ id: 'cabillaud-f', n: 'Filet de cabillaud frais', r: 'poisson', u: '± 330 g', pk: 330, pr: 10.23, st: 'v', ns: 'A', g: 'poisson-blanc', key: 'p', m: [77, 17.8, 0, 0.7], cf: 0.8, cold: true, src: 'poisson' }),

  /* ---------- CRÈMERIE & ŒUFS ---------- */
  p({ id: 'oeufs6', url: 'https://www.delhaize.be/fr/shop/Cremerie-fromage-et-alternatives-vegetales/Oeufs/Oeufs-frais/oeufs-Medium-Plein-air/p/F2010083100116000000', b: 'oeufs', n: 'Delhaize Œufs medium plein air ×6', r: 'cremerie', u: '6 pièces', pk: 300, pr: 2.09, st: 'v', ns: 'A', g: 'oeufs', key: 'p', m: [140, 12.7, 0.5, 9.8], unit: 50, unitLabel: 'œuf', src: 'oeufs' }),
  p({ id: 'oeufs10', url: 'https://www.delhaize.be/fr/shop/Cremerie-fromage-et-alternatives-vegetales/Oeufs/Oeufs-frais/oeufs-au-sol-Mix-calibre-10pc/p/F2022083100106340000', b: 'oeufs', n: 'Delhaize Œufs au sol ×10', r: 'cremerie', u: '10 pièces', pk: 500, pr: 3.49, st: 'v', ns: 'A', g: 'oeufs', key: 'p', m: [140, 12.7, 0.5, 9.8], unit: 50, unitLabel: 'œuf', src: 'oeufs' }),
  p({ id: 'oeufs12', b: 'oeufs', n: 'Œufs bruns larges ×12', r: 'cremerie', u: '12 pièces', pk: 690, pr: 4.29, st: 'v', ns: 'A', g: 'oeufs', key: 'p', m: [140, 12.7, 0.5, 9.8], unit: 57, unitLabel: 'œuf', src: 'oeufs' }),
  p({ id: 'ff-maigre', url: 'https://www.delhaize.be/fr/shop/Cremerie-fromage-et-alternatives-vegetales/Yaourts-et-alternatives-vegetales/Nature/Fromage-frais-nature/Fromage-frais-Maigre/p/F2016122000141400000', b: 'ff', n: 'Delhaize Fromage frais maigre', r: 'cremerie', u: '500 g', pk: 500, pr: 1.02, st: 'v', ns: 'A', g: 'laitier-maigre', key: 'p', m: [50, 7.5, 4, 0.2], src: 'yaourts' }),
  p({ id: 'ff-bio', b: 'ff', n: 'Delhaize Fromage frais maigre 0 % bio', r: 'cremerie', u: '500 g', pk: 500, pr: 1.89, st: 'v', ns: 'A', g: 'laitier-maigre', key: 'p', m: [48, 7.5, 4, 0.1], src: 'yaourts' }),
  p({ id: 'skyr', url: 'https://www.delhaize.be/fr/shop/Cremerie-fromage-et-alternatives-vegetales/Yaourts-et-alternatives-vegetales/Skyr-kefir-et-yaourt-turc/Skyr-Yaourt-Nature/p/F2019122700049010000', b: 'skyr', n: 'Delhaize Skyr nature', r: 'cremerie', u: '500 g', pk: 500, pr: 1.45, st: 'v', ns: null, g: 'laitier-maigre', key: 'p', m: [62, 10.5, 4, 0.2], src: 'yaourts2' }),
  p({ id: 'skyr-arla', b: 'skyr', n: 'Arla Skyr nature', r: 'cremerie', u: '450 g', pk: 450, pr: 2.49, st: 'v', ns: 'A', g: 'laitier-maigre', key: 'p', m: [63, 11, 4, 0.2], src: 'yaourts2' }),
  p({ id: 'yaourt', url: 'https://www.delhaize.be/fr/shop/Cremerie-fromage-et-alternatives-vegetales/Yaourts-et-alternatives-vegetales/Nature/Yaourt-nature/Yaourt-Maigre-Nature/p/F2003010700126000000', n: 'Delhaize Yaourt maigre nature', r: 'cremerie', u: '750 g', pk: 750, pr: 1.53, st: 'v', ns: 'A', g: 'yaourt', key: 'p', m: [40, 4.5, 5.5, 0.1], src: 'yaourts' }),
  p({ id: 'grec', n: 'Delhaize Yaourt grec 2 %', r: 'cremerie', u: '500 g', pk: 500, pr: 2.05, st: 'v', ns: 'A', g: 'yaourt', key: 'p', m: [70, 8.5, 4, 2], src: 'yaourts2' }),
  p({ id: 'lait', url: 'https://www.delhaize.be/fr/shop/Cremerie-fromage-et-alternatives-vegetales/Lait/Demi-ecreme/Lait-Demi-ecreme-Belge/p/S2018032200041860099', n: 'Delhaize Lait demi-écrémé belge UHT 6 × 1 L', r: 'cremerie', u: '6 × 1 L', pk: 6000, pr: 7.29, st: 'v', stock: true, uht: true, note: 'Longue conservation fermé. Une brique ouverte : au frigo, à finir en 4 jours.', ns: 'B', g: 'lait', key: 'w', m: [46, 3.3, 4.8, 1.6], src: 'lait' }),
  p({ id: 'lait-sl', n: 'Lait demi-écrémé sans lactose Delhaize (1 L)', r: 'cremerie', u: '1 L', pk: 1000, pr: 1.18, st: 'e', sn: 'Prix déduit du pack 6×1 L à 7,09 € vu en ligne.', ns: 'B', g: 'lait', key: 'w', m: [46, 3.3, 4.8, 1.6], src: 'lait' }),

  /* ---------- VÉGÉTARIEN ---------- */
  p({ id: 'tofu', url: 'https://www.delhaize.be/fr/shop/Regime-specifique/Vegan/Tofu-Vegan-Bio/p/F2025122900243340000', n: 'Delhaize Tofu bio (Plant-Based)', r: 'vege', u: '325 g', pk: 325, pr: 1.49, st: 'v', ns: 'A', g: 'tofu', key: 'p', m: [125, 12.5, 1.5, 7.5], sp: 'pb', src: 'tofu' }),
  p({ id: 'tofu-lam', n: 'Delhaize Tofu lamelles bio', r: 'vege', u: '180 g', pk: 180, pr: 2.85, st: 'v', ns: 'B', g: 'tofu', key: 'p', m: [150, 15, 3, 8.5], sp: 'pb', src: 'tofu' }),
  p({ id: 'tempeh', n: 'Delhaize Tempeh nature bio', r: 'vege', u: '200 g', pk: 200, pr: 3.79, st: 'v', ns: 'A', g: 'tofu', key: 'p', m: [190, 19, 9, 10.8], sp: 'pb', src: 'tofu' }),

  /* ---------- FÉCULENTS & LÉGUMINEUSES (stock) ---------- */
  p({ id: 'spaghetti', b: 'pates-blanches', n: 'Delhaize Spaghetti', r: 'feculents', u: '500 g', pk: 500, pr: 0.89, st: 'v', ns: 'A', g: 'pates', key: 'c', m: [355, 12.5, 71, 1.5], cf: 2.3, stock: true, src: 'feculents' }),
  p({ id: 'pipe', b: 'pates-blanches', n: 'Delhaize Pipe rigate', r: 'feculents', u: '500 g', pk: 500, pr: 1.15, st: 'v', ns: 'A', g: 'pates', key: 'c', m: [355, 12.5, 71, 1.5], cf: 2.3, stock: true, src: 'feculents' }),
  p({ id: 'penne-compl', url: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Pates-riz-et-autres-feculents/Pates/Pates-riche-en-fibre/Pates-Penne-Complet/p/S2021021700511730000', n: 'Delhaize Pâtes penne complètes', r: 'feculents', u: '500 g', pk: 500, pr: 1.29, st: 'v', ns: 'A', g: 'pates-completes', key: 'c', m: [350, 13.5, 64, 2.5], cf: 2.4, stock: true, src: 'feculents' }),
  p({ id: 'basmati', url: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Pates-riz-et-autres-feculents/Riz/Riz-basmati/Riz-Basmati/p/S2018100200120350000', b: 'riz-blanc', n: 'Delhaize Riz basmati', r: 'feculents', u: '1 kg', pk: 1000, pr: 1.84, st: 'v', ns: 'B', g: 'riz', key: 'c', m: [352, 8, 78, 0.8], cf: 2.8, stock: true, src: 'feculents' }),
  p({ id: 'jasmin', url: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Pates-riz-et-autres-feculents/Riz/Riz-thai/Riz-Thai-Jasmin/p/S2018100200120470000', b: 'riz-blanc', n: 'Delhaize Riz thaï jasmin', r: 'feculents', u: '1 kg', pk: 1000, pr: 1.53, st: 'v', ns: 'B', g: 'riz', key: 'c', m: [352, 7.5, 79, 0.6], cf: 2.8, stock: true, src: 'feculents' }),
  p({ id: 'couscous-compl', url: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Pates-riz-et-autres-feculents/Grains/Couscous/Couscous-Complet-Bio/p/S2018080900099130000', n: 'Delhaize Couscous complet bio', r: 'feculents', u: '500 g', pk: 500, pr: 1.99, st: 'v', ns: 'A', g: 'couscous', key: 'c', m: [345, 12.5, 64, 2], cf: 2.3, stock: true, src: 'grains' }),
  p({ id: 'couscous', n: 'Delhaize Couscous cuisson rapide', r: 'feculents', u: '500 g', pk: 500, pr: 1.23, st: 'v', ns: 'A', g: 'couscous', key: 'c', m: [360, 12.5, 72, 1.5], cf: 2.3, stock: true, src: 'grains' }),
  p({ id: 'boulgour', url: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Pates-riz-et-autres-feculents/Grains/Boulgour/Boulgour-Bio/p/S2019120900152750000', n: 'Delhaize Boulgour bio', r: 'feculents', u: '500 g', pk: 500, pr: 1.75, st: 'v', ns: 'A', g: 'boulgour', key: 'c', m: [345, 12, 69, 1.5], cf: 2.5, stock: true, src: 'grains' }),
  p({ id: 'polenta', url: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Pates-riz-et-autres-feculents/Grains/Polenta/Polenta-Precuite/p/S2016030703636080000', n: 'Delhaize Polenta précuite', r: 'feculents', u: '450 g', pk: 450, pr: 1.69, st: 'v', ns: 'A', g: 'polenta', key: 'c', m: [360, 8, 77, 1.2], cf: 4, stock: true, src: 'grains' }),
  p({ id: 'quinoa', n: 'Delhaize Quinoa bio', r: 'feculents', u: '500 g', pk: 500, pr: 3.45, st: 'v', ns: null, g: 'quinoa', key: 'c', m: [365, 14, 62, 6], cf: 2.7, stock: true, src: 'grains' }),
  p({ id: 'lent-corail', b: 'lent-rouge', n: 'Delhaize Lentilles rouges (corail)', r: 'feculents', u: '1 kg', pk: 1000, pr: 2.99, st: 'v', ns: 'A', g: 'lentilles', key: 'p', m: [340, 24, 50, 1.5], cf: 2.4, stock: true, src: 'lentilles' }),
  p({ id: 'lent-vertes', n: 'Delhaize Lentilles vertes', r: 'feculents', u: '1 kg', pk: 1000, pr: 3.99, st: 'v', ns: 'A', g: 'lentilles', key: 'p', m: [330, 24, 48, 1.5], cf: 2.5, stock: true, src: 'lentilles' }),
  p({ id: 'lent-rouges-bio', url: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Pates-riz-et-autres-feculents/Lentilles-pois-et-haricots/Lentilles/Lentilles-Rouge-Bio/p/S2020020300354620000', b: 'lent-rouge', n: 'Delhaize Lentilles rouges bio', r: 'feculents', u: '450 g', pk: 450, pr: 1.66, st: 'v', ns: null, g: 'lentilles', key: 'p', m: [340, 24, 50, 1.5], cf: 2.4, stock: true, src: 'lentilles' }),

  /* ---------- PETIT-DÉJEUNER ---------- */
  p({ id: 'avoine', url: 'https://www.delhaize.be/fr/shop/Epicerie-sucree/Petit-dejeuner/Cereales/Flocons-d-avoine/Flocons-d-avoine/p/S2019062700267940000', b: 'avoine', n: 'Delhaize Flocons d\'avoine', r: 'petitdej', u: '800 g', pk: 800, pr: 1.52, st: 'v', ns: 'A', g: 'avoine', key: 'c', m: [372, 13.5, 59, 7], stock: true, src: 'petitdej' }),
  p({ id: 'avoine-bio', b: 'avoine', n: 'Delhaize Flocons d\'avoine bio', r: 'petitdej', u: '500 g', pk: 500, pr: 1.59, st: 'v', ns: 'A', g: 'avoine', key: 'c', m: [372, 13.5, 59, 7], stock: true, src: 'petitdej' }),
  p({ id: 'avoine-quaker', b: 'avoine', n: 'Quaker Flocons d\'avoine Family Pack', r: 'petitdej', u: '800 g', pk: 800, pr: 2.05, st: 'v', ns: 'A', g: 'avoine', key: 'c', m: [372, 13.5, 59, 7], stock: true, src: 'petitdej' }),
  p({ id: 'pb', url: 'https://www.delhaize.be/fr/shop/Epicerie-sucree/Petit-dejeuner/Tartinables/Pates-a-tartiner/Beurre-de-cacahuetes-100-Bio/p/S2020111800471550000', n: 'Delhaize Beurre de cacahuètes 100 % bio', r: 'petitdej', u: '350 g', pk: 350, pr: 3.15, st: 'v', ns: 'A', g: 'olea', key: 'w', m: [610, 26, 12, 50], stock: true, src: 'tartinables' }),

  /* ---------- CONSERVES ---------- */
  p({ id: 'pchiche', b: 'pchiche', n: 'Delhaize Pois chiches (boîte)', r: 'conserves', u: '240 g égouttés', pk: 240, pr: 0.79, st: 'v', ns: 'A', g: 'legum-conserve', key: 'p', m: [135, 7.5, 18, 2.3], stock: true, src: 'conserves' }),
  p({ id: 'pchiche-bio', b: 'pchiche', n: 'Delhaize Pois chiches bio (boîte)', r: 'conserves', u: '220 g', pk: 220, pr: 1.25, st: 'v', ns: 'A', g: 'legum-conserve', key: 'p', m: [135, 7.5, 18, 2.3], stock: true, src: 'conserves' }),
  p({ id: 'hblancs', n: 'Heinz Haricots blancs sauce tomate', r: 'conserves', u: '420 g', pk: 420, pr: 1.49, st: 'v', ns: 'A', g: 'legum-conserve', key: 'p', m: [85, 4.8, 12.5, 0.3], stock: true, src: 'conserves', note: 'Contient du sucre ajouté : dépannage uniquement.' }),
  p({ id: 'maquereau', url: 'https://www.delhaize.be/fr/shop/Conserves/Poissons-en-conserve/Maquereau-en-conserve/Maquereaux-Filets-Sauce-tomate/p/S2002052700131400000', n: 'Delhaize Filets de maquereau sauce tomate', r: 'conserves', u: '169 g', pk: 169, pr: 1.79, st: 'v', ns: null, g: 'poisson-gras-conserve', key: 'p', m: [185, 14, 3.5, 12.5], stock: true, src: 'poissonsConserve' }),
  p({ id: 'sardines', b: 'sardines', n: 'Cocagne Sardines à l\'huile d\'olive', r: 'conserves', u: '125 g (~90 g égouttées)', pk: 90, pr: 2.99, st: 'v', ns: 'D', g: 'poisson-gras-conserve', key: 'p', m: [210, 24, 0, 12.5], stock: true, src: 'poissonsConserve' }),
  p({ id: 'sardines-dlz', url: 'https://www.delhaize.be/fr/shop/Conserves/Poissons-en-conserve/Sardines-en-conserve/Sardines-Huile-de-tournesol/p/S2023121900737640000', b: 'sardines', n: 'Delhaize Sardines à l\'huile de tournesol', r: 'conserves', u: '125 g (~95 g égouttées)', pk: 95, pr: 1.02, st: 'v', ns: null, g: 'poisson-gras-conserve', key: 'p', m: [207, 21, 0.5, 13], stock: true, src: 'poissonsConserve' }),
  p({ id: 'tomates-cubes', url: 'https://www.delhaize.be/fr/shop/Conserves/Legumes-en-conserve/Tomates-en-conserve/Chair-et-cubes-de-tomates-en-conserve/Tomates-Pelees-Cubes/p/S2017082804174590099', n: 'Delhaize Tomates pelées en cubes 3×400 g', r: 'conserves', u: '3 × 400 g', pk: 1200, pr: 1.77, st: 'v', ns: 'A', g: 'tomate', key: 'w', m: [22, 1.1, 3.5, 0.2], stock: true, src: 'conserves' }),
  p({ id: 'pulpe', url: 'https://www.delhaize.be/fr/shop/Conserves/Legumes-en-conserve/Tomates-en-conserve/Pulpe-et-passata-de-tomates-en-conserve/Pulpe-de-tomates-Basilic/p/S2016042603646820000', n: 'Delhaize Pulpe de tomates basilic', r: 'conserves', u: '400 g', pk: 400, pr: 0.81, st: 'v', ns: 'A', g: 'tomate', key: 'w', m: [25, 1.2, 4, 0.2], stock: true, src: 'conserves' }),
  p({ id: 'passata', n: 'Delhaize Passata rustica bio', r: 'conserves', u: '680 g', pk: 680, pr: 1.99, st: 'v', ns: 'A', g: 'tomate', key: 'w', m: [30, 1.4, 5, 0.2], stock: true, src: 'conserves' }),
  p({ id: 'mais', n: 'Bonduelle Maïs doux crispy', r: 'conserves', u: '285 g', pk: 285, pr: 1.99, st: 'v', ns: 'A', g: 'legume', key: 'w', m: [90, 3, 15, 1.5], stock: true, src: 'conserves' }),

  /* ---------- HUILES, ÉPICES, CONDIMENTS (stock) ---------- */
  p({ id: 'huile-ev', url: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Huiles-et-vinaigres/Huile-d-olive/Huile-d-olive-Vierge-extra-Espagne/p/S2022120200662970000', b: 'olive', n: 'Delhaize Huile d\'olive vierge extra (Espagne)', r: 'epices', u: '1 L', pk: 915, pr: 6.99, st: 'v', ns: 'B', g: 'huile', key: 'w', m: [900, 0, 0, 100], stock: true, src: 'huiles' }),
  p({ id: 'huile-cul', b: 'olive-raffinee', n: 'Delhaize Huile d\'olive culinaire', r: 'epices', u: '1 L', pk: 920, pr: 5.99, st: 'v', ns: 'C', g: 'huile', key: 'w', m: [900, 0, 0, 100], stock: true, src: 'huiles' }),
  p({ id: 'huile-tourn', n: 'Delhaize Huile de tournesol', r: 'epices', u: '1 L', pk: 920, pr: 1.89, st: 'v', ns: 'C', g: 'huile', key: 'w', m: [900, 0, 0, 100], stock: true, src: 'huiles' }),
  p({ id: 'balsamique', n: 'Delhaize Vinaigre balsamique de Modène', r: 'epices', u: '50 cl', pk: 500, pr: 2.09, st: 'v', ns: null, g: 'condiment', key: 'w', m: [110, 0.5, 20, 0], stock: true, src: 'huiles' }),
  p({ id: 'sel', url: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Epices/Sel/Sel-marin-Fin-Iode/p/S2003071600019670000', n: 'Delhaize Sel marin fin iodé', r: 'epices', u: '750 g', pk: 750, pr: 0.77, st: 'v', ns: null, g: 'epice', key: 'w', m: [0, 0, 0, 0], stock: true, src: 'epices' }),
  p({ id: 'poivre', url: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Epices/Poivre/Epices-Poivre-Noir-Moulu/p/S2024050900767390000', n: 'Delhaize Poivre noir moulu', r: 'epices', u: '130 g', pk: 130, pr: 2.69, st: 'v', ns: null, g: 'epice', key: 'w', m: [250, 10, 40, 3], stock: true, src: 'epices', note: 'En grains : il faut un moulin.' }),
  p({ id: 'ail-gran', url: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Epices/Epices/Moulues/Epices-Ail-Granule/p/S2015011600013490000', n: 'Delhaize Ail granulé', r: 'epices', u: '50 g', pk: 50, pr: 0.54, st: 'v', ns: null, g: 'epice', key: 'w', m: [330, 17, 60, 1], stock: true, src: 'epices' }),
  p({ id: 'curry', url: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Epices/Epices/Moulues/Epices-Curry/p/S2009111608000000000', n: 'Santa Maria Curry', r: 'epices', u: '50 g', pk: 50, pr: 3.49, st: 'v', ns: null, g: 'epice', key: 'w', m: [325, 13, 30, 14], stock: true, promo: '−10 % pour 3', src: 'epices' }),
  p({ id: 'cumin', url: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Epices/Epices/Moulues/Epices-Cumin/p/S2009113008000170000', n: 'Santa Maria Cumin', r: 'epices', u: '33 g', pk: 33, pr: 3.49, st: 'v', ns: null, g: 'epice', key: 'w', m: [375, 18, 44, 22], stock: true, promo: '−10 % pour 3', src: 'epices' }),
  p({ id: 'paprika', url: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Epices/Epices/Moulues/Epices-Paprika-Doux/p/S2009111608000030000', n: 'Santa Maria Paprika doux', r: 'epices', u: '37 g', pk: 37, pr: 3.49, st: 'v', ns: null, g: 'epice', key: 'w', m: [280, 14, 20, 13], stock: true, promo: '−10 % pour 3', src: 'epices' }),
  p({ id: 'herbes', url: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Epices/Herbes/Moulues/Epices-Herbes-de-Provence-Bio/p/S2021021200509160000', n: 'Delhaize Herbes de Provence bio', r: 'epices', u: '15 g', pk: 15, pr: 1.35, st: 'v', ns: null, g: 'epice', key: 'w', m: [270, 10, 30, 6], stock: true, src: 'epices' }),
  p({ id: 'cannelle', n: 'Cannelle moulue (marque Delhaize)', r: 'epices', u: '~35 g', pk: 35, pr: 1.19, st: 'e', sn: 'Non visible sur la page relevée (prix estimé).', ns: null, g: 'epice', key: 'w', m: [250, 4, 55, 1], stock: true, src: 'epices' }),
  p({ id: 'moutarde', url: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Sauces/Moutarde/Moutarde-de-Dijon/p/S2024073100783280000', n: 'Delhaize Moutarde de Dijon', r: 'epices', u: '370 g', pk: 370, pr: 1.12, st: 'v', ns: null, g: 'condiment', key: 'w', m: [150, 7, 5, 11], stock: true, src: 'epices' }),
  p({ id: 'soja', url: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Cuisine-du-monde/Asiatique/Thailande/Sauce-Soja-Light/p/S2004112500122080000', n: 'Delhaize Sauce soja light', r: 'epices', u: '20 cl', pk: 200, pr: 1.69, st: 'v', ns: null, g: 'condiment', key: 'w', m: [60, 8, 6, 0], stock: true, src: 'epices' }),
  p({ id: 'laurier', n: 'Delhaize Feuilles de laurier', r: 'epices', u: '15 g', pk: 15, pr: 0.97, st: 'v', ns: null, g: 'epice', key: 'w', m: [0, 0, 0, 0], stock: true, src: 'epices' }),

  /* ---------- NOIX & GRAINES (stock) ---------- */
  p({ id: 'cacahuete', url: 'https://www.delhaize.be/fr/shop/Epicerie-salee/Noix-et-fruits-secs/Noix/Cacahuetes/Cacahuete-Non-salee/p/S2023080200717890000', n: 'Delhaize Cacahuètes non salées', r: 'noix', u: '200 g', pk: 200, pr: 1.85, st: 'v', ns: null, g: 'noix', key: 'w', m: [590, 26, 12, 49], stock: true, src: 'noix' }),
  p({ id: 'amandes', n: 'Delhaize Amandes bio', r: 'noix', u: '200 g', pk: 200, pr: 4.99, st: 'v', ns: 'A', g: 'noix', key: 'w', m: [600, 22, 8, 52], stock: true, src: 'noix' }),
  p({ id: 'noix', n: 'Delhaize Noix de Grenoble', r: 'noix', u: '1 kg', pk: 1000, pr: 8.49, st: 'v', ns: null, g: 'noix', key: 'w', m: [680, 15, 7, 65], stock: true, src: 'noix', note: 'Avec coque ? Le format 1 kg n\'est pas précisé : vérifie en rayon.' }),
  p({ id: 'tournesol', n: 'Delhaize Graines de tournesol pelées', r: 'noix', u: '200 g', pk: 200, pr: 1.99, st: 'v', ns: 'A', g: 'noix', key: 'w', m: [590, 22, 12, 50], stock: true, src: 'noix' }),

  /* ---------- SURGELÉS ---------- */
  p({ id: 'colin-s', url: 'https://www.delhaize.be/fr/shop/Surgeles/Viandes-et-poissons/Poissons/Nature/Filet-de-colin-Alaska/p/S2012050800270930000', n: 'Delhaize Filet de colin d\'Alaska surgelé', r: 'surgeles', u: '675 g', pk: 675, pr: 6.99, st: 'v', ns: 'A', g: 'poisson-blanc', key: 'p', m: [75, 16.5, 0, 0.8], cf: 0.8, src: 'surgPoisson' }),
  p({ id: 'cabillaud-s', b: 'cabillaud-s', n: 'Delhaize Filet de cabillaud surgelé', r: 'surgeles', u: '400 g', pk: 400, pr: 7.19, st: 'v', ns: 'A', g: 'poisson-blanc', key: 'p', m: [77, 17.8, 0, 0.7], cf: 0.8, src: 'surgPoisson' }),
  p({ id: 'cabillaud-s675', b: 'cabillaud-s', n: 'Delhaize Filet de cabillaud surgelé (grand)', r: 'surgeles', u: '675 g', pk: 675, pr: 11.79, st: 'v', ns: 'A', g: 'poisson-blanc', key: 'p', m: [77, 17.8, 0, 0.7], cf: 0.8, src: 'surgPoisson' }),
  p({ id: 'hv-s', url: 'https://www.delhaize.be/fr/shop/Surgeles/Legumes-soupes-et-epices-surgeles/Legumes-nature-surgeles/Haricots-surgeles/Haricots-extra-fins/p/S1992111700270810000', n: 'Delhaize Haricots extra fins surgelés', r: 'surgeles', u: '600 g', pk: 600, pr: 0.99, st: 'v', ns: 'A', g: 'legume', key: 'w', m: [30, 1.8, 4.5, 0.2], src: 'surgLeg' }),
  p({ id: 'brocoli-s', url: 'https://www.delhaize.be/fr/shop/Surgeles/Legumes-soupes-et-epices-surgeles/Legumes-nature-surgeles/Choux-surgeles/Brocolis/p/S1982012100271240000', b: 'brocoli', n: 'Delhaize Brocolis surgelés', r: 'surgeles', u: '600 g', pk: 600, pr: 1.09, st: 'v', ns: 'A', g: 'legume', key: 'w', m: [30, 2.8, 3, 0.4], src: 'surgeles' }),
  p({ id: 'choufleur-s', n: 'Delhaize Choux-fleurs surgelés', r: 'surgeles', u: '600 g', pk: 600, pr: 0.69, st: 'v', ns: 'A', g: 'legume', key: 'w', m: [25, 2, 3, 0.3], src: 'surgLeg' }),
  p({ id: 'carotte-s', url: 'https://www.delhaize.be/fr/shop/Surgeles/Legumes-soupes-et-epices-surgeles/Legumes-nature-surgeles/Carottes-et-pois-surgeles/Carottes-Rondel/p/S2019110400320260000', n: 'Delhaize Carottes en rondelles surgelées', r: 'surgeles', u: '600 g', pk: 600, pr: 0.77, st: 'v', ns: null, g: 'legume', key: 'w', m: [35, 0.8, 7, 0.2], src: 'surgLeg' }),
  p({ id: 'pois-s', url: 'https://www.delhaize.be/fr/shop/Surgeles/Legumes-soupes-et-epices-surgeles/Legumes-nature-surgeles/Carottes-et-pois-surgeles/Petits-pois-Bio/p/S1997082100271550000', n: 'Delhaize Petits pois bio surgelés', r: 'surgeles', u: '450 g', pk: 450, pr: 1.27, st: 'v', ns: 'A', g: 'legume', key: 'w', m: [75, 5.5, 10, 0.5], promo: '2e à −50 %', src: 'surgLeg' }),
  p({ id: 'epinard-s', url: 'https://www.delhaize.be/fr/shop/Surgeles/Legumes-soupes-et-epices-surgeles/Legumes-nature-surgeles/Epinards-surgeles/Epinards-Feuilles-Portions/p/S2024041600763410000', n: 'Delhaize Épinards en feuilles surgelés (portions)', r: 'surgeles', u: '1 kg', pk: 1000, pr: 1.22, st: 'v', ns: 'A', g: 'legume', key: 'w', m: [22, 2.8, 1, 0.4], src: 'surgLeg' }),
  p({ id: 'poireau-s', n: 'Delhaize Poireaux coupés surgelés', r: 'surgeles', u: '600 g', pk: 600, pr: 0.89, st: 'v', ns: 'A', g: 'legume', key: 'w', m: [30, 1.5, 5, 0.3], src: 'surgLeg' }),
  p({ id: 'oignon-s', url: 'https://www.delhaize.be/fr/shop/Surgeles/Legumes-soupes-et-epices-surgeles/Legumes-nature-surgeles/Autres-legumes-nature-surgeles/Oignons-eminces/p/S1999050700271170000', n: 'Delhaize Oignons émincés surgelés', r: 'surgeles', u: '600 g', pk: 600, pr: 1.55, st: 'v', ns: 'A', g: 'legume', key: 'w', m: [35, 1.2, 7, 0.2], src: 'surgLeg' }),
  p({ id: 'champi-s', url: 'https://www.delhaize.be/fr/shop/Surgeles/Legumes-soupes-et-epices-surgeles/Legumes-nature-surgeles/Autres-legumes-nature-surgeles/Champignons-eminces/p/S2016071103658750000', n: 'Delhaize Champignons émincés surgelés', r: 'surgeles', u: '450 g', pk: 450, pr: 1.19, st: 'v', ns: 'A', g: 'legume', key: 'w', m: [22, 3, 0.5, 0.3], src: 'surgLeg' }),
  p({ id: 'butternut-s', n: 'Delhaize Butternut bio en cubes surgelé', r: 'surgeles', u: '450 g', pk: 450, pr: 2.29, st: 'v', ns: 'A', g: 'legume', key: 'w', m: [45, 1, 9, 0.1], promo: '2e à −50 %', src: 'surgLeg' }),
  p({ id: 'framboise-s', url: 'https://www.delhaize.be/fr/shop/Surgeles/Glaces-et-desserts/Fruits-surgeles/Framboises/p/S2018042500053000000', n: 'Delhaize Framboises surgelées', r: 'surgeles', u: '250 g', pk: 250, pr: 3.45, st: 'v', ns: 'A', g: 'fruit-surgele', key: 'w', m: [45, 1.2, 5, 0.6], src: 'surgeles' }),
  p({ id: 'fruitsrouges-s', n: 'Mélange de fruits rouges surgelés (Delhaize)', r: 'surgeles', u: '~450 g', pk: 450, pr: 2.79, st: 'e', sn: 'Non visible sur la page relevée (prix estimé).', ns: null, g: 'fruit-surgele', key: 'w', m: [45, 1, 7, 0.4], src: 'surgeles' })
];
