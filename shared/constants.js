// Identifiants communs aux trois applications.
export const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Limites fonctionnelles communes.
export const MAX_PLAYLISTS = 20
export const MAX_PLAYLIST_ITEMS = 100

// Source unique du catalogue local.
const localTracks = [
  ['blue-horizon', 'Blue Horizon'],
  ['midnight-groove', 'Midnight Groove'],
  ['summer-night', 'Summer Night'],
  ['morning-light', 'Morning Light'],
  ['neon-city', 'Neon City'],
  ['cosmic-journey', 'Cosmic Journey'],
  ['deep-pulse', 'Deep Pulse'],
  ['golden-sunset', 'Golden Sunset'],
  ['electric-dreams', 'Electric Dreams']
]

export const LOCAL_CATALOG = Object.freeze(
  localTracks.map(([id, title]) => Object.freeze({
    id,
    title,
    artist: 'Music Room',
    premium: false,
    audioUrl: `/api/audio/${id}.wav`
  }))
)

export function isUuid(value) {
  return typeof value === 'string' && UUID_PATTERN.test(value)
}
