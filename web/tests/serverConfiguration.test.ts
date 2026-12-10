import { describe, expect, it } from 'vitest'
import {
  normalizeServerOrigin
} from '../src/services/serverConfiguration'

describe('Configuration du serveur Web', () => {
  it('conserve le proxy par defaut', () => {
    expect(normalizeServerOrigin('')).toBe('')
  })

  it('normalise HTTPS', () => {
    expect(
      normalizeServerOrigin('https://example.test/')
    ).toBe('https://example.test')
  })

  it('accepte localhost en HTTP', () => {
    expect(
      normalizeServerOrigin('http://localhost:3100')
    ).toBe('http://localhost:3100')
  })

  it('accepte HTTP distant', () => {
    expect(
      normalizeServerOrigin('http://example.test')
    ).toBe('http://example.test')
  })

  it('refuse les chemins et identifiants', () => {
    expect(() =>
      normalizeServerOrigin('https://example.test/api')
    ).toThrow()

    expect(() =>
      normalizeServerOrigin('https://user:pass@example.test')
    ).toThrow()
  })
})
