import test from 'node:test'
import assert from 'node:assert/strict'
import { buildEventLink, readEntryLink, validAuthToken } from '../src/shared/links/entryLinks'

const token = 'a'.repeat(64)
const id = '12345678-1234-4234-8234-123456789abc'

test('liens de validation et de réinitialisation historiques', () => {
  assert.deepEqual(readEntryLink({ verify: token }), { kind: 'verify', token })
  assert.deepEqual(readEntryLink({ reset: token }), { kind: 'reset', token })
})
test('lien événement historique', () => {
  assert.deepEqual(readEntryLink({ event: id }), { kind: 'event', id })
  assert.equal(readEntryLink({}), null)
})
test('paramètres ambigus ou dupliqués refusés', () => {
  assert.deepEqual(readEntryLink({ verify: token, event: id }), { kind: 'invalid' })
  assert.deepEqual(readEntryLink({ reset: [token, token] }), { kind: 'invalid' })
})
test('jetons et identifiants invalides refusés', () => {
  assert.equal(validAuthToken('a'.repeat(63)), false)
  assert.equal(validAuthToken('z'.repeat(64)), false)
  assert.deepEqual(readEntryLink({ event: 'bad' }), { kind: 'invalid' })
})
test('lien de partage ne contient que l’identifiant', () => {
  assert.equal(buildEventLink('https://app.example.test', id), `https://app.example.test/?event=${id}`)
  assert.throws(() => buildEventLink('https://app.example.test/?reset=secret', id))
  assert.throws(() => buildEventLink('https://user:pass@app.example.test', id))
  assert.throws(() => buildEventLink('javascript:alert(1)', id))
})
