import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import jwt from 'jsonwebtoken'
import { PrismaClient } from '@prisma/client'

const base = process.env.TEST_API_URL

if (base !== 'http://127.0.0.1:3199') {
  throw new Error('API de test isolee obligatoire')
}

test('Appareils connus et permissions', async t => {
  assert.equal(
    new URL(process.env.DATABASE_URL).pathname,
    '/musicroom_test'
  )

  process.loadEnvFile('.env')

  const secret = process.env.JWT_SECRET
  assert.ok(secret)

  const prisma = new PrismaClient()
  const users = []

  async function makeUser(name) {
    const user = await prisma.user.create({
      data: {
        name,
        email: `${randomUUID()}@example.test`,
        emailVerifiedAt: new Date()
      }
    })

    users.push(user.id)

    return jwt.sign(
      {
        sub: user.id,
        ver: user.tokenVersion
      },
      secret,
      {
        issuer: 'music-room',
        audience: 'music-room-api',
        expiresIn: '1h'
      }
    )
  }

  const path = '/api/profile/me/devices'
  const mobileId = randomUUID()
  const webId = randomUUID()

  async function request(method, token, id, body) {
    const response = await fetch(
      base + path + (id ? `/${id}` : ''),
      {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token
            ? { Authorization: `Bearer ${token}` }
            : {})
        },
        ...(body === undefined
          ? {}
          : { body: JSON.stringify(body) })
      }
    )

    return {
      status: response.status,
      body: await response.json()
    }
  }

  const mobile = {
    platform: 'android',
    label: 'Pixel test',
    version: '1.0.0'
  }

  const web = {
    platform: 'web',
    label: 'Navigateur test',
    version: '1.0.0'
  }

  try {
    const alice = await makeUser('Alice Devices')
    const bob = await makeUser('Bob Devices')

    let firstSeenAt

    await t.test('Lecture sans authentification refusee', async () => {
      assert.equal(
        (await request('GET', null)).status,
        401
      )
    })

    await t.test('Inscription sans authentification refusee', async () => {
      assert.equal(
        (await request(
          'PUT', null, mobileId, mobile
        )).status,
        401
      )
    })

    await t.test('Nouveau compte sans appareil', async () => {
      const result = await request('GET', alice)

      assert.equal(result.status, 200)
      assert.deepEqual(result.body.devices, [])
    })

    await t.test('Inscription Android', async () => {
      const result = await request(
        'PUT', alice, mobileId, mobile
      )

      assert.equal(result.status, 200)
      assert.equal(result.body.device.label, mobile.label)
      assert.equal(
        result.body.device.installationId,
        mobileId
      )

      firstSeenAt = result.body.device.firstSeenAt
    })

    await t.test('Actualisation sans doublon', async () => {
      const result = await request(
        'PUT', alice, mobileId,
        { ...mobile, version: '1.1.0' }
      )

      assert.equal(result.status, 200)
      assert.equal(
        result.body.device.firstSeenAt,
        firstSeenAt
      )

      const listing = await request('GET', alice)

      assert.equal(listing.body.devices.length, 1)
      assert.equal(
        listing.body.devices[0].version,
        '1.1.0'
      )
    })

    await t.test('Deux appareils distincts', async () => {
      assert.equal(
        (await request(
          'PUT', alice, webId, web
        )).status,
        200
      )

      const result = await request('GET', alice)

      assert.equal(result.body.devices.length, 2)
    })

    await t.test('Isolation entre les comptes', async () => {
      const result = await request('GET', bob)

      assert.deepEqual(result.body.devices, [])

      // Un identifiant identique ne donne aucun droit
      // sur les donnees d'un autre compte.
      await request(
        'PUT', bob, mobileId,
        { ...mobile, label: 'Appareil Bob' }
      )

      const a = await request('GET', alice)
      const b = await request('GET', bob)

      assert.equal(a.body.devices.length, 2)
      assert.equal(b.body.devices.length, 1)

      assert.equal(
        a.body.devices.find(
          row => row.installationId === mobileId
        ).label,
        mobile.label
      )

      assert.equal(
        b.body.devices[0].label,
        'Appareil Bob'
      )
    })

    await t.test('Donnees invalides refusees', async () => {
      for (const body of [
        { ...mobile, platform: 'unknown' },
        { ...mobile, label: '' },
        { ...mobile, label: 'a'.repeat(101) },
        { ...mobile, version: 'a'.repeat(41) },
        { ...mobile, label: 'abc\nxyz' }
      ]) {
        assert.equal(
          (await request(
            'PUT', alice, randomUUID(), body
          )).status,
          400
        )
      }

      assert.equal(
        (await request(
          'PUT', alice, 'invalid', mobile
        )).status,
        400
      )
    })

    await t.test('Inscriptions concurrentes sans doublon', async () => {
      const id = randomUUID()

      const results = await Promise.all(
        Array.from({ length: 10 }, () =>
          request('PUT', alice, id, mobile)
        )
      )

      assert.ok(results.every(row => row.status === 200))

      const result = await request('GET', alice)

      assert.equal(
        result.body.devices.filter(
          row => row.installationId === id
        ).length,
        1
      )
    })

    await t.test('Limite de 50 appareils par compte', async () => {
      for (let index = 0; index < 51; index++) {
        const result = await request(
          'PUT', alice, randomUUID(),
          { ...mobile, label: `Test ${index}` }
        )

        assert.equal(result.status, 200)
      }

      const result = await request('GET', alice)

      assert.equal(result.body.devices.length, 50)
      assert.equal(
        await prisma.knownDevice.count({
          where: { userId: users[0] }
        }),
        50
      )
    })
  } finally {
    await prisma.user.deleteMany({
      where: { id: { in: users } }
    })

    await prisma.$disconnect()
  }
})
