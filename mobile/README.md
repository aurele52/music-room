# Music Room Mobile

Frontend unique Music Room pour Android et Web, développé avec React Native et Expo SDK 58.

## Configuration

Créer le fichier `.env` à partir de `.env.example` et renseigner
l'adresse du serveur API :

    EXPO_PUBLIC_API_URL=https://adresse-de-l-api

L'adresse ne doit pas contenir le suffixe `/api`. Sur le PC avec tunnel SSH,
utiliser `http://localhost:3100` dans les paramètres serveur. Sur Android,
utiliser une adresse accessible depuis le téléphone (par exemple Tailscale).
`EXPO_PUBLIC_APP_WEB_URL` définit la destination des liens de partage.
`http://localhost:8081` convient au PC avec tunnel, mais pas à un autre appareil.
Le backend doit utiliser la même destination pour `WEB_URL` (liens email).

## Lancement

Depuis la racine du projet :

    make mobile

## Fonctionnalités

- Inscription et connexion.
- Authentification Google.
- Gestion du profil et des amis.
- Création et découverte d'événements.
- Gestion des invitations.
- Propositions et votes musicaux.
- Édition collaborative de playlists.
- Lecture musicale.
- Restrictions horaires et géographiques.
- Synchronisation en temps réel.
- Mode hors ligne réservé aux plateformes natives.
- Gestion des abonnements.
- Découverte Bluetooth sur Android.

## Authentification

Le jeton de session est conservé dans Secure Store sur les plateformes natives
et dans le stockage de session du navigateur sur Web.
La session est vérifiée auprès du serveur au démarrage.

## Tests

Depuis la racine du projet :

    pnpm --filter music-room-mobile check
    pnpm --filter music-room-mobile check:tests
    pnpm --filter music-room-mobile test
    pnpm --filter music-room-mobile lint
    pnpm --filter music-room-mobile build
