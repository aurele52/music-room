import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import jwt from 'jsonwebtoken'
import { PrismaClient } from '@prisma/client'

const base = process.env.TEST_API_URL

if (base !== 'http://127.0.0.1:3199') {
  throw new Error('API de test isolee obligatoire')
}

test('Music Room - abonnements et catalogue Premium', async t => {
  const url = process.env.DATABASE_URL

  if (!url || new URL(url).pathname !== '/musicroom_test') {
    throw new Error('Base musicroom_test obligatoire')
  }

  process.loadEnvFile('.env')

  const prisma = new PrismaClient()

  const user = await prisma.user.create({
    data: {
      name: 'Test Premium',
      email: `${randomUUID()}@example.test`,
      emailVerifiedAt: new Date()
    }
  })

  const token = jwt.sign(
    { sub: user.id, ver: user.tokenVersion },
    process.env.JWT_SECRET,
    {
      expiresIn: '1h',
      issuer: 'music-room',
      audience: 'music-room-api'
    }
  )

  async function request(
    method,
    path,
    body,
    auth = token
  ) {
    const response = await fetch(`${base}/api${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(auth
          ? { Authorization: `Bearer ${auth}` }
          : {})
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
    await prisma.externalCatalogTrack.createMany({
      data: [
        {
          id: 'wikimedia-900000000001',
          title: 'Emotional Piano',
          artist: 'triangelx',
          license: 'CC0',
          size: 2822444,
          sourceUrl: 'https://commons.wikimedia.org/',
          audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/7/70/Emotional_piano.wav'
        },
        {
          id: 'wikimedia-900000000002',
          title: 'Lo-Res Legend',
          artist: 'NenhumaFênix',
          license: 'CC0',
          size: 7257644,
          sourceUrl: 'https://commons.wikimedia.org/',
          audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/e/ed/Lo-Res_Legend.wav'
        }
      ],
      skipDuplicates: true
    })

    const event = await prisma.event.create({
      data: {
        organizerId: user.id,
        title: 'Test catalogue Premium',
        startsAt: new Date(Date.now() - 60000),
        endsAt: new Date(Date.now() + 3600000)
      }
    })

    const propose = () => request(
      'POST',
      `/tracks/events/${event.id}`,
      {
        catalogTrackId: 'wikimedia-900000000001'
      }
    )

    await t.test('Abonnement protege par JWT', async () => {
      assert.equal(
        (await request(
          'GET', '/subscription', undefined, null
        )).status,
        401
      )
    })

    await t.test('Modification sans JWT refusee', async () => {
      assert.equal(
        (await request(
          'PATCH',
          '/subscription',
          { subscription: 'PREMIUM' },
          null
        )).status,
        401
      )
    })

    const premiumAudio =
      `${base}/api/audio/wikimedia-900000000001.wav`

    async function audioStatus(url, headers = {}) {
      const response = await fetch(url, { headers })
      await response.arrayBuffer()
      return response.status
    }

    await t.test('Audio Premium public refuse', async () => {
      assert.equal(
        await audioStatus(premiumAudio),
        403
      )
    })

    await t.test('Audio Premium refuse en gratuit', async () => {
      assert.equal(
        await audioStatus(premiumAudio, {
          Authorization: `Bearer ${token}`
        }),
        403
      )
    })

    await t.test('Audio gratuit toujours disponible', async () => {
      assert.equal(
        await audioStatus(
          `${base}/api/audio/blue-horizon.wav`
        ),
        200
      )
    })

    await t.test('Nouveau compte gratuit', async () => {
      const result = await request('GET', '/subscription')

      assert.equal(result.status, 200)
      assert.equal(result.body.subscription, 'FREE')
    })

    await t.test('Catalogue gratuit de neuf morceaux', async () => {
      const result = await request('GET', '/catalog')

      assert.equal(result.status, 200)
      assert.equal(result.body.tracks.length, 9)

      assert.ok(
        result.body.tracks.every(track => !track.premium)
      )
    })

    let playlistId

    await t.test('Les neuf audios locaux sont gratuits', async () => {
      for (const id of [
        'blue-horizon', 'midnight-groove', 'summer-night',
        'morning-light', 'neon-city', 'cosmic-journey',
        'deep-pulse', 'golden-sunset', 'electric-dreams'
      ]) {
        assert.equal(
          await audioStatus(`${base}/api/audio/${id}.wav`),
          200
        )
      }
    })

    await t.test('Ajout externe refuse en gratuit', async () => {
      const result = await request(
        'POST',
        `/playlists/events/${event.id}`,
        { title: 'Test Premium' }
      )

      assert.equal(result.status, 201)
      playlistId = result.body.playlist.id

      const added = await request(
        'POST',
        `/playlists/${playlistId}/items`,
        {
          catalogTrackId: 'wikimedia-900000000001'
        }
      )

      assert.equal(added.status, 403)
    })

    await t.test('Ajout libre refuse dans une playlist', async () => {
      const result = await request(
        'POST',
        `/playlists/${playlistId}/items`,
        {
          title: 'Blue Horizon',
          artist: 'Music Room'
        }
      )

      assert.equal(result.status, 400)
    })

    await t.test('Identifiant playlist inconnu refuse', async () => {
      const result = await request(
        'POST',
        `/playlists/${playlistId}/items`,
        { catalogTrackId: 'inexistant' }
      )

      assert.equal(result.status, 400)
    })

    await t.test('Proposition Premium refusee en gratuit', async () => {
      assert.equal((await propose()).status, 403)
    })

    await t.test('Offre invalide refusee', async () => {
      const result = await request(
        'PATCH', '/subscription',
        { subscription: 'ADMIN' }
      )

      assert.equal(result.status, 400)
    })

    await t.test('Recherche Wikimedia refusee en FREE', async () => {
      const result = await request(
        'GET', '/catalog/search?q=piano'
      )

      assert.equal(result.status, 403)
    })

    await t.test('Recherche Wikimedia exige un JWT', async () => {
      const result = await request(
        'GET', '/catalog/search?q=piano', undefined, null
      )

      assert.equal(result.status, 401)
    })

    await t.test('Activation Premium', async () => {
      const result = await request(
        'PATCH', '/subscription',
        { subscription: 'PREMIUM' }
      )

      assert.equal(result.status, 200)
      assert.equal(result.body.subscription, 'PREMIUM')
    })

    await t.test('Audio autorise pour un abonne Premium', async () => {
      assert.equal(
        await audioStatus(premiumAudio, {
          Authorization: `Bearer ${token}`
        }),
        200
      )
    })

    await t.test('Ajout externe autorise en Premium', async () => {
      const result = await request(
        'POST',
        `/playlists/${playlistId}/items`,
        {
          catalogTrackId: 'wikimedia-900000000001'
        }
      )

      assert.equal(result.status, 201)
    })

    await t.test('Abonnement persistant en base', async () => {
      const stored = await prisma.user.findUnique({
        where: { id: user.id }
      })

      assert.equal(stored.subscription, 'PREMIUM')
    })

    await t.test('Catalogue initial Premium de neuf morceaux', async () => {
      const result = await request('GET', '/catalog')

      assert.equal(result.status, 200)
      assert.equal(result.body.tracks.length, 9)

      assert.equal(
        result.body.tracks.filter(track => track.premium).length,
        0
      )
    })

    await t.test('Neuf identifiants uniques', async () => {
      const result = await request('GET', '/catalog')

      assert.equal(
        new Set(result.body.tracks.map(track => track.id)).size,
        9
      )
    })

    await t.test('Proposition Premium autorisee', async () => {
      assert.equal((await propose()).status, 201)
    })


    await t.test('Proposition libre refusee', async () => {
      const result = await request(
        'POST',
        `/tracks/events/${event.id}`,
        {
          title: 'Blue Horizon',
          artist: 'Music Room'
        }
      )

      assert.equal(result.status, 400)
    })

    await t.test('Identifiant catalogue inconnu refuse', async () => {
      const result = await request(
        'POST',
        `/tracks/events/${event.id}`,
        { catalogTrackId: 'inexistant' }
      )

      assert.equal(result.status, 400)
    })

    await t.test('Identifiant catalogue valide accepte', async () => {
      const result = await request(
        'POST',
        `/tracks/events/${event.id}`,
        {
          catalogTrackId: 'blue-horizon',
          title: 'Titre falsifie',
          artist: 'Artiste falsifie'
        }
      )

      assert.equal(result.status, 201)
      assert.equal(result.body.track.title, 'Blue Horizon')
      assert.equal(result.body.track.artist, 'Music Room')

      const duplicate = await request(
        'POST',
        `/tracks/events/${event.id}`,
        { catalogTrackId: 'blue-horizon' }
      )

      assert.equal(duplicate.status, 409)

      const removed = await request(
        'DELETE',
        `/tracks/${result.body.track.id}`
      )

      assert.equal(removed.status, 200)
    })

    await t.test('Retour vers offre gratuite', async () => {
      const result = await request(
        'PATCH', '/subscription',
        { subscription: 'FREE' }
      )

      assert.equal(result.status, 200)
      assert.equal(result.body.subscription, 'FREE')
    })

    await t.test('Catalogue de nouveau restreint', async () => {
      const result = await request('GET', '/catalog')

      assert.equal(result.body.tracks.length, 9)
    })

    await t.test('Ancienne proposition conservee', async () => {
      const result = await request(
        'GET',
        `/tracks/events/${event.id}`
      )

      assert.equal(result.status, 200)
      assert.equal(result.body.tracks.length, 1)

      assert.equal(
        result.body.tracks[0].title,
        'Emotional Piano'
      )
    })

    await t.test('Nouvelle proposition Premium refusee', async () => {
      assert.equal((await propose()).status, 403)
    })

    await t.test('Session conserve son audio Premium', async () => {
      const result = await request(
        'POST',
        `/sessions/events/${event.id}/start`,
        {}
      )

      assert.equal(result.status, 201)

      const session = result.body.session
      const url = new URL(
        session.items[0].audioUrl,
        base
      )

      assert.equal(
        url.pathname,
        '/api/audio/wikimedia-900000000001.wav'
      )

      assert.ok(url.searchParams.get('signature'))

      // Lecture conservee apres le retour en FREE.
      assert.equal(
        await audioStatus(url),
        200
      )

      // Le lecteur peut demander une portion du WAV.
      assert.equal(
        await audioStatus(url, {
          Range: 'bytes=0-31'
        }),
        206
      )

      const forged = new URL(url)

      forged.searchParams.set(
        'signature',
        '0'.repeat(64)
      )

      assert.equal(
        await audioStatus(forged),
        403
      )

      // La signature ne permet pas de lire un autre titre.
      const other = new URL(url)
      other.pathname = '/api/audio/wikimedia-900000000002.wav'

      assert.equal(
        await audioStatus(other),
        403
      )

      const stopped = await request(
        'POST',
        `/sessions/events/${event.id}/control`,
        {
          action: 'stop',
          revision: session.revision
        }
      )

      assert.equal(stopped.status, 200)

      // Une session arretee ne donne plus acces a l'audio.
      assert.equal(
        await audioStatus(url),
        403
      )
    })

  } finally {
    await prisma.user.delete({
      where: { id: user.id }
    })

    await prisma.externalCatalogTrack.deleteMany({
      where: {
        id: {
          in: [
            'wikimedia-900000000001',
            'wikimedia-900000000002'
          ]
        }
      }
    })

    await prisma.$disconnect()
  }
})
