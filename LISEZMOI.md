# Ma sèche — V5.5

**V5.5** (doc d'audit à jour : onglet « À corriger (V5.5) », fait dans l'ordre demandé : S-01 → N5-02, S-02, UX → SP → V54 → M → C, R, N3-11, N4-10, N3-17). Tes données V5.4 sont reprises automatiquement (journal, pesées, photos, trajets, réglages, goûts, plats, semaine validée). **Ta semaine en cours ne change pas.** Rien n'a été retiré : toutes les fonctions de la V5.4 sont toujours là.

### À tester sur ton iPhone (glissement, 9 tests)
Mon simulateur, c'est Chrome : il ne reproduit pas Safari sur ce point. Le glissement n'est donc validé qu'après ces 9 tests sur ton iPhone. Si un test rate : **Moi → À propos → « Tester les gestes »**, refais le geste dans la zone grise et envoie-moi une capture.

1. Sur Aujourd'hui, glisser vers la gauche ouvre Journal ; vers la droite, rien (début de la suite), la page résiste et revient.
2. Glisser un peu en diagonale marche quand même.
3. Faire défiler une longue page de haut en bas ne change jamais de page.
4. Dans Plan, glisser passe de Repas à Recettes, Courses, Sport, puis Progrès.
5. Une ligne du journal se supprime toujours en glissant dessus, sans changer de page.
6. Les cartes d'exercices et les puces défilent toujours sur le côté.
7. Un menu ouvert : glisser dedans ne change rien derrière.
8. Le zoom à deux doigts marche toujours.
9. Avec « Réduire les animations » activé dans l'iPhone, la page change sans animation.

### Tests lancés avant livraison (tous relancés après la dernière modification)
**Tests du moteur (Node)** — tous réussis :
- `parse.test.js` **166** · `coach.test.js` **367** · `sport.test.js` **16** (inchangés).
- `rotation.test.js` **3 743** (3 567 en V5.4) : 47 soupers, 17 express, riz et couscous perlé ≤ 1 souper + reste par semaine.
- `preferences.test.js` **3 716** · `semaine.test.js` **18 885** (5 444 en V5.4 : remplaçants « avertissement orange » de V54-02 vérifiés un par un, semaines de référence figées).
- `lipides55.test.js` (nouveau) **1 448** : 30 semaines, **aucun repas au-dessus de 20,0 g de lipides, aucune journée au-dessus de 50,2 g** (plafond 51 g) ; protéines au pire 1,5 g sous la cible, calories à 119 kcal au plus de la cible ; 21 compléments maigres ajoutés.
- `sport55.test.js` (nouveau) **51** : aucun exercice à haltères au kot, aucun relevé de jambes au sol ni hollow jambes tendues, montée et descente de niveau, sac à dos, séries par muscle, rattrapage, version 20 min, suggestion d'achat.
- `marche55.test.js` (nouveau) **35** : les 5 tests de l'onglet Marche (3 points aberrants retirés, distance juste à 2 % près ; arrêt de 30 s → pause auto ; médaille une seule fois ; aucun point dans la zone privée à l'export GPX ; boucle de 45 min = allure × 45 min à 10 % près), plus annonces, tronçons, objectifs.
- Étapes des recettes sur 40 semaines : **0 problème** (aucune quantité manquante, aucun « couvercle »), 46 soupers sur 47 tirés au moins une fois (V5.4 : 40 sur 42).

**Tests navigateur (iPhone simulé, Chrome ; ces scripts tournent dans mon environnement de test, ils ne sont pas dans le zip)** :
- Glissement V5.5 (`swipe55`) : **14 / 14** (événements tactiles comme sur iPhone, `preventDefault` appelé, suite de pages, bords, menus, journal, « Réduire les animations », écran « Tester les gestes »).
- V5.5 (`ui_v55`) : **62 / 62** (sport, marche, compose, micronutriments, bilan du dimanche, copier un repas, recettes d'hiver).
- **Détecteur de débordement** (`overflow55`, test automatique) : **0 dépassement** sur 40 écrans × 3 largeurs (320, 375 et 393 px) × 2 réglages (normal ; police large et texte à 135 %), soit 240 contrôles. Je l'ai aussi vérifié à l'envers : en forçant un nom de produit à ne pas passer à la ligne, il trouve bien le dépassement.
- Versions précédentes : V5.4 **60 / 60**, V5.3 **37 / 37** (ses tests de glissement réécrits pour la suite de pages V5.5), et les tests des V4.4, V4.5, V5.0, V5.1 et V5.2 ainsi que le « premier lancement » repassent sans erreur JavaScript.
- Feuille de styles fusionnée : **styles calculés identiques**, élément par élément, sur 27 écrans en clair et en sombre.
- Seules erreurs de console : la carte de la marche et un fichier d'icône, que le bac à sable de test empêche de télécharger (déjà là en V5.4, sans rapport).

### Captures avant / après
Dans le dossier `captures/avant-apres/` du zip, 13 images (à gauche la V5.4, à droite la V5.5, même journée, iPhone 15) : Aujourd'hui, Journal, Repas, Recettes, Courses, Sport, Progrès, Moi, Mes goûts, Mes plats, fiche recette, Ma semaine, Marche. Les captures seules sont dans `captures/avant/` et `captures/apres/`.

### 1. S-01 — Glisser d'un menu à l'autre (le correctif iPhone)
- Le glissement écoute maintenant **le doigt avec les événements tactiles** (`touchstart`, `touchmove`, `touchend`) et appelle `preventDefault()` dès que le geste est clairement horizontal : Safari ne peut plus l'annuler. Le code est celui de l'onglet « Glissement iPhone & mise en page ».
- **Une seule suite de pages**, dans l'ordre de la barre du bas : Aujourd'hui → Journal → Repas → Recettes → Courses → Sport → Progrès → Moi. Gauche = page suivante, droite = page précédente. Au bout de la suite, la page résiste un peu puis revient.
- **La page suit le doigt** et le nom de la page suivante apparaît sur le côté ; on lâche après 28 % de la largeur ou d'un coup sec. Avec « Réduire les animations », la page change sans animation.
- **Le jour ne change plus par glissement** dans Repas : touche un jour dans la bande des jours, ou les flèches ‹ › autour de la date.
- Pas de glissement dans les zones qui ont leur propre geste (lignes du journal, cartes et puces qui défilent, bande des jours, graphiques, carte de marche, champs), ni avec un menu ou un plein écran ouvert, ni à moins de 20 px du bord (retour de Safari). Le zoom à deux doigts reste possible.
- **Lignes du journal** : même correction (événements tactiles), la ligne se supprime en glissant, « Annuler » la remet.
- La **barre grise des menus** (tirer vers le bas pour fermer) passe aussi aux événements tactiles, et sa zone à toucher grandit (37 px de haut au lieu de 29).
- **Nouvel écran Moi → À propos → « Tester les gestes »** : il affiche en direct ce que l'app reçoit (début, déplacements, distance en px, annulation, `preventDefault`) et le résultat du geste.

### 2. N5-02, S-02 et UX-01 à UX-11 — Mise en page
- **N5-02** : les règles CSS redéfinies plusieurs fois sont fusionnées : **102 doublons en V5.4 → 27**, et ces 27 doivent rester à leur place pour ne rien changer à l'affichage (vérifié : styles identiques).
- **6 tailles de texte seulement** (13, 15, 17, 20, 28, 34 : celles d'iOS), en variables `--t-13` … `--t-34`, en rem : elles suivent la taille du texte de ton iPhone. Avant : 29 tailles différentes.
- **Une seule police** (celle de l'iPhone), **graisses 400 et 600** seulement.
- **Les 12 règles** de l'onglet, écrites une fois en fin de feuille : rien ne dépasse (le nom passe à la ligne, prix et quantités ne se coupent pas), pas de largeur fixe pour un bloc de texte (grilles `minmax(96px, 1fr)`), zones à toucher de 44 × 44 px et 8 px entre deux boutons, grille d'espacement 4 / 8 / 12 / 16 / 24 / 32 (marges 16 px, 12 px entre les cartes), une ligne grise par carte avec un gris plus foncé, chiffres à largeur fixe, icônes dessinées de même taille et même épaisseur.
- **UX-01** ingrédients alignés (nom à gauche, quantité à droite) · **UX-02** nom simple dans les repas (« Cannelle », « Skyr »), marque et meilleur choix seulement dans Courses · **UX-03** tuiles en grille, « Ma journée » sur une ligne · **UX-04** « Pas » en titre, « objectif 10 000 » dessous · **UX-05** une ligne grise par carte, les explications dans un ⓘ · **UX-06** Recettes en liste compacte (photo, nom, « 20 min · 472 kcal · 40 g prot »), les boutons dans la fiche · **UX-07** la cloche ne compte que ce qui demande une action, « 9+ » au-delà · **UX-08** rien caché sous la barre d'onglets · **UX-09** « Reporter les repas non pris à demain » seulement sur Aujourd'hui · **UX-10** icônes SVG, plus jamais de caractère spécial dans un bouton · **UX-11** l'en-tête du Sport suit le lieu (« Kot · poids du corps » / « Maison · haltères de 12 kg »).
- Le badge « prix à vérifier » de Courses devient un vrai bouton de 44 px avec une icône dessinée (il faisait 19 px de haut).

### 3. SP-01 à SP-12 — Sport au kot sans poids, haltères le week-end
- **SP-01 Deux lieux** : **Kot** (tapis, lit, table lourde, chaise, sac à dos) et **Maison** (haltères de 12 kg). L'app choisit seule (dimanche soir → vendredi midi = kot) et demande « Où es-tu ? » au début de la séance si tu veux changer. **Aucun exercice à haltères au kot**, aucun relevé de jambes au sol (le hollow devient un **dead bug**).
- **Séances A, B, C** dans l'onglet Sport : **A** (lundi, kot, 45 min), **B** (jeudi, kot, 45 min), **C** (samedi, maison avec les 12 kg, 50 min). Échauffement et retour au calme guidés.
- **SP-02 Échelles de progression** (23 échelles) : par exemple pompes mains sur le lit → au sol → lentes → pieds sur la chaise → archer → avec sac ; squat → … → fente bulgare pied sur le lit → bulgare avec sac. Tu montes quand tu dépasses le haut de la fourchette sur 2 séries (ou atteins le haut avec 3+ en réserve), tu redescends si tu restes sous le bas ; l'app l'annonce au début de la séance suivante.
- **SP-03 « Il t'en restait combien ? »** après chaque série : 0, 1, 2, 3+ (un toucher).
- **SP-04** « Dernière fois : 14, 12, 11 » et ton record sous chaque exercice, **médaille** quand tu le bats.
- **SP-05 Séries par muscle** : silhouette colorée et compteur par semaine (objectif 10 à 14) ; une série est ajoutée là où ça manque.
- **SP-06 Minuteur de repos automatique** à la validation d'une série, bip et voix à la fin, enchaînement en alternance dans les supersets.
- **SP-07** Démonstrations dessinées hors connexion (départ, milieu, fin), 3 consignes et l'erreur la plus fréquente.
- **SP-08** Sécurité des meubles : liste à cocher avant le premier rowing sous la table ou la première fente pied sur le lit, puis un ⚠ à chaque fois.
- **SP-09 Charge de kot** : le poids de ton sac rempli de bouteilles ; « ajoute une bouteille dans le sac » quand c'est trop facile, la charge est notée.
- **SP-10** Bouton « Je n'ai que 20 minutes » : garde l'essentiel. **SP-11** Séance ratée décalée au lendemain, jamais deux le même jour. **SP-12** Suggestion d'achat seulement si tout stagne 3 semaines : d'abord une barre de traction de porte et des élastiques.
- Ton ancien programme reste visible (replié) dans l'onglet Sport, avec son historique.

### 4. V54-01 à V54-04
- **V54-01 Lipides** : plafond de **20 g par repas** dans le moteur ; s'il manque des protéines, l'app complète avec une protéine maigre (skyr ou fromage blanc sans lactose, blanc de poulet) plutôt qu'avec plus de poisson gras. Tolérance par jour : **51 g au plus**. Salade de sardines **sans les 4 g d'huile**. Déjeuner du lundi (porridge) : **1 œuf au lieu de 2, plus du fromage blanc sans lactose**.
- **V54-02 Remplaçants** : quand c'est toi qui changes un plat, les règles de variété du moteur (même féculent ou même protéine deux soirs de suite, etc.) deviennent un **avertissement orange**. Seules tes vraies règles bloquent : riz, couscous perlé, 2 poissons, viande rouge, aliments décochés, placard le dimanche, frais après la course.
- **V54-03** : l'écran 🥕 s'appelle **« Mes goûts »** (Moi → Mes goûts).
- **V54-04** : boutons ✓ ⏸ ☐ à **44 px**, en icônes dessinées (le ⏸ ne s'affiche plus comme un carré).

### 5. M-01 à M-17 — Marche
- **M-01 Mode poche** : écran noir qui reste allumé (le GPS continue), on le quitte par un appui long de 2 secondes.
- **M-02 Lissage** : points à plus de 25 m de précision ou à plus de 3 m/s écartés, moyenne glissante. **M-03 Pause auto** sous 0,5 m/s pendant 10 s, reprise à 0,8 m/s ; temps en mouvement à part.
- **M-04 Annonces vocales** en français tous les 500 m ou tous les km (distance, temps, allure moyenne). **M-05** Si le GPS coupe, le trou est relié en pointillés gris.
- **M-06 Records** (meilleur kilomètre, meilleurs 5 km, plus longue marche, plus de dénivelé) avec médaille. **M-07 Mes tronçons** : les bouts de chemin que tu refais (morceaux d'environ 1 km), ton meilleur temps et le dernier.
- **M-08 Carte de chaleur** de toutes tes marches et option « Explorer » (des rues nouvelles). **M-09 Objectifs** de la semaine et défi du mois, série de semaines réussies.
- **M-10 Image à partager** (carte, distance, temps, dénivelé), sans la zone privée. **M-11 Boucles** par distance **ou par durée** (« 45 min » selon ton allure), avec un point de passage, petites rues et parcs de préférence.
- **M-12 Zone privée autour du kot** (300 m, réglable) : retirée des images et des exports GPX. À activer une fois, sur place, dans les réglages de la marche.
- **M-13 Suivre une boucle** : flèche, distance restante, alerte vocale si tu t'écartes de plus de 40 m. **M-14** Carte gardée hors connexion le long de la boucle choisie.
- **M-15 Prévenir quelqu'un** : un bouton prépare un message (ton point de départ, la longueur de la boucle, l'heure de retour prévue) et c'est toi qui choisis à qui l'envoyer ; pour un vrai suivi en direct, l'app te rappelle « Partager ma position » de Localiser.
- **M-16** Sous chaque marche : « déjà pris en compte par le coach » (pas de calories à remanger). **M-17** Objectif de pas **fixe pendant toute la sèche** (10 000 par défaut), moyenne de la semaine dans le bilan du dimanche.

### 6. C-01 à C-05, R-01, R-02, N3-11, N4-10, N3-17
- **C-01 Micronutriments de la semaine** (calcium, vitamine D, fer, B12, oméga-3) : une jauge par nutriment dans Ma semaine (moyenne par jour, « bien couvert », « un peu court », « court ») et un conseil quand c'est court.
- **C-02 Copier un repas** d'un autre jour (hier, avant-hier… jusqu'à 7 jours) en un toucher depuis ＋, et **repas habituels** en favoris (★, jusqu'à 12).
- **C-03** : reste à toi (scanner tes étiquettes, voir plus bas). **C-04 Bilan du dimanche** sur un écran, dans Ma semaine : poids moyen, dépense, cible de la semaine suivante, protéines moyennes, séances faites, km marchés, pas. **C-05 Ton neutre** : plus de rouge quand tu dépasses, plus de « raté ».
- **R-01 Cinq soupers d'hiver** (et les 5 produits au catalogue, avec un badge « prix à vérifier ») : chili de dinde aux haricots rouges (express) · poulet, chicons poêlés à l'orange et pommes de terre · poulet au curry doux, patate douce et épinards · tofu doré, edamame et spaghetti (express) · bœuf 5 % haché, chou rouge aux pommes et pommes de terre. Écrits pour un débutant, 2 taques, sans couvercle.
- **R-02 « Compose ton souper »** (Recettes) : choisis une protéine, un légume et un féculent, l'app calcule les quantités pour ta cible du jour et écrit les étapes.
- **N3-11** : les 6 produits sans lien direct ont maintenant leur lien Delhaize (champignons, couscous classique, quinoa et amandes restent exclus chez toi ; huile de tournesol → huile de tournesol bio, prix à vérifier). **N4-10** : maquereau nature relié aux filets au naturel Feuille d'Or, badge « prix à vérifier ».
- **N3-17** : `app.js` (716 Ko) est **découpé en 8 fichiers** dans `js/app/` : `1-core.js` (état, réglages, migrations, outils), `2-aujourdhui.js`, `3-journal.js`, `4-plan.js` (repas, recettes, courses, Ma semaine), `5-sport.js`, `6-marche.js`, `7-moi.js` (Moi et Progrès), `8-main.js` (actions, gestes, démarrage). Même code, même ordre d'exécution.

### Pas fait, ou en partie (avec la raison)
- **Glissement** : validé sur Chrome seulement ; il reste à faire les 9 tests sur ton iPhone (liste plus haut).
- **GPS écran verrouillé** : une web app ne reçoit pas le GPS quand l'iPhone est verrouillé. Le mode poche garde l'écran allumé (noir) ; pour une longue marche, le plan B reste Strava puis import du `.gpx`.
- **Prévenir quelqu'un** : pas de position en direct (impossible pour une web app) ; d'où le message et le rappel de Localiser.
- **Carte hors connexion** : seulement le long de la boucle choisie (zooms 15 et 16), pas toute la ville.
- **Prix** : ceux des 5 produits d'hiver, de l'huile de tournesol bio et du maquereau nature sont estimés (badge « prix à vérifier »).
- Les nouvelles recettes, « Compose ton souper » et le porridge à 1 œuf sont **calculés et relus, pas cuisinés**.

### À faire de ton côté
- **Les 9 tests du glissement** sur ton iPhone (plus haut).
- **C-03** : scanner les étiquettes de tes produits pendant 2 ou 3 courses (aucun produit n'a encore ses vraies valeurs d'étiquette).
- Lundi chez Delhaize, relever et entrer (toucher le badge « prix à vérifier » → « Corriger le prix ») : **bœuf haché 5 %**, **choux de Bruxelles surgelés**, **maquereau nature** (N4-10), les **5 produits d'hiver** (haricots rouges, chicons, patate douce, edamame, chou rouge) et l'**huile de tournesol bio**.
- **Réimporter tes rappels** 🔔 une fois (rappel du dimanche 14 h).
- Sport : cocher la liste de sécurité des meubles avant la première séance, et entrer le poids de ton sac à dos rempli.
- Marche : activer la zone privée une fois, depuis le kot.

### Ce qui a changé, fichier par fichier
- **js/app.js → js/app/1-core.js … 8-main.js** (N3-17, `app.js` supprimé). Nouveau code V5.5 :
  - `1-core.js` : version **5.5.0** et bannière ; migrations (`sport.v55`, `walk`, objectif de pas fixe, `mealFavs`) ; ⓘ des explications (UX-05) ; nom simple des aliments (UX-02) ; écran « Tester les gestes » (S-01) ; réglages de marche et voix.
  - `2-aujourdhui.js` : icônes SVG (`SVGP`, V54-04, règle 10), tuiles et pas (UX-03, UX-04), « Reporter » seulement ici (UX-09), objectif de pas fixe (M-17).
  - `3-journal.js` : repas habituels (C-02), ton neutre (C-05).
  - `4-plan.js` : flèches ‹ › du jour (S-01), Recettes en liste compacte (UX-06), ingrédients alignés (UX-01, UX-02), « Mes goûts » (V54-03), avertissements orange des remplaçants (V54-02), copier un repas (C-02), micronutriments (C-01), bilan du dimanche (C-04), « Compose ton souper » (R-02), badge prix en bouton (`chkBadge`).
  - `5-sport.js` : en-tête qui suit le lieu (UX-11) ; écrans des séances A · B · C, « Où es-tu ? », échelles, « il t'en restait combien ? », minuteur et voix, sac, sécurité, version 20 min, séries par muscle (SP-01 à SP-12).
  - `6-marche.js` : enregistrement filtré, pause auto, voix, mode poche, trous en pointillés, records, tronçons, carte de chaleur, objectifs, image, zone privée, boucles par durée, suivi de boucle, carte hors connexion, prévenir (M-01 à M-17).
  - `7-moi.js` : Moi et Progrès ; bouton « Tester les gestes » dans À propos ; la cloche ne compte que ce qui demande une action (UX-07).
  - `8-main.js` : actions V5.5, **glissement de page tactile** (`swipePages`, S-01), **lignes du journal en tactile**, **barre grise des menus en tactile**, démarrage.
- **js/engine.js** : `MEAL_FAT_MAX` (20 g), `DAY_FAT_TOL` (+3 g), `LEAN_IDS`, `capMealFat`, plafond passé à `solveMeal` (V54-01) ; `softRule`, avertissements dans `swapCandidates` et `swapEveningsWarns` (V54-02) ; conservation des 5 produits d'hiver.
- **js/recipes.js** : salade de sardines sans huile, porridge 1 œuf + fromage blanc sans lactose (V54-01) ; 5 soupers d'hiver et leurs temps (R-01) ; base de « Compose ton souper » (R-02).
- **js/catalogue.js** et **js/catalogue-extra.js** : 5 produits d'hiver (R-01), liens N3-11, maquereau nature (N4-10).
- **js/sport.js** : modèle V5.5 (`SP_PLACES`, `SP_LADDERS`, `SP_SESSIONS`, `SP_MUSCLES`, `SP_SAFETY`, `spNewSession`, `spLevelChanges`, `spLastAndRecord`, `spMuscleSets`, `spGearSuggestion`, `spSchedule`…), dead bug au lieu du hollow.
- **js/exercises.js** : dessins des nouvelles positions (tabouret, marche, lit, fente pied sur le lit), `ladderDemoSVG`.
- **js/activity.js** : module `Walk` (filtre, pause auto, records, tronçons, carte de chaleur, zone privée, annonces, suivi de boucle) ; `Loops` (durée, point de passage, petites rues, pointillés).
- **js/device.js** : `Speak` (voix française pour le sport et la marche).
- **styles.css** : doublons fusionnés (N5-02), 6 tailles, une police, 2 graisses, les 12 règles (S-02), UX-01 à UX-11, styles V5.5 (sport, marche, micronutriments, bilan, compose, remplaçants, badge prix, étoile pleine des repas habituels), barre grise plus grande.
- **index.html** : charge les 8 fichiers `js/app/` à la place de `js/app.js`.
- **sw.js** : cache `ma-seche-v5.5.0`, liste des fichiers mise à jour.
- **tests/** : `lipides55.test.js`, `sport55.test.js`, `marche55.test.js` (nouveaux) ; `rotation.test.js` (47 soupers, 17 express), `semaine.test.js` (avertissements, semaines de référence), `preferences.test.js` (comptes relatifs) adaptés.
- **captures/** (nouveau, pas utile à l'app) : captures avant / après.
- **LISEZMOI.md** : cette section, « Mettre à jour l'app » en V5.5.
- Pas changés : manifest.webmanifest, coach.js, foods5.js, foodsdb.js, scanner.js, scan-worker.js, schedule.js, progress.js, ex_preview.html, icônes, assets, scriptable.

---

## Rappel : V5.4

**V5.4** (doc d'audit à jour : onglets « Contre-audit V5.3 » et « V5.4 : goûts & semaine à valider », dans l'ordre demandé). Tes données V5.3 sont reprises automatiquement. **Ta semaine en cours ne change pas** : elle est considérée comme validée (tes courses sont faites). La première « semaine à valider » arrive dimanche.

### Tests lancés avant livraison
- `node tests/parse.test.js` : **166 vérifications réussies** (inchangé).
- `node tests/coach.test.js` : **367 vérifications réussies** (279 + 88 nouvelles : vitesse limitée à 0,8 %/semaine, +100 kcal).
- `node tests/rotation.test.js` : **3 567 vérifications réussies** ; le couscous perlé est maintenant vérifié à **≤ 1 souper** par semaine sur 104 semaines (V53-01).
- `node tests/preferences.test.js` (nouveau) : **3 492 vérifications réussies**. Banque d'aliments, verrous, équivalents, plats masqués, garde-fous, pauses, plat d'essai, et le **nouveau test de l'audit « un décochage ne fait jamais passer une journée sous 125 g de protéines »** : chacun des 74 aliments cochés décoché seul, puis 40 combinaisons de 2 ou 3 aliments, sur 8 semaines différentes de celles du garde-fou (3 424 journées vérifiées). 107 décochages acceptés, 7 refusés par le garde-fou ; la journée la plus basse reste à **1,5 g au-dessus du plancher**.
- `node tests/semaine.test.js` (nouveau) : **5 444 vérifications réussies**. **Chaque remplaçant proposé respecte les tolérances** (452 remplaçants de souper sur 30 semaines, recalculés indépendamment : ± 40 kcal, protéines −3 g au plus, lipides +4 g au plus, sur le souper ET le dîner du lendemain ; riz, couscous perlé, 2 poissons, viande rouge ≤ 300 g, casseroles, temps), 505 remplaçants de déjeuners et collations, la faisabilité après validation, l'échange de deux soirs, le bandeau, et **la semaine validée génère la même liste que l'aperçu**.
- `node tests/sport.test.js` (nouveau) : **16 vérifications réussies** (stagnation, progression suivante, haltères réglables).
- Les vues « mode cuisine » de 40 semaines (soupers, dîners, déjeuners, collations) : aucune quantité manquante, aucun « couvercle ».
- Navigateur (iPhone 15 simulé) : **60 / 60** pour la V5.4 (migration, Mes aliments, Mes plats, note du souper, Ma semaine, validation, lundi 8 h, coach, sport, V53-07), et les tests des V4.4, V4.5, V5.0, V5.1, V5.2 et V5.3 repassent (**38 / 38** pour la V5.3). Différences voulues : bannière V5.4 ; un changement de souper **non faisable** dans une semaine déjà validée est maintenant refusé avec la raison (test V5.0 adapté) ; quelques kcal de différence dans les plats (V53-02, V53-03). Seules erreurs de console : la carte Leaflet, que le bac à sable de test empêche de télécharger (sans rapport avec la V5.4).

Moteur sur 960 journées (4 graines × 60 semaines) : protéines au plus bas **126,5 g** (V5.3 : 122,0 g), écart de calories au pire **105 kcal** (V5.3 : 161 kcal), viande rouge au plus **300 g** par semaine (V5.3 : jusqu'à 325 g).

### 1. Corrections V53-01 à V53-07
- **V53-01** : couscous perlé **1 souper par semaine + son reste**, comme le riz. `engine.js` : `> 2` → `> 1` aux deux endroits (`dinnersPractical` et `rotationSearch`), plus le contrôle « couscous perlé » des échanges et du bandeau. Test ajouté dans `rotation.test.js`.
- **V53-02** : curry de pois chiches et tofu-couscous : **−20 g** de couscous perlé cru (25 g et 45 g de base) ; cabillaud moutarde : **+40 g** de pommes de terre (240 g). **Le recalage automatique s'applique bien** : chaque jour, le moteur ajuste la protéine (P) et le féculent (C) de chaque repas pour tomber sur tes cibles du jour ; les quantités de base servent de point de départ (et de proportions entre les ingrédients). Les bases corrigées évitent qu'un plat parte trop haut ou trop bas.
- **V53-03** : salade sardines-pommes de terre : **+1 œuf dur par portion**, cuit dans l'eau des pommes de terre (étapes, mise en place, service et réchauffage écrits pour un débutant) ; cuisses de poulet : **+30 g** (150 g, maximum 220 g).
- **V53-04** : la section « Mettre à jour l'app » disait encore « V5.1 » : corrigée (V5.4, et la liste des fichiers vraiment nouveaux).
- **V53-05** : `tofu-boulgour` s'appelle **`tofu-couscous`** partout (recettes, ancien cycle `MONTH_CYCLE`). Migration : semaine, historique de rotation, favoris, journal, restes au frigo, notes, et ta photo de la recette suit le nouveau nom.
- **V53-06** : les fins d'astuces « X remplace Y (exclu chez toi) » sont retirées (**12 astuces**). Les phrases utiles restent (ex. « compte comme une de tes 2 fois de riz »).
- **V53-07** : bœuf 5 % (6,99 €) et choux de Bruxelles (1,99 €) : « (à vérifier) » est retiré du nom ; à la place, un badge **« 💶 prix à vérifier »** dans ta liste de courses. Touche-le en magasin, entre le vrai prix (« Corriger le prix ») : le badge disparaît. **Les prix eux-mêmes restent à relever par toi en magasin.**

### 2. Fonction 1 — Moi → Mes aliments
- **95 aliments** sous un nom simple (« Pomme de terre », « Cabillaud », « Pain complet »…), triés par rayon, avec une recherche. Touche un nom : les produits Delhaize qu'il regroupe, avec leur prix. **Ta liste de courses garde toujours le produit exact.** (L'audit visait 70 à 80 : j'ai gardé séparés les épices, les huiles et les produits avec lactose, pour que tu puisses refuser le cumin sans refuser le paprika.)
- **3 états** : ✓ J'aime · ⏸ Pause 2 ou 4 semaines (il se recoche tout seul à la date affichée) · ☐ Pas pour moi.
- **Décochés au départ** : thon, jambon, lardons, bacon, saucisse, salami, chorizo, champignons, couscous classique, quinoa, boulgour, Ebly, poudre de protéines, sodas, sirops. Ceux qui n'existaient pas au catalogue sont ajoutés à la banque (« pas au catalogue »). Tes exclusions de l'assistant (thon, porc…) sont reprises.
- **🔒 Verrouillés** : amandes (allergie) et les 5 aliments avec lactose (fromage frais, lait, skyr, yaourt, yaourt grec classiques). On ne les déverrouille que dans **Moi → Mon profil → Aliments verrouillés**, avec une confirmation ; ils restent ensuite décochés tant que tu ne les coches pas.
- **Décocher** : équivalent automatique quand il existe (même groupe, même conservation : cabillaud → colin, poulet → dinde, skyr → fromage blanc sans lactose ; un produit de garde n'est jamais remplacé par du frais, une épice ou un condiment est simplement retiré du plat), sinon les plats sont masqués. Avant de confirmer : « **Saumon décoché : 1 souper concerné, 0 adapté, 1 masqué** » et la liste des plats. Les soupers masqués de ta semaine en cours sont remplacés par un équivalent.
- **Garde-fous** : moins de 20 soupers, moins de 6 déjeuners ou 5 collations, pas assez de poissons pour en garder 2 par semaine (4 semaines simulées) → avertissement et **pause proposée à la place** ; une journée sous 125 g de protéines → refusé.
- **Recocher un aliment « Pas pour moi »** : il est placé une fois dans la semaine suivante, dans le souper où il y en a le moins, puis une carte « **Tu gardes ?** » apparaît sur Aujourd'hui après l'avoir mangé.

### 3. Fonction 2 — Plan → Recettes → Mes plats
- Onglets **Soupers / Déjeuners / Collations**, avec le nombre de plats actifs. Les mêmes 3 états, plus **★ Favori** (revient plus souvent, au plus une fois toutes les 2 semaines ; pour les déjeuners et collations, il compte double dans la rotation).
- Un plat bloqué par un aliment est grisé avec la raison (« contient du saumon (décoché) ») ; un plat adapté reste actif (« adapté : colin »).
- **Garde-fou** : au moins 20 soupers, 6 déjeuners et 5 collations actifs.
- **Note après chaque souper** : sur Aujourd'hui, « tu lui mets combien ? » (1 à 5 ★). Deux notes de 1 ou 2 ★ d'affilée → pause proposée.

### 4. Fonction 3 — Ma semaine (dimanche → validation)
- **Dimanche**, la semaine suivante est prête (dimanche souper → vendredi dîner) : bannière sur Aujourd'hui et dans Plan → Repas, et un **rappel le dimanche à 14 h** « Ta semaine est prête » dans tes rappels (réimporte tes rappels 🔔 une fois pour l'avoir sur l'iPhone).
- **Une ligne par jour** : déjeuner, dîner (🔗 reste du souper de la veille), collation, souper.
- **Changer un plat** : **3 remplaçants équivalents**, classés par ingrédients déjà prévus, puis moins cher, puis plus rapide ; « 🔄 Autre » en montre 3 de plus. Tous respectent les tolérances : ± 40 kcal, protéines jamais plus de 3 g en dessous, lipides jamais plus de 4 g au-dessus, sur le souper ET le dîner du lendemain ; riz et couscous perlé 1 fois, 2 poissons, viande rouge ≤ 300 g, budget, pas plus de casseroles, pas plus long un soir de semaine. **Avant de confirmer**, l'app te montre que le dîner du lendemain (son reste) change aussi.
- **Échanger deux soirs** : appui long sur un souper (ou le bouton ⇅). Chaque soir impossible affiche sa raison (« Dimanche soir : seulement du placard ou du congélateur… », « Même féculent deux soirs de suite… ») et l'échange est refusé.
- **Tout regénérer** garde les soupers épinglés 📌.
- **Bandeau « La sèche ne change pas »** : semaine proposée → ta version, pour les calories, protéines et lipides par jour, le coût des courses, les soupers de poisson, de riz et de couscous perlé. Vert si tout est dans les tolérances, sinon orange avec l'explication.
- **Valider ma semaine** fige le plan et prépare ta liste de lundi (Courses affiche « Liste provisoire » avant). Sans action de ta part, **validation automatique lundi à 8 h** (à la première ouverture de l'app après 8 h). Ensuite : plus de nouveau tirage, et « Changer un plat », « Proposer un autre souper » et « Mettre au menu » ne proposent que des plats **faisables avec ce que tu as acheté ou en stock** (ou ce que tu achètes jeudi, pour jeudi et vendredi).
- Avant la validation, « Voir toutes les recettes » reste libre.

### 5. Vitesse de perte et sport
- **Vitesse limitée à 0,8 % du poids par semaine** : au-delà, 2 semaines de suite, le coach propose **+100 kcal** (ni plus ni moins). Le rythme visé se règle maintenant de 0,25 à **0,8 %** (un ancien réglage au-dessus est ramené à 0,8 %).
- **Sport → Suivi de progression** : pour chaque exercice, les reps des 4 dernières séances et un badge (progresse / stable / stagne). Si un exercice **stagne 2 séances de suite** (même variante, même tempo), la progression suivante est proposée : plus de reps (fourchette +2), tempo lent, version un bras / une jambe (ou variante supérieure), repos plus court. **Si tout stagne** : suggestion d'haltères réglables.

### Pas fait, ou en partie (avec la raison)
- **Remplaçants** : sur 150 soupers testés, il y en a en moyenne 3, mais **moins de 3 pour 91 d'entre eux**, souvent le dimanche (seulement du placard) et le mercredi (pas de frais), à cause de tes règles (même féculent ou même protéine deux soirs de suite, temps, casseroles). Je n'ai assoupli aucune règle : l'écran le dit et propose d'échanger avec un autre soir.
- **Après validation**, les remplaçants faisables sont rares si ton stock (Courses → Stock) est vide : c'est voulu (« seulement avec ce que j'ai déjà »). Les échanges entre deux soirs restent possibles.
- **Échange de deux soirs par glissement** : fait par appui long et par le bouton ⇅ ; pas par glissement, qui change déjà de jour dans Plan → Repas.
- Le **rappel de 14 h** passe par tes rappels (Scriptable / calendrier) : une web app ne peut pas envoyer seule une notification à heure fixe.
- Les nouvelles recettes et les œufs durs de la salade de sardines sont **calculés et relus, pas cuisinés**.

### Ce qui a changé, fichier par fichier
- **js/app.js**
  - Version V5.4 et bannière.
  - Migration `flags.v54` : renommage `tofu-boulgour` → `tofu-couscous` dans toutes les données, exclusions de l'assistant → `prefs.foods`, semaine en cours « validée », rythme plafonné à 0,8 %.
  - Mes aliments : `prefsObj`, `applyPrefs` (fin des pauses), `withPrefs`, `foodImpact`, `impactLine`, `impactList`, `viewMesAliments`, `filterFoodRows`, `openFood`, `foodSet`, `foodOk`, `trialDishWith`, `syncProfileExcl`, `exclToPrefs`, `replaceMasked`, `lockCells`, actions `food-*`, `unlock-*`, `trial-keep`.
  - Mes plats : `viewMesPlats`, `dishReason`, `ratingsOf`, `dishSet`, `rateCard`, `rateDin`, actions `rc-mode`, `plats-tab`, `plat-view`, `dish-set`, `dish-fav`, `rate-din`, `rate-skip`.
  - Ma semaine : `weekStatus`, `mon8`, `weekNeed`, `swapOpts`, `weekCmp`, `bandeauHTML`, `openSemaine`, `openWkChange`, `wkPick`, `openXchg`, `changeFeasibleIssue`, `validateWeek` (stock compris), `weekAuto`, `prepareNextWeek`, `weekReadyBanner`, actions `wk-*`.
  - Actions existantes enrichies (rien n'est retiré) : `newweek`, `reroll`, `swap-do`, `swap-tpl`, `regen-din`.
  - `render` : semaine suivante préparée le dimanche, validation automatique lundi 8 h. `applyUserExclusions` : ne garde que la règle « poudre » (le reste passe par Mes aliments). `rotGen` (plat d'essai), `newWeekObj` (statut, proposition), `favBoost` (au plus une fois toutes les 2 semaines), `userExcluded`.
  - Écrans : Recettes (bascule Mes plats), Moi (page Mes aliments, verrous dans Mon profil), Aujourd'hui (bannière, note du souper, « Tu gardes ? »), Repas (bouton Ma semaine), Courses (liste provisoire, badge V53-07 : `chkBadge`), carte du repas (« adapté (… décoché) »), appui long `wkdin`, 📌 au lieu de 🔒 pour épingler un souper, rappel du dimanche 14 h (`remindersFor`), rythme 0,25–0,8 %.
  - Sport : `progressCard`, suggestions de stagnation dans `finishSession` et dans l'onglet Sport.
  - Correctif : « Annuler » dans le message juste après un glissement n'est plus avalé par le filtre « clic fantôme » ; ta photo de `tofu-boulgour` suit le nouveau nom.
- **js/engine.js**
  - `isAllowed` : pour les produits du catalogue, c'est l'état de l'aliment qui décide (verrous compris) ; tes produits scannés gardent les règles d'origine.
  - Mes aliments : `FOOD_EXTRAS`, `FOOD_DEFAULT_OFF`, `foodSlug`, `foodKeyOf`, `foodBank`, `foodState`, `prodForm`, `prefAlt`, `PREF_DROP_GROUPS`, `setFoodPrefs`, `PREF_SUBS`, `itemPrefStatus`, `recipeFoods`, `dishFoodStatus`.
  - Mes plats : `DISH_OFF`, `DISH_FAV`, `dishState`, `setDishPrefs`, `dishActive`, `activeCounts`, `MIN_ACTIVE`, `slotRotation`.
  - `templateFor` : déjeuners et collations limités à tes plats actifs, choix manuel de Ma semaine (`mealOv`). `dinnerAllowed`, `dinnersPractical` et `rotationSearch` (V53-01, plats masqués, plat d'essai), `generateDinners` (plat d'essai placé d'office).
  - `buildWeek` et `effSubs` : équivalents automatiques. `buildDay` : protéines à 1,5 g près sous la cible, 10 passes, plancher, puis dernier recours à +15 % au-dessus du maximum d'une recette. `solveMeal` : bœuf ≤ 150 g par portion (≤ 300 g par semaine). `MONTH_CYCLE` : V53-05.
  - Ma semaine : `SWAP_TOL`, `RED_MEAT_MAX`, `tplMin`, `tplPots`, `weekRuleIssues`, `newIssues`, `feasibleWith`, `swapCandidates`, `slotCandidates`, `swapEveningsIssue`, `weekMetrics`, `weekCompare`, `prefsHealth`, `trialDish`.
- **js/recipes.js** : V53-02, V53-03 (œuf dur dans la salade de sardines), V53-05, V53-06.
- **js/catalogue.js** : champ `s` (nom simple) sur les 106 produits → 85 noms ; rayon « Boissons » ; V53-07 (`chk`, « (à vérifier) » retiré du nom) ; description des champs.
- **js/coach.js** : `MAX_LOSS_PCT` = 0,8 et `FAST_ADD` = 100 ; règle et texte « plus de 0,8 % de ton poids ».
- **js/sport.js** : `sessionVolume`, `exerciseSeries`, `progressStatus`, `nextProgressions`, `stagnationSuggestions` ; `applySuggestion` accepte « plus de reps » et « repos plus court ».
- **styles.css** : bloc « V5.4 » à la fin (boutons ✓ ⏸ ☐, recherche, Mes plats, étoiles, bandeau, lignes de Ma semaine, badge prix).
- **sw.js** : cache `ma-seche-v5.4.0`.
- **tests/** : `preferences.test.js`, `semaine.test.js` et `sport.test.js` (nouveaux) ; `rotation.test.js` (couscous ≤ 1) et `coach.test.js` (0,8 %) complétés.
- **LISEZMOI.md** : cette section et V53-04.
- Pas changés : index.html, manifest.webmanifest, catalogue-extra.js, foods5.js, foodsdb.js, device.js, scanner.js, scan-worker.js, schedule.js, progress.js, exercises.js, activity.js, ex_preview.html, icônes, assets, scriptable.

---

## Rappel : V5.3

**V5.3** (doc d'audit à jour : onglets « Défilement & glissements » et « Recettes : audit & banque », plus les défauts restants du contre-audit V5.2). Tes données V5.2 sont reprises automatiquement. **Ta semaine en cours ne change pas** : la nouvelle rotation des soupers démarre à la prochaine « Nouvelle semaine ».

### Tests lancés avant livraison
- `node tests/parse.test.js` : **166 vérifications réussies** (133 de la V5.2 + 33 nouvelles pour V52-02 à V52-06).
- `node tests/coach.test.js` : **279 vérifications réussies** (198 + 81 nouvelles : week-end « sans suivi », V52-01).
- `node tests/rotation.test.js` (nouveau) : **3 563 vérifications réussies**. Il rejoue 52 semaines avec et sans la 2e course du jeudi, et vérifie chaque semaine la composition, le riz, les express, le couscous perlé, la règle des 4 semaines, le dimanche « placard », le frais, les féculents et protéines d'affilée, et les produits interdits dans les 62 recettes.
- Les 81 vues « mode cuisine » des 42 soupers (souper et dîner du lendemain) : aucune quantité manquante, aucun « couvercle ».
- Navigateur (iPhone 15 simulé) : **38 / 38** pour la V5.3 (liste ci-dessous), et les tests des V4.4, V4.5, V5.0, V5.1 et V5.2 repassent sans erreur. Seules différences voulues : bannière, filtre « ⚡ Express (≤ 20 min) » au lieu de « ≤ 15 min », 0 bouton sous 44 px sur Aujourd'hui.

Tests de la fin de l'onglet « Défilement & glissements » (simulés au doigt dans Chrome : **à revérifier sur ton iPhone**, comme le dit l'audit) :

| Test | Résultat |
|---|---|
| Menu ouvert, page du fond à 400 px, on fait défiler le menu jusqu'au bout et au-delà | le fond reste à 400 px ✓ |
| Tirer la barre grise de 160 px | le menu se ferme, la page revient à 400 px ✓ |
| Tirer la barre grise de 60 px lentement | le menu reste ouvert ✓ |
| Plein écran (mode cuisine) | page bloquée pendant, rendue après ✓ |
| Glisser une ligne du journal vers la gauche | **elle est toujours supprimée** ✓ (et on reste sur le Journal) |
| Cartes des exercices | défilent toujours sur le côté ✓ |
| Zoom à 2 doigts | `main` = `pan-y pinch-zoom`, rien ne bloque le zoom ✓ |
| Glisser sur chaque réglage de Moi (21 barres, listes et interrupteurs, sur les 6 pages) et sur le type de journée | **aucun réglage ne change** ✓ |
| Plan → Repas : glisser sur le contenu | jour suivant / précédent ✓ |
| Plan : glisser sur la barre Repas / Recettes / Courses / Sport | vue suivante ✓ |
| Courses : glisser le contenu | Semaine → Mois ✓ ; au bout (Catalogue), rien ✓ |
| Progrès : glisser le contenu | Poids → Corps ✓ ; sur un graphique, rien ✓ |
| Aujourd'hui, geste vertical, départ à moins de 24 px du bord, petit geste lent, souris, menu ouvert | rien ne change ✓ |

### G-01 et G-02 (onglet « Défilement & glissements »)
- **G-01** : le code de l'audit est repris tel quel (CSS + `syncScrollLock` + `sheetDrag`). `syncScrollLock()` est appelé à la fin d'`openSheet`, `closeSheet`, `closeOverlay`, et de `renderOverlay` sur **tous** ses chemins de sortie : son ancien corps s'appelle `renderOverlay0`, et `renderOverlay` l'appelle puis bloque ou débloque.
- **G-02** : le code `swipeNav` de l'audit est repris, avec `data-swipe` sur la barre Semaine / Mois / Stock / Catalogue. **Un seul changement, et il était nécessaire** : dans l'audit, `LP.ghost = true` est posé **avant** `btns[j].click()`. Or l'écouteur « clic fantôme » de l'app avale tout clic qui suit `LP.ghost` : le glissement ne faisait donc **rien** (vérifié au robot : le jour restait « lundi »). Le clic passe maintenant juste avant `LP.ghost = true`. Le reste est identique (seuils, exclusions, animation, « Réduire les animations »).

### Recettes (onglet « Recettes : audit & banque »)
- **R-01** : `MONTH_CYCLE` est **remplacé par la règle de rotation** (engine.js, `generateDinners`). L'ancien tableau reste dans le code, marqué « héritage », mais rien ne l'utilise. Chaque semaine (dimanche soir → jeudi soir) :
  - 1 volaille, 1 volaille ou bœuf 5 %, 1 poisson blanc, 1 poisson gras ou crevettes, 1 végétarien (légumineuses, tofu, tempeh ou œufs) ;
  - **riz au plus 1 souper** (= 2 repas avec le reste du lendemain), **au moins 2 express ⚡**, couscous perlé 2 fois au plus, pommes de terre et pâtes 2 fois au plus ;
  - pas deux fois le même plat en moins de 4 semaines ; les plats servis il y a le plus longtemps passent en premier (34 à 36 plats différents sur 8 semaines dans les tests, l'exemple de l'audit en a 35) ;
  - tes règles pratiques restent prioritaires : dimanche 100 % placard / congélateur, viande ou poisson frais seulement lundi, mardi et jeudi (le jeudi seulement si la 2e course du jeudi est active), jamais la même protéine ni le même féculent deux soirs de suite.

  « Autre combinaison », les soupers verrouillés 🔒, « Changer ce plat », les favoris ❤️ et l'aperçu du Mois suivent la même règle. Courses → Mois affiche les 4 semaines qui viendront vraiment. Si une semaine ne peut pas tout respecter (par ex. sans 2e course du jeudi : la viande fraîche ne tient pas jusqu'au jeudi), l'app assouplit dans cet ordre : répétition sur 1 semaine au lieu de 4, puis deux volailles d'affilée, puis les seules règles pratiques. Si tu échanges ou changes un plat hors de la règle, un message te le signale (sans rien bloquer).
- **R-02** : curry de poulet, étape « Attends la grosse ébullition… environ 8 min » → « Attends que l'eau rebouille (1 à 2 min) ».
- **R-03** : les express affichent **« ⚡ 15 à 20 min »** (carte du repas, Recettes, « Changer ce plat »). Le badge ⚡ n'était affiché nulle part avant : il l'est maintenant. Le filtre « ≤ 15 min » devient « ⚡ Express (≤ 20 min) ». L'heure de début compte 18 à 19 min pour les 3 express de la V5.2.
- **R-04** : la banque utilise 30 produits du catalogue qui ne servaient à rien (saumon, sébaste, pangasius, tempeh, tofu en lamelles, lentilles vertes, pois chiches, poireaux, chou-fleur, butternut, concombre, mandarines, oranges, noix, passata, maïs…).
- **R-05** : légumes et épices variés dans la banque (poireaux, chou-fleur, butternut, choux de Bruxelles ; cumin, paprika, curry, herbes, citron, moutarde).
- **R-06** : huile **3 g** au lieu de 6 g (tofu doré) et 8 g (tortilla) ; tofu plafonné à 190 g. Poisson gras ou crevettes **1 fois par semaine** via la rotation. Les nouveaux plats aux œufs restent à 2 œufs par portion.

**39 recettes ajoutées à `recipes.js`** (même format que les autres : rôles P/C/V/X/F/S, min/max, mise en place, étapes « grand débutant » avec quantités, feu et repères de cuisson, réchauffage, reste, astuce, temps, lien Marmiton), toutes passées par `kotTransform` : ustensiles extraits, bouilloire, grande assiette plate au lieu du couvercle, préchauffage des taques. Il y a maintenant **42 soupers, 12 déjeuners et 8 collations**.

Adaptations à tes règles (l'audit utilisait des produits que tu as exclus) :

| Recette de l'audit | Changement |
|---|---|
| 1. Poulet citron-cumin | couscous complet → **couscous perlé** |
| 2. Colin tomate-cumin | couscous complet → **polenta** |
| 6. Chili doux bœuf | boulgour → **riz basmati** (compte comme riz) |
| 7. Dahl express | couscous complet → **pain complet grillé** |
| 8. Tofu laqué | boulgour → **couscous perlé** |
| 12. Poulet basquaise | boulgour → **riz basmati** (compte comme riz) |
| 16. Curry de pois chiches | couscous complet → **couscous perlé** |
| 18. Tempeh doré | quinoa → **penne complètes** |
| 19. Poulet & butternut | boulgour → **couscous perlé** |
| 24. Bol crevettes | quinoa → **couscous perlé** |
| 27. Pangasius provençale | couscous complet → **penne complètes** |
| 17. Lentilles vertes & œufs | 2 œufs fixes par portion (au lieu de « 2 à 3 ») pour rester sous 15 g de lipides |

Autres choix :
- le couscous perlé cuit 9 min dans l'eau de la bouilloire (il ne se prépare pas « dans un bol » comme le couscous fin) ; les recettes express le restent (15 à 20 min) ;
- les crevettes ont leur propre catégorie (`crustace`) : le crevettes à l'ail express compte maintenant comme « poisson gras ou crevettes » ;
- **shakshuka** et **lentilles & œufs mollets** : les œufs ne se réchauffent pas bien. Quand tu cuisines en double, la shakshuka met la moitié de la sauce de côté et tu y poches 2 œufs neufs le midi ; les œufs du lendemain des lentilles cuisent 9 min (durs). Pour ça, une étape peut commencer par `[×2]` (affichée seulement en double) ou `[×1]` (seulement pour 1 portion) ;
- **overnight oats** : préparé la veille. La carte du souper de la veille affiche « 🌙 Ce soir : prépare le déjeuner de demain » ;
- yaourt soja, flocons & banane : collation « option végétale », moins protéinée (13 g), comme le dit l'audit ;
- muscade, aneth : « si tu en as », pas ajoutés au catalogue.

Exemple réel de la rotation sur 8 semaines (avec la 2e course du jeudi) :

| | Dimanche | Lundi | Mardi | Mercredi | Jeudi |
|---|---|---|---|---|---|
| S1 | Lentilles vertes & œufs | ⚡ Spaghetti poulet express | Cabillaud moutarde | ⚡ Bol crevettes | Dinde moutarde & polenta |
| S2 | Colin purée | Tempeh doré | Stoemp carottes & dinde | ⚡ Pâtes sardines-brocoli | ⚡ Poulet citron-cumin |
| S3 | Sardines & pommes de terre | Curry pois chiches | Cuisses de poulet | ⚡ Pangasius provençale | ⚡ Riz sauté (riz) |
| S4 | Stoemp poireaux & cabillaud | ⚡ Chili doux (riz) | ⚡ Crevettes à l'ail | ⚡ Dahl express | Poulet & butternut |
| S5 | Lentilles vertes & œufs | ⚡ Bolognaise express | Dinde & choux de Bruxelles | Colin tomate-paprika | ⚡ Penne crevettes |
| S6 | ⚡ Pâtes sardines-brocoli | Waterzooi | Tofu doré | ⚡ Colin tomate-cumin | Poulet basquaise (riz) |
| S7 | Colin purée | Pâtes au maquereau | Hachis parmentier | ⚡ Shakshuka | ⚡ Spaghetti wok dinde |
| S8 | Sardines & pommes de terre | Poulet tikka (riz) | Dahl | ⚡ Pangasius provençale | ⚡ Poulet citron-cumin |

### Catalogue
- **Haché pur bœuf 5 % MG** (`boeuf5`) et **choux de Bruxelles surgelés** (`choux-bxl-s`) ajoutés, avec « (à vérifier) » dans leur nom, un prix estimé (≈) et une note dans leur fiche. La page Delhaize « Haché | Boeuf » ne donne ni le prix ni le % de matière grasse, et la page des choux de Bruxelles n'a pas pu être lue. Valeurs d'étiquette typiques de l'audit : bœuf 125 kcal, 20 g de protéines, 5 g de lipides ; choux ≈ 43 kcal pour 100 g. **Corrige-les avec l'étiquette en magasin** (fiche du produit → prix et macros).
- Groupes de remplacement : bœuf ↔ volaille, crevettes ↔ poisson blanc. Le bœuf et les crevettes s'affichent « cru » dans les quantités.

### Défauts du contre-audit V5.2
- **V52-01 (critique)** : un jour que tu as **choisi** de ne pas suivre n'est plus compté comme un oubli : jours en pause, et vendredi soir / samedi / dimanche avant le souper quand ton week-end est « Sans suivi ». La fenêtre de 28 jours s'allonge de ces jours (42 jours au plus), pour garder assez de journées mesurées. En simulation (10 tirages, 6 semaines) : samedi sans suivi → marge ± 170 kcal au pire (V5.2 : ± 210, bloqué) ; vendredi + samedi → ± 170 (V5.2 : ± 260). Le coach sort du calibrage dans tous les tirages. Un vrai oubli compte toujours. Le texte « environ 3 semaines » est corrigé.
- **V52-02 (critique)** : une unité inconnue pour l'aliment **pose une question** au lieu de compter 1 g : « une boîte de pois chiches » → « Combien pèse la boîte (égouttée) ? ≈ 250 g / Autre poids », « une assiette de pâtes » → ≈ 300 g, à confirmer. « Tout ajouter » reste grisé tant que tu n'as pas répondu. « Canette » n'est plus confondue avec « boîte » : une canette = 33 cl (coca, Jupiler). « Une assiette / une portion / un bol de pâtes » = pâtes cuites, sans demander cru ou cuit.
- **V52-03** : quantités en lettres : « un litre » = 1 000 ml, « un demi litre » = 500, « deux kilos » = 2 000 g, « un demi kilo » = 500 g, « cinq cents grammes » = 500, « deux cent cinquante grammes » = 250.
- **V52-04** : « un bol de porridge » ou « de flocons » = **50 g de flocons secs** (188 kcal) au lieu de 250 g (938 kcal).
- **V52-05** : **30 aliments en double** entre la base générique et le hors-plan ont maintenant **une seule valeur** pour 100 g, et la recherche n'en montre qu'une ligne (avec les deux unités). Valeurs revues pour les écarts les plus gros : café au lait 35 kcal / 100 ml, vol-au-vent 160, sauce tomate 50, vinaigrette 450. Gaufre de Liège : 430 partout.
- **V52-06** : « un grand verre » (×1,25), « une grosse banane » (×1,25), « un petit bol » (×0,75) sont compris. « Une cuillère de miel » demande « c. à café ou c. à soupe ? ». « 200 g de poulet,80 g de riz » donne bien 2 lignes (« 1,5 kg » reste un nombre). Une ligne de plus de 1 kg sans calories (2 L d'eau) ne demande plus de confirmation.
- **V52-07** : la pause maintien et la sortie de sèche ne rajoutent plus +100 (muscu) / +300 (marche) **par-dessus** ta dépense mesurée. L'écart entre les jours est gardé, mais centré : la moyenne de ta semaine = ta dépense mesurée (≈ −86 kcal/jour avec 3 séances et 1 marche, comme calculé par l'audit). Sans dépense mesurée, rien ne change.
- **V52-08** : grands chiffres moins resserrés (−0,025 em au lieu de −0,035) et espace des milliers élargie : « 1 700 kcal » se lit bien.

### Autres points du contre-audit V5.2
- **N4-02** : les derniers boutons sous 44 px passent à 44 × 44 : croix de suppression d'une pesée, Monter / Descendre et Visible / Masqué dans Personnaliser, « Réglages des pas », « Bu » et « Fait » (le rond visible reste de 30 px), « J'en ai déjà » et « + » dans Courses, + / − de l'eau, notes Énergie et Faim. Mesure du robot : **0 élément sous 44 px** sur Aujourd'hui (sauf un lien dans une phrase), Courses, Progrès → Poids, Progrès → Ressenti et Personnaliser.
- **Correction du LISEZMOI V5.2** : il annonçait « 0 élément sous 44 px sur Courses ». C'était **faux** : le contre-audit en a mesuré 18 (mon test de la V5.2 ne comptait pas les petits boutons de la liste). Il y en a 0 en V5.3, mesurés avec un test plus large.
- **N3-08** : le bonus de recherche de tes produits du plan passe de +2,5 à **+6** : « poulet » donne d'abord tes aiguillettes ou ton filet (avant « Poulet rôti »), « riz » ton riz basmati (avant « Riz cuit »).
- **N3-06** : 15 soupers express au lieu de 3, et la rotation en met au moins 2 par semaine.
- **N3-05** : 62 recettes (42 soupers, 12 déjeuners, 8 collations), sans compter les tiennes. Les photos restent les tiennes (bouton « ma photo »).

### Pas fait, ou en partie (avec la raison)
- **Mode « compose ton souper »** (idée de l'audit) : pas fait. Ce n'était pas dans ta liste pour la V5.3, et il demande un écran à part (choix + calcul + courses). Le tableau reste dans le doc d'audit.
- **Haricots rouges, chicons, patate douce, edamame, chou rouge** : pas ajoutés au catalogue (seuls le bœuf 5 % et les choux de Bruxelles étaient demandés). Le chili garde le maïs.
- **N5-02** (CSS en double) : pas traité ; la V5.3 ajoute un bloc CSS à la fin, sans `!important`. **N3-17** (app.js en un seul fichier) : pas traité, pour ne rien casser.
- **N2-13, N3-10** (valeurs d'étiquette) et le prix du bœuf 5 % et des choux de Bruxelles : il faut tes scans ou tes relevés en magasin.
- Les 39 recettes sont **calculées et relues, pas cuisinées ni goûtées** (comme le dit l'audit). Garde 5 minutes de marge les premières fois.

### Ce qui a changé, fichier par fichier
- **js/app.js** : version V5.3 et bannière ; G-01 (`syncScrollLock`, `openSheet`, `closeSheet`, `renderOverlay` → `renderOverlay0`, `closeOverlay`, `sheetDrag`) ; G-02 (`swipeNav`, `data-swipe` sur Semaine / Mois / Stock / Catalogue) ; rotation (`newWeekObj`, `rotHist`, `rotGen`, `newweek`, `reroll`, reroll avec verrous, `regenDinner`, `favBoost`, `swapWarnings`, migration `weekHist` et `flags.v53`, texte du Mois) ; temps « ⚡ 15 à 20 min » (`tplTime`, `tplMinutes`, filtre Express) ; étapes `[×2]` / `[×1]` (`batchSteps`) ; rappel overnight oats sur le souper de la veille ; questions « poids inconnu » et « quelle cuillère » dans la saisie texte (`t5-unk`) ; coach : jours « sans suivi » (`untrackedByChoice`) ; maintien centré ; bonus de recherche +6 ; garde-fou 1 kg seulement si > 150 kcal.
- **js/engine.js** : rotation (`rotCat`, `dinnersPractical`, `dinnersComposition`, `dinnersValid`, `rotationSearch`, `generateDinners`, `monthWeeks`, `rotOpts`) ; `MONTH_CYCLE` gardé en héritage, plus utilisé ; `maintienKcal` centré (V52-07) ; bœuf dans la durée de conservation ; bœuf et crevettes « cru ».
- **js/recipes.js** : R-02, R-03, R-06 ; crevettes à l'ail en `crustace` ; 28 soupers, 6 déjeuners, 5 collations ; temps et liens Marmiton ; commentaire sur `[×2]` / `[×1]`.
- **js/catalogue.js** : haché pur bœuf 5 % et choux de Bruxelles surgelés (« à vérifier ») ; page source des hachés ; groupes bœuf et crevettes.
- **js/catalogue-extra.js** : fibres, graisses saturées et sel des 2 nouveaux produits.
- **js/coach.js** : jours « sans suivi » hors de la marge (V52-01), fenêtre allongée, texte du calibrage.
- **js/foods5.js** : V52-02 à V52-06 (unités inconnues, canette, assiette, cuillère, nombres en lettres, adjectifs, virgule collée, bol de flocons, doublons alignés, miel en c. à soupe).
- **styles.css** : G-01, G-02, V52-08, N4-02, boutons des questions de la saisie texte (bloc « V5.3 » à la fin).
- **sw.js** : cache `ma-seche-v5.3.0`.
- **tests/rotation.test.js** (nouveau), **tests/parse.test.js** et **tests/coach.test.js** (nouveaux cas).
- **LISEZMOI.md** : cette section et la correction du chiffre de la V5.2.
- Pas changés : index.html, manifest, foodsdb.js (les doublons sont alignés au chargement par foods5.js), les autres fichiers.

---

## Rappel : V5.2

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
- **N4-02** : boutons, puces, onglets de segment, « ? », prix, « + Noter », « Bu », mise en place, menus : **au moins 44 px** de haut. ~~Sur Courses, 0 élément sous 44 px dans le test.~~ **Faux** : le contre-audit en a mesuré 18. Corrigé en V5.3 (voir plus haut).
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
2. Sur la page du dépôt vide : **uploading an existing file**. Glisse **le contenu** du dossier (`index.html`, `styles.css`, `sw.js`, `manifest.webmanifest`, et les dossiers `js/` (avec `js/app/`), `icons/`, `assets/` et `scriptable/`), puis **Commit changes**.
3. **Settings → Pages → Build and deployment** : Source = *Deploy from a branch*, Branch = `main` / `(root)`, puis **Save**.
4. Après 1 à 2 minutes, l'app est en ligne à l'adresse `https://TON-PSEUDO.github.io/ma-seche/`.
5. Sur l'iPhone, ouvre cette adresse dans **Safari**, puis **Partager → Sur l'écran d'accueil**.

Tes données ne sont **pas** dans le dépôt : elles restent sur ton iPhone. Le dépôt public ne contient que le code.

## Mettre à jour l'app (ex. passer à la V5.5)

Dans le dépôt : Add file → Upload files, glisse TOUS les fichiers et dossiers du nouveau zip, accepte de remplacer les fichiers existants, puis Commit. **En V5.5, le dossier `js/app/` est nouveau** (8 fichiers : `1-core.js`, `2-aujourdhui.js`, `3-journal.js`, `4-plan.js`, `5-sport.js`, `6-marche.js`, `7-moi.js`, `8-main.js`) : glisse bien le dossier `js` entier. **`js/app.js` ne sert plus** : supprime-le du dépôt (ouvre-le sur GitHub → ⋯ → Delete file → Commit), sinon il reste en ligne pour rien (il ne gêne pas l'app). Fichiers changés : `index.html`, `styles.css`, `sw.js`, `LISEZMOI.md`, et dans `js/` : `engine.js`, `recipes.js`, `catalogue.js`, `catalogue-extra.js`, `sport.js`, `exercises.js`, `activity.js`, `device.js`. Les dossiers `tests/` et `captures/` ne servent pas à l'app sur l'iPhone (tu peux ne pas les envoyer). Ferme complètement l'app sur l'iPhone puis rouvre-la deux fois : la nouvelle version s'installe au 1er lancement et s'active au 2e. Tes données sont conservées. Dans Moi, la version affichée doit être **V5.5** ; au premier lancement, une bannière « Mise à jour V5.5 installée » s'affiche. Ensuite, fais les 9 tests du glissement (en haut de ce fichier).

## Sauvegarde

Bouton 💾 en haut de chaque écran, ou Réglages → **Exporter une sauvegarde** (tes photos sont incluses) → « Enregistrer dans Fichiers » (iCloud Drive). Pour restaurer : **Importer une sauvegarde**. Un rappel s'affiche si la dernière sauvegarde a plus de 7 jours.

## Widgets et rappels iPhone (V3.3, une seule fois, 2 minutes)

1. App Store : installe **Scriptable** (gratuit).
2. Dans Ma sèche : 🔔 (accueil) → « Installer en 2 minutes » → **Copier le script**.
3. Scriptable → **＋** → colle → renomme le script exactement **Ma seche** (sans accent).
4. Ma sèche → 🔔 → **Envoyer vers l'iPhone** → autorise les notifications dans Scriptable.
5. Écran d'accueil : appui long → Modifier → Ajouter un widget → Scriptable (petit ou moyen) → touche le widget → Script : **Ma seche**.

Après un changement de rappels ou une nouvelle semaine : 🔔 → Envoyer vers l'iPhone. Pour mettre à jour eau et calories sur le widget : ↻ Widget sur l'accueil.
