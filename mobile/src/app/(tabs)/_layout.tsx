import { Redirect, Tabs } from 'expo-router'
import { useSession } from '../../session/SessionProvider'
import { theme } from '../../ui/theme'

export default function MainTabs() {
  const { session } = useSession()

  if (session.status !== 'authenticated') {
    return <Redirect href="/" />
  }

  return (
    <Tabs
      key={session.token}
      backBehavior="history"
      tabBar={() => null}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: theme.background }
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Accueil' }} />
      <Tabs.Screen name="events" options={{ title: 'Événements' }} />
      <Tabs.Screen name="discover" options={{ title: 'Découvrir' }} />
      <Tabs.Screen name="friends" options={{ title: 'Amis' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil' }} />
    </Tabs>
  )
}
