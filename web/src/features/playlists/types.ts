import type {
  PlaylistItem as SharedPlaylistItem,
  MusicPlaylist
} from '@music-room/shared'
export type PlaylistItem = Omit<
  SharedPlaylistItem, 'addedBy'
> & {
  addedBy: NonNullable<SharedPlaylistItem['addedBy']>
}

export type Playlist = Omit<
  MusicPlaylist, 'items'
> & {
  items: PlaylistItem[]
}

export type PlaylistResponse = {
  playlists: Playlist[]
  canEdit: boolean
  organizer: boolean
  finished: boolean
}

export type { ApiError } from '@music-room/shared'

export type Props = {
  canPrepareSession?: boolean
  eventId: string
  token: string
  onAuthError: (error: unknown) => boolean
}
