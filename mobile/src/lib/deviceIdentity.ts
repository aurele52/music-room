export const installationPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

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

  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128

  const hex = Array.from(bytes)
    .map(value => value.toString(16).padStart(2, '0'))
    .join('')

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20)
  ].join('-')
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
