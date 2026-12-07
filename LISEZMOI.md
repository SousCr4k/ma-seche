# Ma sèche — V5.8

**V5.8** (doc d'audit à jour : onglet « À corriger (V5.8) », V57-01 à V57-07, puis l'onglet « Budget et eau (spec) » : l'eau EA-01 à EA-06 d'abord, puis le budget BU-01 à BU-08), **plus la fiche du scan refaite** (ta demande du 7 décembre : recherche quand le code est inconnu, mémorisation du code avec son poids, nombre et poids par unité, date au toucher, plusieurs lots sans rescanner). Rien n'a été retiré ; tes données V5.7 sont reprises telles quelles, sauf tes 7 rappels d'eau en série, remplacés par les rappels de bouteille (ceux que tu avais modifiés à la main sont gardés et signalés).

### À tester sur ton iPhone
**Les 9 tests du glissement** (inchangés). Si un test rate : **Moi → À propos → « Tester les gestes »**, refais le geste dans la zone grise et envoie-moi une capture.

1. Sur Aujourd'hui, glisser vers la gauche ouvre Journal ; vers la droite, rien (début de la suite), la page résiste et revient.
2. Glisser un peu en diagonale marche quand même.
3. Faire défiler une longue page de haut en bas ne change jamais de page.
4. Dans Plan, glisser passe de Repas à Recettes, Courses, Sport, puis Progrès.
5. Une ligne du journal se supprime toujours en glissant dessus, sans changer de page.
6. Les cartes d'exercices et les puces défilent toujours sur le côté.
7. Un menu ouvert : glisser dedans ne change rien derrière.
8. Le zoom à deux doigts marche toujours.
9. Avec « Réduire les animations » activé dans l'iPhone, la page change sans animation.

**Le test des zones à 44 px** :

10. Touche du pouce, sans viser, chacun de ces éléments : le lien « 🍳 commencer à … » d'Aujourd'hui, « Cuisiner en double », les titres de volets, les flèches ‹ › du Journal, les puces « 7 j / 30 j » de Progrès, une ligne de Mes goûts, les puces d'exercices pendant une séance, « Mangé » et une ligne du Stock (qui s'ouvre), Ouvert / Congeler / Perdu, « −1 » du scan, « C'est ça / Moitié / Plus rien » le dimanche. **Et, nouveau :** les − / ＋ et le nombre de la fiche du scan, les raccourcis de date (+3 j … Sans date), −1 j / +1 j, « Ne pas ajouter » et le petit lien « Ajouter quand même », « Bouteille vidée », « ½ bouteille », « Autre quantité », les − 5 € / ＋ 5 € du budget. Chacun doit répondre du premier coup, sans déclencher son voisin.

**Les tests du stock** (vraie caméra, vrai iOS) :

11. **Scan à la suite** : Plan → Courses → Stock → **Scanner**. Scanne 3 produits sans fermer : chaque produit déjà connu s'ajoute avec **« Ajouter au stock »** (2 gestes). Scanne deux fois le même : « +1 » sur la même fiche.
12. **Code inconnu** (un produit jamais scanné, absent d'Open Food Facts, ou en mode avion puis « Changer ») : la recherche s'ouvre avec **ta liste de courses en premier**. Tape « tom » : les tomates apparaissent. Choisis, mets **2** et **400 g**, « Total ajouté : 2 × 400 g = 800 g », ajoute. **Rescanne-le plus tard** : il est reconnu tout de suite, 400 g déjà rempli.
13. **Date au toucher** : sur une fiche, essaie « +7 j », puis « +1 j », puis le champ date (la roue d'iOS s'ouvre, sans clavier). Ensuite **« Ajouter un autre lot (autre date) »** : la fiche reste ouverte, choisis « +1 mois », ajoute. Dans Stock, deux lignes, deux dates. Le petit volet « Taper ou scanner le texte de la date imprimée » fonctionne toujours avec « Scanner le texte ».
14. **Ranger mes courses** (lundi, après Delhaize) : seule la course du jour s'affiche, une ligne par produit ; chaque scan coche sa ligne (✓, elle reste visible) et le compteur monte (« 1/18 rangée »).
15. **Rappel de 18 h** : un soir où quelque chose est en 🔴, une seule notification. Elle dit « À utiliser d'ici demain » seulement pour ce qui finit aujourd'hui ou demain (sinon « À manger vite »), et ne cite jamais un repas déjà passé.
16. **Restes cuits** : coche un souper « Cuisiné en double » : « Reste : … » apparaît dans Stock (🔴, 3 jours) et y reste jusqu'au dîner du lendemain ; coche ce dîner (réchauffé) : il disparaît ; annule : il revient.

**Nouveau, le test de l'eau par bouteille** :

17. 🔔 → **Rappels d'eau : Par bouteille**, bouteille de **1,5 L** → Envoyer vers l'iPhone. Un jour calme : **2 notifications** « 💧 Bouteille 1 vidée ? (1,5 L) » (vers 15 h 30 pour un réveil à 7 h 30 et un coucher à 23 h) et « Bouteille 2 » (vers 21 h 30), avec « Remplis la 2e à 0,85 L ». Pas de relance si tu n'as rien coché. Dans Aujourd'hui, **« Bouteille vidée »** ajoute exactement 1,5 L. Dans 🔔, plus d'avertissement « Limite iOS : 64 rappels ».

### Tests lancés avant livraison
Comme demandé, **pas de captures d'écran ni de scripts lents** cette fois. Lancés après la dernière modification :
- **Moteur (Node)**, séries rapides, toutes réussies : `parse` **166**, `coach` **367**, `sport` **16**, `sport55` **54**, `marche55` **35**, `stock57` **67 / 67**, et le nouveau **`budget58` : 140 / 140** sur 6 semaines par budget (`WEEKS=6`).
- **Navigateur** (iPhone simulé, Chrome, scripts courts) : restes cuits (`restes58`, nouveau, V57-01) **14 / 14** — le même test échoue sur la V5.7 (le reste disparaît dès le cochage), ce qui prouve qu'il attrape le défaut ; stock et scan (`scan58` = `scan57` + V57-02 à V57-07, adapté à la nouvelle fiche) **48 / 48** ; nouvelle fiche du scan **14 / 14** (code inconnu → recherche, autocomplétion, 2 × 400 g = 800 g, +7 j / +1 j, autre lot, code mémorisé avec son poids et reconnu au scan suivant, « Sans date », Bouteille vidée = +1 500 ml, au plus 21 rappels d'eau, aucune erreur JS) ; budget, Moi, Progrès, eau, rappels **9 / 9** ; heures des bouteilles vérifiées.
- **Pas relancés cette fois (lents)** : les longues séries du moteur (`lipides55` 1 448, `preferences` 3 716, `rotation` 3 743, `semaine` 18 885), le test de mise en page complet (49 écrans × 12 réglages, avec les nouveaux écrans), `swipe55`, les tests de migration et les captures avant / après. Ce qui a changé dans le moteur ne touche pas ces séries quand aucun budget n'est réglé (le budget est une recherche à part ; le seul changement commun est la carotte et le chou rouge rangés au frigo, 28 jours au lieu de 21, ce qui ne change aucune règle de rotation). Relance-les chez toi : `for t in lipides55 preferences rotation semaine; do node tests/$t.test.js; done` et `node tests/budget58.test.js` (30 semaines par budget, quelques minutes).

**Les 7 tests du budget** (`tests/budget58.test.js`) :
1. À 40, 45, 50, 55 et 60 € : **45, 50, 55 et 60 € tenus 6 semaines sur 6** (tickets max 44,97 / 49,50 / 54,74 / 58,19 €). **40 € : jamais tenu** sur ces 6 semaines : le moteur dit le minimum (**42 à 45 €**) et propose 45 €. Toutes les semaines, y compris celles proposées quand le budget est trop bas : protéines à 1,4 g de la cible au pire (marge 3 g), énergie à 2,3 % au plus, aucun repas au-dessus de 20 g de lipides, aucune journée au-dessus de 51 g.
2. 30 € : « À 30 €, je ne peux pas tenir tes protéines. Minimum : 44 €. Je te propose 45 €. » (chiffres de la semaine testée), et la semaine proposée garde la sèche.
3. Variété : au moins 4 protéines différentes, 2 poissons, 5 soupers différents, chaque semaine.
4. Changer le budget ne modifie pas la semaine validée (35, 120 et 30 € aux bornes ; 33 → 35 €).
5. Ticket = somme des paquets entiers moins le stock ; avec un produit déjà en stock, sa ligne disparaît ; « Courses terminées » range exactement les paquets du ticket, et il ne reste plus rien à acheter.
6. Les règles du profil tiennent à chaque budget : riz et couscous perlé au plus 1 souper, crevettes décochées jamais proposées, aucune amande.
7. Mise en page du sélecteur : écrit pour tenir les marges, les 44 px et les graisses (boutons de 44 px, gros chiffre en 800), **pas lancé** (test lent).

**Les 6 tests de l'eau** (vérifiés dans le navigateur) : (1) un jour calme avec 1,5 L donne 2 rappels aux heures du principe ; (2) un jour de séance : 2 rappels, la 2e bouteille plus remplie (1,25 L pour 2 750 ml) et « emmène-la à la séance » ; (3) 7 jours : 14 rappels d'eau (au plus 21) et 45 rappels en tout sur les 64 permis, plus de message de limite ; (4) « Bouteille vidée » ajoute exactement la taille de la bouteille ; (5) une bouteille de 2 L passe à 1 rappel un jour à 2 L ; 1 L en donne 3 un jour à 2 350 ml ; (6) après migration, plus aucun rappel « 💧 Eau : 300 ml ».

### V57-01 — Les restes cuits restent dans le stock (important)
- Cocher un souper « Cuisiné en double » ne « mange » plus le dîner de demain (c'est ce qui consommait le « Reste » à peine créé). Les ingrédients des 2 portions sont retirés une seule fois, au souper ; le lot **« Reste : … » (🔴, 3 jours)** reste dans Stock.
- Il part **quand le dîner de demain est coché**, en mode réchauffé comme en « Cuisiné à l'instant » ; annuler ce dîner le remet (même quantité, même date). Annuler le souper le retire et rend les ingrédients. Souper en « 1 portion » : pas de reste.

### V57-02 à V57-07
- **V57-02** : une alerte de régime (amandes…) a un gros bouton **« Ne pas ajouter »** ; « Ajouter quand même » devient un petit lien gris dessous (44 px de haut). Pareil dans « Ajouter » du stock.
- **V57-03** : le rappel de 18 h dit **« À utiliser d'ici demain »** seulement pour ce qui finit aujourd'hui ou demain, sinon **« À manger vite »** ; « Prévu » regarde à partir de demain (plus de repas déjà passé) ; sans repas prévu : « Pas de repas prévu : touche « Trouver un souper » dans Stock. ».
- **V57-04** : « Ranger mes courses » montre **la course du jour** (lundi : course 1, jeudi : course 2, un autre jour : celle choisie dans Courses), **une ligne par produit** (plus de doublons), la liste est figée pendant la séance : une ligne rangée **reste visible avec ✓** et le **compteur monte**. Message accordé : « Banane rangée », « Œufs rangés ».
- **V57-05** : au-delà d'un an, **« plus d'un an »** et la date avec l'année (« déc. 2028 »).
- **V57-06** : une ligne du stock fermée fait **≈ 64 px** : nom, quantité, pastille et **« Mangé »** ; un toucher sur la ligne ouvre la date et **Ouvert / Congeler / Perdu sur une seule rangée, de même largeur**.
- **V57-07** : (a) « 450 g de carottes » s'affiche **450 g** (l'unité que tu as tapée) ; (b) « une sauce maison » = **1 portion** ; (c) l'écran s'appelle **« Scanner »** hors du mode Ranger ; (d) « −1 » fait 44 × 44 px. Au passage : carottes et chou rouge vont **au frigo** (3 à 4 semaines), plus au placard.

### La fiche du scan, refaite (ta demande)
- **Code inconnu** (ni appris, ni sur Open Food Facts) : une **recherche instantanée** s'ouvre, avec autocomplétion. En premier, **les articles de ta liste de courses** encore à acheter (ex. les tomates pelées que l'app t'a demandées ; en mode Ranger, ceux de la course pas encore rangés), puis **tous les articles de l'app** (catalogue, ingrédients des recettes, produits à toi), et **« Créer « … » »** si l'article n'existe vraiment pas (une question : frais, sec, surgelé, conserve, reste cuit). Le même écran sert pour « Autre » (cas 2) et pour **« Pas le bon article ? Changer »**, sous chaque fiche.
- **Mémorisation** : à l'ajout, le code est enregistré avec **l'article et le poids (ou volume) par unité** (`codes[EAN] = { id, u }` dans tes données) ; au prochain scan du même produit, la fiche s'ouvre directement, poids rempli, même sans réseau. Les codes appris en V5.7 restent reconnus.
- **Nombre et poids** : **Nombre** avec − / ＋ et saisie directe (clavier numérique, 1 par défaut, ×3), **Poids par unité** (g, ou ml pour un liquide) pré-rempli quand il est connu (code appris, Open Food Facts, catalogue) et marqué « à vérifier » sinon, et **« Total ajouté : 2 × 400 g = 800 g »** recalculé pendant que tu tapes.
- **Date au toucher** : raccourcis **Estimée, +3 j, +7 j, +14 j, +1 mois, +6 mois, Sans date** (longue conservation), un **sélecteur de date natif** (la roue d'iOS, sans clavier) avec **−1 j / +1 j**, puis « À consommer jusqu'au » ou « De préférence avant ». Le champ texte « 15.12.2026 » + « Scanner le texte » reste disponible dans un petit volet. Le même sélecteur est dans **Stock → Ajouter**.
- **Plusieurs lots** : **« Ajouter un autre lot (autre date) »** enregistre le lot et garde la fiche ouverte pour le même article (nombre remis à 1, date à choisir), sans rescanner.
- Rien ne change pour un code connu en mode Ranger : il est rangé tout de suite (sauf alerte de régime, ou poids inconnu : la fiche s'ouvre).

### L'eau par bouteille (EA-01 à EA-06)
- **Un rappel par bouteille**, à l'heure où elle devrait être vide : « 💧 Bouteille 1 vidée ? (1,5 L) ». Taille de 0,5 à 2 L (pas de 0,25), dans 🔔 → **Rappels d'eau** (par bouteille, ou aucun), avec l'aperçu du jour (« 2 350 ml = 1 bouteille + 0,85 L. Bouteille 1 vide vers 15 h 30, bouteille 2 vers 21 h 30 »).
- **Les heures** : on boit entre réveil + 30 min et coucher − 1 h 30, 60 % du volume dans la première moitié (arrondi au quart d'heure). Pour 7 h 30 / 23 h et 2 350 ml, le principe donne 15 h 30 et 21 h 30 (l'exemple de l'onglet disait « vers 15 h » et « vers 21 h »).
- **La bouteille partielle** : « Remplis la 2e à 0,85 L (un peu plus de la moitié) » ; jour de séance ou de grosse marche : presque pleine, et « emmène-la à la séance ». (0,85 L dans 1,5 L, c'est un peu plus de la moitié, pas « au tiers » comme l'écrivait l'onglet ; l'app calcule le bon mot.)
- **Aujourd'hui** : « **Bouteille vidée ✓** » (+ la taille de ta bouteille), « **½ bouteille** », « **Autre quantité** » (250, 330, 500, 750 ml ou ta valeur, et − 250 ml). La barre dit « 1 bouteille sur 1,6 ». Quand l'heure d'une bouteille est passée, la carte s'entoure et demande « Bouteille 1 vidée ? ».
- **Migration** : les 7 anciens rappels d'eau disparaissent ; ceux que tu avais modifiés (titre, texte ou heure fixe) sont gardés, avec une note. Au plus 4 rappels par jour (petite bouteille : un toutes les 2 bouteilles). Pas de relance (EA-06).
- **Limite honnête** : toucher la notification **ne peut pas ouvrir l'app installée directement sur le bouton** : iOS ouvre Scriptable, et un lien web ouvrirait Safari, dont les données sont séparées de celles de l'app de l'écran d'accueil. À la place, la carte d'Aujourd'hui t'attend avec « Bouteille 1 vidée ? ».

### Le budget par tranches de 5 € (BU-01 à BU-08)
- **BU-01** : un sélecteur **− 5 € / ＋ 5 €** (de 30 à 120 €) en haut de **Plan → Courses** et dans **Moi → Ma cuisine et mes courses**, avec l'équivalent par mois (× 4,33 : 50 € ≈ 217 €) et, en petit, le minimum tenable de la semaine. Départ : ton champ « Budget de la semaine ».
- **BU-02** : le budget compte ce que tu paies à la caisse pour la semaine (course du lundi + du jeudi), en **paquets entiers moins ton stock encore bon**, stock de base compris (ce que tu as marqué « j'en ai » ne compte pas). Gros réassort : si la semaine d'avant en avait un (plus de 6 €), le moteur préfère une semaine qui n'en demande pas.
- **BU-03** : quand la semaine est générée (ou sur demande, tant qu'elle est proposée), le moteur tire **jusqu'à 120 semaines** qui respectent toutes les règles, calcule le **ticket réel** de chacune, et garde : ta semaine proposée si elle tient, sinon la plus variée qui tient (favoris d'abord). Environ 1 seconde.
- **BU-04** : protéines (125 à 130 g), énergie de la phase, lipides (20 g par repas, 51 g par jour), riz, couscous perlé, 2 poissons, viande rouge, aliments décochés : **jamais assouplis**. Trop bas : « À 35 €, je ne peux pas tenir tes protéines. Minimum : 44 €. Je te propose 45 €. », avec un bouton « Passer à 45 € ».
- **BU-05** : les leviers, dans l'ordre : les soupers les moins chers (crevettes et cabillaud partent d'abord), puis des plats qui reviennent plus tôt (seule la semaine d'avant reste interdite), puis 2 déjeuners et 2 collations parmi les moins chers de tes plats actifs, qui alternent (les paquets se partagent). L'app montre ce qui a changé, par exemple (semaine testée, 68,55 € → 46,56 €) : « Pour 50 € : cabillaud → pangasius (−7,64 €), fruits rouges en moins (−3,69 €), pain complet en moins (−3,15 €), œufs : plus petit paquet (−1,40 €)… ».
- **BU-06** : « Ta semaine est prête » affiche « **48,70 € sur 50 €** », avec **− 5 € / ＋ 5 €** pour voir l'effet sans rien changer, puis « Choisir 45 € pour cette semaine » si tu veux. Changer le budget ne modifie **jamais** la semaine validée : il sert à la prochaine semaine, ou à la semaine encore proposée sur demande.
- **BU-07** : le ticket affiche « **dont 6 € de prix estimés** » (en gris) ; les prix que tu as relevés comptent comme vrais (le badge « prix à vérifier » disparaît déjà pour eux).
- **BU-08** : « **Total de mon ticket** » dans Courses ; l'app compare avec l'estimation d'avant tes courses, apprend l'écart moyen (6 derniers tickets, borné à −15 % / +25 %) et le corrige partout. **Progrès → Bilans** : les courses par semaine (vrai ticket, ou estimation en gris) et la moyenne des 4 dernières semaines face au budget.
- **Ce que donne chaque tranche** (moteur, frais de zéro, stock de base au kot) : 45 à 60 € tenus ; 40 € pas encore (minimum 42 à 45 € selon la semaine) — tes tickets diront la vérité, le champ « Total de mon ticket » sert à ça.

### Pas fait, ou en partie
- Captures avant / après, test de mise en page complet, longues séries du moteur, glissement et migration : **pas relancés cette fois** (tu m'as demandé d'éviter les scripts lents et les captures).
- Ouvrir l'app installée depuis la notification d'eau : impossible sur iPhone pour une web app (voir plus haut).
- Budget à 40 € : le moteur ne le tient pas avec les plats actuels ; il le dit et propose 45 €.
- Gros réassort (BU-02) : une préférence du moteur, pas une interdiction stricte.

### À faire de ton côté
- 🔔 → **Envoyer vers l'iPhone** (les rappels d'eau changent).
- Choisis ton budget (Plan → Courses) ; dimanche, regarde « Ta semaine est prête » et essaie − 5 € / ＋ 5 €.
- Après tes courses : « **Total de mon ticket** » (2 ou 3 tickets suffisent pour que la correction serve).
- Les tests 1 à 17 plus haut, et les longues séries du moteur chez toi.

### Ce qui a changé, fichier par fichier
- **js/app/10-budget.js** (nouveau) : sélecteur du budget (Courses, Moi), semaine proposée refaite pour le budget, ticket estimé (dont prix estimés), message du minimum, aperçu − 5 € / ＋ 5 € de « Ta semaine est prête », « Total de mon ticket » et historique, carte « Courses par semaine » de Progrès.
- **js/engine.js** : budget (`budgetSearch`, `weekTicket`, `ticketFactor`, `budgetChanges`, `budgetMsg`, `budgetSet`, `ticketPacks`, `budgetCheapPicks`, `budgetPickSets`) ; déjeuners et collations choisis pour le budget (`budPick`, après ton choix de « Ma semaine » et le stock à finir).
- **js/stock.js** : code appris avec son poids par unité (`codeUnit`, `learnCode`), lots « sans date », unité tapée (g, kg, l…) et portions, « plus d'un an ».
- **js/shelf.js** : carottes et chou rouge au frigo (28 jours ; 14 au placard).
- **js/app/9-stock.js** : nouvelle fiche du scan (recherche avec la liste de courses d'abord, créer, changer d'article, nombre, poids par unité et total, date au toucher, autre lot) ; même sélecteur de date dans « Ajouter » ; restes cuits (V57-01) ; « Ne pas ajouter » (V57-02) ; rappel du soir (V57-03) ; Ranger : course du jour, lignes fusionnées, ✓, compteur, accord (V57-04) ; dates au-delà d'un an (V57-05) ; lignes compactes (V57-06) ; unités, portions, titre « Scanner » (V57-07).
- **js/app/3-journal.js** : souper en double sans « manger » le dîner de demain ; réchauffé = le lot « Reste » sort du stock (V57-01).
- **js/app/4-plan.js** : `markConsumed` à part ; budget en haut de Courses, ticket, « Ta semaine est prête » avec le budget ; la semaine générée tient le budget.
- **js/app/7-moi.js** : rappels par bouteille (`waterBottlePlan`, `waterBottleReminders`), réglage « Rappels d'eau », migration des 7 anciens rappels, filtre du coucher ; budget dans Moi ; courses par semaine dans Progrès.
- **js/app/2-aujourdhui.js** : carte Hydratation en bouteilles, « Autre quantité ».
- **js/app/1-core.js** : version **5.8.0** et bannière ; actions de l'eau ; estimation figée avant « Courses terminées » ; budget appliqué à la nouvelle semaine.
- **js/app/8-main.js** : actions du budget branchées.
- **styles.css** : lignes du stock compactes, lien « Ajouter quand même », fiche du scan (nombre, poids, date), hydratation, budget.
- **index.html** : charge `js/app/10-budget.js`. **sw.js** : cache `ma-seche-v5.8.0`, avec le nouveau fichier.
- **tests/budget58.test.js** (nouveau) ; **LISEZMOI.md** : cette section.
- Pas changés : manifest, catalogue, recettes, coach, sport, marche, scanner, script Scriptable, icônes.

---

## Rappel : V5.7

**V5.7** (doc d'audit à jour : onglet « À corriger (V5.7) », V56-01 à V56-03, puis la nouvelle fonction de l'onglet « Stock intelligent (spec) », ST-10 à ST-41, faite dans l'ordre de travail de l'onglet : stock en lots avec la table de conservation et la migration → saisie → écran Stock en 4 couleurs → scan continu et ses 9 cas → inventaire du dimanche → restes cuits → rappel du soir). Tes données V5.6 sont reprises : **ton stock passe tout seul en lots**, un lot par produit, sans perdre un gramme ni une date (testé). Rien n'a été retiré : le stock, le bandeau « À utiliser vite », « Finir mes restes », la liste de courses qui retire ce que tu as, le lecteur de codes-barres, la recherche Open Food Facts et l'alerte de régime (amandes, lait avec lactose, champignons…) sont toujours là, et branchés sur le nouveau stock.

### À tester sur ton iPhone
**Les 9 tests du glissement** (inchangés). Si un test rate : **Moi → À propos → « Tester les gestes »**, refais le geste dans la zone grise et envoie-moi une capture.

1. Sur Aujourd'hui, glisser vers la gauche ouvre Journal ; vers la droite, rien (début de la suite), la page résiste et revient.
2. Glisser un peu en diagonale marche quand même.
3. Faire défiler une longue page de haut en bas ne change jamais de page.
4. Dans Plan, glisser passe de Repas à Recettes, Courses, Sport, puis Progrès.
5. Une ligne du journal se supprime toujours en glissant dessus, sans changer de page.
6. Les cartes d'exercices et les puces défilent toujours sur le côté.
7. Un menu ouvert : glisser dedans ne change rien derrière.
8. Le zoom à deux doigts marche toujours.
9. Avec « Réduire les animations » activé dans l'iPhone, la page change sans animation.

**Le test des zones à 44 px** (inchangé) :

10. Touche du pouce, sans viser, chacun de ces éléments : le lien « 🍳 commencer à … » d'Aujourd'hui, « Cuisiner en double », les titres de volets (Préparation, Astuce, Options, Règles de sécurité, Mon ancien programme), les flèches ‹ › du Journal, les puces « 7 j / 30 j » de Progrès, une ligne de Mes goûts, les puces d'exercices pendant une séance. **Et, nouveau : les 4 boutons d'une ligne du Stock (Mangé, Ouvert, Congeler, Perdu), les boutons − / ＋ / ×3 de la fiche du scan, « C'est ça / Moitié / Plus rien » le dimanche.** Chacun doit répondre du premier coup, sans déclencher son voisin.

**Nouveau, 5 tests du stock que mon simulateur ne peut pas faire** (vraie caméra, vrai iOS) :

11. **Scan à la suite** : Plan → Courses → Stock → **Scanner**. Scanne 3 produits sans fermer : la caméra reste ouverte, chaque produit déjà connu s'ajoute avec **OK** (2 gestes). Scanne deux fois le même : « +1 » s'affiche, une seule ligne.
12. **Date imprimée** : Stock → Ajouter → cherche « skyr » → touche le champ **« Date imprimée »**, touche-le une 2e fois et choisis **« Scanner le texte »** (ou l'icône du même nom au-dessus du clavier), vise la date du pot. La ligne au-dessus doit dire « Date : 15 déc. · imprimée (limite) ».
13. **Ranger mes courses** (lundi, après Delhaize) : depuis la carte d'Aujourd'hui, scanne chaque produit en le rangeant. Chaque scan coche une ligne de ta liste. La 2e semaine, ces produits doivent être reconnus sans réseau.
14. **Sans réseau** : mode avion, scanne un produit déjà appris (reconnu) puis un nouveau (« À identifier », la caméra continue). Coupe le mode avion : le code se complète tout seul.
15. **Rappel de 18 h** : après avoir recopié le script Scriptable (voir « Mettre à jour l'app »), 🔔 → Envoyer vers l'iPhone. Un soir où quelque chose est en 🔴, **une seule** notification vers 18 h (« 🧺 Demain à utiliser : … »). Un soir sans rien d'urgent : aucune.

### Tests lancés avant livraison
Tous relancés après la dernière modification.

**Tests du moteur (Node)**, y compris les tests longs, tous réussis : `parse` **166**, `coach` **367**, `sport` **16**, `sport55` **54**, `marche55` **35**, `lipides55` **1 448**, `preferences` **3 716**, `rotation` **3 743**, `semaine` **18 885**, et le nouveau **`stock57` : 67 / 67**.

**Les 12 tests du stock de l'onglet** (et où ils tournent) :
1. Sardines : boîte fermée ⚪ Stock, ouverte 🔴 à 2 jours — `stock57`.
2. Pommes 🟢 (3 semaines), bananes 🔴 — `stock57`.
3. La date imprimée l'emporte sur l'estimation, plus lointaine (poulet) comme plus proche (skyr) — `stock57`.
4. « 6 œufs, 4 pommes, 2 skyr » donne 3 lignes justes (6 œufs, 4 pommes = 560 g, 2 pots de skyr **sans lactose**) ; aussi « une barquette de poulet, 3 boîtes de sardines, 450 g de carottes, une sauce maison » (la sauce maison part en hors catalogue), et une faute (« pome ») — `stock57`.
5. Deux lots de skyr : « Mangé » prend le plus ancien, annuler le remet dans le bon lot — `stock57`.
6. Un souper fait en double crée « Reste : … » valable 3 jours — `stock57`, et dans l'app (`scan57`) : cocher le souper crée le reste, le décocher le retire et rend les ingrédients.
7. La migration d'un stock V5.6 ne perd rien (lots, grammes, dates, code-barres déjà lié) — `stock57`, et dans le navigateur (`migr57`, **14 / 14**) : journal, semaine, sport, pesées et profil identiques à ce que fait la V5.6 de la même sauvegarde, migration faite une seule fois.
8. La liste de courses ne déduit pas un lot périmé — `stock57`, **sur la vraie liste de la semaine** : un lot périmé n'enlève rien, un lot encore bon couvre la ligne.
9. Code connu en 2 gestes au plus (le scan + OK), sans réseau — `scan57`.
10. Des bananes à finir mardi : un déjeuner ou une collation à la banane lundi ou mardi, les soupers et les règles de la semaine inchangés ; pour les soupers, un poivron à finir place un souper au poivron avant mardi soir et toutes les règles tiennent ; sans stock, la même semaine qu'avant — `stock57`.
11. Dates : 15.12.2026, 15/12/26, 12.2026, fin 12.2026 (et « À consommer jusqu'au 20.12.2026 », 15.12 sans année ; 31.02.2027 refusé) — `stock57`.
12. Les nouveaux écrans passent le test de mise en page (ci-dessous).

**Les 6 tests du scan** (`scan57`, navigateur, **30 / 30**) : (a) code appris reconnu sans réseau ; (b) code inconnu sans réseau → « À identifier », caméra ouverte, complété au retour du réseau ; (c) produit à amandes : alerte rouge **avant** l'ajout, rien n'est ajouté tant que tu n'as pas choisi, un autre scan ne l'ajoute pas par erreur ; (d) même code deux fois : +1 sur la même ligne, « −1 » pour annuler, « ×3 » ; (e) mode « Ranger » : le scan coche la bonne ligne et apprend le code ; (f) 2 gestes au plus. Plus : gestes Ouvert / Moitié / zones de 44 px, rappel de 18 h (une notification par soir au plus, aucune par produit, aucune s'il n'y a rien d'urgent). Et le rapprochement d'un produit scanné avec le catalogue (`stock57`) : « Blanc de poulet » → poulet, « Amandes grillées salées » → amandes (avec l'alerte), mais « Sauce tomate basilic » ou « Pesto » → produit à toi.

**Test automatique de mise en page** (`layout57`, reprend `layout56`) : **49 écrans et menus** (les 40 de la V5.6 + 9 du stock : Stock, Stock filtré, Ajouter par une phrase, Ajouter un produit avec sa date, scan d'un code connu, scan d'un code inconnu, Ranger mes courses, inventaire du dimanche, Aujourd'hui avec le stock), tous les volets ouverts, à **320, 375 et 393 px**, **2 polices** (celle de l'app et DejaVu Sans) × **2 tailles** (normale et 135 %). Il contrôle comme avant les dépassements, placeholders, **marges** (6 px, 8 px dans un rond), anneau, unités, milliers, **graisses** (h1 800, h2 700) et **zones de 44 px**, et **4 contrôles nouveaux** : **onglet** (aucun libellé d'onglet sur deux lignes), **quantité** (la quantité d'un ingrédient tient sur une ligne), **paire** (« Lipides » jamais séparé de sa valeur), **fine** (pas d'espace fine dans un gros titre).
- **V5.7 : 0 partout**, sur les 49 écrans × 12 réglages. **Zones sous 44 px : 0**, sur tous les écrans, volets compris.
- Les mêmes 4 contrôles lancés sur la **V5.6** (8 écrans concernés, 12 réglages) trouvent bien les défauts : 110 onglets sur deux lignes, 340 quantités coupées, 31 paires séparées, 48 espaces fines dans les gros titres. Le test attrape donc ce que tu as vu.

**Autres tests navigateur** (iPhone simulé, Chrome ; ces scripts tournent dans mon environnement de test, ils ne sont pas dans le zip) : glissement (`swipe55`) **14 / 14** ; migration V5.4 (`migr56`) **6 / 6** ; V5.5 (`ui_v55`) **62 / 62** ; V5.4 (`ui_v54`) **60 / 60** et V5.3 (`ui_v53`) **37 / 37** (deux contrôles anciens lisaient « 20 min » et « 0,8 %/sem. » avec une espace normale : ils lisent maintenant l'espace insécable ; ils échouaient aussi sur la V5.6) ; démarrage avec stock (`smoke57`) sans erreur JS.

### Captures avant / après
Dans `captures/avant-apres/`, 14 images (à gauche la V5.6, à droite la V5.7, même journée, iPhone 15) : les 5 écrans retouchés (Courses, Sport, fiche repas, Journal, Aujourd'hui) et les 9 écrans nouveaux du stock (à gauche : « n'existait pas », sauf l'écran Stock et Aujourd'hui). Les captures seules sont dans `captures/avant/` et `captures/apres/`. La caméra est simulée (le fond vert) : sur ton iPhone, c'est l'image de la caméra.

### V56-01 — Onglets sur une ligne
- Libellés courts : **« Produits »** (au lieu de Catalogue, dans Courses) et **« Séance »** (au lieu d'Entraînement, dans Sport).
- Césure désactivée et texte sur une seule ligne pour tous les onglets (`.seg`).
- Test automatique « onglet » à 320, 375 et 393 px (plus haut).

### V56-02 — La quantité sur une ligne dans la fiche d'un repas
- À droite, **seulement la quantité courte**, sur une ligne : « 75 g », « 5 g », « 1 c. à café », « 1 pincée ». **Les précisions passent en petit gris sous le nom** : « 3 tranches », « ≈ 1 c. à café », « sec · ≈ 180 g cuit », « rase (eau) + 2 pincées ».
- Partout où il y a une liste d'ingrédients : les repas (Plan → Repas), la fiche recette et le mode cuisine (étapes comprises).

### V56-03 — Libellé et valeur ensemble, espace visible dans le grand titre
- **Paires insécables** : « Lipides 39 g », « Protéines 0 / 128 g », « Glucides 0 g » ne se séparent plus (dans le code et par le passage typographique, pour tous les libellés de macros, kcal, eau, poids, pas).
- **Grand titre** (« Encore 1 650 kcal », gros chiffres de l'anneau) : **espace insécable normale** pour les milliers, au lieu de l'espace fine qu'on ne voyait pas. Ailleurs, l'espace fine reste.

### Le stock intelligent (ST-10 à ST-41)
**Où** : Plan → Courses → **Stock** (et la carte « Ranger mes courses » sur Aujourd'hui le lundi et le jeudi).

**1. Le stock en lots (ST-01 à ST-04, ST-23)**
- Chaque achat est un **lot** : produit, quantité, date d'achat, **date limite**, type de date, lieu (frigo, placard, congélateur), ouvert ou non, cuit ou non, d'où il vient (courses, scan, phrase, reste…). Deux pots de skyr achetés à 4 jours d'écart = deux lignes, deux dates.
- **3 niveaux de date** : la **date imprimée** si tu la donnes (« limite » = à consommer jusqu'au, « préférence » = de préférence avant), sinon **estimée** par la table de conservation, sinon un **défaut prudent** (5 jours pour un frais inconnu, 30 jours pour un sec inconnu). Affichage : « 15 déc. · imprimée (limite) », « ≈ 20 déc. · estimée ».
- **Table de conservation** (nouveau fichier `js/shelf.js`, elle remplace l'ancienne table de `engine.js`) avec les valeurs de l'onglet : viande crue 1-2 j au frigo, 3 mois au congélateur ; restes cuits 3 j ; boîte ouverte 2 j ; bananes 2-3 j ; épinards, brocoli frais 3-4 j ; skyr selon la date, 2-3 j une fois ouvert ; courgettes, poivrons 5-7 j, coupés 2 j ; tofu ouvert 3 j ; pain 3-4 j ; pommes 3 semaines (4 à 6 au frigo) ; agrumes ~2 semaines ; racines 3 à 6 semaines ; œufs ~3 semaines, durs 1 semaine ; conserves fermées des années ; secs 1 à 2 ans ; surgelés 3 à 6 mois, décongelé = à manger dans la journée. Huile, épices, sel, condiments : **stock de base**, sans date.
- **Migration** : à l'ouverture, ton ancien stock devient un lot par produit (date d'achat et date saisie gardées, code-barres déjà lié appris). L'ancien stock par produit reste tenu à jour pour le reste de l'app.
- **Mangé** prend toujours le lot le plus ancien d'abord (FIFO).

**2. Ajouter (ST-11, ST-12, ST-14, ST-15)**
- **Une phrase** : « 6 œufs, 4 pommes, 2 skyr, une barquette de poulet, 450 g de carottes », tapée ou dictée (micro du clavier). L'app comprend les nombres en lettres, les unités naturelles (pièces, pots, boîtes, barquettes, tranches, g, kg), les fautes légères et les pluriels, et préfère le produit que tu achètes d'habitude (skyr → skyr **sans lactose**). Tu vois « Ce que j'ai compris » avant d'ajouter, ligne par ligne, avec une croix pour retirer.
- **Hors catalogue** : « une sauce maison » devient un produit à toi ; une seule question : frais, sec, surgelé, conserve ou reste cuit, qui donne la durée.
- **Un produit à la fois** : recherche tolérante, −/＋ en unités naturelles (« 2 pots », « 6 œufs »), lieu, et le champ **« Date imprimée »** : il comprend 15.12.2026, 15/12/26, 12.2026, « fin 12.2026 », et même « À consommer jusqu'au 20.12.2026 » recopié par **« Scanner le texte »** d'iOS. La ligne au-dessus se met à jour pendant que tu tapes (ou dit « je ne comprends pas »).
- **Courses terminées** (liste de la semaine ou du mois) range tout ce que tu as coché avec sa **date estimée** et son lieu. Les fruits et légumes en vrac (sans code-barres) entrent ainsi, ou par une phrase.

**3. L'écran Stock en 4 couleurs (ST-20 à ST-26)**
- 🔴 **Vite** (3 jours ou moins), 🟠 **Cette semaine** (4-7 j), 🟢 **Tient** (8-28 j), ⚪ **Stock** (plus d'un mois). Toujours **la couleur + un mot + un nombre** (« Vite · demain », « Tient · 21 jours »), ton neutre.
- En haut, **« À manger en premier »** (5 au plus) avec **« ça ira dans : Souper de jeudi »** quand un repas prévu l'utilise, sinon **« Trouver un souper »** (qui ouvre « Finir mes restes »).
- Filtres **Tout / Frigo / Placard / Congélateur** et recherche.
- Sur chaque ligne, **4 gestes de 44 px** : **Mangé**, **Ouvert** (la date se raccourcit : boîte ouverte 2 j, skyr 2-3 j…), **Congeler** (3 mois, 6 pour un poisson maigre ; « Décongelé » au congélateur), **Perdu**.
- **Perdu** : un compteur neutre en bas (« 1 produit perdu ce mois, ≈ 1,70 € : de quoi ajuster la taille des courses »), sans reproche.
- **Stock de base** (huile, épices, sel, riz, pâtes, flocons) dans un volet, sans dates : **« Presque fini »** l'ajoute à ta prochaine liste.

**4. Le scan continu (ST-10, ST-16) et ses 9 cas**
- **Plan → Courses → Stock → Scanner** (ou **Ranger mes courses**). La caméra reste ouverte : tu scannes, la fiche s'affiche en bas (photo, nom, quantité « 1 paquet », lieu, date estimée), **un toucher sur OK**, et tu vises le suivant. Viser le produit suivant valide aussi la fiche en cours (sauf alerte de régime).
- Cas 1 **code connu** (déjà scanné, ou lié au catalogue) : la fiche s'ouvre directement, **2 gestes**, **sans réseau**.
- Cas 2 **code inconnu trouvé sur Open Food Facts** : « C'est « Skyr sans lactose » ? **Oui / Autre** ». Oui mémorise le lien code → produit pour toujours. Le rapprochement est plus strict qu'un simple mot en commun : « Sauce tomate basilic » n'est pas pris pour des haricots à la tomate.
- Cas 3 **trouvé mais pas au catalogue** (une sauce, un pesto) : produit à toi, avec le nom, le contenu et la catégorie d'Open Food Facts, qui choisissent la durée.
- Cas 4 **inconnu d'Open Food Facts** : « Comment ça s'appelle ? » et une seule question (frais, sec, surgelé, conserve, reste cuit). Le code est mémorisé.
- Cas 5 **pas de réseau** : le code part dans « **À identifier** », la caméra continue ; les fiches se complètent quand le réseau revient (un bandeau le dit dans Stock).
- Cas 6 **code abîmé** : « **Taper le code** » (clavier numérique) et « **Chercher par nom** » sous la caméra.
- Cas 7 **même code deux fois** : « +1 » au lieu d'un doublon, avec « −1 » pour annuler, et un bouton **×3**.
- Cas 8 **régime** : la même alerte qu'avant (amandes, lait avec lactose, champignons, thon, charcuterie) **avant** l'ajout ; le bouton devient « Ajouter quand même ». Jamais par erreur : un autre scan n'ajoute pas un produit en alerte.
- Cas 9 **« Ranger mes courses »** : ta liste de la semaine s'affiche sous la caméra ; chaque scan coche la ligne la plus proche **et apprend le code**, sans question. Après 2 courses, presque tout est reconnu.
- Raccourci **« Ranger mes courses »** sur Aujourd'hui le **lundi et le jeudi** (tes jours de courses).

**5. L'inventaire du dimanche (ST-13)**
- Le dimanche, dans la carte « Ta semaine est prête » (Plan → Repas), et à tout moment dans Stock (« Ce qu'il me reste ») : **« Qu'est-ce qu'il te reste ? »**. Ce que tu as acheté, moins les repas cochés, en commençant par ce que j'ai estimé à la baisse. **Un toucher par ligne** : ✓ C'est ça / Moitié / Plus rien.

**6. Les repas et le stock (ST-30 à ST-34)**
- **Le moteur départage avec le stock** (ST-30) : à règles égales, un produit à finir est placé avant sa date (bananes à finir mardi → déjeuner ou collation à la banane lundi ou mardi ; un poivron à finir → souper au poivron avant). Les règles (Ebly, riz, couscous perlé, poisson, jeudi frais…) passent toujours avant.
- **Liste de courses** (ST-31) : elle déduit seulement les lots **encore bons le jour où le produit sert**.
- **Restes cuits** (ST-32) : un souper fait en double crée **« Reste : Curry de poulet »**, valable **3 jours**. Le manger au dîner du lendemain le retire ; après 3 jours, un message te prévient.
- **Mangé ✓** (ST-33) met le stock à jour, produits hors catalogue compris ; annuler remet exactement dans les mêmes lots.
- **Ta semaine est prête** (ST-34) : la carte du dimanche ajoute « **À finir cette semaine :** bananes (mardi, déjeuner de mardi), épinards (mercredi)… », avec le repas prévu pour chacun quand il y en a un.
- Le bandeau **« À utiliser vite »** d'Aujourd'hui a un bouton **« Voir le stock »**.

**7. Le rappel du soir (ST-40, ST-41)**
- **Une seule notification par soir, vers 18 h, seulement s'il y a quelque chose en 🔴** : « 🧺 Demain à utiliser : bananes, épinards. Prévu : souper de mercredi. ». Aucune s'il n'y a rien d'urgent, **jamais une par produit**.
- Elle passe par **Scriptable**, comme tes rappels 🔔 (une web app iPhone ne peut pas envoyer de notification sans serveur). Elle est préparée pour les 3 prochains soirs et mise à jour à chaque « Envoyer vers l'iPhone » **et** à chaque « ↻ Widget ». Un interrupteur dans 🔔 la coupe.
- Elle est envoyée à part des rappels réguliers : un ancien script Scriptable l'ignore (au lieu d'en faire un rappel quotidien). **Recopie le script** une fois pour l'avoir.

### Pas fait, ou en partie
- **Lecture de la date par l'appareil photo dans l'app** : non, comme demandé. Le champ « Date imprimée » + « Scanner le texte » d'iOS fait le travail.
- **Codes EAN-8** (petites boîtes) : le lecteur maison lit EAN-13 et UPC-A ; pour les autres, « Taper le code ».
- **Vrac** (fruits et légumes sans code-barres) : par une phrase ou par « Courses terminées ».
- **Rappel du soir** : il dépend de Scriptable et de ton dernier envoi. S'il n'est pas renvoyé, il peut annoncer un produit déjà mangé (il est préparé pour 3 soirs au plus pour limiter ça).
- **Photo de la fiche du scan** : la vignette du produit de l'app ; un produit à toi n'a pas de photo (je ne télécharge pas les photos d'Open Food Facts : l'app reste légère et marche hors ligne).
- **« Perdu »** : la valeur en euros vient du prix du catalogue ; un produit à toi compte sans montant.
- **Vraie caméra, « Scanner le texte » et notification** : pas testables dans mon simulateur (caméra simulée), d'où les tests 11 à 15 sur ton iPhone.
- Le reste ne change pas : pas de GPS écran verrouillé (mode poche, ou Strava puis import `.gpx`), pas de position en direct pour « Prévenir », prix estimés marqués « prix à vérifier », recettes calculées mais pas cuisinées.

### À faire de ton côté
- **Recopier le script Scriptable** (🔔 → Installer en 2 minutes → Copier le script, colle-le à la place de l'ancien), puis 🔔 → **Envoyer vers l'iPhone**.
- Les **9 tests du glissement**, le **test des zones à 44 px** et les **5 tests du stock** (plus haut).
- Lundi : **« Ranger mes courses »** au retour de Delhaize, pour apprendre tes codes (2 courses suffisent pour presque tout).
- Le premier dimanche : **« Qu'est-ce qu'il te reste ? »**, pour caler le stock migré sur la réalité (les dates de ton ancien stock sont estimées).
- Toujours d'actualité : **C-03** (scanner les étiquettes de tes produits pendant 2 ou 3 courses) ; relever les prix du bœuf haché 5 %, des choux de Bruxelles surgelés, du maquereau nature, des 5 produits d'hiver et de l'huile de tournesol bio ; la liste de sécurité des meubles et le poids du sac à dos ; la zone privée de la marche.

### Ce qui a changé, fichier par fichier
- **js/shelf.js** (nouveau) : la table de conservation (ST-02) : durées par famille et par lieu (frigo, placard, congélateur), une fois ouvert, cuit, décongelé, quelques produits à part (chicons, haricots princesse, citron, mandarine, oignon, ail, edamame, haricots rouges), type de date imprimée par famille, stock de base. `shelfRow`, `shelfLife`, `shelfIsBase`. Elle remplace `SHELF_ID` / `SHELF_G` de `engine.js` (les durées du moteur viennent maintenant d'ici ; seule différence pour les menus : la banane passe de 5 à 3 jours).
- **js/stock.js** (nouveau) : le stock en lots (`Stock`) : migration, lots, dates (imprimée / estimée / défaut prudent), `parseDate` (15.12.2026, 15/12/26, 12.2026, fin 12.2026…), urgence en 4 niveaux, Mangé (FIFO) et annulation, Ouvert, Congeler, Décongelé, Perdu, restes cuits, recherche tolérante, compréhension d'une phrase, unités naturelles, codes appris, produits à toi, catégorie Open Food Facts → durée, stock disponible à une date, produits à finir.
- **js/app/9-stock.js** (nouveau) : les écrans du stock : Stock en 4 couleurs, « À manger en premier », filtres, 4 gestes, stock de base, compteur Perdu ; Ajouter (phrase, hors catalogue, un produit, date imprimée) ; inventaire du dimanche ; ligne « À finir cette semaine » ; carte « Ranger mes courses » d'Aujourd'hui ; scan continu et ses 9 cas, mode Ranger, file « À identifier » ; rapprochement avec le catalogue ; Mangé ✓ → stock et restes cuits ; rappel du soir.
- **js/engine.js** : durées depuis `shelf.js` ; ST-30 : les produits à finir départagent les soupers (`rotationSearch`, option `urgent`), les déjeuners et collations (`urgentPicks`, `URG_PICK`, `templateFor`), sans toucher aux règles ; ST-31 : la liste de courses ne déduit que les lots encore bons le jour où le produit sert.
- **js/scanner.js** : mode continu (la caméra reste ouverte, le même code est ignoré 2,5 s, courte pause après chaque lecture). Le scan du Journal reste en mode simple.
- **js/app/1-core.js** : version **5.7.0** et bannière ; passage typographique : paires libellé-valeur insécables, espace insécable normale dans les gros titres, « 0 / 128 » insécable (V56-03) ; préparation du stock avant chaque semaine ; produits à finir transmis au moteur ; « Courses terminées » range les produits en lots avec leur date (ST-12) ; « Modifier le stock » passe par les lots ; « Voir le stock » ; plein écran du scan continu.
- **js/app/2-aujourdhui.js** : carte « Ranger mes courses » le lundi et le jeudi (ST-10).
- **js/app/3-journal.js** : paires macro insécables (V56-03) ; scanner du Journal en mode simple.
- **js/app/4-plan.js** : onglet « Produits » (V56-01) ; quantité courte à droite, précisions en petit gris (`splitQty`, `qtyPair`, V56-02) ; paires macro insécables ; onglet Stock → nouvel écran ; Mangé ✓ → stock et restes (ST-32, ST-33) ; la validation de la semaine garde les repas placés pour un produit à finir ; « Voir le stock » dans « À utiliser vite » ; Ma semaine : « À finir cette semaine » et, le dimanche, « Qu'est-ce qu'il te reste ? » (ST-13, ST-34).
- **js/app/5-sport.js** : onglet « Séance » (V56-01).
- **js/app/7-moi.js** : rappel du soir du stock dans les rappels du jour, envoyé à part (`once`) vers Scriptable, avec ↻ Widget aussi ; interrupteur dans 🔔 ; pas dans le fichier .ics (ST-40, ST-41).
- **js/app/8-main.js** : branchement des actions et champs du stock, interrupteur du rappel, date saisie dans « Modifier le stock » → lot.
- **styles.css** : onglets sur une ligne, sans césure (V56-01) ; quantité sur une ligne et précisions en petit gris (V56-02) ; `.nw` et espacement des gros titres (V56-03) ; styles du stock (4 couleurs, gestes de 44 px, « À manger en premier » qui passe à la ligne à 320 px, volet clair du scan, fiche, liste « Ranger », +1, puces qui vont à la ligne). Corrigé au passage : deux couleurs de la V5.6 qui n'existaient pas (bulle du glissement, carte « Tester les gestes »).
- **scriptable/ma-seche-widget.js** : programme le rappel du soir du stock (une seule fois par soir, remplacé à chaque envoi).
- **index.html** : charge `shelf.js`, `stock.js` et `app/9-stock.js`. **sw.js** : cache `ma-seche-v5.7.0`, avec les 3 nouveaux fichiers.
- **tests/stock57.test.js** (nouveau, 67 vérifications) ; **tests/lipides55, preferences, rotation, semaine** : chargent `shelf.js`.
- **captures/** : avant / après de la V5.7 (ne sert pas à l'app).
- **LISEZMOI.md** : cette section ; « Mettre à jour l'app » en V5.7.
- Pas changés : manifest.webmanifest, recipes.js, catalogue.js, catalogue-extra.js, coach.js, activity.js, device.js, exercises.js, sport.js, les autres fichiers de `js/`, `js/app/6-marche.js`, icônes, assets.

---

## Rappel : V5.6

**V5.6** (doc d'audit à jour : onglet « À corriger (V5.6) », V55-01 à V55-12, fait dans l'ordre demandé : V55-10 → V55-11, V55-12 → V55-01 → V55-02 → V55-03, V55-04 → V55-05 à V55-09). Ce sont surtout des finitions. Tes données V5.5 sont reprises telles quelles. **Ta semaine en cours ne change pas** : c'est maintenant vrai aussi quand on recharge une sauvegarde V5.4, et c'est testé (voir V55-02). Rien n'a été retiré : toutes les fonctions de la V5.5 sont toujours là.

### À tester sur ton iPhone
**Les 9 tests du glissement** (inchangés). Si un test rate : **Moi → À propos → « Tester les gestes »**, refais le geste dans la zone grise et envoie-moi une capture.

1. Sur Aujourd'hui, glisser vers la gauche ouvre Journal ; vers la droite, rien (début de la suite), la page résiste et revient.
2. Glisser un peu en diagonale marche quand même.
3. Faire défiler une longue page de haut en bas ne change jamais de page.
4. Dans Plan, glisser passe de Repas à Recettes, Courses, Sport, puis Progrès.
5. Une ligne du journal se supprime toujours en glissant dessus, sans changer de page.
6. Les cartes d'exercices et les puces défilent toujours sur le côté.
7. Un menu ouvert : glisser dedans ne change rien derrière.
8. Le zoom à deux doigts marche toujours.
9. Avec « Réduire les animations » activé dans l'iPhone, la page change sans animation.

**Nouveau, le test des zones à 44 px** (V55-03) :

10. Touche du pouce, sans viser, chacun de ces éléments : le lien « 🍳 commencer à … » d'Aujourd'hui, « Cuisiner en double », les titres de volets (Préparation, Astuce, Options, Règles de sécurité, Mon ancien programme), les flèches ‹ › du Journal, les puces « 7 j / 30 j » de Progrès, une ligne de Mes goûts, les puces d'exercices pendant une séance. Chacun doit répondre du premier coup, sans déclencher son voisin.

Le même contrôle tourne aussi en automatique (plus bas) : **0 zone sous 44 × 44 px** sur les 8 écrans, et aussi sur les 40 écrans et menus du test, volets ouverts.

### Tests lancés avant livraison
**Test automatique de mise en page** (`layout56`, nouveau, remplace le détecteur de dépassement de la V5.5) : 40 écrans et menus, **tous les volets ouverts**, à 320, 375 et 393 px, avec **2 polices** (celle de l'app et DejaVu Sans, plus large) et **2 tailles** (normale et texte à 135 %). Il contrôle :
- les dépassements (texte hors de l'écran, hors de sa bulle, plus large que sa boîte) et les **placeholders coupés** ;
- les **marges** : aucun texte à moins de **6 px** du bord de sa bulle, **8 px** pour une pastille ou un rond (verticalement : 6 px dans les bulles d'au moins 44 px, et dans les petites pastilles le texte reste entier, à 2 px au moins du bord) ;
- l'**anneau des kcal** : les 4 coins du texte à **8 px ou plus du trait** ;
- les **unités** : aucune ligne ne commence par une unité, plus d'espace normale entre un chiffre et son unité, milliers toujours avec l'espace fine ;
- les **graisses** : h1 et grand titre à **800**, h2 à **700** ;
- les **zones à toucher** : 44 × 44 px au moins.

Résultats :
- Première passe complète (12 réglages × 40 écrans) : 0 dépassement, 0 anneau, 0 unité, 0 graisse, 0 zone sous 44 px, mais encore 84 marges trop justes et 8 placeholders coupés, surtout avec la police large (démo des exercices, Nutri-Score, Catalogue, aperçus de widgets, jours de la semaine…). Tous corrigés.
- Après correction, sur les 4 réglages les plus durs (393 px police de l'app ; 375 px DejaVu ; 320 px police de l'app à 135 % ; 320 px DejaVu à 135 %) : **0 partout**, sur les 40 écrans. **Zones sous 44 px : 0 sur les 8 écrans principaux, et 0 sur les 40 écrans, volets compris.**

**Autres tests navigateur** (iPhone simulé, Chrome ; ces scripts tournent dans mon environnement de test, ils ne sont pas dans le zip) :
- Glissement (`swipe55`) : **14 / 14**.
- V5.5 (`ui_v55`, sport, marche, courses, compose, bilan…) : **62 / 62**. Le test part maintenant d'un profil déjà en V5.5, et lit les espaces insécables comme des espaces.
- Migration (`migr56`, nouveau, V55-02) : **6 / 6** (une sauvegarde V5.4 avec une semaine validée garde ses 7 types de jours ; le calendrier A · B · C arrive à la semaine suivante, une seule fois ; « Appliquer dès maintenant » l'applique tout de suite).

**Tests du moteur (Node)**, tous réussis : `parse` **166**, `coach` **367**, `sport` **16**, `sport55` **54** (51 + 3 pour les mollets), `marche55` **35**.

### V55-10 — Titres et chiffres de nouveau bien gras
- **Quatre graisses, en variables** dans `styles.css` : `--w-400` (texte courant), `--w-600` (libellés, sous-titres), `--w-700` (titres de carte h2, libellés de repas, dates, prix, boutons), `--w-800` (titres de page h1, grand titre, gros chiffres, numéros et compteurs, « Mangé ✓ », « Mise en place »). Plus aucune graisse écrite en dur, ni dans le CSS ni dans le code.
- **Valeurs de la V5.4 reprises** pour les familles qui avaient perdu du poids : j'ai mesuré la graisse affichée, texte par texte, sur 13 écrans de la V5.4 et de la V5.5, puis rendu à chaque règle la valeur qu'elle avait en V5.4 (« Mon journal », « Encore 1 650 kcal », « Mangé ✓ », titres des repas, quantités, « Mise en place »…). Les tailles restent celles de la V5.5. Les rares textes à 900 en V5.4 passent à 800 (quatre graisses seulement).

### V55-11 et V55-12 — L'anneau, les pastilles et les ronds
- **Anneau des kcal** : 128 px, trait de 10 px, libellé sur **deux lignes courtes** (« kcal » / « restantes », « cible » / « atteinte », « sur 1 650 » / « kcal »). Sa taille est en rem : avec un texte plus grand sur l'iPhone, l'anneau grandit avec lui, et les mini-anneaux des macros passent dessous s'il n'y a plus la place. Les 4 coins du texte restent **à 8 px ou plus du trait** (test automatique). Les 3 petits anneaux des macros n'ont pas de texte dedans (il est à côté), le contrôle passe.
- **Plus de rond à taille fixe pour un nombre** : compteurs « Tout 16 », pastille de la cloche, numéros d'étapes (10, 11…), numéros des étapes du mode cuisine et du guide des rappels. Ce sont des pastilles : largeur minimale égale à la hauteur, 8 px de marge horizontale, arrondi de 999 px. Elles s'élargissent seules pour 10, 16 ou 9+.
- **Au moins 6 px entre un texte et le bord de sa bulle, 8 px dans un rond.** Corrigés au passage : les ingrédients de la fiche recette et des repas étaient collés au bord du cadre (une vieille règle avec des marges de -16 px), les ronds de la chronologie d'Aujourd'hui, les lignes de « Mise en place », les étiquettes « Ce soir : … », les jours de la semaine dans Sport, les boutons des jours dans Rappels, les aperçus de widgets (le texte sortait du cadre avec un texte plus grand), la barre « Ajouter un aliment… », les vignettes d'aliments.
- Le **＋** de la barre du bas devient une icône dessinée.

### V55-01 — Les nombres et leurs unités
- **Une seule fonction d'affichage des nombres** (`nf` dans `1-core.js`) : virgule pour les décimales, **espace fine insécable** pour les milliers. `fmtInt` et `fmtN` passent par elle.
- **Un passage typographique sur tout le texte affiché** (pages, menus, plein écran, minuteurs, messages) : **espace insécable entre un chiffre et son unité**, même quand le chiffre est en gras et l'unité à côté (« <b>49</b> g ») ; milliers toujours avec l'espace fine (« 1 609 / 1 600 kcal », « 2 400 ml », « 1 854 mg ») ; plus d'espace normale entre deux groupes de chiffres. Les années (2026) et les codes-barres ne sont pas touchés. Résultat : « Lipides 49 / g » et « 435 / kcal » ne peuvent plus arriver.
- Dans le grand titre, l'espace des milliers n'est plus rognée par le resserrement des lettres : on lit bien « 1 650 ».

### V55-02 — La migration ne touche plus la semaine en cours
- Une sauvegarde V5.4 (ancien calendrier) garde **ses 7 types de jours** pour la semaine en cours. Le calendrier **A lundi, B jeudi, C samedi** s'applique à la **semaine suivante**, quand l'app la prépare.
- Dans Sport, une carte le dit et propose **« Appliquer dès maintenant »** ou « La semaine prochaine ».
- La phrase du LISEZMOI V5.5 est corrigée (plus bas).

### V55-03 et V55-04 — Zones à toucher et panier
- **Toutes les zones listées passent à 44 px** au moins : lien « commencer à … » (19 → 44 px de haut, sans changer la ligne), « Cuisiner en double » (26 → 44), titres des volets (28-39 → 44), flèches du Journal et `.arrow-btn` (40 → 44), puces « 7 j » de Progrès (42 → 44 de large), lignes de Mes goûts (43 → 44), `.tri button` et `.star-btn` (40 → 44), puces d'exercices pendant la séance (36 → 44), minuteur « 75 s » des étapes, interrupteur de la zone privée, curseur du bilan, jours des Rappels (38 → 48), jours de la semaine dans Sport (38 → 44 de large à 320 px). Le dessin reste le même quand c'était possible.
- **Panier de Courses** : une seule ligne fine (« Panier 0/23 · 0,00 € · 22 kg » et sa barre). **Tant que rien n'est coché, il est rangé en bas de la page** et ne cache plus le bouton Delhaize ni l'avertissement « Trop lourd ». Il flotte seulement quand tu coches en magasin.

### V55-05 à V55-09 — Finitions
- **V55-05** : « une pincée » au lieu de « besoin 0 g » pour le sel, le poivre et les épices (« < 1 g » entre 0,5 et 1 g).
- **V55-06** : le champ de Mes goûts dit simplement « Chercher un aliment ». Les chevrons des volets sont dessinés (SVG), à 8 px du texte, et tournent à l'ouverture (« Options ›, « Programme, conseils et journal des pesées › »). Les autres champs trop justes : « Ex. éponges » dans Courses, « auto » pour le modèle d'IA (le modèle par défaut est écrit dessous).
- **V55-07** : « Masquer le coché », « Tout décocher » et l'aide « Touche « J'en ai »… » passent à la ligne. Le test de mise en page tourne maintenant avec **2 polices** (celle de l'app et DejaVu Sans, plus large), en taille normale et à 135 %, à 320, 375 et 393 px, **tous les volets ouverts**, et contrôle aussi les **placeholders**.
- **V55-08** : dans « Tester les gestes », une ligne : « Sur les pages, glisse sur un espace vide, pas sur un graphique ou une ligne du journal ». Et sur un graphique, un geste qui part de sa **marge** (24 px de chaque côté) et reste **bien à plat** change quand même de page.
- **V55-09** : **mollets sur une jambe** ajoutés à la séance A (2 × 12–20). Mollets : **4 séries par semaine** (2 en A, 2 en B), au lieu de 2.

### Pas fait, ou en partie
- **Captures avant / après** : pas cette fois, tu m'as demandé de ne pas en faire.
- **Tests longs du moteur** (rotation, préférences, semaine, lipides) : pas relancés, à ta demande (pas de scripts lents). Les fichiers qu'ils testent (`engine.js`, `recipes.js`, `catalogue.js`, `catalogue-extra.js`) n'ont pas changé depuis la V5.5, où ils passaient tous (3 743, 3 716, 18 885 et 1 448 vérifications).
- **Anciens tests navigateur** (V4.4 à V5.4, premier lancement) : pas relancés, pour la même raison. Ceux de la V5.5 qui touchent ce qui a changé (glissement, sport, marche, courses) l'ont été.
- Le reste ne change pas : pas de GPS écran verrouillé (mode poche, ou Strava puis import `.gpx`), pas de position en direct pour « Prévenir », prix estimés marqués « prix à vérifier », recettes calculées mais pas cuisinées.

### À faire de ton côté
- Les **9 tests du glissement** et le **test des zones à 44 px** sur ton iPhone (plus haut).
- **C-03** : scanner les étiquettes de tes produits pendant 2 ou 3 courses (aucun produit n'a encore ses vraies valeurs).
- Lundi chez Delhaize, relever les prix du **bœuf haché 5 %**, des **choux de Bruxelles surgelés**, du **maquereau nature**, des **5 produits d'hiver** (haricots rouges, chicons, patate douce, edamame, chou rouge) et de l'**huile de tournesol bio**, puis toucher le badge « prix à vérifier ».
- **Réimporter tes rappels** 🔔 une fois (rappel du dimanche à 14 h).
- Sport : cocher la liste de sécurité des meubles avant la première séance, et entrer le poids de ton sac à dos rempli.
- Marche : activer la zone privée une fois, depuis le kot.

### Ce qui a changé, fichier par fichier
- **styles.css** : variables `--w-400` à `--w-800`, toutes les graisses en variables, valeurs de la V5.4 rendues aux titres et chiffres (V55-10) ; anneau de 128 px en rem, mini-anneaux qui passent dessous si besoin (V55-11) ; pastilles (compteurs, cloche, numéros d'étapes, guide), ronds de la chronologie, marges des cellules d'ingrédients (`.cell.ing`), des étiquettes, des boutons de segments, des jours, des aperçus de widgets, de la barre de recherche, des vignettes (V55-12) ; zones de 44 px (V55-03) ; panier fin et rangé dans la page (V55-04) ; chevrons SVG des volets (V55-06) ; options de Courses qui passent à la ligne (V55-07) ; espace des milliers visible dans le grand titre (V55-01).
- **js/app/1-core.js** : version **5.6.0** et bannière ; `nf` (fonction unique des nombres), `fmtInt` et `fmtN` qui l'utilisent, passage typographique `typoFix` et son observateur (V55-01) ; `ringHTML`, l'anneau unique (V55-11) ; migration : le calendrier A · B · C est mis en attente au lieu de remplacer la semaine en cours, actions « Appliquer dès maintenant » / « La semaine prochaine » (V55-02) ; ＋ dessiné (V55-12) ; la barre du panier ne sort de la page que lorsqu'elle flotte (V55-04) ; ligne d'aide et marge des graphiques dans « Tester les gestes » et `swipeBlockReason` (V55-08).
- **js/app/2-aujourdhui.js** : anneau des kcal sur deux lignes, avec `ringHTML` (V55-11) ; graisse en variable.
- **js/app/4-plan.js** : panier sur une ligne, rangé tant que rien n'est coché (V55-04) ; « une pincée » / « < 1 g » (V55-05) ; placeholders courts (V55-06) ; calendrier A · B · C à la semaine suivante (`prepareNextWeek`, V55-02).
- **js/app/5-sport.js** : carte « Nouveau calendrier » avec « Appliquer dès maintenant » (V55-02).
- **js/app/6-marche.js**, **js/app/7-moi.js** : graisses en variables (V55-10) ; placeholder du modèle d'IA (V55-06) ; « une pincée » dans les stocks (V55-05).
- **js/app/8-main.js** : démarrage du passage typographique (V55-01) ; glissement depuis la marge d'un graphique, seulement s'il est bien à plat (V55-08).
- **js/sport.js** : mollets sur une jambe dans la séance A (V55-09).
- **sw.js** : cache `ma-seche-v5.6.0`.
- **tests/sport55.test.js** : 3 contrôles de plus (mollets 4 à 6 séries par semaine, mollets en séance A, départ sur une jambe).
- **LISEZMOI.md** : cette section ; phrase de la V5.5 sur la semaine en cours corrigée ; « Mettre à jour l'app » en V5.6.
- Pas changés : index.html, manifest.webmanifest, engine.js, recipes.js, catalogue.js, catalogue-extra.js, coach.js, activity.js, device.js, exercises.js, les autres fichiers de `js/`, icônes, assets, scriptable, `js/app/3-journal.js`.

---

## Rappel : V5.5

**V5.5** (doc d'audit à jour : onglet « À corriger (V5.5) », fait dans l'ordre demandé : S-01 → N5-02, S-02, UX → SP → V54 → M → C, R, N3-11, N4-10, N3-17). Tes données V5.4 sont reprises automatiquement (journal, pesées, photos, trajets, réglages, goûts, plats, semaine validée). **Ta semaine en cours** : la V5.5 pouvait changer ses types de jours en reprenant une sauvegarde V5.4 avec l'ancien calendrier (corrigé en V5.6 : le calendrier A · B · C s'applique à partir de la semaine suivante, ou tout de suite si tu le demandes). Rien n'a été retiré : toutes les fonctions de la V5.4 sont toujours là.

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
Dans le dossier `captures/avant-apres/` du zip de la V5.5, 13 images (à gauche la V5.4, à droite la V5.5, même journée, iPhone 15) : Aujourd'hui, Journal, Repas, Recettes, Courses, Sport, Progrès, Moi, Mes goûts, Mes plats, fiche recette, Ma semaine, Marche. Les captures seules sont dans `captures/avant/` et `captures/apres/`.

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

## Mettre à jour l'app (ex. passer à la V5.8)

Dans le dépôt : Add file → Upload files, glisse TOUS les fichiers et dossiers du nouveau zip (sauf `tests/` si tu veux), accepte de remplacer les fichiers existants, puis Commit. **1 fichier nouveau en V5.8 : `js/app/10-budget.js`** (glisse le dossier `js` entier, c'est plus simple : sans lui l'app ne démarre pas). Fichiers changés : `index.html`, `sw.js`, `styles.css`, `LISEZMOI.md`, `js/engine.js`, `js/stock.js`, `js/shelf.js` et, dans `js/app/`, `1-core.js`, `2-aujourdhui.js`, `3-journal.js`, `4-plan.js`, `7-moi.js`, `8-main.js`, `9-stock.js`. Aucun fichier supprimé ; le script Scriptable ne change pas. Ferme complètement l'app sur l'iPhone puis rouvre-la deux fois : la nouvelle version s'installe au 1er lancement et s'active au 2e. Tes données sont conservées ; tes 7 rappels d'eau sont remplacés par les rappels de bouteille. Dans Moi, la version affichée doit être **V5.8** ; au premier lancement, une bannière « Mise à jour V5.8 installée » s'affiche. Ensuite : 🔔 → **Envoyer vers l'iPhone** (pour remplacer les anciens rappels d'eau), et fais les tests en haut de ce fichier.

## Sauvegarde

Bouton 💾 en haut de chaque écran, ou Réglages → **Exporter une sauvegarde** (tes photos sont incluses) → « Enregistrer dans Fichiers » (iCloud Drive). Pour restaurer : **Importer une sauvegarde**. Un rappel s'affiche si la dernière sauvegarde a plus de 7 jours.

## Widgets et rappels iPhone (V3.3, une seule fois, 2 minutes)

1. App Store : installe **Scriptable** (gratuit).
2. Dans Ma sèche : 🔔 (accueil) → « Installer en 2 minutes » → **Copier le script**.
3. Scriptable → **＋** → colle → renomme le script exactement **Ma seche** (sans accent).
4. Ma sèche → 🔔 → **Envoyer vers l'iPhone** → autorise les notifications dans Scriptable.
5. Écran d'accueil : appui long → Modifier → Ajouter un widget → Scriptable (petit ou moyen) → touche le widget → Script : **Ma seche**.

Après un changement de rappels ou une nouvelle semaine : 🔔 → Envoyer vers l'iPhone. Pour mettre à jour eau et calories sur le widget : ↻ Widget sur l'accueil.
