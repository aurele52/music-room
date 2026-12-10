# Validation du frontend Expo

Le frontend `mobile/` remplace l'ancien frontend Vite. Les exports Metro et
les tests de logique ne prouvent pas à eux seuls le fonctionnement de
l'interface sur un appareil. Les 107 cas des 12 anciens fichiers `web/tests/`
restent consultables dans Git (commit `53fdfd4`, par exemple).

| Ancienne suite | Couverture de remplacement / contrôle manuel |
| --- | --- |
| EventConcurrency | asyncFence, latestRequestGate, eventParticipation ; changer de compte ou d'événement pendant une réponse lente |
| EventQuickAccess | entryLinks, eventAccess ; ouvrir un QR code, se connecter, accepter une invitation et vérifier un refus d'accès |
| FrontendNavigation, navigation | Expo Router ; boutons de navigation, retour navigateur et retour Android, liens directs, maintien du lecteur |
| KnownDevices | deviceIdentity ; vérifier la persistance de l'appareil web et la séparation des comptes |
| LiveSession | musicSessions, realtimeSession, playbackStore ; lecture réelle, commandes, fin de morceau sur une autre page |
| MusicPolicyEditor, policyForm | musicPolicies, voteCoordinates ; édition des deux politiques, dates et zone GPS |
| PlaylistEditor | musicPlaylistActions, playlistOwnership, eventRealtime ; édition simultanée, révocation, déplacement par glisser-déposer |
| TrackVote | musicTracks, musicActions, voteCoordinates ; classement, vote, refus GPS, restrictions |
| eventRealtime | eventRealtime, realtimeSession, intégration Socket.IO réelle |
| serverConfiguration | serverConfiguration ; modifier l'origine de l'API et vérifier l'isolation des sessions |

## Contrôles sur le PC et le téléphone

- [ ] Connexion classique et Google, association et dissociation Google.
- [ ] Validation email et réinitialisation via Mailpit (liens ouverts sur le PC avec tunnel SSH).
- [ ] Recherche, création, modification et suppression d'événement.
- [ ] Partage web par QR code, accès invité et accès refusé sans invitation.
- [ ] Votes et édition collaborative sur deux comptes, révocation des droits.
- [ ] Lecture persistante pendant la navigation et arrêt à la déconnexion.
- [ ] Glisser-déposer sur Web, boutons Monter/Descendre sur Android.
- [ ] Mode hors ligne natif et absence de mode hors ligne sur Web.
- [ ] Bluetooth sur Android avec un appareil compatible.

La comparaison des suites indique une couverture de logique, pas une équivalence
complète des anciens tests React DOM. Ne pas considérer les contrôles ci-dessus
comme effectués sans les avoir réellement réalisés.
