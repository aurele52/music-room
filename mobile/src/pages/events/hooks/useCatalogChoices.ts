import { nativeOfflineEnabled } from '../../../shared/platform/capabilities'
import { useEffect, useRef, useState } from 'react'
import { createUseCatalogChoices } from '@music-room/shared'

import {
  fetchCatalogLibrary, libraryChoices
} from '../../../shared/catalog/catalogLibrary'

import {
  loadCatalogLibrary, saveCatalogLibrary
} from '../../../offline/database'

import { serializeCache } from '../../../offline/syncChanges'

import {
  fetchCatalogChoices,
  searchMusicCatalog,
  type CatalogTrack
} from '../../../shared/catalog/musicCatalog'

import { errorMessage } from '../../../shared/api/api'
import { isCurrentSessionToken } from '../../../session/SessionProvider'

export const useCatalogChoices =
  createUseCatalogChoices<CatalogTrack>(
    { useEffect, useRef, useState },
    {
      fetchBase: fetchCatalogChoices,
      search: searchMusicCatalog,
      isCurrentToken: isCurrentSessionToken,
      loadError: errorMessage,
      searchError: errorMessage,
      shortQueryMessage: 'Saisis au moins deux caractères.',

      async loadSaved(token, result, current, publish) {
        const userId = result.userId
        if (!userId || !current()) return

        if (nativeOfflineEnabled) try {
          const cached = await loadCatalogLibrary(userId)
          if (current()) publish(libraryChoices(cached))
        } catch {
          // Le catalogue principal reste disponible.
        }

        if (!current()) return

        try {
          const library = await fetchCatalogLibrary(token)

          if (!current() || library.userId !== userId) return

          publish(libraryChoices(library))

          if (nativeOfflineEnabled) await serializeCache(async () => {
            if (current()) await saveCatalogLibrary(library)
          })
        } catch {
          // Conserver les metadonnees locales.
        }
      }
    }
  )
