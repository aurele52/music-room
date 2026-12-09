import { useState } from 'react'
import { Action, Field, Notice } from '../../ui/Controls'
import {
  apiOrigin,
  defaultApiOrigin,
  errorMessage
} from '../../shared/api/api'
import {
  saveServerOrigin,
  testServerOrigin
} from '../../shared/api/serverConfiguration'

function initialAddress(): string {
  try {
    return apiOrigin()
  } catch {
    return ''
  }
}

export default function ServerSettings() {
  const [open, setOpen] = useState(false)
  const [address, setAddress] = useState(initialAddress)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function perform(action: 'test' | 'save' | 'reset') {
    if (busy) return

    setBusy(true)
    setMessage('')
    setError('')

    try {
      if (action === 'test') {
        await testServerOrigin(address)
        setMessage('Connexion au serveur réussie.')
      } else {
        const target = action === 'reset'
          ? defaultApiOrigin()
          : address

        setAddress(target)

        const changed = await saveServerOrigin(target)

        if (!changed) {
          setMessage('Adresse déjà utilisée.')
        }
      }
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Action
        label={open
          ? 'Fermer la configuration serveur'
          : 'Configuration du serveur'}
        secondary
        disabled={busy}
        onPress={() => setOpen(value => !value)}
      />

      {open ? (
        <>
          <Field
            label="Adresse du serveur"
            value={address}
            onChangeText={setAddress}
            editable={!busy}
            keyboardType="url"
          />

          <Notice>
            Le changement de serveur redémarre
            l&apos;application et demande une nouvelle connexion.
          </Notice>

          {message ? <Notice>{message}</Notice> : null}
          {error ? <Notice error>{error}</Notice> : null}

          <Action
            label="Tester la connexion"
            secondary
            disabled={busy}
            onPress={() => { void perform('test') }}
          />

          <Action
            label="Enregistrer"
            disabled={busy}
            onPress={() => { void perform('save') }}
          />

          <Action
            label="Adresse par défaut"
            secondary
            disabled={busy}
            onPress={() => { void perform('reset') }}
          />
        </>
      ) : null}
    </>
  )
}
