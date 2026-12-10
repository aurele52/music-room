import { ApiError, api } from '../../../shared/api/api'
import { eventApi, type Invitation } from '../lib/eventParticipation'
import { isUuid } from '@music-room/shared'

export type EventAccess =
  | { kind: 'allowed' }
  | { kind: 'denied'; invitation: Invitation | null }

type AccessDependencies = {
  read: (id: string, token: string) => Promise<unknown>
  inbox: (token: string) => Promise<{ invitations: Invitation[] }>
}

const defaults: AccessDependencies = {
  read: (id, token) => api(`/events/${id}`, { token }),
  inbox: eventApi.inbox
}

export async function checkEventAccess(
  id: string, token: string, dependencies = defaults
): Promise<EventAccess> {
  if (!isUuid(id)) throw new Error('Identifiant invalide.')
  try {
    await dependencies.read(id, token)
    return { kind: 'allowed' }
  } catch (failure) {
    if (!(failure instanceof ApiError) || ![403, 404].includes(failure.status)) throw failure
  }
  // Consulter uniquement les invitations du compte connecté.
  const { invitations } = await dependencies.inbox(token)
  return { kind: 'denied', invitation: invitations.find(item =>
    item.event.id === id && item.status === 'PENDING') ?? null }
}
