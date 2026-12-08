import { useEffect } from 'react'
import { refreshCatalogLibrary } from '../../services/catalogLibrary'

export function useCatalogLibrary(
  token: string,
  userId?: string
) {
  useEffect(() => {
    if (!token || !userId) return

    let active = true
    let busy = false

    const current = () =>
      active && sessionStorage.getItem('token') === token

    async function refresh() {
      if (
        busy || !current() ||
        !navigator.onLine || document.hidden
      ) return

      busy = true

      try {
        await refreshCatalogLibrary(token, userId!, current)
      } catch {
        // Le stockage ne bloque pas le mode en ligne.
      } finally {
        busy = false
      }
    }

    void refresh()

    const timer = window.setInterval(() => {
      void refresh()
    }, 30000)

    window.addEventListener('focus', refresh)
    window.addEventListener('online', refresh)

    return () => {
      active = false
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('online', refresh)
    }
  }, [token, userId])
}
