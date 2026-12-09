export type MusicEvent = {
  id: string
  title: string
  description: string
  location: string
  startsAt: string
  endsAt: string
  visibility: 'PUBLIC' | 'PRIVATE'
  organizerId: string
  createdAt: string
}

export type { EventDraft as EventForm } from '@music-room/shared'

export type { ApiError } from '@music-room/shared'

export type Props = {
  token: string
  onAuthError: (error: unknown) => boolean
}
