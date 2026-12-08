const freeTracks = [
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

export const externalAudioFiles: Record<string, string> = {
  'wikimedia-emotional-piano': 'File:Emotional piano.wav',
  'wikimedia-lo-res-legend': 'File:Lo-Res Legend.wav'
}

function catalogTrack(
  id: string,
  title: string,
  premium: boolean,
  artist = 'Music Room'
) {
  return {
    id,
    title,
    artist,
    premium,
    audioUrl: `/api/audio/${id}.wav`
  }
}

export const musicCatalog = [
  ...freeTracks.map(([id, title]) =>
    catalogTrack(id, title, false)
  ),
  catalogTrack(
    'wikimedia-emotional-piano',
    'Emotional Piano',
    true,
    'triangelx'
  ),
  catalogTrack(
    'wikimedia-lo-res-legend',
    'Lo-Res Legend',
    true,
    'NenhumaFênix'
  )
]

export function availableCatalog(
  _subscription: 'FREE' | 'PREMIUM'
) {
  return musicCatalog.filter(track =>
    !track.premium
  )
}

export function findCatalogTrack(
  title: string,
  artist: string
) {
  return musicCatalog.find(track =>
    track.title.toLowerCase() === title.toLowerCase() &&
    track.artist.toLowerCase() === artist.toLowerCase()
  )
}

export function findCatalogTrackById(id: unknown) {
  return musicCatalog.find(track => track.id === id)
}
