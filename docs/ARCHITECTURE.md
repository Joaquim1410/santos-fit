# Architecture des données de Santos Fit

Base : **Cloud Firestore** (déjà en place), avec Firebase Auth. Ce document décrit l'existant puis la cible, et comment migrer sans casser l'appli.

## 1. Existant

```
data/users/{uid}            (collection de documents « clé-valeur » du compte)
  p-{pid}                   profil : nom, âge, taille, objectif, programme (sessions, week), body[], gifts, skills…
  d-{pid}-{AAAA-MM-JJ}      journée : lifts{exo: {n, s:[{w, r, c?}]}}, meals[], water, sess
  chat-{pid}                conversation avec le coach
board/{uid}                 profiles[] = résumé public de chaque profil (classement, profil public)
posts/{postId}              post + likes[uid] + nc, carte de l'auteur copiée
posts/{postId}/c/{id}       commentaires
```

Points forts : simple, rapide, marche hors ligne, et tout se recalcule depuis l'historique. Limites : il faut tout charger pour calculer, le fil n'est pas paginé et il n'y a ni amis ni partage structuré.

## 2. Cible

```
users/{uid}                              compte (privé)
  email, createdAt, settings{mode, notifications}
  profiles/{pid}                         profil privé complet (objectif, taille, activité, programme)
    days/{AAAA-MM-JJ}                    journée : lifts, meals, water, sess   ← même format qu'aujourd'hui
    body/{AAAA-MM-JJ}                    pesée et mensurations
    skills/{skillId}                     {tier, unlockedAt, value}             ← dérivé, mémorisé pour les annonces
    events/{eventId}                     registre de points (id déterministe = pas de double comptage)
    chat/{msgId}                         messages du coach

publicProfiles/{pid}                     carte publique (lecture : tous les connectés)
  uid, name, thumb, color, frame, title, lvl, pts, wkPts, sess30, prs
  lifts{exo: kgMax}, recent[6], prog[], skillsTop[]
  updatedAt

skillDefs/{skillId}                      catalogue des compétences (lecture seule, géré par l'admin)
  family, exo, metric('rel1rm'|'reps'|'sec'|'min'|'streak'), tiers[5], prereq[], reward[5]

follows/{fromPid}_{toPid}                {from, to, fromUid, ts}   abonnement ; deux sens = amis

posts/{postId}
  authorUid, authorPid, author{name, thumb, color, frame, lvl, title}   ← copie pour l'affichage
  type('text'|'workout'|'meal'|'achievement'|'skill'), text, img
  share{...}                              résumé figé de la séance ou du repas
  visibility('public'|'crew'), ts, nl, nc
  likes/{uid}                             {ts}       un document par like (idempotent)
  comments/{cid}                          {uid, pid, author{…}, text, ts}

feeds/{uid}/items/{postId}               {ts, authorPid}   fil « Mon crew » (copié par une Cloud Function, plus tard)
leaderboards/{periode}                   classements calculés (semaine, mois, saison)
notifications/{uid}/items/{id}           like, commentaire, nouvel abonné, palier atteint
reports/{id}                             signalements
```

### Liens entre les entités

```
users 1─N profiles 1─N days ─┬─ séances (lifts)  ─► compétences (skills) ─► events (points) ─► niveaux / arènes
                             └─ repas (meals)    ─► objectifs nutrition    ┘
profiles 1─1 publicProfiles ◄── classement, profil public
publicProfiles N─N publicProfiles   via follows (amis = réciproque)
publicProfiles 1─N posts ─┬─ likes N
                          └─ comments N
posts.share = copie figée d'une journée ou d'un repas (jamais de lien vers les données privées)
```

### Pourquoi ce découpage

- **Privé et public séparés physiquement** : les règles de sécurité deviennent simples (`users/**` réservé au propriétaire, `publicProfiles` en lecture pour tous). Plus besoin d'un nettoyage manuel pour cacher le poids ou les repas.
- **Une journée = un document** : c'est le format actuel, idéal pour le hors ligne, et chaque document reste bien sous la limite de 1 Mo.
- **Registre `events` avec identifiants déterministes** (ex. `pr-bench-2026-12-09`, `gift-7`, `skill-pullups-3`) : les points peuvent être recalculés sans jamais être comptés deux fois. On peut aussi les vérifier côté serveur plus tard.
- **Likes en sous-collection** : idempotents, sans limite de nombre, et le compteur `nl` est mis à jour par `increment()`.
- **Fil** : d'abord lu côté client (`where('authorPid','in', amis)` par paquets de 30, `orderBy('ts','desc')`, `limit(20)`, `startAfter`), puis copié par une Cloud Function quand le Crew grandit.

### Index Firestore à créer

- `posts` : `visibility ASC, ts DESC` ; `authorPid ASC, ts DESC`
- `follows` : `to ASC, ts DESC` (abonnés) ; `from ASC, ts DESC` (abonnements)
- `publicProfiles` : `pts DESC` ; `wkPts DESC` ; `sess30 DESC`

### Règles de sécurité (esquisse)

```
match /users/{uid}/{doc=**}        { allow read, write: if request.auth.uid == uid; }
match /publicProfiles/{pid}        { allow read: if request.auth != null;
                                     allow write: if request.auth.uid == request.resource.data.uid; }
match /follows/{id}                { allow read: if request.auth != null;
                                     allow create, delete: if request.auth.uid == resource.data.fromUid
                                                          || request.auth.uid == request.resource.data.fromUid; }
match /posts/{id}                  { allow read: if request.auth != null;
                                     allow create: if request.auth.uid == request.resource.data.authorUid;
                                     allow update: if request.auth.uid == resource.data.authorUid
                                                   || request.resource.data.diff(resource.data).affectedKeys().hasOnly(['nl','nc']);
                                     allow delete: if request.auth.uid == resource.data.authorUid
                                                   || request.auth.token.admin == true; }
match /posts/{id}/likes/{uid}      { allow read: if request.auth != null; allow write: if request.auth.uid == uid; }
match /posts/{id}/comments/{cid}   { allow read: if request.auth != null;
                                     allow create: if request.auth.uid == request.resource.data.uid;
                                     allow delete: if request.auth.uid == resource.data.uid
                                                   || request.auth.uid == get(/databases/$(database)/documents/posts/$(id)).data.authorUid; }
```

## 3. Migration par étapes (sans casser l'appli)

1. Écrire `publicProfiles/{pid}` en parallèle de `board/{uid}` (même contenu que `summary()`), puis faire lire le classement et le profil public depuis là.
2. Paginer le fil actuel (`limit(20)` + `startAfter`) et ajouter `type` et `share` aux nouveaux posts.
3. Ajouter `follows` et un onglet « Mon crew / Tout le monde » dans le Crew.
4. Passer les likes en sous-collection (les deux formats sont lus pendant la transition).
5. Déplacer `data/users/{uid}/{clé}` vers `users/{uid}/profiles/{pid}/days/{date}` au lancement de l'appli (copier, vérifier, puis marquer comme migré). Garder la lecture de l'ancien format pendant 2 versions.
6. Ajouter les compétences (`skillDefs` et `skills`), puis le registre `events`.
7. Quand le Crew dépasse quelques centaines de joueurs : Cloud Functions pour la copie dans le fil, les compteurs et les classements.
