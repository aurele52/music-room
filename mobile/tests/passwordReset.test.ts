import test from 'node:test'
import assert from 'node:assert/strict'
import { passwordResetError } from '../src/pages/auth/lib/passwordReset'

test('réinitialisation : longueur minimale et confirmation', () => {
  assert.notEqual(passwordResetError('1234567', '1234567'), '')
  assert.match(passwordResetError('12345678', 'different'), /correspondent/)
  assert.equal(passwordResetError('12345678', '12345678'), '')
})
test('réinitialisation : limite bcrypt en octets UTF-8', () => {
  for (const [value, valid] of [['a'.repeat(72), true], ['a'.repeat(73), false],
    ['é'.repeat(36), true], ['é'.repeat(37), false], ['🎵'.repeat(18), true], ['🎵'.repeat(19), false]] as const) {
    assert.equal(passwordResetError(value, value) === '', valid)
  }
})
