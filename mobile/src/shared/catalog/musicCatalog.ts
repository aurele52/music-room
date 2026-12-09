import type { CatalogTrack } from '@music-room/shared'

import { LOCAL_CATALOG } from '@music-room/shared'
import { api } from '../api/api'
export type { CatalogTrack } from '@music-room/shared'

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
export const localCatalog: CatalogTrack[] =
  LOCAL_CATALOG.map(track => ({ ...track }))
