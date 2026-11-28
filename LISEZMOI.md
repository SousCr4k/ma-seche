# Ma sèche — V1.1

V1.1 : objectifs du programme de sèche (Phase 1 : 1 650 / 1 750 / 1 950 kcal ; Phase 2 : 1 550 / 1 650 / 1 850 kcal ; plancher 1 500 kcal), protéines 125–130 g, lipides 45–50 g, réglage ±50 kcal, pause maintien à 2 050 kcal, maquereaux/sardines et colin à la place du saumon et du cabillaud.

App web installable sur iPhone (PWA). Elle couvre le plan de repas, la liste de courses Delhaize (mode magasin et ruptures), le catalogue et la sauvegarde.

## Mise en ligne sur GitHub Pages (une seule fois, environ 10 minutes, depuis un ordinateur)

1. Sur github.com : **New repository**, nommé `ma-seche`, en **Public** (GitHub Pages gratuit l'exige), sans README.
2. Sur la page du dépôt vide : **uploading an existing file**. Glisse **le contenu** du dossier (`index.html`, `styles.css`, `sw.js`, `manifest.webmanifest`, et les dossiers `js/` et `icons/`), puis **Commit changes**.
3. **Settings → Pages → Build and deployment** : Source = *Deploy from a branch*, Branch = `main` / `(root)`, puis **Save**.
4. Après 1 à 2 minutes, l'app est en ligne à l'adresse `https://TON-PSEUDO.github.io/ma-seche/`.
5. Sur l'iPhone, ouvre cette adresse dans **Safari**, puis **Partager → Sur l'écran d'accueil**.

Tes données ne sont **pas** dans le dépôt : elles restent sur ton iPhone. Le dépôt public ne contient que le code.

## Mettre à jour l'app (ex. passer de V1 à V1.1)

Dans le dépôt : Add file → Upload files, glisse TOUS les fichiers du nouveau zip (ils remplacent les anciens), puis Commit. L'iPhone récupère la nouvelle version à l'ouverture suivante. Tes données sont conservées.

## Sauvegarde

Réglages → **Exporter une sauvegarde** → « Enregistrer dans Fichiers » (iCloud Drive). Pour restaurer : **Importer une sauvegarde**. Un rappel s'affiche si la dernière sauvegarde a plus de 7 jours.
