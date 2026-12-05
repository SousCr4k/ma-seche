# Ma sèche — V5.2

**V5.2** (corrections du contre-audit de la V5.1, dans l'ordre demandé) :

### Tests lancés avant livraison
- `node tests/parse.test.js` : **133 vérifications réussies**. Il rejoue les **17 phrases de l'annexe C**, plus les unités collées, les litres, les garde-fous, les fractions et le cru / cuit.
- `node tests/coach.test.js` : **198 vérifications réussies** (193 de la V5.1 + 5 nouvelles pour V51-01). La marge de la dépense est aussi vérifiée plus strictement (10 % des estimations hors marge au plus, au lieu de 15 %).
- En plus : les tests navigateur des V5.0, V5.1 et V5.2, le premier lancement, et la comparaison avec la V4.5 en disposition classique. Seules les différences voulues apparaissent : bannière, mots « Noter », zoom autorisé, rotation des déjeuners et collations.

Résultats de l'annexe C :

| Phrase | Résultat V5.2 |
|---|---|
| 200 g de poulet | Poulet · 200 g · **demande cru ou cuit** (220 kcal cru, ≈ 330 kcal cuit) |
| 80 g de riz | Riz · 80 g · **demande cru ou cuit** (282 kcal cru, ≈ 105 kcal cuit) |
| 1 c. à soupe d'huile d'olive | Huile d'olive · 10 g · 90 kcal |
| une cuillère à soupe de l'huile | Huile d'olive · 10 g · 90 kcal (avant : 9 000 kcal) |
| 2 oeufs | Œuf entier · 100 g · 143 kcal |
| 1/2 avocat | Avocat · 70 g · 112 kcal (avant : maki avocat) |
| un demi avocat | Avocat · 70 g · 112 kcal |
| 2 bières | Bière pils · 500 ml · 210 kcal |
| une pinte de jupiler | Bière pils · 250 ml · 105 kcal (avant : rien trouvé) |
| 3 tranches de pain | Pain gris / complet · 90 g · 221 kcal |
| un kebab | Kebab / durum · 400 g · 750 kcal |
| 1 pomme | **Pomme** · 150 g · 80 kcal (avant : pommes de terre) |
| 250 ml de lait | Lait demi-écrémé · 250 ml · 115 kcal |
| une boîte de thon | Thon égoutté · 112 g · 129 kcal (avant : 52 g ; « petite boîte » = 52 g) |
| 1,5 kg de pommes de terre | 1 500 g · **demande cru ou cuit**, puis **confirmation** (> 1 kg) |
| 100g skyr | Skyr · 100 g · 63 kcal (avant : 9 450 kcal) |
| un café au lait | Café au lait · 250 ml · 60 kcal |

### Points corrigés, par identifiant
**Niveau 1**
- **N1-05** : le journal n'est **plus jamais effacé**. La purge des jours de plus de 90 jours est supprimée de la migration. Si la mémoire de l'iPhone est pleine, l'app te le dit sans rien effacer.
- **N1-01, N1-02** (saisie en texte libre) :
  - le nombre est séparé de l'unité avant l'analyse (« 100g », « 1,5kg », « 25cl ») ;
  - les cuillères sont testées **avant** le litre, et « l » n'est un litre que juste après un nombre (« de l'huile » ≠ 1 L) ;
  - une ligne au-delà de **2 000 kcal ou 1 kg** est marquée ⚠️ et doit être confirmée (« Oui, c'est juste » ou « Corriger le poids »). La même vérification existe au moment de valider le panier, pour toutes les façons d'ajouter (recherche, scan, texte, ajout rapide).

**Niveau 2**
- **N2-11** : fractions (« 1/2 », « ½ », « 3/4 ») et « demi » (« un demi avocat » = 0,5 ; « deux et demi » = 2,5). Le nom ou l'alias exact passe devant : « pomme » = le fruit, « pommes de terre » = les pommes de terre.
- **N2-12** : quand la phrase ne dit pas cru ou cuit, la ligne **demande** « Pesé cru ou cuit ? » (2 boutons), et le bouton « Tout ajouter » reste grisé tant que tu n'as pas répondu. **Ta réponse est retenue par aliment** pour les fois suivantes, et on peut toujours la changer sur la ligne.
- **N2-01** : les anciennes règles V3 sur le poids et le rythme sont retirées de `progress.js` (« Passe en Phase 2 », « stagnation », « perte trop rapide », « objectif atteint » sur la moyenne 7 jours, pause des semaines 7–8). Un seul conseiller : le bilan du coach. Restent seulement l'énergie basse et la baisse de force, qui passent par les mêmes réglages et limites que le coach.
- **N2-08** : un seul poids partout, le **poids tendance** (Progrès, ancienne vue, graphique, rythme / semaine). Le rythme est comparé à **ton** rythme visé (0,6 % du poids par semaine), plus à 0,35–0,55 kg.
- **N2-02** : changer de phase **ne remet plus à 0** l'ajustement du coach et **n'efface plus** tes cibles personnalisées. La Phase 2 retire 100 kcal par-dessus tes cibles. Pour ne rien changer à tes cibles du jour, la migration compense une fois si tu étais en Phase 2 avec des cibles personnalisées.
- **N2-09** : pause maintien et sortie de sèche visent **ta dépense mesurée** par le coach (dès 50 % de calibrage), plus l'écart du type de journée, au lieu des 2 050 kcal fixes. Sans mesure, elles visent ta maintenance du profil.
- **N2-03** : une journée ne compte pour la dépense mesurée que si **chaque repas est réglé** : mangé (comme prévu ou autre chose), reporté, ou le nouveau **« Je n'ai pas mangé »** (appui long sur le repas, 0 kcal, annulable). Les jours avec une partie hors plan (vendredi, dimanche, samedi) demandent en plus ta réponse « J'ai tout noté ». Le Journal dit, jour par jour, si la journée compte et ce qui manque. Les journées d'avant la mise à jour gardent l'ancienne règle, pour que tu ne perdes pas ton calibrage.
- **N2-10** : champ **Lipides** dans l'Extra classique. S'il reste vide, les lipides sont déduits des calories (kcal − 4P − 4G) ÷ 9, au lieu de 0 g. Même calcul dans l'ajout rapide.
- **N2-14** : « Reporter à demain » montre d'abord les repas concernés et demande **confirmation**, puis propose **Annuler** pendant quelques secondes (la semaine, les achats et le journal reviennent exactement comme avant). Le bouton n'apparaît toujours que 45 min après l'heure d'un repas manqué.

**Niveau 3**
- **N3-14** : la **question du soir** sur Aujourd'hui, après 20 h (et le lendemain matin jusqu'à 14 h si tu l'as ratée) : « Ton souper (…), tu l'as mangé ? » (Oui, comme prévu / Autre chose / Je n'ai pas mangé), puis « Tu as tout noté aujourd'hui ? » les jours en partie hors plan.
- **N3-13** : Moi → Mon profil et mes objectifs : **« Recalculer depuis ma dépense mesurée »** (dès 50 % de calibrage). Calcul : dépense − déficit visé = cible des jours de muscu ; −100 kcal les jours de repos, +250 kcal les jours de grosse marche (même écart que l'assistant de démarrage). Un tableau « avant → après » s'affiche, et rien n'est appliqué sans ton accord. Ton ajustement en cours est intégré dans les nouvelles cibles et repart de 0. Les valeurs fixes du code ne servent plus que de départ.
- **N3-06** : **3 soupers express de 15 min** :
  - riz sauté dinde, petits pois et œuf ;
  - spaghetti poulet–tomate au paprika et courgette ;
  - crevettes à l'ail, épinards et couscous perlé.

  Ils tiennent grâce à la bouilloire et à des cuissons courtes, et chacun fait 2 portions avec un réchauffage sans couvercle. Deux entrent dans le cycle des **semaines à venir**, en respectant toutes les règles (frais lundi-mardi, pas deux fois le même féculent d'affilée) : la semaine 2 et la semaine 4 du cycle. La semaine en cours ne change pas, et les plats remplacés restent dans Recettes. Nouveau tri « 💶 Trier par prix » (prix de la portion). « Sans couvercle » : déjà vrai pour toutes les recettes (assiette plate).
- **N3-08** : dans la recherche, **tes produits passent en premier** : plan de la semaine, liste de courses, stock, favoris, derniers ajouts.
- **N3-09** : **80 aliments courants de plus hors connexion** (149 au lieu de 69), par exemple :
  - fruits : avocat, kiwi, poire, fraises, mangue, clémentine… ;
  - déjeuner : muesli, granola, corn flakes, croissant, couque au chocolat, pistolet, confiture, sirop de Liège, pâte à tartiner choco-noisette, margarine… ;
  - plats belges : fricadelle, américain préparé, carbonnades, vol-au-vent, croquette aux crevettes… ;
  - boissons et snacks : bière pils (Jupiler, pinte), bière spéciale, cidre, vin, café, café au lait, barre protéinée, chips… ;
  - sauces : andalouse, samouraï…

  La recherche ignore les accents. La boîte de thon standard fait 112 g égouttés (« petite boîte » = 52 g).
- **N3-12** : une promo n'est plus affichée que **7 jours** après le relevé du catalogue (ou jusqu'à sa date de fin), puis elle disparaît partout.
- **N3-04** : Courses en **liste simple par défaut** (case, nom court, quantité, prix). Badges et actions passent dans l'appui long : j'en ai déjà, **corriger le prix** (nouveau), rupture, déplacer, fiche, lien Delhaize. « Détaillée » remet l'ancienne vue.
- **N3-15** : **2 exercices de jambes** avec tes haltères de 12 kg : fentes bulgares et soulevé de terre jambes tendues, 2 séries chacun, avec dessin, muscles et consignes. Ils sont ajoutés à ton programme mais **désactivés au départ** : avec eux, la séance passe de 18,5 à 22,5 séries (≈ +9 min), au-delà de ta règle de 16 à 20. Une carte dans Sport les active en 1 toucher.
- **N3-16** : les tests de la saisie texte existent (`tests/parse.test.js`), en plus de ceux du coach.

**Niveau 4**
- **N4-01** : en thème clair, le gris et l'orange des **textes** sont plus foncés : gris #67625b (5,4:1) et orange #b8440a (4,9:1). Les grands chiffres gardent un orange vif (≥ 3:1), et les badges et boutons orange ont un texte foncé. La carte « prochain repas » est sur un orange plus profond (texte blanc à 4,7:1). Les textes de la carte d'exercice sont maintenant lisibles en thème sombre.
- **N4-02** : boutons, puces, onglets de segment, « ? », prix, « + Noter », « Bu », mise en place, menus : **au moins 44 px** de haut. Sur Courses, 0 élément sous 44 px dans le test.
- **N4-05** : le poids du profil **suit ton poids tendance** dès la première pesée. Il sert pour les kcal des pas et des trajets, les g de protéines par kg et la dépense de départ. Dans Objectifs, le champ devient « Poids actuel : suit ton poids tendance ».
- **N4-06** : **une seule fonction** modifie l'ajustement : boutons ±50, conseils et bilan du coach. Les limites sont les mêmes partout : ±800 kcal, et jamais un jour sous ton plancher. Plus de saut de −600 à −500 en un toucher.
- **N4-07** : l'**âge n'est plus effacé** à la migration. Un champ Âge est dans Objectifs, avec un avertissement s'il manque.
- **N4-08** : « Tout réinitialiser » propose **« Exporter une sauvegarde, puis tout effacer »**. L'effacement vide aussi les **trajets GPS** et la clé IA (qui n'est jamais dans les sauvegardes).
- **N4-10** : 3 prix estimés remplacés par les prix vus sur delhaize.be le 5 déc. :
  - pangasius surgelé : 675 g à 4,15 € (au lieu de « 1 kg, 7,49 € ») ;
  - crevettes décortiquées 21/25 : 450 g à 14,59 € (au lieu de « 400 g, 7,99 € ») ;
  - thon au naturel : 3 × 200 g à 4,59 € (au lieu de « 3 × 52 g, 3,99 € »).

  Le maquereau au naturel garde une estimation, avec la raison affichée dans sa fiche.
- **N4-11** : le service worker charge le **JS et le CSS par le réseau d'abord** (le cache ne sert qu'hors connexion, ou si le réseau met plus de 3 s). Plus de mélange d'anciens et de nouveaux fichiers, même si le numéro de version n'a pas changé. Le cache des photos Open Food Facts est **limité à 300 images**.

**Niveau 5**
- **N5-01** : plus aucun libellé sous 11 px (barre d'onglets, axes des graphiques).
- **N5-04** : plus de double point après une date abrégée (« le 28 nov. Macros… »).
- **N5-05** : 🗓 au lieu de 📅 (iOS affichait « July 17 »).
- **N5-06** : `id` dans le manifeste, et une vraie icône « maskable » avec marge de sécurité (`icons/icon-maskable-512.png`).
- **N5-07** : `inputmode` sur **tous** les champs numériques (sport compris) : clavier chiffres direct.
- **N5-08** : « Logger » remplacé par **« Noter »** partout dans l'interface.
- **N5-09** : kcal d'une séance de muscu **selon sa durée** (≈ 3,5 kcal par kg et par heure, 45 min si la durée manque). Avec le coach calibré, seul l'écart par rapport à ta moyenne de séances est ajouté.

**Nouveaux défauts de la V5.1**
- **V51-01** : « Tu perds moins que prévu » n'apparaît que si c'est vrai. Si tu perds déjà au rythme visé, le bilan dit « C'est dans le rythme : cibles inchangées », même quand la dépense mesurée suggérerait de baisser.
- **V51-02** : marge de la dépense élargie (340/√semaines au lieu de 300, plus un terme pour les journées non notées). En simulation, 3 % des estimations sortent de leur marge, au lieu de 10 %. Les ajustements restent possibles après 3 semaines complètes.
- **V51-03** : une seule ligne pour les kcal du jour, avec **espace des milliers garanti** (« 1 650 »). La ligne du dessous ne répète plus le même chiffre : protéines visées, ou mangé / cible, ou planifiés / libres le vendredi.
- **V51-04** : clé `cat` en double supprimée dans `foods5.js`.

### Corrigés en partie
- **N3-11** : **10 liens directs** ajoutés (yaourt grec, spaghetti, lentilles corail, balsamique, graines de tournesol, cabillaud 675 g, pangasius, crevettes, thon, noix). Restent en lien de recherche :
  - l'huile de tournesol et le maquereau au naturel : pas de page produit trouvée sur delhaize.be ;
  - 4 produits exclus que l'app ne propose jamais (champignons, couscous classique, quinoa, amandes).
- **N4-10** : le prix du **maquereau au naturel** reste estimé (pas de version Delhaize « au naturel » en ligne). Relève-le en magasin : appui long sur l'article → Corriger le prix.
- **N3-05** : 3 recettes de plus (14 soupers, 23 recettes au total), mais pas les 60 avec photos. Les photos du résultat doivent être **les tiennes** (bouton « ma photo » déjà présent sur chaque recette), et 60 recettes testées pour le kot demandent plusieurs versions.
- **N5-02** : aucun nouveau `!important` dans le CSS de la V5.2, mais le CSS n'est pas encore dédoublonné (raison : voir N3-17).

### Pas faits, avec la raison
- **N2-13 et N3-10** (produits vérifiés sur étiquette) : il faut **tes** scans en magasin ou tes photos d'étiquettes, je ne peux pas les faire d'ici. L'outil est prêt : Moi → Ma cuisine et mes courses → 🏷 « Vérifier mes produits » (0/115 vérifiés pour l'instant).
- **N3-17** (découper `app.js`, 640 Ko, en modules) : gros risque de régression sans étape de construction, sur une version qui corrige déjà beaucoup de comportements. Je le propose dans une version dédiée **sans aucun changement de fonction**, testée écran par écran, avec le dédoublonnage du CSS (N5-02).

### À savoir
- **Changements visibles** :
  - Courses s'ouvre en **liste simple** (« Détaillée » pour l'ancienne vue) ;
  - la carte « prochain repas » est d'un orange plus profond ;
  - la pause maintien vise 2 100 / 2 200 / 2 400 kcal selon le jour tant que le coach n'est pas calibré, puis ta dépense mesurée ;
  - le produit « Noix de Grenoble 1 kg » est remplacé par les **cerneaux 125 g** (le 1 kg n'existe plus en ligne).
- **Données** : tout est repris automatiquement depuis la V5.1, rien n'est effacé. La nouvelle règle « journée complète » s'applique à partir du jour de la mise à jour.
- Le script Scriptable n'a pas changé depuis la V4.2. **Aucune fonction retirée.**


**V5.1** (corrections de l'audit de la V5.0) :
- **Coach fiable** : poids tendance à lissage double (il suit la pente d'une sèche sans prendre de retard) ; une pesée n'est « aberrante » que si elle s'écarte de plus de 2,5 % de la médiane de tes 5 dernières pesées, et 2 écarts de suite dans le même sens sont pris comme un vrai changement (fini la tendance bloquée 1,5 kg trop haut après la perte d'eau du début). Dépense mesurée sur toutes les pesées de la période (méthode robuste aux repas salés). Aucun ajustement tant que la marge dépasse ± 200 kcal (au moins 14 journées complètes), et le texte le dit. Quand c'est ton plancher qui bloque, le bilan le dit au lieu d'afficher « dans le rythme », avec 3 leviers en 1 toucher (+2 000 pas, rythme plus lent, pause maintien).
- **Tests automatiques du coach** : `node tests/coach.test.js` rejoue 10 semaines simulées (eau, repas salés, oublis, perte d'eau du début, plancher, vitesse max, créatine) : 193 vérifications.
- **Une seule vérité** : la cible du jour est écrite pareil partout (« 1 750 kcal, dont 990 planifiés » le vendredi), une seule dépense (celle du coach), le déficit du jour n'apparaît qu'après 19 h 30 et sans couleur de « victoire », la bannière « Reporter » n'apparaît qu'après l'heure d'un repas manqué.
- **Aujourd'hui allégé** : 6 blocs par défaut (reste du jour avec ta tendance de poids, prochain repas avec UN gros bouton « Mangé ✓ » et le lien « J'ai mangé autre chose », eau, ma journée repliée, pas, bilan du soir après 19 h 30). Les autres blocs restent disponibles dans « Personnaliser cet écran ». « Mangé ✓ » remplace « + Logger » partout (toucher la puce « ✓ » ensuite pour noter ★, %, mémo, photo).
- **Premier lancement** : l'assistant (5 écrans essentiels) s'ouvre tout seul ; si ton profil n'a jamais été vérifié, une carte te le propose sur Aujourd'hui.
- **Moi en 5 pages** : Mon profil et mes objectifs · Ma cuisine et mes courses · Rappels et widgets · Données et sauvegarde · À propos.
- **Précision** : 🏷 « Vérifier mes produits » (Moi → Ma cuisine et mes courses) : scanne ou recopie l'étiquette (ou lecture IA) de tes 115 produits Delhaize → badge Étiquette, avec sucres, saturés, fibres et sel. Après un scan Open Food Facts, « Ces valeurs sont celles de mon emballage » passe le produit en Étiquette. Plus de fausse alerte de calories sur les épices et vinaigres. Sucres, fibres et sel affichés dans la fiche aliment et le journal (« non mesuré » quand la source ne les donne pas, jamais 0).
- **Courses** : vue magasin épurée (case, nom, quantité ; le reste en appui long). « Delhaize » n'est plus répété devant chaque produit. Le titre d'un repas suit l'ingrédient réellement choisi (skyr au lieu de fromage blanc…).
- **Recettes** : 2 nouveaux déjeuners salés (tartines + œufs brouillés, croque-œuf), une 2e collation (skyr + framboises) en rotation, ta propre photo du résultat sur chaque recette (fiche, carte, fin du mode cuisine), filtres « Avec ce que j'ai » et « 1 casserole », ustensiles en icônes.
- **Divers** : zoom de nouveau autorisé (les champs restent à 16 px, donc pas de zoom automatique), noms lus par VoiceOver sur les boutons-icônes, sauvegarde de la semaine en 1 toucher sur Aujourd'hui, exemple grisé du graphique quand il n'y a pas encore de pesée, champ de clé IA lisible en mode sombre, bouton « ＋ » avec 4 repas sur toute la largeur.
Le script Scriptable n'a pas changé depuis la V4.2. Aucune fonction retirée, données V5.0 reprises automatiquement.


**V5.0** (le cahier des charges « app de sèche ultime » intégré dans l'app) :
- **Navigation** : Aujourd'hui · Journal · **＋** · Plan (Repas, Recettes, Courses, Sport) · Progrès · Moi. L'ancienne disposition à 5 onglets reste disponible dans **Moi → Disposition → Classique**.
- **＋ (enregistrer en moins de 5 s)** : repas prévu en 1 tap (« ✓ Mangé comme prévu »), récents et favoris selon le moment de la journée, recherche qui tolère les fautes (« pouelt » → poulet), code-barres, **texte ou voix** (« 200 g de poulet, 80 g de riz cru, une cuillère à soupe d'huile »), étiquette recopiée (ou lue par l'IA avec ta clé), photo du plat, recette maison pesée cuite, **ajout rapide avec fourchette resto** (650–850 → milieu + incertitude), copier hier, « À table », hors-plan. Cru / cuit, unités naturelles avec conversion affichée, rappel d'huile, **panier** avant de valider, **annulation 5 s**.
- **Chaque chiffre a sa source** : badges Labo / Étiquette / Communauté / Perso / Estimé, contrôle kcal ↔ macros (4P + 4G + 9L), densité en protéines, coût de 100 g de protéines. Les micronutriments sont affichés « non mesurés » (jamais 0).
- **Aujourd'hui en blocs** : type de journée, reste du jour (anneaux P/G/L, restant ↔ consommé), prochain repas, poids tendance + courbe 30 j, dépense ± marge, objectif et date d'arrivée, constance x/7 (pas de série qui retombe à 0), hydratation selon ton poids, activité, bilan hebdo, courses, ressenti, ma journée. **Appui long** sur un bloc : épingler, monter, descendre, masquer. Option « masquer les chiffres de poids ». Jamais de rouge quand tu dépasses : la semaine compte, pas le jour, et jamais de rattrapage.
- **Journal** : jours précédents, repas par moment, glisser à gauche = supprimer (annulable, corbeille 30 jours), à droite = dupliquer, **appui long = quantité au curseur avec vibration tous les 5 g**, déplacer entre repas, copier la journée d'hier, « je n'ai pas tout noté » (jour exclu des calculs).
- **Coach adaptatif** : poids tendance (pesées aberrantes amorties), dépense mesurée = apports − variation de la tendance × 7 700 ÷ jours, avec marge ; 2–3 semaines de calibrage en partant d'une formule ; **bilan hebdo expliqué** (accepter / modifier / refuser, historique) : ajustements sur les glucides uniquement, protéines fixes, plancher de calories réglable, vitesse max 1 %/sem., pause diète proposée, faux plateaux (créatine, sel, nouveau sport…), sortie de sèche progressive. Le plan, les portions et la liste de courses suivent.
- **Progrès** : poids 7 j / 30 j / 3 mois / depuis le début avec lecture au doigt, deuxième graphique aligné (calories, sommeil & faim, pas) sans double axe, projection avec fourchette ; **mensurations** toutes les 2 semaines avec schéma, **% MG Navy** (toujours « estimation »), **photos** face / profil / dos avec silhouette fantôme et comparaison avant / après, **force** (1RM estimé), **ressenti** 1–5 (énergie, faim, sommeil, digestion, humeur) et observations personnelles après 4 semaines, **résumé de phase** exportable en image. Verrou Face ID possible.
- **Recettes** : bibliothèque filtrable (temps, protéines, kcal, budget, mon frigo, batch), coût par portion et pour 30 g de protéines, ustensiles, conservation. **Mode cuisine débutant** : une étape par écran, écran allumé, minuteurs, préchauffage des taques électriques, alternative sans couvercle, commande vocale « suivant / précédent / minuteur », **« Ça a raté ? »**, « Mangé » à la fin. Contraste élevé ◐. **Créer une recette en pesant la casserole** (ou en collant la liste d'ingrédients d'un site).
- **Plan** : verrouiller un souper, en proposer un autre au hasard (variété et fraîcheur respectées), « Autre combinaison » garde les soupers verrouillés, privilégier une recette dans les prochains plannings.
- **Courses** : articles cochés en bas de leur rayon, compteur du panier en magasin, budget de la semaine, articles libres, partager la liste, comparateur du prix des protéines, **dates de péremption en 1 toucher** dans le Stock et « avancer ce repas à ce soir » quand un frais va périmer.
- **Moi** : assistant de démarrage (10 écrans, chacun peut être passé : objectif, profil, activité, rythme 0,25–1 %/sem. avec date et kcal en direct, types de journées, règles alimentaires et exclusions, cuisine, budget, horaires, calibrage, résumé), mode pause (vacances, maladie, examens), week-end souple / léger / sans suivi, résumé du soir, rappels sobres (3 par jour max, fenêtre de silence, plus d'eau 2 h avant le coucher), **export CSV** (journal, pesées, mensurations), **import MyFitnessPal / Cronometer / MacroFactor / Yazio** (CSV), page « Tes données », option pour exclure les photos de progrès des sauvegardes.
- **Liens rapides pour Raccourcis iOS** : `?q=eau250` (+1 verre), `?q=prevu` (prochain repas mangé comme prévu), `?q=plus` (ouvrir ＋). Moi → ＋ → « Balance, Siri… » pour copier les liens.
- **Ce qu'une web app ne peut pas faire sur iPhone** : lire Apple Santé directement, se connecter à une balance Bluetooth, afficher un widget natif / Live Activity / Apple Watch / Siri. Le widget Scriptable et les liens rapides restent la meilleure alternative.
Le script Scriptable n'a pas changé depuis la V4.2. Aucune fonction retirée, données V4.5 reprises automatiquement (y compris les repas loggés des semaines passées, qui servent au calcul de la dépense).


**V4.5** (mise à jour urgente) :
- **Décalage unique de +1 jour** (appliqué automatiquement une seule fois, au premier lancement, sur la semaine du 29 nov.) : lundi 30 nov. ne garde que la *Salade tiède pommes de terre, sardines & haricots verts* (validée dans le journal) ; tous les autres repas non pris du lundi passent au mardi 1er déc. et toute la suite glisse d'un jour (déjeuners compris). Les dates d'achat des produits frais (poisson / viande / laitiers frais) sont décalées d'un jour. Si tu avais déjà reporté des repas cette semaine, le décalage ne s'applique pas (pas de double décalage).
- **« ⏭ Reporter les repas non pris à demain (+1 jour) »** : gros bouton en haut du planning du jour (onglets Aujourd'hui et Repas) et dans le menu appui long d'un repas. Les repas non pris passent au lendemain, toute la suite glisse d'un jour (souper, dîner du midi et déjeuner du matin) ; un souper « placard » est avancé ou absorbé pour que les courses du lundi / jeudi ne bougent pas. Les repas déjà mangés restent dans l'historique du jour avec leurs calories figées.
- **Jamais de faux restes** : un repas n'est compté comme cuisiné ou mangé que si tu l'as loggé toi-même ; la recette est toujours complète, de zéro (le « 5 min de réchauffage » n'existe que si tu as loggé « cuisiné en double »).
Le script Scriptable n'a pas changé depuis la V4.2. Aucune fonction retirée, données V4.4 reprises automatiquement.


**V4.4** (retours terrain au kot) :
- **＋ Logger façon Letterboxd** (remplace la simple coche) : préparation (*cuisiné à l'instant*, *cuisiné en double ×2* qui crée un vrai reste au frigo pour le repas suivant, *réchauffé depuis le frigo* seulement si un reste existe), quantité mangée (100 / 75 / 50 % / autre, macros du jour ajustées), heure, note ★ sur 5, ❤️ favori, mémo cuisine, photo. Valider déduit les ingrédients du stock (fin des alertes de péremption sur ces produits) et remplit le **📖 Journal des repas**. « Annuler ce log » remet tout en place.
- **Plus jamais de faux restes** : rien n'est marqué cuisiné ou mangé sans ton log. Le dîner de midi se cuisine de zéro (étapes complètes, 1 portion) ; « 🔥 5 min de réchauffage » n'apparaît que si tu as loggé « cuisiné en double ». Bouton « 🍳 Cuisiner en double (×2) ? » sur le souper pour afficher la recette en 2 portions.
- **⏭ Reporter les repas non loggés à demain** (Aujourd'hui, Repas, appui long sur un repas) : les soupers suivants glissent d'un jour ; un souper « placard » (ou, à défaut, celui qui contient le moins de frais) sort de la semaine, donc les courses lundi / jeudi ne bougent pas. Les repas reportés ne comptent ni dans le compteur ni dans les courses ni dans les alertes de péremption.
- **🧺 Mise en place** en haut de chaque recette (cochable) : ingrédients pesés et leur état (« 295 g pommes de terre épluchées, en dés de 1,5 cm »…) + ustensiles à sortir et laver, adaptés au kot (2 taques électriques, bouilloire, **aucun couvercle** → grande assiette plate).
- **Cuissons kot** : eau chauffée à la bouilloire pendant la découpe, taques préchauffées 2–3 min ; pommes de terre d'abord, piquées au couteau après 12–15 min, légumes surgelés seulement pour les 5 dernières minutes ; sardines et maquereau : jamais de sel dans l'eau, servis froids / à température ambiante à côté avec citron et poivre, légumes assaisonnés à part. Les assaisonnements rappellent toujours leurs ingrédients entre parenthèses.
- **Illustrations d'exercices importées** en 4:3, jamais rognées.
- **Plein écran** : la page est maintenant toujours rechargée depuis le réseau (le cache ne sert qu'hors ligne), `100dvh` partout, fonds `#FAF7F2` / `#0E0E0E` sur `html` et `body`.
Le script Scriptable n'a pas changé depuis la V4.2. Aucune fonction retirée, données V4.3 reprises automatiquement.


**V4.3** (après test sur iPhone 15) :
- **Vrai plein écran sous la Dynamic Island** : `viewport-fit=cover` + `maximum-scale=1, user-scalable=no`, barre d'état `black-translucent`, fond `#FAF7F2` (clair) / `#0E0E0E` (sombre) appliqué à `html` ET `body`, aucun `overflow: hidden`, en-têtes décalés de `env(safe-area-inset-top)`. Plus de voile fixe en haut : un léger dégradé n'apparaît que quand le contenu défile sous la Dynamic Island. **iOS mémorise le style de la barre à l'ajout de l'icône** : après mise à jour, fais une sauvegarde 💾, supprime l'icône et ré-ajoute-la depuis Safari (note dans Réglages).
- **Courses sans saut de page** : la position de défilement est conservée à chaque coche / décoche / action ; le bloc « Déjà en stock » reste ouvert. **« 📦 J'en ai »** sur chaque article = rangé dans Déjà en stock en 1 toucher (frais compris, pour la semaine), **« ↩ À acheter »** pour le remettre, avec un flash vert sur la ligne. « Magasin ON » expliqué : grandes cases, tri par allée, bouton « Rupture ? », écran toujours allumé.
- **Rupture en rayon** : pour chaque aliment, 2 à 3 remplaçants prêts (ex. colin → cabillaud, pangasius ou crevettes surgelés ; sardines → maquereau ou thon), avec grammage recalculé (mêmes protéines, ou glucides pour un féculent), écart de kcal, prix, lien Delhaize et note de cuisson. En le choisissant, **seule cette ligne de la liste change** (les autres articles et leurs coches restent identiques) et **seules les étapes de cet aliment sont réécrites** dans la recette (nom, préparation, temps de cuisson, contrôle de cuisson), marquées « adapté au remplaçant ». « Revenir à … » annule.
- **Appui long (~450 ms) + vibration** : sur un article de courses (remplaçant prêt, Stock ↔ À acheter, lundi ↔ jeudi, fiche nutrition, lien Delhaize), un repas (changer le plat avec contrôle de péremption, détail & temps de prépa, marquer mangé), un exercice (exécution & muscles, importer ton illustration, variante) et un aliment scanné ou hors-plan (ajouter au compteur du jour, fiche complète). Vibration via l'interrupteur iOS (`<input type="checkbox" switch>`, iOS 17.4+ / Safari 18) et `navigator.vibrate` en secours.
Le script Scriptable n'a pas changé depuis la V4.2. Aucune fonction retirée, données V4.2 reprises automatiquement.


**V4.2** :
- **Plein écran iPhone** : barre d'état translucide (`black-translucent` + `viewport-fit=cover`), contenu sous l'encoche / Dynamic Island avec les marges `safe-area`, plus de bande noire. Un léger voile garde l'heure lisible en thème clair.
- **Carte OpenStreetMap réparée** : fond officiel `tile.openstreetmap.org` (sans clé API, attribution « © OpenStreetMap contributors »), mode sombre par inversion des couleurs. L'ancien cache de tuiles (tuiles grises « API key required ») est supprimé automatiquement ; une tuile en erreur n'est plus jamais mise en cache.
- **Fenêtre de navigation refaite** : 3 zones qui ne se chevauchent jamais — barre du haut avec gros bouton « ✕ Quitter » (ou « ■ Terminer » pendant un enregistrement, ⌄ pour réduire), la carte, puis le panneau durée / distance / allure / D+.
- **Coches des courses sauvegardées à chaque clic** : écriture immédiate + copie miroir dans IndexedDB (reprise automatique si iOS a perdu la dernière écriture), copie de secours si les données sont illisibles au démarrage (bannière « Restaurer » dans Réglages).
- **Courses à pied** (Courses → Semaine) : 1. À acheter maintenant (quantité exacte, poids par article, poids de l'Eastpak et du cabas), 2. Déjà en stock (repliable), 3. Liste du mois. Priorité **Urgent / Réserve**. Option **« Diviser en 2 courses »** : course 1 le lundi (sec, conserves, surgelés + frais lundi–mercredi), course 2 le jeudi (frais jeudi–vendredi + complément), équilibrage du poids, bouton « → jeudi / → lundi » par article, taille des sacs réglable (⚙︎).
- **📲 Envoyer vers l'app Delhaize** : un article à la fois en grand avec son lien direct ; tu l'ajoutes dans l'app Delhaize, tu reviens, l'article suivant s'affiche tout seul.
- **Rythme kot** : souper du dimanche et déjeuner du lundi faits avec le placard (sardines / colin surgelé, porridge au lait UHT), durée de conservation réaliste par aliment, frais en début de semaine. **Alerte anti-gaspillage** si tu changes ou sautes un repas alors qu'un aliment périme (« mange-le ce soir ou congèle-le »). Bouton « ⇄ Changer de plat » et « 🍽 Je mange autre chose / ailleurs » sur chaque repas.
- **🍣 Hors-plan** (Extra → Décrire en texte libre) : « 8 California thon avocat et 8 California poulet concombre », « 1 assiette de pâtes bolognaise avec un peu de gruyère »… → kcal / P / G / L calculés (≈ 150 aliments : sushis, makis, rolls, plats belges, fast-food, snacks, boissons, sauces, desserts), réglage ± par élément, alerte amande / champignons / lactose, déduit de ta journée (ou remplace un repas du plan).
- **🍽 Que choisir à table** : coche ce qu'il y a sur la table → assiette idéale avec quantités selon ton budget restant, à privilégier / à limiter / à éviter.
- **📸 Analyse photo** : avec une clé Gemini (offre gratuite) ou Claude (payante) dans Réglages → analyse directe ; sans clé → « Copier la demande » (avec tes macros restantes), colle-la dans ton assistant IA avec la photo, puis « Coller la réponse ». La clé reste sur l'iPhone et n'est jamais exportée.
- **👟 Pas sans fenêtre surgissante** : petit indicateur de synchro sur la carte Pas (toucher = synchroniser). Option **Synchro automatique** (Réglages) : le script Scriptable dépose tes lignes de pas sur un canal ntfy.sh secret et l'app les relit seule à l'ouverture. Après activation, touche « Envoyer vers Scriptable » une fois.
- **Illustrations d'exercices** : nouvelles silhouettes stylisées crème / orange / noir (muscles qui travaillent en orange, position de départ en fantôme, flèches de mouvement) + « Mettre ma propre image / GIF » sur chaque fiche.
Recopie le nouveau script dans Scriptable (🔔 → Copier le script). Aucune fonction retirée, données V4.1 reprises automatiquement.


**V4.1** :
- **Repas à la belge partout** (app, widget, notifications, calendrier) : déjeuner (matin), dîner (midi), collation, souper (soir).
- **Préparation à l'avance** : chaque recette a un temps de préparation + cuisson ; avec ta marge (Réglages → Préparation des repas, +5 min par défaut, 0 à 15), l'app affiche « Commencer à 18h55 (35 min avec marge) pour manger à 19h30 ». Bouton « Lancer la prépa » = compte à rebours global avec l'heure de fin en direct. Les rappels du dîner et du souper sonnent au début de la préparation, avec le nom du plat de la semaine (renvoie vers l'iPhone chaque dimanche).
- **Carte corrigée** : Leaflet 1.9.4 (chargé depuis jsDelivr, vérifié par empreinte SRI, mis en cache), fonds OpenStreetMap / CARTO clair et sombre ; carte simplifiée de secours si Leaflet ne peut pas charger.
- **Boucles de marche** (Sport → Activité) : distance + direction, 2 à 3 boucles calculées par le serveur piéton OSRM de FOSSGIS (routing.openstreetmap.de), altitudes Open-Meteo, D+ / D−, profil, durée à 6–6,5 km/h, calories nettes et brutes ; suivre en direct ou exporter en .gpx.
- **Pas** : kcal brûlées (nettes) sur l'app et le widget, historique 7 / 30 jours (moyenne, km, kcal, objectifs atteints), import de tout l'historique depuis Scriptable, raccourci mis à jour (action Scriptable « Exécuter le script », ligne d'hier, automatisations toutes les 2 h + 23:55).
Recopie le nouveau script dans Scriptable (🔔 → Copier le script) et mets à jour le raccourci (guide : ⚙︎ sur la carte Pas).


**V4.0** :
- **👟 Pas en direct** : pont Apple Santé via un raccourci iOS « Ma sèche – Pas » (guide dans l'app : ⚙︎ sur la carte Pas), objectif par type de jour, rythme idéal à l'instant T (avance / retard), proposition « Grosse marche » au-delà de 16 000 pas un jour de repos. Saisie manuelle en secours.
- **🗺 Sport → Activité** : carte (OpenStreetMap / CARTO, clair et sombre, zones vues gardées hors ligne), enregistrement GPS écran allumé, import / export **.gpx**, profil d'altitude, temps au km, calories estimées, historique, statistiques et carte de tous les trajets.
- **▦ Scanner intelligent** : tout article scanné va dans « Mes aliments » (Open Food Facts ou saisie manuelle), analyse complète (Nutri-Score, NOVA, additifs avec niveau de risque indicatif, sucres, sel…), « Je le mange / bois maintenant » avec impact sur la journée, intégration aux recettes (remplacement avec grammage recalculé, ajout à un repas, liste de courses), produits récents en 1 toucher.
- **📊 Bilan du jour** sur l'accueil : calories, protéines, pas, eau, dépense et déficit estimés.
- **Widget Scriptable** : pas + avance / retard (widget moyen et petit), option écran verrouillé avec le paramètre `pas`. Recopie le nouveau script dans Scriptable (🔔 → Copier le script).
Aucune fonction retirée, données V3.3 reprises automatiquement. Les trajets sont inclus dans la sauvegarde 💾.


**V3.3** :
- **Contraintes alimentaires appliquées partout** (repas, courses, catalogue, remplacements automatiques) : fromage blanc / skyr / lait **sans lactose**, zéro amande, zéro champignon, plus de couscous classique, quinoa, Ebly ni boulgour. Le **couscous perlé** entre dans la rotation (2 dîners max par semaine) ; le riz reste limité à 1 dîner + son reste.
- **Scanner** : alerte **rouge** si amande, fruits à coque non précisés (traces comprises) ou champignon ; alerte **orange** si le produit contient du lait / lactose ; badge vert « Sans lactose ».
- **Nouveau design** : fond crème, titres noir + orange, ticket orange « prochain repas » avec compte à rebours, carte stats noire à anneau citron vert, cartes jours, puces à compteur, barre d'onglets flottante.
- **Liens Delhaize revérifiés un par un le 30/11/2026** : lien direct quand la page produit s'ouvre, sinon lien de recherche exacte (`delhaize.be/fr/search?q=…`), indiqué sur la fiche.
- **Bouton « Voir sur Marmiton »** sur chaque recette (lien de recherche Marmiton).
- **🔔 Rappels & widgets iPhone** : 4 préréglages en 1 toucher, tout est modifiable, notifications natives et widgets via l'app gratuite **Scriptable** (dossier `scriptable/`), calendrier `.ics` en secours. Guide d'installation dans l'app (cloche sur l'accueil).
Aucune fonction retirée, données conservées et migrées automatiquement.

**V3.2** : onglet Courses → « Mois » (tous les achats des 4 prochaines semaines : stock sec/conserves/surgelés à acheter une fois, frais semaine par semaine), lien direct delhaize.be sur chaque article (bouton « Delhaize ↗ » dans les listes, « Voir sur Delhaize.be » dans la fiche, champ pour coller ton propre lien), dîners en cycle de 4 semaines (les 11 recettes), recettes réécrites pas à pas pour grand débutant (mise en place, taque 1/2, niveau de feu chiffré selon tes taques — Réglages → Mes taques, minuteurs, repères de cuisson, partage et réchauffage du lendemain sur la taque). Aucune fonction retirée, données conservées.

**V3.1** : interface allégée (moins d'infos affichées d'un coup : le détail s'ouvre d'un geste ou se déplie) et nouvelles illustrations réalistes : planche anatomique détaillée face/dos avec muscles principaux et secondaires, personnage dessiné en volume au trait pour chaque position (départ puis arrivée, à faire glisser). Aucune fonction retirée, données conservées.

**V3.0 (version finale)** : scanner réécrit (EAN-13 et EAN-8, plus rapide, résiste aux reflets et aux emballages courbes, lampe et zoom si l'iPhone les propose, bip et cadre vert à la lecture) ; suivi du jour en 10 secondes (poids à jeun, énergie, sommeil, digestion) ; courbe de poids avec moyenne sur 7 jours, rythme hebdomadaire et ajustements automatiques (Phase 2, 2e marche, +100 kcal, pause maintien, sortie de sèche) ; fiches exercices illustrées (muscles face/dos, mouvement, placement, focus rib flare et pectus, vidéo) ; échauffement guidé ; produits ★ recommandés ; semaine sport optimale par défaut ; stock réel déduit à chaque repas coché ; échange de dîner en 1 geste ; « Finir mes restes » ; extras hors plan ; repères du week-end souple ; compteur de panier en magasin. Rien n'a été retiré et tes données V2.0 sont reprises automatiquement.

App web installable sur iPhone (PWA). Elle couvre le plan de repas, la liste de courses Delhaize (mode magasin et ruptures), le catalogue et la sauvegarde.

## Mise en ligne sur GitHub Pages (une seule fois, environ 10 minutes, depuis un ordinateur)

1. Sur github.com : **New repository**, nommé `ma-seche`, en **Public** (GitHub Pages gratuit l'exige), sans README.
2. Sur la page du dépôt vide : **uploading an existing file**. Glisse **le contenu** du dossier (`index.html`, `styles.css`, `sw.js`, `manifest.webmanifest`, et les dossiers `js/`, `icons/`, `assets/` et `scriptable/`), puis **Commit changes**.
3. **Settings → Pages → Build and deployment** : Source = *Deploy from a branch*, Branch = `main` / `(root)`, puis **Save**.
4. Après 1 à 2 minutes, l'app est en ligne à l'adresse `https://TON-PSEUDO.github.io/ma-seche/`.
5. Sur l'iPhone, ouvre cette adresse dans **Safari**, puis **Partager → Sur l'écran d'accueil**.

Tes données ne sont **pas** dans le dépôt : elles restent sur ton iPhone. Le dépôt public ne contient que le code.

## Mettre à jour l'app (ex. passer à la V5.1)

Dans le dépôt : Add file → Upload files, glisse TOUS les fichiers et dossiers du nouveau zip (en particulier les nouveaux `js/coach.js` et `js/foods5.js`, ainsi que `js/foodsdb.js`, `js/activity.js` et le dossier `scriptable/`), accepte de remplacer les fichiers existants, puis Commit. Ferme complètement l'app sur l'iPhone puis rouvre-la deux fois : la nouvelle version s'installe au 1er lancement et s'active au 2e. L'iPhone récupère la nouvelle version à l'ouverture suivante. Tes données sont conservées. Dans Moi (ex-Réglages), la version affichée doit être **V5.1** ; au premier lancement, une bannière « Mise à jour V5.1 installée » s'affiche.

## Sauvegarde

Bouton 💾 en haut de chaque écran, ou Réglages → **Exporter une sauvegarde** (tes photos sont incluses) → « Enregistrer dans Fichiers » (iCloud Drive). Pour restaurer : **Importer une sauvegarde**. Un rappel s'affiche si la dernière sauvegarde a plus de 7 jours.

## Widgets et rappels iPhone (V3.3, une seule fois, 2 minutes)

1. App Store : installe **Scriptable** (gratuit).
2. Dans Ma sèche : 🔔 (accueil) → « Installer en 2 minutes » → **Copier le script**.
3. Scriptable → **＋** → colle → renomme le script exactement **Ma seche** (sans accent).
4. Ma sèche → 🔔 → **Envoyer vers l'iPhone** → autorise les notifications dans Scriptable.
5. Écran d'accueil : appui long → Modifier → Ajouter un widget → Scriptable (petit ou moyen) → touche le widget → Script : **Ma seche**.

Après un changement de rappels ou une nouvelle semaine : 🔔 → Envoyer vers l'iPhone. Pour mettre à jour eau et calories sur le widget : ↻ Widget sur l'accueil.
