import { useEffect, useState } from 'react'
import { router, usePathname } from 'expo-router'
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useSession } from '../session/SessionProvider'
import { theme } from './theme'

const tabs = [
  { path: '/home', label: 'Accueil', icon: '⌂' },
  { path: '/events', label: 'Événements', icon: '♫' },
  { path: '/discover', label: 'Découvrir', icon: '⌕' },
  { path: '/friends', label: 'Amis', icon: '♧' },
  { path: '/profile', label: 'Profil', icon: '◎' }
] as const

export function showsMainNavigation(path: string) {
  return !['/', '/login', '/register', '/auth-link'].includes(path)
}

export default function MainNavigation() {
  const pathname = usePathname()
  const { session } = useSession()
  const [keyboard, setKeyboard] = useState(Keyboard.isVisible())

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboard(true))
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(false))
    return () => { show.remove(); hide.remove() }
  }, [])

  if (session.status !== 'authenticated' ||
      !showsMainNavigation(pathname) || keyboard) return null

  const active = pathname.startsWith('/event/') || pathname === '/invitations'
    ? '/events'
    : pathname === '/synchronisation' ? '/home' : pathname

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.bar}>
      <View style={styles.row}>
        {tabs.map(tab => {
          const selected = active === tab.path
          const color = selected ? theme.primary : theme.muted
          return (
            <Pressable key={tab.path} style={styles.tab}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => { if (pathname !== tab.path) router.navigate(tab.path) }}>
              <Text style={[styles.icon, { color }]}>{tab.icon}</Text>
              <Text style={[styles.label, { color }]}>{tab.label}</Text>
            </Pressable>
          )
        })}
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  bar: { backgroundColor: theme.surface, borderTopWidth: 1, borderTopColor: theme.border },
  row: { flexDirection: 'row', paddingTop: 5 },
  tab: { flex: 1, minHeight: 49, alignItems: 'center', justifyContent: 'center' },
  icon: { fontSize: 25, fontWeight: '600' },
  label: { fontSize: 11, fontWeight: '600' }
})
