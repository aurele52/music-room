import ServerSettings from '../../session/components/ServerSettings'
import GoogleAction from '../../session/components/GoogleAction'
import { Redirect, useLocalSearchParams, router } from 'expo-router'
import { isUuid } from '@music-room/shared'
import { Action } from '../../ui/Controls'
import { Screen } from '../../ui/Screen'
import { useRegister } from './hooks/useRegister'
import RegisterForm from './components/RegisterForm'

export default function Register() {
  const state = useRegister()
  const { session } = state
  const { event } = useLocalSearchParams<{ event?: string }>()
  const target = typeof event === 'string' && isUuid(event)
    ? { pathname: '/event/access' as const, params: { id: event } }
    : null

  if (session.status === 'authenticated') {
    return <Redirect href={target ?? "/home"} />
  }

  return (
    <Screen
      title="Créer un compte"
      subtitle="Rejoins Music Room."
    >
      <RegisterForm state={state} />
      {state.message ? (
        <Action label="Se connecter" secondary onPress={() => router.replace(target ?? '/login')} />
      ) : null}
      <GoogleAction label="Créer un compte avec Google" disabled={state.busy}
        onNativePress={() => { void state.connectGoogle() }}
        onCredential={credential => { void state.connectGoogle(credential) }}
        onError={state.googleError} />
      <ServerSettings />
    </Screen>
  )
}
