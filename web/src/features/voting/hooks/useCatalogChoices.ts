import { useEffect, useRef, useState } from 'react'

import {
  createUseCatalogChoices, libraryChoices
} from '@music-room/shared'

import {
  loadCatalogLibrary,
  refreshCatalogLibrary
} from '../../../services/catalogLibrary'

import { serverFetch } from '../../../services/serverConfiguration'
import type { CatalogTrack } from '../types'

async function request(token: string, path: string) {
  const response = await serverFetch(path, {
    headers: { Authorization: `Bearer ${token}` }
  })

  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.error || 'Catalogue indisponible')
  }

  return result as {
    userId?: string
    subscription?: string
    tracks: CatalogTrack[]
  }
}

export const useCatalogChoices =
  createUseCatalogChoices<CatalogTrack>(
    { useEffect, useRef, useState },
    {
      fetchBase: token => request(token, '/api/catalog'),

      async search(token, query) {
        const result = await request(
          token,
          `/api/catalog/search?q=${encodeURIComponent(query)}`
        )
        return result.tracks
      },

      loadError: reason =>
        reason instanceof Error ? reason.message : String(reason),

      searchError: reason =>
        reason instanceof Error
          ? reason.message
          : 'Recherche indisponible',

      async loadSaved(token, result, current, publish) {
        const userId = result.userId
        if (!userId) return

        const sessionCurrent = () =>
          current() &&
          sessionStorage.getItem('token') === token

        function restore() {
          if (sessionCurrent()) {
            publish(libraryChoices(loadCatalogLibrary(userId!)))
          }
        }

        if (!sessionCurrent()) return

        restore()

        try {
          await refreshCatalogLibrary(
            token, userId, sessionCurrent
          )
          restore()
        } catch {
          // Conserver les references locales.
        }
      }
    }
  )
