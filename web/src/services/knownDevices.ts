import {
  createDeviceRegistrar,
  INSTALLATION_KEY as KEY
} from '@music-room/shared'
import {
  INSTALLATION_PATTERN as uuid,
  formatInstallationId
} from '@music-room/shared'
import { apiRequest } from './api'

import type { KnownDevice } from '@music-room/shared'
export type { KnownDevice } from '@music-room/shared'


export function getInstallationId(): string {
  const stored = localStorage.getItem(KEY)

  if (stored && uuid.test(stored)) {
    return stored.toLowerCase()
  }

  // getRandomValues fonctionne aussi en HTTP local.
  const bytes = crypto.getRandomValues(new Uint8Array(16))

  const id = formatInstallationId(bytes)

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

export const registerKnownDevice = createDeviceRegistrar(async (token: string) => {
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
})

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
