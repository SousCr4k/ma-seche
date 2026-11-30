# Ma sèche — V3.3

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

## Mettre à jour l'app (ex. passer à la V3.3)

Dans le dépôt : Add file → Upload files, glisse TOUS les fichiers et dossiers du nouveau zip (en particulier le nouveau dossier `scriptable/`), accepte de remplacer les fichiers existants, puis Commit. Ferme complètement l'app sur l'iPhone puis rouvre-la deux fois : la nouvelle version s'installe au 1er lancement et s'active au 2e. L'iPhone récupère la nouvelle version à l'ouverture suivante. Tes données sont conservées. Dans Réglages, la version affichée doit être **V3.3** ; au premier lancement, une bannière « Mise à jour V3.3 installée » s'affiche.

## Sauvegarde

Bouton 💾 en haut de chaque écran, ou Réglages → **Exporter une sauvegarde** (tes photos sont incluses) → « Enregistrer dans Fichiers » (iCloud Drive). Pour restaurer : **Importer une sauvegarde**. Un rappel s'affiche si la dernière sauvegarde a plus de 7 jours.

## Widgets et rappels iPhone (V3.3, une seule fois, 2 minutes)

1. App Store : installe **Scriptable** (gratuit).
2. Dans Ma sèche : 🔔 (accueil) → « Installer en 2 minutes » → **Copier le script**.
3. Scriptable → **＋** → colle → renomme le script exactement **Ma seche** (sans accent).
4. Ma sèche → 🔔 → **Envoyer vers l'iPhone** → autorise les notifications dans Scriptable.
5. Écran d'accueil : appui long → Modifier → Ajouter un widget → Scriptable (petit ou moyen) → touche le widget → Script : **Ma seche**.

Après un changement de rappels ou une nouvelle semaine : 🔔 → Envoyer vers l'iPhone. Pour mettre à jour eau et calories sur le widget : ↻ Widget sur l'accueil.
