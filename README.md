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
- pnpm
- Podman avec Compose, ou Docker avec Compose (`PROVIDER=docker`)
- Python 3

## Installation

Configurer les fichiers `.env` avec `make env` (ou `make env PROVIDER=docker`).
Renseigner le Client ID Google au moment de la correction. Les fichiers
existants sont conserves par le script.
Utiliser le meme `PROVIDER` pour les commandes concernant les conteneurs.

Installer les dependances :

    make install

Demarrer PostgreSQL et Mailpit :

    make db
    make mail

Appliquer les migrations :

    make migrate

## Lancement

Dans deux terminaux sur la machine serveur :

    make dev       # API
    make mobile    # Expo Android et Web

Sur le PC client, ouvrir un tunnel SSH vers cette machine :

    ssh -N -o ExitOnForwardFailure=yes \
      -L 8081:127.0.0.1:8081 \
      -L 3100:127.0.0.1:3100 \
      -L 8025:127.0.0.1:8025 utilisateur@serveur

Ouvrir http://localhost:8081 et, si necessaire, configurer
http://localhost:3100 comme adresse API dans les parametres du frontend.
Pour Google Web, autoriser l'origine http://localhost:8081 dans Google Cloud.
Sur Android, utiliser le build natif compatible SDK 58, le serveur Metro
et l'adresse API joignable depuis le telephone (par exemple via Tailscale).
Le tunnel SSH du PC ne concerne pas le telephone.

`make api` est un alias de lancement du backend. `make web` lance
Expo directement en mode Web, en alternative a `make mobile`, pas en parallele.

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

`make build` compile le backend et exporte les bundles Expo Web et Android.
Un export Android n'est pas un APK.
`make test` verifie TypeScript, ESLint, les tests mobiles, les deux exports
Expo et les tests backend dans la base PostgreSQL isolee `musicroom_test`.
Pour Docker, utiliser `make test PROVIDER=docker`.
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

## Tooling 

[android studio]("https://developer.android.com/studio/install")


### Creer les recipients locaux pour le sdk android studio 
```sh
mkdir -p /var/tmp/fratardi/android/studio-config /var/tmp/fratardi/android/studio-system /var/tmp/fratardi/android/studio-plugins /var/tmp/fratardi/android/studio-log

```

```sh
mkdir /var/tmp/android_studio
mkdir /var/tmp/android_studio/gradle
mkdir /var/tmp/android_studio/envHolder
cd /var/tmp/android_studio
wget https://edgedl.me.gvt1.com/android/studio/ide-zips/2026.2.3.6/android-studio-rabbit3-linux.tar.gz
tar -xvf android-studio-rabbit3-linux.tar.gz
```

### Recipients  emulateur
```sh
mkdir -p /var/tmp/$USER/android-avd
mv ~/.android/avd/* /var/tmp/$USER/android-avd/
```

### ajouter ca dans le .bashrc ou/et .shrc 
```sh
export ANDROID_AVD_HOME="/var/tmp/$USER/android-avd"
```