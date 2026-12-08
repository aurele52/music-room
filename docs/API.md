# Music Room — API REST

Swagger : http://localhost:3100/api/docs/

Les routes protégées utilisent un JWT Bearer.
Les requêtes et réponses utilisent JSON, sauf les fichiers WAV.
Les exemples sont à adapter aux identifiants réels.


## Systeme

| Méthode | Route | Description | Succès |
|---|---|---|---|
| GET | `/` | Présentation du serveur | 200 |
| GET | `/api/health` | État du serveur et de PostgreSQL | 200 |

## Authentification

| Méthode | Route | Description | Succès |
|---|---|---|---|
| POST | `/api/auth/register` | Créer un compte | 201 |
| POST | `/api/auth/login` | Connexion et récupération du JWT | 200 |
| GET | `/api/auth/me` | Utilisateur connecté | 200 |
| POST | `/api/auth/verify-email` | Vérifier son email | 200 |
| POST | `/api/auth/resend-verification` | Renvoyer le lien de vérification | 200 |
| POST | `/api/auth/forgot-password` | Demander une réinitialisation | 200 |
| POST | `/api/auth/reset-password` | Modifier le mot de passe | 200 |

## Google

| Méthode | Route | Description | Succès |
|---|---|---|---|
| POST | `/api/auth/google/login` | Connexion Google | 200 |
| POST | `/api/auth/google/link` | Associer Google au compte | 200 |
| GET | `/api/auth/google/status` | État de la liaison Google | 200 |
| DELETE | `/api/auth/google/link` | Dissocier Google | 200 |

## Profils

| Méthode | Route | Description | Succès |
|---|---|---|---|
| GET | `/api/profile/me` | Consulter son profil | 200 |
| PATCH | `/api/profile/me` | Modifier son nom | 200 |
| PUT | `/api/profile/me/information` | Modifier ses informations personnelles | 200 |
| PATCH | `/api/profile/me/visibility` | Modifier sa visibilité | 200 |
| GET | `/api/profile/me/music` | Consulter ses préférences | 200 |
| PUT | `/api/profile/me/music` | Modifier ses préférences | 200 |
| GET | `/api/profile/search` | Rechercher des utilisateurs | 200 |
| GET | `/api/profile/{userId}` | Consulter un profil accessible | 200 |

## Appareils

| Méthode | Route | Description | Succès |
|---|---|---|---|
| GET | `/api/profile/me/devices` | Lister ses appareils connus | 200 |
| PUT | `/api/profile/me/devices/{installationId}` | Enregistrer ou actualiser un appareil | 200 |

## Amis

| Méthode | Route | Description | Succès |
|---|---|---|---|
| GET | `/api/friends` | Lister ses relations | 200 |
| POST | `/api/friends/requests` | Envoyer une demande | 201 |
| POST | `/api/friends/requests/{id}/accept` | Accepter une demande | 200 |
| DELETE | `/api/friends/requests/{id}` | Refuser ou annuler une demande | 200 |
| DELETE | `/api/friends/{userId}` | Supprimer un ami | 200 |

## Evenements

| Méthode | Route | Description | Succès |
|---|---|---|---|
| POST | `/api/events` | Créer un événement | 201 |
| GET | `/api/events/mine` | Lister ses événements | 200 |
| GET | `/api/events/discover` | Découvrir les événements publics | 200 |
| GET | `/api/events/{id}` | Consulter un événement | 200 |
| PUT | `/api/events/{id}` | Modifier un événement | 200 |
| DELETE | `/api/events/{id}` | Supprimer un événement | 200 |

## Invitations

| Méthode | Route | Description | Succès |
|---|---|---|---|
| GET | `/api/events/invitations/mine` | Lister ses invitations | 200 |
| POST | `/api/events/invitations/{id}/accept` | Accepter une invitation | 200 |
| DELETE | `/api/events/invitations/{id}` | Refuser une invitation ou quitter un événement | 200 |
| GET | `/api/events/{id}/invitations` | Lister les invités | 200 |
| POST | `/api/events/{id}/invitations` | Inviter un utilisateur | 201 |
| DELETE | `/api/events/{id}/invitations/{invitationId}` | Retirer un invité | 200 |

## Permissions musicales

| Méthode | Route | Description | Succès |
|---|---|---|---|
| GET | `/api/events/{id}/music-policies` | Consulter les permissions | 200 |
| PUT | `/api/events/{id}/music-policies` | Modifier les permissions et restrictions | 200 |

## Catalogue

| Méthode | Route | Description | Succès |
|---|---|---|---|
| GET | `/api/catalog` | Catalogue accessible selon abonnement | 200 |
| GET | `/api/audio/{filename}` | Fichier WAV gratuit ou Premium autorisé | 200 |

## Abonnement

| Méthode | Route | Description | Succès |
|---|---|---|---|
| GET | `/api/subscription` | Consulter son abonnement | 200 |
| PATCH | `/api/subscription` | Changer son abonnement | 200 |

## Music Track Vote

| Méthode | Route | Description | Succès |
|---|---|---|---|
| GET | `/api/tracks/events/{eventId}` | Classement des votes | 200 |
| POST | `/api/tracks/events/{eventId}` | Proposer un morceau | 201 |
| DELETE | `/api/tracks/{trackId}` | Supprimer une proposition | 200 |
| POST | `/api/tracks/{trackId}/vote` | Voter pour un morceau | 201 |
| DELETE | `/api/tracks/{trackId}/vote` | Retirer son vote | 200 |

## Music Playlist Editor

| Méthode | Route | Description | Succès |
|---|---|---|---|
| GET | `/api/playlists/events/{eventId}` | Lister les playlists accessibles | 200 |
| POST | `/api/playlists/events/{eventId}` | Créer une playlist | 201 |
| PATCH | `/api/playlists/{playlistId}/policies` | Modifier les droits de sa playlist | 200 |
| DELETE | `/api/playlists/{playlistId}` | Supprimer une playlist | 200 |
| POST | `/api/playlists/{playlistId}/items` | Ajouter un morceau | 201 |
| DELETE | `/api/playlists/{playlistId}/items/{itemId}` | Retirer un morceau | 200 |
| PUT | `/api/playlists/{playlistId}/order` | Modifier l'ordre des morceaux | 200 |

## Sessions musicales

| Méthode | Route | Description | Succès |
|---|---|---|---|
| GET | `/api/sessions/events/{eventId}` | Consulter la session | 200 |
| POST | `/api/sessions/events/{eventId}/start` | Préparer depuis les votes ou une playlist | 201 |
| POST | `/api/sessions/events/{eventId}/control` | Contrôler la lecture | 200 |

## Fonctionnement et permissions

- Authentification par JWT et vérification email.
- Google : connexion, association et dissociation.
- Profils PUBLIC, FRIENDS ou PRIVATE.
- Informations personnelles : 500 caractères par champ.
- Appareils connus : 50 installations maximum par compte.
- Événements publics ou privés avec invitations.
- Permissions musicales PUBLIC ou INVITED_ONLY.
- Votes limitables par horaire et position GPS.
- Rayon GPS compris entre 1 et 50000 mètres.
- Maximum 20 playlists par événement.
- Maximum 100 morceaux par playlist, sans doublons.
- Le créateur et l'organisateur peuvent gérer la playlist
  selon leurs droits sur l'événement.
- Révisions et transactions pour gérer les accès concurrents.
- Lecture depuis les votes ou une playlist.
- Modification collaborative pendant la lecture.
- Le prochain morceau est recalculé par le serveur.
- Commandes : play, pause, next, ended, stop.
- Le contrôle de lecture est réservé à l'organisateur.

## Catalogue et abonnement

Catalogue de neuf compositions locales gratuites
et d'une recherche Wikimedia réservée aux abonnés Premium.

API Wikimedia Commons, sans clé API :

- Emotional Piano — triangelx (CC0)
  https://commons.wikimedia.org/wiki/File:Emotional_piano.wav
- Lo-Res Legend — NenhumaFênix (CC0)
  https://commons.wikimedia.org/wiki/File:Lo-Res_Legend.wav

Lecture en streaming, sans conservation de fichier externe.
Une indisponibilité externe peut produire une erreur HTTP 503.

Les propositions utilisent catalogTrackId.
Les playlists acceptent des titres libres, mais seuls les
morceaux reconnus et autorisés sont jouables.

Les fichiers Premium nécessitent un JWT Premium ou une
URL signée valide pour le morceau courant d'une session.
Le changement d'abonnement est simulé, sans paiement réel.

## Mode hors ligne

Le mobile conserve ses playlists localement.
La synchronisation réutilise les routes d'ajout, suppression
et réorganisation des morceaux avec une garde offline.
Le serveur contrôle les permissions et les révisions.
Les données locales sont isolées par serveur.

## Temps réel — Socket.IO

Connexion sur /socket.io avec auth: { token: JWT }.

Abonnements : tracks:join, playlists:join, session:join.
Désabonnements : tracks:leave, playlists:leave, session:leave.

Notifications :

- tracks:changed
- playlists:changed
- session:changed
- event:access-changed
- friends:changed
- events:changed
- events:discovery-changed
- event:participants-changed

Les notifications déclenchent une relecture REST.

## Codes HTTP principaux

| Code | Signification |
|---|---|
| 200 | Succès |
| 201 | Création |
| 206 | Audio partiel |
| 400 | Entrée invalide |
| 401 | Authentification requise |
| 403 | Action interdite |
| 404 | Ressource introuvable ou inaccessible |
| 409 | Conflit ou révision obsolète |
| 429 | Trop de requêtes |
| 500 | Erreur interne |
| 503 | Service indisponible |

## Références

- [Spécification OpenAPI](openapi.json)
- [Rapport de performance](PERFORMANCE.md)

Swagger fournit les exemples de requêtes REST.
Les contrôleurs restent la référence pour les validations
et les structures complètes des réponses.

Total : 61 opérations HTTP, hors Swagger.


## Recherche Wikimedia

GET /api/catalog/search?q=piano

Authentification et abonnement Premium obligatoires.
Recherche de fichiers WAV en CC0 ou dans le domaine public.

Les resultats contiennent leur identifiant, titre, artiste,
licence et URL source.

Les morceaux selectionnes sont references par catalogTrackId.
Le serveur conserve uniquement leurs metadonnees.

La lecture externe transmet le flux sans ecrire de fichier WAV.


### Bibliothèque musicale locale

GET /api/catalog/library

Authentification obligatoire. Disponible en FREE et PREMIUM.

Renvoie les métadonnées des morceaux appartenant aux événements
organisés ou rejoints et aux playlists possédées et accessibles.

Les clients sauvegardent ces informations par utilisateur
et par serveur : SQLite sur mobile, localStorage sur le Web.

Actualisation en ligne toutes les 30 secondes au premier plan.
Durée maximale de consultation du cache : 24 heures.

Aucun fichier audio externe n'est enregistré localement.
La lecture Wikimedia nécessite une connexion Internet.


### Selection des morceaux

Le catalogue initial contient neuf compositions locales pour
tous les comptes.

Les abonnes Premium peuvent rechercher des morceaux Wikimedia
Commons et retrouver les references de leur bibliotheque.

Music Track Vote et Music Playlist Editor utilisent le meme
selecteur sur chaque plateforme.

POST /api/playlists/:playlistId/items exige catalogTrackId.
Le serveur retrouve le titre et l'artiste canoniques.
La saisie libre n'est plus acceptee.

Les metadonnees de bibliotheque sont sauvegardees par compte
et par serveur dans SQLite ou localStorage.

Les references externes deja sauvegardees peuvent etre ajoutees
hors ligne avec le dernier statut Premium connu. Le serveur
verifie a nouveau l'abonnement lors de la synchronisation.

Aucun fichier audio Wikimedia n'est conserve par l'application.
La lecture externe necessite une connexion Internet.
