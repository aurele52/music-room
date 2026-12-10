import test from 'node:test'
import assert from 'node:assert/strict'
import { checkEventAccess } from '../src/pages/events/sharing/eventAccess'
import { ApiError } from '../src/shared/api/api'
import type { Invitation } from '../src/pages/events/lib/eventParticipation'

const id = '12345678-1234-4234-8234-123456789abc'
const other = '12345678-1234-4234-8234-123456789abd'
function invitation(eventId: string, status: Invitation['status']): Invitation {
  return {
    id: other, status, createdAt: '', event: {
      id: eventId, title: 'Soirée', description: null, location: '',
      startsAt: '', endsAt: '', visibility: 'PRIVATE', organizerId: other
    }
  }
}

test('partage : accès accordé uniquement après réponse API', async () => {
  assert.deepEqual(await checkEventAccess(id, 'token', {
    read: async (target, token) => { assert.equal(target, id); assert.equal(token, 'token') },
    inbox: async () => { throw new Error('inbox inutile') }
  }), { kind: 'allowed' })
})
test('partage : invitation en attente du compte connecté uniquement', async () => {
  const pending = invitation(id, 'PENDING')
  assert.deepEqual(await checkEventAccess(id, 'token', {
    read: async () => { throw new ApiError(404, 'Introuvable') },
    inbox: async token => {
      assert.equal(token, 'token')
      return { invitations: [invitation(other, 'PENDING'), invitation(id, 'ACCEPTED'), pending] }
    }
  }), { kind: 'denied', invitation: pending })
})
test('partage : refus sans invitation et erreur serveur distincte', async () => {
  const inbox = async () => ({ invitations: [] })
  assert.deepEqual(await checkEventAccess(id, 'token', {
    read: async () => { throw new ApiError(403, 'Refus') }, inbox
  }), { kind: 'denied', invitation: null })
  for (const status of [0, 401, 500]) {
    await assert.rejects(checkEventAccess(id, 'token', {
      read: async () => { throw new ApiError(status, 'Erreur') },
      inbox: async () => { throw new Error('inbox interdite') }
    }), (error: unknown) => error instanceof ApiError && error.status === status)
  }
})
test('partage : identifiant invalide ne déclenche aucune requête', async () => {
  await assert.rejects(checkEventAccess('invalid', 'token', {
    read: async () => { throw new Error('requête interdite') },
    inbox: async () => { throw new Error('requête interdite') }
  }), /Identifiant invalide/)
})
