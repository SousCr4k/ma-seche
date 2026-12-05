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
 * Repère des cuillères : c. à café = petite cuillère (≈ 5 ml), c. à soupe = grande cuillère (≈ 15 ml). « Rase » = sans dôme.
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
      'Taque 1 — Attends la grosse ébullition (grosses bulles partout) : environ 8 min sur une taque électrique.',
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
      { id: 'pdt', role: 'C', g: 220, min: 80, max: 320, label: 'épluchées' },
      { id: 'hv-s', role: 'V', g: 200 },
      { id: 'moutarde', role: 'X', g: 10 },
      { id: 'citron', role: 'X', g: 15, label: 'jus' },
      { id: 'huile-ev', role: 'F', g: 4 },
      { id: 'poivre', role: 'S', txt: '3 pincées' }
    ],
    mep: { pdt: 'épluchées, en dés de 1,5 cm', 'sardines-dlz': 'égouttées, sur une assiette (servies froides)', 'hv-s': 'surgelés, restent au congélateur jusqu\'à leur tour', citron: 'coupé en deux' },
    steps: [
      '## Avant d\'allumer les taques',
      'Sors : la grande casserole, la passoire, un saladier (ou grand bol), une assiette, la planche, un couteau, un économe, une fourchette et 1 boîte.',
      'Bouilloire — Remplis-la avec 1 L d\'eau et lance-la maintenant : elle chauffe pendant que tu coupes (bien plus vite que la taque).',
      'Épluche les pommes de terre ({pdt}) à l\'économe, rince-les, puis coupe-les en dés de 1,5 cm, tous de la même taille : ils cuiront en même temps.',
      'Pèse les haricots verts ({hv-s}) : ils restent au congélateur jusqu\'à leur tour.',
      'Ouvre les sardines ({sardines-dlz}) au-dessus de l\'évier, égoutte toute l\'huile et pose-les sur une assiette : elles se servent à température ambiante, à côté.',
      'Coupe le citron ({citron}) en deux.',
      'Taque 1 — Allume-la à {feu:vif}, à vide, 2–3 min avant de cuire : les taques électriques sont lentes à chauffer.',
      '## Cuisson',
      'Taque 1 — Dés de pommes de terre dans la casserole, couvre-les avec l\'eau chaude de la bouilloire (2 cm au-dessus). Pas de sel : les sardines sont déjà salées. Couvre avec la grande assiette plate.',
      'Taque 1 — Dès que ça bout (1–2 min), retire l\'assiette avec un torchon (elle est chaude) et baisse à {feu:moyen}. Compte 12 min.',
      'Taque 1 — Pique une pomme de terre à la pointe du couteau : elle doit être presque cuite (la pointe entre, avec une petite résistance au centre). Sinon, 2–3 min de plus et repique.',
      'Taque 1 — Seulement maintenant, ajoute les haricots surgelés dans la même casserole. Compte 5 min. (Plus tôt, ils refroidiraient l\'eau, bloqueraient la cuisson des pommes de terre et finiraient trop cuits.)',
      'Pendant ces 5 min, prépare l\'assaisonnement des légumes dans le saladier : moutarde ({moutarde}) + le jus d\'une moitié de citron + huile d\'olive ({huile-ev}) + 2 pincées de poivre + 1 c. à soupe d\'eau chaude de la casserole. Fouette 20 s à la fourchette.',
      'Taque 1 — Pique encore : la pointe du couteau s\'enfonce sans forcer = cuit. Éteins et égoutte pommes de terre + haricots dans la passoire, 2 min.',
      'Verse les légumes tièdes dans le saladier et mélange doucement avec l\'assaisonnement (moutarde + jus de citron + huile d\'olive + poivre + eau chaude).',
      '## Service',
      'Dans l\'assiette : les légumes assaisonnés d\'un côté, les sardines froides à côté, sans les mélanger aux légumes chauds et humides. Arrose les sardines du jus de l\'autre moitié de citron et ajoute 1 pincée de poivre.',
      '## Partage & portion de demain',
      'Partage les légumes en 2 : {part}.',
      'Mange ta portion. Les légumes de demain tiédissent 30 min maximum dans la boîte ouverte, puis boîte fermée au frigo. Garde les sardines de demain à part, dans une petite boîte fermée : tu les serviras froides à côté.'
    ],
    reheat: [
      'Pas besoin de réchauffer : c\'est une salade tiède. Sors la boîte 15 min avant de manger et remue.',
      'Sers les sardines froides à côté, arrosées d\'un filet de jus de citron et poivrées.'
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
    id: 'tofu-boulgour', n: 'Tofu doré, poivron & brocoli, couscous perlé',
    prot: 'tofu', carb: 'couscous-perle', time: '30 min',
    items: [
      { id: 'tofu', role: 'P', g: 160, min: 100, max: 220 },
      { id: 'couscous-perle', role: 'C', g: 65, min: 35, max: 100 },
      { id: 'poivron', role: 'V', g: 100 },
      { id: 'brocoli-s', role: 'V', g: 80 },
      { id: 'pois-s', role: 'V', g: 70 },
      { id: 'huile-ev', role: 'F', g: 6 },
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
      'Taque 2 — Poêlon sur {feu:moyen-vif}, 2 min. Huile ({huile-ev}), puis le tofu en une seule couche. Compte 3 min sans y toucher.',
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
      { id: 'huile-ev', role: 'F', g: 8 },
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
      'Taque 2 — Pendant ce temps : poêlon sur {feu:moyen}, 2 min. Huile ({huile-ev}), oignons + poivron. Cuis 5 min en remuant.',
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
      { id: 'poulet-cuisse', role: 'P', g: 120, min: 80, max: 200 },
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
    prot: 'volaille', carb: 'riz', rice: true, time: '15 min',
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
    prot: 'volaille', carb: 'pates', time: '15 min',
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
    prot: 'poisson-blanc', carb: 'couscous-perle', time: '15 min',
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
    id: 'pdj-placard', n: 'Déjeuner du lundi (placard) : porridge au lait sans lactose, 2 œufs & framboises', time: '10 min', kind: 'pdj', stockOnly: true,
    items: [
      { id: 'oeufs6', role: 'P', g: 110, min: 100, max: 165, label: '2 à 3 œufs' },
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
      'Sors : la petite casserole, le poêlon, une spatule, un bol, une fourchette et une cuillère.',
      'Pèse les flocons ({avoine}) dans la casserole et ajoute le lait sans lactose ({lait-sl}).',
      'Casse les œufs ({oeufs6}) dans le bol, ajoute 1 pincée de sel, bats 20 s à la fourchette.',
      'Pèse les framboises surgelées ({framboise-s}) : elles vont directement dans le porridge.',
      '## Cuisson',
      'Taque 1 — Casserole sur {feu:moyen-doux}. Compte 5 min en remuant toutes les 30 s : le porridge épaissit. Ajoute les framboises la dernière minute.',
      'Taque 2 — Poêlon sur {feu:doux}, 1 min. 2–3 gouttes d\'huile ({huile-ev}), étale-les avec la spatule.',
      'Taque 2 — Verse les œufs. Remue doucement et sans arrêt avec la spatule : 2 min.',
      'Retire le poêlon de la taque quand les œufs sont encore brillants : ils finissent de cuire tout seuls.'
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
  'tofu-boulgour': 'tofu poêlé poivron brocoli',
  'tortilla': 'tortilla espagnole pommes de terre poivron',
  'maquereau-pates': 'pâtes maquereau tomate courgette',
  'dinde-polenta': 'escalope dinde moutarde polenta',
  'colin-tomate': 'colin sauce tomate paprika',
  'poulet-cuisse-pdt': 'cuisses poulet pommes de terre carottes poêle',
  'porridge': 'porridge banane beurre de cacahuète',
  'avoine-oeufs': 'oeufs brouillés',
  'bol-ff': 'bol fromage blanc flocons avoine framboises',
  'pdj-placard': 'porridge lait framboises oeufs brouillés',
  'ff-banane': 'fromage blanc banane',
  'ff-pomme': 'fromage blanc pomme cannelle',
  'tartines-oeufs': 'tartines oeufs brouillés tomates cerises',
  'croque-oeuf': 'oeuf au plat pain grillé',
  'skyr-framboises': 'skyr framboises',
  'riz-saute-express': 'riz sauté dinde petits pois oeuf',
  'spaghetti-poulet-express': 'spaghetti poulet tomate courgette paprika',
  'crevettes-ail-express': 'crevettes ail épinards'
};
function marmitonUrl(id) {
  const q = MARMITON_Q[id];
  return q ? 'https://www.marmiton.org/recettes/recherche.aspx?aqt=' + encodeURIComponent(q) : null;
}

/* V4.1 — temps de préparation / cuisson (minutes) et réchauffage du lendemain midi.
 * Sert à calculer l'heure de début : repas − (préparation + cuisson + marge réglable). */
const PREP_TIMES = {
  'curry-poulet': [10, 20, 7], 'pates-poulet': [10, 20, 6], 'sardines-pdt': [10, 20, 5], 'colin-puree': [10, 25, 8], 'dahl': [10, 25, 7],
  'tofu-boulgour': [10, 20, 6], 'tortilla': [10, 30, 5], 'maquereau-pates': [10, 15, 6], 'dinde-polenta': [10, 20, 7], 'colin-tomate': [8, 22, 8],
  'poulet-cuisse-pdt': [10, 30, 7], 'riz-saute-express': [4, 11, 6], 'spaghetti-poulet-express': [5, 10, 6], 'crevettes-ail-express': [4, 11, 5], 'porridge': [3, 5], 'avoine-oeufs': [4, 6], 'bol-ff': [3, 2], 'ff-banane': [2, 0], 'ff-pomme': [2, 0], 'pdj-placard': [4, 6]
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
