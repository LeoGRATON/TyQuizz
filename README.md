# TyQuizz

## Lancer l'application en local

Prérequis : Node.js et npm. Depuis la racine du projet, dans PowerShell :

```powershell
npm.cmd install
Copy-Item .env.example .env
```

Renseigne les quatre variables `VITE_FIREBASE_*` dans `.env`, puis initialise la base locale et démarre l'application :

```powershell
npm.cmd run db:setup
npm.cmd run dev
```

Ouvre **http://127.0.0.1:5173/**. `dev` lance maintenant l'API sur le port 3100 et l'interface Vite sur le port 5173 dans le même terminal. Arrête-les avec `Ctrl+C`. Les commandes `db:setup` et `install` ne sont nécessaires qu'à la première installation (ou après une mise à jour des données ou dépendances).

Sur certains Windows, PowerShell bloque `npm.ps1` et `npm run dev` échoue avec `PSSecurityException`. Utilise `npm.cmd` comme ci-dessus : il n'est pas nécessaire de modifier la politique d'exécution de PowerShell. Dans un terminal `cmd`, `npm run dev` fonctionne aussi.

## Connexion Google

1. Crée un projet dans [Firebase Console](https://console.firebase.google.com/) et ajoute une application Web.
2. Dans **Authentication > Sign-in method**, active **Google**.
3. Dans **Authentication > Settings > Authorized domains**, autorise le domaine utilisé pour TyQuizz. Pour le développement local, vérifie que `localhost` et `127.0.0.1` sont autorisés si tu utilises ces adresses.
4. Copie `.env.example` vers `.env` et renseigne les quatre valeurs de la configuration de l'application Web Firebase. Le même identifiant de projet est utilisé par le serveur pour vérifier les jetons Google.
5. Lance l'application avec les commandes de la section précédente.

Le serveur exige un jeton Firebase provenant du fournisseur Google pour chaque appel au jeu. Les jetons de salon restent nécessaires pour les droits d'admin et de joueur.

Pour un déploiement, configure les quatre variables `VITE_FIREBASE_*` lors du build Web et `FIREBASE_PROJECT_ID` pour le serveur, avec le même projet Firebase. Ajoute le domaine public dans les domaines autorisés Firebase. Les clés `VITE_*` sont intégrées au JavaScript client ; n'y place pas de clé privée ni de compte de service.

## Carte de France

Les 320 questions de carte portent sur les chefs-lieux d'arrondissement de France métropolitaine, dont 96 préfectures et 224 sous-préfectures. La liste provient du [Code officiel géographique 2026 de l'Insee](https://www.insee.fr/fr/information/8740222), colonnes `CHEFLIEU` des fichiers des arrondissements et des départements. Les coordonnées des communes absentes de l'ancienne liste proviennent de l'[API Découpage administratif](https://geo.api.gouv.fr/decoupage-administratif/communes). La carte actuelle couvre la métropole et la Corse.

Sur la carte, le score dépend de la distance entre le repère et la ville : 4 points jusqu'à 10 km, 3 jusqu'à 50 km, 2 jusqu'à 100 km, 1 jusqu'à 150 km, puis 0 au-delà. Il n'y a pas de bonus de rapidité sur cette question. Pendant la manche, les scores et la justesse des réponses sont masqués. La correction est commune à tous les joueurs : l'admin valide les réponses libres et fait avancer les questions une par une.
