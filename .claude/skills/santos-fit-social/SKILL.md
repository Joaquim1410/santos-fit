---
name: santos-fit-social
description: Patterns du Crew (réseau social) de Santos Fit. Utiliser pour toute modification du fil d'actualité, des posts, likes, commentaires, amis ou abonnements, du partage de séances ou de repas, du profil public d'un joueur ou du classement.
---

# Santos Fit : réseau social (le Crew)

## État actuel (décembre 2026)

- Les posts sont dans `posts/{postId}`, avec `uid`, `pid`, `ts`, `text`, `img`, `likes: [uid]`, `nc` et la carte de l'auteur copiée (`name`, `thumb`, `color`, `frame`, `lvl`, `title`) ; les posts automatiques ont `auto: true`. Les commentaires sont dans `posts/{postId}/c/{id}`.
- Le fil charge les 40 derniers posts par `ts` décroissant (`FB.social.feed`). Pas de pagination.
- Le profil public est dans `board/{uid}` : `profiles[]`, résumé produit par `summary()` (points, records, charges max, 6 dernières séances, programme). Jamais le poids de corps ni les repas.
- La carte de l'auteur est resynchronisée par `syncPosts()` ; les titres disparus sont corrigés à l'affichage par `fixT()`.

## Règles à respecter

1. **Échapper tout le texte** avec `esc()`. Vérifier les images avec `okImg()` / `okPost()` (data URL, taille limitée). Ne jamais injecter du HTML venu d'un autre joueur ni d'une sortie IA.
2. **Copier sans attendre** : le post garde une copie de la carte de l'auteur pour s'afficher sans lecture supplémentaire, mais l'affichage passe par `live()` pour reprendre la version à jour quand elle est connue.
3. **Mise à jour optimiste avec retour arrière** : like, commentaire et suppression modifient l'interface tout de suite, puis l'écriture Firestore part ; en cas d'échec, on restaure l'état précédent et on affiche un toast (c'est déjà ce que fait `postLike`).
4. **Respect de la vie privée** : ce qui sort de `data/users/{uid}` passe par une liste blanche explicite (`summary()`, `meCard()`, `cleanEntry()`). Toute nouvelle donnée publique doit y être ajoutée volontairement et nettoyée à la lecture.

## Patterns cibles

### Fil infini

- Pagination par curseur : `orderBy('ts','desc')`, `limit(20)`, puis `startAfter(dernierDoc)` quand un repère invisible en bas du fil devient visible (`IntersectionObserver`, marge de 600 px).
- Seule la première page est écoutée en temps réel (`onSnapshot`) ; les pages suivantes sont lues une fois (`getDocs`). Les nouveaux posts arrivés en haut s'affichent sous forme de pastille « 3 nouveaux posts » plutôt que de faire sauter le fil.
- Le cache Firestore persistant est déjà actif (`persistentLocalCache`) : le fil s'affiche d'abord depuis le cache, puis se rafraîchit.
- Garder au plus environ 150 posts dans le DOM ; au-delà, retirer les plus anciens et les recharger si on remonte.
- Images : `loading="lazy"`, `decoding="async"` et des dimensions réservées, pour que le fil ne saute pas.

### Amis et abonnements

- Abonnement à sens unique : `follows/{followerUid}_{followeeUid}` = `{from, to, ts}`. L'identifiant composé rend l'action idempotente, et la désactivation se fait par suppression du document.
- Ami = abonnement réciproque. Pas de table d'amitié séparée tant qu'il n'y a pas de demande à valider.
- Le fil « Mon crew » se lit au départ côté client, avec `where('uid','in', amis)` (au plus 30 identifiants par requête, découper au-delà) et une fusion triée par `ts`. Au-delà de quelques centaines de joueurs, passer à une Cloud Function qui copie chaque nouveau post dans `feeds/{uid}/items/{postId}`.

### Partage de séance ou de repas

- Le post porte `type: 'workout' | 'meal' | 'achievement' | 'text'` et un **résumé figé** (`share: {...}`) : exos, séries, tonnage ou macros au moment du partage. On ne met jamais de lien vers les données privées : modifier la séance plus tard ne change pas le post.
- Les repas partagés ne montrent que ce que le joueur choisit (photo, nom du plat, macros), jamais le total de la journée.

### Likes et commentaires à grande échelle

- Le tableau `likes: [uid]` suffit tant qu'un post a moins de quelques centaines de likes. Au-delà : `posts/{id}/likes/{uid}` (idempotent) et un compteur `nl` mis à jour par `increment()` dans une transaction ou une Cloud Function.
- `nc` (nombre de commentaires) est déjà incrémenté par `increment(±1)`. Les commentaires se chargent à l'ouverture, par pages de 20.

### Modération

- L'auteur supprime ses posts ; l'auteur d'un post supprime les commentaires sous son post.
- À ajouter : bouton « Signaler » qui écrit dans `reports/{id}`, et un rôle admin (claim Firebase `admin: true`) autorisé à supprimer ou renommer n'importe quel post.
