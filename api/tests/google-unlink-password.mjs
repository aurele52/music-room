import 'dotenv/config'
import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { createSession } from '../dist/modules/auth/services/session.js'

// Ce test cree un compte et une association fictive uniquement en base isolee.
// Aucun appel a Google ni envoi de mail.
const database = new URL(process.env.DATABASE_URL || 'postgresql://invalid/invalid')
const base = process.env.TEST_API_URL

test('Google unlink: mot de passe refuse sans invalider la session', async () => {
  assert.ok(['127.0.0.1', 'localhost'].includes(database.hostname))
  assert.equal(database.pathname, '/musicroom_test')
  assert.equal(database.port, '5433')
  assert.equal(base, 'http://127.0.0.1:3199')

  const prisma = new PrismaClient()
  const unique = randomUUID()
  const password = 'Test-Unlink-Password-42'
  let user
  try {
    user = await prisma.user.create({ data: {
      name: 'Google unlink test', email: `unlink-${unique}@example.test`,
      emailVerifiedAt: new Date(), passwordHash: await bcrypt.hash(password, 4),
      googleAccount: { create: { googleSub: unique } }
    } })
    const token = createSession(user.id, user.tokenVersion)
    const request = (path, method, body, bearer = token) => fetch(`${base}/api${path}`, {
      method, headers: { Authorization: `Bearer ${bearer}`, 'Content-Type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    })

    const wrong = await request('/auth/google/link', 'DELETE', { password: 'wrong-password' })
    assert.equal(wrong.status, 403)
    assert.equal((await wrong.json()).code, 'INVALID_PASSWORD')
    assert.ok(await prisma.googleAccount.findUnique({ where: { userId: user.id } }))
    assert.equal((await request('/auth/google/status', 'GET')).status, 200)
    assert.equal((await request('/auth/google/link', 'DELETE', { password }, 'invalid-token')).status, 401)
    assert.equal((await request('/auth/google/link', 'DELETE', { password })).status, 200)
    assert.equal(await prisma.googleAccount.findUnique({ where: { userId: user.id } }), null)
  } finally {
    try {
      if (user) {
        await prisma.googleAccount.deleteMany({ where: { userId: user.id } })
        await prisma.user.deleteMany({ where: { id: user.id } })
      }
    } finally { await prisma.$disconnect() }
  }
})
