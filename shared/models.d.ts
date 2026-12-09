export interface EventDraft {
  title: string
  description: string
  location: string
  startsAt: string
  endsAt: string
  visibility: 'PUBLIC' | 'PRIVATE'
}

export type MusicAccessPolicy = 'PUBLIC' | 'INVITED_ONLY'

export interface MusicPolicies {
  votePolicy: MusicAccessPolicy
  editPolicy: MusicAccessPolicy
  voteWindowStart: string | null
  voteWindowEnd: string | null
  voteLatitude: number | null
  voteLongitude: number | null
  voteRadiusMeters: number | null
}

export interface MusicPolicyForm {
  votePolicy: MusicAccessPolicy
  editPolicy: MusicAccessPolicy
  timeEnabled: boolean
  timeStart: string
  timeEnd: string
  geoEnabled: boolean
  latitude: string
  longitude: string
  radius: string
}

export interface MusicTrack {
  id: string
  title: string
  artist: string
  votes: number
  myVote: boolean
  proposer: {
    id: string
    name: string
  } | null
}

export interface MusicTrackListing {
  tracks: MusicTrack[]
  canParticipate: boolean
  canVote: boolean
  requiresLocation: boolean
  finished: boolean
}

export type MusicSessionState =
  | 'PAUSED'
  | 'PLAYING'
  | 'STOPPED'

export type MusicSessionAction =
  | 'play'
  | 'pause'
  | 'next'
  | 'previous'
  | 'ended'
  | 'stop'

export interface MusicSessionItem {
  id: string
  title: string
  artist: string
  position: number
  audioUrl?: string | null
}

export interface MusicSession {
  sourcePlaylistId?: string | null
  id: string
  eventId: string
  state: MusicSessionState
  currentIndex: number
  revision: number
  updatedAt: string
  items: MusicSessionItem[]
}

export interface MusicSessionListing {
  session: MusicSession | null
  organizer: boolean
  canControl: boolean
  finished: boolean
}

export interface MusicSessionControlPayload {
  action: MusicSessionAction
  revision: number
}

export interface PlaylistItem {
  id: string
  catalogTrackId?: string | null
  title: string
  artist: string
  position: number
  addedById: string
  addedBy: {
    id: string
    name: string
  } | null
}

export interface PlaylistPermissions {
  visibility: 'PUBLIC' | 'PRIVATE'
  editPolicy: 'PUBLIC' | 'INVITED_ONLY'
}

export interface MusicPlaylist {
  ownerId?: string | null
  canManage?: boolean
  visibility?: PlaylistPermissions['visibility']
  editPolicy?: PlaylistPermissions['editPolicy']
  canEdit?: boolean
  id: string
  title: string
  description: string
  revision: number
  createdAt: string
  items: PlaylistItem[]
}

export interface PlaylistEventMetadata {
  id: string
  title: string
  visibility: 'PUBLIC' | 'PRIVATE'
  endsAt: string
}

export interface PlaylistListing {
  event?: PlaylistEventMetadata
  playlists: MusicPlaylist[]
  canEdit: boolean
  organizer: boolean
  finished: boolean
}

export interface PlaylistDraft {
  title: string
  description: string
}

export interface CatalogTrack {
  id: string
  title: string
  artist: string
  audioUrl: string
  premium?: boolean
  sourceUrl?: string
  license?: string
}

export interface LibraryTrack {
  id: string
  title: string
  artist: string
  premium: boolean
  sourceUrl?: string
  license?: string
  eventIds: string[]
  playlistIds: string[]
}

export interface CatalogLibrary {
  userId: string
  subscription: 'FREE' | 'PREMIUM'
  tracks: LibraryTrack[]
}

export type ApiError = Error & {
  code?: string
  status?: number
}

export interface CatalogSelectorProps<T> {
  tracks: T[]
  selectedId: string
  onSelect: (id: string) => void
  disabled: boolean
  premium?: boolean
  searching?: boolean
  error?: string
  search?: (query: string) => Promise<void>
}
