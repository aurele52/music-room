import type { ReactNode } from 'react'
import { usePathname } from 'expo-router'
import {
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { theme } from './theme'
import { showsMainNavigation } from './MainNavigation'
import { useSession } from '../session/SessionProvider'

export function Screen({
  title,
  subtitle,
  children
}: {
  title: string
  subtitle?: string
  children: ReactNode
}) {
  const pathname = usePathname()
  const { connection, session } = useSession()

  const offline = connection === 'offline' ||
    (
      session.status === 'error' &&
      Boolean(session.offlineUserId)
    )

  const hasTabs = session.status === 'authenticated' &&
    showsMainNavigation(pathname)

  return (
    <SafeAreaView
      style={styles.safe}
      edges={hasTabs
        ? ['top', 'left', 'right']
        : ['top', 'bottom', 'left', 'right']}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[
            styles.content,
            hasTabs && styles.tabContent
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brandRow}>
            <Text style={styles.brand}>MUSIC ROOM</Text>

            {offline ? (
              <View
                style={styles.offlineStatus}
                accessibilityLabel="Mode hors ligne"
              >
                <View style={styles.wifiIcon}>
                  <View style={styles.wifiOuter} />
                  <View style={styles.wifiInner} />
                  <View style={styles.wifiDot} />
                  <View style={styles.wifiSlash} />
                </View>
                <Text style={styles.offlineText}>
                  HORS LIGNE
                </Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? (
            <Text style={styles.subtitle}>{subtitle}</Text>
          ) : null}
          <View style={styles.body}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.background },
  content: {
    padding: 24,
    paddingBottom: 56,
    flexGrow: 1
  },
  tabContent: {
    paddingBottom: 24
  },
  brand: {
    color: theme.primary,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 3
  },
  brandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24
  },
  offlineStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5
  },
  wifiIcon: {
    width: 25,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center'
  },
  wifiOuter: {
    position: 'absolute',
    top: 3,
    width: 23,
    height: 19,
    borderRadius: 16,
    borderTopWidth: 3,
    borderTopColor: '#f4b65c'
  },
  wifiInner: {
    position: 'absolute',
    top: 9,
    width: 14,
    height: 12,
    borderRadius: 10,
    borderTopWidth: 3,
    borderTopColor: '#f4b65c'
  },
  wifiDot: {
    position: 'absolute',
    bottom: 3,
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#f4b65c'
  },
  wifiSlash: {
    position: 'absolute',
    width: 29,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#f4b65c',
    transform: [{ rotate: '45deg' }]
  },
  offlineText: {
    color: '#f4b65c',
    fontSize: 11,
    fontWeight: '800'
  },
  title: {
    color: theme.text,
    fontSize: 30,
    fontWeight: '800',
    marginBottom: 8
  },
  subtitle: {
    color: theme.muted,
    lineHeight: 22,
    fontSize: 15
  },
  body: { marginTop: 26, gap: 14 }
})
