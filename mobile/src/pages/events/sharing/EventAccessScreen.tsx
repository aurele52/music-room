import { Redirect, useFocusEffect, useLocalSearchParams } from 'expo-router'
import { useCallback, useRef, useState } from 'react'
import { ActivityIndicator } from 'react-native'
import { isUuid } from '@music-room/shared'
import { useSession, isCurrentSessionToken } from '../../../session/SessionProvider'
import { Screen } from '../../../ui/Screen'
import { Action, Notice } from '../../../ui/Controls'
import { theme } from '../../../ui/theme'
import { errorMessage } from '../../../shared/api/api'
import LoginScreen from '../../auth/LoginScreen'
import { eventApi } from '../lib/eventParticipation'
import { checkEventAccess, type EventAccess } from './eventAccess'

function AccessCheck({ id, token }: { id: string; token: string }) {
  const [result, setResult] = useState<EventAccess | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(true)
  const [attempt, setAttempt] = useState(0)
  const attemptRef = useRef(0)
  const generation = useRef(0)
  const locked = useRef(false)
  const active = useRef(false)

  useFocusEffect(useCallback(() => {
    active.current = true
    setResult(null)
    setError('')
    setBusy(true)
    const revision = ++generation.current
    const current = () => active.current && generation.current === revision &&
      attemptRef.current === attempt && isCurrentSessionToken(token)
    void checkEventAccess(id, token).then(value => {
      if (current()) setResult(value)
    }).catch(failure => {
      if (current()) setError(errorMessage(failure))
    }).finally(() => {
      if (current()) setBusy(false)
    })
    return () => {
      active.current = false
      generation.current++
    }
  }, [id, token, attempt]))

  function retry() {
    setResult(null)
    setError('')
    setBusy(true)
    generation.current++
    attemptRef.current++
    setAttempt(attemptRef.current)
  }

  async function accept() {
    if (busy || locked.current || !active.current || !isCurrentSessionToken(token) ||
        result?.kind !== 'denied' || !result.invitation) return
    locked.current = true
    setBusy(true)
    setError('')
    const revision = generation.current
    const current = () => active.current && generation.current === revision && isCurrentSessionToken(token)
    try {
      await eventApi.accept(result.invitation.id, token)
      if (current()) retry()
    } catch (failure) {
      if (current()) {
        setError(errorMessage(failure))
        setBusy(false)
      }
    } finally {
      locked.current = false
    }
  }

  if (result?.kind === 'allowed') {
    return <Redirect href={{ pathname: '/event/[id]', params: { id } }} />
  }
  const invitation = result?.kind === 'denied' ? result.invitation : null
  return (
    <Screen title="Rejoindre un événement">
      {busy ? <ActivityIndicator color={theme.primary} /> : null}
      {error ? <Notice error>{error}</Notice> : null}
      {result?.kind === 'denied' ? (
        <>
          <Notice>Événement introuvable ou accès non autorisé.</Notice>
          {invitation ? (
            <>
              <Notice>Invitation reçue : {invitation.event.title}</Notice>
              <Action label="Accepter mon invitation" disabled={busy} onPress={() => { void accept() }} />
            </>
          ) : <Notice>Aucune invitation en attente pour cet événement.</Notice>}
        </>
      ) : null}
      {!busy ? <Action label="Réessayer" secondary onPress={retry} /> : null}
    </Screen>
  )
}

export default function EventAccessScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { session, restore } = useSession()
  if (typeof id !== 'string' || !isUuid(id)) {
    return <Screen title="Lien invalide"><Notice error>Identifiant invalide.</Notice></Screen>
  }
  if (session.status === 'loading') {
    return <Screen title="Rejoindre un événement"><ActivityIndicator color={theme.primary} /></Screen>
  }
  if (session.status === 'error') {
    return <Screen title="Connexion indisponible"><Notice error>{session.message}</Notice>
      <Action label="Réessayer" onPress={() => { void restore() }} />
    </Screen>
  }
  if (session.status === 'guest') return <LoginScreen returnEventId={id} />
  return <AccessCheck key={`${session.token}:${id}`} id={id} token={session.token} />
}
