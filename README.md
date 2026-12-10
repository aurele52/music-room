# Music Room

Projet de l'Ecole 42 : application musicale collaborative.

## Services musicaux

- Music Track Vote : propositions et votes sur les morceaux.
- Music Playlist Editor : edition collaborative de playlists.

Les utilisateurs peuvent creer des evenements, inviter leurs amis,
configurer les permissions musicales et partager une soiree par QR code.

## Technologies

- Frontend Android et Web : React Native, Expo SDK 58, TypeScript
- Backend : Express, TypeScript
- Base de donnees : PostgreSQL, Prisma
- Temps reel : Socket.IO
- Monorepo : pnpm, Turborepo
- IoT : Bluetooth Low Energy, C#

## Structure

- api/ : serveur REST, temps reel et base de donnees
- mobile/ : frontend unique Android et Web (Expo)
- shared/ : contrats et logique partages
- iot/ : developpements du bonus IoT
- scripts/ : validation du projet
- docs/ : documentation technique

## Prerequis

- Node.js
- pnpm (version declaree dans package.json)
- Docker avec Docker Compose
- Python 3
- Java et Android SDK pour compiler l'APK Android

## Installation

    make install

Cette commande configure les fichiers .env, installe les
dependances, genere Prisma et les audios de demonstration,
demarre PostgreSQL et Mailpit et applique les migrations.

Les fichiers .env existants sont conserves.
Configurer le Client ID Google pour utiliser Google Sign-In.

## Reinitialisation

    make reset

ATTENTION : supprime les conteneurs et volumes Docker du projet,
puis reinstalle Music Room avec une base de donnees vide.

Les fichiers .env sont conserves.

## Lancement

Dans deux terminaux :

    make dev
    make mobile

La version Web peut aussi etre lancee directement :

    make web

Si le serveur est distant, utiliser un tunnel SSH depuis le PC :

    ssh -N -o ExitOnForwardFailure=yes \\
      -L 8081:127.0.0.1:8081 \\
      -L 3100:127.0.0.1:3100 \\
      -L 8025:127.0.0.1:8025 utilisateur@serveur

Application Web : http://localhost:8081
API : http://localhost:3100
Swagger : http://localhost:3100/api/docs/
Mailpit : http://localhost:8025

Sur Android, configurer une adresse API et un serveur Metro
accessibles depuis le telephone.

## Compilation

    make build

Compile le backend, exporte Expo Web et Android,
genere le projet Android et compile l'APK debug.

APK :

    mobile/android/app/build/outputs/apk/debug/app-debug.apk

## Ports

| Service | Port par defaut ou configure |
|---|---|
| API | 3100 |
| Expo (Web et Metro) | 8081 |
| PostgreSQL | 5433 |
| Mailpit SMTP | 1025 |
| Mailpit Web | 8025 |
| API de test isolee | 3199 |

## Validation

    make check
    make lint
    make build
    make test

`make build` compile egalement l'APK Android.
`make test` verifie TypeScript, ESLint, les tests mobiles, les deux exports
Expo et les tests backend dans la base PostgreSQL isolee `musicroom_test`.
Les anciens tests Vite restent consultables dans l'historique Git;
les interactions graphiques Expo doivent aussi etre verifiees manuellement.

## Documentation

- docs/API.md : endpoints et contrats HTTP
- docs/PERFORMANCE.md : tests de charge et performances

## Bonus

- Support multiplateforme
- IoT
- Abonnements gratuits et payants
- Mode hors ligne

Les bonus sont en cours de developpement et de validation.

## Securite

Les fichiers .env et les identifiants ne doivent jamais etre
ajoutes au depot Git.
