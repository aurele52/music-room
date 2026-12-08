import { useEffect } from 'react'
import { AppState } from 'react-native'
import {
  useSession,
  isCurrentSessionToken
} from '../../session/SessionProvider'
import { fetchCatalogLibrary } from '../../lib/catalogLibrary'
import { saveCatalogLibrary } from '../../lib/offline/database'
import { serializeCache } from '../../lib/offline/syncChanges'

export default function CatalogLibrarySync() {
  const { session, connection } = useSession()

  const token = session.status === 'authenticated'
    ? session.token : ''

  const userId = session.status === 'authenticated'
    ? session.user.id : ''

  useEffect(() => {
    if (!token || !userId || connection !== 'online') return

    let active = true
    let busy = false

    async function refresh() {
      if (
        !active || busy ||
        AppState.currentState !== 'active' ||
        !isCurrentSessionToken(token)
      ) return

      busy = true

      try {
        const result = await fetchCatalogLibrary(token)

        if (
          !active ||
          result.userId !== userId ||
          !isCurrentSessionToken(token)
        ) return

        await serializeCache(async () => {
          if (active && isCurrentSessionToken(token)) {
            await saveCatalogLibrary(result)
          }
        })
      } catch {
        // Une erreur reseau ne bloque pas l'application.
      } finally {
        busy = false
      }
    }

    void refresh()

    const timer = setInterval(() => {
      void refresh()
    }, 30000)

    const subscription = AppState.addEventListener(
      'change',
      state => {
        if (state === 'active') void refresh()
      }
    )

    return () => {
      active = false
      clearInterval(timer)
      subscription.remove()
    }
  }, [token, userId, connection])

  return null
}
