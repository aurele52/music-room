import type { CatalogTrack } from './musicCatalog'
import { api } from './api'

export interface LibraryTrack {
  id: string
  title: string
  artist: string
  premium: boolean
  sourceUrl?: string
  license?: string
  eventIds: string[]
  playlistIds: string[]
}

export interface CatalogLibrary {
  userId: string
  subscription: 'FREE' | 'PREMIUM'
  tracks: LibraryTrack[]
}

export function fetchCatalogLibrary(token: string) {
  return api<CatalogLibrary>('/catalog/library', { token })
}


export function libraryChoices(
  library: CatalogLibrary | null
): CatalogTrack[] {
  if (
    !library ||
    library.subscription !== 'PREMIUM' ||
    !Array.isArray(library.tracks)
  ) return []

  return library.tracks
    .filter(track =>
      track.premium &&
      /^wikimedia-[0-9]{1,15}$/.test(track.id)
    )
    .map(track => ({
      id: track.id,
      title: track.title,
      artist: track.artist,
      premium: true,
      sourceUrl: track.sourceUrl,
      license: track.license,
      audioUrl: `/api/audio/${track.id}.wav`
    }))
}
