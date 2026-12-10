import { createContext, useCallback, useContext, useLayoutEffect,
  useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { isUuid } from '@music-room/shared'
import { useSession, isCurrentSessionToken } from '../../../session/SessionProvider'
import { apiOrigin } from '../../../shared/api/api'
import { accessScopeKey } from '../lib/accessScope'
import { useLiveSession, type LiveSessionState } from './hooks/useLiveSession'
import { useSessionAudio } from './hooks/useSessionAudio'
import { activePlaybackScope, createPlaybackStore, samePlaybackScope,
  type PlaybackScope, type PlaybackStore } from './lib/playbackStore'

type AudioView = ReturnType<typeof useSessionAudio> & { trackKey: string }

type PlaybackContextValue = {
  scope: PlaybackScope | null
  selectEvent: (id: string) => void
  state: PlaybackStore<LiveSessionState>
  audio: PlaybackStore<AudioView>
}

const PlaybackContext = createContext<PlaybackContextValue | null>(null)

function AudioRuntime({ state, trackKey, url, store }: {
  state: LiveSessionState; trackKey: string; url: string
  store: PlaybackStore<AudioView>
}) {
  const audio = useSessionAudio({
    url, playing: state.live?.state === 'PLAYING',
    canReportEnd: state.canOperate,
    onEnded: () => state.control('ended')
  })
  useLayoutEffect(() => { store.publish({ ...audio, trackKey }) })
  useLayoutEffect(() => () => store.publish(null), [store])
  return null
}

function PlaybackRuntime({ scope, stateStore, audioStore }: {
  scope: PlaybackScope
  stateStore: PlaybackStore<LiveSessionState>
  audioStore: PlaybackStore<AudioView>
}) {
  const state = useLiveSession(scope.eventId, scope.token)
  useLayoutEffect(() => { stateStore.publish(state) })
  useLayoutEffect(() => () => stateStore.publish(null), [stateStore])
  const { data, live, currentTrack } = state
  if (!data?.canControl || data.finished || !live || live.state === 'STOPPED' ||
      !currentTrack?.audioUrl) return null
  const trackKey = `${live.id}:${currentTrack.id}`
  return <AudioRuntime key={trackKey} trackKey={trackKey} state={state}
    url={`${apiOrigin()}${currentTrack.audioUrl}`} store={audioStore} />
}

function createScopeStores(key: string) {
  return { key, state: createPlaybackStore<LiveSessionState>(),
    audio: createPlaybackStore<AudioView>() }
}

export function PlaybackProvider({ children }: { children: ReactNode }) {
  const { session } = useSession()
  const token = session.status === 'authenticated' ? session.token : null
  const [selected, setSelected] = useState<PlaybackScope | null>(null)
  const scope = activePlaybackScope(selected, token)
  // Reset the selection during a change of account, without remounting routes.
  // In particular, reconnecting with the same token must not restore playback.
  if (selected && !scope) setSelected(null)
  const eventId = scope?.eventId ?? ''
  const key = accessScopeKey(token, eventId)
  const [stores, setStores] = useState(() => createScopeStores(key))
  const currentStores = stores.key === key ? stores : createScopeStores(key)
  if (stores.key !== key) setStores(currentStores)
  const { state, audio } = currentStores

  const selectEvent = useCallback((id: string) => {
    if (!token || !isCurrentSessionToken(token) || !isUuid(id)) return
    const next = { token, eventId: id }
    setSelected(previous => samePlaybackScope(previous, next) ? previous : next)
  }, [token])

  const value = useMemo(() => ({ scope, selectEvent, state, audio }),
    [scope, selectEvent, state, audio])
  return <PlaybackContext.Provider value={value}>
    {children}
    {scope ? <PlaybackRuntime key={key} scope={scope} stateStore={state}
      audioStore={audio} /> : null}
  </PlaybackContext.Provider>
}

export function usePlayback() {
  const value = useContext(PlaybackContext)
  if (!value) throw new Error('PlaybackProvider manquant')
  return value
}

export function usePlaybackState() {
  const { state } = usePlayback()
  return useSyncExternalStore(state.subscribe, state.getSnapshot, state.getSnapshot)
}

export function usePlaybackAudio() {
  const { audio } = usePlayback()
  return useSyncExternalStore(audio.subscribe, audio.getSnapshot, audio.getSnapshot)
}
