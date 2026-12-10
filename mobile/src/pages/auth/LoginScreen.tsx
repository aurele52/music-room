import ServerSettings from '../../session/components/ServerSettings'
import { Redirect } from 'expo-router'
import { OfflineHome } from '../home/offline/OfflineHome'
import { Screen } from '../../ui/Screen'
import { useLogin } from './hooks/useLogin'
import LoginForm from './components/LoginForm'
import LoginAlternatives from './components/LoginAlternatives'

export default function Login({ returnEventId }: { returnEventId?: string } = {}) {
  const state = useLogin()
  const { session } = state

  if (
    session.status === 'error' &&
    session.offlineUserId
  ) {
    return (
      <OfflineHome
        key={session.offlineUserId}
        userId={session.offlineUserId}
      />
    )
  }

  if (session.status === 'authenticated') {
    return <Redirect href={returnEventId
      ? { pathname: '/event/access', params: { id: returnEventId } }
      : "/home"} />
  }


  return (
    <Screen
      title="Connexion"
      subtitle="Retrouve tes événements et ta musique."
    >
      <LoginForm state={state} />
      <LoginAlternatives state={state} returnEventId={returnEventId} />
      <ServerSettings />
    </Screen>
  )
}
