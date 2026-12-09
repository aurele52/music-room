import test from 'node:test'
import assert from 'node:assert/strict'

import {
  parsePlaylistListing
} from '../src/shared/music/musicPlaylists'

import {
  canDeleteMusicPlaylist,
  canChangePlaylistPermissions,
  canEditPlaylistItems
} from '../src/shared/music/musicPlaylistActions'

const playlistId =
  '11111111-1111-4111-8111-111111111111'

const ownerId =
  '22222222-2222-4222-8222-222222222222'

function listing(
  canManage: boolean | undefined,
  organizer = false,
  finished = false
) {
  return parsePlaylistListing({
    organizer,
    finished,
    canEdit: !finished,
    playlists: [{
      id: playlistId,
      ownerId,
      title: 'Playlist collaborative',
      description: '',
      visibility: 'PUBLIC',
      editPolicy: 'PUBLIC',
      canEdit: !finished,
      canManage,
      revision: 1,
      createdAt: new Date().toISOString(),
      items: []
    }]
  })
}

test('Le createur conserve ses droits apres parsing', () => {
  const data = listing(true)

  assert.equal(data.playlists[0].ownerId, ownerId)
  assert.equal(data.playlists[0].canManage, true)

  assert.equal(
    canDeleteMusicPlaylist(data, playlistId),
    true
  )

  assert.equal(
    canChangePlaylistPermissions(data, playlistId),
    true
  )
})

test('Un collaborateur peut editer mais pas administrer', () => {
  const data = listing(false)

  assert.equal(
    canEditPlaylistItems(data, playlistId),
    true
  )

  assert.equal(
    canDeleteMusicPlaylist(data, playlistId),
    false
  )

  assert.equal(
    canChangePlaylistPermissions(data, playlistId),
    false
  )
})

test('Aucune administration apres la fin de la soiree', () => {
  const data = listing(true, false, true)

  assert.equal(
    canDeleteMusicPlaylist(data, playlistId),
    false
  )

  assert.equal(
    canChangePlaylistPermissions(data, playlistId),
    false
  )

  assert.equal(
    canEditPlaylistItems(data, playlistId),
    false
  )
})

test('Une permission explicite false reste prioritaire', () => {
  const data = listing(false, true)

  assert.equal(
    canDeleteMusicPlaylist(data, playlistId),
    false
  )

  assert.equal(
    canChangePlaylistPermissions(data, playlistId),
    false
  )
})
