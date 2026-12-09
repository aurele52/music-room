import { Platform } from 'react-native'
import * as SecureStore from '../storage/secureStorage'
import { reloadAppAsync } from 'expo'
import {
  apiOrigin,
  defaultApiOrigin,
  initializeApiOrigin,
  normalizeApiOrigin,
  scopeForOrigin
} from './api'

const ORIGIN_KEY = 'musicroom.server.origin'
const LEGACY_KEY = 'musicroom.server.legacy'

export async function loadServerConfiguration() {
  let legacy = await SecureStore.getItemAsync(LEGACY_KEY)

  let fallback: string | null = null

  try {
    fallback = defaultApiOrigin()
  } catch {
    // Une configuration pourra etre saisie manuellement.
  }

  if (!legacy && fallback) {
    legacy = fallback

    await SecureStore.setItemAsync(LEGACY_KEY, legacy)
  }

  const stored = await SecureStore.getItemAsync(ORIGIN_KEY)

  initializeApiOrigin(
    stored ? normalizeApiOrigin(stored) : fallback,
    legacy
  )
}

export async function testServerOrigin(input: string) {
  const origin = normalizeApiOrigin(input)
  const controller = new AbortController()

  const timer = setTimeout(
    () => controller.abort(), 4000
  )

  try {
    const response = await fetch(
      `${origin}/api/health`,
      { signal: controller.signal }
    )

    const result = await response.json()

    if (!response.ok || result.status !== 'ok') {
      throw new Error('Serveur Music Room indisponible')
    }
  } finally {
    clearTimeout(timer)
  }
}

export async function saveServerOrigin(input: string) {
  const origin = normalizeApiOrigin(input)

  let current: string | null = null

  try {
    current = apiOrigin()
  } catch {
    // Premiere configuration.
  }

  if (origin === current) return false

  const legacy = await SecureStore.getItemAsync(LEGACY_KEY)

  // Exiger une nouvelle connexion sur le serveur cible.
  // Les caches et les modifications locales sont conserves.
  await SecureStore.deleteItemAsync(
    'musicroom.session.v1' + scopeForOrigin(origin, legacy)
  )

  await SecureStore.setItemAsync(ORIGIN_KEY, origin)

  // Ne jamais changer le serveur pendant des operations actives.
  if (Platform.OS === 'web') window.location.reload()
  else await reloadAppAsync('Changement du serveur Music Room')

  return true
}
