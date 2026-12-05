/* =====================================================================
 * Ma sèche V5.2 — BASE D'ALIMENTS UNIFIÉE
 * Chaque aliment affiche d'où viennent ses chiffres (badge de fiabilité) :
 *   Labo        → tables officielles (NUBEL, CIQUAL…) : réservé, licence à vérifier, pas encore importé
 *   Étiquette   → valeurs recopiées de l'emballage (produits Delhaize du catalogue)
 *   Communauté  → Open Food Facts (avec score de complétude)
 *   Perso       → aliments et recettes créés par toi
 *   Estimé      → valeurs moyennes génériques, plats hors-plan, IA, resto
 * Contrôle automatique : kcal ≈ 4 P + 4 G + 9 L (écart > 10 % signalé).
 * ===================================================================== */
/* Génériques (pour 100 g) : [id, nom, alias, catégorie, kcal, P, G, L, unités {u: g}, état, id jumeau cru/cuit] */
const GEN_RAW = [
  // Volailles, viandes
  ['g-poulet-cru', 'Blanc de poulet cru', 'blanc de poulet|filet de poulet|poulet|escalope de poulet', 'viande', 110, 23, 0, 1.5, { 'pièce': 140 }, 'cru', 'g-poulet-cuit'],
  ['g-poulet-cuit', 'Blanc de poulet cuit', 'blanc de poulet cuit|poulet cuit|poulet grille', 'viande', 160, 31, 0, 3.5, { 'pièce': 110 }, 'cuit', 'g-poulet-cru'],
  ['g-dinde-cru', 'Escalope de dinde crue', 'dinde|escalope de dinde', 'viande', 105, 23.5, 0, 1.2, { 'pièce': 120 }, 'cru', 'g-dinde-cuit'],
  ['g-dinde-cuit', 'Escalope de dinde cuite', 'dinde cuite', 'viande', 150, 32, 0, 2.2, { 'pièce': 95 }, 'cuit', 'g-dinde-cru'],
  ['g-boeuf5-cru', 'Haché de bœuf 5 % MG cru', 'hache|steak hache|boeuf hache|viande hachee', 'viande', 125, 21, 0, 4.5, { 'pièce': 125 }, 'cru', 'g-boeuf5-cuit'],
  ['g-boeuf5-cuit', 'Haché de bœuf 5 % MG cuit', 'steak hache cuit', 'viande', 170, 27, 0, 7, { 'pièce': 95 }, 'cuit', 'g-boeuf5-cru'],
  ['g-steak-cru', 'Steak de bœuf (rumsteck) cru', 'steak|rumsteck|boeuf', 'viande', 125, 22, 0, 4, { 'pièce': 180 }, 'cru', 'g-steak-cuit'],
  ['g-steak-cuit', 'Steak de bœuf cuit', 'steak cuit', 'viande', 175, 30, 0, 6, { 'pièce': 140 }, 'cuit', 'g-steak-cru'],
  ['g-porc-filet', 'Filet de porc cru', 'filet de porc|porc', 'viande', 120, 22, 0, 3.5, {}, 'cru', null],
  ['g-jambon', 'Jambon cuit (dégraissé)', 'jambon|jambon blanc', 'viande', 110, 20, 1, 3, { 'tranche': 30 }, null, null],
  ['g-boulettes', 'Boulettes sauce tomate (maison)', 'boulettes sauce tomate|boulettes|balletjes', 'plat', 165, 10, 7, 11, { 'pièce': 60 }, null, null],
  // Poissons
  ['g-cabillaud-cru', 'Cabillaud cru', 'cabillaud|colin|merlu|poisson blanc|lieu', 'poisson', 80, 18, 0, 0.7, { 'pièce': 130 }, 'cru', 'g-cabillaud-cuit'],
  ['g-cabillaud-cuit', 'Cabillaud cuit', 'cabillaud cuit|poisson blanc cuit', 'poisson', 105, 23, 0, 0.9, { 'pièce': 100 }, 'cuit', 'g-cabillaud-cru'],
  ['g-saumon-cru', 'Saumon cru', 'saumon|pave de saumon', 'poisson', 205, 20, 0, 13.5, { 'pièce': 125 }, 'cru', 'g-saumon-cuit'],
  ['g-saumon-cuit', 'Saumon cuit', 'saumon cuit', 'poisson', 230, 25, 0, 14, { 'pièce': 105 }, 'cuit', 'g-saumon-cru'],
  ['g-crevettes', 'Crevettes décortiquées cuites', 'crevettes|crevettes grises|gambas', 'poisson', 95, 21, 0.5, 1, {}, null, null],
  ['g-sardines', 'Sardines à l\'huile égouttées', 'sardines', 'poisson', 210, 24, 0, 12.5, { 'boîte': 90 }, null, null],
  ['g-maquereau', 'Maquereau en conserve', 'maquereau', 'poisson', 200, 19, 1, 13.5, { 'boîte': 120 }, null, null],
  ['g-thon', 'Thon au naturel égoutté', 'thon|thon au naturel', 'poisson', 115, 26, 0, 1, { 'boîte': 112, 'petite boîte': 52 }, null, null], // V5.2 : boîte standard 160 g = 112 g égouttés
  // Œufs, laitiers
  ['g-oeuf', 'Œuf entier', 'oeuf|oeufs|œuf|œufs|oeuf dur|oeuf au plat', 'oeuf', 143, 12.6, 0.7, 9.9, { 'pièce': 50 }, null, null],
  ['g-blanc-oeuf', 'Blanc d\'œuf', 'blanc d oeuf|blancs d oeufs', 'oeuf', 50, 11, 0.7, 0.2, { 'pièce': 33 }, null, null],
  ['g-skyr', 'Skyr nature', 'skyr', 'laitier', 63, 11, 4, 0.2, { 'pot': 150 }, null, null],
  ['g-fromage-blanc0', 'Fromage blanc 0 %', 'fromage blanc|plattekaas|fromage blanc 0', 'laitier', 50, 8, 4, 0.1, { 'c. à soupe': 30 }, null, null],
  ['g-yaourt-nature', 'Yaourt nature', 'yaourt|yogourt', 'laitier', 60, 4, 5.5, 2.5, { 'pot': 125 }, null, null],
  ['g-lait-demi', 'Lait demi-écrémé', 'lait|lait demi ecreme', 'laitier', 46, 3.3, 4.8, 1.5, { 'verre': 200, 'tasse': 250 }, null, null],
  ['g-gouda', 'Gouda / fromage jeune', 'gouda|fromage|emmental|gruyere', 'laitier', 360, 25, 0, 28, { 'tranche': 20 }, null, null],
  ['g-mozza-light', 'Mozzarella light', 'mozzarella', 'laitier', 165, 19, 1, 9, { 'boule': 125 }, null, null],
  // Féculents (cru / cuit)
  ['g-riz-cru', 'Riz blanc cru', 'riz cru|riz basmati cru|riz', 'feculent', 352, 7.5, 78, 0.6, {}, 'cru', 'g-riz-cuit'],
  ['g-riz-cuit', 'Riz blanc cuit', 'riz cuit|riz basmati cuit|riz blanc', 'feculent', 130, 2.7, 28.5, 0.3, { 'portion': 180 }, 'cuit', 'g-riz-cru'],
  ['g-pates-cru', 'Pâtes crues', 'pates crues|spaghetti crus|penne crues|pates', 'feculent', 358, 12.5, 72, 1.5, {}, 'cru', 'g-pates-cuit'],
  ['g-pates-cuit', 'Pâtes cuites', 'pates cuites|spaghetti cuits|penne cuites', 'feculent', 155, 5.5, 31, 0.9, { 'portion': 200 }, 'cuit', 'g-pates-cru'],
  ['g-pdt-cru', 'Pommes de terre crues', 'pommes de terre crues|patates crues|pomme de terre', 'feculent', 77, 2, 17, 0.1, { 'pièce': 150 }, 'cru', 'g-pdt-cuit'],
  ['g-pdt-cuit', 'Pommes de terre cuites à l\'eau', 'pommes de terre cuites|pommes de terre|patates|pommes vapeur', 'feculent', 80, 2, 17.5, 0.1, { 'pièce': 140 }, 'cuit', 'g-pdt-cru'],
  ['g-couscous-perle-cru', 'Couscous perlé cru', 'couscous perle cru|ptitim|couscous perle', 'feculent', 355, 12, 73, 1.5, {}, 'cru', 'g-couscous-perle-cuit'],
  ['g-couscous-perle-cuit', 'Couscous perlé cuit', 'couscous perle cuit', 'feculent', 150, 5, 31, 0.6, {}, 'cuit', 'g-couscous-perle-cru'],
  ['g-flocons-avoine', 'Flocons d\'avoine', 'flocons d avoine|avoine|porridge', 'feculent', 375, 13, 60, 7, { 'c. à soupe': 10, 'bol': 50, 'portion': 50 }, null, null], // V5.3 (V52-04) : un bol de porridge = 50 g de flocons secs
  ['g-pain', 'Pain gris / complet', 'pain|pain gris|pain complet|tartine', 'feculent', 245, 9, 43, 2.5, { 'tranche': 30 }, null, null],
  ['g-pain-blanc', 'Pain blanc', 'pain blanc|baguette', 'feculent', 265, 8.5, 51, 2.5, { 'tranche': 30 }, null, null],
  ['g-cramique', 'Cramique', 'cramique|craquelin', 'feculent', 300, 8, 50, 8, { 'tranche': 40 }, null, null],
  ['g-lentilles-cru', 'Lentilles crues', 'lentilles crues|lentilles corail|lentilles', 'feculent', 340, 24, 50, 1.5, {}, 'cru', 'g-lentilles-cuit'],
  ['g-lentilles-cuit', 'Lentilles cuites', 'lentilles cuites', 'feculent', 115, 9, 17, 0.4, {}, 'cuit', 'g-lentilles-cru'],
  ['g-polenta-cru', 'Polenta sèche', 'polenta', 'feculent', 360, 8, 77, 1.2, {}, 'cru', null],
  ['g-frites', 'Frites de friterie', 'frites de friterie|frites|cornet de frites', 'feculent', 290, 3.5, 34, 15, { 'cornet': 180 }, null, null],
  ['g-stoemp', 'Stoemp', 'stoemp', 'plat', 120, 2.5, 14, 6, { 'portion': 250 }, null, null],
  ['g-chicons-gratin', 'Chicons au gratin', 'chicons au gratin|chicon au gratin', 'plat', 120, 7, 5, 8, { 'pièce': 250 }, null, null],
  ['g-gaufre-liege', 'Gaufre de Liège', 'gaufre de liege|gaufre', 'dessert', 430, 6, 52, 22, { 'pièce': 90 }, null, null],
  // Légumes, fruits
  ['g-brocoli', 'Brocoli', 'brocoli', 'legume', 34, 2.8, 4, 0.4, {}, null, null],
  ['g-haricots-verts', 'Haricots verts', 'haricots verts|haricots', 'legume', 30, 1.8, 4.5, 0.2, {}, null, null],
  ['g-courgette', 'Courgette', 'courgette', 'legume', 17, 1.2, 2.5, 0.3, { 'pièce': 250 }, null, null],
  ['g-carotte', 'Carotte', 'carotte|carottes', 'legume', 36, 0.8, 7, 0.3, { 'pièce': 90 }, null, null],
  ['g-tomate', 'Tomate', 'tomate|tomates|tomates cerises', 'legume', 18, 0.9, 3, 0.2, { 'pièce': 100 }, null, null],
  ['g-epinards', 'Épinards', 'epinards', 'legume', 25, 2.9, 1.5, 0.4, {}, null, null],
  ['g-salade', 'Salade verte', 'salade|laitue', 'legume', 14, 1.3, 1.5, 0.2, { 'portion': 60 }, null, null],
  ['g-chicon', 'Chicon cru', 'chicon|chicons|endive', 'legume', 17, 1, 2.5, 0.1, { 'pièce': 120 }, null, null],
  ['g-poivron', 'Poivron', 'poivron', 'legume', 27, 1, 5, 0.3, { 'pièce': 160 }, null, null],
  ['g-banane', 'Banane', 'banane', 'fruit', 90, 1.1, 20, 0.3, { 'pièce': 120 }, null, null],
  ['g-pomme', 'Pomme', 'pomme|pommes|pomme fruit|appel', 'fruit', 53, 0.3, 12, 0.2, { 'pièce': 150 }, null, null],
  ['g-framboises', 'Framboises', 'framboises|fruits rouges', 'fruit', 45, 1.2, 6, 0.5, { 'poignée': 60 }, null, null],
  ['g-orange', 'Orange', 'orange|oranges', 'fruit', 47, 0.9, 10, 0.2, { 'pièce': 150 }, null, null],
  // Matières grasses, sauces, divers
  ['g-huile-olive', 'Huile d\'olive', 'huile d olive|huile|huile de cuisson', 'gras', 900, 0, 0, 100, { 'c. à soupe': 10, 'c. à café': 4 }, null, null],
  ['g-beurre', 'Beurre', 'beurre', 'gras', 745, 0.7, 0.6, 82, { 'noisette': 10, 'c. à café': 5 }, null, null],
  ['g-beurre-cacahuete', 'Beurre de cacahuète', 'beurre de cacahuete|beurre de cacahuètes|peanut butter', 'gras', 620, 25, 14, 50, { 'c. à soupe': 15, 'c. à café': 6 }, null, null],
  ['g-mayo', 'Mayonnaise', 'mayonnaise|mayo', 'sauce', 690, 1.5, 2, 75, { 'c. à soupe': 15 }, null, null],
  ['g-ketchup', 'Ketchup', 'ketchup', 'sauce', 110, 1.5, 25, 0.2, { 'c. à soupe': 15 }, null, null],
  ['g-moutarde', 'Moutarde', 'moutarde', 'sauce', 150, 7, 5, 11, { 'c. à café': 5 }, null, null],
  ['g-sucre', 'Sucre', 'sucre', 'divers', 400, 0, 100, 0, { 'c. à café': 5, 'morceau': 5 }, null, null],
  ['g-miel', 'Miel', 'miel', 'divers', 320, 0.4, 80, 0, { 'c. à café': 7, 'c. à soupe': 21 }, null, null],
  ['g-choco-noir', 'Chocolat noir 70 %', 'chocolat noir|chocolat', 'snack', 580, 8, 33, 43, { 'carré': 10 }, null, null],
  ['g-whey', 'Protéine en poudre (whey)', 'whey|proteine en poudre|shaker', 'divers', 380, 78, 8, 5, { 'dose': 30 }, null, null],
  /* V5.2 — aliments courants qui manquaient hors connexion (valeurs moyennes pour 100 g ou 100 ml, badge « Estimé ») */
  // Fruits
  ['g-kiwi', 'Kiwi', 'kiwi|kiwis', 'fruit', 61, 1.1, 12, 0.5, { 'pièce': 75 }, null, null],
  ['g-poire', 'Poire', 'poire|poires|peer', 'fruit', 57, 0.4, 13, 0.1, { 'pièce': 170 }, null, null],
  ['g-raisin', 'Raisin', 'raisin|raisins|druiven', 'fruit', 69, 0.7, 16, 0.2, { 'poignée': 80, 'grappe': 150 }, null, null],
  ['g-fraises', 'Fraises', 'fraises|fraise|aardbeien', 'fruit', 32, 0.7, 6, 0.3, { 'poignée': 80, 'barquette': 250 }, null, null],
  ['g-myrtilles', 'Myrtilles', 'myrtilles|bleuets|blauwe bessen', 'fruit', 57, 0.7, 12, 0.3, { 'poignée': 60 }, null, null],
  ['g-ananas', 'Ananas', 'ananas', 'fruit', 50, 0.5, 11, 0.1, { 'tranche': 80 }, null, null],
  ['g-mangue', 'Mangue', 'mangue|mango', 'fruit', 60, 0.8, 14, 0.4, { 'pièce': 200 }, null, null],
  ['g-clementine', 'Clémentine', 'clementine|clementines|mandarine|mandarines', 'fruit', 47, 0.9, 10, 0.2, { 'pièce': 75 }, null, null],
  ['g-melon', 'Melon', 'melon', 'fruit', 34, 0.8, 8, 0.2, { 'tranche': 150 }, null, null],
  ['g-pasteque', 'Pastèque', 'pasteque|watermeloen', 'fruit', 30, 0.6, 7, 0.2, { 'tranche': 200 }, null, null],
  ['g-avocat', 'Avocat', 'avocat|avocats|avocado', 'fruit', 160, 2, 2, 15, { 'pièce': 140 }, null, null],
  ['g-raisins-secs', 'Raisins secs', 'raisins secs|rozijnen', 'fruit', 300, 3, 68, 0.5, { 'poignée': 30 }, null, null],
  ['g-dattes', 'Dattes', 'dattes|datte', 'fruit', 280, 2.5, 66, 0.4, { 'pièce': 8 }, null, null],
  // Déjeuner, boulangerie, tartinables
  ['g-muesli', 'Muesli', 'muesli|musli', 'feculent', 370, 9, 62, 7, { 'bol': 50 }, null, null],
  ['g-granola', 'Granola', 'granola|muesli croustillant|crunchy', 'feculent', 450, 9, 60, 18, { 'bol': 50 }, null, null],
  ['g-cornflakes', 'Corn flakes', 'corn flakes|cornflakes|cereales|flakes', 'feculent', 375, 7, 84, 0.9, { 'bol': 30 }, null, null],
  ['g-croissant', 'Croissant', 'croissant|croissants', 'feculent', 406, 8, 46, 21, { 'pièce': 55 }, null, null],
  ['g-couque-choco', 'Couque au chocolat', 'couque au chocolat|pain au chocolat|couque|koffiekoek', 'feculent', 420, 7, 47, 22, { 'pièce': 60 }, null, null],
  ['g-pistolet', 'Pistolet', 'pistolet|petit pain|sandwich|broodje', 'feculent', 270, 9, 53, 2, { 'pièce': 60 }, null, null],
  ['g-biscotte', 'Biscotte', 'biscotte|biscottes|beschuit', 'feculent', 410, 11, 74, 6, { 'pièce': 9 }, null, null],
  ['g-crackers', 'Crackers', 'crackers|cracker|cracottes', 'feculent', 430, 10, 70, 11, { 'pièce': 8 }, null, null],
  ['g-wrap', 'Tortilla de blé (wrap)', 'wrap|tortilla de ble|galette de ble', 'feculent', 300, 8, 50, 7, { 'pièce': 60 }, null, null],
  ['g-pita', 'Pain pita', 'pita|pain pita', 'feculent', 275, 9, 55, 1.2, { 'pièce': 70 }, null, null],
  ['g-confiture', 'Confiture', 'confiture|confit|jam|confituur', 'divers', 250, 0.4, 61, 0.1, { 'c. à café': 10, 'c. à soupe': 20 }, null, null],
  ['g-sirop-liege', 'Sirop de Liège', 'sirop de liege|sirop', 'divers', 260, 2, 61, 0.2, { 'c. à café': 10 }, null, null],
  ['g-pate-choco', 'Pâte à tartiner choco-noisette (Nutella…)', 'nutella|pate a tartiner|choco|chocopasta|kwatta', 'divers', 540, 6, 57, 31, { 'c. à café': 7, 'c. à soupe': 20 }, null, null],
  ['g-margarine', 'Margarine', 'margarine|minarine|becel|bona', 'gras', 540, 0.2, 0.5, 60, { 'c. à café': 5, 'noisette': 10 }, null, null],
  ['g-fromage-tartiner', 'Fromage à tartiner', 'fromage a tartiner|philadelphia|kiri|fromage frais', 'laitier', 230, 6, 4, 21, { 'c. à soupe': 20 }, null, null],
  ['g-houmous', 'Houmous', 'houmous|hummus', 'sauce', 300, 7, 13, 24, { 'c. à soupe': 20 }, null, null],
  ['g-speculoos', 'Speculoos', 'speculoos|speculaas|biscoff|lotus', 'snack', 480, 5, 72, 19, { 'pièce': 6 }, null, null, ['alm?']],
  // Laitiers
  ['g-lait-ecreme', 'Lait écrémé', 'lait ecreme|lait zero', 'laitier', 35, 3.4, 4.9, 0.1, { 'verre': 200, 'tasse': 250 }, null, null],
  ['g-lait-entier', 'Lait entier', 'lait entier', 'laitier', 64, 3.3, 4.7, 3.6, { 'verre': 200, 'tasse': 250 }, null, null],
  ['g-lait-avoine', 'Boisson à l\'avoine', 'lait d avoine|boisson avoine|oat', 'laitier', 45, 0.5, 7, 1.5, { 'verre': 200 }, null, null],
  ['g-lait-soja', 'Boisson au soja', 'lait de soja|boisson soja|soja drink', 'laitier', 40, 3.3, 2, 1.8, { 'verre': 200 }, null, null],
  ['g-yaourt-grec', 'Yaourt grec 2 %', 'yaourt grec|grec', 'laitier', 73, 10, 4, 2, { 'pot': 150 }, null, null],
  ['g-cottage', 'Cottage cheese', 'cottage cheese|cottage', 'laitier', 98, 11, 3.4, 4.3, { 'pot': 200 }, null, null],
  ['g-parmesan', 'Parmesan', 'parmesan|parmigiano', 'laitier', 390, 35, 0, 28, { 'c. à soupe': 6 }, null, null],
  ['g-feta', 'Feta', 'feta', 'laitier', 264, 14, 4, 21, {}, null, null],
  ['g-creme-fraiche', 'Crème fraîche', 'creme fraiche|creme', 'laitier', 290, 2.4, 3, 30, { 'c. à soupe': 15 }, null, null],
  ['g-glace', 'Glace vanille', 'glace|creme glacee|ijs', 'dessert', 200, 3.5, 24, 10, { 'boule': 50 }, null, null],
  ['g-cafe-lait', 'Café au lait', 'cafe au lait|cafe lait|latte|koffie verkeerd', 'boisson', 35, 2.2, 3.3, 1.3, { 'tasse': 250 }, null, null],
  ['g-cafe', 'Café noir', 'cafe|cafe noir|expresso|espresso|koffie', 'boisson', 2, 0.1, 0, 0, { 'tasse': 150 }, null, null],
  ['g-eau', 'Eau', 'eau|eau plate|eau petillante|water', 'boisson', 0, 0, 0, 0, { 'verre': 200, 'bouteille': 500 }, null, null],
  // Viandes, snacks et plats belges
  ['g-fricadelle', 'Fricadelle (frikandel)', 'fricadelle|frikandel|frikadel', 'viande', 235, 13, 8, 17, { 'pièce': 85 }, null, null],
  ['g-americain', 'Américain préparé (filet américain)', 'americain|filet americain|americain prepare', 'viande', 215, 15, 2, 16, { 'portion': 100 }, null, null],
  ['g-saucisse', 'Saucisse', 'saucisse|saucisses|worst', 'viande', 300, 13, 2, 27, { 'pièce': 100 }, null, null],
  ['g-nuggets', 'Nuggets de poulet', 'nuggets|poulet pane|chicken nuggets', 'viande', 260, 15, 17, 15, { 'pièce': 18 }, null, null],
  ['g-lard', 'Lard / bacon', 'lard|lardons|bacon|spek', 'viande', 300, 15, 0, 27, { 'tranche': 15 }, null, null],
  ['g-salami', 'Salami', 'salami|saucisson', 'viande', 420, 22, 1, 37, { 'tranche': 8 }, null, null],
  ['g-pate', 'Pâté', 'pate|pate de foie|pate ardennais', 'viande', 330, 12, 3, 30, { 'c. à soupe': 20 }, null, null],
  ['g-carbonnades', 'Carbonnades flamandes', 'carbonnades|carbonnade|stoofvlees|vlaamse stoverij', 'plat', 150, 13, 7, 7, { 'portion': 300 }, null, null],
  ['g-vol-au-vent', 'Vol-au-vent', 'vol au vent|bouchee a la reine|koninginnehapje', 'plat', 160, 10, 9, 9.5, { 'portion': 300 }, null, null],
  ['g-croquette-crevettes', 'Croquette aux crevettes', 'croquette aux crevettes|croquettes crevettes|garnaalkroket', 'plat', 230, 9, 18, 13, { 'pièce': 60 }, null, null],
  ['g-tarte-riz', 'Tarte au riz', 'tarte au riz|rijsttaart', 'dessert', 260, 6, 36, 10, { 'part': 120 }, null, null],
  ['g-cuberdon', 'Cuberdon', 'cuberdon|neuzeke', 'snack', 330, 0, 82, 0, { 'pièce': 10 }, null, null],
  // Féculents, légumineuses
  ['g-patate-douce', 'Patate douce cuite', 'patate douce|patates douces|zoete aardappel', 'feculent', 86, 1.6, 20, 0.1, { 'pièce': 200 }, null, null],
  ['g-riz-complet-cru', 'Riz complet cru', 'riz complet|riz brun', 'feculent', 350, 7.5, 73, 2.7, {}, null, null],
  ['g-nouilles', 'Nouilles chinoises cuites', 'nouilles|noodles|nouilles chinoises', 'feculent', 138, 4.5, 25, 2, { 'portion': 200 }, null, null],
  ['g-gnocchi', 'Gnocchi', 'gnocchi', 'feculent', 150, 3.5, 32, 0.3, {}, null, null],
  ['g-haricots-rouges', 'Haricots rouges cuits', 'haricots rouges|kidney', 'feculent', 115, 8, 15, 0.5, {}, null, null],
  ['g-pois-chiches', 'Pois chiches cuits', 'pois chiches|kikkererwten', 'feculent', 140, 7.5, 19, 2.5, {}, null, null],
  ['g-mais', 'Maïs doux', 'mais|mais doux', 'legume', 95, 3, 16, 1.5, { 'c. à soupe': 20 }, null, null],
  // Boissons (l'alcool compte : pas de contrôle 4/4/9)
  ['g-biere', 'Bière pils (Jupiler, Stella, Maes…)', 'biere|bieres|pils|jupiler|stella|maes|cara|pintje|pinte|demi', 'boisson', 42, 0.4, 3.2, 0, { 'verre': 250, 'pinte': 250, 'canette': 330, 'bouteille': 250 }, null, null],
  ['g-biere-speciale', 'Bière spéciale (Leffe, Duvel, Chimay…)', 'biere speciale|leffe|duvel|chimay|trappiste|karmeliet|kwak|triple', 'boisson', 75, 0.6, 5, 0, { 'verre': 330, 'bouteille': 330 }, null, null],
  ['g-cidre', 'Cidre', 'cidre|cider', 'boisson', 45, 0, 4.5, 0, { 'verre': 250, 'bouteille': 330 }, null, null],
  ['g-vin', 'Vin (rouge ou blanc)', 'vin|vin rouge|vin blanc|wijn', 'boisson', 85, 0, 2.6, 0, { 'verre': 150 }, null, null],
  ['g-jus-orange', 'Jus d\'orange', 'jus d orange|jus|sinaasappelsap', 'boisson', 44, 0.7, 9, 0.2, { 'verre': 200 }, null, null],
  // Snacks
  ['g-barre-prot', 'Barre protéinée', 'barre proteinee|barre de proteines|protein bar|barre', 'snack', 380, 30, 35, 13, { 'pièce': 55 }, null, null],
  ['g-chips', 'Chips', 'chips', 'snack', 535, 6, 52, 33, { 'sachet': 45 }, null, null],
  ['g-cacahuetes', 'Cacahuètes grillées', 'cacahuetes|arachides|nootjes', 'snack', 590, 26, 13, 49, { 'poignée': 30 }, null, null],
  ['g-noix-cajou', 'Noix de cajou', 'noix de cajou|cajou|cashew', 'snack', 580, 18, 30, 44, { 'poignée': 30 }, null, null],
  ['g-biscuit', 'Biscuit sec', 'biscuit|biscuits|koekje', 'snack', 450, 7, 70, 16, { 'pièce': 10 }, null, null],
  ['g-cookie', 'Cookie', 'cookie|cookies', 'snack', 490, 6, 62, 24, { 'pièce': 20 }, null, null],
  ['g-bonbons', 'Bonbons', 'bonbons|snoep|gummies', 'snack', 340, 4, 80, 0.5, { 'poignée': 30 }, null, null],
  // Sauces
  ['g-andalouse', 'Sauce andalouse', 'andalouse|sauce andalouse', 'sauce', 450, 1, 9, 45, { 'c. à soupe': 15 }, null, null],
  ['g-samourai', 'Sauce samouraï', 'samourai|sauce samourai', 'sauce', 480, 1, 8, 49, { 'c. à soupe': 15 }, null, null],
  ['g-sauce-tomate', 'Sauce tomate', 'sauce tomate|coulis de tomate', 'sauce', 50, 1.5, 7, 1.8, { 'c. à soupe': 20 }, null, null],
  ['g-pesto', 'Pesto', 'pesto', 'sauce', 450, 5, 6, 45, { 'c. à soupe': 15 }, null, null],
  ['g-vinaigrette', 'Vinaigrette', 'vinaigrette|dressing', 'sauce', 450, 0.5, 6, 47, { 'c. à soupe': 15 }, null, null],
  ['g-sauce-soja', 'Sauce soja', 'sauce soja|soja', 'sauce', 60, 8, 6, 0.5, { 'c. à soupe': 15 }, null, null]
];
const GEN = GEN_RAW.map(r => ({ id: r[0], n: r[1], al: r[2].split('|'), cat: r[3], m: [r[4], r[5], r[6], r[7]], units: r[8], state: r[9], twin: r[10], fl: r[11] || null }));
/* V5.3 (V52-05) : UN aliment = UNE valeur. Ces aliments existaient aussi dans OUT_DB (hors-plan) avec d'autres chiffres
 * (café au lait 24 / 48 kcal, gaufre 430 / 333, vinaigrette 400 / 500…). La valeur pour 100 g vient maintenant de la table
 * ci-dessus pour les deux ; l'index de recherche ne garde qu'une ligne, avec l'unité de la portion hors-plan en plus. */
const DUP_OUT = { stoemp: 'g-stoemp', 'chicon-gratin': 'g-chicons-gratin', 'gaufre-liege': 'g-gaufre-liege', huile: 'g-huile-olive', beurre: 'g-beurre', mayo: 'g-mayo', ketchup: 'g-ketchup',
  croissant: 'g-croissant', 'pain-choc': 'g-couque-choco', pistolet: 'g-pistolet', speculoos: 'g-speculoos', glace: 'g-glace', latte: 'g-cafe-lait', cafe: 'g-cafe', eau: 'g-eau',
  saucisse: 'g-saucisse', nuggets: 'g-nuggets', carbonnade: 'g-carbonnades', 'vol-au-vent': 'g-vol-au-vent', riz: 'g-riz-cuit', pates: 'g-pates-cuit', pdt: 'g-pdt-cuit',
  frites: 'g-frites', oeuf: 'g-oeuf', 'sauce-tomate': 'g-sauce-tomate', vinaigrette: 'g-vinaigrette', crevettes: 'g-crevettes', jambon: 'g-jambon',
  cookie: 'g-cookie', 'biere-speciale': 'g-biere-speciale' };
if (typeof OUT_DB !== 'undefined') OUT_DB.forEach(o => {
  const g = DUP_OUT[o.id] && GEN.find(x => x.id === DUP_OUT[o.id]); if (!g || !(o.g > 0)) return;
  const k = o.g / 100, r1 = v => Math.round(v * 10) / 10;
  o.kcal = Math.round(g.m[0] * k); o.p = r1(g.m[1] * k); o.c = r1(g.m[2] * k); o.f = r1(g.m[3] * k); o.dupOf = g.id;
});

const FOOD5 = (() => {
  const UNIT_G = { 'g': 1, 'ml': 1, 'c. à soupe': 15, 'c. à café': 5, 'pinte': 250, 'verre': 200, 'tasse': 250, 'bol': 250, 'canette': 330, 'bouteille': 330, 'poignée': 30 };
  /* V5.3 (V52-02) : unité inconnue pour cet aliment → on DEMANDE (proposition ci-dessous), jamais 1 g */
  const UNIT_GUESS = { 'boîte': 250, 'petite boîte': 120, 'portion': 250, 'assiette': 300, 'pot': 125, 'tranche': 30, 'pièce': 100, 'carré': 10, 'dose': 30, 'bouteille': 500 };
  const CONF = {
    labo: { k: 'labo', t: 'Labo', lvl: 1 }, label: { k: 'label', t: 'Étiquette', lvl: 2 },
    comm: { k: 'comm', t: 'Communauté', lvl: 3 }, perso: { k: 'perso', t: 'Perso', lvl: 4 }, est: { k: 'est', t: 'Estimé', lvl: 5 }
  };
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/['’`-]/g, ' ').replace(/[^a-z0-9%.,\s]/g, ' ').replace(/\s+/g, ' ').trim();

  /* Contrôle de cohérence : kcal annoncées vs 4P + 4G + 9L */
  function coherence(m) {
    const [k, p, c, f] = m; if (!(k > 20)) return { ok: true };
    // les fibres (≈ 2 kcal/g) ne sont pas toujours connues : on tolère des kcal un peu au-dessus du calcul
    const calc = 4 * p + 4 * c + 9 * f; const d = k - calc; const dev = Math.abs(d) / k;
    return { ok: d >= -(0.10 * k + 3) && d <= Math.max(0.20 * k, 15), dev: Math.round(dev * 100), calc: Math.round(calc) };
  }
  /* index unifié. ctx = { catalogue, outDb, userFoods, myRecipes, priceOf(id) } */
  function buildIndex(ctx) {
    const idx = [];
    GEN.forEach(g => idx.push({ key: 'gen:' + g.id, src: 'gen', id: g.id, n: g.n, al: g.al, per: 100, m: g.m, units: Object.assign({ g: 1 }, g.units), conf: CONF.est, srcTxt: 'Valeurs moyennes génériques (tables nutritionnelles, arrondies)', state: g.state, twin: g.twin ? 'gen:' + g.twin : null, cat: g.cat, fl: g.fl }));
    (ctx.catalogue || []).forEach(p => {
      if (!p.m || p.hidden) return;
      const conf = p.ms === 'label' ? CONF.label : p.ms === 'off' ? CONF.comm : CONF.est;
      const units = { g: 1 }; if (p.unit) units['pièce'] = p.unit; if (p.pk && p.pk < 400) units['paquet'] = p.pk;
      idx.push({ x: ctx.microOf ? ctx.microOf(p) : null, key: 'cat:' + p.id, src: 'cat', id: p.id, n: p.n.replace(/^Delhaize\s+/i, ''), al: [p.n, 'delhaize'], per: 100, m: p.m, units, conf, srcTxt: conf === CONF.label ? 'Étiquette du produit' : conf === CONF.comm ? 'Open Food Facts' : 'Valeurs estimées pour ce type de produit', delhaize: /delhaize/i.test(p.n) || true, price: p.pr, pk: p.pk, cat: p.g });
    });
    (ctx.outDb || []).forEach(e => {
      if (e.dupOf) { const g = idx.find(x => x.key === 'gen:' + e.dupOf); if (g && e.u && !g.units[e.u]) g.units[e.u] = e.g; if (g && !g.fl && e.fl && e.fl.length) g.fl = e.fl; return; } // V5.3 (V52-05)
      const per = e.g || 100; const k = 100 / per;
      idx.push({ key: 'out:' + e.id, src: 'out', id: e.id, n: e.n, al: e.al, per: 100, m: [e.kcal * k, e.p * k, e.c * k, e.f * k], units: Object.assign({ g: 1 }, { [e.u]: per }), conf: CONF.est, srcTxt: 'Plat ou portion type, estimation moyenne (±15 %)', fl: e.fl, cat: e.cat });
    });
    Object.keys(ctx.userFoods || {}).forEach(code => {
      const f = ctx.userFoods[code]; if (!f || !(f.kcal >= 0)) return;
      const per = f.per || 100; const k = 100 / per;
      const conf = f.src === 'label' ? CONF.label : f.src === 'off' || f.src === 'openfoodfacts' ? CONF.comm : CONF.perso;
      idx.push({ key: 'usr:' + code, src: 'usr', id: code, n: f.name || 'Aliment', al: [f.name || '', f.brand || ''], per: 100, m: [f.kcal * k, (f.p || 0) * k, (f.c || 0) * k, (f.f || 0) * k], units: Object.assign({ g: 1 }, f.unitG ? { 'pièce': f.unitG } : {}), conf, srcTxt: conf === CONF.comm ? 'Open Food Facts' + (f.completeness ? ' · complétude ' + Math.round(f.completeness * 100) + ' %' : '') : 'Créé par toi', cat: 'perso' });
    });
    (ctx.myRecipes || []).forEach(r => {
      if (!(r.cookedG > 0)) return; const k = 100 / r.cookedG;
      idx.push({ key: 'rec:' + r.id, src: 'rec', id: r.id, n: r.name, al: [r.name], per: 100, m: [r.mac.kcal * k, r.mac.p * k, r.mac.c * k, r.mac.f * k], units: { g: 1, portion: r.portionG || Math.round(r.cookedG / (r.portions || 2)) }, conf: CONF.perso, srcTxt: 'Ta recette (' + r.items.length + ' ingrédients, ' + r.cookedG + ' g cuits)', cat: 'recette' });
    });
    // V5.1 : épices, vinaigres et condiments ont des calories hors protéines/glucides/lipides (acides, fibres) : pas d'alerte
    const LOWMAC = /vinaigre|balsam|[ée]pice|cumin|curry|paprika|herbes|poivre|cannelle|laurier|bouillon|moutarde|soja light|\bail\b/i;
    idx.forEach(e => { e.coh = e.cat === 'boisson' ? { ok: true } : (e.cat === 'epice' || e.cat === 'condiment' || LOWMAC.test(e.n)) ? { ok: true, lowmac: true } : coherence(e.m); e.normAll = norm(e.n + ' ' + (e.al || []).join(' ')); });
    return idx;
  }
  function lev1(a, b) {
    if (a.length === b.length) { const dd = []; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) dd.push(i); if (dd.length === 2 && dd[1] === dd[0] + 1 && a[dd[0]] === b[dd[1]] && a[dd[1]] === b[dd[0]]) return true; } // lettres inversées
    if (Math.abs(a.length - b.length) > 1) return false; let d = 0, i = 0, j = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++d > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } return d + (a.length - i) + (b.length - j) <= 1; }
  /* recherche tolérante aux fautes. filter : 'all' | 'label' | 'delhaize' | 'mine'
   * V5.2 : le nom ou l'alias EXACT passe devant (« pomme » = le fruit, pas les pommes de terre),
   * et boost(e) remonte tes produits (plan de la semaine, favoris, derniers ajouts). */
  function search(index, q, filter, limit, boost) {
    const tq = norm(q).split(' ').filter(t => t.length > 1 && !/^(de|du|des|la|le|les|au|aux|et|d|l)$/.test(t));
    let list = index;
    if (filter === 'label') list = list.filter(e => e.conf.lvl <= 2);
    else if (filter === 'delhaize') list = list.filter(e => e.src === 'cat');
    else if (filter === 'mine') list = list.filter(e => e.src === 'usr' || e.src === 'rec');
    if (!tq.length) return list.slice(0, limit || 30);
    const phrase = tq.join(' ');
    const scored = [];
    list.forEach(e => {
      const words = e.normAll.split(' ');
      let s = 0;
      for (const t of tq) {
        if (words.some(w => w === t)) s += 3;
        else if (words.some(w => w.startsWith(t))) s += 2;
        else if (t.length >= 4 && words.some(w => w.length >= 4 && lev1(w, t))) s += 1.2;
        else { s = -1; break; }
      }
      if (s > 0) {
        const names = [e.n].concat(e.al || []).map(a => norm(a).split(' ').filter(t => t.length > 1 && !/^(de|du|des|la|le|les|au|aux|et|d|l)$/.test(t)).join(' '));
        if (names.some(a => a === phrase)) s += 4; // nom ou alias exact
        else { const best = Math.min.apply(null, names.filter(a => tq.every(t => a.indexOf(t) >= 0)).map(a => a.split(' ').length).concat([99])); if (best < 99) s -= Math.min(2, (best - tq.length) * 0.4); } // mots en trop
        s += (6 - e.conf.lvl) * 0.15 + (norm(e.n).startsWith(tq[0]) ? 1 : 0) - e.n.length / 400 + (boost ? boost(e) || 0 : 0);
        scored.push({ e, s });
      }
    });
    return scored.sort((a, b) => b.s - a.s).slice(0, limit || 30).map(x => x.e);
  }
  /* quantité dans une unité → grammes */
  function unitG(e, unit) { return (e.units && e.units[unit]) || UNIT_G[unit] || null; } // V5.3 : null = unité inconnue pour cet aliment
  function toGrams(e, qty, unit) { const u = unitG(e, unit) || 1; return Math.round(qty * u * 10) / 10; }
  function macrosFor(e, g) { const k = g / (e.per || 100); return { kcal: e.m[0] * k, p: e.m[1] * k, c: e.m[2] * k, f: e.m[3] * k }; }
  function protDensity(e) { return e.m[0] ? Math.round(e.m[1] / e.m[0] * 1000) / 10 : 0; } // g de protéines / 100 kcal
  function costPer100P(e) { return e.price && e.pk && e.m[1] ? Math.round(e.price / (e.pk * e.m[1] / 100) * 100 * 100) / 100 : null; }

  /* Texte libre avec grammes et unités : « 200 g de poulet, 80 g de riz cru, une cuillère à soupe d'huile »
   * V5.2 (contre-audit N1-01, N1-02, N2-11, N2-12) :
   *  • « 100g », « 1,5kg », « 25cl » : le nombre est séparé de l'unité avant l'analyse ;
   *  • les cuillères sont testées avant le litre, et « l » n'est un litre que juste après un nombre (« de l'huile » ≠ 1 L) ;
   *  • fractions (« 1/2 », « ½ », « 3/4 ») et « demi » (« un demi avocat » = 0,5) ;
   *  • cru ou cuit : si la phrase ne le dit pas et que tu n'as pas encore choisi pour cet aliment, la ligne DEMANDE (ask) ;
   *  • une ligne au-delà de 2 000 kcal ou 1 kg est marquée « big » : l'app demande confirmation. */
  const NUM = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60 };
  /* V5.3 (V52-03, V52-06) : nombres écrits en lettres, « cinq cents », « deux cent cinquante », « mille » */
  function wordsNum(n) {
    let total = 0, cur = 0, seen = false;
    for (const t of n.split(' ')) {
      if (NUM[t] != null) { cur += NUM[t]; seen = true; }
      else if (t === 'cent' || t === 'cents') { cur = (cur || 1) * 100; seen = true; }
      else if (t === 'mille') { total += (cur || 1) * 1000; cur = 0; seen = true; }
      else if (seen && t !== 'et') break;
    }
    return seen ? total + cur : null;
  }
  const NW = '(?:\\d|\\b(?:un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|douze|quinze|vingt|trente|cinquante|cent|cents|mille|demi|demie))\\s*';
  const BIG_KCAL = 2000, BIG_G = 1000;
  const UNIT_RX = [ // ordre important : cuillères AVANT litre ; masses et volumes seulement juste après un nombre
    [/\b(?:c\.?\s?a\.?\s?s(?:oupe)?\.?|cuilleres? a soupe|cuilleree?s? a soupe|cas|cs)(?=\s|$)/, 'c. à soupe'],
    [/\b(?:c\.?\s?a\.?\s?c(?:afe)?\.?|cuilleres? a cafe|cuilleree?s? a cafe|cac|cc)(?=\s|$)/, 'c. à café'],
    [/\b(?:cuilleres?|cuillerees?)\b/, 'cuillère'], // V5.3 (V52-06) : « une cuillère de miel » sans « à soupe / à café » → on demande laquelle
    [new RegExp(NW + '(?:kg|kilos?)\\b'), 'kg'], [new RegExp(NW + '(?:g|gr|grs|grammes?)\\b'), 'g'], [new RegExp(NW + 'cl\\b'), 'cl'], [new RegExp(NW + 'ml\\b'), 'ml'], [new RegExp(NW + '(?:l|litres?)\\b'), 'l'], // V5.3 (V52-03) : « un litre », « deux kilos »
    [/\b(?:petites? boites?)\b/, 'petite boîte'], [/\b(?:tranches?)\b/, 'tranche'], [/\b(?:pieces?)\b/, 'pièce'], [/\b(?:pots?)\b/, 'pot'], [/\b(?:canettes?)\b/, 'canette'], [/\b(?:boites?)\b/, 'boîte'], [/\b(?:assiettes?)\b/, 'assiette'], [/\b(?:portions?)\b/, 'portion'],
    [/\b(?:poignees?)\b/, 'poignée'], [/\b(?:carres?)\b/, 'carré'], [/\b(?:doses?)\b/, 'dose'], [/\b(?:pintes?)\b/, 'pinte'], [/\b(?:verres?)\b/, 'verre'], [/\b(?:tasses?)\b/, 'tasse'], [/\b(?:bols?)\b/, 'bol'], [/\b(?:bouteilles?)\b/, 'bouteille']
  ];
  const UNIT_WORDS = /\b(kg|kilos?|g|gr|grs|grammes?|cl|ml|l|litres?|tranches?|pieces?|pots?|petites?|boites?|canettes?|portions?|assiettes?|poignees?|carres?|doses?|pintes?|verres?|tasses?|bols?|bouteilles?|cuilleres?|cuillerees?|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|vingt|trente|quarante|cinquante|soixante|cent|cents|mille|demi|demie|de|du|des|d|la|le|les|au|aux|cru|crus|crue|crues|cuit|cuits|cuite|cuites|peu|environ|quelques|mon|ma|mes)\b/g;
  /* avant toute analyse : unités collées, fractions, « ½ » */
  function prep(seg) {
    return String(seg).replace(/½/g, ' 1/2 ').replace(/¼/g, ' 1/4 ').replace(/¾/g, ' 3/4 ')
      .replace(/(\d)(?=(?:kg|kilos?|g|gr|grs|grammes?|cl|ml|l|litres?)\b)/gi, '$1 ') // « 100g » → « 100 g »
      .replace(/(\d)\s*\/\s*(\d)/g, '$1 sur $2');
  }
  function qtyOf(n) {
    const fr = /(\d+)\s+sur\s+(\d+)/.exec(n);
    if (fr && +fr[2] > 0) { const before = /(\d+)\s+(\d+)\s+sur\s+(\d+)/.exec(n); return before ? +before[1] + (+before[2]) / (+before[3]) : (+fr[1]) / (+fr[2]); }
    const mq = /(\d+(?:[.,]\d+)?)/.exec(n); if (mq) { let q = parseFloat(mq[1].replace(',', '.')); if (/\bet (demi|demie)\b/.test(n)) q += 0.5; return q; }
    if (/\b(demi|demie)\b/.test(n)) { const w = n.split(' ').find(t => NUM[t] != null && NUM[t] > 1); return w ? NUM[w] + 0.5 : 0.5; } // « un demi avocat » = 0,5 ; « deux et demi » = 2,5
    return wordsNum(n); // V5.3 : « cinq cents », « deux cent cinquante »
  }
  /* prefs : { 'gen:g-poulet-cru': 'cuit', … } — ton choix cru / cuit mémorisé par aliment */
  /* V5.3 (V52-06) : « un grand verre », « une grosse banane » (×1,25), « un petit bol » (×0,75) : l'adjectif ne bloque plus la recherche */
  const BIG_RX = /\b(?:grand|grande|grands|grandes|gros|grosse|grosses)\b/;
  const SMALL_RX = /\b(?:petit|petite|petits|petites)\s+(?=(?:verres?|bols?|tasses?|portions?|assiettes?|morceaux?|morceau|cuilleres?)\b)/;
  function parseLine(index, seg, prefs) {
    let n = norm(prep(seg)).replace(/\s+sur\s+/g, ' sur ');
    let size = 1;
    if (BIG_RX.test(n)) { size = 1.25; n = n.replace(BIG_RX, ' ').replace(/\s+/g, ' ').trim(); }
    else if (SMALL_RX.test(n)) { size = 0.75; n = n.replace(SMALL_RX, '').replace(/\s+/g, ' ').trim(); }
    const qty0 = qtyOf(n);
    let unit = null, rest = n; for (const [rx, u] of UNIT_RX) if (rx.test(n)) { unit = u; rest = n.replace(rx, ' '); break; } // l'unité trouvée est retirée du texte (« café » reste un aliment)
    const words = rest.replace(/(\d+(?:[.,]\d+)?)/g, ' ').replace(/\bsur\b/g, ' ').replace(/\bc\./g, ' ').replace(UNIT_WORDS, ' ').replace(/\s+/g, ' ').trim();
    const raw = /\bcrue?s?\b/.test(n), cooked = /\bcuite?s?\b/.test(n);
    const pool = index.filter(e => e.src === 'gen' || e.src === 'out' || e.src === 'usr' || e.src === 'rec');
    const phrase = norm(words).split(' ').filter(t => t.length > 1 && !/^(de|du|des|la|le|les|au|aux|et|d|l)$/.test(t)).join(' ');
    const exact = x => [x.n].concat(x.al || []).some(a => norm(a).split(' ').filter(t => t.length > 1 && !/^(de|du|des|la|le|les|au|aux|et|d|l)$/.test(t)).join(' ') === phrase);
    // les aliments génériques (avec leur version crue ET cuite) passent devant les plats tout faits quand le nom correspond exactement
    const gen = search(pool.filter(x => x.src !== 'out'), words, 'all', 6);
    let hits = gen[0] && (exact(gen[0]) || !gen[0].twin) && exact(gen[0]) ? gen : search(pool, words, 'all', 6);
    if (!hits.length) hits = gen;
    let e = hits[0]; if (!e) return { text: seg, e: null };
    let ask = false; let pairKey = null;
    if (e.twin) {
      const twin = index.find(x => x.key === e.twin);
      const cru = e.state === 'cru' ? e : twin, cuit = e.state === 'cuit' ? e : twin; pairKey = cru ? cru.key : e.key;
      const served = unit === 'assiette' || unit === 'portion' || unit === 'bol'; // V5.3 : « une assiette de pâtes » = cuites
      const want = raw ? 'cru' : cooked ? 'cuit' : served ? 'cuit' : (prefs && prefs[pairKey]) || null;
      if (want === 'cru' && cru) e = cru; else if (want === 'cuit' && cuit) e = cuit;
      else if (!want) { ask = true; e = cru || e; } // ni dit ni mémorisé : on demande (on montre cru par défaut, rien n'est validé)
    }
    let qty = qty0; let g; let unk = null;
    if (unit === 'kg') g = (qty || 1) * 1000; else if (unit === 'cl') g = (qty || 1) * 10; else if (unit === 'l') g = (qty || 1) * 1000;
    else if (unit === 'g' || unit === 'ml') g = qty || 100;
    else if (unit === 'cuillère') { // V5.3 (V52-06) : laquelle ? on propose les deux
      const q = qty || 1, ca = unitG(e, 'c. à café') || 5, so = unitG(e, 'c. à soupe') || 15;
      unk = { unit, opts: [{ lab: 'c. à café', g: Math.round(q * ca), unit: 'c. à café' }, { lab: 'c. à soupe', g: Math.round(q * so), unit: 'c. à soupe' }] };
      g = q * ca;
    }
    else if (unit) {
      const u = unitG(e, unit) || (unit === 'portion' && unitG(e, 'bol')) || null;
      if (u) g = (qty || 1) * u * size;
      else { // V5.3 (V52-02) : unité inconnue pour cet aliment → question, jamais 1 g
        const other = Object.keys(e.units || {}).find(k => k !== 'g');
        const per = unit === 'portion' && other ? e.units[other] : (UNIT_GUESS[unit] || (other ? e.units[other] : 100));
        const guess = Math.round((qty || 1) * per * size);
        unk = { unit, opts: [{ lab: '≈ ' + guess + ' g', g: guess, unit: 'g' }] };
        g = guess;
      }
    }
    else if (qty != null) { const u = Object.keys(e.units).find(k => k !== 'g'); g = u ? toGrams(e, qty, u) * size : qty; unit = u || 'g'; }
    else { const u = Object.keys(e.units).find(k => k !== 'g'); g = (u ? e.units[u] : 100) * size; unit = u || 'g'; qty = 1; }
    g = Math.round(g); const mac = macrosFor(e, g);
    return { text: seg, e, g, unit: unit || 'g', qty: qty || 1, mac, alt: hits.filter(x => x !== e && x.key !== e.twin).slice(0, 3), ask, unk, pairKey, size, big: mac.kcal > BIG_KCAL || (g > BIG_G && mac.kcal > 150) }; // V5.3 : 2 L d'eau ne demandent pas de confirmation
  }
  /* choisir cru ou cuit pour une ligne (même quantité en grammes) */
  function setState(index, line, st) {
    if (!line || !line.e) return line;
    const other = line.e.twin ? index.find(x => x.key === line.e.twin) : null;
    const e = line.e.state === st ? line.e : other && other.state === st ? other : line.e;
    const mac = macrosFor(e, line.g);
    return Object.assign({}, line, { e, mac, ask: false, big: mac.kcal > BIG_KCAL || (line.g > BIG_G && mac.kcal > 150) });
  }
  function parseText(index, text, prefs) {
    text = String(text || '').replace(/([^\d\s]),(\d)/g, '$1, $2'); // V5.3 (V52-06) : « poulet,80 g de riz » = 2 lignes (« 1,5 kg » reste un nombre)
    return String(text || '').split(/\n|;|,(?!\d)|\+|\s+(?:et|avec|plus)\s+(?!demi)/i).map(s => s.trim()).filter(Boolean).map(s => parseLine(index, s, prefs));
  }
  return { GEN, CONF, coherence, buildIndex, search, toGrams, unitG, wordsNum, macrosFor, protDensity, costPer100P, parseText, parseLine, setState, norm, UNIT_G, BIG_KCAL, BIG_G };
})();
if (typeof module !== 'undefined') module.exports = FOOD5;
