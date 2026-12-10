import { useFocusEffect, useLocalSearchParams } from 'expo-router'
import { useCallback } from 'react'
import { ActivityIndicator } from 'react-native'
import { isUuid } from '@music-room/shared'
import { Authenticated } from '../../../session/Authenticated'
import { useSession } from '../../../session/SessionProvider'
import { Screen } from '../../../ui/Screen'
import { Notice } from '../../../ui/Controls'
import { theme } from '../../../ui/theme'
import { accessScopeKey } from '../lib/accessScope'
import { usePlayback, usePlaybackState } from './PlaybackProvider'
import LiveSessionContent from './components/LiveSessionContent'

function SessionBoundContent() {
  const { session } = useSession()
  const { eventId: rawId } = useLocalSearchParams<{ eventId: string }>()
  const eventId = typeof rawId === 'string' ? rawId : ''
  const token = session.status === 'authenticated' ? session.token : null
  const { selectEvent } = usePlayback()
  const state = usePlaybackState()

  useFocusEffect(useCallback(() => {
    selectEvent(eventId)
  }, [selectEvent, eventId]))

  if (!isUuid(eventId)) {
    return <Screen title="Session musicale"><Notice error>Événement invalide.</Notice></Screen>
  }
  if (!state || state.eventId !== eventId || state.token !== token) {
    return <Screen title="Session musicale"><ActivityIndicator color={theme.primary} /></Screen>
  }
  return <LiveSessionContent key={accessScopeKey(token, eventId)} state={state} />
}

export default function EventSession() {
  return <Authenticated><SessionBoundContent /></Authenticated>
}
