import { test } from 'node:test'
import assert from 'node:assert/strict'
import { api, ApiError, setUnauthorizedHandler } from '../src/shared/api/api'

for (const status of [403, 401]) {
  test(`google unlink: HTTP ${status} respecte le cycle de session`, async t => {
    const originalFetch = globalThis.fetch
    const originalUrl = process.env.EXPO_PUBLIC_API_URL
    const rejected: string[] = []
    const unsubscribe = setUnauthorizedHandler(token => rejected.push(token))
    process.env.EXPO_PUBLIC_API_URL = 'https://example.test'
    globalThis.fetch = async () => new Response(JSON.stringify(status === 403
      ? { error: 'Mot de passe incorrect', code: 'INVALID_PASSWORD' }
      : { error: 'Session invalide' }), { status })

    t.after(() => {
      globalThis.fetch = originalFetch
      unsubscribe()
      if (originalUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL
      else process.env.EXPO_PUBLIC_API_URL = originalUrl
    })

    await assert.rejects(api('/auth/google/link', {
      method: 'DELETE', token: 'test-token', body: { password: 'wrong-password' }
    }), error => error instanceof ApiError && error.status === status &&
      (status !== 403 || error.code === 'INVALID_PASSWORD'))
    assert.deepEqual(rejected, status === 401 ? ['test-token'] : [])
  })
}
