import test from 'node:test'
import assert from 'node:assert/strict'
import { SessionManager } from '../src/session/SessionManager'
import {
  api,
  ApiError,
  setApiOffline
} from '../src/shared/api/api'

test('Basculement hors ligne sans perte de session', async () => {
  const user = {
    id: 'user-test',
    email: 'user@example.test',
    name: 'Test'
  }

  let stored: string | null = 'token-test'
  let removed = false

  const manager = new SessionManager(
    {
      get: async () => stored,
      set: async token => { stored = token },
      remove: async () => {
        removed = true
        stored = null
      }
    },
    {
      me: async () => user,
      login: async () => ({
        token: 'token-test',
        user
      })
    }
  )

  await manager.restore()

  assert.equal(manager.current.status, 'authenticated')

  manager.enterOffline()

  assert.deepEqual(manager.current, {
    status: 'error',
    message: 'Connexion au serveur impossible',
    offlineUserId: user.id
  })

  assert.equal(stored, 'token-test')
  assert.equal(removed, false)

  const previous = manager.current

  manager.enterOffline()

  assert.equal(manager.current, previous)

  await manager.restore()

  assert.equal(manager.current.status, 'authenticated')
  assert.equal(stored, 'token-test')
  assert.equal(removed, false)
})

test('Un utilisateur deconnecte reste deconnecte', async () => {
  const manager = new SessionManager(
    {
      get: async () => null,
      set: async () => {},
      remove: async () => {}
    },
    {
      me: async () => {
        throw new Error('Appel inattendu')
      },
      login: async () => {
        throw new Error('Appel inattendu')
      }
    }
  )

  await manager.restore()
  manager.enterOffline()

  assert.equal(manager.current.status, 'guest')
})

test('Les requetes hors ligne echouent immediatement', async () => {
  const originalFetch = globalThis.fetch
  let calls = 0

  try {
    globalThis.fetch = async () => {
      calls++
      throw new Error('Appel reseau inattendu')
    }

    setApiOffline(true)

    await assert.rejects(
      api('/health'),
      (error: unknown) =>
        error instanceof ApiError &&
        error.status === 0 &&
        error.message === 'Connexion au serveur impossible'
    )

    await assert.rejects(
      api('/test', { method: 'POST' }),
      (error: unknown) =>
        error instanceof ApiError &&
        error.status === 0
    )

    assert.equal(calls, 0)
  } finally {
    setApiOffline(false)
    globalThis.fetch = originalFetch
  }
})

test('Les lectures en cours sont annulees', async () => {
  const originalFetch = globalThis.fetch
  const originalOrigin = process.env.EXPO_PUBLIC_API_URL

  try {
    process.env.EXPO_PUBLIC_API_URL = 'https://example.test'

    globalThis.fetch = (_url, options) =>
      new Promise<Response>((_resolve, reject) => {
        const signal = options?.signal

        signal?.addEventListener('abort', () => {
          reject(new Error('Lecture annulee'))
        }, { once: true })
      })

    setApiOffline(false)

    const pending = api('/test')

    const rejected = assert.rejects(
      pending,
      (error: unknown) =>
        error instanceof ApiError &&
        error.status === 0
    )

    setApiOffline(true)

    await rejected
  } finally {
    setApiOffline(false)
    globalThis.fetch = originalFetch

    if (originalOrigin === undefined) {
      delete process.env.EXPO_PUBLIC_API_URL
    } else {
      process.env.EXPO_PUBLIC_API_URL = originalOrigin
    }
  }
})
