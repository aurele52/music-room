import type { CatalogLibrary } from '@music-room/shared'

import { api } from '../api/api'
export type { LibraryTrack, CatalogLibrary } from '@music-room/shared'

export function fetchCatalogLibrary(token: string) {
  return api<CatalogLibrary>('/catalog/library', { token })
}

export { libraryChoices } from '@music-room/shared'
