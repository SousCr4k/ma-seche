# Ma sèche — V2.0

V2.0 : refonte de l'interface (5 onglets : Aujourd'hui, Repas, Courses, Sport, Réglages ; thème clair, sombre ou automatique), fiches produit détaillées (photo, scan du code-barres à la caméra, valeurs nutritionnelles pour 100 g et pour ta portion), journée heure par heure recalée sur ton réveil, suivi de l'eau, programme sport complet avec mode séance (chrono de repos, gainage chronométré, progression), mode cuisine (minuteurs). Tes données des versions précédentes sont reprises automatiquement.

App web installable sur iPhone (PWA). Elle couvre le plan de repas, la liste de courses Delhaize (mode magasin et ruptures), le catalogue et la sauvegarde.

## Mise en ligne sur GitHub Pages (une seule fois, environ 10 minutes, depuis un ordinateur)

1. Sur github.com : **New repository**, nommé `ma-seche`, en **Public** (GitHub Pages gratuit l'exige), sans README.
2. Sur la page du dépôt vide : **uploading an existing file**. Glisse **le contenu** du dossier (`index.html`, `styles.css`, `sw.js`, `manifest.webmanifest`, et les dossiers `js/`, `icons/` et `assets/`), puis **Commit changes**.
3. **Settings → Pages → Build and deployment** : Source = *Deploy from a branch*, Branch = `main` / `(root)`, puis **Save**.
4. Après 1 à 2 minutes, l'app est en ligne à l'adresse `https://TON-PSEUDO.github.io/ma-seche/`.
5. Sur l'iPhone, ouvre cette adresse dans **Safari**, puis **Partager → Sur l'écran d'accueil**.

Tes données ne sont **pas** dans le dépôt : elles restent sur ton iPhone. Le dépôt public ne contient que le code.

## Mettre à jour l'app (ex. passer de V1.1 à V2.0)

Dans le dépôt : Add file → Upload files, glisse TOUS les fichiers et dossiers du nouveau zip (y compris les nouveaux dossiers `assets/` et les nouveaux fichiers de `js/`), puis Commit. Ferme complètement l'app sur l'iPhone puis rouvre-la deux fois : la nouvelle version s'installe au 1er lancement et s'active au 2e. L'iPhone récupère la nouvelle version à l'ouverture suivante. Tes données sont conservées.

## Sauvegarde

Bouton 💾 en haut de chaque écran, ou Réglages → **Exporter une sauvegarde** (tes photos sont incluses) → « Enregistrer dans Fichiers » (iCloud Drive). Pour restaurer : **Importer une sauvegarde**. Un rappel s'affiche si la dernière sauvegarde a plus de 7 jours.
