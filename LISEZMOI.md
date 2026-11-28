# Ma sèche — V3.0

**V3.0 (version finale)** : scanner réécrit (EAN-13 et EAN-8, plus rapide, résiste aux reflets et aux emballages courbes, lampe et zoom si l'iPhone les propose, bip et cadre vert à la lecture) ; suivi du jour en 10 secondes (poids à jeun, énergie, sommeil, digestion) ; courbe de poids avec moyenne sur 7 jours, rythme hebdomadaire et ajustements automatiques (Phase 2, 2e marche, +100 kcal, pause maintien, sortie de sèche) ; fiches exercices illustrées (muscles face/dos, mouvement, placement, focus rib flare et pectus, vidéo) ; échauffement guidé ; produits ★ recommandés ; semaine sport optimale par défaut ; stock réel déduit à chaque repas coché ; échange de dîner en 1 geste ; « Finir mes restes » ; extras hors plan ; repères du week-end souple ; compteur de panier en magasin. Rien n'a été retiré et tes données V2.0 sont reprises automatiquement.

App web installable sur iPhone (PWA). Elle couvre le plan de repas, la liste de courses Delhaize (mode magasin et ruptures), le catalogue et la sauvegarde.

## Mise en ligne sur GitHub Pages (une seule fois, environ 10 minutes, depuis un ordinateur)

1. Sur github.com : **New repository**, nommé `ma-seche`, en **Public** (GitHub Pages gratuit l'exige), sans README.
2. Sur la page du dépôt vide : **uploading an existing file**. Glisse **le contenu** du dossier (`index.html`, `styles.css`, `sw.js`, `manifest.webmanifest`, et les dossiers `js/`, `icons/` et `assets/`), puis **Commit changes**.
3. **Settings → Pages → Build and deployment** : Source = *Deploy from a branch*, Branch = `main` / `(root)`, puis **Save**.
4. Après 1 à 2 minutes, l'app est en ligne à l'adresse `https://TON-PSEUDO.github.io/ma-seche/`.
5. Sur l'iPhone, ouvre cette adresse dans **Safari**, puis **Partager → Sur l'écran d'accueil**.

Tes données ne sont **pas** dans le dépôt : elles restent sur ton iPhone. Le dépôt public ne contient que le code.

## Mettre à jour l'app (passer de V2.0 à V3.0)

Dans le dépôt : Add file → Upload files, glisse TOUS les fichiers et dossiers du nouveau zip (en particulier les 3 nouveaux fichiers de `js/` : `progress.js`, `exercises.js` et `scan-worker.js`), accepte de remplacer les fichiers existants, puis Commit. Ferme complètement l'app sur l'iPhone puis rouvre-la deux fois : la nouvelle version s'installe au 1er lancement et s'active au 2e. L'iPhone récupère la nouvelle version à l'ouverture suivante. Tes données sont conservées. Dans Réglages, la version affichée doit être **V3.0** ; au premier lancement, une bannière « Mise à jour V3.0 installée » s'affiche.

## Sauvegarde

Bouton 💾 en haut de chaque écran, ou Réglages → **Exporter une sauvegarde** (tes photos sont incluses) → « Enregistrer dans Fichiers » (iCloud Drive). Pour restaurer : **Importer une sauvegarde**. Un rappel s'affiche si la dernière sauvegarde a plus de 7 jours.
