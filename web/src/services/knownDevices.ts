import { apiRequest } from './api'

export interface KnownDevice {
  installationId: string
  platform: 'android' | 'ios' | 'web'
  label: string
  version: string
  firstSeenAt: string
  lastSeenAt: string
}

const KEY = 'musicroom.installation.v1'

const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function getInstallationId(): string {
  const stored = localStorage.getItem(KEY)

  if (stored && uuid.test(stored)) {
    return stored.toLowerCase()
  }

  // getRandomValues fonctionne aussi en HTTP local.
  const bytes = crypto.getRandomValues(new Uint8Array(16))

  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128

  const hex = Array.from(bytes)
    .map(value => value.toString(16).padStart(2, '0'))
    .join('')

  const id = [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20)
  ].join('-')

  localStorage.setItem(KEY, id)

  return id
}

export function browserLabel(agent: string): string {
  const browser =
    /Edg/i.test(agent) ? 'Edge' :
    /OPR|Opera/i.test(agent) ? 'Opera' :
    /Firefox|FxiOS/i.test(agent) ? 'Firefox' :
    /Chrome|CriOS/i.test(agent) ? 'Chrome' :
    /Safari/i.test(agent) ? 'Safari' :
    'Navigateur'

  const system =
    /Android/i.test(agent) ? 'Android' :
    /iPhone|iPad/i.test(agent) ? 'iOS' :
    /Windows/i.test(agent) ? 'Windows' :
    /Macintosh|Mac OS/i.test(agent) ? 'macOS' :
    /Linux/i.test(agent) ? 'Linux' :
    'Web'

  return `${browser} — ${system}`
}

const pending = new Map<string, Promise<string>>()

export function registerKnownDevice(
  token: string
): Promise<string> {
  const previous = pending.get(token)

  if (previous) return previous

  const operation = (async () => {
    if (sessionStorage.getItem('token') !== token) {
      throw new Error('Session modifiée')
    }

    const id = getInstallationId()

    await apiRequest(`/profile/me/devices/${id}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        platform: 'web',
        label: browserLabel(navigator.userAgent),
        version: ''
      })
    })

    return id
  })().finally(() => {
    pending.delete(token)
  })

  pending.set(token, operation)

  return operation
}

export async function listKnownDevices(
  token: string
): Promise<KnownDevice[]> {
  const result = await apiRequest<{ devices: KnownDevice[] }>(
    '/profile/me/devices',
    {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  )

  return result.devices
}
