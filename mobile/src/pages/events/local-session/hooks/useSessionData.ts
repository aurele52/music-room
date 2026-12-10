import { AppState } from 'react-native'
import { useCallback, useEffect, useRef, useState } from 'react'
import { isCurrentSessionToken } from '../../../../session/SessionProvider'
import { errorMessage } from '../../../../shared/api/api'
import { createAsyncFence } from '../../../../shared/utils/asyncFence'
import { subscribeForegroundRefresh } from '../../lib/foregroundRefresh'
import { subscribeEventRealtime } from '../../../../shared/realtime/eventRealtime'
import {
  fetchMusicSession,
  type MusicSessionListing
} from '../../lib/musicSessions'

export function useSessionData(eventId: string, token: string) {

  const [data, setData] = useState<MusicSessionListing | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [requestFence] = useState(createAsyncFence)
  const screenActive = useRef(false)
  const [operationFence] = useState(createAsyncFence)

  const load = useCallback(async (
    active: () => boolean = () => true
  ): Promise<boolean> => {
    if (!token || !eventId || !isCurrentSessionToken(token)) return false

    requestFence.invalidate()
    const generation = requestFence.capture()
    const current = () =>
      active() && isCurrentSessionToken(token) &&
      requestFence.isCurrent(generation)

    setLoading(true)

    try {
      const result = await fetchMusicSession(eventId, token)

      if (!current()) return false

      setData(result)
      setError('')

      return current()
    } catch (failure) {
      if (current()) {
        setData(null)
        setError(errorMessage(failure))
      }

      return false
    } finally {
      if (current()) setLoading(false)
    }
  }, [eventId, token, requestFence])

  // The runtime is mounted above the router; navigation does not cancel it.
  useEffect(() => {
    let active = true
    screenActive.current = true
    // A runtime is keyed by account and event, so busy starts false.
    // Defer the initial GET until subscriptions are installed; a StrictMode
    // setup immediately followed by cleanup must not start a stale request.
    void Promise.resolve().then(() => {
      if (active) return load(() => active)
    })

    // Rattrapage HTTP après une mise en veille.
    const stopForeground = subscribeForegroundRefresh(
      AppState,
      () => {
        if (active) void load(() => active)
      }
    )

    // Rattrapage si le socket manque une révocation ou la fin de l'événement.
    const refreshTimer = setInterval(() => {
      if (active && AppState.currentState === 'active') void load(() => active)
    }, 15000)

    // Même canal que le dashboard web.
    const unsubscribe = token && eventId
      ? subscribeEventRealtime(
          token,
          eventId,
          'session',
          {
            onChanged: () => {
              if (active) void load(() => active)
            },
            onAccessChanged: () => {
              if (!active) return

              // Masquer immédiatement l'ancien état privé.
              requestFence.invalidate()
              operationFence.invalidate()
              setBusy(false)
              setData(null)
              setError('')
              setMessage('')
              setLoading(true)

              void load(() => active)
            }
          }
        )
      : () => {}

    return () => {
      active = false
      screenActive.current = false
      requestFence.invalidate()
      operationFence.invalidate()
      clearInterval(refreshTimer)
      stopForeground()
      unsubscribe()
    }
  }, [load, token, eventId, operationFence, requestFence])


  return {
    eventId,
    token,
    data,
    loading,
    busy,
    setBusy,
    error,
    setError,
    message,
    setMessage,
    screenActive,
    operationFence,
    load
  }
}

export type SessionData = ReturnType<typeof useSessionData>
