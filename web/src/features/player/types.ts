import type { MusicSession } from '@music-room/shared'
export type Session = Omit<
  MusicSession, 'eventId' | 'updatedAt'
>

export type SessionResponse = {
  session: Session | null
  canControl: boolean
  finished: boolean
}

export type Props = {
  eventId: string
  token: string
  onAuthError: (error: unknown) => boolean
}
