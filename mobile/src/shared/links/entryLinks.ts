import { isUuid } from '@music-room/shared'

export type AuthLinkKind = 'verify' | 'reset'
export type EntryLink =
  | { kind: AuthLinkKind; token: string }
  | { kind: 'event'; id: string }
  | { kind: 'invalid' }

export function validAuthToken(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
}

// Refuser les paramètres dupliqués ou les intentions ambiguës.
export function readEntryLink(params: {
  verify?: unknown; reset?: unknown; event?: unknown
}): EntryLink | null {
  const keys = (['verify', 'reset', 'event'] as const)
    .filter(key => params[key] !== undefined)
  if (!keys.length) return null
  if (keys.length !== 1) return { kind: 'invalid' }
  const key = keys[0]
  if (!key) return null
  const value = params[key]
  if (key === 'event') {
    return typeof value === 'string' && isUuid(value)
      ? { kind: 'event', id: value }
      : { kind: 'invalid' }
  }
  return validAuthToken(value)
    ? { kind: key, token: value }
    : { kind: 'invalid' }
}

export function buildEventLink(origin: string, id: string): string {
  if (!isUuid(id)) throw new Error('Identifiant invalide.')
  const url = new URL(origin)
  if (!['http:', 'https:'].includes(url.protocol) ||
      url.username || url.password || url.search || url.hash ||
      url.pathname !== '/') {
    throw new Error('Adresse web de partage invalide.')
  }
  url.searchParams.set('event', id)
  return url.toString()
}
