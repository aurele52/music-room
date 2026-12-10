import {
  advanceAudioCompletion,
  type AudioCompletion
} from '../lib/audioCompletion'
import { createPlaybackStore } from '../lib/playbackStore'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore
} from 'react'
import { AppState } from 'react-native'
import {
  useAudioPlayer,
  useAudioPlayerStatus
} from 'expo-audio'

export type SessionAudioProps = {
  url: string
  playing: boolean
  canReportEnd: boolean
  onEnded: () => boolean
}


export function useSessionAudio({
  url,
  playing,
  canReportEnd,
  onEnded
}: SessionAudioProps) {
  const player = useAudioPlayer(url)
  const status = useAudioPlayerStatus(player)

  const active = useRef(false)
  const completion = useRef<AudioCompletion>('idle')
  // Errors originate from the external audio player, not from navigation.
  const [errors] = useState(() => createPlaybackStore<string>())
  const error = useSyncExternalStore(
    errors.subscribe, errors.getSnapshot, errors.getSnapshot
  ) ?? ''

  const update = useCallback(() => {
    try {
      if (
        active.current &&
        playing &&
        AppState.currentState === 'active'
      ) {
        player.play()
      } else {
        player.pause()
      }

      errors.publish('')
    } catch (failure) {
      errors.publish(
        failure instanceof Error
          ? failure.message
          : 'Commande audio impossible.'
      )
    }
  }, [player, playing, errors])

  // One audio object per track, independent of the currently displayed route.
  useLayoutEffect(() => {
    active.current = true
    return () => {
      active.current = false
      // expo-audio releases the player on unmount; pause may race that release.
      try { player.pause() } catch { /* already released */ }
    }
  }, [player])

  // Synchronize the external player on mount, play/pause, and load completion.
  useEffect(() => {
    update()
    const subscription = AppState.addEventListener('change', update)
    return () => subscription.remove()
  }, [update, status.isLoaded])

  useEffect(() => {
    const focused =
      active.current &&
      AppState.currentState === 'active'

    if (!focused) return

    completion.current = advanceAudioCompletion(
      completion.current,
      playing && status.didJustFinish,
      playing && canReportEnd,
      onEnded
    )
  }, [
    status.didJustFinish,
    playing,
    canReportEnd,
    onEnded
  ])

  const duration = status.duration || 0
  const position = status.currentTime || 0

  const progress = duration > 0
    ? Math.min(100, Math.max(0, position / duration * 100))
    : 0


  return {
    status,
    error,
    update,
    duration,
    position,
    progress
  }
}
