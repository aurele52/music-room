import type { MusicSessionAction, MusicSessionItem, MusicSession, MusicSessionListing, MusicSessionControlPayload } from '@music-room/shared'

import { api } from '../../../shared/api/api'

import { UUID_PATTERN as uuid } from '@music-room/shared'
export type { MusicSessionState, MusicSessionAction, MusicSessionItem, MusicSession, MusicSessionListing } from '@music-room/shared'

export function validSessionEventId(id: string): boolean {
  return uuid.test(id)
}

function requireId(id: string): string {
  if (!validSessionEventId(id)) {
    throw new Error('Identifiant invalide')
  }

  return id
}

export function currentSessionTrack(
  session: MusicSession | null
): MusicSessionItem | null {
  if (!session) return null

  return session.items[session.currentIndex] ?? null
}

export function buildSessionControl(
  action: MusicSessionAction,
  revision: number
): MusicSessionControlPayload {
  if (!Number.isSafeInteger(revision) || revision < 0) {
    throw new Error('Révision de session invalide')
  }

  return { action, revision }
}

export async function fetchMusicSession(
  eventId: string,
  token: string
): Promise<MusicSessionListing> {
  return api<MusicSessionListing>(
    `/sessions/events/${requireId(eventId)}`,
    { token }
  )
}

export async function startMusicSession(
  eventId: string,
  token: string,
  playlistId?: string
): Promise<MusicSession> {
  const result = await api<{ session: MusicSession }>(
    `/sessions/events/${requireId(eventId)}/start`,
    {
      method: 'POST',
      token,
      body: playlistId === undefined
        ? {}
        : { playlistId: requireId(playlistId) }
    }
  )

  return result.session
}

export async function controlMusicSession(
  eventId: string,
  token: string,
  payload: MusicSessionControlPayload
): Promise<MusicSession> {
  const body = buildSessionControl(
    payload.action,
    payload.revision
  )

  const result = await api<{ session: MusicSession }>(
    `/sessions/events/${requireId(eventId)}/control`,
    {
      method: 'POST',
      token,
      body
    }
  )

  return result.session
}
