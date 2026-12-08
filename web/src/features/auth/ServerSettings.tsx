import { useState } from 'react'
import {
  apiServerOrigin,
  saveServerOrigin,
  testServerOrigin
} from '../../services/serverConfiguration'

export default function ServerSettings() {
  const [address, setAddress] = useState(apiServerOrigin)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)

  async function perform(action: 'test' | 'save' | 'reset') {
    setBusy(true)
    setMessage('')
    setError(false)

    try {
      if (action === 'test') {
        await testServerOrigin(address)
        setMessage('Connexion réussie.')
      } else {
        const target = action === 'reset' ? '' : address

        setAddress(target)

        if (!saveServerOrigin(target)) {
          setMessage('Adresse déjà utilisée.')
        }
      }
    } catch (failure) {
      setError(true)
      setMessage(
        failure instanceof Error
          ? failure.message
          : 'Serveur indisponible'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card">
      <details>
        <summary>Configuration du serveur</summary>

        <label>
          Adresse de l'API
          <input
            value={address}
            onChange={event => setAddress(event.target.value)}
            placeholder="http://localhost:3100"
            disabled={busy}
          />
        </label>

        <p className="notice">
          Une adresse vide utilise le serveur par défaut.
          Le changement nécessite une nouvelle connexion.
        </p>

        <button
          type="button"
          className="secondary"
          disabled={busy}
          onClick={() => { void perform('test') }}
        >
          Tester la connexion
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => { void perform('save') }}
        >
          Enregistrer
        </button>

        <button
          type="button"
          className="secondary"
          disabled={busy}
          onClick={() => { void perform('reset') }}
        >
          Adresse par défaut
        </button>

        {message && (
          <p role="status" className={error ? 'error' : 'success'}>
            {message}
          </p>
        )}
      </details>
    </section>
  )
}
