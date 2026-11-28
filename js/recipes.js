/* Recettes V1.
 * Chaque dîner est cuisiné en DOUBLE : la 2e portion = déjeuner du lendemain (boîte).
 * Rôles des ingrédients :
 *  P = source de protéines (quantité ajustée automatiquement)
 *  C = féculent (quantité ajustée automatiquement)
 *  V = légumes (fixe)   X = complément (fixe)   F = matière grasse (fixe)
 *  S = assaisonnement (quantité indicative, pas comptée)
 * Les {id} dans les étapes sont remplacés par la quantité TOTALE à cuisiner.
 * Les {id.p} sont remplacés par la quantité de TA portion du moment.
 */

const DINNERS = [
  {
    id: 'curry-poulet', n: 'Poulet curry doux, riz basmati & haricots verts',
    prot: 'volaille', carb: 'riz', rice: true, time: '15 min',
    items: [
      { id: 'poulet-filet', role: 'P', g: 120, min: 80, max: 200 },
      { id: 'basmati', role: 'C', g: 60, min: 30, max: 105 },
      { id: 'hv-s', role: 'V', g: 150 },
      { id: 'yaourt', role: 'X', g: 60, label: 'pour la sauce' },
      { id: 'huile-ev', role: 'F', g: 8 },
      { id: 'curry', role: 'S', txt: '1 c. à café' },
      { id: 'ail-gran', role: 'S', txt: '½ c. à café' },
      { id: 'sel', role: 'S', txt: '1 pincée' }
    ],
    steps: [
      'Taque 1 — casserole : porte 1,5 L d\'eau salée à ébullition, verse le riz ({basmati}). Compte 11 min.',
      'Taque 2 — poêlon : pendant ce temps, coupe le poulet ({poulet-filet}) en dés. Huile ({huile-ev}), feu moyen-vif, 6–7 min en remuant.',
      'À 6 min de la fin du riz : ajoute les haricots verts surgelés ({hv-s}) DANS la casserole du riz (une seule casserole à laver).',
      'Fin de cuisson du poulet : curry + ail, 30 s. Coupe le feu, ajoute le yaourt ({yaourt}) et mélange. Hors du feu, sinon il tranche.',
      'Égoutte riz + haricots ensemble. Sers ta portion, mets le reste en boîte dès que c\'est tiède.'
    ],
    leftover: 'Réchauffe 2 min au micro-ondes, ou mange tiède. Le riz cuit se garde 24 h au frigo : ne le laisse pas traîner à température ambiante.'
  },
  {
    id: 'pates-poulet', n: 'Pâtes complètes, poulet, champignons & épinards',
    prot: 'volaille', carb: 'pates', time: '15 min',
    items: [
      { id: 'poulet-aig', role: 'P', g: 110, min: 70, max: 190 },
      { id: 'penne-compl', role: 'C', g: 70, min: 30, max: 110 },
      { id: 'champi-s', role: 'V', g: 100 },
      { id: 'epinard-s', role: 'V', g: 100 },
      { id: 'ff-maigre', role: 'X', g: 50, label: 'remplace la crème' },
      { id: 'huile-ev', role: 'F', g: 8 },
      { id: 'ail-gran', role: 'S', txt: '½ c. à café' },
      { id: 'poivre', role: 'S', txt: 'au goût' }
    ],
    steps: [
      'Taque 1 — casserole : eau salée à ébullition, pâtes ({penne-compl}) 10–11 min.',
      'Taque 2 — poêlon : huile ({huile-ev}), aiguillettes ({poulet-aig}) 5 min à feu vif.',
      'Ajoute champignons ({champi-s}) et épinards ({epinard-s}) surgelés directement, 5–6 min, jusqu\'à évaporation de l\'eau. Ail.',
      'Égoutte les pâtes en gardant 3 c. à soupe d\'eau de cuisson. Hors du feu : fromage frais ({ff-maigre}) + cette eau dans le poêlon → sauce crémeuse, sans gras.',
      'Mélange les pâtes dans le poêlon. Ta portion dans l\'assiette, le reste en boîte.'
    ],
    leftover: 'Bon froid ou réchauffé. Ajoute 1 c. à soupe d\'eau avant de réchauffer.'
  },
  {
    id: 'sardines-pdt', n: 'Salade tiède pommes de terre, sardines & haricots verts',
    prot: 'poisson-gras', carb: 'pdt', time: '18 min',
    items: [
      { id: 'sardines-dlz', role: 'P', g: 90, min: 60, max: 135, label: 'égouttées' },
      { id: 'pdt', role: 'C', g: 220, min: 80, max: 320, label: 'épluchées' },
      { id: 'hv-s', role: 'V', g: 200 },
      { id: 'moutarde', role: 'X', g: 10 },
      { id: 'citron', role: 'X', g: 15, label: 'jus' },
      { id: 'huile-ev', role: 'F', g: 4 },
      { id: 'poivre', role: 'S', txt: 'au goût' }
    ],
    steps: [
      'Taque 1 — casserole : pommes de terre ({pdt}) en cubes, eau froide salée, 15 min après ébullition.',
      'À 6 min de la fin : ajoute les haricots verts surgelés ({hv-s}) dans la même casserole.',
      'Pendant ce temps, dans le saladier : moutarde ({moutarde}) + citron ({citron}) + huile ({huile-ev}) + poivre, mélange.',
      'Égoutte pommes de terre et haricots, verse-les tièdes sur la vinaigrette. Ajoute les sardines égouttées ({sardines-dlz}) en gros morceaux.',
      'Ta portion, le reste en boîte. Une seule casserole et un saladier à laver, pas de poêlon.'
    ],
    leftover: 'Se mange froid : c\'est une salade, parfait en boîte.',
    tip: 'Petit poisson gras : riche en oméga-3, pauvre en mercure, et bien moins cher au kilo que le saumon.'
  },
  {
    id: 'colin-puree', n: 'Colin, purée maison pommes de terre–carottes, petits pois',
    prot: 'poisson-blanc', carb: 'pdt', time: '20 min',
    items: [
      { id: 'colin-s', role: 'P', g: 150, min: 100, max: 230 },
      { id: 'pdt', role: 'C', g: 220, min: 80, max: 320, label: 'épluchées' },
      { id: 'carotte-s', role: 'V', g: 100 },
      { id: 'pois-s', role: 'V', g: 80 },
      { id: 'lait', role: 'X', g: 60, label: 'pour la purée' },
      { id: 'huile-ev', role: 'F', g: 5 },
      { id: 'sel', role: 'S', txt: '1 pincée' },
      { id: 'herbes', role: 'S', txt: '½ c. à café' }
    ],
    steps: [
      'Taque 1 — casserole : pommes de terre ({pdt}) en cubes + carottes surgelées ({carotte-s}), eau froide salée, 15 min.',
      'Taque 2 — poêlon : colin encore surgelé ({colin-s}) + 4 c. à soupe d\'eau + herbes, couvercle, feu moyen 10 min. Ajoute les petits pois ({pois-s}) autour pour les 5 dernières minutes.',
      'Égoutte pommes de terre et carottes, écrase-les à la fourchette avec le lait ({lait}) et l\'huile ({huile-ev}).',
      'Ta portion, le reste en boîte (poisson et purée dans la même boîte).'
    ],
    leftover: 'Réchauffe doucement (2 min au micro-ondes, couvercle entrouvert).'
  },
  {
    id: 'dahl', n: 'Dahl de lentilles corail, épinards & couscous complet',
    prot: 'legumineuse', carb: 'couscous', time: '20 min',
    items: [
      { id: 'lent-corail', role: 'X', g: 65, label: 'sèches' },
      { id: 'couscous-compl', role: 'C', g: 30, min: 0, max: 100 },
      { id: 'epinard-s', role: 'V', g: 100 },
      { id: 'tomates-cubes', role: 'V', g: 100 },
      { id: 'oignon-s', role: 'V', g: 50 },
      { id: 'skyr', role: 'P', g: 100, min: 60, max: 250, label: 'sur le dessus' },
      { id: 'huile-ev', role: 'F', g: 5 },
      { id: 'cumin', role: 'S', txt: '½ c. à café', opt: true },
      { id: 'curry', role: 'S', txt: '1 c. à café' }
    ],
    steps: [
      'Taque 1 — casserole : huile ({huile-ev}) + oignons surgelés ({oignon-s}) 3 min. Curry (+ cumin si tu en as) 30 s.',
      'Ajoute les lentilles rincées ({lent-corail}), les tomates ({tomates-cubes}) et {lent-corail*3} d\'eau. 15 min à feu doux, en remuant de temps en temps.',
      'Ajoute les épinards surgelés ({epinard-s}) pour les 5 dernières minutes. Sel.',
      'Taque 2 — petite casserole : fais bouillir {couscous-compl*1.1} d\'eau salée, verse sur le couscous ({couscous-compl}) hors du feu, couvercle 5 min, égraine.',
      'Sers avec le skyr ({skyr.p}) par-dessus. Le reste du dahl et du couscous en boîte, le skyr à part.'
    ],
    leftover: 'Le dahl est encore meilleur le lendemain. Ajoute un fond d\'eau avant de réchauffer, le skyr après.',
    tip: 'Les lentilles corail n\'ont pas de peau : ce sont les plus digestes des légumineuses. La 1re fois, si tu n\'en manges pas souvent, garde une petite portion.'
  },
  {
    id: 'tofu-boulgour', n: 'Tofu sauté, poivron & brocoli, boulgour',
    prot: 'tofu', carb: 'boulgour', time: '15 min',
    items: [
      { id: 'tofu', role: 'P', g: 160, min: 100, max: 220 },
      { id: 'boulgour', role: 'C', g: 65, min: 35, max: 100 },
      { id: 'poivron', role: 'V', g: 100 },
      { id: 'brocoli-s', role: 'V', g: 80 },
      { id: 'pois-s', role: 'V', g: 70 },
      { id: 'huile-ev', role: 'F', g: 6 },
      { id: 'soja', role: 'X', g: 10, label: 'à la fin' },
      { id: 'ail-gran', role: 'S', txt: '½ c. à café' }
    ],
    steps: [
      'Taque 1 — casserole : boulgour ({boulgour}) + {boulgour*2.5} d\'eau salée, 12 min à couvert.',
      'Égoutte bien le tofu ({tofu}) en le pressant entre deux feuilles d\'essuie-tout, coupe-le en dés.',
      'Taque 2 — poêlon : huile ({huile-ev}), tofu 6–8 min à feu moyen-vif sans trop le remuer pour qu\'il dore.',
      'Ajoute le poivron en lanières ({poivron}), le brocoli ({brocoli-s}) et les petits pois surgelés ({pois-s}) + 2 c. à soupe d\'eau, 5 min. Sauce soja ({soja}) + ail à la fin.',
      'Ta portion, le reste en boîte.'
    ],
    leftover: 'Bon réchauffé. Une goutte de sauce soja en plus si besoin.'
  },
  {
    id: 'tortilla', n: 'Tortilla pommes de terre–poivron & fromage frais aux herbes',
    prot: 'oeufs', carb: 'pdt', time: '25 min',
    items: [
      { id: 'oeufs6', role: 'X', g: 100 },
      { id: 'ff-maigre', role: 'P', g: 150, min: 60, max: 320, label: 'à côté, aux herbes' },
      { id: 'pdt', role: 'C', g: 200, min: 80, max: 320, label: 'épluchées' },
      { id: 'poivron', role: 'V', g: 80 },
      { id: 'oignon-s', role: 'V', g: 60 },
      { id: 'huile-ev', role: 'F', g: 8 },
      { id: 'herbes', role: 'S', txt: '1 c. à café' },
      { id: 'sel', role: 'S', txt: '1 pincée' }
    ],
    steps: [
      'Taque 1 — casserole : pommes de terre ({pdt}) en rondelles fines, 8 min dans l\'eau salée bouillante. Égoutte.',
      'Taque 2 — poêlon : huile ({huile-ev}), oignons surgelés ({oignon-s}) + poivron en dés ({poivron}) 4 min.',
      'Ajoute les pommes de terre, puis les œufs battus et salés ({oeufs6}). Couvercle, feu DOUX, 8 min.',
      'Fais glisser la tortilla sur une assiette, retourne-la dans le poêlon, 3 min de plus.',
      'Pendant ce temps : fromage frais ({ff-maigre}) + herbes + poivre. Coupe la tortilla en deux : une moitié maintenant, l\'autre en boîte.'
    ],
    leftover: 'Se mange froide, c\'est parfait pour une boîte.',
    tip: 'Œufs + féculent + fromage frais maigre, sans sauce riche : ça reste léger à digérer.'
  },
  {
    id: 'maquereau-pates', n: 'Pâtes complètes au maquereau, tomate & courgette',
    prot: 'poisson-gras', carb: 'pates', time: '12 min',
    items: [
      { id: 'maquereau', role: 'P', g: 120, min: 80, max: 200 },
      { id: 'penne-compl', role: 'C', g: 75, min: 30, max: 110 },
      { id: 'courgette', role: 'V', g: 150 },
      { id: 'pulpe', role: 'V', g: 100 },
      { id: 'ail-gran', role: 'S', txt: '½ c. à café' },
      { id: 'herbes', role: 'S', txt: '½ c. à café' }
    ],
    steps: [
      'Taque 1 — casserole : eau salée, pâtes complètes ({penne-compl}) 10–11 min.',
      'Taque 2 — poêlon SANS huile (le maquereau en apporte) : courgette en dés ({courgette}) + 2 c. à soupe d\'eau, 5 min.',
      'Ajoute la pulpe de tomates ({pulpe}), ail, herbes, puis les filets de maquereau émiettés AVEC leur sauce ({maquereau}). 3 min.',
      'Mélange les pâtes égouttées dans le poêlon. Ta portion, le reste en boîte.'
    ],
    leftover: 'Se mange froid en salade de pâtes ou réchauffé.',
    tip: 'Petit poisson gras : riche en oméga-3 et pauvre en mercure. Il remplace le thon.'
  },
  {
    id: 'dinde-polenta', n: 'Dinde à la moutarde, polenta & haricots verts',
    prot: 'volaille', carb: 'polenta', time: '15 min',
    items: [
      { id: 'dinde', role: 'P', g: 120, min: 80, max: 200 },
      { id: 'polenta', role: 'C', g: 55, min: 30, max: 110 },
      { id: 'hv-s', role: 'V', g: 150 },
      { id: 'moutarde', role: 'X', g: 10 },
      { id: 'yaourt', role: 'X', g: 50, label: 'pour la sauce' },
      { id: 'huile-ev', role: 'F', g: 5 },
      { id: 'herbes', role: 'S', txt: '½ c. à café' }
    ],
    steps: [
      'Taque 2 — poêlon : huile ({huile-ev}), escalopes ({dinde}) 3 min par face, feu moyen-vif. Réserve-les sur une assiette.',
      'Même poêlon : haricots verts surgelés ({hv-s}) + 3 c. à soupe d\'eau, couvercle, 7 min.',
      'Taque 1 — casserole : porte {polenta*4} d\'eau salée à ébullition, verse la polenta ({polenta}) en pluie, 5 min en remuant. Herbes.',
      'Remets la dinde dans le poêlon 1 min, coupe le feu : moutarde ({moutarde}) + yaourt ({yaourt}). Mélange.',
      'Ta portion, le reste en boîte.'
    ],
    leftover: 'La polenta se raffermit au frigo : réchauffe-la en tranches 2 min, c\'est très bon.'
  },
  {
    id: 'colin-tomate', n: 'Colin tomate-paprika, couscous & courgette',
    prot: 'poisson-blanc', carb: 'couscous', time: '15 min',
    items: [
      { id: 'colin-s', role: 'P', g: 150, min: 100, max: 230 },
      { id: 'couscous-compl', role: 'C', g: 60, min: 30, max: 105 },
      { id: 'courgette', role: 'V', g: 150 },
      { id: 'tomates-cubes', role: 'V', g: 150 },
      { id: 'huile-ev', role: 'F', g: 8 },
      { id: 'paprika', role: 'S', txt: '1 c. à café' },
      { id: 'ail-gran', role: 'S', txt: '½ c. à café' }
    ],
    steps: [
      'Taque 2 — poêlon : huile ({huile-ev}), courgette en dés ({courgette}) 3 min.',
      'Ajoute les tomates ({tomates-cubes}), paprika, ail. Pose le colin surgelé ({colin-s}) dessus. Couvercle, feu moyen, 10–12 min.',
      'Taque 1 — casserole : fais bouillir {couscous-compl*1.1} d\'eau salée, verse sur le couscous ({couscous-compl}) hors du feu, couvercle 5 min.',
      'Ta portion, le reste en boîte.'
    ],
    leftover: 'Réchauffe doucement avec la sauce tomate : le poisson reste moelleux.'
  },
  {
    id: 'poulet-cuisse-pdt', n: 'Cuisses de poulet poêlées, pommes de terre dorées & carottes',
    prot: 'volaille', carb: 'pdt', time: '25 min',
    items: [
      { id: 'poulet-cuisse', role: 'P', g: 120, min: 80, max: 200 },
      { id: 'pdt', role: 'C', g: 220, min: 80, max: 320, label: 'épluchées' },
      { id: 'carotte-s', role: 'V', g: 150 },
      { id: 'huile-ev', role: 'F', g: 8 },
      { id: 'paprika', role: 'S', txt: '1 c. à café' },
      { id: 'herbes', role: 'S', txt: '½ c. à café' }
    ],
    steps: [
      'Taque 1 — casserole : pommes de terre en cubes ({pdt}) + carottes ({carotte-s}), eau salée, 10 min (précuisson). Égoutte.',
      'Taque 2 — poêlon : huile ({huile-ev}), filets de cuisse ({poulet-cuisse}) assaisonnés paprika + herbes, 5 min par face.',
      'Ajoute pommes de terre et carottes dans le poêlon, 5–6 min à feu moyen-vif pour dorer.',
      'Ta portion, le reste en boîte.'
    ],
    leftover: 'Réchauffe au poêlon 3 min si tu peux (plus croustillant), sinon micro-ondes.'
  }
];

/* Petit-déjeuner (spec) : bol flocons d'avoine + protéines + fruit */
const BREAKFASTS = [
  {
    id: 'porridge', n: 'Porridge avoine–skyr, banane & beurre de cacahuète', time: '5 min', kind: 'pdj',
    items: [
      { id: 'avoine', role: 'C', g: 50, min: 30, max: 90 },
      { id: 'skyr', role: 'P', g: 150, min: 80, max: 250 },
      { id: 'lait', role: 'X', g: 150 },
      { id: 'banane', role: 'X', g: 60 },
      { id: 'pb', role: 'F', g: 10 },
      { id: 'cannelle', role: 'S', txt: '1 pincée', opt: true }
    ],
    steps: [
      'Casserole : flocons ({avoine}) + lait ({lait}) + 50 ml d\'eau, 4 min à feu doux en remuant.',
      'Hors du feu : skyr ({skyr}), banane en rondelles ({banane}), beurre de cacahuète ({pb}), cannelle.'
    ]
  },
  {
    id: 'avoine-oeufs', n: 'Porridge au skyr, 2 œufs brouillés & pomme', time: '6 min', kind: 'pdj',
    items: [
      { id: 'avoine', role: 'C', g: 40, min: 20, max: 80 },
      { id: 'skyr', role: 'P', g: 100, min: 50, max: 220 },
      { id: 'oeufs6', role: 'X', g: 100 },
      { id: 'pomme', role: 'X', g: 130 },
      { id: 'huile-ev', role: 'F', g: 2 },
      { id: 'sel', role: 'S', txt: '1 pincée' }
    ],
    steps: [
      'Taque 1 — casserole : flocons ({avoine}) + 150 ml d\'eau, 4 min à feu doux. Hors du feu, ajoute le skyr ({skyr}).',
      'Taque 2 — poêlon : 2 gouttes d\'huile ({huile-ev}), œufs battus ({oeufs6}), feu DOUX en remuant 2–3 min. Retire-les encore crémeux.',
      'Avec la pomme ({pomme}).'
    ]
  },
  {
    id: 'bol-ff', n: 'Bol fromage frais, flocons, framboises & cacahuètes', time: '3 min', kind: 'pdj',
    items: [
      { id: 'ff-maigre', role: 'P', g: 220, min: 120, max: 350 },
      { id: 'avoine', role: 'C', g: 45, min: 25, max: 100 },
      { id: 'framboise-s', role: 'X', g: 70 },
      { id: 'cacahuete', role: 'F', g: 12 }
    ],
    steps: [
      'Framboises surgelées ({framboise-s}) : 1 min à la casserole avec 1 c. à soupe d\'eau.',
      'Dans un bol : fromage frais ({ff-maigre}), flocons crus ({avoine}), framboises, cacahuètes concassées ({cacahuete}).'
    ]
  }
];

/* Collation (spec) : fromage blanc 0 % + fruit, 1 h 15 avant la séance */
const SNACKS = [
  {
    id: 'ff-banane', n: 'Pré-séance : fromage frais maigre & banane', time: '1 min', kind: 'collation', for: 'muscu',
    items: [
      { id: 'ff-maigre', role: 'P', g: 200, min: 120, max: 350 },
      { id: 'banane', role: 'C', g: 110, min: 60, max: 240 }
    ],
    steps: ['1 h 15 avant la séance : fromage frais ({ff-maigre}) + banane en rondelles ({banane}). Léger et rapide à digérer.']
  },
  {
    id: 'ff-pomme', n: 'Fromage frais maigre & pomme', time: '1 min', kind: 'collation', for: 'repos',
    items: [
      { id: 'ff-maigre', role: 'P', g: 200, min: 120, max: 350 },
      { id: 'pomme', role: 'C', g: 150, min: 65, max: 280 }
    ],
    steps: ['Fromage frais ({ff-maigre}) + pomme en dés ({pomme}), cannelle si tu veux.']
  }
];
