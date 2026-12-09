export interface KnownDevice {
  installationId: string
  platform: 'android' | 'ios' | 'web'
  label: string
  version: string
  firstSeenAt: string
  lastSeenAt: string
}

export const INSTALLATION_KEY: string

export function createDeviceRegistrar(
  register: (token: string) => Promise<string>
): (token: string) => Promise<string>

