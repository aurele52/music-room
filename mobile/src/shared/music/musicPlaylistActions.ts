import { hasAsciiControlCharacters , moveAdjacent , moveItemAt , UUID_PATTERN as uuid } from '@music-room/shared'
import { api } from '../api/api'
import { canCreatePlaylist } from './musicPlaylists'
import type {
  MusicPlaylist,
  PlaylistItem,
  PlaylistListing
} from './musicPlaylists'


export interface PlaylistItemDraft {
  title: string
  artist: string
  catalogTrackId?: string
}

function requireId(id: string): string {
  if (!uuid.test(id)) {
    throw new Error('Identifiant invalide.')
  }
  return id
}

function cleanText(
  value: string,
  min: number,
  max: number,
  label: string
): string {
  const cleaned = value.trim()

  const invalid = hasAsciiControlCharacters(cleaned)

  if (
    cleaned.length < min ||
    cleaned.length > max ||
    invalid
  ) {
    throw new Error(`${label} invalide.`)
  }

  return cleaned
}

export function buildPlaylistItemDraft(
  draft: PlaylistItemDraft
): PlaylistItemDraft {
  return {
    title: cleanText(draft.title, 2, 150, 'Titre'),
    artist: cleanText(draft.artist, 2, 120, 'Artiste'),
    ...(draft.catalogTrackId
      ? { catalogTrackId: draft.catalogTrackId }
      : {})
  }
}

/**
 * Le serveur décide de l'autorisation effective.
 * Le mobile masque seulement les actions quand canEdit=false.
 */
export function canManagePlaylistItems(
  listing: PlaylistListing
): boolean {
  return canCreatePlaylist(listing)
}

/**
 * Suppression autorisée au créateur ou à l'organisateur
 * dans l'interface. L'API reste l'autorité finale.
 */
export function canDeleteMusicPlaylist(
  listing: PlaylistListing,
  playlistId?: string
): boolean {
  if (!canManagePlaylistItems(listing)) return false

  // Compatibilite avec les anciens appels.
  if (playlistId === undefined) return listing.organizer

  const playlist = listing.playlists.find(
    candidate => candidate.id === playlistId
  )

  return Boolean(
    playlist &&
    (playlist.canManage ?? listing.organizer)
  )
}

/**
 * Utiliser les permissions individuelles fournies par le serveur.
 * Une permission absente ne donne aucun droit.
 */
export function canEditPlaylistItems(
  listing: PlaylistListing,
  playlistId: string
): boolean {
  const playlist = listing.playlists.find(
    candidate => candidate.id === playlistId
  )

  return (
    canManagePlaylistItems(listing) &&
    playlist?.canEdit === true
  )
}

export function canChangePlaylistPermissions(
  listing: PlaylistListing,
  playlistId: string
): boolean {
  return (
    canDeleteMusicPlaylist(listing, playlistId) &&
    canEditPlaylistItems(listing, playlistId)
  )
}

function reorderIds(playlist: MusicPlaylist): string[] {
  requireId(playlist.id)

  if (
    !Number.isSafeInteger(playlist.revision) ||
    playlist.revision < 0
  ) {
    throw new Error('Révision invalide.')
  }

  const itemIds = playlist.items.map(
    (item: PlaylistItem) => requireId(item.id)
  )

  if (new Set(itemIds).size !== itemIds.length) {
    throw new Error('Liste de morceaux invalide.')
  }

  return itemIds
}

export function buildReorderPayload(
  playlist: MusicPlaylist,
  itemId: string,
  direction: -1 | 1
): { itemIds: string[]; revision: number } {
  requireId(itemId)
  const reordered = moveAdjacent(
    reorderIds(playlist), itemId, direction
  )

  if (!reordered) {
    throw new Error('Déplacement impossible.')
  }

  return {
    itemIds: reordered,
    revision: playlist.revision
  }
}

// A drop is tied to the revision visible when the drag started.
export function buildDropReorderPayload(
  playlist: MusicPlaylist,
  sourceId: string,
  targetId: string,
  revision: number
): { itemIds: string[]; revision: number } {
  requireId(sourceId)
  requireId(targetId)
  const ids = reorderIds(playlist)
  if (revision !== playlist.revision) {
    throw new Error('La playlist a changé. Réessaie.')
  }
  const reordered = moveItemAt(
    ids, ids.indexOf(sourceId), ids.indexOf(targetId)
  )
  if (!reordered) throw new Error('Déplacement impossible.')
  return { itemIds: reordered, revision }
}

export async function dropMusicPlaylistItem(
  playlist: MusicPlaylist,
  sourceId: string,
  targetId: string,
  revision: number,
  token: string
): Promise<void> {
  const body = buildDropReorderPayload(playlist, sourceId, targetId, revision)
  await api<unknown>(`/playlists/${requireId(playlist.id)}/order`, {
    method: 'PUT', token, body
  })
}

export async function addMusicPlaylistItem(
  playlistId: string,
  draft: PlaylistItemDraft,
  token: string
): Promise<void> {
  await api<unknown>(
    `/playlists/${requireId(playlistId)}/items`,
    {
      method: 'POST',
      token,
      body: buildPlaylistItemDraft(draft)
    }
  )
}

export async function removeMusicPlaylistItem(
  playlistId: string,
  itemId: string,
  token: string
): Promise<void> {
  await api<unknown>(
    `/playlists/${requireId(playlistId)}/items/${requireId(itemId)}`,
    {
      method: 'DELETE',
      token
    }
  )
}

export async function deleteMusicPlaylist(
  playlistId: string,
  token: string
): Promise<void> {
  await api<unknown>(
    `/playlists/${requireId(playlistId)}`,
    {
      method: 'DELETE',
      token
    }
  )
}

export async function moveMusicPlaylistItem(
  playlist: MusicPlaylist,
  itemId: string,
  direction: -1 | 1,
  token: string
): Promise<void> {
  const body = buildReorderPayload(
    playlist,
    itemId,
    direction
  )

  await api<unknown>(
    `/playlists/${requireId(playlist.id)}/order`,
    {
      method: 'PUT',
      token,
      body
    }
  )
}
