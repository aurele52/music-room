import { Redirect, useLocalSearchParams } from 'expo-router'
import { isUuid } from '@music-room/shared'
import { useSession } from '../../session/SessionProvider'
import { accessScopeKey } from './lib/accessScope'
import { Authenticated } from '../../session/Authenticated'
import { useEventDetail } from './hooks/useEventDetail'
import EventDetailContent from './components/EventDetailContent'

function DetailContent() {
  const state = useEventDetail()

  return <EventDetailContent state={state} />
}

function BoundDetailContent() {
  const { session } = useSession()
  const { id: rawId } = useLocalSearchParams<{
    id: string
  }>()

  const id = typeof rawId === 'string' ? rawId : ''

  const token = session.status === 'authenticated'
    ? session.token
    : null

  return (
    <DetailContent key={accessScopeKey(token, id)} />
  )
}

export default function EventDetail() {
  const { session } = useSession()
  const { id } = useLocalSearchParams<{ id: string }>()
  if (session.status === 'guest' && typeof id === 'string' && isUuid(id)) {
    return <Redirect href={{ pathname: '/event/access', params: { id } }} />
  }
  return (
    <Authenticated>
      <BoundDetailContent />
    </Authenticated>
  )
}
