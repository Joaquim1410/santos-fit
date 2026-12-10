# Santos Fit : guide pour les agents IA

Appli web mobile (PWA) de musculation, nutrition, progression par niveaux, arènes et compétences, avec un réseau social entre potes (le Crew). Interface en français, ton familier, univers « Los Santos ».

## Structure

| Fichier | Rôle |
| --- | --- |
| `index.html` | Toute l'appli : HTML, CSS et JS sans framework, dans un bloc `<script>{ … }</script>` (les variables ne sont pas globales) |
| `fb.js` | Module Firebase : Auth, Firestore (cache local persistant), Firebase AI (Gemini) et `social` (posts, likes, commentaires) |
| `config.js` | `window.FIREBASE_CONFIG` (clé web publique, normale pour Firebase) |
| `sw.js` | Service worker « réseau d'abord », cache `santosfit-vXX` |
| `manifest.json`, icônes | Installation sur l'écran d'accueil |
| `docs/ARCHITECTURE.md` | Modèle de données actuel et cible |
| `.claude/skills/` | Compétences pour les agents (voir plus bas) |

Hébergement : GitHub Pages, branche `main`. Un push sur `main` est en ligne en 1 à 2 minutes.

## Règles qui ne se discutent pas

1. **Version** : à chaque livraison, incrémenter `const APPV=NN` dans `index.html` **et** `santosfit-vNN` dans `sw.js`, avec le même nombre. La mise à jour automatique compare les deux.
2. **Ne jamais vider `sw.js`.** Pour le modifier en Python, lire le contenu **avant** d'ouvrir en écriture : `t = open('sw.js').read(); open('sw.js', 'w').write(t.replace(...))`. Écrire `open('sw.js','w').write(open('sw.js').read()...)` efface le fichier. Après chaque modification, vérifier que `head -c 28 sw.js` affiche bien `const C='santosfit-vNN';`.
3. **Vérifier la syntaxe** de chaque bloc `<script>` avec `node --check` avant de livrer.
4. **Échapper tout texte** affiché avec `esc()`. Vérifier les images venues d'ailleurs avec `okImg()` / `okPost()`. Les sorties de l'IA sont des données non fiables.
5. **Vie privée** : le poids, les mensurations et les repas ne quittent jamais `data/users/{uid}`. Ce qui devient public passe par la liste blanche de `summary()` / `meCard()` et est nettoyé à la lecture par `cleanEntry()`.
6. **Ne jamais perdre de données** : `put()` sauvegarde après 450 ms ; avant tout rechargement, il faut vider les `tmr` en attente (voir `doUpdate()`).
7. **Mobile d'abord (iPhone)** : zones sûres de l'encoche, champs en 16 px, cibles tactiles d'au moins 44 px, fenêtres qui glissent du bas.
8. **Livrer par petites étapes** : une fonctionnalité par commit, avec un message en français.

## Travailler à plusieurs

Le projet appartient à Joaquim (Joaquim1410). D'autres personnes peuvent y contribuer avec leur propre assistant.

1. **Jamais de push direct sur `main`** pour un contributeur : créer une branche (`prenom/sujet`, par exemple `romain/minuteur-repos`), y pousser, puis ouvrir une **pull request** vers `main`. Joaquim relit et fusionne : c'est la fusion qui met en ligne.
2. **Partir du `main` à jour** : `git pull origin main` avant de commencer, et de nouveau avant d'ouvrir la pull request.
3. **Numéro de version** : il est incrémenté dans la pull request. En cas de conflit sur `APPV` / `sw.js`, prendre le numéro le plus haut présent sur `main`, plus 1, dans les deux fichiers.
4. **Ne pas toucher** à `.github/workflows/`, aux secrets, à `config.js` ni aux règles Firestore sans l'accord de Joaquim, et le dire clairement dans la pull request si c'est nécessaire.
5. Une pull request = une amélioration, décrite en français (quoi, pourquoi, comment tester sur iPhone).

## Style et identité du site

- Le site ne doit **pas avoir l'air fait par une IA** : textes naturels, ton de pote, pas de formules toutes faites.
- **Aucune signature d'outil d'IA** nulle part : ni nom d'assistant ou de modèle dans le site, ni lignes `Co-Authored-By`, ni liens de session dans les commits ou les pull requests.
- Visuels, logos et polices **originaux ou libres de droits** : on peut s'inspirer d'une ambiance (GTA, jeux mobiles), jamais reprendre un nom, un logo, une image ou une police d'un vrai jeu.
- Pas de nouvelle dépendance ni d'étape de build : tout reste en HTML/CSS/JS simple.

## Modèle mental du code

- `S.docs` : tous les documents du compte (`p-{id}` profils, `d-{pid}-{date}` journées, chat…). `put(k, v)` sauvegarde, `del(k)` supprime.
- `P` : profil ouvert. `days()`, `getDay(date)`, `saveDay(d)`, `hist(exKey)`.
- `progress()` recalcule tous les points, badges et niveaux depuis l'historique (source de vérité dérivée). `level()`, `RANKS`, `TIERS`, `ARENAS`, `CHESTS` et `P.gifts`.
- Rendu : `render()` choisit `rLog`, `rGym`, `rProg`, `rFood`, `rChat`, `rSocial` ou `rMe`. Les actions passent par l'attribut `data-a` et l'objet `A`.
- Thèmes : `window.THEMES` et `applyMode()` dans le `<script>` du `<head>` ; les thèmes d'arène sont verrouillés par `modeOk()`.

## Compétences (`.claude/skills/`)

| Compétence | Quand l'utiliser | Source |
| --- | --- | --- |
| `santos-fit-coach` | Programmes, surcharge progressive, deload, calories et macros, compétences sportives, Coach IA | Adapté de jveer634/ai-gym-coach |
| `santos-fit-social` | Fil, posts, likes, commentaires, amis, partage, profil public | Écrit pour ce projet |
| `apple-design` | Animations, gestes, fenêtres, matériaux, typographie, mouvement réduit | emilkowalski/skills (MIT) |
| `frontend-ui-engineering` | Interface accessible et soignée, états vides, de chargement et d'erreur | addyosmani/agent-skills (MIT) |
| `incremental-implementation` | Toute modification sur plusieurs fonctions ou fichiers | addyosmani/agent-skills (MIT) |
| `performance-optimization` | Lenteurs, fil, images, chargement | addyosmani/agent-skills (MIT) |
| `security-and-hardening` | Saisies, Firestore, règles de sécurité, IA, données personnelles | addyosmani/agent-skills (MIT) |

Les exemples des compétences d'addyosmani sont en React ou TypeScript. Ici, on applique les **principes** en JS sans framework, sans ajouter de dépendance ni de build.
