import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID, randomInt } from 'node:crypto'
import jwt from 'jsonwebtoken'
import { PrismaClient } from '@prisma/client'

const base = process.env.TEST_API_URL

if (
  base !== 'http://127.0.0.1:3199' ||
  !process.env.DATABASE_URL ||
  new URL(process.env.DATABASE_URL).pathname !== '/musicroom_test'
) {
  throw new Error('Environnement de test isole obligatoire')
}

process.loadEnvFile('.env')

test('Recherche Wikimedia dynamique et filtrage', async t => {
  const { searchExternalTracks } = await import(
    '../src/modules/catalog/services/externalAudio.ts'
  )

  function page(id, title, mime, license, url) {
    return {
      pageid: id,
      title: `File:${title}.wav`,
      imageinfo: [{
        url,
        mime,
        size: 2822444,
        extmetadata: {
          Artist: { value: 'Test Artist' },
          LicenseShortName: { value: license }
        }
      }]
    }
  }

  const source =
    'https://upload.wikimedia.org/wikipedia/commons/7/70/Emotional_piano.wav'

  const mock = t.mock.method(
    globalThis,
    'fetch',
    async input => {
      const url = new URL(input)

      assert.equal(url.hostname, 'commons.wikimedia.org')
      assert.equal(url.searchParams.get('generator'), 'search')
      assert.ok(url.searchParams.get('gsrsearch').includes('piano'))

      return Response.json({
        query: {
          pages: [
            page(123456, 'Valid piano', 'audio/wav', 'CC0', source),
            page(123457, 'Wrong format', 'audio/ogg', 'CC0', source),
            page(123458, 'Wrong license', 'audio/wav', 'CC BY', source),
            page(123459, 'Wrong host', 'audio/wav', 'CC0',
              'https://example.test/audio.wav')
          ]
        }
      })
    }
  )

  const tracks = await searchExternalTracks('piano')

  assert.equal(mock.mock.callCount(), 1)
  assert.equal(tracks.length, 1)
  assert.equal(tracks[0].id, 'wikimedia-123456')
  assert.equal(tracks[0].title, 'Valid piano')
  assert.equal(tracks[0].premium, true)
  assert.equal(tracks[0].license, 'CC0')
  assert.equal(
    tracks[0].audioUrl,
    '/api/audio/wikimedia-123456.wav'
  )

  assert.equal('upstreamUrl' in tracks[0], false)

  await assert.rejects(
    () => searchExternalTracks(''),
    error => error.status === 400
  )
})

test('Catalogue dynamique, permissions et bibliotheque', async t => {
  const prisma = new PrismaClient()

  const users = []
  const pageId = randomInt(1000000000, 999999999999)
  const id = `wikimedia-${pageId}`

  const metadata = {
    id,
    title: `Test Wikimedia ${pageId}`,
    artist: 'Test Artist',
    license: 'CC0',
    size: 2822444,
    sourceUrl: `https://commons.wikimedia.org/?curid=${pageId}`,
    audioUrl:
      'https://upload.wikimedia.org/wikipedia/commons/7/70/Emotional_piano.wav'
  }

  async function createUser(subscription) {
    const user = await prisma.user.create({
      data: {
        name: `Test ${subscription}`,
        email: `${randomUUID()}@example.test`,
        emailVerifiedAt: new Date(),
        subscription
      }
    })

    users.push(user.id)

    const token = jwt.sign(
      { sub: user.id, ver: user.tokenVersion },
      process.env.JWT_SECRET,
      {
        expiresIn: '1h',
        issuer: 'music-room',
        audience: 'music-room-api'
      }
    )

    return { user, token }
  }

  async function request(token, method, path, body) {
    const response = await fetch(`${base}/api${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      ...(body === undefined
        ? {}
        : { body: JSON.stringify(body) })
    })

    return {
      status: response.status,
      body: await response.json()
    }
  }

  try {
    const premium = await createUser('PREMIUM')
    const free = await createUser('FREE')

    await prisma.externalCatalogTrack.create({
      data: metadata
    })

    const event = await prisma.event.create({
      data: {
        organizerId: premium.user.id,
        title: 'Test catalogue dynamique',
        startsAt: new Date(Date.now() - 60000),
        endsAt: new Date(Date.now() + 3600000)
      }
    })

    const created = await request(
      premium.token,
      'POST',
      `/playlists/events/${event.id}`,
      { title: 'Test playlist dynamique' }
    )

    assert.equal(created.status, 201)

    const playlistId = created.body.playlist.id

    await t.test('Neuf morceaux dans les deux catalogues initiaux', async () => {
      for (const account of [free, premium]) {
        const result = await request(
          account.token, 'GET', '/catalog'
        )

        assert.equal(result.status, 200)
        assert.equal(result.body.tracks.length, 9)
        assert.ok(result.body.tracks.every(track => !track.premium))
      }
    })

    await t.test('Reference dynamique refusee en FREE', async () => {
      const proposal = await request(
        free.token,
        'POST',
        `/tracks/events/${event.id}`,
        { catalogTrackId: id }
      )

      assert.equal(proposal.status, 403)

      const addition = await request(
        free.token,
        'POST',
        `/playlists/${playlistId}/items`,
        { catalogTrackId: id }
      )

      assert.equal(addition.status, 403)
    })

    await t.test('Bibliotheque vide avant selection', async () => {
      const result = await request(
        premium.token, 'GET', '/catalog/library'
      )

      assert.equal(result.status, 200)
      assert.equal(result.body.userId, premium.user.id)
      assert.equal(result.body.tracks.length, 0)
    })

    await t.test('Proposition dynamique en PREMIUM', async () => {
      const result = await request(
        premium.token,
        'POST',
        `/tracks/events/${event.id}`,
        {
          catalogTrackId: id,
          title: 'Titre falsifie',
          artist: 'Artiste falsifie'
        }
      )

      assert.equal(result.status, 201)
      assert.equal(result.body.track.title, metadata.title)
      assert.equal(result.body.track.artist, metadata.artist)

      const stored = await prisma.eventTrack.findUnique({
        where: { id: result.body.track.id }
      })

      assert.equal(stored.catalogTrackId, id)
    })

    await t.test('Ajout dynamique a une playlist', async () => {
      const result = await request(
        premium.token,
        'POST',
        `/playlists/${playlistId}/items`,
        { catalogTrackId: id }
      )

      assert.equal(result.status, 201)
      assert.equal(result.body.item.title, metadata.title)

      const stored = await prisma.playlistItem.findUnique({
        where: { id: result.body.item.id }
      })

      assert.equal(stored.catalogTrackId, id)
    })

    await t.test('Bibliotheque dedupliquee avec references', async () => {
      const result = await request(
        premium.token, 'GET', '/catalog/library'
      )

      assert.equal(result.status, 200)
      assert.equal(result.body.tracks.length, 1)

      const track = result.body.tracks[0]

      assert.equal(track.id, id)
      assert.equal(track.title, metadata.title)
      assert.equal(track.artist, metadata.artist)
      assert.equal(track.license, 'CC0')
      assert.deepEqual(track.eventIds, [event.id])
      assert.deepEqual(track.playlistIds, [playlistId])

      assert.equal('audioUrl' in track, false)
      assert.equal('upstreamUrl' in track, false)
    })

    await t.test('Bibliotheque isolee entre les comptes', async () => {
      const result = await request(
        free.token, 'GET', '/catalog/library'
      )

      assert.equal(result.status, 200)
      assert.equal(result.body.userId, free.user.id)
      assert.equal(result.body.tracks.length, 0)
    })

    await t.test('Session musicale avec reference dynamique', async () => {
      const result = await request(
        premium.token,
        'POST',
        `/sessions/events/${event.id}/start`,
        { playlistId }
      )

      assert.equal(result.status, 201)

      const item = result.body.session.items[0]

      assert.equal(item.catalogTrackId, id)

      const url = new URL(item.audioUrl, base)

      assert.equal(url.pathname, `/api/audio/${id}.wav`)
      assert.ok(url.searchParams.get('signature'))
    })

    await t.test('Flux externe non autorise refuse', async () => {
      const response = await fetch(
        `${base}/api/audio/${id}.wav`
      )

      await response.arrayBuffer()

      assert.equal(response.status, 403)
    })

  } finally {
    try {
      await prisma.user.deleteMany({
        where: { id: { in: users } }
      })

      await prisma.externalCatalogTrack.deleteMany({
        where: { id }
      })
    } finally {
      await prisma.$disconnect()
    }
  }
})
