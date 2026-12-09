import { useState } from 'react'
import GoogleAction from '../../../session/components/GoogleAction'
import { router } from 'expo-router'
import { Action, Field, Notice } from '../../../ui/Controls'
import type { ProfileState } from '../hooks/useProfile'

export default function ProfileAccountActions({
  state
}: { state: ProfileState }) {
  const {
    googleLinked,
    busy,
    linkGoogle,
    unlinkGoogle,
    setError,
    logout
  } = state
  const [password, setPassword] = useState('')

  return (
    <>
      {googleLinked ? (
        <>
          <Notice>Compte Google associé.</Notice>
          <Field label="Mot de passe pour dissocier Google"
            secureTextEntry autoComplete="current-password"
            value={password} onChangeText={setPassword} editable={!busy} />
          <Action label="Dissocier Google" secondary
            disabled={busy || !password}
            onPress={() => {
              const value = password
              setPassword('')
              void unlinkGoogle(value)
            }} />
        </>
      ) : (
        <GoogleAction label="Associer un compte Google" disabled={busy}
          onNativePress={() => { void linkGoogle() }}
          onCredential={credential => { void linkGoogle(credential) }}
          onError={setError} />
      )}
      <Action
        label="Mes amis"
        secondary
        onPress={() => router.push('/friends')}
      />
      <Action
        label="Déconnexion"
        onPress={() => { void logout() }}
      />

    </>
  )
}
