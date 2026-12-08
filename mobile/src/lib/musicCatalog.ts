import { api } from './api'

export interface CatalogTrack {
  id: string
  title: string
  artist: string
  audioUrl: string
  premium?: boolean
  sourceUrl?: string
  license?: string
}

export async function fetchMusicCatalog(
  token: string
): Promise<CatalogTrack[]> {
  const result = await api<{ tracks: CatalogTrack[] }>(
    '/catalog',
    { token }
  )

  return result.tracks
}


export async function fetchCatalogChoices(token: string) {
  return api<{
    userId: string
    subscription: 'FREE' | 'PREMIUM'
    tracks: CatalogTrack[]
  }>('/catalog', { token })
}

export async function searchMusicCatalog(
  token: string,
  query: string
): Promise<CatalogTrack[]> {
  const result = await api<{ tracks: CatalogTrack[] }>(
    `/catalog/search?q=${encodeURIComponent(query.trim())}`,
    { token }
  )

  return result.tracks
}

// Catalogue connu, utilisable sans connexion.
export const localCatalog: CatalogTrack[] = [
  ['blue-horizon', 'Blue Horizon'],
  ['midnight-groove', 'Midnight Groove'],
  ['summer-night', 'Summer Night'],
  ['morning-light', 'Morning Light'],
  ['neon-city', 'Neon City'],
  ['cosmic-journey', 'Cosmic Journey'],
  ['deep-pulse', 'Deep Pulse'],
  ['golden-sunset', 'Golden Sunset'],
  ['electric-dreams', 'Electric Dreams']
].map(([id, title]) => ({
  id,
  title,
  artist: 'Music Room',
  premium: false,
  audioUrl: `/api/audio/${id}.wav`
}))
