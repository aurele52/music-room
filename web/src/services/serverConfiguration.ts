const ORIGIN_KEY = 'musicroom.server.origin'
const SESSION_ORIGIN_KEY = 'musicroom.session.origin'

export function normalizeServerOrigin(input: string): string {
  const value = input.trim()

  // Vide = proxy Vite et fonctionnement historique.
  if (!value) return ''

  const url = new URL(value)

  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== '/'
  ) {
    throw new Error('Adresse sans chemin requise')
  }

  if (
    url.protocol !== 'https:' &&
    !(
      url.protocol === 'http:' &&
      ['localhost', '127.0.0.1'].includes(url.hostname)
    )
  ) {
    throw new Error('HTTPS ou serveur local requis')
  }

  return url.origin
}

function initializeOrigin(): string {
  if (typeof window === 'undefined') return ''

  try {
    const origin = normalizeServerOrigin(
      window.localStorage.getItem(ORIGIN_KEY) ?? ''
    )

    const previous = window.sessionStorage.getItem(
      SESSION_ORIGIN_KEY
    )

    // Ne jamais reutiliser un JWT sur un autre backend.
    if ((previous ?? '') !== origin) {
      window.sessionStorage.removeItem('token')
    }

    window.sessionStorage.setItem(
      SESSION_ORIGIN_KEY, origin
    )

    return origin
  } catch {
    try {
      window.sessionStorage.removeItem('token')
    } catch {
      // Stockage desactive.
    }

    return ''
  }
}

// Adresse immuable pendant la duree de vie de la page.
const origin = initializeOrigin()

export function apiServerOrigin(): string {
  return origin
}

export function apiUrl(path: string): string {
  return path.startsWith('/api/')
    ? `${origin}${path}`
    : path
}

export function serverFetch(
  path: string,
  options?: RequestInit
): Promise<Response> {
  return fetch(
    apiUrl(path),
    origin
      ? { ...options, redirect: 'error' }
      : options
  )
}

export async function testServerOrigin(input: string) {
  const target = normalizeServerOrigin(input)

  const response = await fetch(
    `${target}/api/health`,
    {
      signal: AbortSignal.timeout(4000),
      redirect: 'error'
    }
  )

  const result = await response.json()

  if (!response.ok || result.status !== 'ok') {
    throw new Error('Serveur Music Room indisponible')
  }
}

export function saveServerOrigin(input: string) {
  const target = normalizeServerOrigin(input)

  if (target === origin) return false

  window.localStorage.setItem(ORIGIN_KEY, target)
  window.sessionStorage.removeItem('token')

  window.sessionStorage.setItem(
    SESSION_ORIGIN_KEY, target
  )

  // Ne pas transmettre un ancien lien verify/reset.
  window.location.replace(window.location.pathname)

  return true
}
