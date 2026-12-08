import { useEffect, useState } from 'react'
import {
  listKnownDevices,
  registerKnownDevice,
  type KnownDevice
} from '../../services/knownDevices'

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

    const current = () => active &&
      sessionStorage.getItem('token') === token

    setLoading(true)
    setError('')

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
          setError(
            failure instanceof Error
              ? failure.message
              : 'Appareils indisponibles'
          )
        }
      } finally {
        if (current()) setLoading(false)
      }
    })()

    return () => { active = false }
  }, [token, refresh])

  return (
    <section className="card">
      <h2>Mes appareils</h2>

      <p>Appareils ayant déjà utilisé ton compte.</p>

      {loading && <p>Actualisation des appareils…</p>}

      {error && (
        <p className="error" role="alert">{error}</p>
      )}

      {!loading && !error && !devices.length && (
        <p>Aucun appareil enregistré.</p>
      )}

      {devices.map(device => (
        <article
          key={device.installationId}
          style={{
            borderBottom: '1px solid currentColor',
            padding: '12px 0'
          }}
        >
          <strong>{device.label}</strong>

          <p>
            {device.platform.toUpperCase()}
            {device.version ? ` · ${device.version}` : ''}
          </p>

          {device.installationId === currentId && (
            <p className="success">Cet appareil</p>
          )}

          <small>
            Dernière activité enregistrée :
            {' '}
            {new Date(device.lastSeenAt).toLocaleString('fr-FR')}
          </small>
        </article>
      ))}

      <button
        type="button"
        className="secondary"
        disabled={loading}
        onClick={() => setRefresh(value => value + 1)}
      >
        Actualiser les appareils
      </button>
    </section>
  )
}
