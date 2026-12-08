import {
  loadCatalogLibrary,
  refreshCatalogLibrary
} from '../../../services/catalogLibrary'
import { useEffect, useRef, useState } from 'react'
import { serverFetch } from '../../../services/serverConfiguration'
import type { CatalogTrack } from '../types'

export function useCatalogChoices(token: string) {
  const [base, setBase] = useState<CatalogTrack[]>([])
  const [external, setExternal] = useState<CatalogTrack[]>([])
  const [saved, setSaved] = useState<CatalogTrack[]>([])
  const [premium, setPremium] = useState(false)
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState('')

  const generation = useRef(0)
  const active = useRef(false)
  const pending = useRef(false)

  async function request(path: string) {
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
      void request('/api/catalog')
        .then(async result => {
          if (cancelled) return
          setBase(result.tracks)
          setPremium(result.subscription === 'PREMIUM')

          const userId = result.userId

          if (
            !userId ||
            result.subscription !== 'PREMIUM'
          ) return

          const current = () =>
            !cancelled &&
            sessionStorage.getItem('token') === token

          function restore() {
            if (!current()) return

            const library = loadCatalogLibrary(userId!)

            setSaved(
              library?.subscription === 'PREMIUM'
                ? library.tracks.filter(track =>
                    track.premium &&
                    /^wikimedia-[0-9]{1,15}$/.test(track.id)
                  )
                : []
            )
          }

          restore()

          try {
            await refreshCatalogLibrary(token, userId, current)
            restore()
          } catch {
            // Les references locales restent disponibles.
          }
        })
        .catch(reason => {
          if (!cancelled) setError(String(reason.message || reason))
        })
    }

    return () => {
      cancelled = true
      active.current = false
      generation.current++
    }
  }, [token])

  async function search(query: string) {
    if (!premium || pending.current || query.trim().length < 2) return

    const requestId = ++generation.current
    const current = () =>
      active.current && requestId === generation.current

    pending.current = true
    setSearching(true)
    setExternal([])
    setError('')

    try {
      const result = await request(
        `/api/catalog/search?q=${encodeURIComponent(query.trim())}`
      )

      if (!current()) return
      setExternal(result.tracks)

      if (!result.tracks.length) {
        setError('Aucun audio compatible trouvé.')
      }
    } catch (reason) {
      if (current()) {
        setError(reason instanceof Error
          ? reason.message : 'Recherche indisponible')
      }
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
    premium, searching, error, search
  }
}
