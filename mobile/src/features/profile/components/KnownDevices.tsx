import { useEffect, useState } from 'react'
import { Text, View, StyleSheet } from 'react-native'
import { Action, Notice } from '../../../ui/Controls'
import { theme } from '../../../ui/theme'
import { errorMessage } from '../../../lib/api'
import {
  listKnownDevices,
  registerKnownDevice,
  type KnownDevice
} from '../../../lib/knownDevices'
import {
  isCurrentSessionToken
} from '../../../session/SessionProvider'

export default function KnownDevices({
  token
}: {
  token: string
}) {
  const [devices, setDevices] = useState<KnownDevice[]>([])
  const [currentId, setCurrentId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let active = true

    const current = () =>
      active && isCurrentSessionToken(token)

    void (async () => {
      try {
        const id = await registerKnownDevice(token)

        if (!current()) return

        const result = await listKnownDevices(token)

        if (!current()) return

        setCurrentId(id)
        setDevices(result)
      } catch (failure) {
        if (current()) {
          setError(errorMessage(failure))
        }
      } finally {
        if (current()) setLoading(false)
      }
    })()

    return () => { active = false }
  }, [token, refresh])

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>Mes appareils</Text>

      <Text style={styles.muted}>
        Appareils ayant déjà utilisé ton compte.
      </Text>

      {loading ? (
        <Notice>Actualisation des appareils…</Notice>
      ) : null}

      {error ? <Notice error>{error}</Notice> : null}

      {!loading && !error && !devices.length ? (
        <Notice>Aucun appareil enregistré.</Notice>
      ) : null}

      {devices.map(device => (
        <View
          key={device.installationId}
          style={styles.device}
        >
          <Text style={styles.name}>
            {device.label}
          </Text>

          <Text style={styles.muted}>
            {device.platform.toUpperCase()}
            {device.version ? ` · ${device.version}` : ''}
          </Text>

          {currentId === device.installationId ? (
            <Text style={styles.current}>Cet appareil</Text>
          ) : null}

          <Text style={styles.muted}>
            Dernière activité enregistrée :
            {' '}
            {new Date(device.lastSeenAt).toLocaleString('fr-FR')}
          </Text>
        </View>
      ))}

      <Action
        secondary
        label="Actualiser les appareils"
        disabled={loading}
        onPress={() => {
          setLoading(true)
          setError('')
          setRefresh(value => value + 1)
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
    padding: 16,
    backgroundColor: theme.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.border
  },
  heading: {
    fontSize: 20,
    color: theme.text,
    fontWeight: '700'
  },
  device: {
    gap: 6,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.border
  },
  name: {
    color: theme.text,
    fontSize: 16,
    fontWeight: '600'
  },
  muted: {
    color: theme.muted,
    fontSize: 13
  },
  current: {
    color: theme.primary,
    fontWeight: '600'
  }
})
