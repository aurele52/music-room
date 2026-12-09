import type {
  CatalogTrack as SharedCatalogTrack,
  MusicTrack
} from '@music-room/shared'
export type Track = Omit<MusicTrack, 'proposer'> & {
  createdAt: string
  proposerId: string
  proposer: NonNullable<MusicTrack['proposer']>
}

export type CatalogTrack = Omit<
  SharedCatalogTrack, 'audioUrl'
> & {
  audioUrl?: string
}

export type Ranking = {
  tracks: Track[]
  canParticipate: boolean
  canVote?: boolean
  requiresLocation?: boolean
  finished: boolean
}

export type { ApiError } from '@music-room/shared'

export type Props = {
  eventId: string
  token: string
  organizer?: boolean
  onAuthError: (error: unknown) => boolean
}
