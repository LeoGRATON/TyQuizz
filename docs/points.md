# Système de points — TyQuizz

Ce fichier est la référence unique du barème. Toute modification des points passe par ici d'abord.
Les valeurs utilisées par le jeu (coefs, familles, seuils) sont dans `packages/shared/scoring.ts` : garder les deux fichiers d'accord.

---

## 1. Principe : un classement à chaque question

À chaque question, les joueurs qui ont **bien répondu** sont classés entre eux. Plus on est haut dans le classement, plus on marque.
Deux joueurs ne peuvent pas marquer autant sur la même question (sauf égalité parfaite, voir §2.3).

- **Mauvaise réponse ou pas de réponse : 0 pt**, sans classement.
- **Exception Vrai/Faux : mauvaise réponse ou temps écoulé = −1 pt.**

### Formule

```
points = arrondi( points de la place × coef bonus × coef difficulté )
```

Les coefs (bonus et difficulté) ne s'appliquent **que** :
- aux jeux de la famille ⚡ Rapidité ;
- et uniquement si la réponse est juste (jamais sur le −1 du Vrai/Faux).

La Couleur suit son propre barème : `arrondi(10 × max(0, 1 − distance RGB normalisée / 0,22))`. L'ordre d'arrivée n'intervient pas.

Pour les autres familles, les deux coefs valent 1.

---

## 2. Points selon la place

### 2.1 Calcul

`N` = nombre de joueurs présents dans le salon (qu'ils aient répondu ou non).
`max` = 10, ou `N` s'il y a plus de 10 joueurs.

```
points de la place = max × (N − place + 1) / N
```

L'arrondi se fait **à la fin**, après les coefs, pour garder des écarts justes.

### 2.2 Exemples (sans coef)

| Joueurs | 1er | 2e | 3e | 4e | 5e | 6e |
|---|---|---|---|---|---|---|
| 2 | 10 | 5 | | | | |
| 3 | 10 | 7 | 3 | | | |
| 4 | 10 | 8 | 5 | 3 | | |
| 5 | 10 | 8 | 6 | 4 | 2 | |
| 6 | 10 | 8 | 7 | 5 | 3 | 2 |

L'écart entre deux places est toujours d'au moins 1 pt : deux places différentes ne peuvent donc jamais donner le même score.
Les places sont calculées sur `N` même si seulement 2 joueurs ont bien répondu. Exemple à 4 joueurs dont 2 bonnes réponses : 10 et 8 pts, les deux autres ont 0.

### 2.3 Égalités

Chaque famille a un critère principal, et en cas d'égalité **le plus rapide passe devant** (au millième de seconde).
Si deux joueurs restent parfaitement à égalité (même précision et même milliseconde), ils prennent tous les deux la meilleure des places concernées.

---

## 3. Les familles de jeux

| Famille | Jeux | Classement par | Coefs |
|---|---|---|---|
| ⚡ **Rapidité** | Vrai/Faux, Plus ou moins, Drapeau, Logo, Animal, Capitales du monde, Culture G (QCM), Qui suis-je | bonne réponse, puis vitesse | ✅ bonus + difficulté |
| 🎯 **Précision** | Carte, Angle, Mémoire, Classement | précision, puis vitesse | ❌ |
| 🎨 **Couleur** | Couleur | proximité absolue avec la cible ; la vitesse ne compte pas | ❌ |
| 🧠 **Réflexion** | Définition, Rébus, Logique, Photo floue, Culture G (réponse libre), Calcul mental | réponse juste, puis vitesse ; calcul corrigé automatiquement | ❌ |
| 🎲 **Spéciaux** | Petit bac, Réflexe | voir §5 | Petit bac : coef sur grille complète |

Pour les réponses libres validées par le MJ, le classement est recalculé pendant la correction. Les calculs sont corrigés automatiquement.

---

## 4. Les coefs (famille ⚡ Rapidité uniquement)

### 4.1 Coef bonus

**×1,2 pour toutes les questions des jeux ⚡ Rapidité**, quel que soit leur thème.
Les thèmes ne sont pas classés entre eux : le coef dépend seulement du jeu.

### 4.2 Coef difficulté

| Difficulté | Coef |
|---|---|
| 1 · facile | ×1,0 |
| 2 · moyen | ×1,1 |
| 3 · difficile | ×1,25 |

### 4.3 Équilibre

Le coef total va de 1,2 (facile) à 1,2 × 1,25 = **×1,5** (difficile). Le 1er d'une question de rapidité marque donc **12 à 15 pts**, contre 10 pts dans les autres familles.
Ce plafond garde le bonus intéressant sans qu'une seule question décide de toute la partie.

---

## 5. Détail par jeu

| Jeu | Famille | Durée | Bonne réponse = | Classement par |
|---|---|---|---|---|
| Vrai/Faux | ⚡ | 20 s | bon choix (sinon **−1**) | vitesse |
| Plus ou moins | ⚡ | 20 s | bon choix | vitesse |
| Drapeau | ⚡ | 30 s | bon pays | vitesse |
| Capitales du monde | ⚡ | 40 s | bon nom de capitale | vitesse |
| Logo | ⚡ | 25 s | bonne marque | vitesse |
| Animal | ⚡ | 25 s | bon animal | vitesse |
| Culture G (QCM) | ⚡ | 30 s | bon choix | vitesse |
| Carte de France | 🎯 | 30 s | à 150 km ou moins | distance la plus courte |
| Angle | 🎯 | 25 s | moins de 45° d'erreur | erreur la plus faible |
| Couleur | 🎨 | 30 s | de 0 à 10 points selon la proximité RGB ; 0 au-delà de 0,22 de distance normalisée | précision seule, sans rapidité |
| Mémoire | 🎯 | 15 s | moins de 10 d'écart | écart le plus faible |
| Classement | 🎯 | 45 s | au moins 1 élément bien placé | nombre d'éléments bien placés |
| Définition | 🧠 | 30 s | validée par le MJ | vitesse |
| Rébus | 🧠 | 45 s | validé par le MJ | vitesse |
| Logique | 🧠 | 30 s | validée par le MJ | vitesse |
| Photo floue | 🧠 | 30 s | validée par le MJ | vitesse |
| Culture G (libre) | 🧠 | 30 s | validée par le MJ | vitesse |
| Qui suis-je | ⚡ | 45 s | bonne réponse | vitesse (= moins d'indices affichés) |
| Petit bac | 🎲 | 60 s | 1 point par case validée ; si toutes les cases sont justes, total ×1,1 (moyen) ou ×1,25 (difficile), arrondi | sans classement par vitesse |
| Mathématiques | 🧠 | 45 s | résultat exact | vitesse |
| Réflexe « touche » | 🎲 | 15 s | bonne lettre (A–Z) | le plus rapide |
| Réflexe « chrono » | 🎲 | 15 s | écart < 5 s | le plus proche de la cible (1–10 s) |

---

## 6. Exemples complets (4 joueurs)

**Culture G QCM · difficile → coef 1,2 × 1,25 = ×1,5**

| Joueur | Réponse | Place | Calcul | Points |
|---|---|---|---|---|
| Léa | juste, 3,1 s | 1er | 10 × 1,5 | **15** |
| Tom | juste, 5,8 s | 2e | 7,5 × 1,5 = 11,25 | **11** |
| Inès | juste, 9,0 s | 3e | 5 × 1,5 | **8** |
| Max | faux | — | — | **0** |

**Vrai/Faux · facile → coef 1,2 × 1,0 = ×1,2**

| Joueur | Réponse | Points |
|---|---|---|
| Léa | juste, 2,0 s (10 × 1,2) | **12** |
| Tom | juste, 4,5 s (7,5 × 1,2) | **9** |
| Inès | faux | **−1** |
| Max | pas de réponse | **−1** |

**Carte de France (pas de coef)**

| Joueur | Distance | Points |
|---|---|---|
| Tom | 12 km | **10** |
| Léa | 12 km, mais plus lente | **8** |
| Max | 90 km | **5** |
| Inès | 210 km | **0** |
