import test from 'node:test'
import assert from 'node:assert/strict'
import { SessionManager } from '../src/session/SessionManager'
import { ApiError } from '../src/shared/api/api'
import { createPlaylistLoader } from '../src/pages/events/playlists/offline/playlistLoader'

const user = { id: 'alice', name: 'Alice', email: 'alice@example.test' }

test('web: perte réseau sans identité offline', async () => {
  const manager = new SessionManager(
    { get: async () => 'token', set: async () => {}, remove: async () => {} },
    { me: async () => user, login: async () => ({ token: 'token', user }) },
    false
  )
  await manager.restore()
  manager.enterOffline()
  assert.deepEqual(manager.current, {
    status: 'error', message: 'Connexion au serveur impossible'
  })
})

test('web: restauration réseau échouée sans accès offline', async () => {
  const manager = new SessionManager(
    {
      get: async () => 'token',
      set: async () => {},
      getOfflineUserId: async () => { throw new Error('Lecture offline interdite') },
      remove: async () => {}
    },
    {
      me: async () => { throw new ApiError(0, 'Connexion au serveur impossible') },
      login: async () => ({ token: 'token', user })
    },
    false
  )
  await manager.restore()
  assert.deepEqual(manager.current, {
    status: 'error', message: 'Connexion au serveur impossible'
  })
})

test('web: aucun accès au cache de playlists en cas de panne', async () => {
  let accesses = 0
  const loader = createPlaylistLoader({
    saveSnapshot: async () => { accesses++ },
    loadSnapshot: async () => { accesses++; return null },
    deleteSnapshot: async () => { accesses++ }
  }, Date.now, false)

  await assert.rejects(loader.load({
    userId: 'alice',
    eventId: '12345678-1234-4234-8234-123456789abc',
    current: () => true,
    allowCache: true,
    fetchListing: async () => { throw new ApiError(0, 'Connexion au serveur impossible') }
  }), /Connexion au serveur impossible/)
  assert.equal(accesses, 0)
})
