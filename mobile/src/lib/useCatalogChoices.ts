import {
  fetchCatalogLibrary, libraryChoices
} from './catalogLibrary'
import {
  loadCatalogLibrary, saveCatalogLibrary
} from './offline/database'
import { serializeCache } from './offline/syncChanges'
import {
  useEffect, useRef, useState
} from 'react'
import {
  fetchCatalogChoices,
  searchMusicCatalog,
  type CatalogTrack
} from './musicCatalog'
import { errorMessage } from './api'
import { isCurrentSessionToken } from '../session/SessionProvider'

export function useCatalogChoices(token: string) {
  const [base, setBase] = useState<CatalogTrack[]>([])
  const [external, setExternal] = useState<CatalogTrack[]>([])
  const [saved, setSaved] = useState<CatalogTrack[]>([])
  const [premium, setPremium] = useState(false)
  const [error, setError] = useState('')
  const [searching, setSearching] = useState(false)

  const generation = useRef(0)
  const active = useRef(false)
  const pending = useRef(false)

  useEffect(() => {
    active.current = true
    pending.current = false
    generation.current++

    setBase([])
    setSaved([])
    setExternal([])
    setPremium(false)
    setSearching(false)
    setError('')

    let cancelled = false

    if (token) {
      void fetchCatalogChoices(token)
        .then(async result => {
          if (cancelled || !isCurrentSessionToken(token)) return
          setBase(result.tracks)
          setPremium(result.subscription === 'PREMIUM')

          if (result.subscription !== 'PREMIUM') return

          const current = () =>
            !cancelled && isCurrentSessionToken(token)

          // Afficher les references deja sauvegardees.
          try {
            const cached = await loadCatalogLibrary(result.userId)

            if (current()) {
              setSaved(libraryChoices(cached))
            }
          } catch {
            // Le catalogue principal reste disponible.
          }

          // Actualiser les droits et les references.
          try {
            const library = await fetchCatalogLibrary(token)

            if (!current() || library.userId !== result.userId) return

            setSaved(libraryChoices(library))

            await serializeCache(async () => {
              if (current()) await saveCatalogLibrary(library)
            })
          } catch {
            // Conserver les metadonnees locales.
          }
        })
        .catch(reason => {
          if (!cancelled) setError(errorMessage(reason))
        })
    }

    return () => {
      cancelled = true
      active.current = false
      generation.current++
    }
  }, [token])

  async function search(query: string) {
    if (
      !premium || pending.current ||
      !isCurrentSessionToken(token)
    ) return

    if (query.trim().length < 2) {
      setError('Saisis au moins deux caractères.')
      return
    }

    const request = ++generation.current
    const current = () =>
      active.current &&
      generation.current === request &&
      isCurrentSessionToken(token)

    pending.current = true
    setSearching(true)
    setExternal([])
    setError('')

    try {
      const result = await searchMusicCatalog(token, query)
      if (!current()) return

      setExternal(result)
      if (!result.length) {
        setError('Aucun audio compatible trouvé.')
      }
    } catch (reason) {
      if (current()) setError(errorMessage(reason))
    } finally {
      if (current()) {
        pending.current = false
        setSearching(false)
      }
    }
  }

  return {
    tracks: Array.from(new Map([
      ...base,
      ...(premium ? [...saved, ...external] : [])
    ].map(track => [track.id, track])).values()),
    premium,
    error,
    searching,
    search
  }
}
