import { createDeviceRegistrar, INSTALLATION_KEY as KEY } from '@music-room/shared'
import { api } from '../../../shared/api/api'
import { isCurrentSessionToken } from '../../../session/SessionProvider'
import { installationPattern, newInstallationId } from './deviceIdentity'
import type { KnownDevice } from '@music-room/shared'
export type { KnownDevice } from '@music-room/shared'

let installation: Promise<string> | null = null

export function getInstallationId(): Promise<string> {
  if (!installation) {
    installation = Promise.resolve().then(() => {
      const stored = window.localStorage.getItem(KEY)
      if (stored && installationPattern.test(stored)) return stored.toLowerCase()
      const id = newInstallationId()
      window.localStorage.setItem(KEY, id)
      return id
    }).catch(error => {
      installation = null
      throw error
    })
  }
  return installation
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
  const id = await getInstallationId()
  if (!isCurrentSessionToken(token)) throw new Error('Session modifiée')

  await api(`/profile/me/devices/${id}`, {
    method: 'PUT',
    token,
    body: {
      platform: 'web',
      label: browserLabel(navigator.userAgent),
      version: ''
    }
  })
  return id
})

export async function listKnownDevices(token: string): Promise<KnownDevice[]> {
  const result = await api<{ devices: KnownDevice[] }>('/profile/me/devices', { token })
  return result.devices
}
