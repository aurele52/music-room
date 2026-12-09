import { useCallback } from 'react'
import { BackHandler, Platform } from 'react-native'
import { useFocusEffect } from 'expo-router'

// Intercepter le Back uniquement dans une sous-vue active.
// Sinon, laisser Expo Router gerer la navigation native.
export function useAndroidBack(
  enabled: boolean,
  onBack: () => void
) {
  useFocusEffect(useCallback(() => {
    if (Platform.OS !== 'android' || !enabled) return

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        onBack()
        return true
      }
    )

    return () => subscription.remove()
  }, [enabled, onBack]))
}
