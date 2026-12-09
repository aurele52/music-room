export const INSTALLATION_KEY = 'musicroom.installation.v1'

// Une seule inscription simultanee par session.
export function createDeviceRegistrar(register) {
  const pending = new Map()

  return function registerKnownDevice(token) {
    const previous = pending.get(token)

    if (previous) return previous

    const operation = register(token).finally(() => {
      pending.delete(token)
    })

    pending.set(token, operation)

    return operation
  }
}
