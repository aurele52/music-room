import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createPlaybackStore,
  activePlaybackScope,
  samePlaybackScope
} from '../src/pages/events/local-session/lib/playbackStore'

test('lecture: quitter une page ne supprime pas le dernier état', () => {
  const store = createPlaybackStore<{ position: number }>()
  const unsubscribe = store.subscribe(() => {})
  store.publish({ position: 15 })
  unsubscribe()
  store.publish({ position: 30 })
  assert.deepEqual(store.getSnapshot(), { position: 30 })
  const again = store.subscribe(() => {})
  assert.equal(store.getSnapshot()?.position, 30)
  again()
})

test('lecture: les notifications ne touchent plus les abonnés retirés', () => {
  const store = createPlaybackStore<number>()
  let calls = 0
  const unsubscribe = store.subscribe(() => { calls++ })
  store.publish(1)
  store.publish(1)
  unsubscribe()
  store.publish(2)
  assert.equal(calls, 1)
})

test('lecture: effacer une piste notifie les abonnés', () => {
  const store = createPlaybackStore<number>()
  store.publish(15)
  let calls = 0
  const unsubscribe = store.subscribe(() => { calls++ })
  store.publish(null)
  assert.equal(store.getSnapshot(), null)
  assert.equal(calls, 1)
  unsubscribe()
})

test('lecture: même événement et JWT conservent le périmètre', () => {
  const scope = { token: 'a', eventId: 'event-1' }
  assert.equal(samePlaybackScope(scope, { ...scope }), true)
  assert.equal(activePlaybackScope(scope, 'a'), scope)
  assert.equal(samePlaybackScope(scope, { ...scope, eventId: 'event-2' }), false)
  assert.equal(samePlaybackScope(scope, { ...scope, token: 'b' }), false)
})

test('lecture: aucune reprise avec une autre session ou après déconnexion', () => {
  const scope = { token: 'a', eventId: 'event-1' }
  assert.equal(activePlaybackScope(scope, 'b'), null)
  assert.equal(activePlaybackScope(scope, null), null)
  assert.equal(activePlaybackScope(null, 'a'), null)
})
