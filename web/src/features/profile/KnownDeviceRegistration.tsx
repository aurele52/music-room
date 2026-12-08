import { useEffect } from 'react'
import {
  registerKnownDevice
} from '../../services/knownDevices'

export default function KnownDeviceRegistration({
  token
}: {
  token: string
}) {
  useEffect(() => {
    if (!token) return

    void registerKnownDevice(token).catch(() => {})
  }, [token])

  return null
}
