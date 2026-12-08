import {
  apiUrl, serverFetch
} from './serverConfiguration'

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

interface Library {
  userId: string
  subscription: 'FREE' | 'PREMIUM'
  tracks: LibraryTrack[]
}

function storageKey(userId: string) {
  const origin = new URL(
    apiUrl('/api/catalog/library'),
    window.location.origin
  ).origin

  return 'musicroom.library.v1:' + origin + ':' + userId
}

export async function refreshCatalogLibrary(
  token: string,
  userId: string,
  current: () => boolean
) {
  const response = await serverFetch('/api/catalog/library', {
    headers: { Authorization: `Bearer ${token}` }
  })

  if (!current()) return

  if (response.status === 401) {
    clearCatalogLibrary(userId)
    return
  }

  if (!response.ok) return

  const result = await response.json() as Library

  if (!current() || result.userId !== userId) return

  localStorage.setItem(
    storageKey(userId),
    JSON.stringify({
      ...result,
      updatedAt: Date.now()
    })
  )
}

export function clearCatalogLibrary(userId: string) {
  try {
    localStorage.removeItem(storageKey(userId))
  } catch {
    // Stockage local indisponible.
  }
}

export function loadCatalogLibrary(
  userId: string
): Library | null {
  try {
    const value = JSON.parse(
      localStorage.getItem(storageKey(userId)) ?? 'null'
    )

    if (
      !value ||
      value.userId !== userId ||
      !Number.isFinite(value.updatedAt) ||
      Date.now() - value.updatedAt >= 86400000 ||
      !Array.isArray(value.tracks)
    ) return null

    return {
      userId,
      subscription: value.subscription,
      tracks: value.tracks
    }
  } catch {
    return null
  }
}
