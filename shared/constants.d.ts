export const UUID_PATTERN: RegExp

export const MAX_PLAYLISTS: 20
export const MAX_PLAYLIST_ITEMS: 100

interface LocalCatalogTrack {
  readonly id: string
  readonly title: string
  readonly artist: 'Music Room'
  readonly premium: false
  readonly audioUrl: string
}

export const LOCAL_CATALOG: readonly LocalCatalogTrack[]

export function isUuid(
  value: unknown
): value is string
