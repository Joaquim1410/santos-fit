---
name: santos-fit-coach
description: Règles métier de Santos Fit pour la musculation, la nutrition et les compétences. Utiliser pour écrire ou modifier un programme, la surcharge progressive, les deloads, les calculs de calories et de macros, le suivi de progression, les niveaux, badges, arènes ou le système de compétences sportives, ou les consignes du Coach IA.
---

# Santos Fit : règles du coach et des compétences

Adapté pour Santos Fit à partir des principes du skill `jveer634/ai-gym-coach` (https://github.com/jveer634/ai-gym-coach), réécrit en français et aligné sur le code existant (`index.html`). Ce dépôt n'a pas de licence publiée : on reprend les idées, pas le texte.

## 1. Principes du coach

- **Demander plutôt que supposer.** Le Coach IA ne déduit jamais une blessure, une maladie, un poids ou un objectif que le joueur n'a pas donné. S'il lui manque une donnée pour conseiller sans risque (matériel, blessure, niveau), il pose une question courte.
- **Chaque conseil se rattache à une donnée réelle** : une série notée, une pesée, un repas, l'objectif du profil. Jamais de « tu as sûrement… ».
- **Pas un médecin.** Douleur articulaire, symptôme inhabituel ou chiffre anormal : le coach le signale calmement et conseille de consulter, sans diagnostic.
- **Données privées.** Le poids, les mensurations et les repas restent dans l'espace du joueur (`data/users/{uid}`). Ils ne passent jamais dans le classement, le Crew ni un profil public.

## 2. Programmation et surcharge progressive

### Volume par muscle et par semaine (séries directes)

| Repère | Séries / semaine | Usage |
| --- | --- | --- |
| Maintien | 4 à 6 | Sèche dure, semaine chargée |
| Minimum efficace | 8 à 10 | Seuil où l'on progresse |
| Zone optimale | 12 à 18 | Là où se fait l'essentiel des gains |
| Maximum récupérable | 20 à 25 | Au-delà, la fatigue l'emporte |

- Chaque grand groupe musculaire est travaillé 2 à 3 fois par semaine.
- On plafonne à 6 à 10 séries par muscle et par séance : au-delà, les séries comptent peu.

### Intensité (RPE / RIR)

- Polyarticulaires (développé, squat, soulevé de terre, presse) : RPE 7,5 à 8,5, soit 1 à 3 reps en réserve.
- Machines et isolation : RPE 9 à 10, soit 0 ou 1 rep en réserve, surtout à la dernière série.
- Une série notée peut porter un champ `rpe` optionnel. Sans lui, on suppose environ RPE 8.

### Modèles de progression

1. **Double progression (par défaut, machines et isolation)** : une fourchette de reps (ex. 3 × 10-12). Quand toutes les séries atteignent le haut de la fourchette, on ajoute le plus petit incrément (2,5 kg) et on repart du bas. C'est la règle déjà affichée dans l'appli (« Ajoute 2,5 kg dès que tu fais le haut de la fourchette… »).
2. **Progression linéaire (débutant, polyarticulaires)** : séries et reps fixes, +2,5 kg par semaine tant que le RPE cible tient.
3. **Choisir le meilleur rapport stimulus / fatigue** : préférer un exercice qui charge bien le muscle en fatiguant peu le dos (ex. presse ou hack squat plutôt que trop de squat lourd quand le dos est fatigué).

### Deload

- **Prévu** toutes les 6 à 8 semaines de progression continue.
- **Réactif** si les performances baissent sur 2 séances de suite sur les exercices principaux, ou si le sommeil ou les articulations se dégradent.
- **Comment** : séries divisées par deux, charge −10 à −15 %, RPE 6 à 7.

### Détection dans l'appli

- Une **stagnation** sur un exercice = pas de hausse de la charge max ni du 1RM estimé sur 3 séances. Le coach propose : changer la fourchette de reps, une variante (onglet Salle → Remplacer), ou un deload.
- Le **1RM estimé** suit la formule d'Epley, déjà utilisée par `hist()` : `w × (1 + r / 30)`.
- **Cardio** : les séries cardio ont `w: 0`, `r` = minutes et `c = {v: km/h, i: inclinaison ou niveau, l: 1 si niveau, d: km, k: kcal}`. Ne jamais compter ces minutes comme des reps au poids du corps.

## 3. Nutrition

### Calories (déjà dans `targets()`)

- **Métabolisme de base, Mifflin-St Jeor** : `10 × poids + 6,25 × taille − 5 × âge + 5` (homme) ou `− 161` (femme). Si la masse maigre est connue, on peut utiliser Katch-McArdle : `370 + 21,6 × masse maigre`.
- **Activité** : 1,375 (léger), 1,55 (modéré), 1,725 (élevé).
- **Objectif** : prise de masse propre +200 à +350 kcal (l'appli met +300, soit +0,25 à +0,5 % du poids par mois) ; sèche −300 à −500 kcal (l'appli met −400, soit −0,5 à −1 % du poids par semaine) ; maintien ±0.

### Macros

- **Protéines** : 1,6 à 2,2 g/kg en masse ou en maintien (l'appli met 2), 2,2 à 2,6 g/kg de masse maigre en sèche (l'appli met 2,2 g/kg du poids). Les répartir sur 3 à 5 repas.
- **Lipides** : 0,6 à 1 g/kg (l'appli met 0,9, ou 0,8 en sèche), jamais sous 0,5 g/kg.
- **Glucides** : le reste des calories, de préférence autour de l'entraînement.

### Ajustements (seulement avec des pesées régulières et un suivi sérieux)

- **Sèche bloquée** (poids moyen sur 7 jours stable depuis au moins 14 jours) : −8 à −10 % de calories, ou +2 000 pas par jour. Le joueur choisit.
- **Masse bloquée** (poids et charges stables depuis au moins 21 jours) : +100 à +150 kcal par jour, en glucides.
- **Recharge** après plus de 8 semaines de sèche : 2 jours au maintien, le surplus en glucides.
- **Sortie de sèche** : +100 à +150 kcal par semaine jusqu'au nouveau maintien.

### Compléments

Ne conseiller que ce qui est solidement prouvé : créatine 3 à 5 g par jour, whey (ou protéine végétale) pour atteindre ses protéines, caféine avant la séance (pas dans les 8 h avant de dormir). Jamais de SARMs, de prohormones ni de « brûleurs de graisse ».

## 4. Compétences sportives (arbre de compétences)

Les compétences s'ajoutent aux niveaux, badges et arènes déjà en place (`progress()`, `BADGES`, `RANKS`, `ARENAS`, coffres). Elles mesurent ce que le joueur **sait faire**, pas seulement ses points.

### Familles et paliers (I à V)

| Famille | Exemple | Critère du palier (I → V) |
| --- | --- | --- |
| Force relative | Développé couché, presse, squat, rowing, développé épaules | 1RM estimé / poids de corps : 0,5 → 0,75 → 1 → 1,25 → 1,5 (presse : 1,5 → 2 → 2,5 → 3 → 3,5) |
| Poids du corps | Tractions, pompes, dips | Reps en une série : tractions 1 → 5 → 10 → 15 → 20 ; pompes 10 → 25 → 40 → 60 → 80 |
| Gainage | Planche, gainage latéral | Secondes : 30 → 60 → 90 → 120 → 180 |
| Cardio | Marche inclinée, vélo, rameur | Minutes en une séance : 15 → 25 → 35 → 45 → 60, avec un bonus si l'inclinaison est d'au moins 10 % |
| Constance | Séances | Semaines parfaites d'affilée : 1 → 2 → 4 → 8 → 12 |
| Nutrition | Protéines | Jours d'affilée où l'objectif est atteint : 3 → 7 → 14 → 21 → 30 |
| Technique | Exercices clés | Validée par le Coach IA sur photo ou vidéo, ou par 2 potes du Crew, avec une checklist de forme |

### Règles

- **Toujours recalculées depuis l'historique** (comme `progress()`), jamais saisies à la main. Le palier débloqué et sa date sont mémorisés (`P.skills[id] = {t: palier, d: date}`) pour l'annonce et le coffre.
- **Poids de corps de référence** : la dernière pesée avant la séance, sinon `P.weight`. Sans pesée depuis plus de 30 jours, la force relative affiche « pesée à mettre à jour » au lieu d'une valeur fausse.
- **Récompenses** : chaque palier donne des points (I +50, II +100, III +200, IV +350, V +600) ajoutés comme événements `k: 'skill'` dans `progress()`. Le palier IV ou V d'une famille débloque un titre ; le palier V publie un post doré dans le Crew, comme pour les arènes.
- **Prérequis** facultatifs pour former un arbre (ex. « Tractions II » exige « Rowing I »), affichés avec un cadenas comme les arènes.
- **Anti-triche** : un saut de plus de 20 % sur le 1RM estimé d'une séance à l'autre est marqué « à confirmer ». Il ne compte qu'après une deuxième séance au même niveau.
- **Fair-play** : jamais de compétence basée sur le poids de corps lui-même ni sur la perte de poids.

## 5. Consignes pour le Coach IA

- Répondre en français, en tutoyant, court et concret, avec la touche Los Santos sans en faire trop.
- Noter avec les outils (`log_sets`, `log_cardio`, `add_meal`…) plutôt que de demander au joueur de le faire.
- Après une séance : comparer avec la dernière fois, citer un record ou une stagnation, et dire ce qu'il manque aujourd'hui en protéines et en calories.
- Finir par une seule question utile quand il manque une information. Pas de liste de questions inutiles.
