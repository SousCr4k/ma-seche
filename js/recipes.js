/* Recettes — version « grand débutant » (V3.3 : sans lactose (ou presque), zéro amande, zéro champignon).
 * Chaque souper est cuisiné en DOUBLE : la 2e portion = dîner du lendemain (boîte au frigo).
 * Rôles des ingrédients :
 *  P = source de protéines (quantité ajustée automatiquement)
 *  C = féculent (quantité ajustée automatiquement)
 *  V = légumes (fixe)   X = complément (fixe)   F = matière grasse (fixe)
 *  S = assaisonnement (dose donnée dans les étapes, pas comptée)
 * Dans les étapes :
 *  {id}        → quantité TOTALE à cuisiner (ce soir + demain midi)
 *  {id.p}      → quantité de TA portion du moment
 *  {id*N}      → volume d'eau = quantité × N (en ml)
 *  {feu:xxx}   → niveau de la taque (doux, moyen-doux, moyen, moyen-vif, vif) converti selon tes taques (Réglages)
 *  {part}      → comment partager entre ce soir et demain
 *  « ## Titre » → titre de section (non numéroté)
 *  « Taque 1 — » / « Taque 2 — » → la taque à utiliser (Taque 1 = casserole, Taque 2 = poêlon)
 *  « [×2] … » → étape affichée seulement si tu cuisines en double (souper + dîner de demain) ; « [×1] … » → seulement pour 1 portion (V5.3)
 * Repère des cuillères : c. à café = petite cuillère (≈ 5 ml), c. à soupe = grande cuillère (≈ 15 ml). « Rase » = sans dôme.
 * V5.3 : catégories de protéines des soupers (prot) : volaille, boeuf, poisson-blanc, poisson-gras, crustace,
 *        legumineuse, tofu, tempeh, oeufs. La rotation de la semaine (engine.js) s'en sert pour composer les 5 soupers.
 */

const DINNERS = [
  {
    id: 'curry-poulet', n: 'Poulet curry doux, riz & haricots verts',
    prot: 'volaille', carb: 'riz', rice: true, time: '30 min',
    items: [
      { id: 'poulet-filet', role: 'P', g: 120, min: 80, max: 200 },
      { id: 'basmati', role: 'C', g: 60, min: 30, max: 105 },
      { id: 'hv-s', role: 'V', g: 150 },
      { id: 'fb-sl', role: 'X', g: 60, label: 'pour la sauce' },
      { id: 'huile-ev', role: 'F', g: 8 },
      { id: 'curry', role: 'S', txt: '2 c. à café rases' },
      { id: 'ail-gran', role: 'S', txt: '1 c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 1 pincée' }
    ],
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole + son couvercle, le poêlon, la passoire, la planche, un couteau, une cuillère en bois, la balance et 1 boîte avec couvercle.',
      'Pèse le riz ({basmati}) dans un bol. Rince-le : couvre-le d\'eau froide, remue avec la main, vide l\'eau trouble. Fais-le 3 fois.',
      'Laisse les haricots verts ({hv-s}) au congélateur : ils cuisent directement surgelés.',
      'Pèse le poulet ({poulet-filet}). S\'il n\'est pas déjà en cubes, coupe-le en dés de 2 cm. Lave tout de suite tes mains, la planche et le couteau au savon.',
      'Pèse le fromage blanc sans lactose ({fb-sl}) dans un bol et laisse-le à côté.',
      '## Cuisson',
      'Taque 1 — Grande casserole : 1,5 L d\'eau + 1 c. à café rase de sel. Couvercle. Allume à {feu:vif}.',
      'Taque 1 — Attends que l\'eau rebouille (1 à 2 min) : grosses bulles partout.', // V5.3 (R-02) : l'eau vient de la bouilloire
      'Taque 1 — Verse le riz, remue 10 s pour qu\'il n\'accroche pas. Enlève le couvercle et baisse à {feu:moyen}. Compte 11 min.',
      'Taque 2 — Juste après : allume à {feu:moyen-vif}, pose le poêlon vide et laisse-le chauffer 2 min.',
      'Taque 2 — Verse l\'huile ({huile-ev}), puis le poulet en une seule couche. N\'y touche pas pendant 2 min : il dore.',
      'Taque 2 — Retourne les morceaux et laisse cuire 4 min en remuant toutes les minutes.',
      'Taque 1 — Quand il reste 6 min au riz : verse les haricots surgelés directement dans l\'eau du riz et remue.',
      'Taque 2 — Vérifie le poulet : coupe le plus gros morceau en deux. Plus aucune trace rose et jus clair = cuit. Sinon, 1 min de plus.',
      'Taque 2 — Saupoudre 2 c. à café rases de curry + 1 c. à café rase d\'ail granulé + 1 pincée de sel. Remue 30 s, pas plus : les épices brûlent vite.',
      'Taque 2 — Éteins et RETIRE le poêlon de la taque (elle reste chaude plusieurs minutes). Attends 1 min.',
      'Ajoute le fromage blanc dans le poêlon et mélange : tu obtiens une sauce crémeuse. Toujours hors du feu, sinon elle fait des grumeaux.',
      'Taque 1 — Goûte un grain de riz : tendre, sans cœur dur = prêt. Éteins, verse riz + haricots dans la passoire au-dessus de l\'évier, secoue.',
      '## Partage & portion de demain',
      'Partage riz-haricots et poulet en 2 : {part}.',
      'Mange ta portion. Mets l\'autre dans la boîte, sans couvercle, pour qu\'elle tiédisse : 30 min maximum.',
      'Ferme la boîte et mets-la au frigo. Le riz cuit ne doit jamais rester plus d\'1 h hors du frigo.'
    ],
    reheat: [
      'Sors : la petite casserole + son couvercle et une cuillère.',
      'Vide la boîte dans la casserole et ajoute 3 c. à soupe d\'eau (le riz a séché au frigo).',
      'Taque 1 — Couvercle, {feu:moyen}. Compte 6 min et remue à mi-temps.',
      'Vérifie : ça doit fumer et être brûlant au centre. Sinon, 2 min de plus. Le riz se réchauffe toujours à fond, jamais tiède.'
    ],
    leftover: 'Réchauffe à la casserole avec 3 c. à soupe d\'eau, jusqu\'à ce que ce soit brûlant au centre.'
  },
  {
    id: 'pates-poulet', n: 'Pâtes complètes, poulet, poivron & épinards',
    prot: 'volaille', carb: 'pates', time: '30 min',
    items: [
      { id: 'poulet-aig', role: 'P', g: 110, min: 70, max: 190 },
      { id: 'penne-compl', role: 'C', g: 70, min: 30, max: 110 },
      { id: 'poivron', role: 'V', g: 100 },
      { id: 'epinard-s', role: 'V', g: 100 },
      { id: 'fb-sl', role: 'X', g: 50, label: 'remplace la crème' },
      { id: 'huile-ev', role: 'F', g: 8 },
      { id: 'ail-gran', role: 'S', txt: '1 c. à café rase' },
      { id: 'poivre', role: 'S', txt: '2 pincées' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau)' }
    ],
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole + son couvercle, le poêlon + son couvercle, la passoire, la planche, un couteau, une cuillère en bois, une tasse et 1 boîte.',
      'Pèse les pâtes ({penne-compl}) dans un bol.',
      'Lave le poivron ({poivron}). Coupe-le en 2, enlève la queue, les graines et les parties blanches, puis coupe-le en lanières de 1 cm.',
      'Pèse les épinards ({epinard-s}) dans un bol. Ils restent surgelés : ils vont directement dans le poêlon.',
      'Coupe le poulet ({poulet-aig}) en morceaux de 3 cm. Lave mains, planche et couteau au savon.',
      'Pèse le fromage blanc sans lactose ({fb-sl}) dans un petit bol.',
      '## Cuisson',
      'Taque 1 — Grande casserole : 2 L d\'eau + 1 c. à café rase de sel. Couvercle, {feu:vif}. L\'ébullition prend environ 9 min.',
      'Taque 1 — Verse les pâtes, remue 10 s. Sans couvercle, {feu:moyen-vif}. Compte 11 min et remue 2 fois pendant la cuisson.',
      'Taque 2 — Allume à {feu:moyen-vif}, pose le poêlon 2 min pour qu\'il chauffe. Huile ({huile-ev}), puis le poulet. N\'y touche pas pendant 2 min.',
      'Taque 2 — Retourne le poulet, encore 3 min en remuant chaque minute.',
      'Taque 2 — Ajoute le poivron et les épinards surgelés. Couvercle : 3 min (les épinards décongèlent, le poivron s\'attendrit).',
      'Taque 2 — Retire le couvercle. Cuis 4 min en remuant : l\'eau doit s\'évaporer (plus de liquide au fond).',
      'Taque 2 — Coupe le plus gros morceau de poulet : plus aucune trace rose = cuit. Ajoute 1 c. à café rase d\'ail + 2 pincées de poivre, remue 30 s.',
      'Taque 1 — Goûte une penne : tendre avec un tout petit cœur ferme = prête. Avant d\'égoutter, prends 4 c. à soupe d\'eau de cuisson dans la tasse.',
      'Égoutte les pâtes dans la passoire.',
      'Taque 2 — Éteins et retire le poêlon de la taque. Ajoute le fromage blanc + l\'eau de cuisson de la tasse, mélange : sauce crémeuse.',
      'Verse les pâtes dans le poêlon et mélange 30 s.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis couvercle et frigo.'
    ],
    reheat: [
      'Vide la boîte dans le poêlon et ajoute 3 c. à soupe d\'eau.',
      'Taque 2 — Couvercle, {feu:moyen-doux}. Compte 5 min et remue à mi-temps.',
      'Ça doit être brûlant au centre. Tu peux aussi le manger froid, sorti du frigo 10 min avant.'
    ],
    leftover: 'Réchauffe au poêlon avec 3 c. à soupe d\'eau, ou mange froid.'
  },
  {
    id: 'sardines-pdt', n: 'Salade tiède pommes de terre, sardines & haricots verts',
    prot: 'poisson-gras', carb: 'pdt', time: '30 min',
    items: [
      { id: 'sardines-dlz', role: 'P', g: 90, min: 60, max: 135, label: 'égouttées, servies froides à côté' },
      { id: 'oeufs6', role: 'X', g: 50, label: '1 œuf dur par portion' }, // V5.4 (V53-03) : 28 → ≈ 34 g de protéines
      { id: 'pdt', role: 'C', g: 220, min: 80, max: 320, label: 'épluchées' },
      { id: 'hv-s', role: 'V', g: 200 },
      { id: 'moutarde', role: 'X', g: 10 },
      { id: 'citron', role: 'X', g: 15, label: 'jus' },
      // V5.5 (V54-01) : plus d'huile — les sardines apportent déjà les lipides du repas (≤ 20 g)
      { id: 'poivre', role: 'S', txt: '3 pincées' }
    ],
    mep: { pdt: 'épluchées, en dés de 1,5 cm', 'sardines-dlz': 'égouttées, sur une assiette (servies froides)', oeufs6: 'cuit dur avec les pommes de terre', 'hv-s': 'surgelés, restent au congélateur jusqu\'à leur tour', citron: 'coupé en deux' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, la passoire, un saladier (ou grand bol), une assiette, un bol d\'eau froide, une cuillère, la planche, un couteau, un économe, une fourchette et 1 boîte.',
      'Bouilloire — Remplis-la avec 1 L d\'eau et lance-la maintenant : elle chauffe pendant que tu coupes (bien plus vite que la taque).',
      'Épluche les pommes de terre ({pdt}) à l\'économe, rince-les, puis coupe-les en dés de 1,5 cm, tous de la même taille : ils cuiront en même temps.',
      'Pèse les haricots verts ({hv-s}) : ils restent au congélateur jusqu\'à leur tour.',
      'Ouvre les sardines ({sardines-dlz}) au-dessus de l\'évier, égoutte toute l\'huile et pose-les sur une assiette : elles se servent à température ambiante, à côté.',
      'Coupe le citron ({citron}) en deux.',
      'Taque 1 — Allume-la à {feu:vif}, à vide, 2–3 min avant de cuire : les taques électriques sont lentes à chauffer.',
      '## Cuisson',
      'Taque 1 — Dés de pommes de terre dans la casserole, couvre-les avec l\'eau chaude de la bouilloire (2 cm au-dessus). Pas de sel : les sardines sont déjà salées. Couvre avec la grande assiette plate.',
      'Taque 1 — Dès que ça bout (1–2 min), retire l\'assiette avec un torchon (elle est chaude) et baisse à {feu:moyen}. Compte 12 min.',
      'Taque 1 — Quand il reste 4 min aux pommes de terre : pose doucement {oeufs6} dans l\'eau, un par un, avec la cuillère. Ils cuisent durs avec les pommes de terre et les haricots (9 à 10 min en tout).',
      'Taque 1 — Pique une pomme de terre à la pointe du couteau : elle doit être presque cuite (la pointe entre, avec une petite résistance au centre). Sinon, 2–3 min de plus et repique.',
      'Taque 1 — Seulement maintenant, ajoute les haricots surgelés dans la même casserole. Compte 5 min. (Plus tôt, ils refroidiraient l\'eau, bloqueraient la cuisson des pommes de terre et finiraient trop cuits.)',
      'Pendant ces 5 min, prépare l\'assaisonnement des légumes dans le saladier : moutarde ({moutarde}) + le jus d\'une moitié de citron + 2 pincées de poivre + 2 c. à soupe d\'eau chaude de la casserole (pas d\'huile : les sardines suffisent). Fouette 20 s à la fourchette.',
      'Taque 1 — Pique encore : la pointe du couteau s\'enfonce sans forcer = cuit. Éteins. Sors d\'abord les œufs avec la cuillère et mets-les 2 min dans le bol d\'eau froide. Puis égoutte pommes de terre + haricots dans la passoire, 2 min.',
      'Écale ton œuf de ce soir (tape-le, roule-le, retire la coquille sous un filet d\'eau) et coupe-le en 4.',
      '[×2] L\'œuf de demain reste dans sa coquille : il ira au frigo avec la boîte.',
      'Verse les légumes tièdes dans le saladier et mélange doucement avec l\'assaisonnement (moutarde + jus de citron + poivre + eau chaude).',
      '## Service',
      'Dans l\'assiette : les légumes assaisonnés d\'un côté, les sardines froides et l\'œuf en quartiers à côté, sans les mélanger aux légumes chauds et humides. Arrose les sardines du jus de l\'autre moitié de citron et ajoute 1 pincée de poivre.',
      '## Partage & portion de demain',
      'Partage les légumes en 2 : {part}.',
      'Mange ta portion. Les légumes de demain tiédissent 30 min maximum dans la boîte ouverte, puis boîte fermée au frigo. Garde les sardines de demain à part, dans une petite boîte fermée : tu les serviras froides à côté.'
    ],
    reheat: [
      'Pas besoin de réchauffer : c\'est une salade tiède. Sors la boîte 15 min avant de manger et remue.',
      'Sers les sardines froides à côté, arrosées d\'un filet de jus de citron et poivrées.',
      'Écale l\'œuf dur et coupe-le en 4 par-dessus.'
    ],
    leftover: 'Se mange froid ou à peine tiède : c\'est une salade.',
    tip: 'Petit poisson gras : riche en oméga-3, pauvre en mercure, bien moins cher que le saumon.'
  },
  {
    id: 'colin-puree', n: 'Colin, purée maison pommes de terre–carottes, petits pois',
    prot: 'poisson-blanc', carb: 'pdt', time: '35 min',
    items: [
      { id: 'colin-s', role: 'P', g: 150, min: 100, max: 230 },
      { id: 'pdt', role: 'C', g: 220, min: 80, max: 320, label: 'épluchées' },
      { id: 'carotte-s', role: 'V', g: 100 },
      { id: 'pois-s', role: 'V', g: 80 },
      { id: 'lait-sl', role: 'X', g: 60, label: 'sans lactose, pour la purée' },
      { id: 'huile-ev', role: 'F', g: 5 },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 2 pincées' },
      { id: 'herbes', role: 'S', txt: '1 c. à café rase' }
    ],
    mep: { pdt: 'épluchées, en dés de 1,5 cm', 'colin-s': 'surgelé, passé 5 s sous l\'eau froide', 'carotte-s': 'surgelées, restent au congélateur jusqu\'à leur tour', 'pois-s': 'surgelés, restent au congélateur jusqu\'à leur tour', 'lait-sl': 'mesuré dans une tasse' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, une grande assiette plate (elle sert de couvercle), une deuxième assiette plate, la passoire, un presse-purée (ou une fourchette), l\'économe, un couteau, la planche, une tasse et 1 boîte.',
      'Bouilloire — Remplis-la avec 1 L d\'eau et lance-la maintenant : elle chauffe pendant que tu épluches.',
      'Sors le colin ({colin-s}) du congélateur. Ne le décongèle pas : il cuit surgelé. Passe-le 5 s sous l\'eau froide pour enlever le givre.',
      'Épluche les pommes de terre ({pdt}), rince-les et coupe-les en dés de 1,5 cm.',
      'Pèse les carottes ({carotte-s}) et les petits pois ({pois-s}) : ils restent au congélateur jusqu\'à leur tour.',
      'Mesure le lait ({lait-sl}) dans une tasse.',
      'Taques 1 et 2 — Allume-les à vide 2–3 min avant de cuire (taque 1 à {feu:vif}, taque 2 à {feu:moyen}) : les taques électriques sont lentes.',
      '## Cuisson',
      'Taque 1 — Pommes de terre dans la casserole, eau chaude de la bouilloire 2 cm au-dessus + 1 c. à café rase de sel. Couvre avec la grande assiette plate.',
      'Taque 1 — Dès que ça bout (1–2 min), retire l\'assiette avec un torchon (elle est chaude) et baisse à {feu:moyen}. Compte 12 min.',
      'Taque 2 — Pendant ce temps : 4 c. à soupe d\'eau dans le poêlon, pose le colin surgelé, saupoudre 1 c. à café rase d\'herbes + 1 pincée de sel. Couvre avec la deuxième assiette plate. Compte 12 min sans y toucher.',
      'Taque 1 — Au bout des 12 min, pique une pomme de terre à la pointe du couteau : presque cuite (petite résistance au centre) ? Ajoute alors les carottes surgelées dans la casserole et compte 5 min. Sinon, attends 2–3 min et repique avant de les ajouter (plus tôt, elles refroidiraient l\'eau et bloqueraient les pommes de terre).',
      'Taque 2 — En même temps : ajoute les petits pois autour du poisson et remets l\'assiette.',
      'Plante la fourchette au centre du plus gros filet : la chair s\'effeuille et est blanche partout = cuit. Sinon, 3 min de plus.',
      'Taque 1 — Pointe du couteau dans une pomme de terre : elle s\'enfonce sans forcer = cuit. Éteins et égoutte pommes de terre + carottes dans la passoire.',
      'Remets-les dans la casserole (taque éteinte). Ajoute le lait ({lait-sl}) + l\'huile ({huile-ev}) + 1 pincée de sel. Écrase 1 min au presse-purée ou à la fourchette, jusqu\'à une purée sans gros morceaux.',
      '## Service',
      'Sers la purée, le poisson et les petits pois dans l\'assiette.',
      '## Partage & portion de demain',
      'Partage purée, poisson et petits pois en 2 : {part}.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée et frigo.'
    ],
    reheat: [
      'Vide la boîte dans le poêlon. Ajoute 2 c. à soupe d\'eau sur la purée.',
      'Taque 2 — Couvercle, {feu:doux}. Compte 7 min. Ne remue pas le poisson (il se casse) ; retourne juste la purée à mi-temps.',
      'Le centre de la purée doit être brûlant. Sinon, 2 min de plus.'
    ],
    leftover: 'Réchauffe doucement au poêlon, couvercle, feu doux.'
  },
  {
    id: 'dahl', n: 'Dahl de lentilles corail, épinards & couscous perlé',
    prot: 'legumineuse', carb: 'couscous-perle', time: '35 min',
    items: [
      { id: 'lent-corail', role: 'X', g: 65, label: 'sèches' },
      { id: 'couscous-perle', role: 'C', g: 30, min: 20, max: 100 },
      { id: 'epinard-s', role: 'V', g: 100 },
      { id: 'tomates-cubes', role: 'V', g: 100 },
      { id: 'oignon-s', role: 'V', g: 50 },
      { id: 'fb-sl', role: 'P', g: 100, min: 60, max: 250, label: 'sans lactose, sur le dessus' },
      { id: 'huile-ev', role: 'F', g: 5 },
      { id: 'cumin', role: 'S', txt: '½ c. à café rase (facultatif)', opt: true },
      { id: 'curry', role: 'S', txt: '2 c. à café rases' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase + 1 pincée' }
    ],
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole + son couvercle, la petite casserole, une passoire fine, une cuillère en bois, un bol et 1 boîte.',
      'Pèse les lentilles ({lent-corail}). Rince-les dans la passoire sous l\'eau froide jusqu\'à ce que l\'eau soit claire (30 s) : elles moussent moins.',
      'Pèse le couscous perlé ({couscous-perle}) dans le bol.',
      'Laisse les oignons ({oignon-s}) et les épinards ({epinard-s}) surgelés.',
      'Ouvre la boîte de tomates et prends {tomates-cubes}. Le reste va dans une boîte fermée au frigo : 3 jours maximum.',
      '## Cuisson',
      'Taque 1 — Grande casserole sur {feu:moyen}, 2 min. Huile ({huile-ev}) + oignons surgelés. Cuis 4 min en remuant chaque minute : ils deviennent transparents.',
      'Taque 1 — Ajoute 2 c. à café rases de curry (+ ½ c. à café rase de cumin si tu en as). Remue 30 s.',
      'Taque 1 — Ajoute lentilles + tomates + {lent-corail*3} d\'eau. Remue. Monte à {feu:vif} jusqu\'à l\'ébullition (environ 4 min).',
      'Taque 1 — Baisse à {feu:doux}, couvercle entrouvert. Compte 15 min et remue toutes les 3 min en raclant bien le fond : ça accroche vite.',
      'Si ça devient trop épais avant la fin, ajoute 50 ml d\'eau.',
      'Taque 1 — Quand il reste 5 min : ajoute les épinards surgelés + 1 c. à café rase de sel. Remue.',
      'C\'est cuit quand les lentilles sont défaites, comme une purée épaisse. Éteins.',
      'Taque 2 — Petite casserole : 750 ml d\'eau + 1 pincée de sel. {feu:vif} jusqu\'à l\'ébullition (environ 6 min).',
      'Taque 2 — Verse le couscous perlé, remue 10 s. Sans couvercle, baisse à {feu:moyen}. Compte 10 min en remuant 2 fois.',
      'Goûte une perle : tendre avec un tout petit cœur ferme = prêt (comme des pâtes). Égoutte dans la passoire fine.',
      '## Partage & portion de demain',
      'Partage dahl et couscous perlé en 2 : {part}.',
      'Ce soir : ajoute ta portion de fromage blanc sans lactose ({fb-sl.p}) froide par-dessus.',
      'Demain : dahl + couscous perlé dans la boîte. Le fromage blanc reste dans son pot au frigo : on l\'ajoute après avoir réchauffé.',
      'La boîte tiédit 30 min maximum, puis couvercle et frigo.'
    ],
    reheat: [
      'Vide la boîte dans la petite casserole + 4 c. à soupe d\'eau (le dahl épaissit au frigo).',
      'Taque 1 — Couvercle, {feu:moyen-doux}. Compte 6 min et remue toutes les 2 min : ça accroche au fond.',
      'Brûlant au centre ? Verse dans l\'assiette et ajoute le fromage blanc froid par-dessus (ta quantité est dans l\'onglet Repas).'
    ],
    leftover: 'Réchauffe avec 4 c. à soupe d\'eau, le fromage blanc après.',
    tip: 'Les lentilles corail n\'ont pas de peau : ce sont les plus digestes des légumineuses.'
  },
  {
    id: 'tofu-couscous', n: 'Tofu doré, poivron & brocoli, couscous perlé', // V5.4 (V53-05) : ancien identifiant tofu-boulgour
    prot: 'tofu', carb: 'couscous-perle', time: '30 min',
    items: [
      { id: 'tofu', role: 'P', g: 160, min: 100, max: 190 }, // V5.3 (R-06) : max 190 g (lipides)
      { id: 'couscous-perle', role: 'C', g: 45, min: 25, max: 90 }, // V5.4 (V53-02) : −20 g crus (585 → ≈ 510 kcal)
      { id: 'poivron', role: 'V', g: 100 },
      { id: 'brocoli-s', role: 'V', g: 80 },
      { id: 'pois-s', role: 'V', g: 70 },
      { id: 'huile-ev', role: 'F', g: 3 }, // V5.3 (R-06) : 3 g au lieu de 6
      { id: 'soja', role: 'X', g: 10, label: 'à la fin' },
      { id: 'ail-gran', role: 'S', txt: '1 c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 pincée' }
    ],
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la casserole, le poêlon + son couvercle, la passoire, la planche, un couteau, de l\'essuie-tout, une cuillère en bois et 1 boîte.',
      'Pèse le couscous perlé ({couscous-perle}).',
      'Ouvre le tofu et jette l\'eau. Pose-le entre 2 feuilles d\'essuie-tout et appuie 30 s avec la main : plus il est sec, plus il dore. Pèse {tofu}.',
      'Coupe le tofu en dés de 2 cm.',
      'Lave le poivron ({poivron}). Coupe-le en 2, enlève la queue, les graines et les parties blanches. Coupe-le en lanières de 1 cm.',
      'Pèse le brocoli ({brocoli-s}) et les petits pois ({pois-s}) : ils restent surgelés.',
      '## Cuisson',
      'Taque 1 — Casserole : 1 L d\'eau + 1 pincée de sel. Couvercle, {feu:vif} jusqu\'à l\'ébullition (environ 7 min).',
      'Taque 1 — Verse le couscous perlé, remue 10 s. Sans couvercle, baisse à {feu:moyen}. Compte 10 min en remuant 2 fois.',
      'Taque 2 — Poêlon sur {feu:moyen-vif}, 2 min. Huile ({huile-ev}) étalée sur tout le fond avec la cuillère, puis le tofu en une seule couche. Compte 3 min sans y toucher.',
      'Taque 2 — Quand le dessous est doré, retourne les dés. Encore 4 min en remuant toutes les minutes.',
      'Taque 2 — Ajoute poivron + brocoli + petits pois + 2 c. à soupe d\'eau. Couvercle : 4 min.',
      'Taque 2 — Retire le couvercle, 2 min en remuant. Le brocoli doit être tendre (le couteau s\'enfonce) et il ne doit plus y avoir d\'eau au fond.',
      'Taque 1 — Goûte une perle : tendre avec un tout petit cœur ferme = cuit. Éteins et égoutte dans la passoire.',
      'Taque 2 — Éteins et retire le poêlon de la taque. Ajoute la sauce soja ({soja}) + 1 c. à café rase d\'ail granulé. Mélange 20 s.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis couvercle et frigo.'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 2 c. à soupe d\'eau.',
      'Taque 2 — Couvercle, {feu:moyen}. Compte 5 min, remue à mi-temps.',
      'Ajoute 1 trait de sauce soja si c\'est sec. Ça doit être brûlant.'
    ],
    leftover: 'Réchauffe au poêlon avec 2 c. à soupe d\'eau.'
  },
  {
    id: 'tortilla', n: 'Tortilla pommes de terre–poivron & fromage blanc sans lactose aux herbes',
    prot: 'oeufs', carb: 'pdt', time: '40 min',
    items: [
      { id: 'oeufs6', role: 'X', g: 100 },
      { id: 'fb-sl', role: 'P', g: 150, min: 60, max: 320, label: 'à côté, aux herbes' },
      { id: 'pdt', role: 'C', g: 200, min: 80, max: 320, label: 'épluchées' },
      { id: 'poivron', role: 'V', g: 80 },
      { id: 'oignon-s', role: 'V', g: 60 },
      { id: 'huile-ev', role: 'F', g: 3 }, // V5.3 (R-06) : 3 g au lieu de 8
      { id: 'herbes', role: 'S', txt: '1 c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 2 pincées' },
      { id: 'poivre', role: 'S', txt: '1 pincée' }
    ],
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la casserole + son couvercle, le poêlon + son couvercle, une grande assiette plate (plus large que le poêlon), un bol, une fourchette, l\'économe, un couteau, la planche, la passoire, une spatule, un essuie de cuisine et 1 boîte + 1 petit pot.',
      'Épluche les pommes de terre ({pdt}), rince-les, coupe-les en rondelles fines de 3 mm.',
      'Lave le poivron ({poivron}), enlève la queue, les graines et le blanc, coupe-le en dés de 1 cm.',
      'Casse les œufs ({oeufs6}) dans le bol, ajoute 1 pincée de sel. Bats 30 s à la fourchette jusqu\'à ce que jaune et blanc soient bien mélangés.',
      'Les oignons ({oignon-s}) restent surgelés.',
      '## Cuisson',
      'Taque 1 — Casserole à moitié pleine d\'eau + 1 c. à café rase de sel. Couvercle, {feu:vif}. Ébullition en environ 7 min.',
      'Taque 1 — Plonge les rondelles, baisse à {feu:moyen}. Compte 7 min : elles doivent être tendres au couteau mais pas en purée. Égoutte et éteins.',
      'Taque 2 — Pendant ce temps : poêlon sur {feu:moyen}, 2 min. Huile ({huile-ev}) étalée sur tout le fond avec la spatule, puis oignons + poivron + 2 c. à soupe d\'eau (avec peu d\'huile, l\'eau évite que ça attache). Cuis 5 min en remuant.',
      'Taque 2 — Ajoute les pommes de terre égouttées et étale-les à plat. Verse les œufs battus partout.',
      'Taque 2 — Baisse à {feu:doux}, couvercle. Compte 10 min sans remuer.',
      'Bouge le poêlon : si le dessus ne tremble plus, c\'est prêt à retourner. Sinon, 2 min de plus.',
      'Retournement : éteins. Pose l\'assiette à l\'envers sur le poêlon. Tiens le manche avec l\'essuie (il est chaud) et retourne tout d\'un coup : la tortilla tombe sur l\'assiette.',
      'Taque 2 — Rallume à {feu:doux}. Fais glisser la tortilla dans le poêlon, face cuite vers le haut. Compte 3 min.',
      'Pendant ce temps : fromage blanc sans lactose ({fb-sl}) + 1 c. à café rase d\'herbes + 1 pincée de poivre dans le bol, mélange.',
      '## Partage & portion de demain',
      'Coupe la tortilla en 2 : {part}. Le fromage blanc aux herbes se mange à côté.',
      'Demain : la moitié de tortilla dans la boîte, ta part de fromage blanc dans le petit pot. Tiédit 30 min maximum, puis frigo.'
    ],
    reheat: [
      'Elle se mange froide, comme en Espagne : sors-la 15 min avant.',
      'Tu la préfères tiède ? Poêlon sans huile, {feu:doux}, couvercle : 2 min par face.'
    ],
    leftover: 'Se mange froide, ou tiède 2 min par face au poêlon.',
    tip: 'Œufs + féculent + fromage blanc sans lactose, sans sauce riche : ça reste léger à digérer.'
  },
  {
    id: 'maquereau-pates', n: 'Pâtes complètes au maquereau, tomate & courgette',
    prot: 'poisson-gras', carb: 'pates', time: '25 min',
    items: [
      { id: 'maquereau', role: 'P', g: 120, min: 80, max: 200, label: 'servi à température ambiante, à côté' },
      { id: 'penne-compl', role: 'C', g: 75, min: 30, max: 110 },
      { id: 'courgette', role: 'V', g: 150 },
      { id: 'pulpe', role: 'V', g: 100 },
      { id: 'citron', role: 'X', g: 10, label: 'jus' },
      { id: 'ail-gran', role: 'S', txt: '1 c. à café rase' },
      { id: 'herbes', role: 'S', txt: '1 c. à café rase' },
      { id: 'poivre', role: 'S', txt: '2 pincées' }
    ],
    mep: { maquereau: 'boîte ouverte, sur une assiette avec sa sauce (servi à température ambiante)', courgette: 'lavée, en dés de 1,5 cm', citron: 'coupé en deux' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, une grande assiette plate (elle sert de couvercle), une assiette pour le maquereau, la passoire, la planche, un couteau, une cuillère en bois et 1 boîte.',
      'Bouilloire — Remplis-la avec 1,5 L d\'eau et lance-la maintenant : elle chauffe pendant que tu coupes.',
      'Pèse les pâtes ({penne-compl}).',
      'Lave la courgette ({courgette}), coupe les 2 bouts, puis coupe-la en dés de 1,5 cm.',
      'Ouvre le maquereau ({maquereau}) et pose-le avec sa sauce sur une assiette : il se sert à température ambiante, à côté des pâtes.',
      'Ouvre la pulpe de tomate et prends {pulpe}. Le reste va dans une boîte fermée au frigo : 3 jours maximum.',
      'Coupe le citron ({citron}) en deux.',
      'Taques 1 et 2 — Allume-les à vide 2–3 min avant de cuire (taque 1 à {feu:vif}, taque 2 à {feu:moyen-vif}) : les taques électriques sont lentes.',
      '## Cuisson',
      'Taque 1 — Verse l\'eau bouillante de la bouilloire dans la grande casserole. Pas de sel : le maquereau est déjà salé. Couvre avec la grande assiette plate : ça rebout en 1–2 min.',
      'Taque 1 — Retire l\'assiette avec un torchon, verse les pâtes, remue 10 s. Sans couvrir, {feu:moyen-vif}. Compte 11 min, remue 2 fois.',
      'Taque 2 — Poêlon SANS huile : courgette + 2 c. à soupe d\'eau. Cuis 6 min en remuant chaque minute : elle devient tendre et un peu dorée.',
      'Taque 2 — Ajoute la pulpe de tomate + 1 c. à café rase d\'ail + 1 c. à café rase d\'herbes + 1 pincée de poivre. Remue, 3 min.',
      'Taque 1 — Goûte une penne : tendre avec un petit cœur ferme. Égoutte.',
      'Taque 2 — Éteins. Verse les pâtes dans le poêlon et mélange 30 s avec la sauce tomate (pulpe + courgette + ail + herbes).',
      '## Service',
      'Dans l\'assiette : les pâtes à la tomate d\'un côté, le maquereau à température ambiante à côté, sans le mélanger aux pâtes chaudes. Arrose-le d\'un filet de jus de citron et ajoute 1 pincée de poivre.',
      '## Partage & portion de demain',
      'Partage les pâtes en 2 : {part}.',
      'Mange ta portion. Les pâtes de demain tiédissent 30 min maximum dans la boîte ouverte, puis boîte fermée au frigo. Garde le maquereau de demain à part, dans une petite boîte fermée au frigo : sors-le 15 min avant de manger.'
    ],
    reheat: [
      'Vide la boîte de pâtes dans le poêlon + 3 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen-doux}. Compte 5 min, remue à mi-temps.',
      'Sers le maquereau à température ambiante à côté, avec un filet de jus de citron et 1 pincée de poivre.'
    ],
    leftover: 'Pâtes réchauffées au poêlon ; maquereau toujours froid, à côté.',
    tip: 'Petit poisson gras : riche en oméga-3 et pauvre en mercure. Il remplace le thon.'
  },
  {
    id: 'dinde-polenta', n: 'Dinde à la moutarde, polenta & haricots verts',
    prot: 'volaille', carb: 'polenta', time: '30 min',
    items: [
      { id: 'dinde', role: 'P', g: 120, min: 80, max: 200 },
      { id: 'polenta', role: 'C', g: 55, min: 30, max: 110 },
      { id: 'hv-s', role: 'V', g: 150 },
      { id: 'moutarde', role: 'X', g: 10 },
      { id: 'fb-sl', role: 'X', g: 50, label: 'pour la sauce' },
      { id: 'huile-ev', role: 'F', g: 5 },
      { id: 'herbes', role: 'S', txt: '1 c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau)' }
    ],
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la casserole + son couvercle, le poêlon + son couvercle, une fourchette (ou un fouet), une cuillère en bois, une assiette, la planche, un couteau, un verre doseur et 1 boîte.',
      'Pèse la polenta ({polenta}) dans un bol. Mesure {polenta*4} d\'eau dans le verre doseur.',
      'Sèche les escalopes ({dinde}) avec de l\'essuie-tout. Si l\'une fait plus de 1,5 cm d\'épaisseur, coupe-la en 2 dans l\'épaisseur. Lave mains, planche et couteau.',
      'Mélange le fromage blanc sans lactose ({fb-sl}) et la moutarde ({moutarde}) dans un bol.',
      'Laisse les haricots ({hv-s}) surgelés.',
      '## Cuisson',
      'Taque 2 — Poêlon sur {feu:moyen-vif}, 2 min. Huile ({huile-ev}), puis les escalopes. Compte 3 min sans y toucher.',
      'Taque 2 — Retourne-les, encore 3 min. Coupe la plus épaisse au centre : blanche partout, plus de rose = cuite. Mets-les sur l\'assiette.',
      'Taque 2 — Même poêlon : haricots surgelés + 4 c. à soupe d\'eau. Couvercle, {feu:moyen}. Compte 8 min.',
      'Taque 1 — Pendant ce temps : l\'eau mesurée + 1 c. à café rase de sel + 1 c. à café rase d\'herbes dans la casserole. Couvercle, {feu:vif}. Ébullition en environ 5 min.',
      'Taque 1 — Baisse à {feu:doux}. Verse la polenta en pluie fine en remuant sans arrêt à la fourchette (sinon : grumeaux).',
      'Taque 1 — Compte 5 min en remuant toutes les 30 s avec la cuillère (doucement, ça éclabousse). Prête quand elle est épaisse comme une purée et se décolle des bords. Éteins.',
      'Taque 2 — Haricots tendres au couteau ? Remets la dinde dessus 1 min pour la réchauffer.',
      'Taque 2 — Éteins et retire le poêlon de la taque. Ajoute le mélange moutarde–fromage blanc (moutarde {moutarde} + fromage blanc sans lactose {fb-sl}) et retourne la dinde dedans.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis couvercle et frigo.'
    ],
    reheat: [
      'La polenta a durci au frigo : c\'est normal. Coupe-la en tranches de 1 cm.',
      'Mets polenta, dinde et haricots dans le poêlon + 3 c. à soupe d\'eau.',
      'Taque 2 — Couvercle, {feu:moyen-doux}. Compte 6 min, retourne les tranches de polenta à mi-temps.',
      'La dinde doit être brûlante au centre.'
    ],
    leftover: 'Polenta en tranches au poêlon avec la dinde, couvercle, 6 min.'
  },
  {
    id: 'colin-tomate', n: 'Colin tomate-paprika, couscous perlé & courgette',
    prot: 'poisson-blanc', carb: 'couscous-perle', time: '30 min',
    items: [
      { id: 'colin-s', role: 'P', g: 150, min: 100, max: 230 },
      { id: 'couscous-perle', role: 'C', g: 60, min: 30, max: 105 },
      { id: 'courgette', role: 'V', g: 150 },
      { id: 'tomates-cubes', role: 'V', g: 150 },
      { id: 'huile-ev', role: 'F', g: 8 },
      { id: 'paprika', role: 'S', txt: '2 c. à café rases' },
      { id: 'ail-gran', role: 'S', txt: '1 c. à café rase' },
      { id: 'sel', role: 'S', txt: '2 pincées' }
    ],
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : le poêlon + son couvercle, la petite casserole, la passoire, un bol, la planche, un couteau, une fourchette, une cuillère et 1 boîte.',
      'Sors le colin ({colin-s}) : il cuit surgelé. Passe-le 5 s sous l\'eau froide pour enlever le givre.',
      'Lave la courgette ({courgette}), coupe les bouts, puis coupe-la en dés de 1,5 cm.',
      'Pèse le couscous perlé ({couscous-perle}) dans le bol.',
      'Ouvre la boîte de tomates et prends {tomates-cubes}. Le reste va dans une boîte fermée au frigo : 3 jours maximum.',
      '## Cuisson',
      'Taque 2 — Poêlon sur {feu:moyen-vif}, 2 min. Huile ({huile-ev}) + courgette. Cuis 4 min en remuant.',
      'Taque 2 — Ajoute les tomates + 2 c. à café rases de paprika + 1 c. à café rase d\'ail + 1 pincée de sel. Remue.',
      'Taque 2 — Pose les filets surgelés sur la sauce (tomates + paprika + ail). Couvercle, {feu:moyen}. Compte 12 min sans remuer.',
      'Taque 2 — À mi-cuisson (au bout de 6 min) : arrose les filets de sauce tomate-paprika avec la cuillère, remets le couvercle.',
      'Plante la fourchette au centre du plus gros filet : la chair s\'effeuille et est blanche partout = cuit. Sinon, 3 min de plus.',
      'Taque 1 — Pendant la cuisson du poisson : 750 ml d\'eau + 1 pincée de sel dans la petite casserole, {feu:vif} jusqu\'à l\'ébullition.',
      'Taque 1 — Verse le couscous perlé, remue 10 s. Sans couvercle, {feu:moyen}. Compte 10 min en remuant 2 fois.',
      'Goûte une perle : tendre avec un tout petit cœur ferme = prêt. Égoutte dans la passoire.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis couvercle et frigo.'
    ],
    reheat: [
      'Mets poisson + sauce dans le poêlon, le couscous perlé à côté avec 2 c. à soupe d\'eau dessus.',
      'Taque 2 — Couvercle, {feu:doux}. Compte 7 min sans remuer (le poisson se casse).',
      'Le poisson doit être bien chaud au centre.'
    ],
    leftover: 'Réchauffe doucement au poêlon dans sa sauce, couvercle, feu doux.'
  },
  {
    id: 'poulet-cuisse-pdt', n: 'Cuisses de poulet poêlées, pommes de terre dorées & carottes',
    prot: 'volaille', carb: 'pdt', time: '40 min',
    items: [
      { id: 'poulet-cuisse', role: 'P', g: 150, min: 100, max: 220 }, // V5.4 (V53-03) : +30 g (29 → ≈ 35 g de protéines)
      { id: 'pdt', role: 'C', g: 220, min: 80, max: 320, label: 'épluchées' },
      { id: 'carotte-s', role: 'V', g: 150 },
      { id: 'huile-ev', role: 'F', g: 8 },
      { id: 'paprika', role: 'S', txt: '2 c. à café rases' },
      { id: 'herbes', role: 'S', txt: '1 c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 2 pincées' }
    ],
    mep: { pdt: 'épluchées, en dés de 2 cm', 'poulet-cuisse': 'séché à l\'essuie-tout, frotté aux épices', 'carotte-s': 'surgelées, restent au congélateur jusqu\'à leur tour' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, une grande assiette plate (elle sert de couvercle), une deuxième assiette pour le poulet cuit, la passoire, la planche, un couteau, l\'économe, de l\'essuie-tout et 1 boîte.',
      'Bouilloire — Remplis-la avec 1 L d\'eau et lance-la maintenant.',
      'Épluche les pommes de terre ({pdt}), rince-les et coupe-les en dés de 2 cm.',
      'Sèche le poulet ({poulet-cuisse}) avec de l\'essuie-tout. Frotte-le avec 2 c. à café rases de paprika + 1 c. à café rase d\'herbes + 2 pincées de sel. Lave mains, planche et couteau au savon.',
      'Les carottes ({carotte-s}) restent au congélateur jusqu\'à leur tour.',
      'Taques 1 et 2 — Allume-les à vide 2–3 min avant de cuire (taque 1 à {feu:vif}, taque 2 à {feu:moyen}) : les taques électriques sont lentes.',
      '## Cuisson',
      'Taque 1 — Pommes de terre dans la casserole, eau chaude de la bouilloire 2 cm au-dessus + 1 c. à café rase de sel. Couvre avec la grande assiette plate.',
      'Taque 1 — Dès que ça bout (1–2 min), retire l\'assiette avec un torchon et baisse à {feu:moyen}. Compte 8 min.',
      'Taque 2 — Pendant ce temps : huile ({huile-ev}) dans le poêlon chaud, puis le poulet. Compte 6 min sans y toucher.',
      'Taque 1 — Pique une pomme de terre à la pointe du couteau : presque cuite (la pointe entre mais résiste au centre) ? Ajoute alors les carottes surgelées et compte 5 min. Sinon, 2 min de plus avant de les ajouter.',
      'Taque 2 — Retourne le poulet, couvre avec la grande assiette plate. Encore 6 min.',
      'Coupe le plus gros morceau en deux : plus aucune trace rose au centre et jus clair = cuit. Sinon, 2 min de plus.',
      'Mets le poulet sur la deuxième assiette.',
      'Taque 1 — Égoutte pommes de terre + carottes dans la passoire (le couteau s\'enfonce sans forcer). Éteins.',
      'Taque 2 — Verse-les dans le poêlon (dans le jus du poulet), monte à {feu:moyen-vif}. Compte 6 min en retournant toutes les 2 min : elles dorent.',
      'Taque 2 — Remets le poulet dessus 1 min, puis éteins.',
      '## Service',
      'Sers le poulet avec les pommes de terre dorées et les carottes.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée et frigo.'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 2 c. à soupe d\'eau.',
      'Taque 2 — Couvercle, {feu:moyen}. Compte 5 min.',
      'Retire le couvercle : encore 2 min pour que les pommes de terre redeviennent croustillantes. Le poulet doit être brûlant au centre.'
    ],
    leftover: 'Réchauffe au poêlon, couvercle 5 min, puis 2 min sans couvercle.'
  },
  /* ===== V5.2 (contre-audit N3-06) : 3 soupers EXPRESS en 15 minutes =====
   * Le temps tient grâce à la bouilloire (l'eau bout pendant que tu prépares), à des féculents rapides,
   * et à une protéine qui cuit en 4–6 min. Toujours 2 portions : le souper + le dîner du lendemain. */
  {
    id: 'riz-saute-express', n: 'Riz sauté express : dinde, petits pois & œuf', express: true,
    prot: 'volaille', carb: 'riz', rice: true, time: '15 à 20 min', // V5.3 (R-03)
    items: [
      { id: 'dinde', role: 'P', g: 110, min: 70, max: 190, label: 'en fines lanières' },
      { id: 'basmati', role: 'C', g: 60, min: 30, max: 100 },
      { id: 'pois-s', role: 'V', g: 100 },
      { id: 'oeufs6', role: 'X', g: 50, label: '1 œuf par portion' },
      { id: 'soja', role: 'X', g: 8, label: 'à la fin' },
      { id: 'huile-ev', role: 'F', g: 6 },
      { id: 'ail-gran', role: 'S', txt: '1 c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 1 pincée' }
    ],
    mep: { dinde: 'en fines lanières de 1 cm', oeufs6: 'battus dans un bol avec 1 pincée de sel', 'pois-s': 'surgelés, restent au congélateur jusqu\'à leur tour' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, la passoire, un bol, une fourchette, la planche, un couteau, une cuillère en bois, la balance et 1 boîte.',
      'Bouilloire — Remplis-la avec 1,5 L d\'eau et lance-la maintenant : elle chauffe pendant que tu prépares.',
      'Taques 1 et 2 — Allume-les à vide tout de suite (taque 1 à {feu:vif}, taque 2 à {feu:moyen-vif}) : elles chauffent pendant que tu coupes.',
      'Pèse le riz ({basmati}). Rince-le une fois dans la passoire sous l\'eau froide.',
      'Pèse la dinde ({dinde}) et coupe-la en fines lanières de 1 cm de large : fines, elles cuisent en 4 min. Lave tout de suite tes mains, la planche et le couteau au savon.',
      'Casse les œufs ({oeufs6}) dans le bol, ajoute 1 pincée de sel et bats-les 20 s à la fourchette.',
      '## Cuisson',
      'Taque 1 — Verse l\'eau bouillante de la bouilloire dans la grande casserole + 1 c. à café rase de sel, puis le riz. Remue 10 s. Laisse à {feu:moyen-vif}, sans couvrir. Compte 11 min.',
      'Taque 2 — Huile ({huile-ev}) dans le poêlon, puis la dinde en une seule couche. N\'y touche pas pendant 2 min, puis retourne les lanières : encore 2 min.',
      'Taque 2 — Ajoute les petits pois surgelés ({pois-s}) directement + 2 c. à soupe d\'eau. Remue pendant 3 min.',
      'Taque 2 — Pousse tout sur un côté du poêlon. Verse les œufs battus dans la place libre. Attends 20 s, puis remue doucement 1 min : ils deviennent des petits morceaux d\'omelette.',
      'Taque 2 — Coupe la plus grosse lanière de dinde : plus aucune trace rose = cuite. Ajoute la sauce soja ({soja}) + 1 c. à café rase d\'ail granulé. Mélange 30 s, puis éteins.',
      'Taque 1 — Goûte un grain de riz : tendre, sans cœur dur = prêt. Éteins et égoutte dans la passoire au-dessus de l\'évier.',
      'Verse le riz dans le poêlon (taque éteinte) et mélange 30 s avec la dinde, les pois et l\'œuf.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}.',
      'Mange ta portion. Mets l\'autre dans la boîte, sans la fermer, pour qu\'elle tiédisse : 30 min maximum. Puis ferme-la et mets-la au frigo. Le riz cuit ne reste jamais plus d\'1 h hors du frigo.'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 2 c. à soupe d\'eau (le riz a séché au frigo).',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen}. Compte 5 min et remue à mi-temps.',
      'Vérifie : ça doit fumer et être brûlant au centre. Sinon, 2 min de plus. Le riz se réchauffe toujours à fond, jamais tiède.'
    ],
    leftover: 'Réchauffe au poêlon avec 2 c. à soupe d\'eau, jusqu\'à ce que ce soit brûlant au centre.',
    tip: 'Express : la bouilloire fait bouillir l\'eau en 3 min au lieu de 8 sur la taque.'
  },
  {
    id: 'spaghetti-poulet-express', n: 'Spaghetti express poulet–tomate au paprika & courgette', express: true,
    prot: 'volaille', carb: 'pates', time: '15 à 20 min', // V5.3 (R-03)
    items: [
      { id: 'poulet-aig', role: 'P', g: 120, min: 80, max: 200 },
      { id: 'spaghetti', role: 'C', g: 70, min: 30, max: 110 },
      { id: 'courgette', role: 'V', g: 120 },
      { id: 'pulpe', role: 'V', g: 120 },
      { id: 'huile-ev', role: 'F', g: 6 },
      { id: 'paprika', role: 'S', txt: '1 c. à café rase' },
      { id: 'ail-gran', role: 'S', txt: '1 c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 1 pincée' }
    ],
    mep: { courgette: 'lavée, en demi-rondelles fines de 0,5 cm', 'poulet-aig': 'aiguillettes coupées en 2' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, la passoire, la planche, un couteau, une cuillère en bois, une pince ou une fourchette, la balance et 1 boîte.',
      'Bouilloire — Remplis-la avec 1,5 L d\'eau et lance-la maintenant.',
      'Taques 1 et 2 — Allume-les à vide tout de suite (taque 1 à {feu:vif}, taque 2 à {feu:moyen-vif}).',
      'Pèse les spaghetti ({spaghetti}).',
      'Lave la courgette ({courgette}), coupe les 2 bouts, coupe-la en deux dans la longueur, puis en demi-rondelles fines de 0,5 cm : fines, elles cuisent en 5 min.',
      'Pèse le poulet ({poulet-aig}) et coupe chaque aiguillette en 2. Lave tout de suite tes mains, la planche et le couteau au savon.',
      'Ouvre la pulpe de tomate et prends {pulpe}. Le reste va dans une boîte fermée au frigo : 3 jours maximum.',
      '## Cuisson',
      'Taque 1 — Verse l\'eau bouillante de la bouilloire dans la grande casserole + 1 c. à café rase de sel. Quand ça rebout (1 min), plonge les spaghetti : pousse-les doucement avec la cuillère à mesure qu\'ils ramollissent. Remue 10 s. {feu:moyen-vif}, sans couvrir. Compte 9 min et remue 2 fois.',
      'Taque 2 — Huile ({huile-ev}) dans le poêlon, puis le poulet. 2 min sans toucher, puis retourne et ajoute la courgette. Compte 4 min en remuant toutes les minutes.',
      'Taque 2 — Ajoute la pulpe de tomate + 1 c. à café rase de paprika + 1 c. à café rase d\'ail + 1 pincée de sel. Remue et laisse frémir 3 min à {feu:moyen}.',
      'Coupe le plus gros morceau de poulet en deux : plus aucune trace rose et jus clair = cuit. Sinon, 1 min de plus.',
      'Taque 1 — Goûte un spaghetti : tendre avec un petit cœur ferme = prêt. Garde 2 c. à soupe d\'eau de cuisson dans un verre, puis égoutte.',
      'Taque 2 — Éteins. Verse les spaghetti dans le poêlon avec les 2 c. à soupe d\'eau de cuisson et mélange 30 s avec la pince : la sauce enrobe les pâtes.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée et frigo.'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 3 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen-doux}. Compte 5 min, remue à mi-temps.',
      'Le poulet doit être brûlant au centre.'
    ],
    leftover: 'Réchauffe au poêlon avec 3 c. à soupe d\'eau, assiette plate dessus, 5 min.',
    tip: 'Express : spaghetti (9 min) plutôt que penne complètes (11–12 min), et légumes coupés fin.'
  },
  {
    id: 'crevettes-ail-express', n: 'Crevettes à l\'ail, épinards & couscous perlé citronné', express: true,
    prot: 'crustace', carb: 'couscous-perle', time: '15 à 20 min', // V5.3 (R-03) ; crevettes = crustacé (rotation)
    items: [
      { id: 'crevettes-s', role: 'P', g: 130, min: 90, max: 210, label: 'surgelées' },
      { id: 'couscous-perle', role: 'C', g: 60, min: 30, max: 100 },
      { id: 'epinard-s', role: 'V', g: 150 },
      { id: 'tomcerise', role: 'V', g: 80 },
      { id: 'citron', role: 'X', g: 15, label: 'jus' },
      { id: 'huile-ev', role: 'F', g: 7 },
      { id: 'ail-gran', role: 'S', txt: '1 c. à café rase' },
      { id: 'poivre', role: 'S', txt: '2 pincées' },
      { id: 'sel', role: 'S', txt: '1 pincée (eau) + 1 pincée' }
    ],
    mep: { 'crevettes-s': 'sorties du congélateur, rincées 30 s à l\'eau froide dans la passoire', tomcerise: 'coupées en deux', citron: 'coupé en deux' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la petite casserole, le poêlon, la passoire, la planche, un couteau, une cuillère en bois, la balance et 1 boîte.',
      'Bouilloire — Remplis-la avec 1 L d\'eau et lance-la maintenant.',
      'Taques 1 et 2 — Allume-les à vide tout de suite (taque 1 à {feu:vif}, taque 2 à {feu:moyen}).',
      'Pèse le couscous perlé ({couscous-perle}).',
      'Pèse les crevettes surgelées ({crevettes-s}), mets-les dans la passoire et rince-les 30 s à l\'eau froide pour enlever le givre. Laisse-les égoutter.',
      'Lave les tomates cerises ({tomcerise}) et coupe-les en deux. Coupe le citron ({citron}) en deux.',
      '## Cuisson',
      'Taque 1 — Verse 750 ml d\'eau bouillante de la bouilloire dans la petite casserole + 1 pincée de sel, puis le couscous perlé. Remue 10 s. {feu:moyen}, sans couvrir. Compte 9 min en remuant 2 fois.',
      'Taque 2 — Mets les épinards surgelés ({epinard-s}) dans le poêlon avec 3 c. à soupe d\'eau. Compte 4 min en remuant : ils fondent.',
      'Taque 2 — Ajoute l\'huile ({huile-ev}), les crevettes et 1 c. à café rase d\'ail granulé. Monte à {feu:moyen-vif}. Compte 4 min en remuant : les crevettes deviennent roses et opaques partout.',
      'Coupe la plus grosse crevette en deux : blanche et opaque au centre, brûlante = cuite. Sinon, 1 min de plus.',
      'Taque 2 — Ajoute les tomates cerises + 2 pincées de poivre, remue 1 min, puis éteins.',
      'Taque 1 — Goûte une perle : tendre avec un tout petit cœur ferme = prêt. Égoutte dans la passoire.',
      'Verse le couscous perlé dans le poêlon (taque éteinte), presse le jus du citron dessus et mélange 30 s.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}.',
      'Mange ta portion. Mets l\'autre dans la boîte, ouverte 30 min maximum pour tiédir, puis fermée au frigo. À manger le lendemain, pas plus tard : les fruits de mer ne se gardent qu\'1 jour une fois cuits.'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 2 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen-doux}. Compte 4 min, remue à mi-temps.',
      'Les crevettes doivent être brûlantes au centre. Ne prolonge pas : trop cuites, elles deviennent caoutchouteuses.'
    ],
    leftover: 'Réchauffe 4 min au poêlon avec 2 c. à soupe d\'eau, assiette plate dessus. Brûlant au centre, sans prolonger.',
    tip: 'Express : crevettes et épinards cuisent surgelés, en 8 min à eux deux.'
  },
  /* ===== V5.3 — BANQUE : 28 nouveaux soupers (audit « Recettes : audit & banque », R-04 / R-05) =====
   * Adaptés à tes règles : 2 taques + bouilloire, pas de couvercle (grande assiette plate), pas de four ;
   * 0 thon, 0 charcuterie, 0 whey ; sans lactose, 0 amande, 0 champignon ; riz au plus 1 souper par semaine.
   * Couscous complet, boulgour et quinoa de l'audit (exclus chez toi) → couscous perlé, polenta, pâtes, riz ou pain complet.
   * Pour 1 portion ; l'app double tout (souper + dîner du lendemain). « ⚡ » = express (15 à 20 min pour un débutant). */
  {
    id: 'poulet-citron-couscous', n: 'Poulet citron-cumin, courgette & pois chiches, couscous perlé', express: true,
    prot: 'volaille', carb: 'couscous-perle', time: '15 à 20 min',
    items: [
      { id: 'poulet-aig', role: 'P', g: 110, min: 70, max: 190 },
      { id: 'couscous-perle', role: 'C', g: 60, min: 30, max: 100 },
      { id: 'pchiche', role: 'X', g: 60, label: 'égouttés, rincés' },
      { id: 'courgette', role: 'V', g: 150 },
      { id: 'citron', role: 'X', g: 15, label: 'jus' },
      { id: 'huile-ev', role: 'F', g: 5 },
      { id: 'cumin', role: 'S', txt: '1 c. à café rase' },
      { id: 'ail-gran', role: 'S', txt: '1 c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 pincée (eau) + 2 pincées' }
    ],
    mep: { 'poulet-aig': 'aiguillettes coupées en morceaux de 2 cm', courgette: 'lavée, en dés de 1 cm', pchiche: 'égouttés et rincés dans la passoire', citron: 'coupé en deux' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la petite casserole, le poêlon, la passoire, un bol, la planche, un couteau, une cuillère en bois, la balance et 1 boîte.',
      'Bouilloire — Remplis-la avec 1 L d\'eau et lance-la maintenant : elle chauffe pendant que tu prépares.',
      'Taques 1 et 2 — Allume-les à vide tout de suite (taque 1 à {feu:vif}, taque 2 à {feu:moyen-vif}) : elles chauffent pendant que tu coupes.',
      'Pèse le couscous perlé ({couscous-perle}) dans le bol.',
      'Lave la courgette ({courgette}), coupe les 2 bouts, puis coupe-la en dés de 1 cm : petits, ils cuisent en 5 min.',
      'Ouvre la boîte de pois chiches au-dessus de l\'évier, verse-les dans la passoire et rince-les 20 s sous l\'eau froide. Pèse {pchiche}. Le reste va dans une boîte fermée au frigo : 3 jours maximum.',
      'Coupe le citron ({citron}) en deux.',
      'Pèse le poulet ({poulet-aig}) et coupe chaque aiguillette en morceaux de 2 cm. Lave tout de suite tes mains, la planche et le couteau au savon.',
      '## Cuisson',
      'Taque 1 — Verse 750 ml d\'eau bouillante de la bouilloire dans la petite casserole + 1 pincée de sel, puis le couscous perlé. Remue 10 s. Baisse à {feu:moyen}, sans couvrir. Compte 9 min et remue 2 fois.',
      'Taque 2 — Huile ({huile-ev}) dans le poêlon chaud, puis le poulet en une seule couche. N\'y touche pas pendant 2 min : il dore.',
      'Taque 2 — Retourne les morceaux et ajoute la courgette. Compte 5 min en remuant toutes les minutes.',
      'Taque 2 — Ajoute les pois chiches + 1 c. à café rase de cumin + 1 c. à café rase d\'ail granulé + 2 pincées de sel. Remue pendant 2 min.',
      'Coupe le plus gros morceau de poulet en deux : plus aucune trace rose et jus clair = cuit. Sinon, 1 min de plus. Éteins et retire le poêlon de la taque.',
      'Taque 1 — Goûte une perle : tendre avec un tout petit cœur ferme = prêt. Éteins et égoutte dans la passoire.',
      'Verse le couscous perlé dans le poêlon, presse le jus du citron dessus (retiens les pépins avec la main) et mélange 30 s.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée et frigo.'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 2 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen}. Compte 5 min et remue à mi-temps.',
      'Le poulet doit être brûlant au centre. Ça se mange aussi froid, comme une salade : sors la boîte 10 min avant.'
    ],
    leftover: 'Réchauffe 5 min au poêlon avec 2 c. à soupe d\'eau, ou mange froid comme une salade.',
    tip: 'Une seule viande à cuire, et les pois chiches ajoutent des fibres sans alourdir.'
  },
  {
    id: 'colin-cumin-polenta', n: 'Colin tomate-cumin & poivron, polenta crémeuse', express: true,
    prot: 'poisson-blanc', carb: 'polenta', time: '15 à 20 min',
    items: [
      { id: 'colin-s', role: 'P', g: 170, min: 110, max: 250 },
      { id: 'polenta', role: 'C', g: 55, min: 30, max: 100 },
      { id: 'poivron', role: 'V', g: 100 },
      { id: 'tomates-cubes', role: 'V', g: 150 },
      { id: 'huile-ev', role: 'F', g: 5 },
      { id: 'cumin', role: 'S', txt: '½ c. à café rase' },
      { id: 'paprika', role: 'S', txt: '1 c. à café rase' },
      { id: 'ail-gran', role: 'S', txt: '1 c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (polenta) + 1 pincée' }
    ],
    mep: { 'colin-s': 'surgelé, passé 5 s sous l\'eau froide', poivron: 'lavé, en lanières de 1 cm', polenta: 'pesée dans un bol' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la petite casserole, le poêlon, une grande assiette plate (elle sert de couvercle), un bol, une fourchette, une cuillère en bois, un verre doseur, la planche, un couteau, la balance et 1 boîte.',
      'Bouilloire — Remplis-la avec 1 L d\'eau et lance-la maintenant.',
      'Taques 1 et 2 — Allume-les à vide tout de suite (taque 1 à {feu:vif}, taque 2 à {feu:moyen-vif}).',
      'Lave le poivron ({poivron}). Coupe-le en 2, enlève la queue, les graines et les parties blanches, puis coupe-le en lanières de 1 cm.',
      'Ouvre la boîte de tomates et prends {tomates-cubes}. Le reste va dans une boîte fermée au frigo : 3 jours maximum.',
      'Pèse la polenta ({polenta}) dans le bol.',
      'Sors le colin ({colin-s}) du congélateur : il cuit surgelé. Passe-le 5 s sous l\'eau froide pour enlever le givre.',
      '## Cuisson',
      'Taque 2 — Huile ({huile-ev}) dans le poêlon chaud, puis le poivron. Compte 4 min en remuant.',
      'Taque 2 — Ajoute les tomates + ½ c. à café rase de cumin + 1 c. à café rase de paprika + 1 c. à café rase d\'ail granulé + 1 pincée de sel. Remue.',
      'Taque 2 — Pose les filets surgelés sur la sauce. Couvre avec la grande assiette plate et baisse à {feu:moyen}. Compte 12 min sans remuer. À 6 min, soulève l\'assiette avec un torchon et arrose les filets de sauce avec la cuillère.',
      'Taque 1 — Pendant ce temps : verse {polenta*4} d\'eau chaude de la bouilloire (mesurée au verre doseur) dans la petite casserole + 1 c. à café rase de sel. Attends que ça rebouille (1 min).',
      'Taque 1 — Baisse à {feu:doux}. Verse la polenta en pluie fine en remuant sans arrêt à la fourchette (sinon : grumeaux).',
      'Taque 1 — Compte 5 min en remuant toutes les 30 s avec la cuillère (doucement, ça éclabousse). Elle est prête quand elle est épaisse comme une purée et se décolle des bords. Éteins.',
      'Plante la fourchette au centre du plus gros filet : la chair s\'effeuille et est blanche partout = cuit. Sinon, 3 min de plus.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}. Sers le poisson et sa sauce sur la polenta.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée et frigo.'
    ],
    reheat: [
      'La polenta a durci au frigo : c\'est normal. Coupe-la en tranches de 1 cm.',
      'Mets polenta, poisson et sauce dans le poêlon + 3 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:doux}. Compte 7 min sans remuer (le poisson se casse).',
      'Le poisson doit être bien chaud au centre.'
    ],
    leftover: 'Polenta en tranches et poisson dans sa sauce, au poêlon, assiette dessus, feu doux 7 min.',
    tip: 'Le poisson maigre cuit dans la sauce, pas dans du gras : très digeste.'
  },
  {
    id: 'spaghetti-wok-dinde', n: 'Spaghetti sautés façon wok : dinde, brocoli, carottes & sauce soja-cacahuète légère', express: true,
    prot: 'volaille', carb: 'pates', time: '15 à 20 min',
    items: [
      { id: 'dinde', role: 'P', g: 120, min: 80, max: 200, label: 'en fines lanières' },
      { id: 'spaghetti', role: 'C', g: 65, min: 30, max: 110 },
      { id: 'brocoli-s', role: 'V', g: 120 },
      { id: 'carotte-s', role: 'V', g: 80 },
      { id: 'pb', role: 'X', g: 8, label: 'pour la sauce' },
      { id: 'soja', role: 'X', g: 12, label: 'pour la sauce' },
      { id: 'huile-ev', role: 'F', g: 4 },
      { id: 'ail-gran', role: 'S', txt: '1 c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau)' }
    ],
    mep: { dinde: 'en fines lanières de 1 cm', spaghetti: 'cassés en 2', 'brocoli-s': 'surgelé, reste au congélateur jusqu\'à son tour', 'carotte-s': 'surgelées, restent au congélateur jusqu\'à leur tour' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, la passoire, un petit bol, une fourchette, un verre, la planche, un couteau, une cuillère en bois, une pince (ou une fourchette), la balance et 1 boîte.',
      'Bouilloire — Remplis-la avec 1,5 L d\'eau et lance-la maintenant.',
      'Taques 1 et 2 — Allume-les à vide tout de suite (taque 1 à {feu:vif}, taque 2 à {feu:moyen-vif}).',
      'Pèse les spaghetti ({spaghetti}) et casse-les en 2 : ils se mélangeront mieux dans le poêlon.',
      'Pèse le brocoli ({brocoli-s}) et les carottes ({carotte-s}) : ils restent au congélateur jusqu\'à leur tour.',
      'Pèse la dinde ({dinde}) et coupe-la en fines lanières de 1 cm de large : fines, elles cuisent en 4 min. Lave tout de suite tes mains, la planche et le couteau au savon.',
      'Sauce dans le petit bol : beurre de cacahuète ({pb}) + sauce soja ({soja}) + 1 c. à café rase d\'ail granulé. Ne mélange pas encore.',
      '## Cuisson',
      'Taque 1 — Verse l\'eau bouillante de la bouilloire dans la grande casserole + 1 c. à café rase de sel. Quand ça rebout (1 min), plonge les spaghetti et remue 10 s. {feu:moyen-vif}, sans couvrir. Compte 9 min et remue 2 fois.',
      'Taque 2 — Huile ({huile-ev}) dans le poêlon chaud, puis la dinde en une seule couche. N\'y touche pas pendant 2 min, puis retourne les lanières : encore 2 min.',
      'Coupe la plus grosse lanière : plus aucune trace rose = cuite. Éteins la taque 2 et laisse la dinde dans le poêlon.',
      'Taque 1 — Quand il reste 5 min aux spaghetti : verse le brocoli et les carottes surgelés directement dans l\'eau des pâtes. Remue.',
      'Taque 1 — 1 min avant la fin : prends 2 c. à soupe d\'eau de cuisson avec le verre et verse-les dans le petit bol de sauce. Fouette 20 s à la fourchette : la sauce devient lisse.',
      'Taque 1 — Goûte un spaghetti : tendre avec un petit cœur ferme = prêt. Éteins et égoutte pâtes + légumes dans la passoire.',
      'Verse tout dans le poêlon avec la dinde (taque éteinte), ajoute la sauce et mélange 30 s avec la pince : tout doit être enrobé.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée et frigo.'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 3 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen-doux}. Compte 5 min et remue à mi-temps.',
      'La dinde doit être brûlante au centre. Ajoute 1 trait de sauce soja si c\'est sec.'
    ],
    leftover: 'Réchauffe 5 min au poêlon avec 3 c. à soupe d\'eau, assiette plate dessus.',
    tip: '8 g de beurre de cacahuète suffisent pour le goût « satay » (4 g de lipides). Les légumes cuisent dans l\'eau des pâtes : une casserole de moins.'
  },
  {
    id: 'penne-crevettes', n: 'Penne complètes aux crevettes, courgette & tomate douce', express: true,
    prot: 'crustace', carb: 'pates', time: '15 à 20 min',
    items: [
      { id: 'crevettes-s', role: 'P', g: 140, min: 90, max: 220, label: 'surgelées' },
      { id: 'penne-compl', role: 'C', g: 70, min: 30, max: 110 },
      { id: 'courgette', role: 'V', g: 120 },
      { id: 'pulpe', role: 'V', g: 120 },
      { id: 'huile-ev', role: 'F', g: 5 },
      { id: 'ail-gran', role: 'S', txt: '1 c. à café rase' },
      { id: 'paprika', role: 'S', txt: '1 c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 1 pincée' },
      { id: 'poivre', role: 'S', txt: '1 pincée' }
    ],
    mep: { 'crevettes-s': 'rincées 30 s à l\'eau froide (givre enlevé), dans un bol', courgette: 'lavée, en demi-rondelles de 0,5 cm' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, la passoire, un bol, la planche, un couteau, une cuillère en bois, la balance et 1 boîte.',
      'Bouilloire — Remplis-la avec 1,5 L d\'eau et lance-la maintenant.',
      'Taques 1 et 2 — Allume-les à vide tout de suite (taque 1 à {feu:vif}, taque 2 à {feu:moyen-vif}).',
      'Pèse les penne ({penne-compl}).',
      'Pèse les crevettes surgelées ({crevettes-s}), mets-les dans la passoire et rince-les 30 s à l\'eau froide pour enlever le givre. Mets-les dans le bol : la passoire servira pour les pâtes.',
      'Lave la courgette ({courgette}), coupe les 2 bouts, coupe-la en deux dans la longueur, puis en demi-rondelles de 0,5 cm.',
      'Ouvre la pulpe de tomate et prends {pulpe}. Le reste va dans une boîte fermée au frigo : 3 jours maximum.',
      '## Cuisson',
      'Taque 1 — Verse l\'eau bouillante de la bouilloire dans la grande casserole + 1 c. à café rase de sel. Quand ça rebout (1 min), verse les penne et remue 10 s. {feu:moyen-vif}, sans couvrir. Compte 11 min et remue 2 fois.',
      'Taque 2 — Huile ({huile-ev}) dans le poêlon chaud, puis la courgette. Compte 4 min en remuant.',
      'Taque 2 — Ajoute la pulpe + 1 c. à café rase d\'ail granulé + 1 c. à café rase de paprika + 1 pincée de sel + 1 pincée de poivre. Baisse à {feu:moyen}. Compte 3 min.',
      'Taque 2 — Ajoute les crevettes dans la sauce. Compte 4 min en remuant : elles deviennent roses et opaques partout.',
      'Coupe la plus grosse crevette en deux : blanche et opaque au centre = cuite. Sinon, 1 min de plus, pas davantage : trop cuites, elles deviennent caoutchouteuses.',
      'Taque 1 — Goûte une penne : tendre avec un petit cœur ferme = prête. Éteins et égoutte.',
      'Taque 2 — Éteins. Verse les penne dans le poêlon et mélange 30 s avec la sauce.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée au frigo. À manger le lendemain, pas plus tard : les fruits de mer ne se gardent qu\'1 jour une fois cuits.'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 3 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen-doux}. Compte 4 min et remue à mi-temps.',
      'Les crevettes doivent être brûlantes au centre. Ne prolonge pas : elles durciraient.'
    ],
    leftover: 'Réchauffe 4 min au poêlon avec 3 c. à soupe d\'eau, assiette plate dessus. À manger le lendemain, pas plus tard.',
    tip: 'Crevettes = protéine très maigre. Elles cuisent surgelées dans la sauce, en 4 min.'
  },
  {
    id: 'bolognaise-express', n: 'Spaghetti bolognaise maigre express (bœuf 5 %, carottes)', express: true,
    prot: 'boeuf', carb: 'pates', time: '15 à 20 min',
    items: [
      { id: 'boeuf5', role: 'P', g: 120, min: 80, max: 180 },
      { id: 'spaghetti', role: 'C', g: 70, min: 30, max: 110 },
      { id: 'passata', role: 'V', g: 150 },
      { id: 'carotte-s', role: 'V', g: 80 },
      { id: 'oignon-s', role: 'V', g: 40 },
      { id: 'herbes', role: 'S', txt: '1 c. à café rase' },
      { id: 'ail-gran', role: 'S', txt: '1 c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 2 pincées' }
    ],
    mep: { boeuf5: 'sorti du frigo juste avant de cuire', 'carotte-s': 'surgelées, restent au congélateur jusqu\'à leur tour', 'oignon-s': 'surgelés, restent au congélateur jusqu\'à leur tour' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, la passoire, une cuillère en bois, une pince (ou une fourchette), un verre, la balance et 1 boîte.',
      'Bouilloire — Remplis-la avec 1,5 L d\'eau et lance-la maintenant.',
      'Taques 1 et 2 — Allume-les à vide tout de suite (taque 1 à {feu:vif}, taque 2 à {feu:moyen-vif}).',
      'Pèse les spaghetti ({spaghetti}).',
      'Pèse les carottes ({carotte-s}) et les oignons ({oignon-s}) : ils restent au congélateur jusqu\'à leur tour.',
      'Pèse la passata ({passata}). Le reste de la bouteille va au frigo, bouchée : 5 jours maximum.',
      'Sors le haché ({boeuf5}) du frigo au dernier moment. Après l\'avoir touché, lave tes mains au savon.',
      '## Cuisson',
      'Taque 2 — Mets le haché dans le poêlon chaud, SANS huile. Écrase-le à la cuillère en petits morceaux et remue : 5 min. Le haché 5 % rend très peu de gras.',
      'Taque 1 — Pendant ce temps : verse l\'eau bouillante de la bouilloire dans la grande casserole + 1 c. à café rase de sel. Quand ça rebout (1 min), plonge les spaghetti : pousse-les doucement avec la cuillère à mesure qu\'ils ramollissent. {feu:moyen-vif}, sans couvrir. Compte 9 min et remue 2 fois.',
      'Taque 2 — Plus aucune trace rose dans la viande ? Ajoute les oignons et les carottes surgelés. Compte 3 min en remuant.',
      'Taque 2 — Ajoute la passata + 1 c. à café rase d\'herbes + 1 c. à café rase d\'ail granulé + 2 pincées de sel. Baisse à {feu:moyen}. Compte 6 min et remue de temps en temps.',
      'Taque 1 — Goûte un spaghetti : tendre avec un petit cœur ferme = prêt. Garde 2 c. à soupe d\'eau de cuisson dans le verre, puis égoutte.',
      'Taque 2 — Éteins. Verse les spaghetti et l\'eau de cuisson dans le poêlon et mélange 30 s avec la pince.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée et frigo.'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 3 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen-doux}. Compte 5 min et remue à mi-temps.',
      'Ça doit être brûlant au centre : le haché se réchauffe toujours à fond.'
    ],
    leftover: 'Réchauffe 5 min au poêlon avec 3 c. à soupe d\'eau, assiette plate dessus, jusqu\'à ce que ce soit brûlant.',
    tip: 'Bœuf maigre = fer et zinc, utiles en sèche. Une fois par semaine au plus : tu restes loin de la limite belge de 300 g de viande rouge par semaine.'
  },
  {
    id: 'chili-doux', n: 'Chili doux bœuf 5 %, maïs & poivron, riz basmati', express: true,
    prot: 'boeuf', carb: 'riz', rice: true, time: '15 à 20 min',
    items: [
      { id: 'boeuf5', role: 'P', g: 110, min: 80, max: 170 },
      { id: 'basmati', role: 'C', g: 60, min: 30, max: 100 },
      { id: 'poivron', role: 'V', g: 100 },
      { id: 'passata', role: 'V', g: 150 },
      { id: 'mais', role: 'V', g: 50, label: 'égoutté' },
      { id: 'oignon-s', role: 'V', g: 40 },
      { id: 'skyr-sl', role: 'X', g: 30, label: '1 c. à soupe sur le dessus' },
      { id: 'cumin', role: 'S', txt: '1 c. à café rase' },
      { id: 'paprika', role: 'S', txt: '1 c. à café rase' },
      { id: 'ail-gran', role: 'S', txt: '1 c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 2 pincées' }
    ],
    mep: { poivron: 'lavé, en dés de 1 cm', mais: 'égoutté', basmati: 'rincé une fois à l\'eau froide' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, la passoire, un bol, la planche, un couteau, une cuillère en bois, la balance et 1 boîte + 1 petit pot.',
      'Bouilloire — Remplis-la avec 1,5 L d\'eau et lance-la maintenant.',
      'Taques 1 et 2 — Allume-les à vide tout de suite (taque 1 à {feu:vif}, taque 2 à {feu:moyen-vif}).',
      'Ouvre la boîte de maïs, verse-le dans la passoire et laisse-le égoutter. Pèse {mais} dans le bol. Le reste va dans une boîte fermée au frigo : 3 jours maximum.',
      'Pèse le riz ({basmati}) et rince-le une fois dans la passoire sous l\'eau froide.',
      'Lave le poivron ({poivron}). Coupe-le en 2, enlève la queue, les graines et les parties blanches, puis coupe-le en dés de 1 cm.',
      'Pèse la passata ({passata}) et les oignons surgelés ({oignon-s}). Le reste de la passata va au frigo, bouchée : 5 jours maximum.',
      'Sors le haché ({boeuf5}) du frigo au dernier moment. Après l\'avoir touché, lave tes mains au savon.',
      '## Cuisson',
      'Taque 1 — Verse l\'eau bouillante de la bouilloire dans la grande casserole + 1 c. à café rase de sel, puis le riz. Remue 10 s. {feu:moyen-vif}, sans couvrir. Compte 11 min (méthode « pâtes » : beaucoup d\'eau, jetée à la fin).',
      'Taque 2 — Haché dans le poêlon chaud, SANS huile. Écrase-le à la cuillère en petits morceaux et remue : 5 min.',
      'Taque 2 — Plus aucune trace rose dans la viande ? Ajoute les oignons et le poivron. Compte 3 min en remuant.',
      'Taque 2 — Ajoute la passata + le maïs + 1 c. à café rase de cumin + 1 c. à café rase de paprika + 1 c. à café rase d\'ail granulé + 2 pincées de sel. Baisse à {feu:moyen}. Compte 6 min et remue de temps en temps.',
      'Taque 1 — Goûte un grain de riz : tendre, sans cœur dur = prêt. Éteins et égoutte dans la passoire au-dessus de l\'évier.',
      'Taque 2 — Éteins.',
      '## Partage & portion de demain',
      'Partage riz et chili en 2 : {part}.',
      'Ce soir : ta cuillère de skyr sans lactose ({skyr-sl.p}) froide sur le dessus. Celle de demain reste dans le petit pot au frigo.',
      'Mange ta portion. Mets l\'autre dans la boîte, sans la fermer, pour qu\'elle tiédisse : 30 min maximum. Puis ferme-la et mets-la au frigo. Le riz cuit ne reste jamais plus d\'1 h hors du frigo.'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 3 c. à soupe d\'eau (le riz a séché au frigo).',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen}. Compte 6 min et remue à mi-temps.',
      'Vérifie : ça doit fumer et être brûlant au centre. Sinon, 2 min de plus. Le riz se réchauffe toujours à fond, jamais tiède. Ajoute le skyr froid après.'
    ],
    leftover: 'Réchauffe au poêlon avec 3 c. à soupe d\'eau, jusqu\'à ce que ce soit brûlant au centre ; skyr froid après.',
    tip: 'Le maïs garde l\'esprit chili. Envie de haricots rouges ? Essaie le chili de dinde aux haricots rouges (sans riz). Ce souper compte comme ton souper de riz de la semaine (+ son reste).'
  },
  {
    id: 'dahl-express', n: 'Dahl express lentilles corail, tomate & épinards, pain complet grillé', express: true,
    prot: 'legumineuse', carb: 'pain', time: '15 à 20 min',
    items: [
      { id: 'lent-corail', role: 'X', g: 60, label: 'sèches' },
      { id: 'toast-complet', role: 'C', g: 40, min: 30, max: 90, label: 'grillé' },
      { id: 'tomates-cubes', role: 'V', g: 120 },
      { id: 'epinard-s', role: 'V', g: 100 },
      { id: 'oignon-s', role: 'V', g: 40 },
      { id: 'skyr-sl', role: 'P', g: 100, min: 60, max: 220, label: 'sans lactose, froid sur le dessus' },
      { id: 'huile-ev', role: 'F', g: 4 },
      { id: 'curry', role: 'S', txt: '2 c. à café rases' },
      { id: 'cumin', role: 'S', txt: '½ c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase' }
    ],
    mep: { 'lent-corail': 'rincées à l\'eau froide jusqu\'à ce que l\'eau soit claire', 'oignon-s': 'surgelés', 'epinard-s': 'surgelés, restent au congélateur jusqu\'à leur tour' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, une passoire fine, une cuillère en bois, un verre doseur, une assiette, la balance et 1 boîte + 1 petit pot.',
      'Bouilloire — Remplis-la avec 1 L d\'eau et lance-la maintenant.',
      'Taques 1 et 2 — Allume-les à vide tout de suite (taque 1 à {feu:moyen}, taque 2 à {feu:moyen}).',
      'Pèse les lentilles ({lent-corail}). Rince-les dans la passoire fine sous l\'eau froide jusqu\'à ce que l\'eau soit claire (30 s) : elles moussent moins.',
      'Ouvre la boîte de tomates et prends {tomates-cubes}. Le reste va dans une boîte fermée au frigo : 3 jours maximum.',
      'Pèse les oignons ({oignon-s}) et les épinards ({epinard-s}) : ils restent surgelés.',
      'Pèse ta part de pain de ce soir ({toast-complet.p}) : le reste du pain reste dans son sachet.',
      '## Cuisson',
      'Taque 1 — Huile ({huile-ev}) dans la grande casserole, puis les oignons surgelés. Compte 3 min en remuant.',
      'Taque 1 — Ajoute 2 c. à café rases de curry + ½ c. à café rase de cumin. Remue 30 s, pas plus : les épices brûlent vite.',
      'Taque 1 — Ajoute les lentilles + les tomates + {lent-corail*3} d\'eau chaude de la bouilloire (mesurée au verre doseur). Remue. Attends que ça bouille (1 min), puis baisse à {feu:doux}.',
      'Taque 1 — Compte 12 min et remue toutes les 2 min en raclant bien le fond : ça accroche vite. Si ça devient trop épais, ajoute 50 ml d\'eau chaude.',
      'Taque 2 — Pendant ce temps : grille ton pain à sec dans le poêlon, 2 min par face. Mets-le sur l\'assiette et éteins la taque 2.',
      'Taque 1 — Quand il reste 4 min : ajoute les épinards surgelés + 1 c. à café rase de sel. Remue.',
      'C\'est cuit quand les lentilles sont défaites, comme une purée épaisse. Éteins.',
      '## Partage & portion de demain',
      'Partage le dahl en 2 : {part}.',
      'Ce soir : ta part de skyr sans lactose ({skyr-sl.p}) froide par-dessus, et le pain grillé à côté pour saucer.',
      'Demain : le dahl dans la boîte ; le skyr reste dans le petit pot au frigo, on l\'ajoute après avoir réchauffé. La boîte tiédit 30 min maximum, puis fermée et frigo.'
    ],
    reheat: [
      'Vide la boîte dans la petite casserole + 4 c. à soupe d\'eau (le dahl épaissit au frigo).',
      'Taque 1 — Couvre avec la grande assiette plate, {feu:moyen-doux}. Compte 6 min et remue toutes les 2 min : ça accroche au fond.',
      'Pendant ce temps : grille ton pain ({toast-complet}) à sec dans le poêlon, 2 min par face.',
      'Brûlant au centre ? Verse dans l\'assiette et ajoute le skyr froid par-dessus.'
    ],
    leftover: 'Réchauffe avec 4 c. à soupe d\'eau ; pain grillé à sec ; skyr froid après.',
    tip: 'Les lentilles corail cuisent en 12 min sans trempage : ce sont les plus digestes des légumineuses.'
  },
  {
    id: 'tofu-laque-haricots', n: 'Tofu en lamelles laqué soja-balsamique, haricots verts & couscous perlé', express: true,
    prot: 'tofu', carb: 'couscous-perle', time: '15 à 20 min',
    items: [
      { id: 'tofu-lam', role: 'P', g: 150, min: 100, max: 220 },
      { id: 'couscous-perle', role: 'C', g: 60, min: 30, max: 100 },
      { id: 'hv-s', role: 'V', g: 180 },
      { id: 'soja', role: 'X', g: 12, label: 'à la fin' },
      { id: 'balsamique', role: 'X', g: 5, label: '1 c. à café' },
      { id: 'huile-ev', role: 'F', g: 2 },
      { id: 'ail-gran', role: 'S', txt: '1 c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 pincée (eau)' }
    ],
    mep: { 'tofu-lam': 'séché entre 2 feuilles d\'essuie-tout', 'hv-s': 'surgelés, restent au congélateur jusqu\'à leur tour' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la petite casserole, le poêlon, la passoire, de l\'essuie-tout, une spatule, un petit bol, une cuillère, la balance et 1 boîte.',
      'Bouilloire — Remplis-la avec 1 L d\'eau et lance-la maintenant.',
      'Taques 1 et 2 — Allume-les à vide tout de suite (taque 1 à {feu:vif}, taque 2 à {feu:moyen-vif}).',
      'Pèse le couscous perlé ({couscous-perle}).',
      'Pèse les haricots verts ({hv-s}) : ils restent au congélateur jusqu\'à leur tour.',
      'Ouvre le tofu en lamelles et jette le liquide. Pose les lamelles entre 2 feuilles d\'essuie-tout et appuie 20 s avec la main : plus il est sec, plus il dore. Pèse {tofu-lam}.',
      'Sauce dans le petit bol : sauce soja ({soja}) + balsamique ({balsamique}) + 1 c. à café rase d\'ail granulé. Mélange.',
      '## Cuisson',
      'Taque 1 — Verse 1 L d\'eau bouillante de la bouilloire dans la petite casserole + 1 pincée de sel, puis le couscous perlé. Remue 10 s. Baisse à {feu:moyen}, sans couvrir. Compte 9 min et remue 2 fois.',
      'Taque 1 — Après 2 min (il reste 7 min) : verse les haricots surgelés dans la même eau. Remue.',
      'Taque 2 — Huile ({huile-ev}) dans le poêlon chaud, étale-la avec la spatule. Pose les lamelles de tofu en une seule couche. Compte 3 min sans y toucher.',
      'Taque 2 — Retourne les lamelles : dessous bien doré ? Encore 3 min.',
      'Taque 2 — Éteins et retire le poêlon de la taque. Verse la sauce sur le tofu et retourne les lamelles 20 s : elles brillent, c\'est le « laqué ».',
      'Taque 1 — Goûte une perle : tendre avec un tout petit cœur ferme = prêt. Les haricots doivent être tendres sous la dent. Éteins et égoutte le tout dans la passoire.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}. Sers le tofu sur le couscous perlé et les haricots.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée et frigo.'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 2 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen}. Compte 5 min et remue à mi-temps.',
      'Ajoute 1 trait de sauce soja si c\'est sec. Ça doit être brûlant.'
    ],
    leftover: 'Réchauffe 5 min au poêlon avec 2 c. à soupe d\'eau, assiette plate dessus.',
    tip: 'Tofu en lamelles : déjà fin, il dore vite avec 2 g d\'huile seulement. Le balsamique donne un côté laqué sans sucre ajouté.'
  },
  {
    id: 'waterzooi', n: 'Waterzooi de poulet allégé (poireaux, carottes, pommes de terre)',
    prot: 'volaille', carb: 'pdt', time: '30 min',
    items: [
      { id: 'poulet-filet', role: 'P', g: 130, min: 80, max: 200 },
      { id: 'pdt', role: 'C', g: 220, min: 80, max: 320, label: 'épluchées' },
      { id: 'poireau-s', role: 'V', g: 120 },
      { id: 'carotte-s', role: 'V', g: 100 },
      { id: 'fb-sl', role: 'X', g: 60, label: 'remplace la crème' },
      { id: 'huile-ev', role: 'F', g: 3 },
      { id: 'laurier', role: 'S', txt: '1 feuille' },
      { id: 'herbes', role: 'S', txt: '1 c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase' },
      { id: 'poivre', role: 'S', txt: '2 pincées' }
    ],
    mep: { pdt: 'épluchées, en dés de 2 cm', 'poulet-filet': 'en dés de 3 cm', 'poireau-s': 'surgelés', 'carotte-s': 'surgelées, restent au congélateur jusqu\'à leur tour' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, l\'économe, la planche, un couteau, une cuillère en bois, une louche (ou une grande cuillère), un verre, la balance et 1 boîte.',
      'Bouilloire — Remplis-la avec 1 L d\'eau et lance-la maintenant.',
      'Taque 1 — Allume-la à vide à {feu:moyen}, 2–3 min avant de cuire : les taques électriques sont lentes à chauffer.',
      'Épluche les pommes de terre ({pdt}) à l\'économe, rince-les, puis coupe-les en dés de 2 cm, tous de la même taille.',
      'Pèse les poireaux ({poireau-s}) et les carottes ({carotte-s}) : ils restent surgelés.',
      'Coupe le poulet ({poulet-filet}) en dés de 3 cm. Lave tout de suite tes mains, la planche et le couteau au savon.',
      'Pèse le fromage blanc sans lactose ({fb-sl}) dans le verre.',
      '## Cuisson',
      'Taque 1 — Huile ({huile-ev}) dans la grande casserole, puis les poireaux surgelés. Compte 3 min en remuant.',
      'Taque 1 — Ajoute les pommes de terre + les carottes + 1 feuille de laurier + 1 c. à café rase d\'herbes + 1 c. à café rase de sel. Verse l\'eau chaude de la bouilloire juste à hauteur : les légumes sont tout juste couverts.',
      'Taque 1 — Monte à {feu:vif} : ça bout en 1–2 min. Baisse alors à {feu:moyen}. Compte 10 min.',
      'Taque 1 — Ajoute le poulet dans le bouillon et baisse à {feu:doux} : seulement de petites bulles (ça frémit). Compte 10 min et remue 1 fois.',
      'Coupe le plus gros dé de poulet : plus aucune trace rose = cuit. Pique une pomme de terre : la pointe du couteau s\'enfonce sans forcer = cuite.',
      'Taque 1 — Éteins, RETIRE la casserole de la taque et attends 1 min. Enlève la feuille de laurier.',
      'Mélange le fromage blanc avec 1 louche de bouillon dans le verre, verse dans la casserole et remue : le bouillon devient velouté. Toujours hors du feu, sinon il fait des grumeaux.',
      'Ajoute 2 pincées de poivre.',
      '## Partage & portion de demain',
      'Partage en 2, avec le bouillon : {part}.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée et frigo.'
    ],
    reheat: [
      'Vide la boîte dans la petite casserole.',
      'Taque 1 — Couvre avec la grande assiette plate, {feu:moyen-doux}. Compte 6 min et remue à mi-temps.',
      'Chauffe jusqu\'aux premières petites bulles, sans faire bouillir fort : le fromage blanc ferait des grumeaux. Le poulet doit être brûlant au centre.'
    ],
    leftover: 'Réchauffe doucement à la casserole, assiette dessus, sans faire bouillir fort.',
    tip: 'Le classique gantois revu : la crème et le jaune d\'œuf sont remplacés par du fromage blanc sans lactose. Doux pour la digestion, et une seule taque.'
  },
  {
    id: 'stoemp-carottes-dinde', n: 'Stoemp carottes & escalope de dinde à la moutarde',
    prot: 'volaille', carb: 'pdt', time: '30 min',
    items: [
      { id: 'dinde', role: 'P', g: 130, min: 80, max: 200 },
      { id: 'pdt', role: 'C', g: 230, min: 80, max: 320, label: 'épluchées' },
      { id: 'carotte-s', role: 'V', g: 150 },
      { id: 'lait-sl', role: 'X', g: 50, label: 'sans lactose, pour le stoemp' },
      { id: 'moutarde', role: 'X', g: 10 },
      { id: 'fb-sl', role: 'X', g: 40, label: 'pour la sauce' },
      { id: 'huile-ev', role: 'F', g: 5 },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 2 pincées' },
      { id: 'poivre', role: 'S', txt: '2 pincées' }
    ],
    mep: { pdt: 'épluchées, en dés de 2 cm', dinde: 'séchée à l\'essuie-tout', 'carotte-s': 'surgelées, restent au congélateur jusqu\'à leur tour', 'lait-sl': 'mesuré dans une tasse' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, une grande assiette plate (elle sert de couvercle), la passoire, un presse-purée (ou une fourchette solide), l\'économe, la planche, un couteau, de l\'essuie-tout, un bol, une tasse, une cuillère, la balance et 1 boîte.',
      'Bouilloire — Remplis-la avec 1,5 L d\'eau et lance-la maintenant.',
      'Taques 1 et 2 — Allume-les à vide 2–3 min avant de cuire (taque 1 à {feu:vif}, taque 2 à {feu:moyen-vif}) : les taques électriques sont lentes.',
      'Épluche les pommes de terre ({pdt}), rince-les et coupe-les en dés de 2 cm.',
      'Pèse les carottes ({carotte-s}) : elles restent au congélateur jusqu\'à leur tour.',
      'Sèche les escalopes ({dinde}) avec de l\'essuie-tout. Si l\'une fait plus de 1,5 cm d\'épaisseur, coupe-la en 2 dans l\'épaisseur. Lave tes mains, la planche et le couteau au savon.',
      'Dans le bol : moutarde ({moutarde}) + fromage blanc sans lactose ({fb-sl}). Mélange.',
      'Mesure le lait sans lactose ({lait-sl}) dans la tasse.',
      '## Cuisson',
      'Taque 1 — Pommes de terre dans la casserole, eau chaude de la bouilloire 2 cm au-dessus + 1 c. à café rase de sel. Couvre avec la grande assiette plate. Dès que ça bout (1–2 min), retire l\'assiette avec un torchon et baisse à {feu:moyen}. Compte 8 min.',
      'Taque 1 — Ajoute les carottes surgelées dans la même eau. Compte encore 8 min.',
      'Taque 2 — Quand il reste 7 min aux légumes : huile ({huile-ev}) dans le poêlon chaud, puis les escalopes. Compte 3 min sans y toucher.',
      'Taque 2 — Retourne-les, encore 3 min. Coupe la plus épaisse au centre : blanche partout, plus de rose = cuite. Éteins et retire le poêlon de la taque.',
      'Taque 1 — Pique une pomme de terre et une carotte : la pointe du couteau s\'enfonce sans forcer = cuit. Éteins et égoutte dans la passoire.',
      'Remets les légumes dans la casserole (taque éteinte). Ajoute le lait + 2 pincées de sel + 2 pincées de poivre (+ 1 pincée de muscade si tu en as). Écrase au presse-purée : c\'est le stoemp. Des morceaux de carotte qui restent, c\'est normal.',
      'Poêlon hors du feu : verse le mélange moutarde–fromage blanc et retourne les escalopes dedans.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée et frigo.'
    ],
    reheat: [
      'Mets stoemp, dinde et sauce dans le poêlon + 3 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen-doux}. Compte 6 min, retourne la dinde à mi-temps.',
      'La dinde doit être brûlante au centre.'
    ],
    leftover: 'Stoemp et dinde au poêlon avec 3 c. à soupe d\'eau, assiette dessus, 6 min.',
    tip: 'Le plat belge de base, version sèche : pas de beurre dans le stoemp, la moutarde et le fromage blanc font la sauce.'
  },
  {
    id: 'stoemp-poireaux-cabillaud', n: 'Stoemp poireaux & cabillaud vapeur au citron',
    prot: 'poisson-blanc', carb: 'pdt', time: '30 min',
    items: [
      { id: 'cabillaud-s', role: 'P', g: 170, min: 110, max: 250 },
      { id: 'pdt', role: 'C', g: 230, min: 80, max: 320, label: 'épluchées' },
      { id: 'poireau-s', role: 'V', g: 150 },
      { id: 'lait-sl', role: 'X', g: 50, label: 'sans lactose, pour le stoemp' },
      { id: 'citron', role: 'X', g: 15, label: 'jus' },
      { id: 'huile-ev', role: 'F', g: 5 },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 2 pincées' },
      { id: 'poivre', role: 'S', txt: '2 pincées' }
    ],
    mep: { pdt: 'épluchées, en dés de 2 cm', 'cabillaud-s': 'surgelé, passé 5 s sous l\'eau froide', 'poireau-s': 'surgelés, restent au congélateur jusqu\'à leur tour', citron: 'coupé en deux', 'lait-sl': 'mesuré dans une tasse' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, une grande assiette plate (elle sert de couvercle), la passoire, un presse-purée (ou une fourchette solide), l\'économe, la planche, un couteau, une tasse, une fourchette, la balance et 1 boîte.',
      'Bouilloire — Remplis-la avec 1,5 L d\'eau et lance-la maintenant.',
      'Taques 1 et 2 — Allume-les à vide 2–3 min avant de cuire (taque 1 à {feu:vif}, taque 2 à {feu:moyen}) : les taques électriques sont lentes.',
      'Épluche les pommes de terre ({pdt}), rince-les et coupe-les en dés de 2 cm.',
      'Pèse les poireaux ({poireau-s}) : ils restent au congélateur jusqu\'à leur tour.',
      'Sors le cabillaud ({cabillaud-s}) : il cuit surgelé. Passe-le 5 s sous l\'eau froide pour enlever le givre.',
      'Coupe le citron ({citron}) en deux. Mesure le lait sans lactose ({lait-sl}) dans la tasse.',
      '## Cuisson',
      'Taque 1 — Pommes de terre dans la casserole, eau chaude de la bouilloire 2 cm au-dessus + 1 c. à café rase de sel. Couvre avec la grande assiette plate. Dès que ça bout (1–2 min), retire l\'assiette avec un torchon et baisse à {feu:moyen}. Compte 10 min.',
      'Taque 2 — Quand les pommes de terre ont cuit 4 min : 4 c. à soupe d\'eau dans le poêlon + le cabillaud surgelé. Couvre avec la grande assiette plate (lavée et essuyée). Compte 12 min sans y toucher.',
      'Taque 1 — Après les 10 min : ajoute les poireaux surgelés dans l\'eau des pommes de terre. Compte encore 6 min.',
      'Plante la fourchette au centre du plus gros filet : la chair s\'effeuille et est blanche partout = cuit. S\'il est prêt avant le stoemp, éteins la taque 2 et laisse l\'assiette dessus : il reste chaud.',
      'Taque 1 — Pique une pomme de terre : la pointe du couteau s\'enfonce sans forcer = cuite. Éteins et égoutte pommes de terre + poireaux dans la passoire.',
      'Remets-les dans la casserole (taque éteinte). Ajoute le lait + l\'huile ({huile-ev}) + 2 pincées de sel + 2 pincées de poivre. Écrase au presse-purée : c\'est le stoemp.',
      'Presse le jus du citron sur le poisson.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée au frigo. Le poisson cuit se mange le lendemain, pas plus tard.'
    ],
    reheat: [
      'Mets stoemp et poisson dans le poêlon + 3 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:doux}. Compte 7 min sans remuer (le poisson se casse).',
      'Le poisson doit être bien chaud au centre.'
    ],
    leftover: 'Au poêlon avec 3 c. à soupe d\'eau, assiette dessus, feu doux 7 min.',
    tip: 'Le poireau donne du goût sans gras, et le cabillaud est un des poissons les plus maigres. Tout vient du placard et du congélateur : parfait pour le dimanche soir.'
  },
  {
    id: 'poulet-basquaise', n: 'Poulet basquaise (poivrons, tomate, paprika) & riz basmati',
    prot: 'volaille', carb: 'riz', rice: true, time: '30 min',
    items: [
      { id: 'poulet-cuisse', role: 'P', g: 120, min: 80, max: 190 },
      { id: 'basmati', role: 'C', g: 60, min: 30, max: 100 },
      { id: 'poivron', role: 'V', g: 150 },
      { id: 'tomates-cubes', role: 'V', g: 150 },
      { id: 'oignon-s', role: 'V', g: 50 },
      { id: 'huile-ev', role: 'F', g: 4 },
      { id: 'paprika', role: 'S', txt: '2 c. à café rases' },
      { id: 'ail-gran', role: 'S', txt: '1 c. à café rase' },
      { id: 'herbes', role: 'S', txt: '1 c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 2 pincées' }
    ],
    mep: { 'poulet-cuisse': 'séché à l\'essuie-tout, en morceaux de 4 cm', poivron: 'lavé, en lanières de 1 cm', basmati: 'rincé 3 fois à l\'eau froide' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, une grande assiette plate (elle sert de couvercle), une deuxième assiette pour le poulet, la passoire, la planche, un couteau, de l\'essuie-tout, une cuillère en bois, la balance et 1 boîte.',
      'Taque 2 — Allume-la à vide à {feu:moyen-vif}, 2–3 min avant de cuire : les taques électriques sont lentes.',
      'Lave les poivrons ({poivron}). Coupe-les en 2, enlève la queue, les graines et les parties blanches, puis coupe-les en lanières de 1 cm.',
      'Ouvre la boîte de tomates et prends {tomates-cubes}. Le reste va dans une boîte fermée au frigo : 3 jours maximum.',
      'Pèse le riz ({basmati}) dans un bol. Rince-le : couvre-le d\'eau froide, remue avec la main, vide l\'eau trouble. Fais-le 3 fois.',
      'Sèche le poulet ({poulet-cuisse}) avec de l\'essuie-tout et coupe-le en morceaux de 4 cm. Lave tout de suite tes mains, la planche et le couteau au savon.',
      '## Cuisson',
      'Taque 2 — Poulet dans le poêlon chaud, SANS huile (la cuisse a son propre gras). Compte 3 min sans y toucher, retourne, encore 3 min. Mets-le sur la deuxième assiette : il n\'est pas encore cuit au centre, il finira dans la sauce.',
      'Taque 2 — Même poêlon : huile ({huile-ev}) + oignons surgelés ({oignon-s}) + poivrons. Compte 5 min en remuant.',
      'Taque 2 — Ajoute les tomates + 2 c. à café rases de paprika + 1 c. à café rase d\'ail granulé + 1 c. à café rase d\'herbes + 2 pincées de sel. Remets le poulet et son jus. Couvre avec la grande assiette plate, baisse à {feu:doux}. Compte 12 min et remue à mi-temps.',
      'Bouilloire — Lance-la maintenant avec 1,5 L d\'eau.',
      'Taque 1 — Allume-la à {feu:vif}. Quand l\'eau a bouilli (2–3 min), verse-la dans la grande casserole + 1 c. à café rase de sel, puis le riz. Remue 10 s. {feu:moyen-vif}, sans couvrir. Compte 11 min (méthode « pâtes » : l\'eau est jetée).',
      'Coupe le plus gros morceau de poulet en deux : plus aucune trace rose et jus clair = cuit. Sinon, 3 min de plus dans la sauce.',
      'Taque 1 — Goûte un grain de riz : tendre, sans cœur dur = prêt. Éteins et égoutte dans la passoire au-dessus de l\'évier.',
      'Taque 2 — Éteins.',
      '## Partage & portion de demain',
      'Partage riz et poulet basquaise en 2 : {part}.',
      'Mange ta portion. Mets l\'autre dans la boîte, sans la fermer, pour qu\'elle tiédisse : 30 min maximum. Puis ferme-la et mets-la au frigo. Le riz cuit ne reste jamais plus d\'1 h hors du frigo.'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 3 c. à soupe d\'eau (le riz a séché au frigo).',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen}. Compte 6 min et remue à mi-temps.',
      'Vérifie : ça doit fumer et être brûlant au centre. Sinon, 2 min de plus. Le riz se réchauffe toujours à fond, jamais tiède.'
    ],
    leftover: 'Réchauffe au poêlon avec 3 c. à soupe d\'eau, jusqu\'à ce que ce soit brûlant au centre.',
    tip: 'La cuisse reste moelleuse en mijotant ; ses lipides sont comptés. Ce souper compte comme une de tes 2 fois de riz de la semaine.'
  },
  {
    id: 'saumon-puree-brocoli', n: 'Saumon poêlé, purée pommes de terre–brocoli au citron',
    prot: 'poisson-gras', carb: 'pdt', time: '30 min',
    items: [
      { id: 'saumon', role: 'P', g: 110, min: 90, max: 140, label: 'avec peau' },
      { id: 'pdt', role: 'C', g: 220, min: 80, max: 320, label: 'épluchées' },
      { id: 'brocoli-s', role: 'V', g: 150 },
      { id: 'lait-sl', role: 'X', g: 50, label: 'sans lactose, pour la purée' },
      { id: 'citron', role: 'X', g: 10, label: 'jus' },
      { id: 'herbes', role: 'S', txt: '1 pincée' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 3 pincées' },
      { id: 'poivre', role: 'S', txt: '2 pincées' }
    ],
    mep: { pdt: 'épluchées, en dés de 2 cm', saumon: 'séché à l\'essuie-tout', 'brocoli-s': 'surgelé, reste au congélateur jusqu\'à son tour', citron: 'coupé en deux' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, une grande assiette plate (elle sert de couvercle), une spatule, la passoire, un presse-purée (ou une fourchette solide), l\'économe, la planche, un couteau, de l\'essuie-tout, une tasse, la balance et 1 boîte + 1 petite boîte.',
      'Bouilloire — Remplis-la avec 1,5 L d\'eau et lance-la maintenant.',
      'Taque 1 — Allume-la à vide à {feu:vif}, 2–3 min avant de cuire : les taques électriques sont lentes.',
      'Épluche les pommes de terre ({pdt}), rince-les et coupe-les en dés de 2 cm.',
      'Pèse le brocoli ({brocoli-s}) : il reste au congélateur jusqu\'à son tour.',
      'Sèche le saumon ({saumon}) avec de l\'essuie-tout, surtout le côté peau : il ne collera pas. 1 pincée de sel sur la chair. Lave tes mains au savon.',
      'Coupe le citron ({citron}) en deux. Mesure le lait sans lactose ({lait-sl}) dans la tasse.',
      '## Cuisson',
      'Taque 1 — Pommes de terre dans la casserole, eau chaude de la bouilloire 2 cm au-dessus + 1 c. à café rase de sel. Couvre avec la grande assiette plate. Dès que ça bout (1–2 min), retire l\'assiette avec un torchon et baisse à {feu:moyen}. Compte 10 min.',
      'Taque 1 — Ajoute le brocoli surgelé dans la même eau. Compte encore 6 min.',
      'Taque 2 — En même temps que le brocoli : allume la taque 2 à {feu:moyen-vif} et laisse le poêlon chauffer 2 min.',
      'Taque 2 — Pose le saumon côté peau, SANS huile : le saumon a la sienne. Compte 5 min sans y toucher : la peau devient croustillante et la chair change de couleur sur les deux tiers.',
      'Taque 2 — Retourne-le avec la spatule. Compte 3 min. Pique le centre : la chair est rose pâle, opaque, et se sépare en lamelles = cuit. Éteins et retire le poêlon de la taque.',
      'Taque 1 — Pique une pomme de terre : la pointe s\'enfonce sans forcer = cuite. Éteins et égoutte pommes de terre + brocoli.',
      'Remets-les dans la casserole (taque éteinte). Ajoute le lait + 2 pincées de sel + 2 pincées de poivre + 1 pincée d\'herbes. Écrase au presse-purée.',
      'Presse le jus du citron sur le saumon.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}. Le saumon de demain va dans la petite boîte.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée au frigo. Le poisson cuit se mange le lendemain, pas plus tard.'
    ],
    reheat: [
      'Vide la purée dans le poêlon + 2 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen-doux}. Compte 5 min et remue à mi-temps.',
      'Le saumon : froid à côté (sorti 15 min avant), ou posé 2 min sur la purée chaude sous l\'assiette. Ne le recuis pas : il sècherait.'
    ],
    leftover: 'Purée réchauffée au poêlon ; saumon froid ou tiédi 2 min dessus. À manger le lendemain, pas plus tard.',
    tip: 'Le poisson gras recommandé une fois par semaine, sans aucune huile ajoutée : le saumon apporte la sienne. Saumon frais : achète-le à la course du lundi, ou du jeudi s\'il est prévu jeudi.'
  },
  {
    id: 'sebaste-poireaux', n: 'Sébaste sur fondue de poireaux & pommes de terre',
    prot: 'poisson-blanc', carb: 'pdt', time: '25 min',
    items: [
      { id: 'sebaste', role: 'P', g: 160, min: 100, max: 240 },
      { id: 'pdt', role: 'C', g: 220, min: 80, max: 320, label: 'épluchées' },
      { id: 'poireau-f', role: 'V', g: 150, label: 'émincé' },
      { id: 'fb-sl', role: 'X', g: 40, label: 'pour la fondue' },
      { id: 'huile-ev', role: 'F', g: 5 },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 2 pincées' },
      { id: 'poivre', role: 'S', txt: '2 pincées' }
    ],
    mep: { pdt: 'épluchées, en dés de 2 cm', 'poireau-f': 'lavé, émincé en demi-rondelles de 0,5 cm', sebaste: 'séché à l\'essuie-tout' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, une grande assiette plate (elle sert de couvercle), la passoire, l\'économe, la planche, un couteau, de l\'essuie-tout, une cuillère en bois, une fourchette, la balance et 1 boîte.',
      'Bouilloire — Remplis-la avec 1 L d\'eau et lance-la maintenant.',
      'Taques 1 et 2 — Allume-les à vide 2–3 min avant de cuire (taque 1 à {feu:vif}, taque 2 à {feu:moyen}) : les taques électriques sont lentes.',
      'Épluche les pommes de terre ({pdt}), rince-les et coupe-les en dés de 2 cm.',
      'Poireau ({poireau-f}) : coupe la racine et le vert foncé dur. Fends-le en 2 dans la longueur et rince-le sous l\'eau en écartant les feuilles : la terre se cache dedans. Coupe-le en demi-rondelles de 0,5 cm.',
      'Sèche le poisson ({sebaste}) avec de l\'essuie-tout, 1 pincée de sel dessus. Lave tes mains au savon.',
      '## Cuisson',
      'Taque 1 — Pommes de terre dans la casserole, eau chaude de la bouilloire 2 cm au-dessus + 1 c. à café rase de sel. Dès que ça bout (1–2 min), baisse à {feu:moyen}. Compte 15 min.',
      'Taque 2 — Huile ({huile-ev}) + poireaux + 3 c. à soupe d\'eau + 1 pincée de sel dans le poêlon. Couvre avec la grande assiette plate. Compte 8 min et remue 2 fois : ils deviennent tendres et fondants.',
      'Taque 2 — Pose le poisson sur les poireaux. Remets l\'assiette. Compte 7 min sans y toucher.',
      'Plante la fourchette au centre : la chair est blanche, opaque et s\'effeuille = cuit. Sinon, 2 min de plus.',
      'Taque 2 — Éteins et retire le poêlon de la taque. Pousse le poisson sur le côté, mélange le fromage blanc ({fb-sl}) dans les poireaux : la fondue devient crémeuse. 2 pincées de poivre.',
      'Taque 1 — Pique une pomme de terre : la pointe s\'enfonce sans forcer = cuite. Éteins et égoutte.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée au frigo. Le poisson cuit se mange le lendemain, pas plus tard.'
    ],
    reheat: [
      'Mets pommes de terre, fondue et poisson dans le poêlon + 2 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:doux}. Compte 7 min sans remuer (le poisson se casse).',
      'Le poisson doit être bien chaud au centre.'
    ],
    leftover: 'Au poêlon avec 2 c. à soupe d\'eau, assiette dessus, feu doux 7 min. Le lendemain, pas plus tard.',
    tip: 'Pour varier les poissons blancs (colin, cabillaud, sébaste, pangasius). Sébaste frais : achète-le à la course du lundi, ou du jeudi s\'il est prévu jeudi.'
  },
  {
    id: 'cabillaud-moutarde-choufleur', n: 'Cabillaud sauce moutarde, chou-fleur & pommes de terre',
    prot: 'poisson-blanc', carb: 'pdt', time: '25 min',
    items: [
      { id: 'cabillaud-s', role: 'P', g: 170, min: 110, max: 250 },
      { id: 'pdt', role: 'C', g: 240, min: 80, max: 320, label: 'épluchées' }, // V5.4 (V53-02) : +40 g (419 → ≈ 450 kcal)
      { id: 'choufleur-s', role: 'V', g: 180 },
      { id: 'moutarde', role: 'X', g: 10 },
      { id: 'fb-sl', role: 'X', g: 50, label: 'pour la sauce' },
      { id: 'huile-ev', role: 'F', g: 4 },
      { id: 'herbes', role: 'S', txt: '1 c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 1 pincée' }
    ],
    mep: { pdt: 'épluchées, en dés de 2 cm', 'cabillaud-s': 'surgelé, passé 5 s sous l\'eau froide', 'choufleur-s': 'surgelé, reste au congélateur jusqu\'à son tour' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, une grande assiette plate (elle sert de couvercle), la passoire, l\'économe, la planche, un couteau, un bol, une cuillère, une fourchette, la balance et 1 boîte + 1 petit pot.',
      'Bouilloire — Remplis-la avec 1,5 L d\'eau et lance-la maintenant.',
      'Taques 1 et 2 — Allume-les à vide 2–3 min avant de cuire (taque 1 à {feu:vif}, taque 2 à {feu:moyen}) : les taques électriques sont lentes.',
      'Épluche les pommes de terre ({pdt}), rince-les et coupe-les en dés de 2 cm.',
      'Pèse le chou-fleur ({choufleur-s}) : il reste au congélateur jusqu\'à son tour.',
      'Sors le cabillaud ({cabillaud-s}) : il cuit surgelé. Passe-le 5 s sous l\'eau froide pour enlever le givre.',
      'Sauce dans le bol : moutarde ({moutarde}) + fromage blanc sans lactose ({fb-sl}) + 1 c. à café rase d\'herbes. Mélange et mets le bol au frigo jusqu\'au service.',
      '## Cuisson',
      'Taque 1 — Pommes de terre dans la casserole, eau chaude de la bouilloire 2 cm au-dessus + 1 c. à café rase de sel. Dès que ça bout (1–2 min), baisse à {feu:moyen}. Compte 8 min.',
      'Taque 2 — En même temps : 4 c. à soupe d\'eau dans le poêlon + le cabillaud surgelé. Couvre avec la grande assiette plate. Compte 12 min sans y toucher.',
      'Taque 1 — Après les 8 min : ajoute le chou-fleur surgelé dans la même eau. Compte encore 8 min.',
      'Plante la fourchette au centre du plus gros filet : la chair s\'effeuille et est blanche partout = cuit. Sinon, 3 min de plus.',
      'Taque 1 — Pique une pomme de terre et un bouquet de chou-fleur : la pointe s\'enfonce sans forcer = cuit. Éteins et égoutte.',
      'Verse l\'huile ({huile-ev}) + 1 pincée de sel sur les légumes égouttés et mélange doucement.',
      '## Service',
      'Le poisson chaud avec les légumes, et la sauce moutarde froide par-dessus.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}. La sauce de demain va dans le petit pot.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée au frigo. Le poisson cuit se mange le lendemain, pas plus tard.'
    ],
    reheat: [
      'Mets légumes et poisson dans le poêlon + 3 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:doux}. Compte 7 min sans remuer (le poisson se casse).',
      'Le poisson doit être bien chaud au centre. Ajoute la sauce moutarde froide au moment de manger.'
    ],
    leftover: 'Au poêlon avec 3 c. à soupe d\'eau, assiette dessus, feu doux 7 min ; sauce froide après.',
    tip: 'Le chou-fleur surgelé cuit avec les pommes de terre : beaucoup de volume dans l\'assiette pour peu de calories.'
  },
  {
    id: 'curry-pois-chiches', n: 'Curry de pois chiches & épinards, couscous perlé, skyr frais',
    prot: 'legumineuse', carb: 'couscous-perle', time: '25 min',
    items: [
      { id: 'pchiche', role: 'X', g: 160, label: 'égouttés, rincés' },
      { id: 'couscous-perle', role: 'C', g: 25, min: 15, max: 80 }, // V5.4 (V53-02) : −20 g crus (589 → ≈ 515 kcal)
      { id: 'epinard-s', role: 'V', g: 150 },
      { id: 'tomates-cubes', role: 'V', g: 120 },
      { id: 'oignon-s', role: 'V', g: 40 },
      { id: 'skyr-sl', role: 'P', g: 150, min: 80, max: 260, label: 'sans lactose, froid à côté' },
      { id: 'huile-ev', role: 'F', g: 4 },
      { id: 'curry', role: 'S', txt: '2 c. à café rases' },
      { id: 'cumin', role: 'S', txt: '½ c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 pincée (eau) + 2 pincées' }
    ],
    mep: { pchiche: 'égouttés et rincés', 'epinard-s': 'surgelés', 'oignon-s': 'surgelés' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la petite casserole, le poêlon, la passoire, un bol, une cuillère en bois, la balance et 1 boîte + 1 petit pot.',
      'Bouilloire — Remplis-la avec 1 L d\'eau et lance-la maintenant.',
      'Taques 1 et 2 — Allume-les à vide 2–3 min avant de cuire (taque 1 à {feu:vif}, taque 2 à {feu:moyen}) : les taques électriques sont lentes.',
      'Ouvre les pois chiches au-dessus de l\'évier, verse-les dans la passoire et rince-les 20 s sous l\'eau froide. Pèse {pchiche}. Le reste va dans une boîte fermée au frigo : 3 jours maximum.',
      'Ouvre la boîte de tomates et prends {tomates-cubes}. Le reste va dans une boîte fermée au frigo : 3 jours maximum.',
      'Pèse le couscous perlé ({couscous-perle}) dans le bol.',
      'Pèse les épinards ({epinard-s}) et les oignons ({oignon-s}) : ils restent surgelés.',
      '## Cuisson',
      'Taque 2 — Huile ({huile-ev}) dans le poêlon, puis les oignons surgelés. Compte 3 min en remuant.',
      'Taque 2 — Ajoute 2 c. à café rases de curry + ½ c. à café rase de cumin. Remue 30 s, pas plus : les épices brûlent vite.',
      'Taque 2 — Ajoute les pois chiches + les tomates + les épinards surgelés + 2 pincées de sel. Compte 10 min en remuant toutes les 2 min : les épinards fondent et la sauce épaissit. Trop sec ? 3 c. à soupe d\'eau.',
      'Taque 1 — En même temps : verse 750 ml d\'eau bouillante de la bouilloire dans la petite casserole + 1 pincée de sel, puis le couscous perlé. Remue 10 s. Baisse à {feu:moyen}. Compte 9 min et remue 2 fois.',
      'Taque 1 — Goûte une perle : tendre avec un tout petit cœur ferme = prêt. Éteins et égoutte dans la passoire.',
      'Taque 2 — Éteins.',
      '## Partage & portion de demain',
      'Partage curry et couscous perlé en 2 : {part}.',
      'Ce soir : ta part de skyr sans lactose ({skyr-sl.p}) froide à côté, avec 1 pincée de sel : elle adoucit le curry. Celle de demain reste dans le petit pot au frigo.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée et frigo.'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 3 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen}. Compte 5 min et remue à mi-temps.',
      'Brûlant au centre ? Sers avec le skyr froid à côté.'
    ],
    leftover: 'Réchauffe 5 min au poêlon avec 3 c. à soupe d\'eau ; skyr froid à côté.',
    tip: 'Un souper sans viande à environ 40 g de protéines grâce au skyr.'
  },
  {
    id: 'lentilles-oeufs', n: 'Lentilles vertes, carottes & oignon, œufs mollets, vinaigrette moutarde',
    prot: 'legumineuse', carb: 'lentilles', time: '35 min',
    items: [
      { id: 'lent-vertes', role: 'C', g: 70, min: 50, max: 110, label: 'sèches' },
      { id: 'oeufs6', role: 'P', g: 100, min: 100, max: 100, label: '2 œufs' },
      { id: 'carotte', role: 'V', g: 120 },
      { id: 'oignon', role: 'V', g: 60 },
      { id: 'moutarde', role: 'X', g: 8 },
      { id: 'balsamique', role: 'X', g: 5 },
      { id: 'huile-ev', role: 'F', g: 2 },
      { id: 'laurier', role: 'S', txt: '1 feuille' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (à la fin) + 1 pincée' }
    ],
    mep: { 'lent-vertes': 'triées et rincées', carotte: 'épluchées, en rondelles de 0,5 cm', oignon: 'épluché, en dés de 1 cm' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, la petite casserole, une passoire fine, l\'économe, la planche, un couteau, un bol, une fourchette, une cuillère à soupe, un verre doseur, la balance et 1 boîte + 1 petite boîte.',
      'Bouilloire — Remplis-la avec 1,5 L d\'eau et lance-la maintenant.',
      'Taque 1 — Allume-la à vide à {feu:vif}, 2–3 min avant de cuire : les taques électriques sont lentes.',
      'Pèse les lentilles ({lent-vertes}). Étale-les sur une assiette et enlève les petits cailloux s\'il y en a, puis rince-les dans la passoire fine.',
      'Épluche les carottes ({carotte}) et coupe-les en rondelles de 0,5 cm. Épluche l\'oignon ({oignon}) et coupe-le en dés de 1 cm.',
      'Vinaigrette dans le bol : moutarde ({moutarde}) + balsamique ({balsamique}) + huile ({huile-ev}) + 1 pincée de sel + 1 c. à soupe d\'eau. Fouette 20 s à la fourchette.',
      '## Cuisson',
      'Taque 1 — Lentilles dans la grande casserole + {lent-vertes*4} d\'eau chaude de la bouilloire (verre doseur) + 1 feuille de laurier. PAS de sel maintenant : il durcit les lentilles. Dès que ça bout, baisse à {feu:moyen-doux} : de petits bouillons. Compte 25 min.',
      'Taque 1 — Après 12 min : ajoute les carottes et l\'oignon. Remue. Si l\'eau ne couvre plus les lentilles, ajoute 100 ml d\'eau chaude.',
      'Taque 2 — Quand il reste 10 min aux lentilles : allume-la à {feu:vif}. Remplis la petite casserole à moitié avec de l\'eau chaude de la bouilloire (relance-la si elle a refroidi). Attends que ça bouille.',
      '[×2] Taque 2 — D\'abord les 2 œufs de DEMAIN : pose-les doucement dans l\'eau avec la cuillère. 3 min plus tard, ajoute tes 2 œufs de CE SOIR. Baisse à {feu:moyen}. Compte encore 6 min ({oeufs6} en tout).',
      '[×1] Taque 2 — Pose doucement tes œufs ({oeufs6}) dans l\'eau avec la cuillère. Baisse à {feu:moyen}. Compte 6 min.',
      '[×2] Taque 2 — Éteins. Vide l\'eau chaude dans l\'évier et remplis la casserole d\'eau froide : 2 min. Les œufs arrêtent de cuire. Ceux de ce soir sont mollets (6 min), ceux de demain durs (9 min).',
      '[×1] Taque 2 — Éteins. Vide l\'eau chaude dans l\'évier et remplis la casserole d\'eau froide : 2 min. Les œufs arrêtent de cuire : ils sont mollets.',
      'Taque 1 — Goûte une lentille : tendre, sans cœur farineux = cuite. Éteins, égoutte dans la passoire fine et enlève le laurier.',
      'Remets les lentilles dans la casserole + 1 c. à café rase de sel + la vinaigrette. Mélange.',
      'Écale tes œufs de ce soir : tape-les doucement sur le bord de l\'évier, roule-les, retire la coquille sous un filet d\'eau. Le jaune est encore coulant.',
      '## Partage & portion de demain',
      'Partage les lentilles en 2 : {part}.',
      'Mange ta portion avec les œufs mollets. Les lentilles de demain tiédissent 30 min maximum dans la boîte ouverte, puis boîte fermée et frigo. Les œufs durs de demain restent dans leur coquille, dans la petite boîte au frigo.'
    ],
    reheat: [
      'Ça se mange tiède ou froid, comme une salade de lentilles : sors la boîte 10 min avant.',
      'Tu préfères chaud ? Vide la boîte dans le poêlon + 2 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:doux}. Compte 4 min et remue à mi-temps.',
      'Écale les œufs durs et coupe-les en deux par-dessus.'
    ],
    leftover: 'Salade de lentilles froide ou tiède, avec les œufs durs écalés.',
    tip: 'Les lentilles vertes sont plus longues à cuire (25 min) : c\'est la recette du dimanche soir, tout vient du placard.'
  },
  {
    id: 'tempeh-brocoli-penne', n: 'Tempeh doré soja-ail, brocoli & penne complètes, sauce skyr-citron',
    prot: 'tempeh', carb: 'pates', time: '25 min',
    items: [
      { id: 'tempeh', role: 'P', g: 100, min: 70, max: 150 },
      { id: 'penne-compl', role: 'C', g: 60, min: 30, max: 100 },
      { id: 'brocoli-s', role: 'V', g: 180 },
      { id: 'soja', role: 'X', g: 12, label: 'à la fin' },
      { id: 'skyr-sl', role: 'X', g: 60, label: 'sauce' },
      { id: 'citron', role: 'X', g: 10, label: 'jus' },
      { id: 'huile-ev', role: 'F', g: 2 },
      { id: 'ail-gran', role: 'S', txt: '1 c. à café rase + 1 pincée' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 1 pincée' }
    ],
    mep: { tempeh: 'en tranches de 1 cm', 'brocoli-s': 'surgelé, reste au congélateur jusqu\'à son tour', citron: 'coupé en deux' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, la passoire, une spatule, un petit bol, une cuillère, la planche, un couteau, la balance et 1 boîte + 1 petit pot.',
      'Bouilloire — Remplis-la avec 1,5 L d\'eau et lance-la maintenant.',
      'Taques 1 et 2 — Allume-les à vide 2–3 min avant de cuire (taque 1 à {feu:vif}, taque 2 à {feu:moyen-vif}) : les taques électriques sont lentes.',
      'Pèse les penne ({penne-compl}).',
      'Pèse le brocoli ({brocoli-s}) : il reste au congélateur jusqu\'à son tour.',
      'Coupe le tempeh ({tempeh}) en tranches de 1 cm.',
      'Sauce dans le petit bol : skyr sans lactose ({skyr-sl}) + le jus d\'une moitié de citron + 1 pincée d\'ail granulé + 1 pincée de sel. Mélange.',
      '## Cuisson',
      'Taque 1 — Verse l\'eau bouillante de la bouilloire dans la grande casserole + 1 c. à café rase de sel. Quand ça rebout (1 min), verse les penne et remue 10 s. {feu:moyen-vif}, sans couvrir. Compte 11 min.',
      'Taque 1 — Quand il reste 6 min : ajoute le brocoli surgelé dans l\'eau des pâtes.',
      'Taque 2 — Huile ({huile-ev}) dans le poêlon, étale-la avec la spatule. Pose les tranches de tempeh. Compte 3 min sans y toucher, retourne, encore 3 min : doré des deux côtés.',
      'Taque 2 — Éteins et retire le poêlon de la taque. Verse la sauce soja ({soja}) + 1 c. à café rase d\'ail granulé sur le tempeh et retourne les tranches.',
      'Taque 1 — Goûte une penne : tendre avec un petit cœur ferme = prête. Éteins et égoutte pâtes + brocoli. Presse le jus de l\'autre moitié de citron dessus.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}. Ce soir, la sauce skyr par-dessus ; celle de demain va dans le petit pot au frigo.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée et frigo.'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 2 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen}. Compte 5 min et remue à mi-temps.',
      'Brûlant au centre ? Ajoute la sauce skyr froide par-dessus.'
    ],
    leftover: 'Réchauffe 5 min au poêlon avec 2 c. à soupe d\'eau ; sauce skyr froide après.',
    tip: 'Le tempeh est fermenté : plus digeste que beaucoup de légumineuses, avec des protéines complètes.'
  },
  {
    id: 'poulet-butternut-curry', n: 'Poulet & butternut au curry doux, couscous perlé',
    prot: 'volaille', carb: 'couscous-perle', time: '25 min',
    items: [
      { id: 'poulet-cubes', role: 'P', g: 120, min: 80, max: 200 },
      { id: 'couscous-perle', role: 'C', g: 55, min: 30, max: 100 },
      { id: 'butternut-s', role: 'V', g: 180 },
      { id: 'oignon-s', role: 'V', g: 40 },
      { id: 'fb-sl', role: 'X', g: 60, label: 'pour la sauce' },
      { id: 'huile-ev', role: 'F', g: 4 },
      { id: 'curry', role: 'S', txt: '2 c. à café rases' },
      { id: 'sel', role: 'S', txt: '1 pincée (eau) + 2 pincées' }
    ],
    mep: { 'butternut-s': 'surgelé, en cubes', 'oignon-s': 'surgelés' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la petite casserole, le poêlon, une grande assiette plate (elle sert de couvercle), la passoire, un bol, une cuillère en bois, la balance et 1 boîte.',
      'Bouilloire — Remplis-la avec 1 L d\'eau et lance-la maintenant.',
      'Taques 1 et 2 — Allume-les à vide 2–3 min avant de cuire (taque 1 à {feu:vif}, taque 2 à {feu:moyen-vif}) : les taques électriques sont lentes.',
      'Pèse le couscous perlé ({couscous-perle}).',
      'Pèse le butternut ({butternut-s}) et les oignons ({oignon-s}) : ils restent surgelés, déjà coupés.',
      'Pèse le poulet ({poulet-cubes}) : il est déjà en cubes. Lave tes mains au savon après l\'avoir touché.',
      'Pèse le fromage blanc sans lactose ({fb-sl}) dans le bol.',
      '## Cuisson',
      'Taque 2 — Huile ({huile-ev}) dans le poêlon chaud, puis le poulet en une seule couche. Compte 2 min sans y toucher, retourne, encore 3 min.',
      'Taque 2 — Ajoute le butternut surgelé + les oignons + 3 c. à soupe d\'eau + 2 pincées de sel. Couvre avec la grande assiette plate, baisse à {feu:moyen}. Compte 8 min et remue à mi-temps : les cubes deviennent tendres.',
      'Taque 1 — En même temps : verse 750 ml d\'eau bouillante de la bouilloire dans la petite casserole + 1 pincée de sel, puis le couscous perlé. Remue 10 s. Baisse à {feu:moyen}. Compte 9 min et remue 2 fois.',
      'Coupe le plus gros morceau de poulet en deux : plus aucune trace rose et jus clair = cuit.',
      'Taque 2 — Ajoute 2 c. à café rases de curry. Remue 30 s. Éteins et RETIRE le poêlon de la taque. Attends 1 min, puis mélange le fromage blanc : sauce crémeuse, toujours hors du feu.',
      'Taque 1 — Goûte une perle : tendre avec un tout petit cœur ferme = prêt. Éteins et égoutte.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée et frigo.'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 3 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen-doux}. Compte 5 min et remue à mi-temps.',
      'Le poulet doit être brûlant au centre.'
    ],
    leftover: 'Réchauffe 5 min au poêlon avec 3 c. à soupe d\'eau, assiette plate dessus.',
    tip: 'Le butternut en cubes surgelés : aucun épluchage, doux et naturellement sucré.'
  },
  {
    id: 'goulash-dinde', n: 'Goulash de dinde au paprika, carottes & pommes de terre',
    prot: 'volaille', carb: 'pdt', time: '30 min',
    items: [
      { id: 'dinde', role: 'P', g: 130, min: 80, max: 200 },
      { id: 'pdt', role: 'C', g: 220, min: 80, max: 320, label: 'épluchées' },
      { id: 'carotte-s', role: 'V', g: 120 },
      { id: 'passata', role: 'V', g: 120 },
      { id: 'oignon-s', role: 'V', g: 50 },
      { id: 'huile-ev', role: 'F', g: 4 },
      { id: 'paprika', role: 'S', txt: '2 c. à café rases' },
      { id: 'cumin', role: 'S', txt: '½ c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 2 pincées' }
    ],
    mep: { pdt: 'épluchées, en dés de 2 cm', dinde: 'en cubes de 2 cm', 'carotte-s': 'surgelées', 'oignon-s': 'surgelés' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, la passoire, l\'économe, la planche, un couteau, une cuillère en bois, un verre doseur, la balance et 1 boîte.',
      'Bouilloire — Remplis-la avec 1,5 L d\'eau et lance-la maintenant.',
      'Taques 1 et 2 — Allume-les à vide 2–3 min avant de cuire (taque 1 à {feu:vif}, taque 2 à {feu:moyen-vif}) : les taques électriques sont lentes.',
      'Épluche les pommes de terre ({pdt}), rince-les et coupe-les en dés de 2 cm.',
      'Pèse les carottes ({carotte-s}) et les oignons ({oignon-s}) : ils restent surgelés.',
      'Pèse la passata ({passata}). Le reste de la bouteille va au frigo, bouchée : 5 jours maximum.',
      'Coupe la dinde ({dinde}) en cubes de 2 cm. Lave tout de suite tes mains, la planche et le couteau au savon.',
      '## Cuisson',
      'Taque 1 — Pommes de terre dans la casserole, eau chaude de la bouilloire 2 cm au-dessus + 1 c. à café rase de sel. Dès que ça bout (1–2 min), baisse à {feu:moyen}. Compte 15 min.',
      'Taque 2 — Huile ({huile-ev}) dans le poêlon chaud, puis la dinde. Compte 4 min en remuant.',
      'Taque 2 — Ajoute les oignons et les carottes surgelés. Compte 3 min en remuant.',
      'Taque 2 — Ajoute la passata + 2 c. à café rases de paprika + ½ c. à café rase de cumin + 2 pincées de sel + 100 ml d\'eau. Baisse à {feu:doux}. Compte 10 min et remue 2 fois : ça mijote doucement.',
      'Taque 1 — Pique une pomme de terre : la pointe s\'enfonce sans forcer = cuite. Éteins et égoutte.',
      'Coupe le plus gros cube de dinde : blanc partout, plus de rose = cuit.',
      'Taque 2 — Ajoute les pommes de terre dans la sauce et mélange 2 min. Éteins.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée et frigo.'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 3 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen-doux}. Compte 6 min et remue à mi-temps.',
      'La dinde doit être brûlante au centre.'
    ],
    leftover: 'Réchauffe 6 min au poêlon avec 3 c. à soupe d\'eau : c\'est encore meilleur le lendemain.',
    tip: 'Un mijoté doux, très peu gras, encore meilleur réchauffé le lendemain.'
  },
  {
    id: 'pates-sardines-brocoli', n: 'Pâtes complètes aux sardines, brocoli & citron', express: true,
    prot: 'poisson-gras', carb: 'pates', time: '15 à 20 min',
    items: [
      { id: 'sardines-dlz', role: 'P', g: 80, min: 60, max: 120, label: 'égouttées' },
      { id: 'penne-compl', role: 'C', g: 70, min: 30, max: 110 },
      { id: 'brocoli-s', role: 'V', g: 180 },
      { id: 'citron', role: 'X', g: 15, label: 'jus' },
      { id: 'ail-gran', role: 'S', txt: '1 c. à café rase' },
      { id: 'poivre', role: 'S', txt: '3 pincées' },
      { id: 'sel', role: 'S', txt: '1 pincée (eau)' }
    ],
    mep: { 'sardines-dlz': 'égouttées, écrasées à la fourchette avec le citron', 'brocoli-s': 'surgelé, reste au congélateur jusqu\'à son tour', citron: 'coupé en deux' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, la passoire, un saladier (ou grand bol), une fourchette, un verre, la planche, un couteau, une cuillère, la balance et 1 boîte.',
      'Bouilloire — Remplis-la avec 1,5 L d\'eau et lance-la maintenant.',
      'Taque 1 — Allume-la à vide à {feu:vif} tout de suite : elle chauffe pendant que tu prépares.',
      'Pèse les penne ({penne-compl}).',
      'Pèse le brocoli ({brocoli-s}) : il reste au congélateur jusqu\'à son tour.',
      'Ouvre les sardines ({sardines-dlz}) au-dessus de l\'évier et égoutte toute l\'huile. Mets-les dans le saladier.',
      'Coupe le citron ({citron}) en deux et presse son jus sur les sardines. Ajoute 1 c. à café rase d\'ail granulé + 3 pincées de poivre. Écrase le tout à la fourchette : une pâte grossière.',
      '## Cuisson',
      'Taque 1 — Verse l\'eau bouillante de la bouilloire dans la grande casserole + 1 pincée de sel seulement (les sardines sont déjà salées). Quand ça rebout (1 min), verse les penne et remue 10 s. {feu:moyen-vif}, sans couvrir. Compte 11 min.',
      'Taque 1 — Quand il reste 6 min : ajoute le brocoli surgelé dans l\'eau des pâtes.',
      'Taque 1 — Goûte une penne : tendre avec un petit cœur ferme = prête. Prends 2 c. à soupe d\'eau de cuisson avec le verre, puis éteins et égoutte pâtes + brocoli.',
      'Verse pâtes et brocoli dans le saladier avec les sardines et l\'eau de cuisson. Mélange 30 s : les sardines enrobent les pâtes.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée et frigo.'
    ],
    reheat: [
      'Ça se mange froid, comme une salade de pâtes : sors la boîte 10 min avant.',
      'Tu préfères chaud ? Vide la boîte dans le poêlon + 2 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen-doux}. Compte 4 min et remue à mi-temps.'
    ],
    leftover: 'Froid comme une salade de pâtes, ou 4 min au poêlon avec 2 c. à soupe d\'eau.',
    tip: 'Inspiré de la pasta con le sarde sicilienne. Aucune huile ajoutée : celle des sardines suffit. Tout vient du placard et du congélateur.'
  },
  {
    id: 'shakshuka', n: 'Shakshuka : œufs pochés dans tomate-poivron-cumin, pain complet & skyr', express: true,
    prot: 'oeufs', carb: 'pain', time: '15 à 20 min',
    items: [
      { id: 'oeufs6', role: 'X', g: 110, label: '2 œufs par portion' },
      { id: 'poivron', role: 'V', g: 120 },
      { id: 'tomates-cubes', role: 'V', g: 200 },
      { id: 'oignon-s', role: 'V', g: 40 },
      { id: 'toast-complet', role: 'C', g: 60, min: 30, max: 110, label: 'grillé' },
      { id: 'skyr-sl', role: 'P', g: 120, min: 60, max: 250, label: 'salé-poivré, à côté' },
      { id: 'huile-ev', role: 'F', g: 2 },
      { id: 'cumin', role: 'S', txt: '½ c. à café rase' },
      { id: 'paprika', role: 'S', txt: '1 c. à café rase' },
      { id: 'sel', role: 'S', txt: '2 pincées + 1 pincée' },
      { id: 'poivre', role: 'S', txt: '1 pincée' }
    ],
    mep: { poivron: 'lavé, en dés de 1 cm', 'oignon-s': 'surgelés', 'skyr-sl': 'ta part de ce soir dans un bol, salée-poivrée' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : le poêlon, une grande assiette plate (elle sert de couvercle), une deuxième assiette, la planche, un couteau, une cuillère en bois, une spatule, un bol, la balance et 1 boîte.',
      'Taque 2 — Allume-la à vide à {feu:moyen} tout de suite : elle chauffe pendant que tu coupes.',
      'Lave le poivron ({poivron}). Coupe-le en 2, enlève la queue, les graines et les parties blanches, puis coupe-le en dés de 1 cm.',
      'Ouvre la boîte de tomates et prends {tomates-cubes}. Le reste va dans une boîte fermée au frigo : 3 jours maximum.',
      'Pèse les oignons ({oignon-s}) : ils restent surgelés.',
      'Pèse ta part de pain de ce soir ({toast-complet.p}) : le reste du pain reste dans son sachet.',
      'Mets ta part de skyr sans lactose ({skyr-sl.p}) dans le bol + 1 pincée de sel + 1 pincée de poivre. Mélange.',
      '## Cuisson',
      'Taque 2 — Grille le pain à sec dans le poêlon : 2 min par face. Pose-le sur la deuxième assiette.',
      'Taque 2 — Monte à {feu:moyen-vif}. Huile ({huile-ev}) + oignons surgelés + poivron. Compte 5 min en remuant.',
      'Taque 2 — Ajoute les tomates + ½ c. à café rase de cumin + 1 c. à café rase de paprika + 2 pincées de sel. Compte 5 min en remuant : la sauce épaissit.',
      '[×2] Taque 2 — Verse la moitié de la sauce dans la boîte de demain : c\'est la base de ton dîner. Laisse-la tiédir, ouverte.',
      'Taque 2 — Baisse à {feu:doux}. Creuse 2 trous dans la sauce avec la cuillère et casse un œuf dans chaque trou ({oeufs6.p}). 1 pincée de sel sur les œufs. Couvre avec la grande assiette plate. Compte 6 à 7 min.',
      'Prêt quand le blanc est tout blanc (plus aucune partie transparente) et que le jaune tremble encore quand tu bouges le poêlon. Blanc pas pris ? 1 min de plus.',
      '## Service',
      'Fais glisser la shakshuka dans l\'assiette avec la spatule. Le pain grillé et le skyr à côté : trempe le pain dans le jaune.',
      '## Partage & portion de demain',
      'La sauce de demain : 30 min maximum dans la boîte ouverte, puis boîte fermée et frigo. Les œufs de demain restent crus dans leur boîte : ils se cuisent demain dans la sauce réchauffée, en 7 min. Les œufs ne se réchauffent pas bien, c\'est pour ça.'
    ],
    reheat: [
      'Sors : le poêlon, une grande assiette plate, une cuillère et une spatule.',
      'Taque 2 — Grille le pain ({toast-complet}) à sec dans le poêlon, 2 min par face, à {feu:moyen}. Mets-le de côté.',
      'Taque 2 — Vide la sauce dans le poêlon + 2 c. à soupe d\'eau. Compte 3 min jusqu\'à ce que ça fasse des bulles.',
      'Taque 2 — Baisse à {feu:doux}. Creuse 2 trous, casse un œuf neuf dans chaque ({oeufs6}). Couvre avec l\'assiette. Compte 6 à 7 min : blanc pris, jaune coulant.',
      'Skyr salé-poivré ({skyr-sl}) à côté.'
    ],
    leftover: 'La sauce se réchauffe, et tu y cuis 2 œufs neufs en 7 min : les œufs ne se réchauffent pas.',
    tip: 'Les œufs de demain cuisent demain, dans la sauce faite ce soir : 10 min en tout le midi.'
  },
  {
    id: 'parmentier-poele', n: 'Hachis « parmentier » à la poêle : bœuf 5 %, purée pommes de terre–carottes',
    prot: 'boeuf', carb: 'pdt', time: '30 min',
    items: [
      { id: 'boeuf5', role: 'P', g: 120, min: 80, max: 180 },
      { id: 'pdt', role: 'C', g: 220, min: 80, max: 320, label: 'épluchées' },
      { id: 'carotte-s', role: 'V', g: 120 },
      { id: 'oignon-s', role: 'V', g: 40 },
      { id: 'passata', role: 'V', g: 80 },
      { id: 'lait-sl', role: 'X', g: 50, label: 'sans lactose, pour la purée' },
      { id: 'herbes', role: 'S', txt: '1 c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 3 pincées' },
      { id: 'poivre', role: 'S', txt: '2 pincées' }
    ],
    mep: { pdt: 'épluchées, en dés de 2 cm', 'carotte-s': 'surgelées, restent au congélateur jusqu\'à leur tour', 'oignon-s': 'surgelés', 'lait-sl': 'mesuré dans une tasse' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, une grande assiette plate (elle sert de couvercle), la passoire, un presse-purée (ou une fourchette solide), l\'économe, la planche, un couteau, une cuillère en bois, une tasse, la balance et 1 boîte.',
      'Bouilloire — Remplis-la avec 1,5 L d\'eau et lance-la maintenant.',
      'Taques 1 et 2 — Allume-les à vide 2–3 min avant de cuire (taque 1 à {feu:vif}, taque 2 à {feu:moyen-vif}) : les taques électriques sont lentes.',
      'Épluche les pommes de terre ({pdt}), rince-les et coupe-les en dés de 2 cm.',
      'Pèse les carottes ({carotte-s}) et les oignons ({oignon-s}) : ils restent surgelés.',
      'Pèse la passata ({passata}). Le reste de la bouteille va au frigo, bouchée : 5 jours maximum. Mesure le lait sans lactose ({lait-sl}) dans la tasse.',
      'Sors le haché ({boeuf5}) du frigo au dernier moment. Après l\'avoir touché, lave tes mains au savon.',
      '## Cuisson',
      'Taque 1 — Pommes de terre dans la casserole, eau chaude de la bouilloire 2 cm au-dessus + 1 c. à café rase de sel. Couvre avec la grande assiette plate. Dès que ça bout (1–2 min), retire l\'assiette avec un torchon et baisse à {feu:moyen}. Compte 10 min.',
      'Taque 1 — Ajoute les carottes surgelées dans la même eau. Compte encore 8 min.',
      'Taque 2 — Pendant ce temps : haché + oignons surgelés dans le poêlon chaud, SANS huile. Écrase la viande à la cuillère en petits morceaux et remue : 6 min. Plus aucune trace rose = cuit.',
      'Taque 2 — Ajoute la passata + 1 c. à café rase d\'herbes + 2 pincées de sel. Baisse à {feu:moyen}. Compte 4 min. Éteins.',
      'Taque 1 — Pique une pomme de terre : la pointe s\'enfonce sans forcer = cuite. Éteins et égoutte pommes de terre + carottes.',
      'Remets-les dans la casserole (taque éteinte). Ajoute le lait + 1 pincée de sel + 2 pincées de poivre. Écrase au presse-purée.',
      '## Service',
      'Dans l\'assiette : la viande en sauce dessous, la purée étalée dessus à la cuillère. C\'est le goût du hachis parmentier, sans four.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}. Dans la boîte de demain, même montage : viande dessous, purée dessus.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée et frigo.'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 3 c. à soupe d\'eau, sans mélanger.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen-doux}. Compte 7 min.',
      'Ça doit être brûlant au centre : le haché se réchauffe toujours à fond.'
    ],
    leftover: 'Au poêlon avec 3 c. à soupe d\'eau, assiette dessus, 7 min, jusqu\'à ce que ce soit brûlant.',
    tip: 'Le goût du hachis parmentier sans four. Bœuf 5 % : très peu de gras, du fer et du zinc.'
  },
  {
    id: 'bol-crevettes', n: 'Bol tiède couscous perlé, crevettes, maïs, concombre & sauce skyr-citron', express: true,
    prot: 'crustace', carb: 'couscous-perle', time: '15 à 20 min',
    items: [
      { id: 'crevettes-s', role: 'P', g: 130, min: 90, max: 210, label: 'surgelées' },
      { id: 'couscous-perle', role: 'C', g: 60, min: 30, max: 100 },
      { id: 'mais', role: 'V', g: 50, label: 'égoutté' },
      { id: 'concombre', role: 'V', g: 120 },
      { id: 'tomcerise', role: 'V', g: 80 },
      { id: 'skyr-sl', role: 'X', g: 80, label: 'sauce' },
      { id: 'citron', role: 'X', g: 15, label: 'jus' },
      { id: 'ail-gran', role: 'S', txt: '1 pincée' },
      { id: 'sel', role: 'S', txt: '1 pincée (eau) + 2 pincées' },
      { id: 'poivre', role: 'S', txt: '2 pincées' }
    ],
    mep: { 'crevettes-s': 'rincées 30 s à l\'eau froide (givre enlevé)', concombre: 'lavé, en dés de 1 cm', tomcerise: 'lavées, coupées en deux', mais: 'égoutté', citron: 'coupé en deux' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la petite casserole, le poêlon, la passoire, un saladier (ou grand bol), un petit bol, la planche, un couteau, une cuillère, la balance et 2 boîtes + 1 petit pot.',
      'Bouilloire — Remplis-la avec 1 L d\'eau et lance-la maintenant.',
      'Taques 1 et 2 — Allume-les à vide tout de suite (taque 1 à {feu:vif}, taque 2 à {feu:moyen}).',
      'Pèse le couscous perlé ({couscous-perle}).',
      'Pèse les crevettes surgelées ({crevettes-s}), mets-les dans la passoire et rince-les 30 s à l\'eau froide pour enlever le givre. Mets-les dans un bol : la passoire servira pour le couscous.',
      'Ouvre la boîte de maïs, égoutte-le et pèse {mais}. Le reste va dans une boîte fermée au frigo : 3 jours maximum.',
      'Lave le concombre ({concombre}) et coupe-le en dés de 1 cm. Lave les tomates cerises ({tomcerise}) et coupe-les en deux. Mets tout dans le saladier avec le maïs.',
      'Sauce dans le petit bol : skyr sans lactose ({skyr-sl}) + le jus du citron ({citron}) + 1 pincée d\'ail granulé + 2 pincées de sel + 2 pincées de poivre. Mélange.',
      '## Cuisson',
      'Taque 1 — Verse 750 ml d\'eau bouillante de la bouilloire dans la petite casserole + 1 pincée de sel, puis le couscous perlé. Remue 10 s. Baisse à {feu:moyen}. Compte 9 min et remue 2 fois.',
      'Taque 2 — Crevettes + 3 c. à soupe d\'eau dans le poêlon. Compte 4 min en remuant : roses et opaques partout.',
      'Coupe la plus grosse crevette en deux : blanche et opaque au centre = cuite. Éteins et retire le poêlon de la taque.',
      'Taque 1 — Goûte une perle : tendre avec un tout petit cœur ferme = prêt. Égoutte et rince 10 s à l\'eau froide : il devient tiède.',
      'Verse le couscous perlé et les crevettes dans le saladier avec les légumes. Mélange.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}. Ce soir, ta moitié de sauce par-dessus. La sauce de demain va dans le petit pot.',
      'La boîte de demain tiédit 30 min maximum ouverte, puis fermée au frigo. À manger le lendemain, pas plus tard : les fruits de mer ne se gardent qu\'1 jour une fois cuits.'
    ],
    reheat: [
      'Pas besoin de réchauffer : c\'est un bol froid, idéal à emporter.',
      'Sors la boîte 10 min avant et ajoute la sauce skyr-citron au moment de manger.'
    ],
    leftover: 'Se mange froid, avec la sauce ajoutée au moment de manger. Le lendemain, pas plus tard.',
    tip: 'Un bol frais, idéal à emporter : il se mange froid.'
  },
  {
    id: 'poulet-tikka', n: 'Poulet façon tikka (marinade skyr), riz basmati & raïta concombre',
    prot: 'volaille', carb: 'riz', rice: true, time: '30 min',
    items: [
      { id: 'poulet-filet', role: 'P', g: 130, min: 80, max: 200 },
      { id: 'basmati', role: 'C', g: 60, min: 30, max: 100 },
      { id: 'concombre', role: 'V', g: 120 },
      { id: 'tomates-cubes', role: 'V', g: 100 },
      { id: 'skyr-sl', role: 'X', g: 80, label: 'marinade + raïta' },
      { id: 'huile-ev', role: 'F', g: 4 },
      { id: 'curry', role: 'S', txt: '2 c. à café rases' },
      { id: 'paprika', role: 'S', txt: '1 c. à café rase' },
      { id: 'cumin', role: 'S', txt: '½ c. à café rase' },
      { id: 'ail-gran', role: 'S', txt: '1 c. à café rase + 1 pincée' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 3 pincées' }
    ],
    mep: { 'poulet-filet': 'en dés de 2 cm, marinés 15 min au frigo', concombre: 'lavé, en tout petits dés de 0,5 cm', basmati: 'rincé 3 fois à l\'eau froide' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, la passoire, 2 bols, la planche, un couteau, une cuillère en bois, une cuillère à soupe, la balance et 1 boîte + 1 petit pot.',
      'Marinade (le matin au frigo, ou au moins 10 min avant de cuire) : coupe le poulet ({poulet-filet}) en dés de 2 cm. Dans un bol : poulet + 2 c. à soupe de skyr + 2 c. à café rases de curry + 1 c. à café rase de paprika + ½ c. à café rase de cumin + 1 c. à café rase d\'ail granulé + 2 pincées de sel. Mélange et mets au frigo, jamais sur le plan de travail. Lave mains, planche et couteau au savon.',
      'Bouilloire — Remplis-la avec 1,5 L d\'eau et lance-la maintenant.',
      'Taques 1 et 2 — Allume-les à vide 2–3 min avant de cuire (taque 1 à {feu:vif}, taque 2 à {feu:moyen-vif}) : les taques électriques sont lentes.',
      'Pèse le riz ({basmati}) dans un bol. Rince-le : couvre-le d\'eau froide, remue avec la main, vide l\'eau trouble. Fais-le 3 fois.',
      'Ouvre la boîte de tomates et prends {tomates-cubes}. Le reste va dans une boîte fermée au frigo : 3 jours maximum.',
      'Raïta dans le 2e bol : le reste du skyr ({skyr-sl} en tout, moins les 2 c. à soupe de la marinade) + le concombre ({concombre}) en tout petits dés de 0,5 cm + 1 pincée de sel + 1 pincée d\'ail. Mélange et garde au frigo.',
      '## Cuisson',
      'Taque 1 — Verse l\'eau bouillante de la bouilloire dans la grande casserole + 1 c. à café rase de sel, puis le riz. Remue 10 s. {feu:moyen-vif}, sans couvrir. Compte 11 min (méthode « pâtes » : l\'eau est jetée).',
      'Taque 2 — Quand le riz a cuit 2 min : huile ({huile-ev}) dans le poêlon chaud, puis le poulet mariné. Compte 6 min en remuant toutes les minutes : il dore.',
      'Taque 2 — Ajoute les tomates. Compte 4 min en remuant.',
      'Coupe le plus gros morceau de poulet en deux : plus aucune trace rose et jus clair = cuit. Sinon, 1 min de plus. Éteins.',
      'Taque 1 — Goûte un grain de riz : tendre, sans cœur dur = prêt. Éteins et égoutte dans la passoire au-dessus de l\'évier.',
      '## Partage & portion de demain',
      'Partage riz et poulet en 2 : {part}. Ce soir, ta moitié de raïta à côté ; celle de demain va dans le petit pot au frigo.',
      'Mange ta portion. Mets l\'autre dans la boîte, sans la fermer, pour qu\'elle tiédisse : 30 min maximum. Puis ferme-la et mets-la au frigo. Le riz cuit ne reste jamais plus d\'1 h hors du frigo.'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 3 c. à soupe d\'eau (le riz a séché au frigo).',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen}. Compte 6 min et remue à mi-temps.',
      'Vérifie : ça doit fumer et être brûlant au centre. Le riz se réchauffe toujours à fond, jamais tiède. La raïta reste froide, à côté.'
    ],
    leftover: 'Réchauffe au poêlon avec 3 c. à soupe d\'eau, jusqu\'à ce que ce soit brûlant ; raïta froide à côté.',
    tip: 'La marinade au skyr attendrit le poulet sans matière grasse. Ce souper compte comme une de tes 2 fois de riz de la semaine (souper + dîner du lendemain).'
  },
  {
    id: 'polenta-ragout-poulet', n: 'Polenta crémeuse, ragoût de poulet tomate-poivron',
    prot: 'volaille', carb: 'polenta', time: '25 min',
    items: [
      { id: 'poulet-aig', role: 'P', g: 120, min: 80, max: 200 },
      { id: 'polenta', role: 'C', g: 55, min: 30, max: 100 },
      { id: 'poivron', role: 'V', g: 120 },
      { id: 'pulpe', role: 'V', g: 150 },
      { id: 'lait-sl', role: 'X', g: 80, label: 'sans lactose, pour la polenta' },
      { id: 'huile-ev', role: 'F', g: 4 },
      { id: 'herbes', role: 'S', txt: '1 c. à café rase' },
      { id: 'ail-gran', role: 'S', txt: '1 c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (polenta) + 2 pincées' }
    ],
    mep: { 'poulet-aig': 'aiguillettes coupées en 2', poivron: 'lavé, en lanières de 1 cm', polenta: 'pesée dans un bol', 'lait-sl': 'mesuré dans un verre doseur' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la petite casserole, le poêlon, un bol, une fourchette, une cuillère en bois, un verre doseur, la planche, un couteau, la balance et 1 boîte.',
      'Bouilloire — Remplis-la avec 1 L d\'eau et lance-la maintenant.',
      'Taques 1 et 2 — Allume-les à vide 2–3 min avant de cuire (taque 1 à {feu:moyen}, taque 2 à {feu:moyen-vif}) : les taques électriques sont lentes.',
      'Lave le poivron ({poivron}). Coupe-le en 2, enlève la queue, les graines et les parties blanches, puis coupe-le en lanières de 1 cm.',
      'Ouvre la pulpe de tomate et prends {pulpe}. Le reste va dans une boîte fermée au frigo : 3 jours maximum.',
      'Pèse la polenta ({polenta}) dans le bol.',
      'Pèse le poulet ({poulet-aig}) et coupe chaque aiguillette en 2. Lave tout de suite tes mains, la planche et le couteau au savon.',
      '## Cuisson',
      'Taque 2 — Huile ({huile-ev}) dans le poêlon chaud, puis le poulet. Compte 4 min en remuant.',
      'Taque 2 — Ajoute le poivron. Compte 4 min en remuant.',
      'Taque 2 — Ajoute la pulpe + 1 c. à café rase d\'herbes + 1 c. à café rase d\'ail granulé + 2 pincées de sel. Baisse à {feu:moyen}. Compte 8 min et remue de temps en temps.',
      'Taque 1 — Pendant ce temps : verse le lait sans lactose ({lait-sl}) + {polenta*3} d\'eau chaude de la bouilloire (verre doseur) dans la petite casserole + 1 c. à café rase de sel. Surveille : dès que ça frémit (petites bulles au bord), baisse à {feu:doux}. Le lait déborde vite.',
      'Taque 1 — Verse la polenta en pluie fine en remuant sans arrêt à la fourchette (sinon : grumeaux). Compte 5 min en remuant toutes les 30 s avec la cuillère. Prête quand elle est épaisse et crémeuse. Éteins.',
      'Coupe le plus gros morceau de poulet en deux : plus aucune trace rose et jus clair = cuit. Éteins la taque 2.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}. Sers le ragoût sur la polenta.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée et frigo.'
    ],
    reheat: [
      'La polenta a durci au frigo : c\'est normal. Coupe-la en tranches de 1 cm.',
      'Mets polenta et ragoût dans le poêlon + 3 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen-doux}. Compte 6 min, retourne les tranches de polenta à mi-temps.',
      'Le poulet doit être brûlant au centre.'
    ],
    leftover: 'Polenta en tranches et ragoût au poêlon, assiette dessus, 6 min.',
    tip: 'Polenta au lait sans lactose : crémeuse sans beurre ni fromage.'
  },
  {
    id: 'pangasius-provencale', n: 'Pangasius à la provençale (tomate, courgette, herbes) & penne complètes', express: true,
    prot: 'poisson-blanc', carb: 'pates', time: '15 à 20 min',
    items: [
      { id: 'pangasius-s', role: 'P', g: 190, min: 130, max: 280 },
      { id: 'penne-compl', role: 'C', g: 65, min: 30, max: 110 },
      { id: 'courgette', role: 'V', g: 150 },
      { id: 'tomates-cubes', role: 'V', g: 120 },
      { id: 'huile-ev', role: 'F', g: 5 },
      { id: 'herbes', role: 'S', txt: '1 c. à café rase' },
      { id: 'ail-gran', role: 'S', txt: '1 c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 2 pincées' }
    ],
    mep: { 'pangasius-s': 'surgelé, passé 5 s sous l\'eau froide', courgette: 'lavée, en dés de 1,5 cm' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, une grande assiette plate (elle sert de couvercle), la passoire, la planche, un couteau, une cuillère, une fourchette, la balance et 1 boîte.',
      'Bouilloire — Remplis-la avec 1,5 L d\'eau et lance-la maintenant.',
      'Taques 1 et 2 — Allume-les à vide tout de suite (taque 1 à {feu:vif}, taque 2 à {feu:moyen-vif}).',
      'Pèse les penne ({penne-compl}).',
      'Lave la courgette ({courgette}), coupe les 2 bouts, puis coupe-la en dés de 1,5 cm.',
      'Ouvre la boîte de tomates et prends {tomates-cubes}. Le reste va dans une boîte fermée au frigo : 3 jours maximum.',
      'Sors le pangasius ({pangasius-s}) : il cuit surgelé. Passe-le 5 s sous l\'eau froide pour enlever le givre.',
      '## Cuisson',
      'Taque 2 — Huile ({huile-ev}) dans le poêlon chaud, puis la courgette. Compte 4 min en remuant.',
      'Taque 2 — Ajoute les tomates + 1 c. à café rase d\'herbes + 1 c. à café rase d\'ail granulé + 2 pincées de sel. Remue.',
      'Taque 2 — Pose les filets surgelés sur la sauce. Couvre avec la grande assiette plate, baisse à {feu:moyen}. Compte 12 min sans remuer.',
      'Taque 1 — Tout de suite après : verse l\'eau bouillante de la bouilloire dans la grande casserole + 1 c. à café rase de sel. Quand ça rebout (1 min), verse les penne et remue 10 s. {feu:moyen-vif}, sans couvrir. Compte 11 min et remue 2 fois.',
      'Plante la fourchette au centre du plus gros filet : la chair s\'effeuille et est blanche partout = cuit. Sinon, 3 min de plus.',
      'Taque 1 — Goûte une penne : tendre avec un petit cœur ferme = prête. Éteins et égoutte.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}. Sers le poisson et sa sauce sur les penne.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée au frigo. Le poisson cuit se mange le lendemain, pas plus tard.'
    ],
    reheat: [
      'Mets poisson, sauce et penne dans le poêlon + 2 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:doux}. Compte 7 min sans remuer (le poisson se casse).',
      'Le poisson doit être bien chaud au centre.'
    ],
    leftover: 'Réchauffe doucement au poêlon dans sa sauce, assiette dessus, feu doux 7 min.',
    tip: 'Le poisson le moins cher du catalogue, au goût très doux.'
  },
  {
    id: 'dinde-choux-bxl', n: 'Dinde à la moutarde, choux de Bruxelles poêlés & pommes de terre',
    prot: 'volaille', carb: 'pdt', time: '30 min',
    items: [
      { id: 'dinde', role: 'P', g: 130, min: 80, max: 200 },
      { id: 'pdt', role: 'C', g: 220, min: 80, max: 320, label: 'épluchées' },
      { id: 'choux-bxl-s', role: 'V', g: 180 },
      { id: 'moutarde', role: 'X', g: 8 },
      { id: 'huile-ev', role: 'F', g: 6 },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 2 pincées' },
      { id: 'poivre', role: 'S', txt: '2 pincées' }
    ],
    mep: { pdt: 'épluchées, en dés de 2 cm', dinde: 'séchée à l\'essuie-tout', 'choux-bxl-s': 'surgelés, restent au congélateur jusqu\'à leur tour' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, une deuxième assiette pour la dinde, la passoire, l\'économe, la planche, un couteau, une fourchette, de l\'essuie-tout, une tasse, une cuillère en bois, la balance et 1 boîte.',
      'Bouilloire — Remplis-la avec 1,5 L d\'eau et lance-la maintenant.',
      'Taques 1 et 2 — Allume-les à vide 2–3 min avant de cuire (taque 1 à {feu:vif}, taque 2 à {feu:moyen-vif}) : les taques électriques sont lentes.',
      'Épluche les pommes de terre ({pdt}), rince-les et coupe-les en dés de 2 cm.',
      'Pèse les choux de Bruxelles ({choux-bxl-s}) : ils restent au congélateur jusqu\'à leur tour.',
      'Sèche les escalopes ({dinde}) avec de l\'essuie-tout. Si l\'une fait plus de 1,5 cm d\'épaisseur, coupe-la en 2 dans l\'épaisseur. Lave mains, planche et couteau au savon.',
      'Dans la tasse : moutarde ({moutarde}) + 2 c. à soupe d\'eau. Mélange.',
      '## Cuisson',
      'Taque 1 — Pommes de terre dans la casserole, eau chaude de la bouilloire 2 cm au-dessus + 1 c. à café rase de sel. Dès que ça bout (1–2 min), baisse à {feu:moyen}. Compte 8 min.',
      'Taque 1 — Ajoute les choux de Bruxelles surgelés dans la même eau. Compte encore 8 min.',
      'Taque 2 — Pendant ce temps : la moitié de l\'huile ({huile-ev} en tout) dans le poêlon chaud, puis les escalopes. Compte 3 min sans y toucher, retourne, encore 3 min. Coupe la plus épaisse : blanche partout, plus de rose = cuite. Mets-les sur la deuxième assiette.',
      'Taque 1 — Pique une pomme de terre et un chou : la pointe s\'enfonce sans forcer = cuit. Éteins et égoutte.',
      'Coupe chaque chou en deux sur la planche (tiens-le avec la fourchette : c\'est chaud).',
      'Taque 2 — Reste de l\'huile dans le poêlon, puis les choux (face coupée en dessous) et les pommes de terre. 2 pincées de sel + 2 pincées de poivre (+ 1 pincée de muscade si tu en as). Compte 4 min sans trop remuer : ils dorent.',
      'Taque 2 — Remets la dinde dessus, verse la moutarde délayée sur la dinde. 1 min, puis éteins.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}.',
      'Mange ta portion. L\'autre tiédit 30 min maximum dans la boîte ouverte, puis boîte fermée et frigo.'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 2 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen-doux}. Compte 6 min, retourne la dinde à mi-temps.',
      'La dinde doit être brûlante au centre.'
    ],
    leftover: 'Au poêlon avec 2 c. à soupe d\'eau, assiette dessus, 6 min.',
    tip: 'Un plat d\'hiver belge. Variante : des chicons braisés 15 min à la place des choux (à ajouter au catalogue). Les choux de Bruxelles surgelés sont au catalogue avec des valeurs « à vérifier ».'
  },
  /* =====================================================================
   * V5.5 (R-01) — soupers d'hiver : haricots rouges, chicons, patate douce, edamame, chou rouge
   * Niveau grand débutant, 2 taques lentes + bouilloire, aucun couvercle (la grande assiette plate en sert).
   * ===================================================================== */
  {
    id: 'chili-dinde-rouges', n: 'Chili de dinde aux haricots rouges, poivron & tomates', express: true,
    prot: 'volaille', carb: 'haricots', time: '15 à 20 min',
    items: [
      { id: 'dinde', role: 'P', g: 130, min: 90, max: 180, label: 'en petits dés' },
      { id: 'haricots-rouges', role: 'C', g: 150, min: 80, max: 230, label: 'égouttés et rincés' },
      { id: 'tomates-cubes', role: 'V', g: 200 },
      { id: 'poivron', role: 'V', g: 100 },
      { id: 'oignon-s', role: 'V', g: 40 },
      { id: 'skyr-sl', role: 'X', g: 30, label: '1 c. à soupe sur le dessus' },
      { id: 'huile-ev', role: 'F', g: 3 },
      { id: 'cumin', role: 'S', txt: '1 c. à café rase' },
      { id: 'paprika', role: 'S', txt: '1 c. à café rase' },
      { id: 'ail-gran', role: 'S', txt: '1/2 c. à café' },
      { id: 'sel', role: 'S', txt: '2 pincées' }
    ],
    mep: { dinde: 'en dés de 1 cm', 'haricots-rouges': 'égouttés et rincés', poivron: 'lavé, en dés de 1 cm' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : le poêlon, la passoire, la planche, un couteau, une cuillère en bois, la balance, un bol et 1 boîte + 1 petit pot.',
      'Ouvre la boîte de haricots rouges, verse-les dans la passoire et rince-les 20 s sous l\'eau froide (ça enlève le sel et le jus collant). Pèse {haricots-rouges} dans le bol. Le reste va dans une boîte fermée au frigo : 3 jours maximum.',
      'Lave le poivron ({poivron}). Coupe-le en 2, enlève la queue, les graines et les parties blanches, puis coupe-le en dés de 1 cm.',
      'Sors la dinde ({dinde}) du frigo au dernier moment. Sur la planche, coupe-la en dés de 1 cm. Lave ensuite tes mains, le couteau et la planche au savon.',
      '## Cuisson',
      'Taque 2 — Huile ({huile-ev}) dans le poêlon à {feu:vif}. Attends 1 min : une goutte d\'eau doit grésiller.',
      'Taque 2 — Ajoute la dinde, étale-la. Ne touche pas pendant 2 min (elle dore), puis remue et compte encore 2 min.',
      'Taque 2 — Ajoute les oignons ({oignon-s}) et le poivron. Compte 3 min en remuant.',
      'Taque 2 — Ajoute les tomates en cubes ({tomates-cubes}) + les haricots + 1 c. à café rase de cumin + 1 c. à café rase de paprika + 1/2 c. à café d\'ail granulé + 2 pincées de sel. Baisse à {feu:moyen}. Compte 6 min et remue de temps en temps : la sauce épaissit.',
      'Coupe un dé de dinde en deux : blanc au centre, plus aucune trace rose = cuit. Éteins.',
      '## Partage & portion de demain',
      'Partage le chili en 2 : {part}.',
      'Ce soir : ta cuillère de skyr sans lactose ({skyr-sl.p}) froide sur le dessus. Celle de demain reste dans le petit pot au frigo.',
      'Mange ta portion. Mets l\'autre dans la boîte, sans la fermer, pour qu\'elle tiédisse : 30 min maximum. Puis ferme-la et mets-la au frigo (3 jours maximum).'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 2 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen}. Compte 5 min et remue à mi-temps.',
      'Ça doit fumer et être brûlant au centre. Sinon, 2 min de plus. Ajoute le skyr froid après.'
    ],
    leftover: 'Réchauffe au poêlon avec 2 c. à soupe d\'eau jusqu\'à ce que ce soit brûlant ; skyr froid après.',
    tip: 'Les haricots rouges remplacent le riz : pas de casserole d\'eau, un seul poêlon à laver. Riches en fibres, ils calent longtemps.'
  },
  {
    id: 'chicons-poulet-pdt', n: 'Poulet, chicons poêlés à l\'orange & pommes de terre',
    prot: 'volaille', carb: 'pdt', time: '25 min',
    items: [
      { id: 'poulet-filet', role: 'P', g: 140, min: 100, max: 190, label: 'en lanières' },
      { id: 'pdt', role: 'C', g: 250, min: 150, max: 380, label: 'épluchées, en cubes de 2 cm' },
      { id: 'chicons', role: 'V', g: 200, label: '2 chicons' },
      { id: 'orange', role: 'X', g: 60, label: 'le jus d\'une demi-orange' },
      { id: 'huile-ev', role: 'F', g: 4 },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 2 pincées' },
      { id: 'poivre', role: 'S', txt: '2 tours de moulin' }
    ],
    mep: { pdt: 'épluchées, en cubes de 2 cm', chicons: 'coupés en 2 dans la longueur, cône dur enlevé', 'poulet-filet': 'en lanières de 1 cm' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, la passoire, l\'économe, la planche, un couteau, une fourchette, une cuillère en bois, un bol, la balance et 1 boîte.',
      'Bouilloire — Remplis-la avec 1,5 L d\'eau et lance-la maintenant.',
      'Épluche les pommes de terre ({pdt}) à l\'économe et coupe-les en cubes de 2 cm (comme un dé à jouer, un peu plus gros).',
      'Chicons ({chicons}) : enlève la première feuille si elle est abîmée. Coupe chaque chicon en 2 dans la longueur. À la base, découpe en V le petit cône blanc et dur (c\'est lui qui est amer).',
      'Coupe l\'orange en 2 et presse une moitié au-dessus du bol avec la main (les pépins restent dans ta main). L\'autre moitié se mange en dessert.',
      'Sors le poulet ({poulet-filet}) au dernier moment. Coupe-le en lanières de 1 cm. Lave ensuite tes mains, le couteau et la planche au savon.',
      '## Cuisson',
      'Taque 1 — Verse l\'eau bouillante de la bouilloire dans la grande casserole + 1 c. à café rase de sel, puis les pommes de terre. {feu:moyen-vif}, sans couvrir. Compte 15 min.',
      'Taque 2 — La moitié de l\'huile ({huile-ev}) dans le poêlon à {feu:moyen-vif}. Pose les chicons, face coupée contre le poêlon. Laisse dorer 3 min sans toucher.',
      'Taque 2 — Retourne-les. Verse le jus d\'orange + 3 c. à soupe d\'eau + 1 pincée de sel. Couvre avec la grande assiette plate, baisse à {feu:moyen}. Compte 8 min : la pointe d\'un couteau doit entrer toute seule.',
      'Taque 2 — Mets les chicons et leur jus dans le bol. Remets le poêlon sur la taque à {feu:vif} avec le reste de l\'huile.',
      'Taque 2 — Ajoute le poulet, étale-le. 2 min sans toucher, puis remue et compte encore 3 min. Coupe une lanière : blanc au centre = cuit. Remets les chicons et leur jus 1 min pour tout réchauffer. Éteins.',
      'Taque 1 — Plante une fourchette dans un cube de pomme de terre : elle entre toute seule = cuit. Éteins et égoutte dans la passoire au-dessus de l\'évier. Poivre.',
      '## Partage & portion de demain',
      'Partage poulet, chicons et pommes de terre en 2 : {part}.',
      'Mange ta portion. Mets l\'autre dans la boîte, sans la fermer, pour qu\'elle tiédisse : 30 min maximum. Puis ferme-la et mets-la au frigo (2 jours maximum).'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 2 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen}. Compte 6 min et remue à mi-temps.',
      'Le poulet doit être brûlant au centre. Sinon, 2 min de plus.'
    ],
    leftover: 'Réchauffe au poêlon avec 2 c. à soupe d\'eau, assiette dessus, jusqu\'à ce que le poulet soit brûlant.',
    tip: 'Le chicon, c\'est le légume belge de l\'hiver. Enlever le petit cône à la base et l\'orange enlèvent presque toute l\'amertume. Achète-les le lundi : ils tiennent 5 jours, à l\'abri de la lumière.'
  },
  {
    id: 'curry-patate-douce', n: 'Poulet au curry doux, patate douce & épinards, sauce skyr',
    prot: 'volaille', carb: 'patate-douce', time: '25 min',
    items: [
      { id: 'poulet-cubes', role: 'P', g: 140, min: 100, max: 190 },
      { id: 'patate-douce', role: 'C', g: 250, min: 150, max: 400, label: 'épluchée, en cubes de 2 cm' },
      { id: 'epinard-s', role: 'V', g: 150, label: 'en portions surgelées' },
      { id: 'oignon-s', role: 'V', g: 40 },
      { id: 'skyr-sl', role: 'X', g: 40, label: 'sauce, froide' },
      { id: 'huile-ev', role: 'F', g: 4 },
      { id: 'curry', role: 'S', txt: '1 c. à café + 1 pincée pour la sauce' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 2 pincées' }
    ],
    mep: { 'patate-douce': 'épluchée, en cubes de 2 cm' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, la passoire, l\'économe, la planche, un couteau, une fourchette, une cuillère en bois, un petit bol, la balance et 1 boîte + 1 petit pot.',
      'Bouilloire — Remplis-la avec 1,5 L d\'eau et lance-la maintenant.',
      'Épluche la patate douce ({patate-douce}) à l\'économe (sa peau est fine, va doucement) et coupe-la en cubes de 2 cm. Elle est plus dure qu\'une pomme de terre : pose-la bien à plat, coupe d\'abord des tranches, puis des bâtons, puis des cubes.',
      'Sauce dans le petit bol : skyr sans lactose ({skyr-sl}) + 1 pincée de curry + 1 pincée de sel. Mélange. Mets-en la moitié dans le petit pot pour demain.',
      '## Cuisson',
      'Taque 1 — Verse l\'eau bouillante de la bouilloire dans la grande casserole + 1 c. à café rase de sel, puis la patate douce. {feu:moyen-vif}, sans couvrir. Compte 10 min (elle cuit plus vite qu\'une pomme de terre).',
      'Taque 2 — Huile ({huile-ev}) dans le poêlon à {feu:vif}, 1 min. Ajoute le poulet ({poulet-cubes}) et étale-le : 2 min sans toucher, puis remue.',
      'Taque 2 — Ajoute les oignons ({oignon-s}) + 1 c. à café de curry. Remue et compte 3 min.',
      'Taque 2 — Ajoute les portions d\'épinards encore surgelées ({epinard-s}) + 3 c. à soupe d\'eau. Couvre avec la grande assiette plate, baisse à {feu:moyen}. Compte 5 min, en écrasant les portions à la cuillère à mi-temps. Coupe un cube de poulet : blanc au centre = cuit.',
      'Taque 1 — Plante une fourchette dans un cube de patate douce : elle entre toute seule = cuit (ne la laisse pas plus longtemps, elle se défait). Éteins et égoutte doucement dans la passoire.',
      'Taque 2 — Ajoute la patate douce dans le poêlon et mélange doucement 1 min. Éteins.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}.',
      'Ce soir : la sauce skyr froide sur le dessus. Mange ta portion. Mets l\'autre dans la boîte, sans la fermer, 30 min maximum, puis frigo (2 jours maximum).'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 2 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen}. Compte 6 min et remue doucement à mi-temps.',
      'Le poulet doit être brûlant au centre. Ajoute la sauce skyr froide après.'
    ],
    leftover: 'Réchauffe au poêlon avec 2 c. à soupe d\'eau, assiette dessus ; sauce skyr froide après.',
    tip: 'La patate douce change des pommes de terre et se garde 3 semaines au sec. Les épinards et le skyr couvrent une bonne part du fer et du calcium de la journée.'
  },
  {
    id: 'tofu-edamame-spaghetti', n: 'Tofu doré, edamame & spaghetti sautés soja-citron', express: true,
    prot: 'tofu', carb: 'pates', time: '15 à 20 min',
    items: [
      { id: 'tofu', role: 'P', g: 150, min: 100, max: 250, label: 'en cubes de 1,5 cm' },
      { id: 'spaghetti', role: 'C', g: 70, min: 40, max: 110 },
      { id: 'edamame', role: 'V', g: 80, label: 'surgelés' },
      { id: 'carotte', role: 'V', g: 80, label: 'en bâtonnets fins' },
      { id: 'soja', role: 'X', g: 10, label: '2 c. à café' },
      { id: 'citron', role: 'X', g: 10, label: 'le jus d\'1/4 de citron' },
      { id: 'huile-ev', role: 'F', g: 4 },
      { id: 'ail-gran', role: 'S', txt: '1/2 c. à café' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau)' }
    ],
    mep: { tofu: 'égoutté, séché, en cubes de 1,5 cm', carotte: 'épluchée, en bâtonnets fins' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, la passoire, l\'économe, la planche, un couteau, une pince ou une fourchette, une cuillère en bois, un petit bol, la balance et 1 boîte.',
      'Bouilloire — Remplis-la avec 1,5 L d\'eau et lance-la maintenant.',
      'Ouvre le tofu, jette l\'eau. Pose-le sur un essuie propre et appuie doucement dessus : plus il est sec, mieux il dore. Coupe {tofu} en cubes de 1,5 cm. Le reste va dans une boîte avec de l\'eau froide, au frigo : 3 jours.',
      'Épluche la carotte ({carotte}) et coupe-la en bâtonnets fins (comme des allumettes un peu épaisses).',
      'Sauce dans le petit bol : sauce soja ({soja}) + jus de citron ({citron}) + 1/2 c. à café d\'ail granulé + 1 c. à soupe d\'eau.',
      '## Cuisson',
      'Taque 1 — Verse l\'eau bouillante de la bouilloire dans la grande casserole + 1 c. à café rase de sel, puis les spaghetti ({spaghetti}) : enfonce-les doucement à la cuillère quand ils ramollissent. {feu:moyen-vif}, sans couvrir. Regarde le temps sur le paquet.',
      'Taque 2 — Huile ({huile-ev}) dans le poêlon à {feu:vif}, 1 min. Ajoute le tofu, étale-le. Ne touche pas pendant 3 min (il dore), puis retourne les cubes et compte encore 3 min.',
      'Taque 2 — Ajoute la carotte. Compte 3 min en remuant.',
      'Taque 1 — 4 min avant la fin des spaghetti, verse les edamame surgelés ({edamame}) dans la même eau.',
      'Taque 1 — Goûte un spaghetti : tendre mais encore un peu ferme = prêt. Éteins et égoutte spaghetti et edamame ensemble dans la passoire.',
      'Taque 2 — Verse spaghetti, edamame et la sauce dans le poêlon. Mélange 1 min à {feu:moyen}. Éteins.',
      '## Partage & portion de demain',
      'Partage en 2 : {part}.',
      'Mange ta portion. Mets l\'autre dans la boîte, sans la fermer, 30 min maximum, puis frigo (3 jours maximum).'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 2 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen}. Compte 4 min et remue à mi-temps.',
      'Ça se mange aussi froid, comme une salade de pâtes.'
    ],
    leftover: 'Chaud au poêlon (2 c. à soupe d\'eau, assiette dessus) ou froid en salade.',
    tip: 'Les edamame sont des fèves de soja : 12 g de protéines pour 100 g. Avec le tofu, c\'est un souper végétal qui atteint ton objectif de protéines.'
  },
  {
    id: 'boeuf-chou-rouge-pdt', n: 'Bœuf 5 % haché, chou rouge aux pommes & pommes de terre',
    prot: 'boeuf', carb: 'pdt', time: '25 min',
    items: [
      { id: 'boeuf5', role: 'P', g: 120, min: 90, max: 160 },
      { id: 'pdt', role: 'C', g: 250, min: 150, max: 380, label: 'épluchées, en cubes de 2 cm' },
      { id: 'chou-rouge', role: 'V', g: 200, label: 'émincé fin' },
      { id: 'oignon-s', role: 'V', g: 40 },
      { id: 'pomme', role: 'X', g: 80, label: '1/2 pomme' },
      { id: 'balsamique', role: 'X', g: 10, label: '2 c. à café' },
      { id: 'cannelle', role: 'S', txt: '1 pincée' },
      { id: 'sel', role: 'S', txt: '1 c. à café rase (eau) + 2 pincées' },
      { id: 'poivre', role: 'S', txt: '2 tours de moulin' }
    ],
    mep: { pdt: 'épluchées, en cubes de 2 cm', 'chou-rouge': 'émincé très fin', pomme: 'en petits dés, avec la peau' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, le poêlon, la passoire, l\'économe, la planche, un grand couteau, une fourchette, une cuillère en bois, un bol, la balance et 1 boîte.',
      'Bouilloire — Remplis-la avec 1,5 L d\'eau et lance-la maintenant.',
      'Épluche les pommes de terre ({pdt}) et coupe-les en cubes de 2 cm.',
      'Chou rouge ({chou-rouge}) : coupe le chou en 4 avec le grand couteau, bien à plat sur la planche. Prends un quart, enlève le trognon blanc et dur, puis coupe des lanières les plus fines possible. Pèse ta quantité. Le reste du chou, entier ou en quarts emballés, tient 3 semaines au frigo.',
      'Coupe la demi-pomme ({pomme}) en petits dés, avec la peau. Enlève le cœur.',
      '## Cuisson',
      'Taque 1 — Verse l\'eau bouillante de la bouilloire dans la grande casserole + 1 c. à café rase de sel, puis les pommes de terre. {feu:moyen-vif}, sans couvrir. Compte 15 min.',
      'Taque 2 — Chou rouge + oignons ({oignon-s}) dans le poêlon + 5 c. à soupe d\'eau + le balsamique ({balsamique}) + 1 pincée de cannelle + 1 pincée de sel. Couvre avec la grande assiette plate, {feu:moyen}. Compte 8 min en remuant à mi-temps.',
      'Taque 2 — Ajoute la pomme. Compte 3 min sans couvrir : le chou doit être tendre mais encore un peu croquant. Verse-le dans le bol.',
      'Taque 2 — Monte à {feu:vif}. Haché ({boeuf5}) dans le poêlon, SANS huile. Écrase-le à la cuillère en petits morceaux et remue : 5 min. Plus aucune trace rose = cuit. 1 pincée de sel. Éteins.',
      'Taque 1 — Plante une fourchette dans une pomme de terre : elle entre toute seule = cuit. Éteins et égoutte. Poivre.',
      '## Partage & portion de demain',
      'Partage haché, chou rouge et pommes de terre en 2 : {part}.',
      'Mange ta portion. Mets l\'autre dans la boîte, sans la fermer, 30 min maximum, puis frigo (2 jours maximum). Lave tes mains au savon après avoir touché la viande crue.'
    ],
    reheat: [
      'Vide la boîte dans le poêlon + 2 c. à soupe d\'eau.',
      'Taque 2 — Couvre avec la grande assiette plate, {feu:moyen}. Compte 6 min et remue à mi-temps.',
      'Ça doit être brûlant au centre. Sinon, 2 min de plus.'
    ],
    leftover: 'Réchauffe au poêlon avec 2 c. à soupe d\'eau, assiette dessus, jusqu\'à ce que ce soit brûlant.',
    tip: 'Le chou rouge aux pommes, version rapide et sans sucre ajouté. Un chou entier fait 4 soupers : il se garde 3 semaines au frigo. Ce souper compte dans ta viande rouge de la semaine (300 g au plus).'
  }
];

/* Déjeuner : bol flocons d'avoine + protéines + fruit */
const BREAKFASTS = [
  {
    id: 'porridge', n: 'Porridge avoine, fromage blanc sans lactose, banane & beurre de cacahuète', time: '8 min', kind: 'pdj',
    items: [
      { id: 'avoine', role: 'C', g: 50, min: 30, max: 90 },
      { id: 'fb-sl', role: 'P', g: 150, min: 80, max: 250 },
      { id: 'lait-sl', role: 'X', g: 150, label: 'sans lactose' },
      { id: 'banane', role: 'X', g: 60 },
      { id: 'pb', role: 'F', g: 10 },
      { id: 'cannelle', role: 'S', txt: '1 pincée (facultatif)', opt: true }
    ],
    steps: [
      '## Avant d\'allumer',
      'Sors : la petite casserole, une cuillère, un bol, la balance et un couteau.',
      'Pèse les flocons ({avoine}) directement dans la casserole. Ajoute le lait ({lait-sl}) + 50 ml d\'eau.',
      'Épluche la banane et coupe {banane} en rondelles. Garde le reste dans sa peau.',
      '## Cuisson',
      'Taque 1 — {feu:moyen-doux}. Compte 4 min en remuant toutes les 30 s, sinon ça attache au fond.',
      'C\'est prêt quand ça épaissit comme une crème. Éteins et retire la casserole de la taque.',
      'Verse dans le bol. Ajoute le fromage blanc sans lactose ({fb-sl}), la banane, le beurre de cacahuète ({pb}) et 1 pincée de cannelle si tu en as.',
      'Rince la casserole tout de suite à l\'eau chaude : les flocons sèchent et collent.'
    ]
  },
  {
    id: 'avoine-oeufs', n: 'Porridge au fromage blanc sans lactose, 2 œufs brouillés & pomme', time: '10 min', kind: 'pdj',
    items: [
      { id: 'avoine', role: 'C', g: 40, min: 20, max: 80 },
      { id: 'fb-sl', role: 'P', g: 100, min: 50, max: 220 },
      { id: 'oeufs6', role: 'X', g: 100 },
      { id: 'pomme', role: 'X', g: 130 },
      { id: 'huile-ev', role: 'F', g: 2 },
      { id: 'sel', role: 'S', txt: '1 pincée' }
    ],
    steps: [
      '## Avant d\'allumer',
      'Sors : la petite casserole, le poêlon, une spatule, un bol, une fourchette et une assiette.',
      'Pèse les flocons ({avoine}) dans la casserole + 150 ml d\'eau.',
      'Casse les œufs ({oeufs6}) dans le bol, ajoute 1 pincée de sel, bats 20 s à la fourchette.',
      'Lave la pomme ({pomme}) et coupe-la en quartiers (enlève le trognon).',
      '## Cuisson',
      'Taque 1 — Casserole sur {feu:moyen-doux}. Compte 4 min en remuant toutes les 30 s. Éteins et ajoute le fromage blanc sans lactose ({fb-sl}).',
      'Taque 2 — Poêlon sur {feu:doux}, 1 min. 2–3 gouttes d\'huile ({huile-ev}), étale-les avec la spatule.',
      'Taque 2 — Verse les œufs. Remue doucement et sans arrêt avec la spatule : 2 min.',
      'Retire le poêlon de la taque quand les œufs sont encore brillants et crémeux : ils finissent de cuire tout seuls.',
      'Sers avec la pomme.'
    ]
  },
  {
    id: 'pdj-placard', n: 'Déjeuner du lundi (placard) : porridge au lait sans lactose, 1 œuf, fromage blanc & framboises', time: '10 min', kind: 'pdj', stockOnly: true,
    items: [
      { id: 'fb-sl', role: 'P', g: 150, min: 100, max: 250, label: 'pot fermé acheté lundi dernier (10 jours)' }, // V5.5 (V54-01) : 1 œuf au lieu de 2 + fromage blanc
      { id: 'oeufs6', role: 'X', g: 55, label: '1 œuf' },
      { id: 'avoine', role: 'C', g: 50, min: 30, max: 90 },
      { id: 'lait-sl', role: 'X', g: 200, label: 'UHT sans lactose' },
      { id: 'framboise-s', role: 'X', g: 70 },
      { id: 'huile-ev', role: 'F', g: 2 },
      { id: 'sel', role: 'S', txt: '1 pincée' }
    ],
    steps: [
      '## Pourquoi ce déjeuner',
      'Lundi matin, tu n\'as pas encore fait les courses : tout vient du placard, du frigo (œufs) et du congélateur.',
      '## Avant d\'allumer',
      'Sors : la petite casserole, le poêlon, une spatule, deux bols, une fourchette et une cuillère.',
      'Pèse les flocons ({avoine}) dans la casserole et ajoute le lait sans lactose ({lait-sl}).',
      'Casse l\'œuf ({oeufs6}) dans un bol, ajoute 1 pincée de sel, bats 20 s à la fourchette.',
      'Pèse le fromage blanc sans lactose ({fb-sl}) dans le deuxième bol : il se mange froid, à côté (regarde la date sur le pot).',
      'Pèse les framboises surgelées ({framboise-s}) : elles vont directement dans le porridge.',
      '## Cuisson',
      'Taque 1 — Casserole sur {feu:moyen-doux}. Compte 5 min en remuant toutes les 30 s : le porridge épaissit. Ajoute les framboises la dernière minute.',
      'Taque 2 — Poêlon sur {feu:doux}, 1 min. 2–3 gouttes d\'huile ({huile-ev}), étale-les avec la spatule.',
      'Taque 2 — Verse l\'œuf battu. Remue doucement et sans arrêt avec la spatule : 2 min.',
      'Retire le poêlon de la taque quand l\'œuf est encore brillant : il finit de cuire tout seul.'
    ]
  },
  {
    id: 'bol-ff', n: 'Bol fromage blanc sans lactose, flocons, framboises & beurre de cacahuète', time: '5 min', kind: 'pdj',
    items: [
      { id: 'fb-sl', role: 'P', g: 220, min: 120, max: 350 },
      { id: 'avoine', role: 'C', g: 45, min: 25, max: 100 },
      { id: 'framboise-s', role: 'X', g: 70 },
      { id: 'pb', role: 'F', g: 12 }
    ],
    steps: [
      '## Avant d\'allumer',
      'Sors : la petite casserole, un bol et une cuillère.',
      'Pèse les framboises surgelées ({framboise-s}).',
      'Pèse le beurre de cacahuète ({pb}) sur une cuillère.',
      '## Préparation',
      'Taque 1 — Framboises + 1 c. à soupe d\'eau dans la casserole, {feu:moyen}. Compte 2 min en remuant : elles décongèlent. (Astuce : mets-les la veille au soir dans un bol au frigo, plus besoin de cuire.)',
      'Dans le bol : fromage blanc sans lactose ({fb-sl}), flocons crus ({avoine}), framboises et beurre de cacahuète. Mélange.'
    ]
  },
  /* V5.1 — deux déjeuners salés, sans porridge (variété : 5 déjeuners en rotation) */
  {
    id: 'tartines-oeufs', n: 'Tartines complètes, 2 œufs brouillés, skyr & tomates cerises', time: '10 min', kind: 'pdj',
    items: [
      { id: 'toast-complet', role: 'C', g: 60, min: 30, max: 110 },
      { id: 'skyr-sl', role: 'P', g: 120, min: 60, max: 250 },
      { id: 'oeufs6', role: 'X', g: 110, label: '2 œufs' },
      { id: 'tomcerise', role: 'X', g: 80 },
      { id: 'huile-ev', role: 'F', g: 2 },
      { id: 'sel', role: 'S', txt: '1 pincée' },
      { id: 'poivre', role: 'S', txt: '1 pincée' }
    ],
    steps: [
      '## Avant d\'allumer',
      'Sors : le poêlon, une spatule, un bol, une fourchette, la planche, un couteau, une assiette et la balance.',
      'Casse les 2 œufs ({oeufs6}) dans le bol, ajoute 1 pincée de sel et de poivre, bats 20 s à la fourchette.',
      'Lave les tomates cerises ({tomcerise}) et coupe-les en deux.',
      'Pèse le pain ({toast-complet}). Le reste du paquet : congèle-le dans son sachet, les tranches se grillent directement surgelées.',
      '## Cuisson',
      'Taque 2 — Poêlon sur {feu:moyen}, à sec. Pose les tranches de pain : 2 min par face, elles grillent. Mets-les dans l\'assiette.',
      'Taque 2 — Baisse sur {feu:doux}. 2–3 gouttes d\'huile ({huile-ev}), étale-les avec la spatule.',
      'Taque 2 — Verse les œufs. Remue doucement et sans arrêt avec la spatule : 2 min.',
      'Retire le poêlon de la taque quand les œufs sont encore brillants et crémeux : ils finissent de cuire tout seuls.',
      '## Service',
      'Œufs sur les tartines, tomates à côté, et le skyr sans lactose ({skyr-sl}) dans un petit bol (nature ou avec 1 pincée de sel et de poivre, comme un fromage frais).'
    ]
  },
  {
    id: 'croque-oeuf', n: 'Croque-œuf : pain complet grillé, 2 œufs au plat, skyr & pomme', time: '10 min', kind: 'pdj',
    items: [
      { id: 'toast-complet', role: 'C', g: 60, min: 30, max: 110 },
      { id: 'skyr-sl', role: 'P', g: 130, min: 60, max: 250 },
      { id: 'oeufs6', role: 'X', g: 110, label: '2 œufs' },
      { id: 'pomme', role: 'X', g: 130 },
      { id: 'huile-ev', role: 'F', g: 3 },
      { id: 'sel', role: 'S', txt: '1 pincée' }
    ],
    steps: [
      '## Avant d\'allumer',
      'Sors : le poêlon, une spatule, une assiette, un petit bol, la planche, un couteau et la balance.',
      'Pèse le pain ({toast-complet}). Lave la pomme ({pomme}), coupe-la en quartiers et enlève le trognon.',
      'Pèse le skyr sans lactose ({skyr-sl}) dans le petit bol.',
      '## Cuisson',
      'Taque 2 — Poêlon sur {feu:moyen}, à sec. Grille le pain 2 min par face, puis mets-le dans l\'assiette.',
      'Taque 2 — Verse l\'huile ({huile-ev}) dans le poêlon et laisse chauffer 30 s.',
      'Casse les 2 œufs ({oeufs6}) un par un directement dans le poêlon, sans crever le jaune.',
      'Taque 2 — Compte 3 min sans toucher : le blanc doit être blanc partout, plus aucune partie transparente. Le jaune reste coulant.',
      'Glisse la spatule sous chaque œuf et pose-le sur une tranche. 1 pincée de sel. Retire le poêlon de la taque.',
      '## Service',
      'Mange avec le skyr et la pomme.'
    ]
  },
  /* V5.3 — banque : 6 nouveaux déjeuners (11 en rotation) */
  {
    id: 'overnight-oats', n: 'Overnight oats skyr, framboises & cannelle (préparé la veille)', time: '3 min', kind: 'pdj', veille: true,
    items: [
      { id: 'avoine', role: 'C', g: 50, min: 30, max: 80 },
      { id: 'skyr-sl', role: 'P', g: 150, min: 80, max: 250 },
      { id: 'lait-sl', role: 'X', g: 100, label: 'sans lactose' },
      { id: 'framboise-s', role: 'X', g: 80 },
      { id: 'pb', role: 'F', g: 8 },
      { id: 'cannelle', role: 'S', txt: '1 pincée (facultatif)', opt: true }
    ],
    steps: [
      '## La veille au soir (3 min)',
      'Sors : une boîte avec couvercle (ou un bocal), une cuillère et la balance.',
      'Dans la boîte : flocons d\'avoine ({avoine}) + skyr sans lactose ({skyr-sl}) + lait sans lactose ({lait-sl}) + framboises surgelées ({framboise-s}) + 1 pincée de cannelle si tu en as.',
      'Mélange bien, ferme la boîte et mets-la au frigo : les flocons gonflent et les framboises décongèlent pendant la nuit.',
      '## Le matin',
      'Ouvre la boîte, remue, ajoute le beurre de cacahuète ({pb}) sur le dessus. Aucune cuisson.',
      'Oublié hier soir ? Fais-le maintenant et attends 10 min : c\'est plus ferme, mais ça marche.'
    ]
  },
  {
    id: 'pancakes-avoine', n: 'Pancakes avoine-banane-œufs & skyr', time: '12 min', kind: 'pdj',
    items: [
      { id: 'avoine', role: 'C', g: 40, min: 25, max: 70 },
      { id: 'banane', role: 'X', g: 80 },
      { id: 'oeufs6', role: 'X', g: 110, label: '2 œufs' },
      { id: 'skyr-sl', role: 'P', g: 100, min: 60, max: 220 },
      { id: 'huile-ev', role: 'F', g: 2 },
      { id: 'cannelle', role: 'S', txt: '1 pincée (facultatif)', opt: true }
    ],
    steps: [
      '## Avant d\'allumer',
      'Sors : le poêlon, une spatule, un bol, une fourchette, une cuillère à soupe, une assiette et la balance.',
      'Épluche la banane et écrase {banane} à la fourchette dans le bol : une purée avec quelques morceaux.',
      'Casse les 2 œufs ({oeufs6}) dans le bol, ajoute les flocons ({avoine}) + 1 pincée de cannelle si tu en as. Mélange : la pâte doit être épaisse, pas liquide. Laisse reposer 2 min, les flocons gonflent.',
      '## Cuisson',
      'Taque 2 — Poêlon sur {feu:moyen-doux}, 2 min. 2–3 gouttes d\'huile ({huile-ev}), étale-les avec la spatule.',
      'Taque 2 — Dépose 3 petits tas de pâte (1 grosse cuillère à soupe chacun) et aplatis-les un peu. Compte 2 min : des bulles apparaissent et les bords se figent.',
      'Taque 2 — Retourne-les avec la spatule. Encore 2 min. Recommence avec le reste de la pâte.',
      'Retire le poêlon de la taque. Sers avec le skyr sans lactose ({skyr-sl}) à côté.'
    ]
  },
  {
    id: 'omelette-epinards', n: 'Omelette aux épinards, pain complet grillé, orange & skyr', time: '10 min', kind: 'pdj',
    items: [
      { id: 'oeufs6', role: 'X', g: 110, label: '2 œufs' },
      { id: 'epinard-s', role: 'X', g: 80 },
      { id: 'toast-complet', role: 'C', g: 60, min: 30, max: 100 },
      { id: 'orange', role: 'X', g: 150 },
      { id: 'skyr-sl', role: 'P', g: 80, min: 50, max: 200 },
      { id: 'huile-ev', role: 'F', g: 2 },
      { id: 'sel', role: 'S', txt: '2 pincées' },
      { id: 'poivre', role: 'S', txt: '1 pincée' }
    ],
    steps: [
      '## Avant d\'allumer',
      'Sors : le poêlon, une spatule, un bol, une fourchette, une assiette, un couteau et la balance.',
      'Casse les 2 œufs ({oeufs6}) dans le bol + 1 pincée de sel + 1 pincée de poivre. Bats 20 s à la fourchette.',
      'Pèse les épinards surgelés ({epinard-s}) et le pain ({toast-complet}).',
      '## Cuisson',
      'Taque 2 — Poêlon sur {feu:moyen}, à sec. Grille le pain 2 min par face, puis mets-le dans l\'assiette.',
      'Taque 2 — Épinards surgelés + 2 c. à soupe d\'eau dans le poêlon. Compte 3 min en remuant, jusqu\'à ce qu\'il n\'y ait plus d\'eau au fond. 1 pincée de sel.',
      'Taque 2 — Baisse à {feu:doux}. Ajoute l\'huile ({huile-ev}), puis verse les œufs battus sur les épinards. Compte 3 min sans remuer : le dessus doit être pris (plus liquide).',
      'Plie l\'omelette en deux avec la spatule et fais-la glisser sur l\'assiette. Retire le poêlon de la taque.',
      '## Service',
      'Épluche l\'orange ({orange}) et sépare les quartiers. Skyr sans lactose ({skyr-sl}) à côté.'
    ]
  },
  {
    id: 'tartines-skyr-oeuf', n: 'Tartines « fromage frais » skyr-herbes, œuf dur, tomates cerises & mandarines', time: '10 min', kind: 'pdj',
    items: [
      { id: 'pain-boerkens', role: 'C', g: 70, min: 40, max: 110 },
      { id: 'skyr-sl', role: 'P', g: 120, min: 60, max: 250 },
      { id: 'oeufs6', role: 'X', g: 55, label: '1 œuf' },
      { id: 'tomcerise', role: 'X', g: 100 },
      { id: 'mandarine', role: 'X', g: 120 },
      { id: 'herbes', role: 'S', txt: '1 c. à café rase' },
      { id: 'sel', role: 'S', txt: '1 pincée' },
      { id: 'poivre', role: 'S', txt: '1 pincée' }
    ],
    steps: [
      '## Avant d\'allumer',
      'Sors : la petite casserole, une cuillère, un bol, la planche, un couteau, une assiette et la balance.',
      'Astuce : fais 4 œufs durs le dimanche soir. Ils se gardent 4 jours au frigo dans leur coquille, et ce déjeuner prend 3 min.',
      '## Œuf dur (si tu n\'en as pas d\'avance)',
      'Bouilloire — Remplis-la avec 500 ml d\'eau et lance-la.',
      'Taque 1 — Verse l\'eau bouillante dans la petite casserole, {feu:moyen}. Pose l\'œuf ({oeufs6}) doucement dedans avec la cuillère. Compte 9 min.',
      'Vide l\'eau chaude et remplis la casserole d\'eau froide : 2 min. Écale l\'œuf (tape-le, roule-le, retire la coquille sous un filet d\'eau).',
      '## Tartines',
      'Tartinade dans le bol : skyr sans lactose ({skyr-sl}) + 1 c. à café rase d\'herbes + 1 pincée de sel + 1 pincée de poivre. Mélange.',
      'Pèse le pain ({pain-boerkens}), étale la tartinade dessus, puis l\'œuf en rondelles.',
      'Lave les tomates cerises ({tomcerise}) et coupe-les en deux par-dessus.',
      'Les mandarines ({mandarine}) à côté.'
    ]
  },
  {
    id: 'muesli-maison', n: 'Muesli maison : avoine, noix, pomme râpée, lait sans lactose & skyr', time: '4 min', kind: 'pdj',
    items: [
      { id: 'avoine', role: 'C', g: 50, min: 30, max: 80 },
      { id: 'skyr-sl', role: 'P', g: 120, min: 60, max: 250 },
      { id: 'lait-sl', role: 'X', g: 120, label: 'sans lactose' },
      { id: 'pomme', role: 'X', g: 130 },
      { id: 'noix', role: 'F', g: 10 },
      { id: 'cannelle', role: 'S', txt: '1 pincée (facultatif)', opt: true }
    ],
    steps: [
      '## Préparation (sans cuisson)',
      'Sors : un bol, une cuillère, la planche, un couteau (ou une râpe si tu en as) et la balance.',
      'Dans le bol : flocons d\'avoine ({avoine}) + lait sans lactose ({lait-sl}). Mélange.',
      'Lave la pomme ({pomme}). Râpe-la avec la peau, ou coupe-la en tout petits dés de 0,5 cm (enlève le trognon). Ajoute-la dans le bol.',
      'Casse les cerneaux de noix ({noix}) avec les doigts par-dessus. Ajoute le skyr sans lactose ({skyr-sl}) et 1 pincée de cannelle si tu en as.',
      'Mélange et attends 2 min : les flocons ramollissent.'
    ]
  },
  {
    id: 'porridge-pomme', n: 'Porridge pomme-cannelle & fromage blanc sans lactose', time: '8 min', kind: 'pdj',
    items: [
      { id: 'avoine', role: 'C', g: 45, min: 25, max: 80 },
      { id: 'fb-sl', role: 'P', g: 150, min: 80, max: 260 },
      { id: 'lait-sl', role: 'X', g: 150, label: 'sans lactose' },
      { id: 'pomme', role: 'X', g: 130 },
      { id: 'tournesol', role: 'F', g: 8 },
      { id: 'cannelle', role: 'S', txt: '1 pincée' }
    ],
    steps: [
      '## Avant d\'allumer',
      'Sors : la petite casserole, une cuillère, un bol, la planche, un couteau et la balance.',
      'Lave la pomme ({pomme}), coupe-la en 4, enlève le trognon et coupe-la en petits dés de 1 cm.',
      'Pèse les flocons ({avoine}) directement dans la casserole. Ajoute le lait sans lactose ({lait-sl}) + 50 ml d\'eau + les dés de pomme.',
      '## Cuisson',
      'Taque 1 — {feu:moyen-doux}. Compte 5 min en remuant toutes les 30 s, sinon ça attache au fond. La pomme cuite sucre le porridge.',
      'C\'est prêt quand ça épaissit comme une crème. Éteins et retire la casserole de la taque.',
      'Verse dans le bol. Ajoute le fromage blanc sans lactose ({fb-sl}), 1 pincée de cannelle et les graines de tournesol ({tournesol}).',
      'Rince la casserole tout de suite à l\'eau chaude : les flocons sèchent et collent.'
    ]
  }
];

/* Collation : fromage blanc sans lactose + fruit, 1 h 15 avant la séance */
const SNACKS = [
  {
    id: 'ff-banane', n: 'Pré-séance : fromage blanc sans lactose & banane', time: '2 min', kind: 'collation', for: 'muscu',
    items: [
      { id: 'fb-sl', role: 'P', g: 200, min: 120, max: 350 },
      { id: 'banane', role: 'C', g: 110, min: 60, max: 240 }
    ],
    steps: [
      'Sors : un bol, une cuillère et un couteau.',
      'Pèse le fromage blanc sans lactose ({fb-sl}) dans le bol.',
      'Épluche la banane et coupe {banane} en rondelles par-dessus.',
      'À manger 1 h 15 avant la séance : léger et vite digéré.'
    ]
  },
  {
    id: 'ff-pomme', n: 'Fromage blanc sans lactose & pomme', time: '2 min', kind: 'collation', for: 'repos',
    items: [
      { id: 'fb-sl', role: 'P', g: 200, min: 120, max: 350 },
      { id: 'pomme', role: 'C', g: 150, min: 65, max: 280 }
    ],
    steps: [
      'Sors : un bol, une cuillère, la planche et un couteau.',
      'Pèse le fromage blanc sans lactose ({fb-sl}) dans le bol.',
      'Lave la pomme ({pomme}), coupe-la en 4, enlève le trognon, coupe en dés de 1 cm et ajoute-les. 1 pincée de cannelle si tu en as.'
    ]
  },
  {
    id: 'skyr-framboises', n: 'Skyr sans lactose & framboises', time: '3 min', kind: 'collation', for: 'repos',
    items: [
      { id: 'skyr-sl', role: 'P', g: 180, min: 120, max: 320 },
      { id: 'framboise-s', role: 'C', g: 100, min: 50, max: 220 }
    ],
    steps: [
      'Sors : un bol, une cuillère, la passoire et la balance.',
      'Pèse les framboises surgelées ({framboise-s}) dans la passoire et passe-les 20 s sous l\'eau tiède du robinet : elles décongèlent juste assez. (Ou mets-les le matin dans un bol au frigo.)',
      'Pèse le skyr sans lactose ({skyr-sl}) dans le bol et ajoute les framboises. 1 pincée de cannelle si tu en as.'
    ]
  },
  /* V5.3 — banque : 5 nouvelles collations (jours de repos, en rotation) */
  {
    id: 'skyr-mandarines', n: 'Skyr sans lactose & mandarines', time: '2 min', kind: 'collation', for: 'repos',
    items: [
      { id: 'skyr-sl', role: 'P', g: 180, min: 120, max: 320 },
      { id: 'mandarine', role: 'C', g: 150, min: 80, max: 260 }
    ],
    steps: [
      'Sors : un bol, une cuillère et la balance.',
      'Pèse le skyr sans lactose ({skyr-sl}) dans le bol.',
      'Épluche les mandarines ({mandarine}) et mange-les à côté, ou coupe les quartiers en deux par-dessus. Facile à emporter : skyr dans une boîte, mandarines entières.'
    ]
  },
  {
    id: 'tzatziki-pain', n: 'Tzatziki skyr-concombre & pain complet', time: '5 min', kind: 'collation', for: 'repos',
    items: [
      { id: 'skyr-sl', role: 'P', g: 170, min: 120, max: 300 },
      { id: 'concombre', role: 'X', g: 100 },
      { id: 'pain-boerkens', role: 'C', g: 40, min: 25, max: 80 },
      { id: 'ail-gran', role: 'S', txt: '1 pincée' },
      { id: 'sel', role: 'S', txt: '1 pincée' },
      { id: 'poivre', role: 'S', txt: '1 pincée' }
    ],
    steps: [
      'Sors : un bol, une cuillère, la planche, un couteau (ou une râpe si tu en as), de l\'essuie-tout et la balance.',
      'Lave le concombre ({concombre}). Râpe-le, ou coupe-le en tout petits dés de 0,5 cm. Presse-le dans de l\'essuie-tout pour enlever l\'eau : sinon le tzatziki devient liquide.',
      'Dans le bol : skyr sans lactose ({skyr-sl}) + concombre + 1 pincée d\'ail granulé + 1 pincée de sel + 1 pincée de poivre. Mélange.',
      'Pèse le pain ({pain-boerkens}) et trempe-le dans le tzatziki. Une collation salée, pour changer.'
    ]
  },
  {
    id: 'oeufs-pomme-skyr', n: '2 œufs durs, 1 pomme & un petit skyr', time: '2 min', kind: 'collation', for: 'repos',
    items: [
      { id: 'oeufs6', role: 'X', g: 110, label: '2 œufs durs' },
      { id: 'pomme', role: 'C', g: 150, min: 80, max: 250 },
      { id: 'skyr-sl', role: 'P', g: 80, min: 50, max: 200 }
    ],
    steps: [
      'Sors : une assiette, un couteau et un petit bol.',
      'Prends 2 œufs durs cuits d\'avance ({oeufs6}) : fais-en 4 le dimanche soir (9 min dans l\'eau bouillante, puis 2 min d\'eau froide). Ils se gardent 4 jours au frigo dans leur coquille.',
      'Écale-les (tape, roule, retire la coquille sous un filet d\'eau). 1 pincée de sel si tu veux.',
      'Lave la pomme ({pomme}) et coupe-la en quartiers. Skyr sans lactose ({skyr-sl}) dans le petit bol. Rien à cuisiner.'
    ]
  },
  {
    id: 'fb-fruits-rouges', n: 'Fromage blanc sans lactose, fruits rouges & cacahuètes', time: '2 min', kind: 'collation', for: 'repos',
    items: [
      { id: 'fb-sl', role: 'P', g: 180, min: 120, max: 320 },
      { id: 'fruitsrouges-s', role: 'C', g: 100, min: 50, max: 200 },
      { id: 'cacahuete', role: 'F', g: 10 }
    ],
    steps: [
      'La veille au soir : pèse les myrtilles-framboises surgelées ({fruitsrouges-s}) dans un bol fermé et mets-le au frigo : elles décongèlent pendant la nuit. Oublié ? Passe-les 20 s sous l\'eau tiède dans la passoire.',
      'Sors : un bol, une cuillère et la balance.',
      'Pèse le fromage blanc sans lactose ({fb-sl}) dans le bol, ajoute les fruits rouges.',
      'Ajoute les cacahuètes non salées ({cacahuete}) au moment de manger : elles restent croquantes.'
    ]
  },
  {
    id: 'soja-flocons-banane', n: 'Yaourt soja, flocons d’avoine & banane (option végétale)', time: '3 min', kind: 'collation', for: 'repos', lowP: true,
    items: [
      { id: 'soja-yaourt', role: 'P', g: 200, min: 150, max: 250 },
      { id: 'avoine', role: 'C', g: 25, min: 15, max: 45 },
      { id: 'banane', role: 'X', g: 80 }
    ],
    steps: [
      'Sors : un bol, une cuillère, un couteau et la balance.',
      'Pèse le yaourt soja sans sucre ({soja-yaourt}) dans le bol, ajoute les flocons d\'avoine ({avoine}).',
      'Épluche la banane et coupe {banane} en rondelles par-dessus. Mélange et attends 2 min : les flocons ramollissent.',
      'Moins protéinée que les autres collations : garde-la pour un jour où tes repas en ont déjà beaucoup.'
    ]
  }
];

/* V3.3 — « Voir sur Marmiton » : lien de RECHERCHE Marmiton (recette proche, pour les photos/avis).
 * Les recettes de l'app restent la référence (adaptées sans lactose / sans amande / sans champignon). */
const MARMITON_Q = {
  'curry-poulet': 'poulet curry riz haricots verts',
  'pates-poulet': 'pâtes poulet poivron épinards',
  'sardines-pdt': 'salade pommes de terre sardines',
  'colin-puree': 'colin purée maison',
  'dahl': 'dahl lentilles corail épinards',
  'tofu-couscous': 'tofu poêlé poivron brocoli',
  'tortilla': 'tortilla espagnole pommes de terre poivron',
  'maquereau-pates': 'pâtes maquereau tomate courgette',
  'dinde-polenta': 'escalope dinde moutarde polenta',
  'colin-tomate': 'colin sauce tomate paprika',
  'poulet-cuisse-pdt': 'cuisses poulet pommes de terre carottes poêle',
  'porridge': 'porridge banane beurre de cacahuète',
  'avoine-oeufs': 'oeufs brouillés',
  'bol-ff': 'bol fromage blanc flocons avoine framboises',
  'pdj-placard': 'porridge lait framboises oeuf brouillé fromage blanc',
  'ff-banane': 'fromage blanc banane',
  'ff-pomme': 'fromage blanc pomme cannelle',
  'tartines-oeufs': 'tartines oeufs brouillés tomates cerises',
  'croque-oeuf': 'oeuf au plat pain grillé',
  'skyr-framboises': 'skyr framboises',
  'riz-saute-express': 'riz sauté dinde petits pois oeuf',
  'spaghetti-poulet-express': 'spaghetti poulet tomate courgette paprika',
  'crevettes-ail-express': 'crevettes ail épinards',
  /* V5.3 — banque */
  'poulet-citron-couscous': 'poulet citron cumin pois chiches courgette',
  'colin-cumin-polenta': 'colin sauce tomate cumin poivron polenta',
  'spaghetti-wok-dinde': 'nouilles sautées dinde brocoli sauce cacahuète',
  'penne-crevettes': 'pâtes crevettes courgette tomate',
  'bolognaise-express': 'spaghetti bolognaise carottes',
  'chili-doux': 'chili con carne doux maïs poivron riz',
  'dahl-express': 'dahl lentilles corail rapide épinards',
  'tofu-laque-haricots': 'tofu laqué sauce soja haricots verts',
  'waterzooi': 'waterzooi de poulet',
  'stoemp-carottes-dinde': 'stoemp carottes escalope dinde moutarde',
  'stoemp-poireaux-cabillaud': 'stoemp poireaux cabillaud',
  'poulet-basquaise': 'poulet basquaise riz',
  'saumon-puree-brocoli': 'saumon poêlé purée brocoli',
  'sebaste-poireaux': 'poisson fondue de poireaux pommes de terre',
  'cabillaud-moutarde-choufleur': 'cabillaud sauce moutarde chou-fleur',
  'curry-pois-chiches': 'curry pois chiches épinards',
  'lentilles-oeufs': 'lentilles vertes carottes oeufs mollets',
  'tempeh-brocoli-penne': 'tempeh sauce soja brocoli',
  'poulet-butternut-curry': 'poulet butternut curry',
  'goulash-dinde': 'goulash de dinde paprika',
  'pates-sardines-brocoli': 'pâtes sardines brocoli citron',
  'shakshuka': 'shakshuka',
  'parmentier-poele': 'hachis parmentier',
  'bol-crevettes': 'salade crevettes maïs concombre',
  'poulet-tikka': 'poulet tikka masala riz basmati',
  'polenta-ragout-poulet': 'polenta ragoût de poulet tomate poivron',
  'pangasius-provencale': 'poisson provençale tomate courgette',
  'dinde-choux-bxl': 'dinde choux de bruxelles pommes de terre',
  'overnight-oats': 'overnight oats skyr framboises',
  'pancakes-avoine': 'pancakes banane flocons avoine oeufs',
  'omelette-epinards': 'omelette épinards',
  'tartines-skyr-oeuf': 'tartines fromage frais herbes oeuf dur',
  'muesli-maison': 'bircher muesli pomme',
  'porridge-pomme': 'porridge pomme cannelle',
  'skyr-mandarines': 'skyr mandarine',
  'tzatziki-pain': 'tzatziki',
  'oeufs-pomme-skyr': 'oeufs durs',
  'fb-fruits-rouges': 'fromage blanc fruits rouges',
  'soja-flocons-banane': 'yaourt soja flocons avoine banane'
};
function marmitonUrl(id) {
  const q = MARMITON_Q[id];
  return q ? 'https://www.marmiton.org/recettes/recherche.aspx?aqt=' + encodeURIComponent(q) : null;
}

/* V4.1 — temps de préparation / cuisson (minutes) et réchauffage du lendemain midi.
 * Sert à calculer l'heure de début : repas − (préparation + cuisson + marge réglable). */
const PREP_TIMES = {
  'curry-poulet': [10, 20, 7], 'pates-poulet': [10, 20, 6], 'sardines-pdt': [10, 20, 5], 'colin-puree': [10, 25, 8], 'dahl': [10, 25, 7],
  'tofu-couscous': [10, 20, 6], 'tortilla': [10, 30, 5], 'maquereau-pates': [10, 15, 6], 'dinde-polenta': [10, 20, 7], 'colin-tomate': [8, 22, 8],
  'poulet-cuisse-pdt': [10, 30, 7], 'riz-saute-express': [6, 13, 6], 'spaghetti-poulet-express': [6, 12, 6], 'crevettes-ail-express': [6, 12, 5], /* V5.3 (R-03) : 18–20 min pour un débutant */ 'porridge': [3, 5], 'avoine-oeufs': [4, 6], 'bol-ff': [3, 2], 'ff-banane': [2, 0], 'ff-pomme': [2, 0], 'pdj-placard': [4, 6],
  /* V5.3 — banque */
  /* V5.5 (R-01) */ 'chili-dinde-rouges': [8, 12, 6], 'chicons-poulet-pdt': [10, 18, 7], 'curry-patate-douce': [10, 15, 7], 'tofu-edamame-spaghetti': [8, 12, 6], 'boeuf-chou-rouge-pdt': [10, 18, 7],
    'poulet-citron-couscous': [6, 13, 5], 'colin-cumin-polenta': [6, 14, 8], 'spaghetti-wok-dinde': [6, 13, 6], 'penne-crevettes': [5, 14, 5], 'bolognaise-express': [5, 14, 6], 'chili-doux': [6, 13, 7], 'dahl-express': [5, 15, 7], 'tofu-laque-haricots': [6, 12, 6], 'waterzooi': [10, 22, 7], 'stoemp-carottes-dinde': [10, 20, 7], 'stoemp-poireaux-cabillaud': [8, 22, 7], 'poulet-basquaise': [10, 22, 7], 'saumon-puree-brocoli': [8, 22, 6], 'sebaste-poireaux': [8, 18, 7], 'cabillaud-moutarde-choufleur': [7, 18, 7], 'curry-pois-chiches': [7, 16, 6], 'lentilles-oeufs': [10, 27, 4], 'tempeh-brocoli-penne': [7, 15, 6], 'poulet-butternut-curry': [6, 17, 6], 'goulash-dinde': [8, 22, 7], 'pates-sardines-brocoli': [5, 14, 5], 'shakshuka': [5, 15, 10], 'parmentier-poele': [8, 22, 7], 'bol-crevettes': [6, 12, 0], 'poulet-tikka': [12, 15, 7], 'polenta-ragout-poulet': [7, 17, 7], 'pangasius-provencale': [5, 15, 8], 'dinde-choux-bxl': [8, 22, 7], 'overnight-oats': [3, 0], 'pancakes-avoine': [4, 8], 'omelette-epinards': [3, 7], 'tartines-skyr-oeuf': [3, 9], 'muesli-maison': [4, 0], 'porridge-pomme': [3, 6], 'skyr-mandarines': [2, 0], 'tzatziki-pain': [5, 0], 'oeufs-pomme-skyr': [2, 0], 'fb-fruits-rouges': [2, 0], 'soja-flocons-banane': [3, 0]
};
[].concat(DINNERS, BREAKFASTS, SNACKS).forEach(r => {
  const t = PREP_TIMES[r.id]; const total = parseInt(r.time, 10) || 10;
  r.prep = t ? t[0] : Math.min(10, Math.round(total / 3)); r.cook = t ? t[1] : Math.max(0, total - r.prep);
  if (t && t[2] != null) r.reheatMin = t[2];
});

/* =====================================================================
 * V4.4 — MATÉRIEL RÉEL DU KOT : 2 taques électriques, bouilloire électrique, AUCUN couvercle de casserole.
 * Transformation appliquée une fois au chargement sur toutes les recettes :
 *  • « Sors : … » devient la liste d'ustensiles de la Mise en place (tpl.tools) ;
 *  • « couvercle » → grande assiette plate ;
 *  • l'eau à bouillir passe par la bouilloire (lancée pendant la découpe) ;
 *  • préchauffage des taques 2–3 min (elles sont lentes).
 * ===================================================================== */
const KOT_LID = 'une grande assiette plate (elle sert de couvercle)';
function kotLid(t) {
  if (/boîte|boites|bocal/i.test(t) && !/poêlon|casserole/i.test(t)) return t;
  return t
    .replace(/ \+ son couvercle/g, '')
    .replace(/,? ?couvercle entrouvert/g, ', l\'assiette plate posée de travers (un peu ouverte)')
    .replace(/\b(Retire|retire|Enlève|enlève) le couvercle\b/g, (m, v) => (v[0] === 'E' || v[0] === 'R' ? 'Retire' : 'retire') + ' l\'assiette avec un torchon (elle est chaude)')
    .replace(/\bremets le couvercle\b/g, 'remets l\'assiette plate')
    .replace(/\blaisse le couvercle\b/g, 'laisse l\'assiette dessus')
    .replace(/\bSans couvercle\b/g, 'Sans couvrir').replace(/\bsans couvercle\b/g, 'sans couvrir')
    .replace(/\bCouvercle\b/g, 'Couvre avec la grande assiette plate').replace(/\bcouvercle\b/g, 'couvre avec la grande assiette plate');
}
const KOT_WATER = /^Taque (\d) — (?:Pendant la cuisson du poisson : |Pendant ce temps : )?(?:(?:Grande casserole|Casserole|Petite casserole) : )?(\d+(?:,\d+)? (?:L|ml)|Casserole à moitié pleine) d'eau (\+ .+?)(?: dans la (?:petite )?casserole)?[.,] (?:Couvercle[.,] (?:Allume à )?)?\{feu:vif\}.*$/;
function kotTransform(tpl) {
  if (!tpl.steps || tpl._kot) return; tpl._kot = true;
  let st = tpl.steps.slice();
  // 1) ustensiles
  const si = st.findIndex(x => /^Sors : /.test(x) && /,/.test(x));
  let tools = tpl.tools ? tpl.tools.slice() : [];
  if (si >= 0) {
    tools = st[si].replace(/^Sors : /, '').replace(/\.$/, '').replace(/ \+ son couvercle/g, '').split(/, | et (?=\d|un|une|la|le|les|l')/).map(x => x.trim()).filter(Boolean);
    st.splice(si, 1);
  }
  // 2) bouilloire
  const hasKettle = st.some(x => /^Bouilloire — /.test(x));
  if (!hasKettle) {
    for (let i = 0; i < st.length; i++) {
      const m = KOT_WATER.exec(st[i]); if (!m) continue;
      const vol = /moitié/.test(m[2]) ? '1 L' : m[2];
      st[i] = 'Taque ' + m[1] + ' — Verse l\'eau chaude de la bouilloire (' + vol + ') dans la casserole ' + m[3] + '. Couvre avec la grande assiette plate, {feu:vif} : l\'ébullition revient en 1–2 min.';
      const cuis = st.indexOf('## Cuisson');
      const firstCook = cuis >= 0 && i === cuis + 1;
      const kettle = 'Bouilloire — Remplis-la avec ' + vol + ' d\'eau et lance-la ' + (firstCook ? 'maintenant : elle chauffe pendant que tu coupes les légumes (bien plus vite que la taque).' : 'maintenant : l\'eau sera prête dans 2–3 min.');
      if (firstCook) { const prepStart = st.findIndex(x => /^## Avant/.test(x)); st.splice(prepStart + 1, 0, kettle); i++; }
      else { st.splice(i, 0, kettle); i++; }
      tools.push('la bouilloire électrique');
      break;
    }
  } else if (!tools.some(t => /bouilloire/.test(t))) tools.push('la bouilloire électrique');
  // 3) couvercles → assiette plate
  st = st.map(kotLid);
  if (tpl.reheat) tpl.reheat = tpl.reheat.map(kotLid);
  if (tpl.leftover) tpl.leftover = kotLid(tpl.leftover);
  if (st.some(x => /assiette plate/.test(x)) && !tools.some(t => /assiette plate/.test(t))) tools.push(KOT_LID);
  // 4) préchauffage des taques (lentes)
  const cuis = st.indexOf('## Cuisson');
  if (cuis > 0 && !st.some(x => /à vide/.test(x))) {
    const used = [1, 2].filter(n => st.some(x => x.indexOf('Taque ' + n + ' —') === 0));
    if (used.length) st.splice(cuis, 0, (used.length === 2 ? 'Taques 1 et 2 — Allume-les' : 'Taque ' + used[0] + ' — Allume-la') + ' à vide 2–3 min avant de cuire, pendant que tu finis : les taques électriques sont lentes à chauffer.');
  }
  tpl.steps = st; tpl.tools = tools;
}
[].concat(DINNERS, BREAKFASTS, SNACKS).forEach(kotTransform);
