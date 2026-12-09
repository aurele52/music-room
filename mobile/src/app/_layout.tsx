import CatalogLibrarySync from '../shared/catalog/CatalogLibrarySync'
import KnownDeviceRegistration from '../pages/profile/devices/KnownDeviceRegistration'
import { Platform, View } from 'react-native'
import MainNavigation from '../ui/MainNavigation'
import Constants from 'expo-constants'
import { configureMobileLogging } from '../shared/api/api'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { SessionProvider } from '../session/SessionProvider'
import { theme } from '../ui/theme'
import NearbyEvents from '../pages/discover/nearby-events/NearbyEvents'

export default function RootLayout() {
  return (
    <SessionProvider>
      <StatusBar style="light" />
      <View style={{ flex: 1, backgroundColor: theme.background }}>
        <Stack screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.background }
        }} />
        <MainNavigation />
      </View>
      <CatalogLibrarySync />
      <NearbyEvents />
      <KnownDeviceRegistration />
    </SessionProvider>
  )
}


// Métadonnées requises par le mandatory.
// Aucun accès au réseau n'est effectué ici.
if (Platform.OS === 'android' || Platform.OS === 'ios') {
  const nativeConstants = Platform.constants as {
    Model?: string
    model?: string
  }

  configureMobileLogging({
    platform: Platform.OS,
    device:
      nativeConstants.Model ??
      nativeConstants.model ??
      'unknown',
    version: Constants.expoConfig?.version ?? '1.0.0'
  })
}
