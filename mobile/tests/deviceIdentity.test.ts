import test from 'node:test'
import assert from 'node:assert/strict'
import {
  installationPattern,
  newInstallationId,
  cleanDeviceText
} from '../src/pages/profile/devices/deviceIdentity'

test('Identifiants installation valides', () => {
  for (let i = 0; i < 100; i++) {
    assert.match(
      newInstallationId(),
      installationPattern
    )
  }
})

test('Installations distinctes', () => {
  const ids = new Set(
    Array.from({ length: 100 }, newInstallationId)
  )

  assert.equal(ids.size, 100)
})

test('Metadonnees nettoyees et limitees', () => {
  assert.equal(
    cleanDeviceText('  Pixel\n8  ', 'Android', 100),
    'Pixel8'
  )

  assert.equal(
    cleanDeviceText(undefined, 'Android', 100),
    'Android'
  )

  assert.equal(
    cleanDeviceText('a'.repeat(200), '', 100).length,
    100
  )
})
