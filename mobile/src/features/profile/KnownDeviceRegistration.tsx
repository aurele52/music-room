import { useEffect } from 'react'
import { Platform } from 'react-native'
import { useSession } from '../../session/SessionProvider'
import {
  registerKnownDevice
} from '../../lib/knownDevices'

export default function KnownDeviceRegistration() {
  const { session, connection } = useSession()

  const token = session.status === 'authenticated'
    ? session.token
    : null

  useEffect(() => {
    if (
      !token ||
      connection !== 'online' ||
      (Platform.OS !== 'android' && Platform.OS !== 'ios')
    ) return

    // Une erreur d'enregistrement ne bloque pas
    // les autres fonctionnalites de l'application.
    void registerKnownDevice(token).catch(() => {})
  }, [token, connection])

  return null
}
