import { Platform } from 'react-native'

export const nativeOfflineEnabled =
  Platform.OS === 'android' || Platform.OS === 'ios'
