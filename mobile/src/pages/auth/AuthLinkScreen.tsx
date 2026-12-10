import ServerSettings from '../../session/components/ServerSettings'
import { useFocusEffect, useLocalSearchParams, router } from 'expo-router'
import { useCallback, useRef, useState } from 'react'
import { useSession } from '../../session/SessionProvider'
import { api, errorMessage } from '../../shared/api/api'
import { validAuthToken } from '../../shared/links/entryLinks'
import { passwordResetError } from './lib/passwordReset'
import { Action, Field, Notice } from '../../ui/Controls'
import { Screen } from '../../ui/Screen'

function AuthLinkForm({ kind, token }: {
  kind: 'verify' | 'reset'; token: string
}) {
  const { session, restore } = useSession()
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const active = useRef(false)
  const locked = useRef(false)
  const generation = useRef(0)

  useFocusEffect(useCallback(() => {
    active.current = true
    setBusy(locked.current)
    return () => {
      active.current = false
      generation.current++
    }
  }, []))

  async function submit() {
    if (!active.current || locked.current || done ||
        session.status === 'loading') return
    if (kind === 'reset') {
      const validation = passwordResetError(password, confirmation)
      if (validation) {
        setError(validation)
        return
      }
    }
    locked.current = true
    setBusy(true)
    setError('')
    const revision = generation.current
    const current = () => active.current && generation.current === revision
    try {
      const result = await api<{ message: string }>(
        kind === 'verify' ? '/auth/verify-email' : '/auth/reset-password',
        { method: 'POST', body: kind === 'verify' ? { token } : { token, password } }
      )
      if (current()) {
        setPassword('')
        setConfirmation('')
        setDone(result.message)
      }
    } catch (failure) {
      if (current()) setError(errorMessage(failure))
    } finally {
      locked.current = false
      if (active.current) setBusy(false)
    }
  }

  return (
    <Screen title={kind === 'verify' ? 'Vérifier mon email' : 'Nouveau mot de passe'}>
      {done ? (
        <>
          <Notice>{done}</Notice>
          <Action label="Continuer" onPress={() => {
            if (kind === 'reset') void restore()
            router.replace('/')
          }} />
        </>
      ) : (
        <>
          {kind === 'reset' ? (
            <>
              <Field label="Nouveau mot de passe" secureTextEntry autoComplete="new-password"
                value={password} onChangeText={setPassword} editable={!busy} />
              <Field label="Confirmer le mot de passe" secureTextEntry autoComplete="new-password"
                value={confirmation} onChangeText={setConfirmation} editable={!busy} />
            </>
          ) : <Notice>Confirme la validation de ton adresse email.</Notice>}
          {error ? <Notice error>{error}</Notice> : null}
          <Action label={busy ? 'En cours…' : kind === 'verify' ? 'Valider mon email' : 'Modifier mon mot de passe'}
            disabled={busy || session.status === 'loading'} onPress={() => { void submit() }} />
        </>
      )}
      <ServerSettings />
    </Screen>
  )
}

export default function AuthLinkScreen() {
  const { kind, token } = useLocalSearchParams<{ kind: string; token: string }>()
  if ((kind !== 'verify' && kind !== 'reset') || !validAuthToken(token)) {
    return <Screen title="Lien invalide"><Notice error>Ce lien est invalide.</Notice>
      <Action label="Connexion" onPress={() => router.replace('/login')} />
      <ServerSettings />
    </Screen>
  }
  return <AuthLinkForm key={`${kind}:${token}`} kind={kind} token={token} />
}
