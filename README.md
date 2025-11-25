# Site Photo — Galerie

Petit site statique pour présenter vos photos.

Structure:
- `index.html` — page principale
- `css/styles.css` — styles
- `js/script.js` — logique : galerie + lightbox
- `images/` — placez vos photos ici

Ajouter des images:
1. Copiez vos fichiers image (JPEG/PNG/WebP) dans le dossier `images/`.
2. Ouvrez `js/script.js` et ajoutez le chemin dans le tableau `images`, par exemple :
   ` 'images/monphoto01.jpg',`
3. Rechargez `index.html` dans le navigateur.

Aperçu local rapide (avec Python) :

```bash
cd "Site Photo/site"
python3 -m http.server 8000
# puis ouvrez http://localhost:8000
```

Générateur d'images (automatisation)
- Un script Python `scripts/generate_images.py` scanne `site/images/` et écrit `site/js/images.json`.
- Si Pillow est installé (`pip install pillow`), le script génèrera aussi des miniatures dans `site/images/thumbs/` et ajoutera la propriété `thumb` pour accélérer le chargement.

Exécuter le générateur :

```bash
cd "Site Photo"
python3 scripts/generate_images.py
```

Le site lit ensuite `site/js/images.json` automatiquement — pas besoin d'éditer `js/script.js`.

Déployer sur GitHub Pages :
- Initialisez un dépôt git dans `Site Photo`, poussez sur GitHub et activez GitHub Pages sur la branche `main` (ou `gh-pages`).

Optimisations et personnalisation :
- Les images sont servies avec `loading="lazy"` pour améliorer le rendu initial.
- Vous pouvez ajuster les couleurs dans `css/styles.css` et le texte dans `index.html`.
- Pour génération de vignettes plus avancée (formats WebP, quality settings), installez Pillow et personnalisez `scripts/generate_images.py`.

