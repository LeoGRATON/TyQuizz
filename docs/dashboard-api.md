# Tableau de bord personnel

## `GET /api/dashboard`

Requiert `X-Firebase-Token`, un jeton Firebase Google valide. Répond uniquement avec les résultats du compte authentifié. Une absence de jeton ou un jeton expiré renvoie `401`; un autre fournisseur renvoie `403`.

Réponse `200` :

```json
{
  "participations": 3,
  "wins": 1,
  "exactColors": 2,
  "stars": 3,
  "games": [
    {"game": "color", "played": 4, "correct": 3, "incorrect": 1}
  ]
}
```

Les résultats sont enregistrés une fois, à la publication de la correction finale, par salon, manche et compte. Une participation est une manche terminée. Une victoire suit la couronne du classement final ; les égalités où tous les joueurs ont le même score ne donnent pas de couronne. Une étoile est attribuée par victoire et par réponse exactement identique à la couleur cible. Pour le petit bac, `played` compte les grilles, tandis que `correct` et `incorrect` comptent les cases, y compris les cases vides. Pour les autres jeux, les réponses absentes comptent comme incorrectes. Les résultats des anciennes parties ne sont pas disponibles.
