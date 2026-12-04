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

## Jouer en ligne depuis ce PC (ngrok)

Les salons vivent dans la mémoire de l'API : l'application doit tourner sur un seul serveur. Pour jouer avec des amis à distance, ce PC sert de serveur et ngrok l'expose en HTTPS.

1. Crée un compte sur [ngrok](https://dashboard.ngrok.com/signup), puis enregistre ton jeton une seule fois : `ngrok config add-authtoken TON_JETON`.
2. Dans **Domains**, récupère ton domaine gratuit (par exemple `xxx.ngrok-free.app`) et renseigne-le dans `.env` : `NGROK_DOMAIN=xxx.ngrok-free.app`.
3. Dans Firebase, ajoute ce domaine dans **Authentication > Settings > Authorized domains**.
4. Arrête `npm run dev` s'il tourne, puis lance `npm.cmd run online`. La commande construit le site, démarre l'API, le serveur web et le tunnel. Partage l'adresse `https://` affichée. `Ctrl+C` arrête tout.

Le PC doit rester allumé pendant la partie. La base reste `.quiz-db/` sur ce PC.

## Questions proposées par les joueurs

Les joueurs connectés ouvrent **Proposer**, choisissent le jeu et envoient la question et sa réponse. Ils retrouvent ensuite le statut de leurs propositions. La proposition est enregistrée dans la base avec `active=false`. Seule une acceptation l’active pour le prochain tirage.

Pour modérer dans cette page, renseigne `QUIZ_MODERATOR_EMAILS` dans le fichier local `.env` avec les adresses Google des modérateurs, séparées par une virgule. Redémarre le serveur et connecte-toi avec l’un de ces comptes.

Tu peux aussi modérer depuis le terminal. Avec la base locale, arrête d’abord le serveur pour libérer la base, puis relance-le après la modération.

```powershell
npm.cmd run moderate -- list
npm.cmd run moderate -- accept ID
npm.cmd run moderate -- reject ID
```

## Carte de France

Les 320 questions de carte portent sur les chefs-lieux d'arrondissement de France métropolitaine, dont 96 préfectures et 224 sous-préfectures. La liste provient du [Code officiel géographique 2026 de l'Insee](https://www.insee.fr/fr/information/8740222), colonnes `CHEFLIEU` des fichiers des arrondissements et des départements. Les coordonnées des communes absentes de l'ancienne liste proviennent de l'[API Découpage administratif](https://geo.api.gouv.fr/decoupage-administratif/communes). La carte actuelle couvre la métropole et la Corse.

Sur la carte, le score dépend de la distance entre le repère et la ville : 4 points jusqu'à 10 km, 3 jusqu'à 50 km, 2 jusqu'à 100 km, 1 jusqu'à 150 km, puis 0 au-delà. Il n'y a pas de bonus de rapidité sur cette question. Pendant la manche, les scores et la justesse des réponses sont masqués. La correction est commune à tous les joueurs : l'admin valide les réponses libres et fait avancer les questions une par une.
