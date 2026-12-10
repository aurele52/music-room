import ServerSettings from '../../session/components/ServerSettings'
import { OfflineHome } from './offline/OfflineHome'
import { Redirect, useLocalSearchParams } from 'expo-router'
import { readEntryLink } from '../../shared/links/entryLinks'
import { ActivityIndicator, View } from 'react-native'
import { useSession } from '../../session/SessionProvider'
import { Screen } from '../../ui/Screen'
import { Action, Notice } from '../../ui/Controls'
import { theme } from '../../ui/theme'

export default function Index() {
  const { session, restore } = useSession()
  const params = useLocalSearchParams<{
    verify?: string | string[]; reset?: string | string[]; event?: string | string[]
  }>()
  const link = readEntryLink(params)

  if (link?.kind === 'verify' || link?.kind === 'reset') {
    return <Redirect href={{ pathname: '/auth-link', params: { kind: link.kind, token: link.token } }} />
  }
  if (link?.kind === 'event') {
    return <Redirect href={{ pathname: '/event/access', params: { id: link.id } }} />
  }
  if (link?.kind === 'invalid') {
    return <Redirect href="/auth-link" />
  }

  if (session.status === 'loading') {
    return (
      <View style={{
        flex: 1,
        justifyContent: 'center',
        backgroundColor: theme.background
      }}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    )
  }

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

  if (session.status === 'error') {
    return (
      <Screen
        title="Connexion indisponible"
        subtitle="Impossible de vérifier la session enregistrée."
      >
        <Notice error>{session.message}</Notice>
        <ServerSettings />
        <Action
          label="Réessayer"
          onPress={() => { void restore() }}
        />
      </Screen>
    )
  }

  return session.status === 'authenticated'
    ? <Redirect href="/home" />
    : <Redirect href="/login" />
}
