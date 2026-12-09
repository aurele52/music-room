import { mergeCatalogChoices } from './domain.js'

export function createUseCatalogChoices(hooks, adapter) {
  const { useState, useRef, useEffect } = hooks
  const isCurrentToken = adapter.isCurrentToken ?? (() => true)

  return function useCatalogChoices(token) {
    const [base, setBase] = useState([])
    const [external, setExternal] = useState([])
    const [saved, setSaved] = useState([])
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

      const current = () =>
        !cancelled && isCurrentToken(token)

      if (token) {
        void adapter.fetchBase(token)
          .then(async result => {
            if (!current()) return

            setBase(result.tracks)
            setPremium(result.subscription === 'PREMIUM')

            if (result.subscription !== 'PREMIUM') return

            try {
              await adapter.loadSaved(
                token, result, current,
                tracks => {
                  if (current()) setSaved(tracks)
                }
              )
            } catch {
              // Une panne de stockage ne bloque pas le catalogue.
            }
          })
          .catch(reason => {
            if (current()) {
              setError(adapter.loadError(reason))
            }
          })
      }

      return () => {
        cancelled = true
        active.current = false
        generation.current++
      }
    }, [token])

    async function search(query) {
      if (
        !premium ||
        pending.current ||
        !active.current ||
        !isCurrentToken(token)
      ) return

      const value = query.trim()

      if (value.length < 2) {
        if (adapter.shortQueryMessage) {
          setError(adapter.shortQueryMessage)
        }
        return
      }

      const request = ++generation.current

      const current = () =>
        active.current &&
        generation.current === request &&
        isCurrentToken(token)

      pending.current = true
      setSearching(true)
      setExternal([])
      setError('')

      try {
        const tracks = await adapter.search(token, value)

        if (!current()) return

        setExternal(tracks)

        if (!tracks.length) {
          setError('Aucun audio compatible trouvé.')
        }
      } catch (reason) {
        if (current()) {
          setError(adapter.searchError(reason))
        }
      } finally {
        if (current()) {
          pending.current = false
          setSearching(false)
        }
      }
    }

    return {
      tracks: mergeCatalogChoices(
        base, saved, external, premium
      ),
      premium,
      error,
      searching,
      search
    }
  }
}
