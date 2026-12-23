# Silicium

Un jeu de plateforme 3D pour comprendre comment un ordinateur calcule, du transistor à l'ALU.

**Jouer :** https://emmanuelcazzato.github.io/super-electron-bros/

- 16 niveaux : transistor, série, parallèle, inverseur, portes logiques, demi-additionneur, full adder, soustraction, multiplexeur, ALU.
- Dans chaque atelier, l'élève lit un circuit, complète sa table de vérité et donne la fonction logique, puis construit lui-même les circuits de calcul.
- Fonctionne dans le navigateur, sur ordinateur et sur téléphone, sans compte ni installation.
- Pour les enseignants : ajouter `#prof` à l'adresse ouvre tous les niveaux.

L'ancienne version, Super Electron Bros, reste disponible dans [`classique/`](https://emmanuelcazzato.github.io/super-electron-bros/classique/).

## Développement

JavaScript et WebGL2, sans dépendance.

- `node tests/preuves.js` lance les vérifications (`--vite` pour la version courte).
- `node outils/cuire.js` recalcule les personnages dans `maillages.js`.

Emmanuel Cazzato
