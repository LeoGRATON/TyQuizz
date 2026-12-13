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

Les questions d'animaux, de portraits et de logos sont lues directement depuis leurs fichiers JSON à chaque nouveau tirage. Les images sont servies depuis `public/games/`, sans chargement externe pendant une partie. Les angles, couleurs, défis de réflexe et nuages de points sont générés à chaque manche.

Chaque manche de 20 questions comprend les nouveaux modes. Une bonne réponse rapide vaut jusqu'à 10 points ; le score décroît progressivement jusqu'à 1 point à la fin du chrono. Pour la carte, l'angle, la couleur, la mémoire et le Petit bac, la précision ou le nombre de cases validées multiplie ce score. Une réponse fausse ou passée vaut 0. Le défi « chrono » demande de cliquer au bout d'un temps tiré entre 1 et 10 s, sans voir le compteur : le plus proche gagne.

Sources des photos conservées localement : animaux [Unsplash](https://unsplash.com/) et images déjà utilisées dans le classement, portrait d'[Albert Einstein](https://www.nobelprize.org/prizes/physics/1921/einstein/biographical/) sur NobelPrize.org, portrait historique de [Marie Curie](https://www.geschiedenisinminifiguren.nl/per-tijdvak/1900-1950-wereldoorlogen/1900-1940/marie-curie). Les logos sont issus des [tracés de marque Simple Icons](https://github.com/simple-icons/simple-icons). `npm.cmd run logos:build` régénère leurs versions de jeu.

La carte du jeu « Capitales du monde » et ses points proviennent de [Natural Earth](https://github.com/nvkelso/natural-earth-vector), jeu de données du domaine public. `node scripts/build-world-capitals.mjs` régénère `public/games/world.svg` et `worldCapital.json` depuis les données conservées dans `data/natural-earth/`.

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

## Héberger sur un VPS avec Coolify

Le `Dockerfile` construit le site et lance `scripts/start.mjs` : mise à jour des questions (seed), API et site sur le port 4173. Les salons vivant en mémoire, garde **une seule instance**.

1. **Base de données** : dans le projet Coolify, ajoute une ressource **PostgreSQL**. Copie son URL de connexion interne (`postgres://…`).
2. **Application** : ajoute une ressource depuis le dépôt GitHub, branche à déployer, **Build Pack : Dockerfile**, port exposé **4173**. Renseigne ton domaine (`https://quiz.mondomaine.fr`) ; Coolify gère le certificat HTTPS.
3. **Variables d'environnement** :
   - `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` : coche **Build Variable** (elles sont intégrées au site au build).
   - `FIREBASE_PROJECT_ID` : même valeur que `VITE_FIREBASE_PROJECT_ID`.
   - `DATABASE_URL` : l'URL interne PostgreSQL de l'étape 1.
   - `QUIZ_MODERATOR_EMAILS` : adresses des modérateurs, séparées par une virgule.
   - `PUBLIC_HOST` (facultatif) : le domaine sans `https://`, si Coolify ne fournit pas `COOLIFY_FQDN`.
4. **Stockage** : ajoute un volume persistant monté sur `/data` (historique des tirages, pour éviter les répétitions de questions).
5. **Firebase** : ajoute le domaine dans **Authentication > Settings > Authorized domains**.
6. **Deploy**. Chaque nouveau déploiement rejoue le seed : les questions ajoutées aux fichiers JSON sont importées automatiquement.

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

Sur la carte, la précision dépend de la distance entre le repère et la ville : précision maximale jusqu'à 10 km, puis 75 % jusqu'à 50 km, 50 % jusqu'à 100 km, 25 % jusqu'à 150 km, et 0 au-delà. La rapidité compte aussi. Pendant la manche, les scores et la justesse des réponses sont masqués. La correction est commune à tous les joueurs : l'admin valide les réponses libres et fait avancer les questions une par une.
