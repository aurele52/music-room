import { Platform } from 'react-native'
import Constants from 'expo-constants'
import * as SecureStore from 'expo-secure-store'
import { api } from './api'
import {
  cleanDeviceText,
  installationPattern,
  newInstallationId
} from './deviceIdentity'
import {
  isCurrentSessionToken
} from '../session/SessionProvider'

export interface KnownDevice {
  installationId: string
  platform: 'android' | 'ios' | 'web'
  label: string
  version: string
  firstSeenAt: string
  lastSeenAt: string
}

const KEY = 'musicroom.installation.v1'

let installation: Promise<string> | null = null

export function getInstallationId(): Promise<string> {
  if (!installation) {
    installation = (async () => {
      const stored = await SecureStore.getItemAsync(KEY)

      if (stored && installationPattern.test(stored)) {
        return stored.toLowerCase()
      }

      const created = newInstallationId()

      await SecureStore.setItemAsync(KEY, created)

      return created
    })().catch(error => {
      installation = null
      throw error
    })
  }

  return installation
}

const pending = new Map<string, Promise<string>>()

export function registerKnownDevice(
  token: string
): Promise<string> {
  const previous = pending.get(token)

  if (previous) return previous

  const operation = (async () => {
    const id = await getInstallationId()

    if (!isCurrentSessionToken(token)) {
      throw new Error('Session modifiée')
    }

    const platform = Platform.OS

    if (platform !== 'android' && platform !== 'ios') {
      throw new Error('Plateforme mobile non prise en charge')
    }

    const native = Platform.constants as {
      Model?: string
      model?: string
    }

    const label = cleanDeviceText(
      native.Model ?? native.model,
      platform === 'android' ? 'Android' : 'iPhone / iPad',
      100
    )

    const version = cleanDeviceText(
      Constants.expoConfig?.version,
      '1.0.0',
      40
    )

    await api(`/profile/me/devices/${id}`, {
      method: 'PUT',
      token,
      body: { platform, label, version }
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
  const result = await api<{ devices: KnownDevice[] }>(
    '/profile/me/devices',
    { token }
  )

  return result.devices
}
