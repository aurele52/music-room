import { formatInstallationId } from '@music-room/shared'

export {
  INSTALLATION_PATTERN as installationPattern
} from '@music-room/shared'

// Cet identifiant ne constitue jamais un secret
// ni une preuve d'authentification.
export function newInstallationId(): string {
  const bytes = new Uint8Array(16)

  try {
    globalThis.crypto.getRandomValues(bytes)
  } catch {
    // Compatibilite avec les moteurs React Native
    // ne fournissant pas Web Crypto.
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256)
    }
  }

  return formatInstallationId(bytes)
}

export function cleanDeviceText(
  value: unknown,
  fallback: string,
  maximum: number
): string {
  const cleaned = typeof value === 'string'
    ? value.replace(/[\u0000-\u001f\u007f]/g, '').trim()
    : ''

  return (cleaned || fallback).slice(0, maximum)
}
