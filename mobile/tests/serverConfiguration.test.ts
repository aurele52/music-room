import test from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeApiOrigin,
  scopeForOrigin
} from '../src/shared/api/api'

test('Adresse HTTPS normalisee', () => {
  assert.equal(
    normalizeApiOrigin(' https://example.test/ '),
    'https://example.test'
  )
})

test('Adresse locale autorisee en developpement', () => {
  assert.equal(
    normalizeApiOrigin('http://10.0.2.2:3100', true),
    'http://10.0.2.2:3100'
  )
})

test('Adresse HTTP distante autorisee', () => {
  assert.equal(
    normalizeApiOrigin('http://example.test', true),
    'http://example.test'
  )
  assert.equal(
    normalizeApiOrigin('http://example.test', false),
    'http://example.test'
  )
})

test('Protocole autre que HTTP ou HTTPS refuse', () => {
  assert.throws(() =>
    normalizeApiOrigin('ftp://example.test')
  )
})

test('Adresse avec identifiants refusee', () => {
  assert.throws(() =>
    normalizeApiOrigin('https://user:pass@example.test')
  )
})

test('Adresse avec chemin refusee', () => {
  assert.throws(() =>
    normalizeApiOrigin('https://example.test/api')
  )
})

test('Stockage historique conserve', () => {
  assert.equal(
    scopeForOrigin('https://a.test', 'https://a.test'),
    ''
  )
})

test('Isolation des serveurs et des ports', () => {
  const legacy = 'https://a.test'

  const first = scopeForOrigin('https://b.test', legacy)
  const second = scopeForOrigin('https://b.test:3100', legacy)

  assert.notEqual(first, second)
  assert.notEqual(first, '')
  assert.match(first, /^[.][a-f0-9]+$/)

  assert.equal(
    first,
    scopeForOrigin('https://b.test', legacy)
  )
})
