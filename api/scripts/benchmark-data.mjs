import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import jwt from 'jsonwebtoken'

const url = new URL(process.env.DATABASE_URL || '')
const run = process.env.BENCH_RUN || ''
const directory = process.env.BENCH_DIR
const count = Number(process.env.BENCH_USERS)
const base = 'http://127.0.0.1:3102'

if (
  url.pathname !== '/musicroom_benchmark' ||
  !['localhost', '127.0.0.1'].includes(url.hostname) ||
  url.port !== '5433' ||
  !/^[a-f0-9]{16}$/.test(run)
) {
  throw new Error('Configuration benchmark interdite')
}

const prisma = new PrismaClient()
const domain = `@${run}.benchmark.invalid`

async function cleanup() {
  const users = await prisma.user.findMany({
    where: { email: { endsWith: domain } },
    select: { id: true }
  })

  const ids = users.map(user => user.id)

  await prisma.event.deleteMany({
    where: { organizerId: { in: ids } }
  })

  await prisma.user.deleteMany({
    where: { id: { in: ids } }
  })

  console.log('Donnees temporaires supprimees')
}

function token(user) {
  return jwt.sign(
    { sub: user.id, ver: 0 },
    process.env.JWT_SECRET,
    {
      issuer: 'music-room',
      audience: 'music-room-api',
      expiresIn: '2h'
    }
  )
}

async function request(path, auth, body) {
  const response = await fetch(`${base}/api${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      Authorization: `Bearer ${auth}`,
      'Content-Type': 'application/json'
    },
    ...(body === undefined
      ? {}
      : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(10000)
  })

  if (!response.ok) {
    throw new Error(`${path}: HTTP ${response.status}`)
  }

  return response.json()
}

async function prepare() {
  if (
    !Number.isSafeInteger(count) ||
    count < 1 ||
    count > 2000 ||
    !directory ||
    !process.env.JWT_SECRET
  ) {
    throw new Error('Parametres invalides')
  }

  const users = Array.from({ length: count }, (_, i) => ({
    id: randomUUID(),
    name: `Benchmark ${i + 1}`,
    email: `user-${i + 1}${domain}`,
    emailVerifiedAt: new Date(),
    tokenVersion: 0
  }))

  await prisma.user.createMany({ data: users })

  const owner = users[0]
  const ownerToken = token(owner)

  const catalog = await request('/catalog', ownerToken)
  const tracks = catalog.tracks.filter(t => !t.premium).slice(0, 5)

  if (tracks.length < 2) {
    throw new Error('Catalogue insuffisant')
  }

  const event = await prisma.event.create({
    data: {
      organizerId: owner.id,
      title: 'JMeter benchmark',
      visibility: 'PUBLIC',
      votePolicy: 'PUBLIC',
      editPolicy: 'PUBLIC',
      startsAt: new Date(Date.now() - 60000),
      endsAt: new Date(Date.now() + 7200000)
    }
  })

  const proposals = []

  for (const track of tracks) {
    proposals.push(await prisma.eventTrack.create({
      data: {
        eventId: event.id,
        proposerId: owner.id,
        catalogTrackId: track.id,
        title: track.title,
        artist: track.artist
      }
    }))
  }

  const playlist = await prisma.eventPlaylist.create({
    data: {
      eventId: event.id,
      ownerId: owner.id,
      title: 'Playlist collaborative JMeter',
      visibility: 'PUBLIC',
      editPolicy: 'PUBLIC'
    }
  })

  await prisma.playlistItem.createMany({
    data: tracks.map((track, position) => ({
      playlistId: playlist.id,
      addedById: owner.id,
      catalogTrackId: track.id,
      title: track.title,
      artist: track.artist,
      position
    }))
  })

  const started = await request(
    `/sessions/events/${event.id}/start`,
    ownerToken,
    { playlistId: playlist.id }
  )

  await request(
    `/sessions/events/${event.id}/control`,
    ownerToken,
    {
      action: 'play',
      revision: started.session.revision
    }
  )

  writeFileSync(
    join(directory, 'tokens.txt'),
    users.map(token).join('\n') + '\n',
    { mode: 0o600 }
  )

  writeFileSync(
    join(directory, 'ids.txt'),
    [event.id, proposals[0].id, playlist.id].join(' ') + '\n',
    { mode: 0o600 }
  )

  console.log(`${count} comptes temporaires crees`)
  console.log(`${tracks.length} morceaux proposes`)
  console.log('Playlist collaborative et session active creees')
}

try {
  const database = await prisma.$queryRaw`
    SELECT current_database() AS name
  `

  if (database[0]?.name !== 'musicroom_benchmark') {
    throw new Error('Base interdite')
  }

  if (process.argv[2] === 'cleanup') {
    await cleanup()
  } else {
    await prepare()
  }
} finally {
  await prisma.$disconnect()
}
