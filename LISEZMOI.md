# Ma sèche — V5.0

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

## Mettre à jour l'app (ex. passer à la V5.0)

Dans le dépôt : Add file → Upload files, glisse TOUS les fichiers et dossiers du nouveau zip (en particulier les nouveaux `js/coach.js` et `js/foods5.js`, ainsi que `js/foodsdb.js`, `js/activity.js` et le dossier `scriptable/`), accepte de remplacer les fichiers existants, puis Commit. Ferme complètement l'app sur l'iPhone puis rouvre-la deux fois : la nouvelle version s'installe au 1er lancement et s'active au 2e. L'iPhone récupère la nouvelle version à l'ouverture suivante. Tes données sont conservées. Dans Moi (ex-Réglages), la version affichée doit être **V5.0** ; au premier lancement, une bannière « Mise à jour V5.0 installée » s'affiche.

## Sauvegarde

Bouton 💾 en haut de chaque écran, ou Réglages → **Exporter une sauvegarde** (tes photos sont incluses) → « Enregistrer dans Fichiers » (iCloud Drive). Pour restaurer : **Importer une sauvegarde**. Un rappel s'affiche si la dernière sauvegarde a plus de 7 jours.

## Widgets et rappels iPhone (V3.3, une seule fois, 2 minutes)

1. App Store : installe **Scriptable** (gratuit).
2. Dans Ma sèche : 🔔 (accueil) → « Installer en 2 minutes » → **Copier le script**.
3. Scriptable → **＋** → colle → renomme le script exactement **Ma seche** (sans accent).
4. Ma sèche → 🔔 → **Envoyer vers l'iPhone** → autorise les notifications dans Scriptable.
5. Écran d'accueil : appui long → Modifier → Ajouter un widget → Scriptable (petit ou moyen) → touche le widget → Script : **Ma seche**.

Après un changement de rappels ou une nouvelle semaine : 🔔 → Envoyer vers l'iPhone. Pour mettre à jour eau et calories sur le widget : ↻ Widget sur l'accueil.
